"""Powrót światła z offline: wartości na daną chwilę, bez fałszywego wstrzymania."""

from __future__ import annotations

from datetime import timedelta

import pytest

from homeassistant.core import Context, CoreState
from homeassistant.util import dt as dt_util
from pytest_homeassistant_custom_component.common import async_fire_time_changed

from .test_init import L1, L2, SUB_ID, light_off, light_on, setup


async def _start(hass, hass_storage):
    light_on(hass, L1, brightness=128, kelvin=2202)
    light_off(hass, L2)
    entry, calls = await setup(hass, hass_storage)
    calls.clear()
    return entry.runtime_data.groups[SUB_ID], calls


async def _later(hass, seconds=6):
    async_fire_time_changed(hass, dt_util.utcnow() + timedelta(seconds=seconds))
    await hass.async_block_till_done()


@pytest.mark.parametrize("offline", ["unavailable", "unknown", None])
async def test_return_on_applies_and_unpauses(hass, hass_storage, offline):
    controller, calls = await _start(hass, hass_storage)
    controller.async_pause([L1])
    if offline is None:
        hass.states.async_remove(L1)
    else:
        hass.states.async_set(L1, offline)
    await hass.async_block_till_done()
    events = []
    hass.bus.async_listen("logbook_entry", events.append)
    light_on(hass, L1)  # wraca z fabrycznym 100 %
    await hass.async_block_till_done()
    assert not controller.paused
    assert [c.data.get("brightness") for c in calls] == [128, None]
    assert calls[1].data["color_temp_kelvin"] == 2202
    assert [e.data["entity_id"] for e in events] == [L1]


async def test_return_sends_even_if_reported_state_matches(hass, hass_storage):
    _, calls = await _start(hass, hass_storage)
    hass.states.async_set(L1, "unavailable")
    light_on(hass, L1, brightness=128, kelvin=2202)  # stary stan z pamięci HA
    await hass.async_block_till_done()
    assert len(calls) == 2


async def test_late_reports_do_not_pause_but_later_do(hass, hass_storage):
    controller, _ = await _start(hass, hass_storage)
    now = [1000.0]
    controller.clock = lambda: now[0]
    hass.states.async_set(L1, "unavailable")
    light_on(hass, L1, brightness=128, kelvin=2202)
    await hass.async_block_till_done()
    now[0] += 5
    light_on(hass, L1, brightness=255, kelvin=2202, context=Context())
    await hass.async_block_till_done()
    assert not controller.paused
    now[0] += 11  # po marginesie 15 s
    light_on(hass, L1, brightness=30, kelvin=2202, context=Context())
    await hass.async_block_till_done()
    assert controller.paused == {L1}


async def test_user_command_during_margin_still_pauses(hass, hass_storage):
    controller, calls = await _start(hass, hass_storage)
    hass.states.async_set(L1, "unavailable")
    light_on(hass, L1)
    await hass.async_block_till_done()
    await hass.services.async_call(
        "light", "turn_on", {"entity_id": L1, "brightness_pct": 80}, blocking=True
    )
    assert controller.paused == {L1}
    calls.clear()
    await _later(hass)
    assert not calls  # bez ponowienia


async def test_retry_once_when_not_confirmed(hass, hass_storage):
    _, calls = await _start(hass, hass_storage)
    hass.states.async_set(L1, "unavailable")
    light_on(hass, L1)
    await hass.async_block_till_done()
    calls.clear()
    await _later(hass)
    assert len(calls) == 2
    calls.clear()
    await _later(hass, 20)
    assert not calls


async def test_no_retry_when_confirmed_or_gone_again(hass, hass_storage):
    _, calls = await _start(hass, hass_storage)
    hass.states.async_set(L1, "unavailable")
    light_on(hass, L1)
    await hass.async_block_till_done()
    light_on(hass, L1, brightness=128, kelvin=2202)
    calls.clear()
    await _later(hass)
    assert not calls

    hass.states.async_set(L1, "unavailable")
    light_on(hass, L1)
    await hass.async_block_till_done()
    hass.states.async_set(L1, "unavailable")
    calls.clear()
    await _later(hass, 12)
    assert not calls


async def test_return_off_stays_off_then_on(hass, hass_storage):
    controller, calls = await _start(hass, hass_storage)
    controller.async_pause([L1])
    hass.states.async_set(L1, "unavailable")
    light_off(hass, L1)
    await hass.async_block_till_done()
    await _later(hass)
    assert not calls and not controller.paused
    light_on(hass, L1)
    await hass.async_block_till_done()
    assert len(calls) == 2


async def test_ha_restart_clears_pause(hass, hass_storage):
    light_on(hass, L1, brightness=128, kelvin=2202)
    light_off(hass, L2)
    entry, calls = await setup(hass, hass_storage)
    entry.runtime_data.groups[SUB_ID].async_pause([L1])

    await _later(hass, 3)  # opóźniony zapis ustawień na dysk
    # samo przeładowanie integracji zachowuje wstrzymanie
    await hass.config_entries.async_reload(entry.entry_id)
    await hass.async_block_till_done()
    assert entry.runtime_data.groups[SUB_ID].paused == {L1}

    hass.set_state(CoreState.not_running)
    calls.clear()
    await hass.config_entries.async_reload(entry.entry_id)
    hass.set_state(CoreState.running)
    await hass.async_block_till_done()
    assert not entry.runtime_data.groups[SUB_ID].paused
    assert [c.data["entity_id"] for c in calls] == [L1, L1]
