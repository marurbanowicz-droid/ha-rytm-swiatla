"""API WebSocket dla panelu sterowania „Rytm światła”."""

from __future__ import annotations

from datetime import datetime, time, timedelta
import logging
from typing import Any
from zoneinfo import ZoneInfo

from astral import Observer
from astral.sun import elevation
import voluptuous as vol

from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import config_validation as cv, entity_registry as er
from homeassistant.util import dt as dt_util

from .const import (
    CONF_INTERVAL,
    CONF_SEPARATE,
    CONF_TRANSITION,
    CONTROLS,
    DOMAIN,
    MODES,
    S_BRIGHTNESS_MAX,
    S_BRIGHTNESS_MIN,
    S_CONTROL,
    S_EARLIEST_SUNSET,
    S_FALL_MINUTES,
    S_KELVIN_MAX,
    S_KELVIN_MIN,
    S_LATEST_SUNRISE,
    S_LATITUDE,
    S_LONGITUDE,
    S_MANUAL_BRIGHTNESS,
    S_MANUAL_KELVIN,
    S_RISE_MINUTES,
    S_SHAPE,
    S_SLEEP_BRIGHTNESS,
    S_SLEEP_KELVIN,
    S_SUNRISE_OFFSET,
    S_SUNSET_OFFSET,
    S_ZONE,
    SHAPES,
    ZONE_COORDINATES,
)
from .controller import GroupController, astral_events

_LOGGER = logging.getLogger(__name__)

TZ_REQUIREMENT = "tzfpy==2.2.0"
DATA_TZ = f"{DOMAIN}_tz_lookup"

SETTING_KEYS = (
    S_MANUAL_BRIGHTNESS,
    S_MANUAL_KELVIN,
    S_BRIGHTNESS_MIN,
    S_BRIGHTNESS_MAX,
    S_KELVIN_MIN,
    S_KELVIN_MAX,
    S_SUNRISE_OFFSET,
    S_SUNSET_OFFSET,
    S_LATEST_SUNRISE,
    S_EARLIEST_SUNSET,
    S_RISE_MINUTES,
    S_FALL_MINUTES,
    S_SLEEP_BRIGHTNESS,
    S_SLEEP_KELVIN,
    S_SHAPE,
    S_CONTROL,
    S_ZONE,
    S_LATITUDE,
    S_LONGITUDE,
)


def _time_str(value: Any) -> str:
    return time.fromisoformat(str(value)).replace(microsecond=0).isoformat()


def _int(lo: int, hi: int) -> vol.All:
    return vol.All(vol.Coerce(float), vol.Range(lo, hi), lambda v: int(round(v)))


def _zone(value: Any) -> str:
    value = str(value)
    if value == ZONE_COORDINATES:
        return value
    return cv.entity_domain("zone")(value)


SETTINGS_SCHEMA = vol.Schema(
    {
        vol.Optional("mode"): vol.In(MODES),
        vol.Optional("enabled"): cv.boolean,
        vol.Optional("sleep"): cv.boolean,
        vol.Optional(S_MANUAL_BRIGHTNESS): _int(1, 100),
        vol.Optional(S_MANUAL_KELVIN): _int(2000, 6500),
        vol.Optional(S_BRIGHTNESS_MIN): _int(1, 100),
        vol.Optional(S_BRIGHTNESS_MAX): _int(1, 100),
        vol.Optional(S_KELVIN_MIN): _int(2000, 6500),
        vol.Optional(S_KELVIN_MAX): _int(2000, 6500),
        vol.Optional(S_SUNRISE_OFFSET): _int(-180, 180),
        vol.Optional(S_SUNSET_OFFSET): _int(-180, 180),
        vol.Optional(S_LATEST_SUNRISE): _time_str,
        vol.Optional(S_EARLIEST_SUNSET): _time_str,
        vol.Optional(S_RISE_MINUTES): _int(0, 240),
        vol.Optional(S_FALL_MINUTES): _int(0, 240),
        vol.Optional(S_SLEEP_BRIGHTNESS): _int(1, 100),
        vol.Optional(S_SLEEP_KELVIN): _int(2000, 6500),
        vol.Optional(S_SHAPE): vol.In(SHAPES),
        vol.Optional(S_CONTROL): vol.In(CONTROLS),
        vol.Optional(S_ZONE): _zone,
        vol.Optional(S_LATITUDE): vol.Any(
            None, vol.All(vol.Coerce(float), vol.Range(-90, 90))
        ),
        vol.Optional(S_LONGITUDE): vol.Any(
            None, vol.All(vol.Coerce(float), vol.Range(-180, 180))
        ),
    }
)


@callback
def async_register(hass: HomeAssistant) -> None:
    """Zarejestruj komendy panelu."""
    for command in (
        ws_groups,
        ws_update,
        ws_correction,
        ws_pause,
        ws_resume,
        ws_config,
        ws_location_preview,
    ):
        websocket_api.async_register_command(hass, command)


# --------------------------------------------------------------------- pomoc
def _controllers(hass: HomeAssistant) -> dict[str, GroupController]:
    return {
        sid: controller
        for entry in hass.config_entries.async_loaded_entries(DOMAIN)
        for sid, controller in entry.runtime_data.groups.items()
    }


def _get(hass: HomeAssistant, connection, msg) -> GroupController | None:
    controller = _controllers(hass).get(msg["group_id"])
    if controller is None:
        connection.send_error(msg["id"], "not_found", "Nie ma takiej grupy")
    return controller


def _minutes(moment: datetime | None, midnight: datetime) -> float | None:
    if moment is None:
        return None
    return round((moment - midnight).total_seconds() / 60, 1)


def _group_payload(hass: HomeAssistant, controller: GroupController) -> dict[str, Any]:
    registry = er.async_get(hass)
    entities = {
        entry.translation_key: entry.entity_id
        for entry in er.async_entries_for_config_entry(
            registry, controller.entry.entry_id
        )
        if entry.config_subentry_id == controller.subentry_id and entry.translation_key
    }
    now = dt_util.now()
    local = dt_util.as_local(now)
    midnight = local.replace(hour=0, minute=0, second=0, microsecond=0)
    rise, fall = controller.natural_events(now)
    settings = {key: controller.settings.get(key) for key in SETTING_KEYS}
    settings.update(
        mode=controller.mode, sleep=controller.sleep, enabled=controller.active
    )
    return {
        "id": controller.subentry_id,
        "name": controller.name,
        "entities": entities,
        "config": {
            CONF_INTERVAL: controller.interval,
            CONF_TRANSITION: controller.transition,
            CONF_SEPARATE: controller.separate,
        },
        "settings": settings,
        "sun": {
            "natural_sunrise": rise.isoformat() if rise else None,
            "natural_sunset": fall.isoformat() if fall else None,
            "natural_sunrise_min": _minutes(rise, midnight),
            "natural_sunset_min": _minutes(fall, midnight),
        },
        "card": controller.card_data(),
    }


async def _timezone_at(hass: HomeAssistant, lat: float, lon: float) -> str | None:
    """Strefa czasowa w podanym miejscu (tzfpy, doinstalowany przy pierwszym użyciu)."""
    lookup = hass.data.get(DATA_TZ)
    if lookup is None:
        lookup = False
        try:
            from homeassistant.requirements import (  # noqa: PLC0415
                async_process_requirements,
            )

            await async_process_requirements(hass, DOMAIN, [TZ_REQUIREMENT])
            from tzfpy import get_tz  # noqa: PLC0415

            lookup = get_tz
        except Exception as err:  # noqa: BLE001 – brak biblioteki to nie błąd panelu
            _LOGGER.info(
                "Dokładna strefa czasowa niedostępna (%s) – używam przybliżenia", err
            )
        hass.data[DATA_TZ] = lookup
    if not lookup:
        return None
    try:
        name = await hass.async_add_executor_job(lookup, lon, lat)
    except Exception:  # noqa: BLE001
        return None
    return name or None


# ------------------------------------------------------------------ komendy
@websocket_api.websocket_command({vol.Required("type"): "rytm/groups"})
@callback
def ws_groups(hass: HomeAssistant, connection, msg) -> None:
    """Wszystkie grupy z ustawieniami i danymi do wykresów."""
    zones = [
        {
            "entity_id": st.entity_id,
            "name": st.attributes.get("friendly_name", st.entity_id),
            "latitude": st.attributes.get("latitude"),
            "longitude": st.attributes.get("longitude"),
        }
        for st in sorted(hass.states.async_all("zone"), key=lambda s: s.entity_id)
        if st.attributes.get("latitude") is not None
    ]
    connection.send_result(
        msg["id"],
        {
            "groups": [_group_payload(hass, c) for c in _controllers(hass).values()],
            "zones": zones,
            "home": {
                "latitude": hass.config.latitude,
                "longitude": hass.config.longitude,
            },
            "time_zone": hass.config.time_zone,
        },
    )


@websocket_api.websocket_command(
    {
        vol.Required("type"): "rytm/update",
        vol.Required("group_id"): str,
        vol.Required("settings"): dict,
    }
)
@callback
def ws_update(hass: HomeAssistant, connection, msg) -> None:
    """Zmień ustawienia grupy (tryb, Sen, krzywa, strefa…)."""
    if (controller := _get(hass, connection, msg)) is None:
        return
    try:
        changes = SETTINGS_SCHEMA(msg["settings"])
    except vol.Invalid as err:
        connection.send_error(msg["id"], "invalid_format", str(err))
        return
    for key, value in changes.items():
        if key == "mode":
            controller.async_set_mode(value)
        elif key == "enabled":
            controller.async_set_enabled(value)
        elif key == "sleep":
            controller.async_set_sleep(value)
        else:
            controller.async_set_setting(key, value)
    s = controller.settings
    # pilnuj min ≤ max
    for lo, hi in ((S_BRIGHTNESS_MIN, S_BRIGHTNESS_MAX), (S_KELVIN_MIN, S_KELVIN_MAX)):
        if s[lo] > s[hi]:
            if lo in changes:
                controller.async_set_setting(hi, s[lo])
            else:
                controller.async_set_setting(lo, s[hi])
    connection.send_result(msg["id"], _group_payload(hass, controller))


@websocket_api.websocket_command(
    {
        vol.Required("type"): "rytm/correction",
        vol.Required("group_id"): str,
        vol.Required("entity_id"): cv.entity_ids,
        vol.Optional("brightness"): vol.All(vol.Coerce(float), vol.Range(30, 150)),
        vol.Optional("kelvin"): vol.All(vol.Coerce(int), vol.Range(-1000, 1000)),
    }
)
@callback
def ws_correction(hass: HomeAssistant, connection, msg) -> None:
    """Korekta jasności/barwy świateł."""
    if (controller := _get(hass, connection, msg)) is None:
        return
    controller.async_set_correction(
        msg["entity_id"], brightness=msg.get("brightness"), kelvin=msg.get("kelvin")
    )
    connection.send_result(msg["id"], _group_payload(hass, controller))


@websocket_api.websocket_command(
    {
        vol.Required("type"): "rytm/pause",
        vol.Required("group_id"): str,
        vol.Optional("entity_id"): cv.entity_ids,
    }
)
@callback
def ws_pause(hass: HomeAssistant, connection, msg) -> None:
    """Wstrzymaj grupę lub wybrane światła."""
    if (controller := _get(hass, connection, msg)) is None:
        return
    controller.async_pause(msg.get("entity_id"))
    connection.send_result(msg["id"], _group_payload(hass, controller))


@websocket_api.websocket_command(
    {
        vol.Required("type"): "rytm/resume",
        vol.Required("group_id"): str,
        vol.Optional("entity_id"): cv.entity_ids,
    }
)
@websocket_api.async_response
async def ws_resume(hass: HomeAssistant, connection, msg) -> None:
    """Wznów grupę lub wybrane światła."""
    if (controller := _get(hass, connection, msg)) is None:
        return
    await controller.async_resume(msg.get("entity_id"))
    connection.send_result(msg["id"], _group_payload(hass, controller))


@websocket_api.websocket_command(
    {
        vol.Required("type"): "rytm/config",
        vol.Required("group_id"): str,
        vol.Optional(CONF_INTERVAL): vol.All(vol.Coerce(int), vol.Range(15, 900)),
        vol.Optional(CONF_TRANSITION): vol.All(vol.Coerce(int), vol.Range(0, 300)),
        vol.Optional(CONF_SEPARATE): cv.boolean,
    }
)
@websocket_api.require_admin
@callback
def ws_config(hass: HomeAssistant, connection, msg) -> None:
    """Parametry zaawansowane (zapis w pod-wpisie → przeładowanie integracji)."""
    if (controller := _get(hass, connection, msg)) is None:
        return
    entry = controller.entry
    subentry = entry.subentries[controller.subentry_id]
    data = dict(subentry.data)
    for key in (CONF_INTERVAL, CONF_TRANSITION, CONF_SEPARATE):
        if key in msg:
            data[key] = msg[key]
    hass.config_entries.async_update_subentry(entry, subentry, data=data)
    connection.send_result(msg["id"], {"reloading": True})


@websocket_api.websocket_command(
    {
        vol.Required("type"): "rytm/location_preview",
        vol.Required("group_id"): str,
        vol.Required("latitude"): vol.All(vol.Coerce(float), vol.Range(-90, 90)),
        vol.Required("longitude"): vol.All(vol.Coerce(float), vol.Range(-180, 180)),
    }
)
@websocket_api.async_response
async def ws_location_preview(hass: HomeAssistant, connection, msg) -> None:
    """Naturalny i efektywny wschód/zachód dla dowolnego miejsca (bez zapisu)."""
    if (controller := _get(hass, connection, msg)) is None:
        return
    lat, lon = msg["latitude"], msg["longitude"]
    now = dt_util.now()
    day = dt_util.as_local(now).date()
    rise, fall = astral_events(day, lat, lon)
    window = controller.window_for(day, rise, fall)
    tz_name = await _timezone_at(hass, lat, lon)
    if tz_name:
        offset = now.astimezone(ZoneInfo(tz_name)).utcoffset()
        offset_h = offset.total_seconds() / 3600 if offset else 0.0
    else:
        offset_h = float(round(lon / 15))

    def iso(moment: datetime | None) -> str | None:
        return moment.isoformat() if moment else None

    polar = None
    if rise is None or fall is None:
        # brak wschodu/zachodu: dzień albo noc polarna wg wysokości słońca w południe
        noon = dt_util.utcnow().replace(hour=12, minute=0, second=0, microsecond=0)
        noon -= timedelta(hours=lon / 15)
        polar = "day" if elevation(Observer(lat, lon), noon) > 0 else "night"
    connection.send_result(
        msg["id"],
        {
            "latitude": lat,
            "longitude": lon,
            "time_zone": tz_name,
            "time_zone_exact": tz_name is not None,
            "utc_offset_hours": offset_h,
            "natural_sunrise": iso(rise),
            "natural_sunset": iso(fall),
            "sunrise": iso(window.sunrise),
            "sunset": iso(window.sunset),
            "rise_start": iso(window.rise_start),
            "rise_end": iso(window.rise_end),
            "fall_start": iso(window.fall_start),
            "fall_end": iso(window.fall_end),
            "sunrise_limited": rise is None
            or window.sunrise
            < rise + timedelta(minutes=controller.settings[S_SUNRISE_OFFSET]),
            "sunset_limited": fall is None
            or window.sunset
            > fall + timedelta(minutes=controller.settings[S_SUNSET_OFFSET]),
            "polar": polar,
        },
    )
