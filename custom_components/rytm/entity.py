"""Wspólna baza encji Rytmu."""

from __future__ import annotations

from homeassistant.helpers.device_registry import DeviceEntryType, DeviceInfo
from homeassistant.helpers.entity import Entity

from .const import DOMAIN
from .controller import GroupController
from .travel_manager import TravelManager


class RytmEntity(Entity):
    """Encja należąca do jednej grupy (urządzenia)."""

    _attr_has_entity_name = True
    _attr_should_poll = False

    def __init__(self, controller: GroupController, key: str) -> None:
        """Utwórz encję."""
        self.controller = controller
        self._attr_translation_key = key
        self._attr_unique_id = f"{controller.subentry_id}_{key}"
        self._attr_device_info = DeviceInfo(
            identifiers={(DOMAIN, controller.subentry_id)},
            name=controller.name,
            manufacturer="Rytm światła",
            model="Grupa świateł",
            entry_type=DeviceEntryType.SERVICE,
        )

    async def async_added_to_hass(self) -> None:
        """Odświeżaj stan po każdej zmianie w kontrolerze."""
        self.async_on_remove(
            self.controller.async_add_listener(self.async_write_ha_state)
        )


class RytmTravelEntity(Entity):
    """Encja planu zmiany strefy (urządzenie wspólne dla integracji)."""

    _attr_has_entity_name = True
    _attr_should_poll = False

    def __init__(self, travel: TravelManager, key: str) -> None:
        """Utwórz encję."""
        self.travel = travel
        self._attr_translation_key = key
        self._attr_unique_id = f"{travel.entry.entry_id}_travel_{key}"
        self._attr_device_info = DeviceInfo(
            identifiers={(DOMAIN, f"{travel.entry.entry_id}_travel")},
            name="Zmiana strefy",
            manufacturer="Rytm światła",
            model="Plan podróży",
            entry_type=DeviceEntryType.SERVICE,
        )

    async def async_added_to_hass(self) -> None:
        """Odświeżaj stan po zmianach planu."""
        self.async_on_remove(self.travel.async_add_listener(self.async_write_ha_state))
