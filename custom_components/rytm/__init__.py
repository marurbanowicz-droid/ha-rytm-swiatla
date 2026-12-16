"""Rytm światła – jasność i barwa według rytmu słońca."""

from __future__ import annotations

from dataclasses import dataclass, field
import hashlib
import logging
from pathlib import Path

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
    SERVICE_SET_CORRECTION,
    SERVICE_SET_MANUAL,
    SUBENTRY_GROUP,
)
from . import websocket
from .controller import GroupController
from .storage import RytmStore
from .travel_manager import TravelManager

PLATFORMS: list[Platform] = [
    Platform.BUTTON,
    Platform.NUMBER,
    Platform.SELECT,
    Platform.SENSOR,
    Platform.SWITCH,
    Platform.TIME,
]

CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)

_LOGGER = logging.getLogger(__name__)

FRONTEND_URL = "/rytm_static"
FRONTEND_DIR = Path(__file__).parent / "frontend"
FRONTEND_FILE = "rytm-cards.js"
PANEL_FILE = "rytm-panel.js"
PANEL_URL_PATH = "rytm"


@dataclass
class RytmData:
    """Dane uruchomieniowe wpisu."""

    store: RytmStore
    travel: TravelManager
    groups: dict[str, GroupController] = field(default_factory=dict)


type RytmConfigEntry = ConfigEntry[RytmData]


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    """Zarejestruj usługi integracji i karty Lovelace."""
    _register_services(hass)
    websocket.async_register(hass)
    await _async_register_frontend(hass)
    return True


def _file_hash(path: Path) -> str:
    return hashlib.sha1(path.read_bytes()).hexdigest()[:10]


async def _async_register_frontend(hass: HomeAssistant) -> None:
    """Serwuj karty z integracji i wczytuj je w interfejsie.

    Nie trzeba dodawać zasobu Lovelace ani instalować karty osobno w HACS.
    """
    if getattr(hass, "http", None) is None or "frontend" not in hass.config.components:
        return
    # Import tutaj: http/frontend są tylko after_dependencies.
    from homeassistant.components.frontend import add_extra_js_url  # noqa: PLC0415
    from homeassistant.components.http import StaticPathConfig  # noqa: PLC0415

    digest = await hass.async_add_executor_job(
        _file_hash, FRONTEND_DIR / FRONTEND_FILE
    )
    try:
        await hass.http.async_register_static_paths(
            [StaticPathConfig(FRONTEND_URL, str(FRONTEND_DIR), True)]
        )
    except RuntimeError:
        _LOGGER.debug("Ścieżka %s już zarejestrowana", FRONTEND_URL)
    add_extra_js_url(hass, f"{FRONTEND_URL}/{FRONTEND_FILE}?v={digest}")

    # Panel sterowania w pasku bocznym
    from homeassistant.components import panel_custom  # noqa: PLC0415

    panel_digest = await hass.async_add_executor_job(
        _file_hash, FRONTEND_DIR / PANEL_FILE
    )
    try:
        await panel_custom.async_register_panel(
            hass,
            frontend_url_path=PANEL_URL_PATH,
            webcomponent_name="rytm-panel",
            sidebar_title="Rytm światła",
            sidebar_icon="mdi:sun-clock",
            module_url=f"{FRONTEND_URL}/{PANEL_FILE}?v={panel_digest}",
            require_admin=False,
        )
    except ValueError:
        _LOGGER.debug("Panel %s już zarejestrowany", PANEL_URL_PATH)


async def async_setup_entry(hass: HomeAssistant, entry: RytmConfigEntry) -> bool:
    """Uruchom wszystkie grupy."""
    store = RytmStore(hass, entry.entry_id)
    await store.async_load()
    data = RytmData(store=store, travel=TravelManager(hass, entry, store))
    for subentry_id, subentry in entry.subentries.items():
        if subentry.subentry_type != SUBENTRY_GROUP:
            continue
        controller = GroupController(hass, entry, subentry, store)
        controller.travel = data.travel
        data.groups[subentry_id] = controller
    data.travel.controllers = data.groups
    store.prune(set(data.groups))
    entry.runtime_data = data

    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    for controller in data.groups.values():
        await controller.async_start()
        entry.async_on_unload(controller.async_stop)
    data.travel.async_start()
    entry.async_on_unload(data.travel.async_stop)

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


SET_CORRECTION_SCHEMA = vol.Schema(
    {
        **TARGET_SCHEMA,
        vol.Optional("brightness"): vol.All(vol.Coerce(float), vol.Range(30, 150)),
        vol.Optional("color_temp_kelvin_offset"): vol.All(
            vol.Coerce(int), vol.Range(-1000, 1000)
        ),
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
                transition=controller.quick_transition, lights=lights, force=True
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

    async def set_correction(call: ServiceCall) -> None:
        for controller, lights in _resolve(hass, call.data[ATTR_ENTITY_ID]).items():
            controller.async_set_correction(
                controller.lights if lights is None else lights,
                brightness=call.data.get("brightness"),
                kelvin=call.data.get("color_temp_kelvin_offset"),
            )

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
    hass.services.async_register(
        DOMAIN, SERVICE_SET_CORRECTION, set_correction, schema=SET_CORRECTION_SCHEMA
    )
    hass.services.async_register(DOMAIN, SERVICE_PAUSE, pause, schema=target)
    hass.services.async_register(DOMAIN, SERVICE_RESUME, resume, schema=target)
