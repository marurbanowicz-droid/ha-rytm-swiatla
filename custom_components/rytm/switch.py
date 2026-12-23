"""Przełącznik główny grupy."""

from __future__ import annotations

from typing import Any

from homeassistant.components.switch import SwitchEntity
from homeassistant.const import EntityCategory
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from . import RytmConfigEntry
from .const import S_SLEEP_SCHEDULE
from .entity import RytmEntity, RytmTravelEntity


async def async_setup_entry(
    hass: HomeAssistant,
    entry: RytmConfigEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
) -> None:
    """Dodaj encje."""
    async_add_entities([RytmTravelSwitch(entry.runtime_data.travel, "travel_active")])
    for subentry_id, controller in entry.runtime_data.groups.items():
        async_add_entities(
            [
                RytmMainSwitch(controller, "enabled"),
                RytmSleepSwitch(controller, "sleep"),
                RytmSleepScheduleSwitch(controller, "sleep_schedule"),
            ],
            config_subentry_id=subentry_id,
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


class RytmSleepSwitch(RytmEntity, SwitchEntity):
    """Sen: stała, przygaszona i ciepła wartość w każdym aktywnym trybie."""

    @property
    def is_on(self) -> bool:
        """Czy Sen jest włączony."""
        return self.controller.sleep

    async def async_turn_on(self, **kwargs: Any) -> None:
        """Włącz."""
        self.controller.async_set_sleep(True)

    async def async_turn_off(self, **kwargs: Any) -> None:
        """Wyłącz."""
        self.controller.async_set_sleep(False)


class RytmSleepScheduleSwitch(RytmEntity, SwitchEntity):
    """Sen włącza się i wyłącza sam według godzin snu."""

    _attr_entity_category = EntityCategory.CONFIG

    @property
    def is_on(self) -> bool:
        """Czy godziny snu działają."""
        return bool(self.controller.settings[S_SLEEP_SCHEDULE])

    async def async_turn_on(self, **kwargs: Any) -> None:
        """Włącz."""
        self.controller.async_set_setting(S_SLEEP_SCHEDULE, True)

    async def async_turn_off(self, **kwargs: Any) -> None:
        """Wyłącz."""
        self.controller.async_set_setting(S_SLEEP_SCHEDULE, False)


class RytmTravelSwitch(RytmTravelEntity, SwitchEntity):
    """Plan zmiany strefy aktywny."""

    @property
    def is_on(self) -> bool:
        """Czy plan jest włączony."""
        return bool(self.travel.plan.get("active"))

    @property
    def available(self) -> bool:
        """Plan musi mieć cel i datę wyjazdu."""
        return self.travel.eval.ready

    async def async_turn_on(self, **kwargs: Any) -> None:
        """Włącz plan."""
        self.travel.async_set_active(True)

    async def async_turn_off(self, **kwargs: Any) -> None:
        """Wyłącz plan."""
        self.travel.async_set_active(False)
