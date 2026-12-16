"""Strefa czasowa dla współrzędnych (tzfpy, doinstalowywany przy pierwszym użyciu)."""

from __future__ import annotations

import logging

from homeassistant.core import HomeAssistant

from .const import DOMAIN

_LOGGER = logging.getLogger(__name__)

TZ_REQUIREMENT = "tzfpy==2.2.0"
DATA_TZ = f"{DOMAIN}_tz_lookup"


async def async_timezone_at(hass: HomeAssistant, lat: float, lon: float) -> str | None:
    """Strefa czasowa w podanym miejscu (tzfpy, doinstalowany przy pierwszym użyciu)."""
    lookup = hass.data.get(DATA_TZ)
    if lookup is None:
        lookup = False
        try:
            from homeassistant.requirements import (  # noqa: PLC0415
                async_process_requirements,
            )

            await async_process_requirements(hass, DOMAIN, [TZ_REQUIREMENT])
            from tzfpy import get_tz  # noqa: PLC0415

            lookup = get_tz
        except Exception as err:  # noqa: BLE001 – brak biblioteki to nie błąd panelu
            _LOGGER.info(
                "Dokładna strefa czasowa niedostępna (%s) – używam przybliżenia", err
            )
        hass.data[DATA_TZ] = lookup
    if not lookup:
        return None
    try:
        name = await hass.async_add_executor_job(lookup, lon, lat)
    except Exception:  # noqa: BLE001
        return None
    return name or None
