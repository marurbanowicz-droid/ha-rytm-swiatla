"""Zmiana strefy: stopniowe przestawianie rytmu świateł przed podróżą i po powrocie.

Model:
- pełne przesunięcie = różnica czasu (cel − dom) w chwili wyjazdu, ze znakiem
  zegara świateł: podróż na wschód = światło wcześniej (wartość ujemna),
- przed wyjazdem plan robi część przesunięcia (domyślnie połowę), wg profilu,
  z ograniczeniem maksymalnego kroku na dobę,
- podczas pobytu: zwykły rytm, utrzymanie czasu docelowego albo wyłączenie Rytmu,
- po powrocie: readaptacja od pełnego przesunięcia do zera w zadanej liczbie dni.

Przesunięcie jest liczone w chwili zdarzenia (wschodu/zachodu), więc narasta
płynnie przez całą dobę, bez skoku o północy.
"""

from __future__ import annotations

import copy
from dataclasses import dataclass
from datetime import date, datetime, time, timedelta, timezone, tzinfo
import math
from typing import Any
from zoneinfo import ZoneInfo

from . import curve

# --- etapy
STAGE_INACTIVE = "inactive"
STAGE_SCHEDULED = "scheduled"
STAGE_PREPARING = "preparing"
STAGE_STAY = "stay"
STAGE_READAPTING = "readapting"
STAGE_FINISHED = "finished"
STAGES = [
    STAGE_INACTIVE,
    STAGE_SCHEDULED,
    STAGE_PREPARING,
    STAGE_STAY,
    STAGE_READAPTING,
    STAGE_FINISHED,
]

PROFILE_LINEAR = "linear"
PROFILE_SMOOTH = "smooth"
PROFILE_ACCEL = "accelerating"
PROFILE_DIRECTION = "direction"
PROFILES = [PROFILE_LINEAR, PROFILE_SMOOTH, PROFILE_ACCEL, PROFILE_DIRECTION]
# największe nachylenie profilu (pochodna na [0, 1]) – do pilnowania kroku na dobę
_MAX_SLOPE = {
    PROFILE_LINEAR: 1.0,
    PROFILE_SMOOTH: math.pi / 2,
    PROFILE_ACCEL: 2.0,
    PROFILE_DIRECTION: 1.0,
}
# typowe zalecenie: na wschód (światło wcześniej) do 1 h/dobę, na zachód do 1,5 h
DIRECTION_CAP_EARLIER = 1.0
DIRECTION_CAP_LATER = 1.5

DIRECTION_AUTO = "auto"
DIRECTION_EARLIER = "earlier"
DIRECTION_LATER = "later"
DIRECTIONS = [DIRECTION_AUTO, DIRECTION_EARLIER, DIRECTION_LATER]

SHIFT_HOME_CURVE = "home_curve"
SHIFT_TARGET_SUN = "target_sun"
SHIFT_MODES = [SHIFT_HOME_CURVE, SHIFT_TARGET_SUN]

STAY_NORMAL = "normal"
STAY_HOLD = "hold"
STAY_OFF = "off"
STAY_MODES = [STAY_NORMAL, STAY_HOLD, STAY_OFF]

DEFAULT_PLAN: dict[str, Any] = {
    "active": False,
    "target": None,  # {"latitude", "longitude", "name", "zone", "time_zone"}
    "departure": None,  # "YYYY-MM-DDTHH:MM" (czas domowy)
    "start": None,  # "YYYY-MM-DD" – początek przestawiania
    "pre_fraction": 0.5,  # część zmiany przed wyjazdem
    "return_date": None,  # "YYYY-MM-DD" albo None
    "readapt_days": 4,
    "profile": PROFILE_SMOOTH,
    "max_step": 1.0,  # h na dobę
    "direction": DIRECTION_AUTO,
    "shift_mode": SHIFT_HOME_CURVE,
    "earliest_light": "05:30:00",
    "latest_dim": "23:30:00",
    "during_stay": STAY_NORMAL,
    "groups": [],  # puste = wszystkie
    "notify": None,  # np. "notify.mobile_app_telefon"
    "notify_time": "08:00:00",
    "normal_today": None,  # "YYYY-MM-DD" – „zwykły rytm dziś”
    "shift_limits": True,  # limity dnia (najpóźniejszy wschód…) przesuwają się z zegarem
}


def default_plan(now: datetime) -> dict[str, Any]:
    """Nowy plan: wyjazd za tydzień o 10:00, przygotowanie od 4 dni przed."""
    plan = copy.deepcopy(DEFAULT_PLAN)
    dep = (now + timedelta(days=7)).replace(hour=10, minute=0, second=0, microsecond=0)
    plan["departure"] = dep.strftime("%Y-%m-%dT%H:%M")
    plan["start"] = (dep.date() - timedelta(days=4)).isoformat()
    return plan


def profile(x: float, name: str) -> float:
    """Kształt przejścia na [0, 1]."""
    x = min(max(x, 0.0), 1.0)
    if name == PROFILE_SMOOTH:
        return (1 - math.cos(math.pi * x)) / 2
    if name == PROFILE_ACCEL:
        return x * x
    return x


def light_shift(diff_hours: float, direction: str) -> float:
    """Przesunięcie zegara świateł (h) dla różnicy czasu cel − dom.

    Ujemne = światło wcześniej (podróż na wschód), dodatnie = później.
    """
    base = -diff_hours
    while base <= -12:
        base += 24
    while base > 12:
        base -= 24
    if direction == DIRECTION_EARLIER and base > 0:
        base -= 24
    elif direction == DIRECTION_LATER and base < 0:
        base += 24
    return base


def _tz(target: dict[str, Any] | None) -> tzinfo | None:
    if not target:
        return None
    name = target.get("time_zone")
    if name:
        try:
            return ZoneInfo(name)
        except Exception:  # noqa: BLE001
            pass
    return timezone(timedelta(hours=round(float(target["longitude"]) / 15)))


def _parse_time(value: Any) -> time:
    return time.fromisoformat(str(value))


@dataclass
class Schedule:
    """Wyliczone chwile i wartości planu."""

    diff_hours: float  # cel − dom w chwili wyjazdu
    full_shift: float  # pełne przesunięcie świateł (h)
    pre_shift: float  # przesunięcie osiągnięte w chwili wyjazdu (h)
    pre_wanted: float
    capped: bool  # czy limit kroku obciął część przed wyjazdem
    step_cap: float  # krok na dobę użyty do obcięcia
    start: datetime
    departure: datetime
    return_at: datetime | None
    readapt_end: datetime | None
    readapt_step: float | None  # największy krok na dobę w readaptacji


class TravelEval:
    """Plan + strefy → przesunięcie w dowolnej chwili. Bez zależności od HA."""

    def __init__(self, plan: dict[str, Any], home_tz: tzinfo) -> None:
        """Przygotuj harmonogram."""
        self.plan = plan
        self.home_tz = home_tz
        self.target_tz = _tz(plan.get("target"))
        self.schedule: Schedule | None = self._schedule()

    @property
    def ready(self) -> bool:
        """Czy plan ma cel i daty."""
        return self.schedule is not None

    @property
    def enabled(self) -> bool:
        """Czy plan jest włączony i kompletny."""
        return bool(self.plan.get("active")) and self.ready

    def _schedule(self) -> Schedule | None:
        p = self.plan
        if not p.get("target") or not p.get("departure") or self.target_tz is None:
            return None
        try:
            dep = datetime.fromisoformat(p["departure"]).replace(tzinfo=self.home_tz)
            start_date = date.fromisoformat(p["start"]) if p.get("start") else dep.date()
        except ValueError:
            return None
        start = datetime.combine(start_date, time(0), tzinfo=self.home_tz)
        start = min(start, dep)
        home_off = dep.utcoffset() or timedelta()
        tgt_off = dep.astimezone(self.target_tz).utcoffset() or timedelta()
        diff = (tgt_off - home_off).total_seconds() / 3600
        full = light_shift(diff, p.get("direction", DIRECTION_AUTO))

        days = (dep - start).total_seconds() / 86400
        prof = p.get("profile", PROFILE_SMOOTH)
        step = float(p.get("max_step", 1.0))
        if prof == PROFILE_DIRECTION:
            step = min(step, DIRECTION_CAP_EARLIER if full < 0 else DIRECTION_CAP_LATER)
        wanted = full * float(p.get("pre_fraction", 0.5))
        allowed = step * days / _MAX_SLOPE.get(prof, 1.0)
        pre = math.copysign(min(abs(wanted), allowed), wanted) if wanted else 0.0
        capped = abs(wanted) > allowed + 1e-9

        return_at = readapt_end = None
        readapt_step = None
        if p.get("return_date"):
            try:
                rd = date.fromisoformat(p["return_date"])
            except ValueError:
                rd = None
            if rd is not None:
                return_at = max(datetime.combine(rd, time(0), tzinfo=self.home_tz), dep)
                rdays = max(int(p.get("readapt_days", 4)), 1)
                readapt_end = return_at + timedelta(days=rdays)
                readapt_step = abs(full) * _MAX_SLOPE.get(prof, 1.0) / rdays
        return Schedule(
            diff_hours=diff,
            full_shift=full,
            pre_shift=pre,
            pre_wanted=wanted,
            capped=capped,
            step_cap=step,
            start=start,
            departure=dep,
            return_at=return_at,
            readapt_end=readapt_end,
            readapt_step=readapt_step,
        )

    def stage_at(self, moment: datetime) -> str:
        """Etap planu w danej chwili."""
        s = self.schedule
        if not self.enabled or s is None:
            return STAGE_INACTIVE
        if moment < s.start:
            return STAGE_SCHEDULED
        if moment < s.departure:
            return STAGE_PREPARING
        if s.return_at is None or moment < s.return_at:
            return STAGE_STAY
        if s.readapt_end is not None and moment < s.readapt_end:
            return STAGE_READAPTING
        return STAGE_FINISHED

    def fraction_at(self, moment: datetime) -> float:
        """Postęp przestawienia 0..1 (1 = pełna adaptacja do celu)."""
        s = self.schedule
        stage = self.stage_at(moment)
        if s is None or stage in (STAGE_INACTIVE, STAGE_SCHEDULED, STAGE_FINISHED):
            return 0.0
        if self._normal_today(moment):
            return 0.0
        prof = self.plan.get("profile", PROFILE_SMOOTH)
        if stage == STAGE_PREPARING:
            span = (s.departure - s.start).total_seconds()
            x = (moment - s.start).total_seconds() / span if span > 0 else 1.0
            pre = s.pre_shift / s.full_shift if s.full_shift else 0.0
            return pre * profile(x, prof)
        if stage == STAGE_STAY:
            return 1.0 if self.plan.get("during_stay", STAY_NORMAL) == STAY_HOLD else 0.0
        assert s.return_at is not None and s.readapt_end is not None
        span = (s.readapt_end - s.return_at).total_seconds()
        x = (moment - s.return_at).total_seconds() / span
        return 1 - profile(x, prof)

    def shift_at(self, moment: datetime) -> float:
        """Przesunięcie zegara rytmu (h) w danej chwili."""
        s = self.schedule
        return 0.0 if s is None else s.full_shift * self.fraction_at(moment)

    def _normal_today(self, moment: datetime) -> bool:
        day = self.plan.get("normal_today")
        return bool(day) and moment.astimezone(self.home_tz).date().isoformat() == day

    def suspends(self, moment: datetime) -> bool:
        """Czy Rytm ma być wyłączony (pobyt z opcją „wyłącz”)."""
        return (
            self.stage_at(moment) == STAGE_STAY
            and self.plan.get("during_stay") == STAY_OFF
        )

    def applies_to(self, group_id: str) -> bool:
        """Czy plan obejmuje grupę."""
        groups = self.plan.get("groups") or []
        return self.enabled and (not groups or group_id in groups)

    def target_local_date(self, moment: datetime) -> date | None:
        """Data w miejscu docelowym."""
        if self.target_tz is None:
            return None
        return moment.astimezone(self.target_tz).date()


@dataclass
class DayPlan:
    """Wynik planu dla jednego dnia (godziny w czasie domowym)."""

    window: curve.SunWindow
    shift_rise: float  # o ile przesunięty naturalny wschód (h)
    shift_set: float  # o ile przesunięty naturalny zachód (h)
    natural_rise: datetime | None
    natural_set: datetime | None
    limited_rise: bool  # o wschodzie zdecydował limit „najpóźniejszy wschód”
    limited_set: bool  # o zachodzie zdecydował limit „najwcześniejszy zachód”
    guarded: bool  # zadziałał bezpiecznik (najwcześniejsze / najpóźniejsze światło)


def _limit_dt(day: date, value: Any, tz: tzinfo) -> datetime:
    return datetime.combine(day, _parse_time(value), tzinfo=tz)


def plan_day(
    ev: TravelEval | None,
    *,
    day: date,
    tz: tzinfo,
    natural_rise: datetime | None,
    natural_set: datetime | None,
    target_rise: datetime | None,
    target_set: datetime | None,
    sunrise_offset: float,
    sunset_offset: float,
    latest_sunrise: Any,
    earliest_sunset: Any,
    rise_min: float,
    fall_min: float,
) -> DayPlan:
    """Okna dnia z planem zmiany strefy.

    - Wschód i zachód słońca przesuwają się NIEZALEŻNIE: przy „słońcu w miejscu
      docelowym” każdy o swoją różnicę (np. wschód +1 h 40 min, zachód +6 h 16 min),
      przy „przesuń krzywą domu” oba o różnicę czasu.
    - Przesunięcie = postęp planu × pełna różnica danego zdarzenia.
    - Offsety stosują się do przesuniętego słońca; limity dnia przesuwają się
      z zegarem (opcja „shift_limits”) albo zostają w czasie domowym.
    - Na końcu bezpieczniki: najwcześniejsze rozjaśnianie, najpóźniejsze ściemnianie.
    """
    latest = _limit_dt(day, latest_sunrise, tz)
    earliest = _limit_dt(day, earliest_sunset, tz)
    s = ev.schedule if ev is not None else None
    full = s.full_shift if s is not None else 0.0
    fr = ev.fraction_at(natural_rise or latest) if s is not None else 0.0
    fs = ev.fraction_at(natural_set or earliest) if s is not None else 0.0

    d_rise = d_set = full
    if (
        ev is not None
        and ev.plan.get("shift_mode") == SHIFT_TARGET_SUN
        and full
    ):
        if natural_rise is not None and target_rise is not None:
            tr_ = _near(target_rise, natural_rise + timedelta(hours=full))
            d_rise = (tr_ - natural_rise).total_seconds() / 3600
        if natural_set is not None and target_set is not None:
            ts_ = _near(target_set, natural_set + timedelta(hours=full))
            d_set = (ts_ - natural_set).total_seconds() / 3600
    shift_rise = fr * d_rise
    shift_set = fs * d_set

    if ev is None or ev.plan.get("shift_limits", True):
        latest += timedelta(hours=fr * full)
        earliest += timedelta(hours=fs * full)

    cand_rise = (
        natural_rise + timedelta(hours=shift_rise, minutes=sunrise_offset)
        if natural_rise is not None
        else None
    )
    cand_set = (
        natural_set + timedelta(hours=shift_set, minutes=sunset_offset)
        if natural_set is not None
        else None
    )
    sunrise = latest if cand_rise is None else min(cand_rise, latest)
    sunset = earliest if cand_set is None else max(cand_set, earliest)
    limited_rise = cand_rise is None or cand_rise > latest
    limited_set = cand_set is None or cand_set < earliest

    half_r = timedelta(minutes=max(rise_min, 0) / 2)
    half_f = timedelta(minutes=max(fall_min, 0) / 2)
    guarded = False
    if ev is not None and (fr or fs):
        e_light = _limit_dt(day, ev.plan.get("earliest_light", "05:30:00"), tz)
        dim_t = _parse_time(ev.plan.get("latest_dim", "23:30:00"))
        l_dim = datetime.combine(day, dim_t, tzinfo=tz)
        if dim_t < time(12):
            l_dim += timedelta(days=1)
        if sunrise - half_r < e_light:
            sunrise = e_light + half_r
            guarded = True
        if sunset + half_f > l_dim:
            sunset = l_dim - half_f
            guarded = True
        if sunset - half_f < sunrise + half_r:
            sunset = sunrise + half_r + half_f
    return DayPlan(
        window=curve.SunWindow(
            sunrise=sunrise,
            sunset=sunset,
            rise_start=sunrise - half_r,
            rise_end=sunrise + half_r,
            fall_start=sunset - half_f,
            fall_end=sunset + half_f,
        ),
        shift_rise=shift_rise,
        shift_set=shift_set,
        natural_rise=natural_rise,
        natural_set=natural_set,
        limited_rise=limited_rise,
        limited_set=limited_set,
        guarded=guarded,
    )


def _near(value: datetime, reference: datetime) -> datetime:
    """Przesuń o całe doby tak, by wartość była najbliżej odniesienia."""
    while value - reference > timedelta(hours=12):
        value -= timedelta(days=1)
    while reference - value > timedelta(hours=12):
        value += timedelta(days=1)
    return value


def fmt_shift(hours: float) -> str:
    """−1 h 30 min / +45 min / 0."""
    minutes = round(hours * 60)
    if minutes == 0:
        return "0"
    sign = "−" if minutes < 0 else "+"
    h, m = divmod(abs(minutes), 60)
    if h and m:
        return f"{sign}{h} h {m} min"
    if h:
        return f"{sign}{h} h"
    return f"{sign}{m} min"
