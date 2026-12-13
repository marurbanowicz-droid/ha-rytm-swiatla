"""Sensory grupy."""

from __future__ import annotations

from datetime import datetime
from typing import Any

from homeassistant.components.sensor import (
    SensorDeviceClass,
    SensorEntity,
    SensorStateClass,
)
from homeassistant.const import PERCENTAGE
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from . import RytmConfigEntry
from . import curve
from .const import (
    PHASES,
    S_BRIGHTNESS_MAX,
    S_BRIGHTNESS_MIN,
    S_KELVIN_MAX,
    S_KELVIN_MIN,
)
from .entity import RytmEntity


async def async_setup_entry(
    hass: HomeAssistant,
    entry: RytmConfigEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
) -> None:
    """Dodaj encje."""
    for subentry_id, c in entry.runtime_data.groups.items():
        async_add_entities(
            [
                RytmBrightnessSensor(c, "current_brightness"),
                RytmColorTempSensor(c, "current_color_temp"),
                RytmPhaseSensor(c, "phase"),
                RytmSunEventSensor(c, "sunrise_effective", sunrise=True),
                RytmSunEventSensor(c, "sunset_effective", sunrise=False),
                RytmPausedSensor(c, "paused_count"),
            ],
            config_subentry_id=subentry_id,
        )


def _position(value: float, low: float, high: float) -> float:
    if high == low:
        return 100.0
    return round(min(max((value - low) / (high - low), 0.0), 1.0) * 100, 1)


class RytmBrightnessSensor(RytmEntity, SensorEntity):
    """Jasność, którą Rytm ustawia teraz."""

    _attr_native_unit_of_measurement = PERCENTAGE
    _attr_state_class = SensorStateClass.MEASUREMENT

    @property
    def native_value(self) -> float | None:
        """Wartość."""
        tgt = self.controller.target()
        return None if tgt is None else round(tgt[0], 1)

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        """Zakres i pozycja w zakresie."""
        s = self.controller.settings
        low, high = float(s[S_BRIGHTNESS_MIN]), float(s[S_BRIGHTNESS_MAX])
        tgt = self.controller.target()
        return {
            "min": low,
            "max": high,
            "position": None if tgt is None else _position(tgt[0], low, high),
        }


class RytmColorTempSensor(RytmEntity, SensorEntity):
    """Barwa, którą Rytm ustawia teraz."""

    _attr_native_unit_of_measurement = "K"
    _attr_state_class = SensorStateClass.MEASUREMENT

    @property
    def native_value(self) -> int | None:
        """Wartość."""
        tgt = self.controller.target()
        return None if tgt is None else tgt[1]

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        """Zakres i pozycja w zakresie (liczona w miredach)."""
        s = self.controller.settings
        low, high = float(s[S_KELVIN_MIN]), float(s[S_KELVIN_MAX])
        tgt = self.controller.target()
        position = None
        if tgt is not None:
            position = _position(
                curve.kelvin_to_mired(tgt[1]),
                curve.kelvin_to_mired(low),
                curve.kelvin_to_mired(high),
            )
        return {"min": low, "max": high, "position": position}


class RytmPhaseSensor(RytmEntity, SensorEntity):
    """Faza dnia + dane krzywej doby (dla wykresów)."""

    _attr_device_class = SensorDeviceClass.ENUM
    _attr_options = PHASES
    _unrecorded_attributes = frozenset(
        {"curve", "rise_start", "rise_end", "fall_start", "fall_end"}
    )

    @property
    def native_value(self) -> str:
        """Faza."""
        return self.controller.phase()

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        """Granice przejść i punkty krzywej [minuta, jasność %, barwa K]."""
        w = self.controller.window()
        return {
            "rise_start": w.rise_start.isoformat(),
            "rise_end": w.rise_end.isoformat(),
            "fall_start": w.fall_start.isoformat(),
            "fall_end": w.fall_end.isoformat(),
            "curve": self.controller.day_curve(),
        }


class RytmSunEventSensor(RytmEntity, SensorEntity):
    """Efektywny wschód/zachód (po offsecie i limicie)."""

    _attr_device_class = SensorDeviceClass.TIMESTAMP

    def __init__(self, controller, key: str, *, sunrise: bool) -> None:
        """Utwórz encję."""
        super().__init__(controller, key)
        self._sunrise = sunrise

    @property
    def native_value(self) -> datetime:
        """Moment."""
        w = self.controller.window()
        return w.sunrise if self._sunrise else w.sunset


class RytmPausedSensor(RytmEntity, SensorEntity):
    """Liczba wstrzymanych świateł."""

    _attr_state_class = SensorStateClass.MEASUREMENT

    @property
    def native_value(self) -> int:
        """Liczba."""
        return len(self.controller.paused)

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        """Lista wstrzymanych świateł."""
        return {"lights": sorted(self.controller.paused)}
