"""Krzywa słońca – czyste funkcje bez zależności od Home Assistant.

Model:
- efektywny wschód = min(wschód + offset, najpóźniejszy wschód)
- efektywny zachód = max(zachód + offset, najwcześniejszy zachód)
- narastanie i opadanie są wyśrodkowane na efektywnym wschodzie/zachodzie
  (połowa przed, połowa po) – jak naturalne światło,
- noc = wartości minimalne, dzień = maksymalne,
- barwa interpolowana w miredach (równomierniej dla oka niż w kelwinach).
"""

from __future__ import annotations

from dataclasses import dataclass
import math
from datetime import date, datetime, time, timedelta, tzinfo

PHASE_NIGHT = "night"
PHASE_SUNRISE = "sunrise"
PHASE_DAY = "day"
PHASE_SUNSET = "sunset"


@dataclass(frozen=True)
class SunWindow:
    """Okna przejść na dany dzień."""

    sunrise: datetime  # efektywny wschód
    sunset: datetime  # efektywny zachód
    rise_start: datetime
    rise_end: datetime
    fall_start: datetime
    fall_end: datetime


def effective_window(
    *,
    day: date,
    tz: tzinfo,
    sunrise: datetime | None,
    sunset: datetime | None,
    sunrise_offset_min: float,
    sunset_offset_min: float,
    latest_sunrise: time,
    earliest_sunset: time,
    rise_min: float,
    fall_min: float,
) -> SunWindow:
    """Policz efektywny wschód/zachód i okna przejść.

    Gdy wschód/zachód nie występuje (dzień/noc polarna), używane są limity.
    """
    latest = datetime.combine(day, latest_sunrise, tzinfo=tz)
    earliest = datetime.combine(day, earliest_sunset, tzinfo=tz)

    if sunrise is None:
        sr = latest
    else:
        sr = min(sunrise + timedelta(minutes=sunrise_offset_min), latest)
    if sunset is None:
        ss = earliest
    else:
        ss = max(sunset + timedelta(minutes=sunset_offset_min), earliest)

    half_rise = timedelta(minutes=max(rise_min, 0) / 2)
    half_fall = timedelta(minutes=max(fall_min, 0) / 2)
    return SunWindow(
        sunrise=sr,
        sunset=ss,
        rise_start=sr - half_rise,
        rise_end=sr + half_rise,
        fall_start=ss - half_fall,
        fall_end=ss + half_fall,
    )


def _fraction(now: datetime, start: datetime, end: datetime) -> float:
    if end <= start:
        return 1.0 if now >= end else 0.0
    value = (now - start) / (end - start)
    return min(max(value, 0.0), 1.0)


SHAPE_LINEAR = "linear"
SHAPE_SMOOTH = "smooth"


def ease(value: float, shape: str) -> float:
    """Kształt przejścia: liniowy albo łagodny (wolny start i koniec)."""
    if shape == SHAPE_SMOOTH:
        return (1 - math.cos(math.pi * value)) / 2
    return value


def position(now: datetime, window: SunWindow, shape: str = SHAPE_LINEAR) -> float:
    """Pozycja w zakresie 0..1 (0 = wartości nocne, 1 = dzienne).

    Gdy okna nachodzą na siebie (bardzo krótki dzień), szczyt jest po prostu
    niższy – krzywa pozostaje ciągła.
    """
    up = ease(_fraction(now, window.rise_start, window.rise_end), shape)
    down = ease(_fraction(now, window.fall_start, window.fall_end), shape)
    return max(0.0, min(up, 1.0 - down))


def phase(now: datetime, window: SunWindow) -> str:
    """Faza dnia."""
    if window.rise_start <= now < window.rise_end:
        return PHASE_SUNRISE
    if window.fall_start <= now < window.fall_end:
        return PHASE_SUNSET
    if window.rise_end <= now < window.fall_start:
        return PHASE_DAY
    return PHASE_NIGHT


def kelvin_to_mired(kelvin: float) -> float:
    """Kelwiny → miredy."""
    return 1_000_000 / kelvin


def mired_to_kelvin(mired: float) -> float:
    """Miredy → kelwiny."""
    return 1_000_000 / mired


def interpolate(
    pos: float, b_min: float, b_max: float, k_min: float, k_max: float
) -> tuple[float, int]:
    """Jasność (%) i barwa (K) dla pozycji 0..1."""
    pos = min(max(pos, 0.0), 1.0)
    brightness = b_min + (b_max - b_min) * pos
    m_min = kelvin_to_mired(k_min)
    m_max = kelvin_to_mired(k_max)
    kelvin = mired_to_kelvin(m_min + (m_max - m_min) * pos)
    return brightness, round(kelvin)


def day_curve(
    window: SunWindow,
    day: date,
    tz: tzinfo,
    b_min: float,
    b_max: float,
    k_min: float,
    k_max: float,
    step_min: int = 15,
    shape: str = SHAPE_LINEAR,
) -> list[list[float]]:
    """Punkty krzywej doby: [minuta od północy, jasność %, barwa K].

    Zawiera punkty co `step_min` oraz granice okien przejść (ostre załamania).
    """
    midnight = datetime.combine(day, time(0), tzinfo=tz)
    minutes: set[float] = set(range(0, 24 * 60 + 1, step_min))
    if shape == SHAPE_SMOOTH:
        # gęściej w oknach przejść, żeby łagodny kształt był widoczny na wykresie
        for start, end in (
            (window.rise_start, window.rise_end),
            (window.fall_start, window.fall_end),
        ):
            first = (start - midnight).total_seconds() / 60
            last = (end - midnight).total_seconds() / 60
            for i in range(1, 8):
                minute = first + (last - first) * i / 8
                if 0 <= minute <= 24 * 60:
                    minutes.add(round(minute, 1))
    for edge in (
        window.rise_start,
        window.rise_end,
        window.fall_start,
        window.fall_end,
    ):
        minute = (edge - midnight).total_seconds() / 60
        if 0 <= minute <= 24 * 60:
            minutes.add(round(minute, 1))
    points: list[list[float]] = []
    for minute in sorted(minutes):
        moment = midnight + timedelta(minutes=minute)
        b, k = interpolate(position(moment, window, shape), b_min, b_max, k_min, k_max)
        points.append([minute, round(b, 1), k])
    return points
