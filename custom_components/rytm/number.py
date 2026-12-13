"""Ustawienia liczbowe grupy."""

from __future__ import annotations

from dataclasses import dataclass

from homeassistant.components.number import (
    NumberEntity,
    NumberEntityDescription,
    NumberMode,
)
from homeassistant.const import PERCENTAGE, EntityCategory, UnitOfTime
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from . import RytmConfigEntry
from .const import (
    S_BRIGHTNESS_MAX,
    S_BRIGHTNESS_MIN,
    S_FALL_MINUTES,
    S_KELVIN_MAX,
    S_KELVIN_MIN,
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


def _desc(
    key: str,
    setting: str,
    lo: float,
    hi: float,
    step: float,
    unit: str,
    mode: NumberMode = NumberMode.SLIDER,
    config: bool = True,
) -> RytmNumberDescription:
    return RytmNumberDescription(
        key=key,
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
)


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
        """Wartość."""
        return float(self.controller.settings[self.entity_description.setting])

    async def async_set_native_value(self, value: float) -> None:
        """Zmień wartość."""
        value = int(round(value))
        self.controller.async_set_setting(self.entity_description.setting, value)
