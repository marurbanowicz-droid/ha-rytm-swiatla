"""Plan zmiany strefy po stronie Home Assistanta: zapis, encje, powiadomienia."""

from __future__ import annotations

import copy
from datetime import date, datetime, time, timedelta
import logging
from typing import TYPE_CHECKING, Any

from homeassistant.config_entries import ConfigEntry
from homeassistant.core import CALLBACK_TYPE, HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.event import async_track_time_change, async_track_time_interval
from homeassistant.util import dt as dt_util

from . import travel as tr
from .storage import RytmStore
from .tzlookup import async_timezone_at

if TYPE_CHECKING:
    from .controller import GroupController

_LOGGER = logging.getLogger(__name__)

STAGE_TEXT = {
    tr.STAGE_INACTIVE: "nieaktywny",
    tr.STAGE_SCHEDULED: "zaplanowany",
    tr.STAGE_PREPARING: "przygotowanie",
    tr.STAGE_STAY: "pobyt",
    tr.STAGE_READAPTING: "readaptacja",
    tr.STAGE_FINISHED: "zakończony",
}


class TravelManager:
    """Jeden plan zmiany strefy dla całej integracji."""

    def __init__(self, hass: HomeAssistant, entry: ConfigEntry, store: RytmStore) -> None:
        """Wczytaj plan."""
        self.hass = hass
        self.entry = entry
        self._store = store
        stored = store.travel()
        plan = copy.deepcopy(tr.DEFAULT_PLAN)
        if stored:
            plan.update(stored)
        else:
            plan.update(tr.default_plan(dt_util.now()))
        self.plan = plan
        self.version = 0
        self.eval = tr.TravelEval(self.plan, dt_util.get_default_time_zone())
        self.controllers: dict[str, GroupController] = {}
        self._listeners: list[CALLBACK_TYPE] = []
        self._unsubs: list[CALLBACK_TYPE] = []
        self._notify_unsub: CALLBACK_TYPE | None = None
        self._last_stage: str | None = None

    # ------------------------------------------------------------------ cykl
    @callback
    def async_start(self) -> None:
        """Zegar etapów i powiadomień."""
        self._unsubs.append(
            async_track_time_interval(
                self.hass, self._tick, timedelta(minutes=5), name="rytm travel"
            )
        )
        self._schedule_notify()

    @callback
    def async_stop(self) -> None:
        """Odłącz zegary."""
        while self._unsubs:
            self._unsubs.pop()()
        if self._notify_unsub:
            self._notify_unsub()
            self._notify_unsub = None

    @callback
    def async_add_listener(self, listener: CALLBACK_TYPE) -> CALLBACK_TYPE:
        """Encje planu odświeżają się po zmianach."""
        self._listeners.append(listener)

        @callback
        def _remove() -> None:
            self._listeners.remove(listener)

        return _remove

    @callback
    def _notify_listeners(self) -> None:
        for listener in list(self._listeners):
            listener()

    @callback
    def _tick(self, _now: datetime) -> None:
        stage = self.eval.stage_at(dt_util.now())
        if stage != self._last_stage:
            self._last_stage = stage
            self._refresh_groups()
        self._notify_listeners()

    # ------------------------------------------------------------ zmiany
    async def async_update(self, changes: dict[str, Any]) -> None:
        """Zmień plan (zmiany są już zwalidowane)."""
        plan = copy.deepcopy(self.plan)
        target = changes.pop("target", None) if "target" in changes else ...
        plan.update(changes)
        if target is not ...:
            plan["target"] = await self._resolve_target(target)
        self._apply(plan)

    async def _resolve_target(self, target: dict[str, Any] | None) -> dict[str, Any] | None:
        if not target:
            return None
        lat = float(target["latitude"])
        lon = float(target["longitude"])
        tz_name = target.get("time_zone") or await async_timezone_at(self.hass, lat, lon)
        return {
            "latitude": lat,
            "longitude": lon,
            "name": target.get("name") or f"{lat:.2f}, {lon:.2f}",
            "zone": target.get("zone"),
            "time_zone": tz_name,
        }

    @callback
    def _apply(self, plan: dict[str, Any]) -> None:
        self.plan = plan
        self.eval = tr.TravelEval(plan, dt_util.get_default_time_zone())
        self.version += 1
        self._store.set_travel(plan)
        self._schedule_notify()
        self._refresh_groups()
        self._notify_listeners()

    @callback
    def async_set_active(self, active: bool) -> None:
        """Włącz lub wyłącz plan."""
        plan = copy.deepcopy(self.plan)
        plan["active"] = bool(active)
        plan["normal_today"] = None
        self._apply(plan)

    @callback
    def async_normal_today(self) -> None:
        """Dziś zwykły rytm (plan wraca jutro)."""
        plan = copy.deepcopy(self.plan)
        plan["normal_today"] = dt_util.now().date().isoformat()
        self._apply(plan)

    @callback
    def _refresh_groups(self) -> None:
        for controller in self.controllers.values():
            controller.async_travel_changed()

    # --------------------------------------------------------- informacje
    def reference(self, ev: tr.TravelEval | None = None) -> GroupController | None:
        """Grupa, dla której liczona jest tabela dni (pierwsza objęta planem)."""
        ev = ev or self.eval
        groups = ev.plan.get("groups") or []
        for sid, controller in self.controllers.items():
            if not groups or sid in groups:
                return controller
        return next(iter(self.controllers.values()), None)

    def status(self, now: datetime | None = None) -> dict[str, Any]:
        """Stan planu dla encji i panelu."""
        now = now or dt_util.now()
        ev = self.eval
        stage = ev.stage_at(now)
        s = ev.schedule
        day_no = day_total = None
        if s is not None and stage == tr.STAGE_PREPARING:
            day_no = (now.date() - s.start.date()).days + 1
            day_total = max((s.departure.date() - s.start.date()).days, 1)
        elif s is not None and stage == tr.STAGE_READAPTING and s.return_at and s.readapt_end:
            day_no = (now.date() - s.return_at.date()).days + 1
            day_total = (s.readapt_end.date() - s.return_at.date()).days
        target = self.plan.get("target") or {}
        return {
            "stage": stage,
            "shift_hours": round(ev.shift_at(now), 3) if s else 0.0,
            "day": day_no,
            "days": day_total,
            "target": target.get("name"),
            "time_zone": target.get("time_zone"),
            "diff_hours": s.diff_hours if s else None,
            "full_shift": s.full_shift if s else None,
            "pre_shift": round(s.pre_shift, 3) if s else None,
            "departure": s.departure.isoformat() if s else None,
            "return": s.return_at.isoformat() if s and s.return_at else None,
        }

    def preview(self, plan: dict[str, Any] | None = None) -> dict[str, Any]:
        """Harmonogram i tabela dni (dla zapisanego albo roboczego planu)."""
        ev = self.eval if plan is None else tr.TravelEval(plan, dt_util.get_default_time_zone())
        s = ev.schedule
        result: dict[str, Any] = {
            "plan": ev.plan,
            "ready": s is not None,
            "status": self.status() if plan is None else None,
        }
        if s is None:
            return result
        tz = dt_util.get_default_time_zone()
        result["schedule"] = {
            "diff_hours": s.diff_hours,
            "full_shift": s.full_shift,
            "pre_shift": s.pre_shift,
            "pre_wanted": s.pre_wanted,
            "capped": s.capped,
            "step_cap": s.step_cap,
            "start": s.start.isoformat(),
            "departure": s.departure.isoformat(),
            "return": s.return_at.isoformat() if s.return_at else None,
            "readapt_end": s.readapt_end.isoformat() if s.readapt_end else None,
            "readapt_step": s.readapt_step,
        }
        # oś: od dnia przed startem do dnia po końcu (maks. 45 dni)
        first = s.start.date() - timedelta(days=1)
        last_dt = s.readapt_end or (s.departure + timedelta(days=2))
        last = min(last_dt.date() + timedelta(days=1), first + timedelta(days=45))
        forced = copy.deepcopy(ev.plan)
        forced["active"] = True
        forced["normal_today"] = None
        fev = tr.TravelEval(forced, tz)
        ref = self.reference(fev)
        days = []
        chart = []
        d = first
        while d <= last:
            noon = datetime.combine(d, time(12), tzinfo=tz)
            shift = fev.shift_at(noon)
            morning = datetime.combine(d, time(7), tzinfo=tz)
            row: dict[str, Any] = {
                "date": d.isoformat(),
                "stage": fev.stage_at(noon),
                "shift": round(shift, 3),
                # przesunięcie rytmu tego dnia (rano) – do wykresu planu
                "day_shift": round(fev.shift_at(morning), 3),
                "day_stage": fev.stage_at(morning),
            }
            if ref is not None:
                dp = ref.day_plan(d, travel_eval=fev)
                w = dp.window
                row.update(
                    rise_start=w.rise_start.isoformat(),
                    rise_end=w.rise_end.isoformat(),
                    fall_start=w.fall_start.isoformat(),
                    fall_end=w.fall_end.isoformat(),
                    shift_rise=round(dp.shift_rise, 3),
                    shift_set=round(dp.shift_set, 3),
                    natural_rise=dp.natural_rise.isoformat() if dp.natural_rise else None,
                    natural_set=dp.natural_set.isoformat() if dp.natural_set else None,
                    limited_rise=dp.limited_rise,
                    limited_set=dp.limited_set,
                    guarded=dp.guarded,
                )
            days.append(row)
            d += timedelta(days=1)
        # gęstsze punkty wykresu (co 6 h) – widać płynne narastanie
        t = datetime.combine(first, time(0), tzinfo=tz)
        end = datetime.combine(last + timedelta(days=1), time(0), tzinfo=tz)
        while t <= end:
            chart.append([t.isoformat(), round(fev.shift_at(t), 3)])
            t += timedelta(hours=6)
        result["days"] = days
        result["chart"] = chart
        # pełne przesunięcia wschodu i zachodu (po przestawieniu) – dla dnia wyjazdu
        if ref is not None:
            full_ev = tr.TravelEval({**forced, "during_stay": tr.STAY_HOLD}, tz)
            full_ev.fraction_at = lambda _m: 1.0  # type: ignore[method-assign]
            dp = ref.day_plan(s.departure.date(), travel_eval=full_ev)
            result["schedule"]["full_rise"] = round(dp.shift_rise, 3)
            result["schedule"]["full_set"] = round(dp.shift_set, 3)
            result["settings"] = {
                "latest_sunrise": ref.settings.get("latest_sunrise"),
                "earliest_sunset": ref.settings.get("earliest_sunset"),
            }
        result["reference_group"] = ref.name if ref else None
        return result

    # ------------------------------------------------------- powiadomienia
    @callback
    def _schedule_notify(self) -> None:
        if self._notify_unsub:
            self._notify_unsub()
            self._notify_unsub = None
        if not self.plan.get("notify"):
            return
        try:
            at = time.fromisoformat(str(self.plan.get("notify_time") or "08:00:00"))
        except ValueError:
            at = time(8)
        self._notify_unsub = async_track_time_change(
            self.hass, self._async_send_notification, hour=at.hour, minute=at.minute, second=0
        )

    def notification_text(self, now: datetime | None = None) -> str | None:
        """Treść dzisiejszego powiadomienia (None = dziś nie wysyłamy)."""
        now = now or dt_util.now()
        ev = self.eval
        stage = ev.stage_at(now)
        if stage not in (tr.STAGE_PREPARING, tr.STAGE_READAPTING) and not (
            stage == tr.STAGE_STAY and self.plan.get("during_stay") == tr.STAY_HOLD
        ):
            return None
        st = self.status(now)
        ref = self.reference()
        parts = [f"Zmiana strefy ({st['target']}): {STAGE_TEXT[stage]}"]
        if st["day"]:
            parts[0] += f", dzień {st['day']} z {st['days']}"
        parts[0] += "."
        if ref is not None:
            dp = ref.day_plan(now.date())
            w = dp.window
            hm = lambda d: dt_util.as_local(d).strftime("%H:%M")  # noqa: E731
            if abs(dp.shift_rise - dp.shift_set) < 1 / 60:
                parts.append(f"Przesunięcie świateł: {tr.fmt_shift(dp.shift_rise)}.")
            else:
                parts.append(
                    f"Wschód {tr.fmt_shift(dp.shift_rise)}, zachód {tr.fmt_shift(dp.shift_set)}."
                )
            parts.append(
                f"Rozjaśnianie {hm(w.rise_start)}–{hm(w.rise_end)}, "
                f"ściemnianie {hm(w.fall_start)}–{hm(w.fall_end)}."
            )
        return " ".join(parts)

    async def _async_send_notification(self, _now: datetime | None = None) -> None:
        text = self.notification_text()
        service = self.plan.get("notify")
        if not text or not service or "." not in service:
            return
        domain, name = service.split(".", 1)
        try:
            await self.hass.services.async_call(
                domain, name, {"title": "Rytm światła", "message": text}, blocking=False
            )
        except HomeAssistantError as err:
            _LOGGER.warning("Nie udało się wysłać powiadomienia: %s", err)


def parse_day(value: Any) -> date | None:
    """Data z tekstu albo None."""
    if not value:
        return None
    return date.fromisoformat(str(value))
