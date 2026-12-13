"""Wybór trybu."""

from __future__ import annotations

from homeassistant.components.select import SelectEntity
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from . import RytmConfigEntry
from .const import MODES
from .entity import RytmEntity


async def async_setup_entry(
    hass: HomeAssistant,
    entry: RytmConfigEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
) -> None:
    """Dodaj encje."""
    for subentry_id, controller in entry.runtime_data.groups.items():
        async_add_entities(
            [RytmModeSelect(controller, "mode")], config_subentry_id=subentry_id
        )


class RytmModeSelect(RytmEntity, SelectEntity):
    """Tryb: Wyłączony / Ręczny / Słońce (dom)."""

    _attr_options = MODES

    @property
    def current_option(self) -> str:
        """Bieżący tryb."""
        return self.controller.mode

    async def async_select_option(self, option: str) -> None:
        """Zmień tryb."""
        self.controller.async_set_mode(option)
