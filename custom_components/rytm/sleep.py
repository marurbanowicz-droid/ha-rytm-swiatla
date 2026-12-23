"""Godziny snu – czyste funkcje bez zależności od Home Assistant.

Okno snu ma początek i koniec oraz dwa przejścia: światła dochodzą do wartości
snu PRZED początkiem (`fade_in`) i wracają do zwykłych wartości PO końcu
(`fade_out`). Włączony ręcznie Sen to okno bez przejścia na początku.
"""

from __future__ import annotations

from collections.abc import Iterable
from dataclasses import dataclass
from datetime import UTC, date, datetime, time, timedelta, tzinfo

from . import curve


@dataclass(frozen=True)
class SleepWindow:
    """Jedno okno snu (chwile w UTC, przejścia w minutach)."""

    start: datetime
    end: datetime
    fade_in: float = 0
    fade_out: float = 0
    forced: bool = False  # włączony przełącznikiem, nie z harmonogramu

    def contains(self, moment: datetime) -> bool:
        """Czy to czas snu (bez przejść)."""
        return self.start <= moment < self.end

    def touches(self, moment: datetime) -> bool:
        """Czy to czas snu lub jedno z przejść."""
        return (
            self.start - timedelta(minutes=self.fade_in)
            <= moment
            < self.end + timedelta(minutes=self.fade_out)
        )


def scheduled_window(
    day: date, tz: tzinfo, start: time, end: time, fade: float
) -> SleepWindow | None:
    """Okno snu zaczynające się danego dnia (koniec może wypaść nazajutrz).

    Ta sama godzina początku i końca oznacza brak snu, a nie całą dobę.
    """
    if start == end:
        return None
    end_day = day if end > start else day + timedelta(days=1)
    fade = max(float(fade), 0)
    return SleepWindow(
        start=datetime.combine(day, start, tzinfo=tz).astimezone(UTC),
        end=datetime.combine(end_day, end, tzinfo=tz).astimezone(UTC),
        fade_in=fade,
        fade_out=fade,
    )


def weight(
    moment: datetime, windows: Iterable[SleepWindow], shape: str = curve.SHAPE_LINEAR
) -> float:
    """Udział wartości snu 0..1 (0 = zwykły rytm, 1 = sen)."""
    best = 0.0
    for w in windows:
        if w.contains(moment):
            return 1.0
        if not w.touches(moment):
            continue
        if moment < w.start:
            left = (w.start - moment).total_seconds() / 60
            value = 1 - left / w.fade_in
        else:
            value = 1 - (moment - w.end).total_seconds() / 60 / w.fade_out
        best = max(best, curve.ease(min(max(value, 0.0), 1.0), shape))
    return best


def blend(
    base: tuple[float, float], sleep: tuple[float, float], share: float
) -> tuple[float, int]:
    """Wartości między zwykłymi a snem (barwa w miredach, jak w krzywej)."""
    if share <= 0:
        return float(base[0]), int(base[1])
    if share >= 1:
        return float(sleep[0]), int(sleep[1])
    m1, m2 = curve.kelvin_to_mired(base[1]), curve.kelvin_to_mired(sleep[1])
    return (
        base[0] + (sleep[0] - base[0]) * share,
        round(curve.mired_to_kelvin(m1 + (m2 - m1) * share)),
    )
