"""Trwałe ustawienia grup (plik w .storage)."""

from __future__ import annotations

import copy
from typing import Any

from homeassistant.core import HomeAssistant
from homeassistant.helpers.storage import Store

from .const import (
    ACTIVE_MODES,
    DEFAULT_SETTINGS,
    DOMAIN,
    S_LAST_ACTIVE_MODE,
    S_MODE,
    STORAGE_VERSION,
)


class RytmStore:
    """Ustawienia wszystkich grup jednego wpisu."""

    def __init__(self, hass: HomeAssistant, entry_id: str) -> None:
        """Utwórz magazyn."""
        self._store: Store[dict[str, Any]] = Store(
            hass, STORAGE_VERSION, f"{DOMAIN}.{entry_id}"
        )
        self._data: dict[str, Any] = {"groups": {}}

    async def async_load(self) -> None:
        """Wczytaj dane z dysku."""
        data = await self._store.async_load()
        if isinstance(data, dict) and isinstance(data.get("groups"), dict):
            self._data = data

    def group(self, subentry_id: str) -> dict[str, Any]:
        """Zwróć (mutowalny) słownik ustawień grupy uzupełniony domyślnymi."""
        stored = self._data["groups"].get(subentry_id, {})
        merged = copy.deepcopy(DEFAULT_SETTINGS)
        merged.update(stored)
        if merged[S_MODE] in ACTIVE_MODES:
            merged[S_LAST_ACTIVE_MODE] = merged[S_MODE]
        self._data["groups"][subentry_id] = merged
        return merged

    def travel(self) -> dict[str, Any] | None:
        """Zapisany plan zmiany strefy."""
        plan = self._data.get("travel")
        return copy.deepcopy(plan) if isinstance(plan, dict) else None

    def set_travel(self, plan: dict[str, Any]) -> None:
        """Zapisz plan zmiany strefy."""
        self._data["travel"] = copy.deepcopy(plan)
        self.async_save()

    def prune(self, valid_ids: set[str]) -> None:
        """Usuń ustawienia grup, których już nie ma."""
        removed = [sid for sid in self._data["groups"] if sid not in valid_ids]
        for sid in removed:
            del self._data["groups"][sid]
        if removed:
            self.async_save()

    def async_save(self) -> None:
        """Zapisz z opóźnieniem (łączy szybkie zmiany suwaków)."""
        self._store.async_delay_save(lambda: self._data, 2)

    async def async_remove(self) -> None:
        """Usuń plik."""
        await self._store.async_remove()
