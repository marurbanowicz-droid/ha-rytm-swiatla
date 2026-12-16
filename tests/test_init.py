"""Testy działania grupy: sterowanie, przejęcie, wznowienie."""

from __future__ import annotations

from homeassistant.config_entries import ConfigSubentryData
from homeassistant.core import Context, HomeAssistant
from pytest_homeassistant_custom_component.common import (
    MockConfigEntry,
    async_mock_service,
)

from custom_components.rytm.const import DOMAIN

ENTRY_ID = "e1"
SUB_ID = "sub1"
L1 = "light.lampa_1"
L2 = "light.lampa_2"

CT_ATTRS = {
    "supported_color_modes": ["color_temp"],
    "color_mode": "color_temp",
    "min_color_temp_kelvin": 2202,
    "max_color_temp_kelvin": 4000,
}


def light_on(hass: HomeAssistant, eid: str, brightness=255, kelvin=4000, context=None):
    hass.states.async_set(
        eid,
        "on",
        {**CT_ATTRS, "brightness": brightness, "color_temp_kelvin": kelvin},
        context=context,
    )


def light_off(hass: HomeAssistant, eid: str):
    hass.states.async_set(eid, "off", {"supported_color_modes": ["color_temp"]})


async def setup(hass: HomeAssistant, hass_storage, separate=True):
    hass_storage[f"{DOMAIN}.{ENTRY_ID}"] = {
        "version": 1,
        "minor_version": 1,
        "key": f"{DOMAIN}.{ENTRY_ID}",
        "data": {
            "groups": {
                SUB_ID: {"mode": "manual", "manual_brightness": 50, "manual_kelvin": 2000}
            }
        },
    }
    calls = async_mock_service(hass, "light", "turn_on")
    entry = MockConfigEntry(
        domain=DOMAIN,
        entry_id=ENTRY_ID,
        title="Rytm światła",
        data={},
        subentries_data=[
            ConfigSubentryData(
                subentry_id=SUB_ID,
                subentry_type="group",
                title="Salon",
                unique_id=None,
                data={
                    "lights": [L1, L2],
                    "interval": 90,
                    "transition": 30,
                    "separate_commands": separate,
                },
            )
        ],
    )
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    return entry, calls


async def test_applies_only_to_lights_that_are_on(hass, hass_storage):
    light_on(hass, L1)
    light_off(hass, L2)
    _, calls = await setup(hass, hass_storage)
    targets = [c.data["entity_id"] for c in calls]
    assert targets == [L1, L1]  # osobne komendy: jasność, potem barwa
    assert calls[0].data["brightness"] == 128
    assert calls[1].data["color_temp_kelvin"] == 2202  # przycięte do zakresu żarówki


async def test_combined_command_when_not_separate(hass, hass_storage):
    light_on(hass, L1)
    light_off(hass, L2)
    _, calls = await setup(hass, hass_storage, separate=False)
    assert len(calls) == 1
    assert calls[0].data["brightness"] == 128 and calls[0].data["color_temp_kelvin"] == 2202


async def test_turn_on_gets_values_immediately(hass, hass_storage):
    light_off(hass, L1)
    light_off(hass, L2)
    _, calls = await setup(hass, hass_storage)
    assert not calls
    light_on(hass, L2)
    await hass.async_block_till_done()
    assert [c.data["entity_id"] for c in calls] == [L2, L2]
    assert calls[0].data["transition"] == 0


async def test_external_call_with_brightness_pauses(hass, hass_storage):
    light_on(hass, L1)
    light_off(hass, L2)
    entry, calls = await setup(hass, hass_storage)
    controller = entry.runtime_data.groups[SUB_ID]
    await hass.services.async_call(
        "light", "turn_on", {"entity_id": L1, "brightness_pct": 80}, blocking=True
    )
    assert L1 in controller.paused
    assert hass.states.get("sensor.salon_paused_lights").state == "1"

    # tick nie rusza wstrzymanego światła
    calls.clear()
    await controller.async_apply()
    assert not [c for c in calls if c.context.id in controller._own_set]

    # Wznów → znów sterowane
    await hass.services.async_call(
        "button", "press", {"entity_id": "button.salon_resume"}, blocking=True
    )
    assert L1 not in controller.paused


async def test_plain_turn_on_is_not_override(hass, hass_storage):
    light_on(hass, L1)
    light_off(hass, L2)
    entry, _ = await setup(hass, hass_storage)
    controller = entry.runtime_data.groups[SUB_ID]
    await hass.services.async_call("light", "turn_on", {"entity_id": L1}, blocking=True)
    assert not controller.paused


async def test_foreign_state_change_pauses(hass, hass_storage):
    light_on(hass, L1, brightness=255)
    light_off(hass, L2)
    entry, _ = await setup(hass, hass_storage)
    controller = entry.runtime_data.groups[SUB_ID]

    # wartość pośrednia w trakcie przejścia Rytmu (255 → 128) – OK
    light_on(hass, L1, brightness=200, kelvin=3000, context=Context())
    await hass.async_block_till_done()
    assert not controller.paused

    # pilot ustawia 30 – poza zakresem → wstrzymanie
    light_on(hass, L1, brightness=30, kelvin=3000, context=Context())
    await hass.async_block_till_done()
    assert L1 in controller.paused

    # zgaszenie zdejmuje wstrzymanie
    light_off(hass, L1)
    await hass.async_block_till_done()
    assert not controller.paused


async def test_after_transition_only_target_accepted(hass, hass_storage):
    light_on(hass, L1, brightness=255)
    light_off(hass, L2)
    entry, _ = await setup(hass, hass_storage)
    controller = entry.runtime_data.groups[SUB_ID]
    controller.clock = lambda: 10_000.0  # dawno po przejściu
    light_on(hass, L1, brightness=200, kelvin=2202, context=Context())
    await hass.async_block_till_done()
    assert L1 in controller.paused


async def test_apply_never_turns_lights_on(hass, hass_storage):
    light_off(hass, L1)
    light_off(hass, L2)
    _, calls = await setup(hass, hass_storage)
    await hass.services.async_call(
        "button", "press", {"entity_id": "button.salon_apply"}, blocking=True
    )
    await hass.services.async_call(
        DOMAIN, "apply", {"entity_id": "select.salon_mode"}, blocking=True
    )
    assert not calls


async def test_mode_off_stops_control_and_switch_restores(hass, hass_storage):
    light_on(hass, L1)
    light_off(hass, L2)
    entry, calls = await setup(hass, hass_storage)
    controller = entry.runtime_data.groups[SUB_ID]
    await hass.services.async_call(
        "switch", "turn_off", {"entity_id": "switch.salon_rhythm"}, blocking=True
    )
    assert hass.states.get("select.salon_mode").state == "off"
    calls.clear()
    await controller.async_apply()
    assert not calls
    await hass.services.async_call(
        "switch", "turn_on", {"entity_id": "switch.salon_rhythm"}, blocking=True
    )
    assert hass.states.get("select.salon_mode").state == "manual"


async def test_manual_slider_applies_to_lit(hass, hass_storage):
    light_on(hass, L1)
    light_off(hass, L2)
    _, calls = await setup(hass, hass_storage)
    light_on(hass, L1, brightness=128, kelvin=2202)
    await hass.async_block_till_done()
    calls.clear()
    await hass.services.async_call(
        "number",
        "set_value",
        {"entity_id": "number.salon_manual_brightness", "value": 100},
        blocking=True,
    )
    await hass.async_block_till_done()
    assert [c.data.get("brightness") for c in calls] == [255]


async def test_sensors_exist(hass, hass_storage):
    light_off(hass, L1)
    light_off(hass, L2)
    await setup(hass, hass_storage)
    assert hass.states.get("sensor.salon_current_brightness").state == "50.0"
    phase = hass.states.get("sensor.salon_phase_of_day")
    assert phase.state in ("night", "sunrise", "day", "sunset")
    assert len(phase.attributes["curve"]) > 90
    assert hass.states.get("time.salon_latest_sunrise").state == "08:00:00"


async def test_polish_entity_ids_match_dashboard(hass, hass_storage):
    """Identyfikatory przy HA po polsku muszą zgadzać się z dashboards/rytm_panel.yaml."""
    import pathlib
    import re

    hass.config.language = "pl"
    light_off(hass, L1)
    light_off(hass, L2)
    await setup(hass, hass_storage)
    panel = (pathlib.Path(__file__).parents[1] / "dashboards" / "rytm_panel.yaml").read_text()
    ids = set(re.findall(r"\b(?:sensor|switch|select|number|time|button)\.salon_[a-z_]+", panel))
    missing = sorted(eid for eid in ids if hass.states.get(eid) is None)
    assert not missing


async def test_card_attributes(hass, hass_storage):
    light_on(hass, L1)
    light_off(hass, L2)
    await setup(hass, hass_storage)
    attrs = hass.states.get("sensor.salon_phase_of_day").attributes
    assert attrs["group"] == "Salon"
    assert attrs["lights"] == [L1, L2]
    assert attrs["target_source"] == "manual"
    assert attrs["target_brightness"] == 50 and attrs["target_kelvin"] == 2000
    for key in ("sunrise", "sunset", "rise_start", "fall_end", "curve", "paused"):
        assert key in attrs


def test_frontend_file_defines_cards():
    import pathlib

    js = (
        pathlib.Path(__file__).parents[1] / "custom_components" / "rytm" / "frontend" / "rytm-cards.js"
    ).read_text(encoding="utf-8")
    assert 'customElements.define("rytm-3d-card"' in js
    assert 'customElements.define("rytm-card"' in js


async def test_frontend_registration(hass):
    from unittest.mock import AsyncMock, MagicMock, patch

    from custom_components.rytm import _async_register_frontend

    hass.http = MagicMock(async_register_static_paths=AsyncMock())
    hass.config.components.add("frontend")
    with patch("homeassistant.components.frontend.add_extra_js_url") as add_js:
        await _async_register_frontend(hass)
    paths = hass.http.async_register_static_paths.call_args[0][0]
    assert paths[0].url_path == "/rytm_static"
    url = add_js.call_args[0][1]
    assert url.startswith("/rytm_static/rytm-cards.js?v=")


async def test_panel_registered(hass):
    from unittest.mock import AsyncMock, MagicMock, patch

    from custom_components.rytm import _async_register_frontend

    hass.http = MagicMock(async_register_static_paths=AsyncMock())
    hass.config.components.add("frontend")
    with (
        patch("homeassistant.components.frontend.add_extra_js_url"),
        patch("homeassistant.components.panel_custom.async_register_panel") as reg,
    ):
        await _async_register_frontend(hass)
    kwargs = reg.call_args.kwargs
    assert kwargs["frontend_url_path"] == "rytm"
    assert kwargs["webcomponent_name"] == "rytm-panel"
    assert kwargs["module_url"].startswith("/rytm_static/rytm-panel.js?v=")


async def test_brightness_tolerance_setting(hass, hass_storage):
    light_on(hass, L1, brightness=255)
    light_off(hass, L2)
    entry, _ = await setup(hass, hass_storage)
    controller = entry.runtime_data.groups[SUB_ID]
    controller.clock = lambda: 10_000.0  # po przejściu – liczy się tylko cel (128)
    controller.async_set_setting("tolerance_brightness", 20)  # ±51 w skali 0–255
    light_on(hass, L1, brightness=160, kelvin=2202, context=Context())
    await hass.async_block_till_done()
    assert not controller.paused
    controller.async_set_setting("tolerance_brightness", 3)
    await hass.async_block_till_done()
    controller.clock = lambda: 20_000.0
    light_on(hass, L1, brightness=100, kelvin=2202, context=Context())
    await hass.async_block_till_done()
    assert L1 in controller.paused
