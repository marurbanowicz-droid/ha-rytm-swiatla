"""Ustawienia liczbowe grupy."""

from __future__ import annotations

from dataclasses import dataclass

from homeassistant.components.number import (
    NumberEntity,
    NumberEntityDescription,
    NumberMode,
)
from homeassistant.const import DEGREE, PERCENTAGE, EntityCategory, UnitOfTime
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from . import RytmConfigEntry
from .const import (
    S_BRIGHTNESS_MAX,
    S_BRIGHTNESS_MIN,
    S_FALL_MINUTES,
    S_KELVIN_MAX,
    S_KELVIN_MIN,
    S_LATITUDE,
    S_LONGITUDE,
    S_SLEEP_BRIGHTNESS,
    S_SLEEP_FADE,
    S_SLEEP_KELVIN,
    S_MANUAL_BRIGHTNESS,
    S_MANUAL_KELVIN,
    S_RISE_MINUTES,
    S_SUNRISE_OFFSET,
    S_SUNSET_OFFSET,
)
from .controller import GroupController
from .entity import RytmEntity

KELVIN = "K"


@dataclass(frozen=True, kw_only=True)
class RytmNumberDescription(NumberEntityDescription):
    """Opis ustawienia."""

    setting: str
    integer: bool = True


def _desc(
    key: str,
    setting: str,
    lo: float,
    hi: float,
    step: float,
    unit: str,
    mode: NumberMode = NumberMode.SLIDER,
    config: bool = True,
    integer: bool = True,
) -> RytmNumberDescription:
    return RytmNumberDescription(
        key=key,
        integer=integer,
        translation_key=key,
        setting=setting,
        native_min_value=lo,
        native_max_value=hi,
        native_step=step,
        native_unit_of_measurement=unit,
        mode=mode,
        entity_category=EntityCategory.CONFIG if config else None,
    )


DESCRIPTIONS: tuple[RytmNumberDescription, ...] = (
    _desc("manual_brightness", S_MANUAL_BRIGHTNESS, 1, 100, 1, PERCENTAGE, config=False),
    _desc("manual_color_temp", S_MANUAL_KELVIN, 2000, 6500, 50, KELVIN, config=False),
    _desc("brightness_min", S_BRIGHTNESS_MIN, 1, 100, 1, PERCENTAGE),
    _desc("brightness_max", S_BRIGHTNESS_MAX, 1, 100, 1, PERCENTAGE),
    _desc("color_temp_min", S_KELVIN_MIN, 2000, 6500, 50, KELVIN),
    _desc("color_temp_max", S_KELVIN_MAX, 2000, 6500, 50, KELVIN),
    _desc("sunrise_offset", S_SUNRISE_OFFSET, -180, 180, 5, UnitOfTime.MINUTES, NumberMode.BOX),
    _desc("sunset_offset", S_SUNSET_OFFSET, -180, 180, 5, UnitOfTime.MINUTES, NumberMode.BOX),
    _desc("rise_duration", S_RISE_MINUTES, 0, 240, 5, UnitOfTime.MINUTES, NumberMode.BOX),
    _desc("fall_duration", S_FALL_MINUTES, 0, 240, 5, UnitOfTime.MINUTES, NumberMode.BOX),
    _desc("sleep_brightness", S_SLEEP_BRIGHTNESS, 1, 100, 1, PERCENTAGE),
    _desc("sleep_color_temp", S_SLEEP_KELVIN, 2000, 6500, 50, KELVIN),
    _desc("sleep_fade", S_SLEEP_FADE, 0, 120, 5, UnitOfTime.MINUTES, NumberMode.BOX),
    _desc("latitude", S_LATITUDE, -90, 90, 0.0001, DEGREE, NumberMode.BOX, integer=False),
    _desc("longitude", S_LONGITUDE, -180, 180, 0.0001, DEGREE, NumberMode.BOX, integer=False),
)

_HOME_DEFAULT = {S_LATITUDE: "latitude", S_LONGITUDE: "longitude"}


async def async_setup_entry(
    hass: HomeAssistant,
    entry: RytmConfigEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
) -> None:
    """Dodaj encje."""
    for subentry_id, controller in entry.runtime_data.groups.items():
        async_add_entities(
            [RytmNumber(controller, desc) for desc in DESCRIPTIONS],
            config_subentry_id=subentry_id,
        )


class RytmNumber(RytmEntity, NumberEntity):
    """Ustawienie liczbowe zapisywane w .storage."""

    entity_description: RytmNumberDescription

    def __init__(
        self, controller: GroupController, description: RytmNumberDescription
    ) -> None:
        """Utwórz encję."""
        super().__init__(controller, description.key)
        self.entity_description = description

    @property
    def native_value(self) -> float:
        """Wartość (dla współrzędnych bez ustawienia: współrzędne domu)."""
        setting = self.entity_description.setting
        value = self.controller.settings.get(setting)
        if value is None and setting in _HOME_DEFAULT:
            value = getattr(self.hass.config, _HOME_DEFAULT[setting])
        return float(value)

    async def async_set_native_value(self, value: float) -> None:
        """Zmień wartość."""
        if self.entity_description.integer:
            value = int(round(value))
        else:
            value = round(float(value), 5)
        self.controller.async_set_setting(self.entity_description.setting, value)
