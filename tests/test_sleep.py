"""Godziny snu, pomijanie nocy, plan doby i wartości snu osobno dla świateł."""

from __future__ import annotations

from datetime import date, datetime, time
from zoneinfo import ZoneInfo

import pytest

from homeassistant.util import dt as dt_util

from custom_components.rytm import sleep

from .test_init import L1, L2, SUB_ID, light_off, light_on, setup

TZ = ZoneInfo("Europe/Warsaw")


def at(day, hour, minute=0):
    return datetime(2026, 12, day, hour, minute, tzinfo=TZ)


def test_window_over_midnight_and_fades():
    w = sleep.scheduled_window(date(2026, 12, 23), TZ, time(22, 30), time(6, 30), 30)
    assert w.start == at(23, 22, 30) and w.end == at(24, 6, 30)
    weight = lambda m, shape="linear": sleep.weight(m, [w], shape)  # noqa: E731
    assert weight(at(23, 21, 59)) == 0
    assert weight(at(23, 22, 15)) == pytest.approx(0.5)
    assert weight(at(23, 22, 30)) == 1 and weight(at(24, 6, 29)) == 1
    assert weight(at(24, 6, 45)) == pytest.approx(0.5)
    assert weight(at(24, 7)) == 0
    assert weight(at(23, 22, 7), "smooth") < weight(at(23, 22, 7))


def test_window_same_day_zero_fade_and_empty():
    w = sleep.scheduled_window(date(2026, 12, 23), TZ, time(0, 15), time(7), 0)
    assert w.end == at(23, 7)
    assert sleep.weight(at(23, 0, 14), [w]) == 0
    assert sleep.weight(at(23, 0, 15), [w]) == 1
    assert sleep.weight(at(23, 7), [w]) == 0
    assert sleep.scheduled_window(date(2026, 12, 23), TZ, time(7), time(7), 30) is None


def test_window_keeps_clock_hours_on_dst_change():
    # 28/29 marca 2026: noc krótsza o godzinę
    w = sleep.scheduled_window(date(2026, 3, 28), TZ, time(22), time(6), 0)
    assert (w.end - w.start).total_seconds() == 7 * 3600
    assert w.end.astimezone(TZ).hour == 6


@pytest.fixture
async def group(hass, hass_storage, freezer):
    await hass.config.async_set_time_zone("Europe/Warsaw")
    freezer.move_to(at(23, 20))
    light_on(hass, L1)
    light_off(hass, L2)
    entry, calls = await setup(hass, hass_storage)
    controller = entry.runtime_data.groups[SUB_ID]
    controller.async_set_setting("mode", "manual")
    controller.async_set_setting("manual_brightness", 80)
    controller.async_set_setting("manual_kelvin", 4000)
    controller.async_set_setting("sleep_brightness", 4)
    controller.async_set_setting("sleep_kelvin", 2200)
    await hass.async_block_till_done()
    calls.clear()
    return controller, calls


async def test_schedule_through_the_night(hass, group, freezer):
    controller, _ = group
    await hass.services.async_call(
        "switch", "turn_on", {"entity_id": "switch.salon_sleep_schedule"}, blocking=True
    )
    await hass.services.async_call(
        "time", "set_value",
        {"entity_id": "time.salon_sleep_start", "time": "23:00:00"}, blocking=True,
    )
    assert controller.target() == (80, 4000) and not controller.sleep
    freezer.move_to(at(23, 22, 45))
    assert controller.target()[0] == pytest.approx(42)
    assert controller.target_source() == "manual"
    freezer.move_to(at(24, 3))
    assert controller.target() == (4, 2200) and controller.sleep
    assert controller.target_source() == "sleep"
    freezer.move_to(at(24, 7, 1))
    assert controller.target() == (80, 4000) and not controller.sleep


async def test_switch_off_skips_only_this_night(hass, group, freezer):
    controller, _ = group
    controller.async_set_setting("sleep_schedule", True)
    freezer.move_to(at(24, 0, 30))
    assert controller.sleep
    controller.async_set_sleep(False)
    assert not controller.sleep and controller.target() == (80, 4000)
    assert controller.card_data()["sleep_skipped"]
    freezer.move_to(at(24, 5))
    assert not controller.sleep
    freezer.move_to(at(25, 0, 30))
    assert controller.sleep
    # ponowne włączenie w tę samą noc cofa pominięcie
    controller.async_set_sleep(False)
    controller.async_set_sleep(True)
    assert controller.sleep and not controller.settings["sleep"]


async def test_early_manual_sleep_ends_with_schedule(hass, group, freezer):
    controller, _ = group
    controller.async_set_setting("sleep_schedule", True)
    freezer.move_to(at(23, 21))
    controller.async_set_sleep(True)
    assert controller.target() == (4, 2200)
    freezer.move_to(at(24, 6, 29))
    assert controller.sleep
    freezer.move_to(at(24, 7, 30))
    assert not controller.sleep and controller.target() == (80, 4000)
    await controller._on_tick(dt_util.utcnow())  # noqa: SLF001
    assert controller.settings["sleep"] is False
    # wyłączenie harmonogramu nie wskrzesza dawnego snu
    controller.async_set_setting("sleep_schedule", False)
    assert not controller.sleep


async def test_manual_sleep_without_schedule_stays(hass, group, freezer):
    controller, _ = group
    controller.async_set_sleep(True)
    freezer.move_to(at(26, 12))
    assert controller.sleep
    controller.async_set_sleep(False)
    assert not controller.sleep


async def test_lights_have_own_sleep_values(hass, group, freezer):
    controller, calls = group
    light_on(hass, L2)
    controller.async_set_correction([L2], brightness=50)
    controller.async_set_sleep_light([L1], {"brightness": 10, "kelvin": 2700})
    controller.async_set_sleep_light([L2], {"kelvin": 3000})
    assert controller.light_target(L1) == (80, 4000)
    assert controller.light_target(L2) == (40, 4000)
    controller.async_set_sleep(True)
    assert controller.light_target(L1) == (10, 2700)
    assert controller.light_target(L2) == (2, 3000)
    await hass.async_block_till_done()
    calls.clear()
    await controller.async_apply(force=True)
    sent = {
        (c.data["entity_id"], c.data["brightness"]) for c in calls if "brightness" in c.data
    }
    # (usługa zamienia entity_id na listę albo zostawia napis)
    assert {(e if isinstance(e, str) else e[0], b) for e, b in sent} == {(L1, 26), (L2, 5)}
    controller.async_set_sleep_light([L1], {"brightness": None, "kelvin": None})
    assert controller.settings["sleep_lights"] == {L2: {"kelvin": 3000}}
    assert controller.light_target(L1) == (4, 2200)


@pytest.mark.parametrize("mode", ["manual", "sun_home"])
async def test_plan_matches_target(hass, group, freezer, mode):
    controller, _ = group
    controller.async_set_setting("mode", mode)
    controller.async_set_setting("sleep_schedule", True)
    card = controller.card_data()
    assert [(w["start"], w["end"]) for w in card["sleep_windows"]] == [
        (-90, 390), (1350, 1830),
    ]
    plan = {p[0]: p[1:] for p in card["plan"]}
    for minute in (0, 180, 390, 405, 420, 720, 1080, 1320, 1335, 1350, 1425):
        freezer.move_to(at(23, minute // 60, minute % 60))
        b, k = controller.target()
        assert plan[minute][0] == pytest.approx(b, abs=0.2), minute
        assert plan[minute][1] == pytest.approx(k, abs=30), minute


async def test_websocket_sleep(hass, group, hass_ws_client):
    controller, _ = group
    ws = await hass_ws_client(hass)
    await ws.send_json_auto_id({
        "type": "rytm/update", "group_id": SUB_ID,
        "settings": {"sleep_schedule": True, "sleep_start": "21:45", "sleep_fade": 10},
    })
    res = (await ws.receive_json())["result"]
    assert res["settings"]["sleep_start"] == "21:45:00"
    assert res["card"]["sleep_schedule"] and res["card"]["group_id"] == SUB_ID
    await ws.send_json_auto_id({
        "type": "rytm/sleep_light", "group_id": SUB_ID, "entity_id": L1,
        "brightness": 12, "kelvin": None,
    })
    res = (await ws.receive_json())["result"]
    assert res["card"]["sleep_lights"] == {L1: {"brightness": 12}}
    await ws.send_json_auto_id({
        "type": "rytm/sleep_light", "group_id": SUB_ID, "entity_id": L1, "brightness": 0,
    })
    assert not (await ws.receive_json())["success"]
