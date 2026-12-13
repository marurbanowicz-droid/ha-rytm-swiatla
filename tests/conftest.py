"""Wspólne fixture'y testów."""

import pytest


@pytest.fixture(autouse=True)
def auto_enable_custom_integrations(enable_custom_integrations):
    """Włącz custom_components w testach."""
    return
