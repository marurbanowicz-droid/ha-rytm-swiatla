"""Przyciski Zastosuj i Wznów."""

from __future__ import annotations

from homeassistant.components.button import ButtonEntity
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from . import RytmConfigEntry
from .controller import QUICK_TRANSITION
from .entity import RytmEntity


async def async_setup_entry(
    hass: HomeAssistant,
    entry: RytmConfigEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
) -> None:
    """Dodaj encje."""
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
