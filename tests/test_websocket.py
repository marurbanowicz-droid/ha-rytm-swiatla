"""API WebSocket panelu sterowania."""

from __future__ import annotations

from unittest.mock import patch

from homeassistant.setup import async_setup_component

from .test_init import L1, L2, SUB_ID, light_off, light_on, setup


async def _client(hass, hass_ws_client, hass_storage):
    light_on(hass, L1)
    light_off(hass, L2)
    entry, calls = await setup(hass, hass_storage)
    assert await async_setup_component(hass, "websocket_api", {})
    return entry, calls, await hass_ws_client(hass)


async def test_groups_and_update(hass, hass_ws_client, hass_storage):
    entry, calls, ws = await _client(hass, hass_ws_client, hass_storage)
    controller = entry.runtime_data.groups[SUB_ID]
    await ws.send_json({"id": 1, "type": "rytm/groups"})
    res = await ws.receive_json()
    assert res["success"]
    group = res["result"]["groups"][0]
    assert group["id"] == SUB_ID and group["name"] == "Salon"
    assert group["entities"]["mode"] == "select.salon_mode"
    assert group["settings"]["mode"] == "manual"
    assert "natural_sunrise_min" in group["sun"]
    assert group["card"]["curve"]

    await ws.send_json(
        {
            "id": 2,
            "type": "rytm/update",
            "group_id": SUB_ID,
            "settings": {
                "mode": "sun_home",
                "brightness_min": 40,
                "latest_sunrise": "07:30",
                "sleep": True,
            },
        }
    )
    res = await ws.receive_json()
    assert res["success"], res
    assert controller.mode == "sun_home"
    assert controller.settings["brightness_min"] == 40
    assert controller.settings["latest_sunrise"] == "07:30:00"
    assert controller.sleep

    # min > max → max podciągnięte
    await ws.send_json(
        {"id": 3, "type": "rytm/update", "group_id": SUB_ID, "settings": {"brightness_min": 100, "brightness_max": 90}}
    )
    await ws.receive_json()
    assert controller.settings["brightness_max"] == 100

    await ws.send_json(
        {"id": 4, "type": "rytm/update", "group_id": SUB_ID, "settings": {"kelvin_min": 99999}}
    )
    res = await ws.receive_json()
    assert not res["success"]


async def test_correction_pause_resume(hass, hass_ws_client, hass_storage):
    entry, _, ws = await _client(hass, hass_ws_client, hass_storage)
    controller = entry.runtime_data.groups[SUB_ID]
    await ws.send_json(
        {"id": 1, "type": "rytm/correction", "group_id": SUB_ID, "entity_id": L1, "brightness": 80, "kelvin": -200}
    )
    assert (await ws.receive_json())["success"]
    assert controller.correction(L1) == (80.0, -200)
    await ws.send_json({"id": 2, "type": "rytm/pause", "group_id": SUB_ID, "entity_id": [L1]})
    await ws.receive_json()
    assert controller.paused == {L1}
    await ws.send_json({"id": 3, "type": "rytm/resume", "group_id": SUB_ID})
    await ws.receive_json()
    assert not controller.paused


async def test_location_preview(hass, hass_ws_client, hass_storage):
    _, _, ws = await _client(hass, hass_ws_client, hass_storage)
    with patch(
        "custom_components.rytm.websocket._timezone_at", return_value="Europe/Madrid"
    ):
        await ws.send_json(
            {"id": 1, "type": "rytm/location_preview", "group_id": SUB_ID, "latitude": 40.4, "longitude": -3.7}
        )
        res = await ws.receive_json()
    assert res["success"], res
    r = res["result"]
    assert r["time_zone"] == "Europe/Madrid" and r["time_zone_exact"]
    assert r["natural_sunrise"] and r["sunrise"] and r["polar"] is None

    with patch("custom_components.rytm.websocket._timezone_at", return_value=None):
        await ws.send_json(
            {"id": 2, "type": "rytm/location_preview", "group_id": SUB_ID, "latitude": 78.2, "longitude": 15.6}
        )
        r = (await ws.receive_json())["result"]
    assert not r["time_zone_exact"] and r["utc_offset_hours"] == 1.0
    if r["natural_sunrise"] is None:
        assert r["polar"] in ("day", "night") and r["sunrise_limited"]


async def test_config_updates_subentry(hass, hass_ws_client, hass_storage):
    entry, _, ws = await _client(hass, hass_ws_client, hass_storage)
    await ws.send_json({"id": 1, "type": "rytm/config", "group_id": SUB_ID, "interval": 120})
    assert (await ws.receive_json())["success"]
    await hass.async_block_till_done()
    assert entry.subentries[SUB_ID].data["interval"] == 120
    assert entry.runtime_data.groups[SUB_ID].interval == 120


async def test_unknown_group(hass, hass_ws_client, hass_storage):
    _, _, ws = await _client(hass, hass_ws_client, hass_storage)
    await ws.send_json({"id": 1, "type": "rytm/pause", "group_id": "nope"})
    res = await ws.receive_json()
    assert res["error"]["code"] == "not_found"


async def test_timezone_lookup_with_tzfpy(hass):
    from custom_components.rytm.websocket import DATA_TZ, _timezone_at

    with patch("homeassistant.requirements.async_process_requirements", return_value=None):
        assert await _timezone_at(hass, 54.35, 18.65) == "Europe/Warsaw"
    assert hass.data[DATA_TZ]


async def test_timezone_lookup_fallback(hass):
    from custom_components.rytm.websocket import _timezone_at

    with patch(
        "homeassistant.requirements.async_process_requirements",
        side_effect=Exception("brak koła dla tej architektury"),
    ):
        assert await _timezone_at(hass, 54.35, 18.65) is None


async def test_config_name_lights_and_clash(hass, hass_ws_client, hass_storage):
    entry, _, ws = await _client(hass, hass_ws_client, hass_storage)
    hass.states.async_set("light.nowa", "off")
    await ws.send_json({"id": 1, "type": "rytm/config", "group_id": SUB_ID, "name": "Pokój", "lights": [L1, "light.nowa"]})
    assert (await ws.receive_json())["success"]
    await hass.async_block_till_done()
    sub = entry.subentries[SUB_ID]
    assert sub.title == "Pokój" and sub.data["lights"] == [L1, "light.nowa"]
    assert entry.runtime_data.groups[SUB_ID].lights == [L1, "light.nowa"]

    await ws.send_json({"id": 2, "type": "rytm/config", "group_id": SUB_ID, "lights": ["switch.x"]})
    assert not (await ws.receive_json())["success"]


async def test_fine_tuning_settings(hass, hass_ws_client, hass_storage):
    entry, _, ws = await _client(hass, hass_ws_client, hass_storage)
    controller = entry.runtime_data.groups[SUB_ID]
    await ws.send_json({
        "id": 1, "type": "rytm/update", "group_id": SUB_ID,
        "settings": {"tolerance_brightness": 8, "tolerance_mired": 25, "transition_grace": 30, "quick_transition": 5, "on_transition": 1},
    })
    res = await ws.receive_json()
    assert res["success"], res
    assert controller.quick_transition == 5
    assert res["result"]["settings"]["tolerance_mired"] == 25
    await ws.send_json({"id": 2, "type": "rytm/update", "group_id": SUB_ID, "settings": {"tolerance_brightness": 99}})
    assert not (await ws.receive_json())["success"]
