"""Przełącznik główny grupy."""

from __future__ import annotations

from typing import Any

from homeassistant.components.switch import SwitchEntity
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from . import RytmConfigEntry
from .entity import RytmEntity


async def async_setup_entry(
    hass: HomeAssistant,
    entry: RytmConfigEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
) -> None:
    """Dodaj encje."""
    for subentry_id, controller in entry.runtime_data.groups.items():
        async_add_entities(
            [RytmMainSwitch(controller, "enabled")], config_subentry_id=subentry_id
        )


class RytmMainSwitch(RytmEntity, SwitchEntity):
    """Wł. = ostatni aktywny tryb, wył. = tryb Wyłączony."""

    @property
    def is_on(self) -> bool:
        """Czy Rytm działa."""
        return self.controller.active

    async def async_turn_on(self, **kwargs: Any) -> None:
        """Włącz."""
        self.controller.async_set_enabled(True)

    async def async_turn_off(self, **kwargs: Any) -> None:
        """Wyłącz."""
        self.controller.async_set_enabled(False)
