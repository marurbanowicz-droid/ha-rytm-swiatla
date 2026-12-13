"""Testy krzywej słońca."""

from datetime import date, datetime, time, timedelta
from zoneinfo import ZoneInfo

import pytest

from custom_components.rytm import curve

TZ = ZoneInfo("Europe/Warsaw")
DAY = date(2026, 12, 13)


def at(h: int, m: int = 0) -> datetime:
    return datetime(2026, 12, 13, h, m, tzinfo=TZ)


def window(**kw):
    params = dict(
        day=DAY,
        tz=TZ,
        sunrise=at(7, 40),
        sunset=at(15, 30),
        sunrise_offset_min=0,
        sunset_offset_min=-30,
        latest_sunrise=time(8, 0),
        earliest_sunset=time(18, 30),
        rise_min=60,
        fall_min=90,
    )
    params.update(kw)
    return curve.effective_window(**params)


def test_limits_winter():
    w = window()
    assert w.sunrise == at(7, 40)  # wcześniej niż limit 08:00
    assert w.sunset == at(18, 30)  # 15:00 < 18:30 → limit
    # okna wyśrodkowane
    assert w.rise_start == at(7, 10) and w.rise_end == at(8, 10)
    assert w.fall_start == at(17, 45) and w.fall_end == at(19, 15)


def test_latest_sunrise_caps():
    w = window(sunrise=at(8, 30))
    assert w.sunrise == at(8, 0)


def test_summer_uses_real_events():
    w = window(sunrise=at(4, 15), sunset=at(21, 0))
    assert w.sunrise == at(4, 15)
    assert w.sunset == at(20, 30)


def test_polar_fallback():
    w = window(sunrise=None, sunset=None)
    assert w.sunrise == at(8, 0) and w.sunset == at(18, 30)


@pytest.mark.parametrize(
    ("moment", "expected_pos", "expected_phase"),
    [
        (at(3), 0.0, curve.PHASE_NIGHT),
        (at(7, 40), 0.5, curve.PHASE_SUNRISE),  # połowa narastania w chwili wschodu
        (at(12), 1.0, curve.PHASE_DAY),
        (at(18, 30), 0.5, curve.PHASE_SUNSET),  # połowa opadania w chwili zachodu
        (at(20), 0.0, curve.PHASE_NIGHT),
    ],
)
def test_position_and_phase(moment, expected_pos, expected_phase):
    w = window()
    assert curve.position(moment, w) == pytest.approx(expected_pos)
    assert curve.phase(moment, w) == expected_phase


def test_overlap_keeps_curve_continuous():
    w = window(
        sunrise=at(11), sunset=at(12), latest_sunrise=time(12),
        earliest_sunset=time(11), sunset_offset_min=0, rise_min=120, fall_min=120,
    )
    peak = max(curve.position(at(10) + timedelta(minutes=m), w) for m in range(0, 180, 5))
    assert 0 < peak < 1


def test_interpolate_mired():
    b, k = curve.interpolate(0.5, 25, 100, 2200, 4500)
    assert b == pytest.approx(62.5)
    # środek w miredach (≈ 2956 K), a nie w kelwinach (3350 K)
    assert 2900 < k < 3000
    assert curve.interpolate(0, 25, 100, 2200, 4500) == (25, 2200)
    assert curve.interpolate(1, 25, 100, 2200, 4500) == (100, 4500)


def test_day_curve_contains_edges():
    w = window()
    pts = curve.day_curve(w, DAY, TZ, 25, 100, 2200, 4500)
    minutes = [p[0] for p in pts]
    assert minutes[0] == 0 and minutes[-1] == 1440
    assert 7 * 60 + 10 in minutes and 19 * 60 + 15 in minutes
