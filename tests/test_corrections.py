"""Korekty jasności i barwy pojedynczych świateł."""

from __future__ import annotations

from homeassistant.core import Context

from .test_init import L1, L2, SUB_ID, light_off, light_on, setup


async def test_correction_applied_and_clamped(hass, hass_storage):
    light_on(hass, L1)
    light_on(hass, L2)
    entry, calls = await setup(hass, hass_storage)  # tryb Ręczny: 50 %, 2000 K
    controller = entry.runtime_data.groups[SUB_ID]

    await hass.services.async_call(
        "rytm",
        "set_correction",
        {"entity_id": [L2], "brightness": 70, "color_temp_kelvin_offset": 500},
        blocking=True,
    )
    await hass.async_block_till_done()
    calls.clear()
    await controller.async_apply(force=True)
    by_light = {}
    for c in calls:
        by_light.setdefault(c.data["entity_id"], {}).update(c.data)
    assert by_light[L1]["brightness"] == 128  # 50 %
    assert by_light[L2]["brightness"] == 89  # 50 % × 0,7 = 35 %
    assert by_light[L1]["color_temp_kelvin"] == 2202  # 2000 K przycięte do żarówki
    assert by_light[L2]["color_temp_kelvin"] == 2500  # 2000 + 500 K

    attrs = hass.states.get("sensor.salon_phase_of_day").attributes
    assert attrs["corrections"] == {L2: {"brightness": 70.0, "kelvin": 500}}


async def test_corrected_light_not_paused_by_own_value(hass, hass_storage):
    light_on(hass, L1)
    light_off(hass, L2)
    entry, _ = await setup(hass, hass_storage)
    controller = entry.runtime_data.groups[SUB_ID]
    controller.async_set_correction([L1], brightness=60)
    await hass.async_block_till_done()
    await controller.async_apply(force=True)
    controller.clock = lambda: 10_000.0  # po przejściu – akceptowany tylko cel
    light_on(hass, L1, brightness=77, kelvin=2202, context=Context())  # 50 % × 0,6 = 30 %
    await hass.async_block_till_done()
    assert not controller.paused


async def test_reset_removes_correction(hass, hass_storage):
    light_off(hass, L1)
    light_off(hass, L2)
    entry, _ = await setup(hass, hass_storage)
    controller = entry.runtime_data.groups[SUB_ID]
    controller.async_set_correction([L1], brightness=80, kelvin=-200)
    controller.async_set_correction([L1], brightness=100, kelvin=0)
    assert controller.settings["corrections"] == {}
    # encja Rytmu jako cel = wszystkie światła grupy
    await hass.services.async_call(
        "rytm", "set_correction", {"entity_id": "select.salon_mode", "brightness": 90}, blocking=True
    )
    assert set(controller.settings["corrections"]) == {L1, L2}
