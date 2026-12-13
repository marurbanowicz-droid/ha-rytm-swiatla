"""Testy konfiguracji i pod-wpisów."""

from homeassistant.config_entries import SOURCE_USER, ConfigSubentryData
from homeassistant.data_entry_flow import FlowResultType
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.rytm.const import DOMAIN


async def test_main_entry(hass):
    result = await hass.config_entries.flow.async_init(DOMAIN, context={"source": SOURCE_USER})
    assert result["type"] is FlowResultType.FORM
    result = await hass.config_entries.flow.async_configure(result["flow_id"], {})
    assert result["type"] is FlowResultType.CREATE_ENTRY
    assert result["title"] == "Rytm światła"


async def test_add_group_and_reject_shared_light(hass):
    entry = MockConfigEntry(
        domain=DOMAIN,
        data={},
        subentries_data=[
            ConfigSubentryData(
                subentry_type="group", title="Salon", unique_id=None,
                data={"lights": ["light.a"], "interval": 90, "transition": 30, "separate_commands": True},
            )
        ],
    )
    entry.add_to_hass(hass)

    result = await hass.config_entries.subentries.async_init(
        (entry.entry_id, "group"), context={"source": SOURCE_USER}
    )
    assert result["type"] is FlowResultType.FORM
    data = {"name": "Kuchnia", "lights": ["light.a"], "interval": 90, "transition": 30, "separate_commands": True}
    result = await hass.config_entries.subentries.async_configure(result["flow_id"], data)
    assert result["errors"] == {"lights": "light_in_other_group"}

    data["lights"] = ["light.b"]
    result = await hass.config_entries.subentries.async_configure(result["flow_id"], data)
    assert result["type"] is FlowResultType.CREATE_ENTRY
    titles = sorted(s.title for s in entry.subentries.values())
    assert titles == ["Kuchnia", "Salon"]
