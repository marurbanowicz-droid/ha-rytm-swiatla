"""Rytm światła – jasność i barwa według rytmu słońca."""

from __future__ import annotations

from dataclasses import dataclass, field

import voluptuous as vol

from homeassistant.config_entries import ConfigEntry
from homeassistant.const import ATTR_ENTITY_ID, Platform
from homeassistant.core import HomeAssistant, ServiceCall, callback
from homeassistant.exceptions import ServiceValidationError
from homeassistant.helpers import config_validation as cv, entity_registry as er
from homeassistant.helpers.typing import ConfigType

from .const import (
    DOMAIN,
    MODE_MANUAL,
    S_MANUAL_BRIGHTNESS,
    S_MANUAL_KELVIN,
    SERVICE_APPLY,
    SERVICE_PAUSE,
    SERVICE_RESUME,
    SERVICE_SET_MANUAL,
    SUBENTRY_GROUP,
)
from .controller import GroupController
from .storage import RytmStore

PLATFORMS: list[Platform] = [
    Platform.BUTTON,
    Platform.NUMBER,
    Platform.SELECT,
    Platform.SENSOR,
    Platform.SWITCH,
    Platform.TIME,
]

CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)


@dataclass
class RytmData:
    """Dane uruchomieniowe wpisu."""

    store: RytmStore
    groups: dict[str, GroupController] = field(default_factory=dict)


type RytmConfigEntry = ConfigEntry[RytmData]


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    """Zarejestruj usługi integracji."""
    _register_services(hass)
    return True


async def async_setup_entry(hass: HomeAssistant, entry: RytmConfigEntry) -> bool:
    """Uruchom wszystkie grupy."""
    store = RytmStore(hass, entry.entry_id)
    await store.async_load()
    data = RytmData(store=store)
    for subentry_id, subentry in entry.subentries.items():
        if subentry.subentry_type != SUBENTRY_GROUP:
            continue
        data.groups[subentry_id] = GroupController(hass, entry, subentry, store)
    store.prune(set(data.groups))
    entry.runtime_data = data

    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    for controller in data.groups.values():
        await controller.async_start()
        entry.async_on_unload(controller.async_stop)

    # Dodanie/zmiana/usunięcie grupy → przeładowanie wpisu
    entry.async_on_unload(entry.add_update_listener(_async_reload))
    return True


async def _async_reload(hass: HomeAssistant, entry: RytmConfigEntry) -> None:
    await hass.config_entries.async_reload(entry.entry_id)


async def async_unload_entry(hass: HomeAssistant, entry: RytmConfigEntry) -> bool:
    """Zatrzymaj wpis."""
    return await hass.config_entries.async_unload_platforms(entry, PLATFORMS)


async def async_remove_entry(hass: HomeAssistant, entry: RytmConfigEntry) -> None:
    """Usuń plik ustawień przy usuwaniu integracji."""
    await RytmStore(hass, entry.entry_id).async_remove()


# ---------------------------------------------------------------------- usługi
TARGET_SCHEMA = {vol.Required(ATTR_ENTITY_ID): cv.entity_ids}

SET_MANUAL_SCHEMA = vol.Schema(
    {
        **TARGET_SCHEMA,
        vol.Optional("brightness_pct"): vol.All(vol.Coerce(int), vol.Range(1, 100)),
        vol.Optional("color_temp_kelvin"): vol.All(
            vol.Coerce(int), vol.Range(2000, 6500)
        ),
        vol.Optional("activate", default=False): cv.boolean,
    }
)


@callback
def _resolve(
    hass: HomeAssistant, entity_ids: list[str]
) -> dict[GroupController, set[str] | None]:
    """Zamień entity_id na grupy.

    - encja Rytmu (np. select trybu) → cała grupa (None),
    - światło należące do grupy → to światło.
    """
    registry = er.async_get(hass)
    result: dict[GroupController, set[str] | None] = {}
    controllers = [
        controller
        for entry in hass.config_entries.async_loaded_entries(DOMAIN)
        for controller in entry.runtime_data.groups.values()
    ]
    for entity_id in entity_ids:
        reg = registry.async_get(entity_id)
        if reg and reg.platform == DOMAIN and reg.config_subentry_id:
            for controller in controllers:
                if controller.subentry_id == reg.config_subentry_id:
                    result[controller] = None
            continue
        for controller in controllers:
            if entity_id in controller.lights and result.get(controller, set()) is not None:
                result.setdefault(controller, set()).add(entity_id)
    if not result:
        raise ServiceValidationError(
            translation_domain=DOMAIN, translation_key="no_group"
        )
    return result


@callback
def _register_services(hass: HomeAssistant) -> None:
    async def apply(call: ServiceCall) -> None:
        for controller, lights in _resolve(hass, call.data[ATTR_ENTITY_ID]).items():
            await controller.async_apply(
                transition=2, lights=lights, force=True
            )

    async def set_manual(call: ServiceCall) -> None:
        for controller in _resolve(hass, call.data[ATTR_ENTITY_ID]):
            if "brightness_pct" in call.data:
                controller.async_set_setting(
                    S_MANUAL_BRIGHTNESS, call.data["brightness_pct"]
                )
            if "color_temp_kelvin" in call.data:
                controller.async_set_setting(
                    S_MANUAL_KELVIN, call.data["color_temp_kelvin"]
                )
            if call.data["activate"]:
                controller.async_set_mode(MODE_MANUAL)

    async def pause(call: ServiceCall) -> None:
        for controller, lights in _resolve(hass, call.data[ATTR_ENTITY_ID]).items():
            controller.async_pause(lights)

    async def resume(call: ServiceCall) -> None:
        for controller, lights in _resolve(hass, call.data[ATTR_ENTITY_ID]).items():
            await controller.async_resume(lights)

    target = vol.Schema(TARGET_SCHEMA)
    hass.services.async_register(DOMAIN, SERVICE_APPLY, apply, schema=target)
    hass.services.async_register(
        DOMAIN, SERVICE_SET_MANUAL, set_manual, schema=SET_MANUAL_SCHEMA
    )
    hass.services.async_register(DOMAIN, SERVICE_PAUSE, pause, schema=target)
    hass.services.async_register(DOMAIN, SERVICE_RESUME, resume, schema=target)
