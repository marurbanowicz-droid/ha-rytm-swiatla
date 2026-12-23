"""Godziny: limity wschodu i zachodu, początek i koniec snu."""

from __future__ import annotations

from datetime import time

from homeassistant.components.time import TimeEntity
from homeassistant.const import EntityCategory
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from . import RytmConfigEntry
from .const import (
    S_EARLIEST_SUNSET,
    S_LATEST_SUNRISE,
    S_SLEEP_END,
    S_SLEEP_START,
)
from .controller import GroupController
from .entity import RytmEntity


async def async_setup_entry(
    hass: HomeAssistant,
    entry: RytmConfigEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
) -> None:
    """Dodaj encje."""
    for subentry_id, controller in entry.runtime_data.groups.items():
        async_add_entities(
            [
                RytmTime(controller, "latest_sunrise", S_LATEST_SUNRISE),
                RytmTime(controller, "earliest_sunset", S_EARLIEST_SUNSET),
                RytmTime(controller, "sleep_start", S_SLEEP_START),
                RytmTime(controller, "sleep_end", S_SLEEP_END),
            ],
            config_subentry_id=subentry_id,
        )


class RytmTime(RytmEntity, TimeEntity):
    """Godzina zapisywana w .storage."""

    _attr_entity_category = EntityCategory.CONFIG

    def __init__(self, controller: GroupController, key: str, setting: str) -> None:
        """Utwórz encję."""
        super().__init__(controller, key)
        self._setting = setting

    @property
    def native_value(self) -> time:
        """Godzina."""
        return time.fromisoformat(str(self.controller.settings[self._setting]))

    async def async_set_value(self, value: time) -> None:
        """Zmień godzinę."""
        self.controller.async_set_setting(self._setting, value.isoformat())
