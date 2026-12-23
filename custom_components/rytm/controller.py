"""Silnik jednej grupy świateł."""

from __future__ import annotations

import asyncio
from collections import deque
from collections.abc import Callable, Iterable
from datetime import date, datetime, time, timedelta
import logging
import time as _time
from typing import Any

from homeassistant.components.light import (
    ATTR_BRIGHTNESS,
    ATTR_COLOR_MODE,
    ATTR_COLOR_TEMP_KELVIN,
    ATTR_MAX_COLOR_TEMP_KELVIN,
    ATTR_MIN_COLOR_TEMP_KELVIN,
    ATTR_SUPPORTED_COLOR_MODES,
    ATTR_TRANSITION,
    ColorMode,
    brightness_supported,
    color_temp_supported,
)
from homeassistant.config_entries import ConfigEntry, ConfigSubentry
from homeassistant.const import (
    ATTR_ENTITY_ID,
    EVENT_CALL_SERVICE,
    STATE_OFF,
    STATE_ON,
    SUN_EVENT_SUNRISE,
    SUN_EVENT_SUNSET,
)
from homeassistant.core import (
    CALLBACK_TYPE,
    Context,
    Event,
    EventStateChangedData,
    HomeAssistant,
    callback,
)
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers import target as target_helpers
from homeassistant.helpers.event import (
    async_track_state_change_event,
    async_track_time_interval,
)
from homeassistant.helpers.sun import get_astral_event_date
from astral import Observer
from astral.sun import sunrise as astral_sunrise, sunset as astral_sunset
from homeassistant.util import dt as dt_util

from . import curve, travel as travel_mod
from .const import (
    ACTIVE_MODES,
    CONF_INTERVAL,
    CONF_LIGHTS,
    CONF_SEPARATE,
    CONF_TRANSITION,
    DEFAULT_INTERVAL,
    DEFAULT_SEPARATE,
    DEFAULT_TRANSITION,
    MODE_MANUAL,
    MODE_OFF,
    BRIGHTNESS_PARAMS,
    COLOR_PARAMS,
    CONTROL_BOTH,
    CONTROL_BRIGHTNESS,
    CONTROL_COLOR,
    MODE_SUN_HOME,
    MODE_SUN_ZONE,
    CORR_BRIGHTNESS,
    CORR_KELVIN,
    S_CONTROL,
    S_CORRECTIONS,
    S_LATITUDE,
    S_LONGITUDE,
    S_SHAPE,
    S_SLEEP,
    S_SLEEP_BRIGHTNESS,
    S_SLEEP_KELVIN,
    S_ZONE,
    SUN_MODES,
    ZONE_COORDINATES,
    OWN_CONTEXTS_MAX,
    S_BRIGHTNESS_MAX,
    S_BRIGHTNESS_MIN,
    S_EARLIEST_SUNSET,
    S_FALL_MINUTES,
    S_KELVIN_MAX,
    S_KELVIN_MIN,
    S_LAST_ACTIVE_MODE,
    S_LATEST_SUNRISE,
    S_MANUAL_BRIGHTNESS,
    S_MANUAL_KELVIN,
    S_MODE,
    S_PAUSED,
    S_RISE_MINUTES,
    S_SUNRISE_OFFSET,
    S_SUNSET_OFFSET,
    S_GRACE,
    S_ON_TRANSITION,
    S_QUICK_TRANSITION,
    S_TOL_BRIGHTNESS,
    S_TOL_MIRED,
)
from .override import Expectation, deviates
from .storage import RytmStore

# HA 2026 zmieniło nazwę TargetSelectorData na TargetSelection.
TARGET_SELECTION = getattr(
    target_helpers, "TargetSelection", None
) or getattr(target_helpers, "TargetSelectorData")

_LOGGER = logging.getLogger(__name__)

# Przejście przy reakcji na zmianę ustawień / Zastosuj / Wznów
QUICK_TRANSITION = 2  # wartość domyślna; właściwa w ustawieniach grupy

_COLOR_MODES_NOT_CT = {
    ColorMode.HS,
    ColorMode.XY,
    ColorMode.RGB,
    ColorMode.RGBW,
    ColorMode.RGBWW,
}

_CURVE_KEYS = (
    S_SUNRISE_OFFSET,
    S_SUNSET_OFFSET,
    S_LATEST_SUNRISE,
    S_EARLIEST_SUNSET,
    S_RISE_MINUTES,
    S_FALL_MINUTES,
)


def _parse_time(value: Any) -> time:
    if isinstance(value, time):
        return value
    return time.fromisoformat(str(value))


class GroupController:
    """Steruje jedną grupą świateł."""

    def __init__(
        self,
        hass: HomeAssistant,
        entry: ConfigEntry,
        subentry: ConfigSubentry,
        store: RytmStore,
    ) -> None:
        """Utwórz kontroler grupy."""
        self.hass = hass
        self.entry = entry
        self.subentry_id = subentry.subentry_id
        self.name = subentry.title
        data = subentry.data
        self.lights: list[str] = list(data.get(CONF_LIGHTS, []))
        self.interval: int = int(data.get(CONF_INTERVAL, DEFAULT_INTERVAL))
        self.transition: int = int(data.get(CONF_TRANSITION, DEFAULT_TRANSITION))
        self.separate: bool = bool(data.get(CONF_SEPARATE, DEFAULT_SEPARATE))

        self._store = store
        self.settings = store.group(self.subentry_id)
        self.paused: set[str] = set(self.settings.get(S_PAUSED, [])) & set(
            self.lights
        )

        self._expect: dict[str, Expectation] = {}
        self._own_queue: deque[str] = deque()
        self._own_set: set[str] = set()
        self._listeners: list[CALLBACK_TYPE] = []
        self._unsubs: list[CALLBACK_TYPE] = []
        self._window_cache: dict[tuple, curve.SunWindow] = {}
        # Plan zmiany strefy (ustawiany przez __init__ po utworzeniu kontrolerów)
        self.travel: Any = None
        self.clock: Callable[[], float] = _time.monotonic

    # ------------------------------------------------------------------ cykl
    async def async_start(self) -> None:
        """Podłącz nasłuch i pętlę."""
        self._unsubs.append(
            async_track_state_change_event(self.hass, self.lights, self._on_state)
        )
        self._unsubs.append(
            self.hass.bus.async_listen(
                EVENT_CALL_SERVICE,
                self._on_service_call,
                event_filter=self._filter_service_call,
            )
        )
        self._unsubs.append(
            async_track_time_interval(
                self.hass,
                self._on_tick,
                timedelta(seconds=self.interval),
                name=f"rytm {self.name}",
            )
        )
        self.entry.async_create_task(
            self.hass,
            self.async_apply(transition=self.quick_transition),
            f"rytm start {self.name}",
            eager_start=False,
        )

    @callback
    def async_stop(self) -> None:
        """Odłącz wszystko."""
        while self._unsubs:
            self._unsubs.pop()()

    # ------------------------------------------------------------- słuchacze
    @callback
    def async_add_listener(self, listener: CALLBACK_TYPE) -> CALLBACK_TYPE:
        """Encje rejestrują się tu, by odświeżać stan."""
        self._listeners.append(listener)

        @callback
        def _remove() -> None:
            self._listeners.remove(listener)

        return _remove

    @callback
    def _notify(self) -> None:
        for listener in list(self._listeners):
            listener()

    # ------------------------------------------------------------ ustawienia
    @property
    def mode(self) -> str:
        """Aktualny tryb."""
        return self.settings[S_MODE]

    @property
    def active(self) -> bool:
        """Czy Rytm steruje światłami."""
        return self.mode in ACTIVE_MODES

    @callback
    def async_set_mode(self, mode: str) -> None:
        """Zmień tryb."""
        self.settings[S_MODE] = mode
        if mode in ACTIVE_MODES:
            self.settings[S_LAST_ACTIVE_MODE] = mode
        self._store.async_save()
        self._notify()
        if mode in ACTIVE_MODES:
            self._schedule_apply()

    @callback
    def async_set_sleep(self, enabled: bool) -> None:
        """Przełącznik Sen."""
        self.async_set_setting(S_SLEEP, bool(enabled))

    @callback
    def async_set_enabled(self, enabled: bool) -> None:
        """Przełącznik główny: Wyłączony ↔ ostatni aktywny tryb."""
        if enabled:
            last = self.settings.get(S_LAST_ACTIVE_MODE, MODE_SUN_HOME)
            self.async_set_mode(last if last in ACTIVE_MODES else MODE_SUN_HOME)
        else:
            self.async_set_mode(MODE_OFF)

    @callback
    def async_set_setting(self, key: str, value: Any) -> None:
        """Zmień ustawienie i od razu zastosuj do świecących świateł."""
        self.settings[key] = value
        self._window_cache = {}
        self._store.async_save()
        self._notify()
        if self.active:
            # async_apply wysyła komendy tylko tam, gdzie wartości się zmieniły
            self._schedule_apply()

    @callback
    def async_travel_changed(self) -> None:
        """Plan zmiany strefy się zmienił – przelicz i zastosuj."""
        self._window_cache = {}
        self._notify()
        if self.active:
            self._schedule_apply()

    @property
    def quick_transition(self) -> float:
        """Przejście po zmianie ustawień, Zastosuj i Wznów (s)."""
        return float(self.settings.get(S_QUICK_TRANSITION, QUICK_TRANSITION))

    @property
    def sleep(self) -> bool:
        """Czy włączony jest tryb Sen."""
        return bool(self.settings.get(S_SLEEP))

    @property
    def control(self) -> str:
        """Czym Rytm steruje: both / brightness / color_temp."""
        return self.settings.get(S_CONTROL, CONTROL_BOTH)

    @property
    def controls_brightness(self) -> bool:
        """Czy Rytm steruje jasnością."""
        return self.control in (CONTROL_BOTH, CONTROL_BRIGHTNESS)

    @property
    def controls_color(self) -> bool:
        """Czy Rytm steruje barwą."""
        return self.control in (CONTROL_BOTH, CONTROL_COLOR)

    # ---------------------------------------------------------------- korekty
    def correction(self, entity_id: str) -> tuple[float, int]:
        """Korekta światła: (mnożnik jasności w %, przesunięcie barwy w K)."""
        corr = self.settings.get(S_CORRECTIONS, {}).get(entity_id, {})
        return float(corr.get(CORR_BRIGHTNESS, 100)), int(corr.get(CORR_KELVIN, 0))

    def corrected(
        self, entity_id: str, brightness_pct: float, kelvin: int
    ) -> tuple[float, int]:
        """Cel grupy po korekcie danego światła (przed przycięciem do żarówki)."""
        factor, shift = self.correction(entity_id)
        return (
            min(max(brightness_pct * factor / 100, 1.0), 100.0),
            int(kelvin + shift),
        )

    @callback
    def async_set_correction(
        self,
        lights: Iterable[str],
        brightness: float | None = None,
        kelvin: int | None = None,
    ) -> None:
        """Ustaw korekty wybranych świateł i od razu zastosuj."""
        corrections = dict(self.settings.get(S_CORRECTIONS, {}))
        for eid in set(lights) & set(self.lights):
            corr = dict(corrections.get(eid, {}))
            if brightness is not None:
                corr[CORR_BRIGHTNESS] = round(float(brightness), 1)
            if kelvin is not None:
                corr[CORR_KELVIN] = int(kelvin)
            if corr.get(CORR_BRIGHTNESS, 100) == 100 and corr.get(CORR_KELVIN, 0) == 0:
                corrections.pop(eid, None)
            else:
                corrections[eid] = corr
        self.async_set_setting(S_CORRECTIONS, corrections)

    # ------------------------------------------------------------- lokalizacja
    def location(self) -> tuple[float, float, str | None]:
        """Współrzędne, dla których liczony jest wschód/zachód.

        Zwraca (szerokość, długość, encja strefy lub None).
        """
        home = (self.hass.config.latitude, self.hass.config.longitude)
        if self.mode != MODE_SUN_ZONE:
            return (*home, None)
        zone = self.settings.get(S_ZONE, ZONE_COORDINATES)
        if zone == ZONE_COORDINATES:
            lat = self.settings.get(S_LATITUDE)
            lon = self.settings.get(S_LONGITUDE)
            return (
                home[0] if lat is None else float(lat),
                home[1] if lon is None else float(lon),
                None,
            )
        state = self.hass.states.get(zone)
        if state is not None:
            lat = state.attributes.get("latitude")
            lon = state.attributes.get("longitude")
            if lat is not None and lon is not None:
                return (float(lat), float(lon), zone)
        _LOGGER.debug("%s: strefa %s niedostępna – używam domu", self.name, zone)
        return (*home, zone)

    def _sun_events(
        self, day: date, lat: float, lon: float
    ) -> tuple[datetime | None, datetime | None]:
        """FAKTYCZNY moment wschodu/zachodu w danym miejscu.

        Wynik jest chwilą w czasie (UTC), więc zachód o 21:00 czasu polskiego
        w innej strefie oznacza zachód o 21:00 tutaj.
        """
        if self.mode != MODE_SUN_ZONE:
            return (
                get_astral_event_date(self.hass, SUN_EVENT_SUNRISE, day),
                get_astral_event_date(self.hass, SUN_EVENT_SUNSET, day),
            )
        return astral_events(day, lat, lon)

    def window_for(
        self, day: date, sunrise: datetime | None, sunset: datetime | None
    ) -> curve.SunWindow:
        """Okna przejść dla podanych zdarzeń słońca i bieżących ustawień grupy."""
        s = self.settings
        return curve.effective_window(
            day=day,
            tz=dt_util.get_default_time_zone(),
            sunrise=sunrise,
            sunset=sunset,
            sunrise_offset_min=float(s[S_SUNRISE_OFFSET]),
            sunset_offset_min=float(s[S_SUNSET_OFFSET]),
            latest_sunrise=_parse_time(s[S_LATEST_SUNRISE]),
            earliest_sunset=_parse_time(s[S_EARLIEST_SUNSET]),
            rise_min=float(s[S_RISE_MINUTES]),
            fall_min=float(s[S_FALL_MINUTES]),
        )

    def natural_events(
        self, now: datetime | None = None
    ) -> tuple[datetime | None, datetime | None]:
        """Naturalny wschód/zachód (przed offsetem i limitami) dla bieżącej lokalizacji."""
        now = now or dt_util.now()
        lat, lon, _zone = self.location()
        return self._sun_events(dt_util.as_local(now).date(), lat, lon)


    # --------------------------------------------------------------- krzywa
    def window(self, now: datetime | None = None) -> curve.SunWindow:
        """Okna przejść na dzień zawierający `now` (z planem zmiany strefy)."""
        now = now or dt_util.now()
        return self.window_on(dt_util.as_local(now).date())

    def _travel_eval(self):
        travel = self.travel
        if travel is None or not travel.eval.applies_to(self.subentry_id):
            return None
        return travel.eval

    def window_on(self, day: date, travel_eval: Any = None) -> curve.SunWindow:
        """Okna przejść na dany dzień (z planem zmiany strefy).

        `travel_eval` pozwala policzyć podgląd dla planu, który nie jest zapisany.
        """
        return self.day_plan(day, travel_eval).window

    def day_plan(self, day: date, travel_eval: Any = None) -> travel_mod.DayPlan:
        """Okna dnia wraz ze szczegółami planu (przesunięcia, limity)."""
        s = self.settings
        lat, lon, _zone = self.location()
        preview = travel_eval is not None
        ev = travel_eval if preview else self._travel_eval()
        if self.mode not in SUN_MODES:
            ev = None
        key = (
            day,
            self.mode == MODE_SUN_ZONE,
            lat,
            lon,
            *(s[k] for k in _CURVE_KEYS),
            self.travel.version if (ev is not None and not preview) else None,
        )
        if not preview and key in self._window_cache:
            return self._window_cache[key]
        sunrise, sunset = self._sun_events(day, lat, lon)
        target_rise = target_set = None
        if ev is not None and ev.plan.get("shift_mode") == "target_sun" and ev.plan.get("target"):
            tgt = ev.plan["target"]
            target_rise, target_set = astral_events(
                day, float(tgt["latitude"]), float(tgt["longitude"])
            )
        result = travel_mod.plan_day(
            ev,
            day=day,
            tz=dt_util.get_default_time_zone(),
            natural_rise=sunrise,
            natural_set=sunset,
            target_rise=target_rise,
            target_set=target_set,
            sunrise_offset=float(s[S_SUNRISE_OFFSET]),
            sunset_offset=float(s[S_SUNSET_OFFSET]),
            latest_sunrise=s[S_LATEST_SUNRISE],
            earliest_sunset=s[S_EARLIEST_SUNSET],
            rise_min=float(s[S_RISE_MINUTES]),
            fall_min=float(s[S_FALL_MINUTES]),
        )
        if not preview:
            if len(self._window_cache) > 8:
                self._window_cache.clear()
            self._window_cache[key] = result
        return result

    def _windows_around(self, now: datetime) -> list[curve.SunWindow]:
        """Okna dnia bieżącego, a przy planie podróży także sąsiednich.

        Przesunięte okno może wyjść poza dobę, więc bierzemy pod uwagę sąsiadów.
        """
        day = dt_util.as_local(now).date()
        if self._travel_eval() is None:
            return [self.window_on(day)]
        return [self.window_on(day + timedelta(days=d)) for d in (0, -1, 1)]

    def sun_position(self, now: datetime | None = None) -> float:
        """Pozycja 0..1 na krzywej słońca."""
        now = now or dt_util.now()
        shape = self.settings[S_SHAPE]
        return max(curve.position(now, w, shape) for w in self._windows_around(now))

    def phase(self, now: datetime | None = None) -> str:
        """Faza dnia."""
        now = now or dt_util.now()
        phases = [curve.phase(now, w) for w in self._windows_around(now)]
        for ph in phases:
            if ph != curve.PHASE_NIGHT:
                return ph
        return phases[0]

    def sun_values(self, now: datetime | None = None) -> tuple[float, int]:
        """Jasność (%) i barwa (K) wg krzywej słońca."""
        s = self.settings
        return curve.interpolate(
            self.sun_position(now),
            float(s[S_BRIGHTNESS_MIN]),
            float(s[S_BRIGHTNESS_MAX]),
            float(s[S_KELVIN_MIN]),
            float(s[S_KELVIN_MAX]),
        )

    def target(self, now: datetime | None = None) -> tuple[float, int] | None:
        """Wartości, które Rytm chce teraz ustawić (None = tryb wyłączony)."""
        if not self.active:
            return None
        ev = self._travel_eval()
        if ev is not None and ev.suspends(now or dt_util.now()):
            return None
        if self.sleep:
            return (
                float(self.settings[S_SLEEP_BRIGHTNESS]),
                int(self.settings[S_SLEEP_KELVIN]),
            )
        if self.mode == MODE_MANUAL:
            return (
                float(self.settings[S_MANUAL_BRIGHTNESS]),
                int(self.settings[S_MANUAL_KELVIN]),
            )
        if self.mode in SUN_MODES:
            return self.sun_values(now)
        return None

    def day_curve(self) -> list[list[float]]:
        """Punkty krzywej dzisiejszej doby (dla wykresów)."""
        now = dt_util.now()
        s = self.settings
        return curve.day_curve(
            self.window(now),
            dt_util.as_local(now).date(),
            dt_util.get_default_time_zone(),
            float(s[S_BRIGHTNESS_MIN]),
            float(s[S_BRIGHTNESS_MAX]),
            float(s[S_KELVIN_MIN]),
            float(s[S_KELVIN_MAX]),
            shape=s[S_SHAPE],
        )

    def target_source(self) -> str:
        """Skąd pochodzi cel: sleep / manual / sun / off."""
        if self.target() is None:
            return "off"
        if self.sleep:
            return "sleep"
        if self.mode == MODE_MANUAL:
            return "manual"
        return "sun"

    def card_data(self) -> dict[str, Any]:
        """Atrybuty dla kart Lovelace (wykres 3D, karta z paskami)."""
        now = dt_util.now()
        w = self.window(now)
        s = self.settings
        tgt = self.target(now)
        return {
            "group": self.name,
            "mode": self.mode,
            "target_source": self.target_source(),
            "target_brightness": None if tgt is None else round(tgt[0], 1),
            "target_kelvin": None if tgt is None else tgt[1],
            "brightness_min": s[S_BRIGHTNESS_MIN],
            "brightness_max": s[S_BRIGHTNESS_MAX],
            "kelvin_min": s[S_KELVIN_MIN],
            "kelvin_max": s[S_KELVIN_MAX],
            "sunrise": w.sunrise.isoformat(),
            "sunset": w.sunset.isoformat(),
            "rise_start": w.rise_start.isoformat(),
            "rise_end": w.rise_end.isoformat(),
            "fall_start": w.fall_start.isoformat(),
            "fall_end": w.fall_end.isoformat(),
            "sleep": self.sleep,
            "shape": s[S_SHAPE],
            "control": self.control,
            "location": list(self.location()[:2]),
            "zone": self.location()[2],
            "corrections": {
                eid: {CORR_BRIGHTNESS: corr[0], CORR_KELVIN: corr[1]}
                for eid in self.lights
                if (corr := self.correction(eid)) != (100.0, 0)
            },
            "travel_shift": (
                round(ev.shift_at(now), 2) if (ev := self._travel_eval()) else 0.0
            ),
            "lights": list(self.lights),
            "paused": sorted(self.paused),
            "curve": self.day_curve(),
        }

    # ------------------------------------------------------------- wstrzymanie
    def _save_paused(self) -> None:
        self.settings[S_PAUSED] = sorted(self.paused)
        self._store.async_save()

    @callback
    def async_pause(self, lights: Iterable[str] | None = None) -> None:
        """Wstrzymaj światła (domyślnie wszystkie w grupie)."""
        targets = set(self.lights if lights is None else lights) & set(self.lights)
        new = targets - self.paused
        if not new:
            return
        self.paused |= new
        for eid in new:
            self._expect.pop(eid, None)
        _LOGGER.debug("%s: wstrzymano %s", self.name, sorted(new))
        self._save_paused()
        self._notify()

    async def async_resume(self, lights: Iterable[str] | None = None) -> None:
        """Wznów światła i od razu ustaw im wartości Rytmu."""
        targets = set(self.lights if lights is None else lights) & set(self.lights)
        if targets & self.paused:
            self.paused -= targets
            self._save_paused()
            self._notify()
        await self.async_apply(
            transition=self.quick_transition, lights=targets, force=True
        )

    # -------------------------------------------------------------- sterowanie
    def _remember(self, context: Context) -> None:
        self._own_queue.append(context.id)
        self._own_set.add(context.id)
        while len(self._own_queue) > OWN_CONTEXTS_MAX:
            self._own_set.discard(self._own_queue.popleft())

    def _is_own(self, context: Context | None) -> bool:
        if context is None:
            return False
        return context.id in self._own_set or (
            context.parent_id is not None and context.parent_id in self._own_set
        )

    @callback
    def _schedule_apply(
        self, transition: float | None = None, lights: Iterable[str] | None = None
    ) -> None:
        if transition is None:
            transition = self.quick_transition
        self.entry.async_create_task(
            self.hass,
            self.async_apply(transition=transition, lights=lights),
            f"rytm apply {self.name}",
        )

    async def async_apply(
        self,
        transition: float | None = None,
        lights: Iterable[str] | None = None,
        force: bool = False,
    ) -> None:
        """Ustaw wartości Rytmu na świecących, niewstrzymanych światłach.

        Nigdy nie włącza zgaszonych świateł.
        """
        tgt = self.target()
        if tgt is None:
            return
        brightness_pct, kelvin = tgt
        if transition is None:
            transition = self.transition
        candidates = self.lights if lights is None else list(lights)
        ids = [
            eid
            for eid in candidates
            if eid in self.lights and eid not in self.paused and self._is_on(eid)
        ]
        if not ids:
            return
        await asyncio.gather(
            *(
                self._async_send(eid, brightness_pct, kelvin, transition, force)
                for eid in ids
            )
        )

    def _is_on(self, entity_id: str) -> bool:
        state = self.hass.states.get(entity_id)
        return state is not None and state.state == STATE_ON

    async def _async_send(
        self,
        entity_id: str,
        brightness_pct: float,
        kelvin: int,
        transition: float,
        force: bool,
    ) -> None:
        state = self.hass.states.get(entity_id)
        if state is None or state.state != STATE_ON:
            return
        brightness_pct, kelvin = self.corrected(entity_id, brightness_pct, kelvin)
        attrs = state.attributes
        modes = attrs.get(ATTR_SUPPORTED_COLOR_MODES) or []

        target_b: int | None = None
        if self.controls_brightness and brightness_supported(modes):
            target_b = max(1, min(255, round(brightness_pct * 255 / 100)))

        target_k: int | None = None
        if self.controls_color and color_temp_supported(modes):
            k_low = attrs.get(ATTR_MIN_COLOR_TEMP_KELVIN) or 2000
            k_high = attrs.get(ATTR_MAX_COLOR_TEMP_KELVIN) or 6500
            target_k = int(min(max(kelvin, k_low), k_high))

        cur_b = attrs.get(ATTR_BRIGHTNESS)
        cur_k = attrs.get(ATTR_COLOR_TEMP_KELVIN)
        cur_mode = attrs.get(ATTR_COLOR_MODE)
        cur_m = curve.kelvin_to_mired(cur_k) if cur_k else None
        target_m = curve.kelvin_to_mired(target_k) if target_k else None

        need_b = target_b is not None and (
            force or cur_b is None or abs(cur_b - target_b) > 1
        )
        need_k = target_k is not None and (
            force
            or cur_m is None
            or cur_mode != ColorMode.COLOR_TEMP
            or abs(cur_m - (target_m or 0)) > 1
        )

        self._expect[entity_id] = Expectation(
            start_brightness=cur_b,
            target_brightness=target_b,
            start_mired=cur_m,
            target_mired=target_m,
            sent_at=self.clock(),
            transition=transition if (need_b or need_k) else 0,
        )
        if not (need_b or need_k):
            return

        calls: list[dict[str, Any]] = []
        if self.separate and need_b and need_k:
            calls = [{ATTR_BRIGHTNESS: target_b}, {ATTR_COLOR_TEMP_KELVIN: target_k}]
        else:
            data: dict[str, Any] = {}
            if need_b:
                data[ATTR_BRIGHTNESS] = target_b
            if need_k:
                data[ATTR_COLOR_TEMP_KELVIN] = target_k
            calls = [data]

        for data in calls:
            # Ponowne sprawdzenie tuż przed komendą – nie zapalamy zgaszonego.
            if not self._is_on(entity_id) or entity_id in self.paused:
                return
            context = Context()
            self._remember(context)
            try:
                await self.hass.services.async_call(
                    "light",
                    "turn_on",
                    {ATTR_ENTITY_ID: entity_id, ATTR_TRANSITION: transition, **data},
                    blocking=True,
                    context=context,
                )
            except HomeAssistantError as err:
                _LOGGER.debug("%s: nie udało się ustawić %s: %s", self.name, entity_id, err)
                return

    # ---------------------------------------------------------------- zdarzenia
    async def _on_tick(self, _now: datetime) -> None:
        self._notify()
        await self.async_apply()

    @callback
    def _filter_service_call(self, event_data: dict[str, Any]) -> bool:
        return event_data.get("domain") == "light" and event_data.get("service") in (
            "turn_on",
            "toggle",
        )

    @callback
    def _on_service_call(self, event: Event) -> None:
        """Wywołanie light.turn_on z jasnością/barwą spoza Rytmu = przejęcie."""
        if not self.active or self._is_own(event.context):
            return
        service_data = event.data.get("service_data") or {}
        keys = set(service_data)
        touches = (self.controls_brightness and keys & BRIGHTNESS_PARAMS) or (
            self.controls_color and keys & COLOR_PARAMS
        )
        if not touches:
            return
        selector = TARGET_SELECTION(service_data)
        if service_data.get(ATTR_ENTITY_ID) == "all":
            referenced = set(self.lights)
        else:
            selected = target_helpers.async_extract_referenced_entity_ids(
                self.hass, selector
            )
            referenced = selected.referenced | selected.indirectly_referenced
        hit = referenced & set(self.lights)
        if hit:
            self.async_pause(hit)

    @callback
    def _on_state(self, event: Event[EventStateChangedData]) -> None:
        entity_id = event.data["entity_id"]
        old = event.data["old_state"]
        new = event.data["new_state"]
        if new is None:
            return

        if new.state != STATE_ON:
            if new.state == STATE_OFF:
                self._expect.pop(entity_id, None)
                if entity_id in self.paused:
                    self.paused.discard(entity_id)
                    self._save_paused()
                    self._notify()
            return

        if old is None or old.state != STATE_ON:
            # Właśnie włączone. Jeśli to było włączenie z jasnością/barwą,
            # światło jest już wstrzymane (zdarzenie usługi przychodzi wcześniej).
            if self.active and entity_id not in self.paused:
                self._schedule_apply(
                    transition=float(self.settings.get(S_ON_TRANSITION, 0)),
                    lights=[entity_id],
                )
            return

        if not self.active or entity_id in self.paused:
            return
        if self._is_own(new.context):
            return
        expectation = self._expect.get(entity_id)
        if expectation is None:
            return

        attrs = new.attributes
        if (
            expectation.target_mired is not None
            and attrs.get(ATTR_COLOR_MODE) in _COLOR_MODES_NOT_CT
        ):
            self.async_pause([entity_id])
            return

        kelvin = attrs.get(ATTR_COLOR_TEMP_KELVIN)
        if deviates(
            expectation,
            self.clock(),
            attrs.get(ATTR_BRIGHTNESS),
            curve.kelvin_to_mired(kelvin) if kelvin else None,
            tolerance_brightness=float(self.settings.get(S_TOL_BRIGHTNESS, 3)) * 255 / 100,
            tolerance_mired=float(self.settings.get(S_TOL_MIRED, 10)),
            grace=float(self.settings.get(S_GRACE, 10)),
        ):
            self.async_pause([entity_id])


def astral_events(
    day: date, lat: float, lon: float, tz: Any = None
) -> tuple[datetime | None, datetime | None]:
    """Wschód i zachód w podanym miejscu jako chwile w czasie (strefa HA).

    Wynik jest chwilą w czasie, więc zachód o 21:00 czasu polskiego
    w innej strefie oznacza zachód o 21:00 tutaj.
    """
    tz = tz or dt_util.get_default_time_zone()
    observer = Observer(latitude=lat, longitude=lon)
    try:
        rise = astral_sunrise(observer, date=day, tzinfo=tz)
    except ValueError:
        rise = None
    try:
        fall = astral_sunset(observer, date=day, tzinfo=tz)
    except ValueError:
        fall = None
    if rise is not None and fall is not None and fall <= rise:
        # strefa daleko na wschód/zachód: zachód „tego” dnia wypada po północy
        try:
            fall = astral_sunset(observer, date=day + timedelta(days=1), tzinfo=tz)
        except ValueError:
            fall = None
    return rise, fall
