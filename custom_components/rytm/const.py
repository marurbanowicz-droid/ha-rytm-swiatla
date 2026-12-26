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
MODE_SUN_ZONE: Final = "sun_zone"
MODES: Final = [MODE_OFF, MODE_MANUAL, MODE_SUN_HOME, MODE_SUN_ZONE]
ACTIVE_MODES: Final = [MODE_MANUAL, MODE_SUN_HOME, MODE_SUN_ZONE]
SUN_MODES: Final = [MODE_SUN_HOME, MODE_SUN_ZONE]

# Kształt krzywej
SHAPE_LINEAR: Final = "linear"
SHAPE_SMOOTH: Final = "smooth"
SHAPES: Final = [SHAPE_LINEAR, SHAPE_SMOOTH]

# Co sterować
CONTROL_BOTH: Final = "both"
CONTROL_BRIGHTNESS: Final = "brightness"
CONTROL_COLOR: Final = "color_temp"
CONTROLS: Final = [CONTROL_BOTH, CONTROL_BRIGHTNESS, CONTROL_COLOR]

# Strefa: encja zone.* albo własne współrzędne
ZONE_COORDINATES: Final = "coordinates"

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
S_ZONE: Final = "zone"
S_LATITUDE: Final = "latitude"
S_LONGITUDE: Final = "longitude"
S_SLEEP: Final = "sleep"
S_SLEEP_BRIGHTNESS: Final = "sleep_brightness"
S_SLEEP_KELVIN: Final = "sleep_kelvin"
S_SLEEP_SINCE: Final = "sleep_since"  # kiedy włączono Sen przełącznikiem (ISO)
S_SLEEP_SKIP: Final = "sleep_skip"  # koniec pominiętego okna snu (ISO)
S_SLEEP_SCHEDULE: Final = "sleep_schedule"  # czy Sen włącza się według godzin
S_SLEEP_START: Final = "sleep_start"
S_SLEEP_END: Final = "sleep_end"
S_SLEEP_FADE: Final = "sleep_fade"  # min – przed początkiem i po końcu snu
S_SLEEP_LIGHTS: Final = "sleep_lights"  # {entity_id: {"brightness": %, "kelvin": K}}
S_SHAPE: Final = "shape"
S_CONTROL: Final = "control"
S_TOL_BRIGHTNESS: Final = "tolerance_brightness"  # % jasności
S_TOL_MIRED: Final = "tolerance_mired"
S_GRACE: Final = "transition_grace"  # s
S_RETURN_GRACE: Final = "return_grace"  # s – po powrocie światła z offline
S_QUICK_TRANSITION: Final = "quick_transition"  # s – po zmianie ustawień, Zastosuj, Wznów
S_ON_TRANSITION: Final = "on_transition"  # s – przy włączeniu światła
S_CORRECTIONS: Final = "corrections"  # {entity_id: {"brightness": %, "kelvin": K}}

CORR_BRIGHTNESS: Final = "brightness"
CORR_KELVIN: Final = "kelvin"
CORR_BRIGHTNESS_RANGE: Final = (30, 150)
CORR_KELVIN_RANGE: Final = (-1000, 1000)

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
    S_ZONE: ZONE_COORDINATES,
    S_LATITUDE: None,  # None = współrzędne domu
    S_LONGITUDE: None,
    S_SLEEP: False,
    S_SLEEP_BRIGHTNESS: 3,
    S_SLEEP_KELVIN: 2000,
    S_SLEEP_SINCE: None,
    S_SLEEP_SKIP: None,
    S_SLEEP_SCHEDULE: False,
    S_SLEEP_START: "22:30:00",
    S_SLEEP_END: "06:30:00",
    S_SLEEP_FADE: 30,
    S_SLEEP_LIGHTS: {},
    S_SHAPE: SHAPE_LINEAR,
    S_CONTROL: CONTROL_BOTH,
    S_CORRECTIONS: {},
    S_TOL_BRIGHTNESS: 3,
    S_TOL_MIRED: 10,
    S_GRACE: 10,
    S_RETURN_GRACE: 15,
    S_QUICK_TRANSITION: 2,
    S_ON_TRANSITION: 0,
}

STORAGE_VERSION: Final = 1

# Wykrywanie przejęcia
TOLERANCE_BRIGHTNESS: Final = 8  # w skali 0–255 (ok. 3%)
TOLERANCE_MIRED: Final = 10
TRANSITION_GRACE: Final = 10  # s po końcu przejścia, zanim oczekujemy wartości docelowej
OWN_CONTEXTS_MAX: Final = 256
RETURN_RETRY_DELAY: Final = 5  # s – po tym czasie sprawdzamy, czy światło przyjęło wartości

# Parametry light.turn_on, które oznaczają ręczne ustawienie jasności/barwy
BRIGHTNESS_PARAMS: Final = frozenset(
    {"brightness", "brightness_pct", "brightness_step", "brightness_step_pct", "profile"}
)
COLOR_PARAMS: Final = frozenset(
    {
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
OVERRIDE_PARAMS: Final = BRIGHTNESS_PARAMS | COLOR_PARAMS

SERVICE_APPLY: Final = "apply"
SERVICE_SET_MANUAL: Final = "set_manual"
SERVICE_PAUSE: Final = "pause"
SERVICE_RESUME: Final = "resume"
SERVICE_SET_CORRECTION: Final = "set_correction"
