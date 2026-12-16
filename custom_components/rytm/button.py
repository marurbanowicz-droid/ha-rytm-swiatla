"""Przyciski Zastosuj i Wznów."""

from __future__ import annotations

from homeassistant.components.button import ButtonEntity
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from . import RytmConfigEntry
from .controller import QUICK_TRANSITION
from .entity import RytmEntity, RytmTravelEntity


async def async_setup_entry(
    hass: HomeAssistant,
    entry: RytmConfigEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
) -> None:
    """Dodaj encje."""
    travel = entry.runtime_data.travel
    async_add_entities(
        [RytmTravelNormalToday(travel, "travel_normal_today"), RytmTravelEnd(travel, "travel_end")]
    )
    for subentry_id, controller in entry.runtime_data.groups.items():
        async_add_entities(
            [RytmApplyButton(controller, "apply"), RytmResumeButton(controller, "resume")],
            config_subentry_id=subentry_id,
        )


class RytmApplyButton(RytmEntity, ButtonEntity):
    """Zastosuj teraz – tylko świecące i niewstrzymane, nigdy nie zapala."""

    async def async_press(self) -> None:
        """Naciśnięcie."""
        await self.controller.async_apply(transition=QUICK_TRANSITION, force=True)


class RytmResumeButton(RytmEntity, ButtonEntity):
    """Zdejmij wstrzymania w grupie."""

    async def async_press(self) -> None:
        """Naciśnięcie."""
        await self.controller.async_resume()


class RytmTravelNormalToday(RytmTravelEntity, ButtonEntity):
    """Dziś zwykły rytm – plan wraca jutro."""

    async def async_press(self) -> None:
        """Naciśnięcie."""
        self.travel.async_normal_today()


class RytmTravelEnd(RytmTravelEntity, ButtonEntity):
    """Zakończ plan (wyłącza go)."""

    async def async_press(self) -> None:
        """Naciśnięcie."""
        self.travel.async_set_active(False)
