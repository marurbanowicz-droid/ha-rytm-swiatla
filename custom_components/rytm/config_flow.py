"""Konfiguracja: wpis główny i pod-wpisy „grupa świateł”."""

from __future__ import annotations

from typing import Any

import voluptuous as vol

from homeassistant.config_entries import (
    ConfigEntry,
    ConfigFlow,
    ConfigFlowResult,
    ConfigSubentryFlow,
    SubentryFlowResult,
)
from homeassistant.const import CONF_NAME
from homeassistant.core import callback
from homeassistant.helpers import selector

from .const import (
    CONF_INTERVAL,
    CONF_LIGHTS,
    CONF_SEPARATE,
    CONF_TRANSITION,
    DEFAULT_INTERVAL,
    DEFAULT_SEPARATE,
    DEFAULT_TRANSITION,
    DOMAIN,
    SUBENTRY_GROUP,
)


class RytmConfigFlow(ConfigFlow, domain=DOMAIN):
    """Wpis główny – tylko kontener na grupy."""

    VERSION = 1

    async def async_step_user(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        """Utwórz wpis."""
        if user_input is not None:
            return self.async_create_entry(title="Rytm światła", data={})
        return self.async_show_form(step_id="user", data_schema=vol.Schema({}))

    @classmethod
    @callback
    def async_get_supported_subentry_types(
        cls, config_entry: ConfigEntry
    ) -> dict[str, type[ConfigSubentryFlow]]:
        """Obsługiwane pod-wpisy."""
        return {SUBENTRY_GROUP: GroupSubentryFlow}


def _schema(defaults: dict[str, Any]) -> vol.Schema:
    return vol.Schema(
        {
            vol.Required(CONF_NAME, default=defaults.get(CONF_NAME, "")): (
                selector.TextSelector()
            ),
            vol.Required(CONF_LIGHTS, default=defaults.get(CONF_LIGHTS, [])): (
                selector.EntitySelector(
                    selector.EntitySelectorConfig(domain="light", multiple=True)
                )
            ),
            vol.Required(
                CONF_INTERVAL, default=defaults.get(CONF_INTERVAL, DEFAULT_INTERVAL)
            ): selector.NumberSelector(
                selector.NumberSelectorConfig(
                    min=15,
                    max=900,
                    step=5,
                    unit_of_measurement="s",
                    mode=selector.NumberSelectorMode.BOX,
                )
            ),
            vol.Required(
                CONF_TRANSITION,
                default=defaults.get(CONF_TRANSITION, DEFAULT_TRANSITION),
            ): selector.NumberSelector(
                selector.NumberSelectorConfig(
                    min=0,
                    max=300,
                    step=1,
                    unit_of_measurement="s",
                    mode=selector.NumberSelectorMode.BOX,
                )
            ),
            vol.Required(
                CONF_SEPARATE, default=defaults.get(CONF_SEPARATE, DEFAULT_SEPARATE)
            ): selector.BooleanSelector(),
        }
    )


class GroupSubentryFlow(ConfigSubentryFlow):
    """Dodawanie i edycja grupy świateł."""

    def _validate(
        self, user_input: dict[str, Any], own_id: str | None
    ) -> dict[str, str]:
        errors: dict[str, str] = {}
        if not user_input[CONF_NAME].strip():
            errors[CONF_NAME] = "name_required"
        if not user_input[CONF_LIGHTS]:
            errors[CONF_LIGHTS] = "no_lights"
        taken: set[str] = set()
        for sid, sub in self._get_entry().subentries.items():
            if sid != own_id and sub.subentry_type == SUBENTRY_GROUP:
                taken |= set(sub.data.get(CONF_LIGHTS, []))
        if taken & set(user_input[CONF_LIGHTS]):
            errors[CONF_LIGHTS] = "light_in_other_group"
        return errors

    @staticmethod
    def _data(user_input: dict[str, Any]) -> dict[str, Any]:
        return {
            CONF_LIGHTS: list(user_input[CONF_LIGHTS]),
            CONF_INTERVAL: int(user_input[CONF_INTERVAL]),
            CONF_TRANSITION: int(user_input[CONF_TRANSITION]),
            CONF_SEPARATE: bool(user_input[CONF_SEPARATE]),
        }

    async def async_step_user(
        self, user_input: dict[str, Any] | None = None
    ) -> SubentryFlowResult:
        """Dodaj grupę świateł."""
        errors: dict[str, str] = {}
        if user_input is not None:
            errors = self._validate(user_input, None)
            if not errors:
                return self.async_create_entry(
                    title=user_input[CONF_NAME].strip(), data=self._data(user_input)
                )
        return self.async_show_form(
            step_id="user",
            data_schema=self.add_suggested_values_to_schema(
                _schema({}), user_input or {}
            ),
            errors=errors,
        )

    async def async_step_reconfigure(
        self, user_input: dict[str, Any] | None = None
    ) -> SubentryFlowResult:
        """Edytuj grupę (lista świateł, nazwa, parametry)."""
        subentry = self._get_reconfigure_subentry()
        errors: dict[str, str] = {}
        if user_input is not None:
            errors = self._validate(user_input, subentry.subentry_id)
            if not errors:
                return self.async_update_and_abort(
                    self._get_entry(),
                    subentry,
                    title=user_input[CONF_NAME].strip(),
                    data=self._data(user_input),
                )
        defaults = {CONF_NAME: subentry.title, **subentry.data}
        return self.async_show_form(
            step_id="reconfigure",
            data_schema=_schema(defaults),
            errors=errors,
        )
