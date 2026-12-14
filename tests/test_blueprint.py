"""Etap 4: blueprint budzika z opcją „Wstrzymaj Rytm na czas budzika”."""

from __future__ import annotations

import pathlib
import shutil

import pytest

from homeassistant.const import EVENT_CALL_SERVICE
from homeassistant.setup import async_setup_component

from .test_init import L1, L2, SUB_ID, light_off, setup

BP = "rytm/wlaczanie-swiatel-z-przejsciem.yaml"
SRC = pathlib.Path(__file__).parents[1] / "blueprints" / "automation" / BP


async def _automation(hass, pause: bool):
    dest = pathlib.Path(hass.config.path("blueprints", "automation", BP))
    await hass.async_add_executor_job(lambda: dest.parent.mkdir(parents=True, exist_ok=True))
    await hass.async_add_executor_job(shutil.copy, SRC, dest)
    assert await async_setup_component(
        hass,
        "automation",
        {
            "automation": {
                "id": "budzik",
                "alias": "Budzik",
                "use_blueprint": {
                    "path": BP,
                    "input": {
                        "use_time": False,
                        "extra_triggers": [{"trigger": "event", "event_type": "test_budzik"}],
                        "lights": [L1, L2],
                        "fade_minutes": 0,
                        "pause_rytm": pause,
                    },
                },
            }
        },
    )
    await hass.async_block_till_done()


@pytest.mark.parametrize("pause", [True, False])
async def test_blueprint_pauses_rytm(hass, hass_storage, pause):
    light_off(hass, L1)
    light_off(hass, L2)
    entry, calls = await setup(hass, hass_storage)
    controller = entry.runtime_data.groups[SUB_ID]
    rytm_calls = []
    hass.bus.async_listen(
        EVENT_CALL_SERVICE,
        lambda e: rytm_calls.append(e.data) if e.data["domain"] == "rytm" else None,
    )
    await _automation(hass, pause)

    hass.bus.async_fire("test_budzik")
    await hass.async_block_till_done()

    assert [c.data["brightness_pct"] for c in calls if "brightness_pct" in c.data] == [100]
    if pause:
        assert [c["service"] for c in rytm_calls] == ["pause"]
        assert controller.paused == {L1, L2}
    else:
        assert not rytm_calls


async def test_blueprint_without_rytm_still_runs(hass):
    from pytest_homeassistant_custom_component.common import async_mock_service

    calls = async_mock_service(hass, "light", "turn_on")
    light_off(hass, L1)
    light_off(hass, L2)
    await _automation(hass, True)
    hass.bus.async_fire("test_budzik")
    await hass.async_block_till_done()
    assert len(calls) == 1
