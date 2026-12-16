"""Zmiana strefy: silnik planu i integracja."""

from __future__ import annotations

from datetime import datetime, timedelta
import math
from zoneinfo import ZoneInfo

import pytest

from homeassistant.setup import async_setup_component
from pytest_homeassistant_custom_component.common import async_mock_service

from custom_components.rytm import curve, travel as tr

from .test_init import L1, L2, SUB_ID, light_off, light_on, setup

WAW = ZoneInfo("Europe/Warsaw")
TOKYO = {"latitude": 35.3, "longitude": 139.48, "name": "Enoshima", "time_zone": "Asia/Tokyo"}


def plan(**kw):
    p = dict(tr.DEFAULT_PLAN)
    p.update(
        active=True,
        target=TOKYO,
        departure="2026-12-22T10:40",
        start="2026-12-18",
        return_date="2027-01-02",
        readapt_days=4,
    )
    p.update(kw)
    return p


def at(y, mo, d, h=12, m=0):
    return datetime(y, mo, d, h, m, tzinfo=WAW)


@pytest.mark.parametrize(
    ("diff", "direction", "expected"),
    [(8, "auto", -8), (-10, "auto", 10), (13, "auto", 11), (-3, "earlier", -21), (5, "later", 19), (0, "auto", 0)],
)
def test_light_shift(diff, direction, expected):
    assert tr.light_shift(diff, direction) == expected


def test_schedule_half_capped_by_step():
    ev = tr.TravelEval(plan(), WAW)
    s = ev.schedule
    assert s.diff_hours == 8 and s.full_shift == -8
    assert s.pre_wanted == -4
    days = (s.departure - s.start).total_seconds() / 86400
    assert s.capped and s.pre_shift == pytest.approx(-days / (math.pi / 2))


def test_schedule_linear_not_capped():
    ev = tr.TravelEval(plan(profile="linear", max_step=2, pre_fraction=0.5), WAW)
    assert not ev.schedule.capped and ev.schedule.pre_shift == -4


def test_direction_profile_caps_east_1h():
    ev = tr.TravelEval(plan(profile="direction", max_step=3, pre_fraction=1), WAW)
    s = ev.schedule
    assert s.step_cap == 1.0
    assert s.pre_shift == pytest.approx(-(s.departure - s.start).total_seconds() / 86400)


def test_shift_timeline():
    ev = tr.TravelEval(plan(profile="linear", max_step=2), WAW)
    assert ev.stage_at(at(2026, 12, 17)) == tr.STAGE_SCHEDULED
    assert ev.shift_at(at(2026, 12, 17)) == 0
    assert ev.stage_at(at(2026, 12, 20)) == tr.STAGE_PREPARING
    assert -4 < ev.shift_at(at(2026, 12, 20)) < 0
    assert ev.shift_at(at(2026, 12, 22, 10, 39)) == pytest.approx(-4, abs=0.01)
    assert ev.stage_at(at(2026, 12, 28)) == tr.STAGE_STAY
    assert ev.shift_at(at(2026, 12, 28)) == 0  # pobyt: zwykły rytm
    assert ev.stage_at(at(2027, 1, 4)) == tr.STAGE_READAPTING
    assert ev.shift_at(at(2027, 1, 4)) == pytest.approx(-8 * (1 - 2.5 / 4))  # 2,5 dnia z 4
    assert ev.stage_at(at(2027, 1, 7)) == tr.STAGE_FINISHED and ev.shift_at(at(2027, 1, 7)) == 0

    hold = tr.TravelEval(plan(during_stay="hold"), WAW)
    assert hold.shift_at(at(2026, 12, 28)) == -8
    off = tr.TravelEval(plan(during_stay="off"), WAW)
    assert off.suspends(at(2026, 12, 28)) and not off.suspends(at(2026, 12, 20))


def test_normal_today_and_inactive():
    ev = tr.TravelEval(plan(normal_today="2026-12-20"), WAW)
    assert ev.shift_at(at(2026, 12, 20)) == 0 and ev.shift_at(at(2026, 12, 21)) != 0
    assert tr.TravelEval(plan(active=False), WAW).shift_at(at(2026, 12, 20)) == 0
    assert not tr.TravelEval(plan(target=None), WAW).ready


def _day(ev, **kw):
    from custom_components.rytm.controller import astral_events
    from datetime import date

    d = date(2026, 12, 21)
    nr, ns = astral_events(d, 52.23, 21.01, WAW)
    tr_, ts = astral_events(d, -3.73, -38.52, WAW)  # Fortaleza
    params = dict(
        day=d, tz=WAW, natural_rise=nr, natural_set=ns, target_rise=tr_, target_set=ts,
        sunrise_offset=0, sunset_offset=-30, latest_sunrise="08:00:00", earliest_sunset="18:30:00",
        rise_min=60, fall_min=90,
    )
    params.update(kw)
    return tr.plan_day(ev, **params)


FORTALEZA = {"latitude": -3.73, "longitude": -38.52, "name": "Fortaleza", "time_zone": "America/Fortaleza"}


def test_plan_day_without_plan_matches_curve():
    from datetime import date, time as dtime

    d = _day(None)
    ref = curve.effective_window(
        day=date(2026, 12, 21), tz=WAW, sunrise=d.natural_rise, sunset=d.natural_set,
        sunrise_offset_min=0, sunset_offset_min=-30, latest_sunrise=dtime(8),
        earliest_sunset=dtime(18, 30), rise_min=60, fall_min=90,
    )
    assert d.window == ref and d.limited_set and not d.limited_rise


def test_target_sun_shifts_rise_and_set_independently():
    # pełna adaptacja (pobyt z utrzymaniem czasu docelowego) do Fortalezy
    ev = tr.TravelEval(plan(target=FORTALEZA, shift_mode="target_sun", during_stay="hold",
                            earliest_light="00:00:00", latest_dim="23:59:00", shift_limits=False), WAW)
    ev.plan["normal_today"] = None
    import datetime as _dt
    ev.fraction_at = lambda _m: 1.0  # noqa: E731 – pełna adaptacja
    d = _day(ev, earliest_sunset="00:00:00", latest_sunrise="23:59:00")
    assert 1.4 < d.shift_rise < 1.9  # wschód w Fortalezie ok. 1 h 40 min później (czas polski)
    assert 6.0 < d.shift_set < 6.5  # zachód ok. 6 h 16 min później
    assert d.window.sunset == d.natural_set + _dt.timedelta(hours=d.shift_set, minutes=-30)

    # połowa drogi: oba przesunięcia o połowę, każde osobno
    ev.fraction_at = lambda _m: 0.5  # noqa: E731
    h = _day(ev, earliest_sunset="00:00:00", latest_sunrise="23:59:00")
    assert h.shift_rise == pytest.approx(d.shift_rise / 2) and h.shift_set == pytest.approx(d.shift_set / 2)


def test_home_curve_shifts_both_by_clock_and_limits_option():
    ev = tr.TravelEval(plan(target=FORTALEZA, earliest_light="00:00:00", latest_dim="23:59:00"), WAW)
    ev.fraction_at = lambda _m: 0.5  # noqa: E731
    full = ev.schedule.full_shift
    assert full == 4  # Fortaleza 4 h za Polską → światło później
    d = _day(ev)
    assert d.shift_rise == d.shift_set == 2
    # limit „najwcześniejszy zachód 18:30” przesuwa się z zegarem → 20:30
    assert d.window.sunset.strftime("%H:%M") == "20:30" and d.limited_set
    ev.plan["shift_limits"] = False
    d2 = _day(ev)
    assert d2.window.sunset.strftime("%H:%M") == "18:30"  # limit w czasie domowym


def test_guard_earliest_light():
    ev = tr.TravelEval(plan(earliest_light="07:00:00"), WAW)  # Tokio: światło wcześniej
    ev.fraction_at = lambda _m: 0.5  # noqa: E731
    d = _day(ev)
    assert d.window.rise_start.strftime("%H:%M") == "07:00" and d.guarded


def test_fmt_shift():
    assert tr.fmt_shift(-1.5) == "−1 h 30 min" and tr.fmt_shift(0.75) == "+45 min" and tr.fmt_shift(0) == "0"


# ------------------------------------------------------------- integracja
async def _setup_sun(hass, hass_storage):
    await hass.config.async_set_time_zone("Europe/Warsaw")
    hass.config.latitude, hass.config.longitude = 52.23, 21.01
    light_on(hass, L1)
    light_off(hass, L2)
    entry, calls = await setup(hass, hass_storage)
    controller = entry.runtime_data.groups[SUB_ID]
    controller.async_set_mode("sun_home")
    await hass.async_block_till_done()
    return entry, calls, controller


async def test_travel_shifts_group(hass, hass_storage, freezer):
    freezer.move_to("2026-12-21T09:00:00+01:00")
    entry, _, controller = await _setup_sun(hass, hass_storage)
    travel = entry.runtime_data.travel
    base = controller.window()

    draft = {**travel.plan, **plan(), "target": TOKYO}
    res = travel.preview(draft)
    assert res["ready"] and res["schedule"]["full_shift"] == -8
    assert travel.plan["target"] is None  # podgląd nie zapisuje
    assert any(d["stage"] == "preparing" for d in res["days"])
    assert res["chart"]
    dep_day = next(d for d in res["days"] if d["date"] == "2026-12-22")
    assert dep_day["day_stage"] == "preparing" and dep_day["day_shift"] < 0  # rano przed wyjazdem

    await travel.async_update({**plan(earliest_light="03:00:00"), "target": TOKYO})
    await hass.async_block_till_done()
    shifted = controller.window()
    assert shifted.sunrise < base.sunrise - timedelta(hours=1)
    assert hass.states.get("sensor.zmiana_strefy_light_shift_today").state != "0"
    assert hass.states.get("sensor.zmiana_strefy_plan_stage").state == "preparing"
    assert hass.states.get("sensor.salon_phase_of_day").attributes["travel_shift"] < 0

    # „Zwykły rytm dziś” przywraca okno domowe
    await hass.services.async_call(
        "button", "press", {"entity_id": "button.zmiana_strefy_normal_rhythm_today"}, blocking=True
    )
    assert controller.window().sunrise == base.sunrise

    # słońce w miejscu docelowym: inna długość dnia niż przy samym przesunięciu
    await travel.async_update({"normal_today": None, "shift_mode": "target_sun"})
    w = controller.window()
    assert w.sunrise != shifted.sunrise or w.sunset != shifted.sunset


async def test_ws_travel(hass, hass_storage, hass_ws_client):
    light_off(hass, L1)
    light_off(hass, L2)
    entry, _ = await setup(hass, hass_storage)
    assert await async_setup_component(hass, "websocket_api", {})
    ws = await hass_ws_client(hass)
    await ws.send_json({"id": 1, "type": "rytm/travel_get"})
    res = (await ws.receive_json())["result"]
    assert res["plan"]["pre_fraction"] == 0.5 and res["plan"]["active"] is False

    await ws.send_json({"id": 2, "type": "rytm/travel_set", "dry_run": True, "plan": {"target": TOKYO}})
    res = (await ws.receive_json())["result"]
    assert res["ready"] and entry.runtime_data.travel.plan["target"] is None

    await ws.send_json({"id": 3, "type": "rytm/travel_set", "plan": {"active": True}})
    assert (await ws.receive_json())["error"]["code"] == "incomplete"

    await ws.send_json({"id": 4, "type": "rytm/travel_set", "plan": {"target": TOKYO, "active": True, "departure": "2030-01-10T08:15"}})
    res = await ws.receive_json()
    assert res["success"] and res["result"]["plan"]["active"]
    assert entry.runtime_data.travel.plan["departure"] == "2030-01-10T08:15"

    await ws.send_json({"id": 5, "type": "rytm/travel_set", "plan": {"profile": "nope"}})
    assert not (await ws.receive_json())["success"]


async def test_stay_off_suspends(hass, hass_storage, freezer):
    freezer.move_to("2026-12-28T12:00:00+01:00")
    entry, calls, controller = await _setup_sun(hass, hass_storage)
    travel = entry.runtime_data.travel
    await travel.async_update({**plan(during_stay="off"), "target": TOKYO})
    await hass.async_block_till_done()
    assert controller.target() is None
    assert hass.states.get("sensor.salon_phase_of_day").attributes["target_source"] == "off"


async def test_notification(hass, hass_storage, freezer):
    freezer.move_to("2026-12-20T07:00:00+01:00")
    entry, _, controller = await _setup_sun(hass, hass_storage)
    travel = entry.runtime_data.travel
    sent = async_mock_service(hass, "notify", "telefon")
    await travel.async_update({**plan(notify="notify.telefon", notify_time="08:00"), "target": TOKYO})
    freezer.move_to("2026-12-20T08:00:00+01:00")
    await travel._async_send_notification()  # noqa: SLF001
    await hass.async_block_till_done()
    assert len(sent) == 1
    msg = sent[0].data["message"]
    assert "Enoshima" in msg and "przygotowanie, dzień 3 z 4" in msg and "Rozjaśnianie" in msg

    freezer.move_to("2026-12-28T08:00:00+01:00")  # pobyt ze zwykłym rytmem – bez powiadomienia
    assert travel.notification_text() is None
