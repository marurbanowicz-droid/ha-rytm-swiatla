"""Etap 2: inna strefa, Sen, kształt krzywej, co sterować."""

from __future__ import annotations

from datetime import date, datetime, time, timedelta
from zoneinfo import ZoneInfo

from astral import Observer
from astral.sun import sunrise as astral_sunrise
import pytest

from homeassistant.util import dt as dt_util

from custom_components.rytm import curve

from .test_init import L1, L2, SUB_ID, light_off, light_on, setup


def test_smooth_shape():
    tz = ZoneInfo("Europe/Warsaw")
    at = lambda h, m=0: datetime(2026, 12, 13, h, m, tzinfo=tz)  # noqa: E731
    w = curve.effective_window(
        day=date(2026, 12, 13), tz=tz, sunrise=at(8), sunset=at(18),
        sunrise_offset_min=0, sunset_offset_min=0, latest_sunrise=time(8),
        earliest_sunset=time(18), rise_min=60, fall_min=60,
    )
    assert curve.position(at(8), w, "smooth") == pytest.approx(0.5)
    assert curve.position(at(7, 45), w, "smooth") < curve.position(at(7, 45), w, "linear")


async def test_sleep_overrides_target(hass, hass_storage):
    light_on(hass, L1)
    light_off(hass, L2)
    entry, calls = await setup(hass, hass_storage)
    calls.clear()
    await hass.services.async_call(
        "switch", "turn_on", {"entity_id": "switch.salon_sleep"}, blocking=True
    )
    await hass.async_block_till_done()
    assert hass.states.get("sensor.salon_current_brightness").state == "3.0"
    assert [c.data.get("brightness") for c in calls if "brightness" in c.data] == [8]
    attrs = hass.states.get("sensor.salon_phase_of_day").attributes
    assert attrs["target_source"] == "sleep"


async def test_control_brightness_only(hass, hass_storage):
    light_on(hass, L1)
    light_off(hass, L2)
    entry, calls = await setup(hass, hass_storage)
    controller = entry.runtime_data.groups[SUB_ID]
    await hass.services.async_call(
        "select", "select_option",
        {"entity_id": "select.salon_control", "option": "brightness"}, blocking=True,
    )
    await hass.async_block_till_done()
    calls.clear()
    await controller.async_apply(force=True)
    assert calls and all("color_temp_kelvin" not in c.data for c in calls)

    # zmiana barwy z zewnątrz nie przejmuje światła…
    await hass.services.async_call(
        "light", "turn_on", {"entity_id": L1, "color_temp_kelvin": 3000}, blocking=True
    )
    assert not controller.paused
    # …ale zmiana jasności tak
    await hass.services.async_call(
        "light", "turn_on", {"entity_id": L1, "brightness_pct": 10}, blocking=True
    )
    assert L1 in controller.paused


async def test_other_zone_uses_real_sun_moment(hass, hass_storage):
    light_off(hass, L1)
    light_off(hass, L2)
    hass.states.async_set(
        "zone.seattle", "0", {"friendly_name": "Seattle", "latitude": 47.6, "longitude": -122.3}
    )
    entry, _ = await setup(hass, hass_storage)
    controller = entry.runtime_data.groups[SUB_ID]
    for key, value in (("latest_sunrise", "23:59:00"), ("earliest_sunset", "00:00:00")):
        controller.async_set_setting(key, value)
    controller.async_set_setting("sunset_offset", 0)
    await hass.services.async_call(
        "select", "select_option", {"entity_id": "select.salon_mode", "option": "sun_zone"},
        blocking=True,
    )
    await hass.services.async_call(
        "select", "select_option", {"entity_id": "select.salon_zone", "option": "Seattle"},
        blocking=True,
    )
    assert controller.settings["zone"] == "zone.seattle"
    now = dt_util.now()
    day = dt_util.as_local(now).date()
    expected = astral_sunrise(
        Observer(latitude=47.6, longitude=-122.3), date=day, tzinfo=dt_util.get_default_time_zone()
    )
    assert abs(controller.window(now).sunrise - expected) < timedelta(seconds=1)
    home = controller.window(now).sunrise

    # własne współrzędne
    await hass.services.async_call(
        "select", "select_option", {"entity_id": "select.salon_zone", "option": "coordinates"},
        blocking=True,
    )
    await hass.services.async_call(
        "number", "set_value", {"entity_id": "number.salon_longitude", "value": -110.0},
        blocking=True,
    )
    assert controller.window(now).sunrise != home
    assert hass.states.get("number.salon_longitude").state == "-110.0"
