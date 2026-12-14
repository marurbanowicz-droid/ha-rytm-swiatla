"""Wybory: tryb, strefa, kształt krzywej, co sterować."""

from __future__ import annotations

from homeassistant.components.select import SelectEntity

from homeassistant.const import ATTR_FRIENDLY_NAME, EntityCategory
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from . import RytmConfigEntry
ZONE_DOMAIN = "zone"

from .const import CONTROLS, MODES, S_CONTROL, S_SHAPE, S_ZONE, SHAPES, ZONE_COORDINATES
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
                RytmModeSelect(controller, "mode"),
                RytmZoneSelect(controller, "zone"),
                RytmSettingSelect(controller, "curve_shape", S_SHAPE, SHAPES),
                RytmSettingSelect(controller, "control", S_CONTROL, CONTROLS),
            ],
            config_subentry_id=subentry_id,
        )


class RytmModeSelect(RytmEntity, SelectEntity):
    """Tryb: Wyłączony / Ręczny / Słońce (dom) / Słońce (inna strefa)."""

    _attr_options = MODES

    @property
    def current_option(self) -> str:
        """Bieżący tryb."""
        return self.controller.mode

    async def async_select_option(self, option: str) -> None:
        """Zmień tryb."""
        self.controller.async_set_mode(option)


class RytmSettingSelect(RytmEntity, SelectEntity):
    """Wybór zapisywany w .storage."""

    _attr_entity_category = EntityCategory.CONFIG

    def __init__(
        self, controller: GroupController, key: str, setting: str, options: list[str]
    ) -> None:
        """Utwórz encję."""
        super().__init__(controller, key)
        self._setting = setting
        self._attr_options = options

    @property
    def current_option(self) -> str:
        """Wartość."""
        return self.controller.settings[self._setting]

    async def async_select_option(self, option: str) -> None:
        """Zmień wartość."""
        self.controller.async_set_setting(self._setting, option)


class RytmZoneSelect(RytmEntity, SelectEntity):
    """Strefa dla trybu „Słońce (inna strefa)”: zone.* albo własne współrzędne.

    Opcje to nazwy stref (czytelne w panelu); zapisywany jest identyfikator encji.
    """

    _attr_entity_category = EntityCategory.CONFIG

    def _zones(self) -> dict[str, str]:
        """Nazwa opcji → entity_id strefy."""
        result: dict[str, str] = {}
        for state in sorted(
            self.hass.states.async_all(ZONE_DOMAIN), key=lambda st: st.entity_id
        ):
            name = state.attributes.get(ATTR_FRIENDLY_NAME) or state.entity_id
            if name in result or name == ZONE_COORDINATES:
                name = f"{name} ({state.entity_id})"
            result[name] = state.entity_id
        return result

    @property
    def options(self) -> list[str]:
        """Współrzędne + wszystkie strefy."""
        opts = [ZONE_COORDINATES, *self._zones()]
        current = self.current_option
        if current not in opts:
            opts.append(current)
        return opts

    @property
    def current_option(self) -> str:
        """Wybrana strefa."""
        zone = self.controller.settings.get(S_ZONE, ZONE_COORDINATES)
        if zone == ZONE_COORDINATES:
            return ZONE_COORDINATES
        for name, entity_id in self._zones().items():
            if entity_id == zone:
                return name
        return zone

    @property
    def extra_state_attributes(self) -> dict[str, str | None]:
        """Identyfikator wybranej strefy."""
        zone = self.controller.settings.get(S_ZONE, ZONE_COORDINATES)
        return {"zone_entity": None if zone == ZONE_COORDINATES else zone}

    async def async_select_option(self, option: str) -> None:
        """Zmień strefę."""
        value = self._zones().get(option, option)
        self.controller.async_set_setting(S_ZONE, value)
