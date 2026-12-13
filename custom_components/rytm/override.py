"""Logika wykrywania przejęcia światła (czyste funkcje)."""

from __future__ import annotations

from collections.abc import Iterable, Mapping
from dataclasses import dataclass
from typing import Any


@dataclass
class Expectation:
    """Czego Rytm oczekuje od światła po wysłaniu komendy."""

    start_brightness: int | None
    target_brightness: int | None
    start_mired: float | None
    target_mired: float | None
    sent_at: float  # znacznik czasu (s)
    transition: float  # s


def _outside(
    value: float | None,
    start: float | None,
    target: float | None,
    tolerance: float,
    in_transition: bool,
) -> bool:
    if value is None or target is None:
        return False
    if in_transition and start is not None:
        low = min(start, target) - tolerance
        high = max(start, target) + tolerance
    else:
        low = target - tolerance
        high = target + tolerance
    return not low <= value <= high


def deviates(
    expectation: Expectation,
    now: float,
    brightness: int | None,
    mired: float | None,
    *,
    tolerance_brightness: float,
    tolerance_mired: float,
    grace: float,
) -> bool:
    """Czy zgłoszony stan odbiega od oczekiwanego.

    W trakcie przejścia Rytmu (plus margines) akceptowane są wartości pośrednie
    między startem a celem; po nim tylko cel ± tolerancja.
    """
    in_transition = now < expectation.sent_at + expectation.transition + grace
    return _outside(
        brightness,
        expectation.start_brightness,
        expectation.target_brightness,
        tolerance_brightness,
        in_transition,
    ) or _outside(
        mired,
        expectation.start_mired,
        expectation.target_mired,
        tolerance_mired,
        in_transition,
    )


def is_override_call(
    service_data: Mapping[str, Any], override_params: Iterable[str]
) -> bool:
    """Czy wywołanie light.turn_on/toggle ustawia jasność lub barwę."""
    return any(key in service_data for key in override_params)
