"""Stałe integracji Rytm światła."""

from __future__ import annotations

from typing import Final

DOMAIN: Final = "rytm"
SUBENTRY_GROUP: Final = "group"

# Dane pod-wpisu (konfiguracja grupy)
CONF_LIGHTS: Final = "lights"
CONF_INTERVAL: Final = "interval"
CONF_TRANSITION: Final = "transition"
CONF_SEPARATE: Final = "separate_commands"

DEFAULT_INTERVAL: Final = 90  # s
DEFAULT_TRANSITION: Final = 30  # s
DEFAULT_SEPARATE: Final = True

# Tryby
MODE_OFF: Final = "off"
MODE_MANUAL: Final = "manual"
MODE_SUN_HOME: Final = "sun_home"
MODES: Final = [MODE_OFF, MODE_MANUAL, MODE_SUN_HOME]
ACTIVE_MODES: Final = [MODE_MANUAL, MODE_SUN_HOME]

# Fazy dnia
PHASE_NIGHT: Final = "night"
PHASE_SUNRISE: Final = "sunrise"
PHASE_DAY: Final = "day"
PHASE_SUNSET: Final = "sunset"
PHASES: Final = [PHASE_NIGHT, PHASE_SUNRISE, PHASE_DAY, PHASE_SUNSET]

# Ustawienia trzymane w .storage (edytowane przez encje)
S_MODE: Final = "mode"
S_LAST_ACTIVE_MODE: Final = "last_active_mode"
S_MANUAL_BRIGHTNESS: Final = "manual_brightness"
S_MANUAL_KELVIN: Final = "manual_kelvin"
S_BRIGHTNESS_MIN: Final = "brightness_min"
S_BRIGHTNESS_MAX: Final = "brightness_max"
S_KELVIN_MIN: Final = "kelvin_min"
S_KELVIN_MAX: Final = "kelvin_max"
S_SUNRISE_OFFSET: Final = "sunrise_offset"
S_SUNSET_OFFSET: Final = "sunset_offset"
S_LATEST_SUNRISE: Final = "latest_sunrise"
S_EARLIEST_SUNSET: Final = "earliest_sunset"
S_RISE_MINUTES: Final = "rise_minutes"
S_FALL_MINUTES: Final = "fall_minutes"
S_PAUSED: Final = "paused"

DEFAULT_SETTINGS: Final[dict] = {
    S_MODE: MODE_SUN_HOME,
    S_LAST_ACTIVE_MODE: MODE_SUN_HOME,
    S_MANUAL_BRIGHTNESS: 100,
    S_MANUAL_KELVIN: 3000,
    S_BRIGHTNESS_MIN: 25,
    S_BRIGHTNESS_MAX: 100,
    S_KELVIN_MIN: 2200,
    S_KELVIN_MAX: 4500,
    S_SUNRISE_OFFSET: 0,
    S_SUNSET_OFFSET: -30,
    S_LATEST_SUNRISE: "08:00:00",
    S_EARLIEST_SUNSET: "18:30:00",
    S_RISE_MINUTES: 60,
    S_FALL_MINUTES: 90,
    S_PAUSED: [],
}

STORAGE_VERSION: Final = 1

# Wykrywanie przejęcia
TOLERANCE_BRIGHTNESS: Final = 8  # w skali 0–255 (ok. 3%)
TOLERANCE_MIRED: Final = 10
TRANSITION_GRACE: Final = 10  # s po końcu przejścia, zanim oczekujemy wartości docelowej
OWN_CONTEXTS_MAX: Final = 256

# Parametry light.turn_on, które oznaczają ręczne ustawienie jasności/barwy
OVERRIDE_PARAMS: Final = frozenset(
    {
        "brightness",
        "brightness_pct",
        "brightness_step",
        "brightness_step_pct",
        "color_temp",
        "color_temp_kelvin",
        "kelvin",
        "hs_color",
        "xy_color",
        "rgb_color",
        "rgbw_color",
        "rgbww_color",
        "color_name",
        "white",
        "effect",
        "profile",
    }
)

SERVICE_APPLY: Final = "apply"
SERVICE_SET_MANUAL: Final = "set_manual"
SERVICE_PAUSE: Final = "pause"
SERVICE_RESUME: Final = "resume"
