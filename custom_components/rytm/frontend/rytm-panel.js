/*
 * Rytm światła – panel sterowania w pasku bocznym Home Assistanta.
 * Serwowany i rejestrowany przez integrację (/rytm).
 */

const PANEL_VERSION = "0.11.0";
const BASE = "/rytm_static";

/* ------------------------------------------------------------------ teksty */
const TXT = {
  pl: {
    title: "Rytm światła",
    rhythm: "Rytm",
    sleep: "Sen",
    off: "Wył.",
    manual: "Ręczny",
    sun_home: "Słońce – dom",
    sun_zone: "Słońce – strefa",
    curve: "Krzywa doby",
    drag_hint: "Przeciągaj uchwyty. Zmiana zapisuje się po puszczeniu.",
    color: "Barwa",
    color_hint: "Przeciągnij końce zakresu",
    linear: "Liniowo",
    smooth: "Łagodnie",
    both: "Jasność + barwa",
    brightness: "Jasność",
    color_only: "Barwa",
    exact: "Dokładne wartości",
    b_min: "Jasność min",
    b_max: "Jasność max",
    k_min: "Barwa min",
    k_max: "Barwa max",
    off_rise: "Offset wschodu",
    off_set: "Offset zachodu",
    lim_rise: "Najpóźniejszy wschód",
    lim_set: "Najwcześniejszy zachód",
    rise_d: "Czas narastania",
    fall_d: "Czas opadania",
    sunrise: "wschód",
    sunset: "zachód",
    natural: "naturalny",
    limit: "limit",
    now: "teraz",
    manual_pad: "Wartości ręczne",
    manual_hint: "Przeciągnij punkt: poziomo barwa, pionowo jasność.",
    sleep_card: "Sen",
    sleep_hint: "Przygaszone światło na noc, w każdym aktywnym trybie.",
    sleep_sched: "Godziny snu",
    sleep_from: "Początek snu",
    sleep_to: "Koniec snu",
    sleep_fade: "Przejście przed i po",
    sleep_info: "Światła ściemniają się od {a}, wartości snu mają od {b} do {c}, a zwykły rytm wraca o {d}.",
    sleep_same: "Początek i koniec są takie same, więc sen się nie włączy.",
    sleep_skipped: "Sen tej nocy pominięty. Włącz przełącznik Sen, żeby wrócił.",
    sleep_until: "Sen włączony ręcznie, skończy się o {c}.",
    sleep_forever: "Sen włączony ręcznie, trwa do wyłączenia.",
    sleep_plan: "Światło w ciągu doby",
    own_sleep: "Własne wartości snu",
    corr_b_l: "Jasność",
    corr_k_l: "Barwa",
    lights: "Światła i korekty",
    vs_target: "względem celu grupy",
    light: "Światło",
    corr_b: "Jasność ×",
    corr_k: "Barwa ±",
    steers: "steruje",
    paused: "wstrzymane",
    light_off: "zgaszone",
    resume: "Wznów",
    pause: "Wstrzymaj",
    resume_all: "Wznów wszystkie",
    reset: "Bez korekty",
    advanced: "Zaawansowane",
    interval: "Interwał aktualizacji",
    transition: "Przejście",
    separate: "Osobne komendy jasności i barwy",
    save_reload: "Zapisz (przeładuje integrację)",
    off_info: "Rytm jest wyłączony dla tej grupy. Włącz przełącznik albo wybierz tryb.",
    no_groups: "Nie ma jeszcze grup. Dodaj grupę świateł w Ustawienia → Urządzenia i usługi → Rytm światła.",
    location: "Lokalizacja",
    loc_hint: "Przeciągnij globus pod celownik albo wpisz współrzędne.",
    under_cross: "Lokalizacja pod celownikiem",
    go: "Przejdź",
    coords_ph: "np. 54.35, 18.65",
    coords_err: "Wpisz szerokość i długość, np. 54.35, 18.65 albo 54.35N 18.65E.",
    there: "tam (lokalnie)",
    pl_time: "czas polski",
    home_time: "czas domowy",
    nat_rise: "Wschód naturalny",
    eff_rise: "Wschód efektywny",
    nat_set: "Zachód naturalny",
    eff_set: "Zachód efektywny",
    eff_note: "Efektywne = po offsecie i limitach grupy.",
    lim_rise_note: "wschód przycięty do limitu",
    lim_set_note: "zachód podniesiony do limitu",
    no_limits: "Dziś limity nie działają.",
    polar_day: "dzień polarny",
    polar_night: "noc polarna",
    polar_note: "Słońce dziś tam nie wschodzi lub nie zachodzi, więc Rytm użyje limitów.",
    approx_tz: "przybliżona z długości geograficznej",
    day_bar: "Doba u Ciebie: jasno wg Rytmu",
    save_loc: "Zapisz lokalizację",
    revert: "Przywróć zapisaną",
    saved: "Zapisano",
    saved_loc: "Zapisana",
    coordinates: "współrzędne",
    unsaved: "niezapisana zmiana",
    error: "Nie udało się zapisać",
    more: "Więcej ustawień",
    adv_curve_hint: "Jak często i jak płynnie Rytm wysyła zmiany do świateł.",
    quick_tr: "Przejście po zmianie ustawień",
    on_tr: "Przejście przy włączeniu światła",
    reload_note: "Interwał i przejście zapisują się w konfiguracji grupy i przeładowują integrację.",
    corr_hint: "Korekty zmieniają jasność (×) i barwę (±K) pojedynczych świateł względem celu grupy.",
    tol_b: "Tolerancja jasności",
    tol_m: "Tolerancja barwy",
    grace: "Margines po przejściu",
    ret_grace: "Margines po powrocie z offline",
    ret_hint: "Przez ten czas po powrocie światła z offline jego komunikaty nie są traktowane jako ręczna zmiana.",
    tol_hint: "Odchylenie stanu większe niż tolerancja oznacza ręczną zmianę i wstrzymuje światło. Większe wartości = mniej fałszywych wstrzymań, mniejsze = szybsza reakcja na pilota.",
    group_cfg: "Grupa",
    group_name: "Nazwa grupy",
    find_light: "Szukaj światła",
    in_group: "w grupie",
    need_light: "Wybierz co najmniej jedno światło",
    corr_short: "korekta",
    rise_s: "wschód",
    set_s: "zachód",
    sun_there: "słońce tam po przestawieniu",
    col_sun: "Słońce w domu (wsch./zach.)",
    note_limit: "godzinę wyznacza limit grupy (najpóźniejszy wschód {r}, najwcześniejszy zachód {s}), a nie słońce.",
    note_limit_shift: "Limity przesuwają się razem z planem (zmienisz to w Zaawansowanych).",
    note_limit_home: "Limity zostają w czasie domowym.",
    note_guard: "zadziałał bezpiecznik planu (rozjaśnianie nie przed {e}, ściemnianie nie po {l}).",
    md_home: "Wschód i zachód przesuwają się o tę samą różnicę czasu.",
    md_target: "Wschód i zachód przesuwają się niezależnie, każdy o swoją różnicę względem słońca w domu.",
    shift_limits: "Przesuwaj limity dnia razem z planem",
    shift_limits_hint: "Włączone: limity (np. najwcześniejszy zachód 18:30) przesuwają się z zegarem i po przestawieniu działają w czasie docelowym. Wyłączone: zostają w czasie domowym, więc zimą mogą zasłonić część przesunięcia.",
    tz_title: "Zmiana strefy",
    tz_active: "Plan aktywny",
    tz_only_sun: "Plan przesuwa krzywą w trybach Słońce. W bieżącym trybie nie ma wpływu na światła.",
    st_inactive: "nieaktywny",
    st_scheduled: "zaplanowany",
    st_preparing: "przygotowanie",
    st_stay: "pobyt",
    st_readapting: "readaptacja",
    st_finished: "zakończony",
    day_of: "dzień",
    of: "z",
    target: "Cel",
    no_target: "nie ustawiono",
    departure: "Wyjazd",
    prep_from: "przygotowanie od",
    before_dep: "Przed wyjazdem",
    rest_after: "reszta po przylocie",
    capped: "obcięte przez limit kroku",
    ret: "Powrót",
    no_return: "bez powrotu",
    readapt: "readaptacja",
    days_w: "dni",
    tz_target: "Cel podróży",
    tz_target_hint: "Przeciągnij globus pod celownik, wpisz współrzędne albo wybierz strefę.",
    tz_name: "Nazwa celu",
    set_target: "Ustaw jako cel",
    dates: "Terminy",
    dep_at: "Wyjazd (data i godzina)",
    start_at: "Początek przestawiania",
    with_return: "Z powrotem",
    ret_at: "Data powrotu",
    readapt_days: "Readaptacja (dni)",
    pre_part: "Część zmiany przed wyjazdem",
    plan_chart: "Plan przesunięcia",
    plan_hint: "Przeciągnij znaczniki: start, wyjazd, powrót.",
    p_linear: "Stały krok",
    p_smooth: "Łagodnie",
    p_accelerating: "Przyspieszająco",
    p_direction: "Wg kierunku",
    m_home: "Przesuń krzywą domu",
    m_target: "Słońce w miejscu docelowym",
    d_auto: "Najkrótsza droga",
    d_earlier: "Zawsze wcześniej",
    d_later: "Zawsze później",
    max_step: "Maks. krok na dobę",
    pd_linear: "Codziennie ta sama zmiana.",
    pd_smooth: "Mała zmiana na początku i na końcu, większa w środku.",
    pd_accelerating: "Najmniej na początku, najwięcej tuż przed wyjazdem.",
    pd_direction: "Tempo zależne od kierunku: wcześniej do 1 h na dobę, później do 1,5 h. Typowe zalecenie, nie porada medyczna.",
    days_table: "Dni planu – godziny w domu",
    ref_group: "dla grupy",
    col_day: "Dzień",
    col_stage: "Etap",
    col_shift: "Przesunięcie słońca",
    col_up: "Rozjaśnianie",
    col_down: "Ściemnianie",
    earlier: "wcześniej",
    later: "później",
    limits: "Ograniczenia i powiadomienia",
    earliest_light: "Najwcześniejsze rozjaśnianie",
    latest_dim: "Najpóźniejsze ściemnianie",
    during_stay: "Podczas pobytu",
    stay_normal: "Zwykły rytm",
    stay_hold: "Trzymaj czas docelowy",
    stay_off: "Wyłącz Rytm",
    groups_in: "Grupy objęte planem",
    notify: "Codzienne powiadomienie",
    notify_none: "bez powiadomienia",
    notify_time: "Godzina powiadomienia",
    normal_today: "Zwykły rytm dziś",
    end_plan: "Zakończ plan",
    start_m: "start",
    dep_m: "wyjazd",
    ret_m: "powrót",
    today: "dziś",
    diff_txt: "względem domu",
    preview_badge: "podgląd – zatwierdź „Ustaw jako cel”",
    no_chart: "Wykres planu pojawi się po wybraniu celu podróży: przeciągnij globus, wpisz współrzędne albo wybierz strefę, a potem kliknij „Ustaw jako cel”.",
    pl_short: "czas polski",
    home_short: "w domu",
    local_short: "lokalnie",
  },
  en: {
    title: "Light rhythm",
    rhythm: "Rhythm",
    sleep: "Sleep",
    off: "Off",
    manual: "Manual",
    sun_home: "Sun – home",
    sun_zone: "Sun – zone",
    curve: "Day curve",
    drag_hint: "Drag the handles. Changes are saved on release.",
    color: "Colour",
    color_hint: "Drag the ends of the range",
    linear: "Linear",
    smooth: "Smooth",
    both: "Brightness + colour",
    brightness: "Brightness",
    color_only: "Colour",
    exact: "Exact values",
    b_min: "Brightness min",
    b_max: "Brightness max",
    k_min: "Colour min",
    k_max: "Colour max",
    off_rise: "Sunrise offset",
    off_set: "Sunset offset",
    lim_rise: "Latest sunrise",
    lim_set: "Earliest sunset",
    rise_d: "Ramp-up duration",
    fall_d: "Ramp-down duration",
    sunrise: "sunrise",
    sunset: "sunset",
    natural: "natural",
    limit: "limit",
    now: "now",
    manual_pad: "Manual values",
    manual_hint: "Drag the point: horizontal colour, vertical brightness.",
    sleep_card: "Sleep",
    sleep_hint: "Dim light for the night, in every active mode.",
    sleep_sched: "Sleep schedule",
    sleep_from: "Sleep start",
    sleep_to: "Sleep end",
    sleep_fade: "Fade before and after",
    sleep_info: "Lights start dimming at {a}, hold the sleep values from {b} to {c}, and the normal rhythm is back at {d}.",
    sleep_same: "Start and end are the same, so sleep won't turn on.",
    sleep_skipped: "Sleep is skipped tonight. Turn on the Sleep switch to bring it back.",
    sleep_until: "Sleep turned on manually, ends at {c}.",
    sleep_forever: "Sleep turned on manually, stays on until you turn it off.",
    sleep_plan: "Light through the day",
    own_sleep: "Own sleep values",
    corr_b_l: "Brightness",
    corr_k_l: "Colour",
    lights: "Lights and corrections",
    vs_target: "relative to the group target",
    light: "Light",
    corr_b: "Brightness ×",
    corr_k: "Colour ±",
    steers: "controlled",
    paused: "paused",
    light_off: "off",
    resume: "Resume",
    pause: "Pause",
    resume_all: "Resume all",
    reset: "No correction",
    advanced: "Advanced",
    interval: "Update interval",
    transition: "Transition",
    separate: "Separate brightness and colour commands",
    save_reload: "Save (reloads the integration)",
    off_info: "Rhythm is off for this group. Turn on the switch or pick a mode.",
    no_groups: "No groups yet. Add a light group in Settings → Devices and services → Light rhythm.",
    location: "Location",
    loc_hint: "Drag the globe under the crosshair or type coordinates.",
    under_cross: "Location under the crosshair",
    go: "Go",
    coords_ph: "e.g. 54.35, 18.65",
    coords_err: "Enter latitude and longitude, e.g. 54.35, 18.65 or 54.35N 18.65E.",
    there: "there (local)",
    pl_time: "Polish time",
    home_time: "home time",
    nat_rise: "Natural sunrise",
    eff_rise: "Effective sunrise",
    nat_set: "Natural sunset",
    eff_set: "Effective sunset",
    eff_note: "Effective = after the group's offset and limits.",
    lim_rise_note: "sunrise capped at the limit",
    lim_set_note: "sunset raised to the limit",
    no_limits: "No limits apply today.",
    polar_day: "polar day",
    polar_night: "polar night",
    polar_note: "The sun doesn't rise or set there today, so Rhythm uses the limits.",
    approx_tz: "approximated from longitude",
    day_bar: "Your day: light according to Rhythm",
    save_loc: "Save location",
    revert: "Revert to saved",
    saved: "Saved",
    saved_loc: "Saved",
    coordinates: "coordinates",
    unsaved: "unsaved change",
    error: "Couldn't save",
    more: "More settings",
    adv_curve_hint: "How often and how smoothly Rhythm sends changes to the lights.",
    quick_tr: "Transition after a settings change",
    on_tr: "Transition when a light turns on",
    reload_note: "Interval and transition are stored in the group configuration and reload the integration.",
    corr_hint: "Corrections change brightness (×) and colour (±K) of single lights relative to the group target.",
    tol_b: "Brightness tolerance",
    tol_m: "Colour tolerance",
    grace: "Grace after transition",
    ret_grace: "Grace after coming back online",
    ret_hint: "For this long after a light comes back online, its reports aren't treated as a manual change.",
    tol_hint: "A state deviation above the tolerance means a manual change and pauses the light. Higher = fewer false pauses, lower = faster reaction to a remote.",
    group_cfg: "Group",
    group_name: "Group name",
    find_light: "Find a light",
    in_group: "in group",
    need_light: "Select at least one light",
    corr_short: "correction",
    rise_s: "sunrise",
    set_s: "sunset",
    sun_there: "sun there after adapting",
    col_sun: "Sun at home (rise/set)",
    note_limit: "the time comes from the group limit (latest sunrise {r}, earliest sunset {s}), not from the sun.",
    note_limit_shift: "Limits move with the plan (change it in Advanced).",
    note_limit_home: "Limits stay in home time.",
    note_guard: "a plan safeguard applied (no brightening before {e}, no dimming after {l}).",
    md_home: "Sunrise and sunset move by the same time difference.",
    md_target: "Sunrise and sunset move independently, each by its own difference from the sun at home.",
    shift_limits: "Move the day limits with the plan",
    shift_limits_hint: "On: limits (e.g. earliest sunset 18:30) move with the clock and work in destination time after adapting. Off: they stay in home time, so in winter they can hide part of the shift.",
    tz_title: "Time zone change",
    tz_active: "Plan active",
    tz_only_sun: "The plan shifts the curve in Sun modes. In the current mode it doesn't affect the lights.",
    st_inactive: "inactive",
    st_scheduled: "scheduled",
    st_preparing: "preparing",
    st_stay: "stay",
    st_readapting: "readapting",
    st_finished: "finished",
    day_of: "day",
    of: "of",
    target: "Destination",
    no_target: "not set",
    departure: "Departure",
    prep_from: "preparing from",
    before_dep: "Before departure",
    rest_after: "the rest after arrival",
    capped: "capped by the step limit",
    ret: "Return",
    no_return: "no return",
    readapt: "readapting",
    days_w: "days",
    tz_target: "Destination",
    tz_target_hint: "Drag the globe under the crosshair, type coordinates or pick a zone.",
    tz_name: "Destination name",
    set_target: "Set as destination",
    dates: "Dates",
    dep_at: "Departure (date and time)",
    start_at: "Start shifting",
    with_return: "With return",
    ret_at: "Return date",
    readapt_days: "Readaptation (days)",
    pre_part: "Part of the change before departure",
    plan_chart: "Shift plan",
    plan_hint: "Drag the markers: start, departure, return.",
    p_linear: "Fixed step",
    p_smooth: "Smooth",
    p_accelerating: "Accelerating",
    p_direction: "By direction",
    m_home: "Shift the home curve",
    m_target: "Destination sun",
    d_auto: "Shortest way",
    d_earlier: "Always earlier",
    d_later: "Always later",
    max_step: "Max step per day",
    pd_linear: "The same change every day.",
    pd_smooth: "Small change at the start and end, larger in the middle.",
    pd_accelerating: "Least at the start, most just before departure.",
    pd_direction: "Pace by direction: earlier up to 1 h a day, later up to 1.5 h. A common recommendation, not medical advice.",
    days_table: "Plan days – home times",
    ref_group: "for group",
    col_day: "Day",
    col_stage: "Stage",
    col_shift: "Sun shift",
    col_up: "Brightening",
    col_down: "Dimming",
    earlier: "earlier",
    later: "later",
    limits: "Limits and notifications",
    earliest_light: "Earliest brightening",
    latest_dim: "Latest dimming",
    during_stay: "During the stay",
    stay_normal: "Normal rhythm",
    stay_hold: "Keep destination time",
    stay_off: "Turn Rhythm off",
    groups_in: "Groups in the plan",
    notify: "Daily notification",
    notify_none: "no notification",
    notify_time: "Notification time",
    normal_today: "Normal rhythm today",
    end_plan: "End plan",
    start_m: "start",
    dep_m: "departure",
    ret_m: "return",
    today: "today",
    diff_txt: "vs home",
    preview_badge: "preview – confirm with “Set as destination”",
    no_chart: "The plan chart appears once you pick a destination: drag the globe, type coordinates or pick a zone, then click “Set as destination”.",
    pl_short: "Polish time",
    home_short: "home",
    local_short: "local",
  },
};

/* ----------------------------------------------------------------- pomoc */
if (typeof CanvasRenderingContext2D !== "undefined" && !CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function roundRect(x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    this.moveTo(x + rr, y);
    this.arcTo(x + w, y, x + w, y + h, rr);
    this.arcTo(x + w, y + h, x, y + h, rr);
    this.arcTo(x, y + h, x, y, rr);
    this.arcTo(x, y, x + w, y, rr);
    this.closePath();
  };
}
/* zajętość na czas przeciągania suwaka (do puszczenia, nawet bez zmiany) */
function holdWhileDragging(inp, busy) {
  inp.addEventListener("pointerdown", () => {
    busy(true);
    window.addEventListener("pointerup", () => busy(false), { once: true });
  });
}
const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);
const snap = (v, step) => Math.round(v / step) * step;
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const KSTOPS = [
  [2000, [255, 106, 0]],
  [2700, [255, 150, 40]],
  [3300, [240, 190, 70]],
  [4000, [190, 205, 160]],
  [5000, [130, 175, 255]],
  [6500, [70, 125, 255]],
];
function kRgb(k) {
  const m = 1e6 / clamp(k || 3000, 2000, 6500);
  for (let i = 0; i < KSTOPS.length - 1; i++) {
    const [k1, c1] = KSTOPS[i];
    const [k2, c2] = KSTOPS[i + 1];
    const m1 = 1e6 / k1;
    const m2 = 1e6 / k2;
    if (m <= m1 && m >= m2) {
      const f = (m1 - m) / (m1 - m2);
      return c1.map((v, j) => Math.round(v + (c2[j] - v) * f));
    }
  }
  return KSTOPS[KSTOPS.length - 1][1];
}
const rgba = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const hhmm = (m) => {
  if (m == null || Number.isNaN(m)) return "–";
  const mm = ((Math.round(m) % 1440) + 1440) % 1440;
  return `${String(Math.floor(mm / 60)).padStart(2, "0")}:${String(mm % 60).padStart(2, "0")}`;
};
const timeToMin = (s) => {
  const [h, m] = String(s || "0:0").split(":").map(Number);
  return h * 60 + (m || 0);
};
const minToTime = (m) => `${hhmm(clamp(m, 0, 1435))}:00`;
function minutesInTz(date, tz) {
  try {
    const p = new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(date);
    return Number(p.find((x) => x.type === "hour").value) * 60 + Number(p.find((x) => x.type === "minute").value);
  } catch (_e) {
    return date.getHours() * 60 + date.getMinutes();
  }
}
function fmtInTz(iso, tz, offsetH) {
  if (!iso) return null;
  const d = new Date(iso);
  if (tz) {
    try {
      return new Intl.DateTimeFormat("pl-PL", { timeZone: tz, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(d);
    } catch (_e) {
      /* dalej przybliżenie */
    }
  }
  const s = new Date(d.getTime() + (offsetH || 0) * 3600000);
  return `${String(s.getUTCHours()).padStart(2, "0")}:${String(s.getUTCMinutes()).padStart(2, "0")}`;
}

/* krzywa liczona tak samo jak w curve.py – do podglądu w trakcie przeciągania */
function windowFrom(s, natR, natS) {
  const limR = timeToMin(s.latest_sunrise);
  const limS = timeToMin(s.earliest_sunset);
  const sr = natR == null ? limR : Math.min(natR + s.sunrise_offset, limR);
  const ss = natS == null ? limS : Math.max(natS + s.sunset_offset, limS);
  return { sr, ss, rs: sr - s.rise_minutes / 2, re: sr + s.rise_minutes / 2, fs: ss - s.fall_minutes / 2, fe: ss + s.fall_minutes / 2, limR, limS };
}
const ease = (f, shape) => (shape === "smooth" ? (1 - Math.cos(Math.PI * f)) / 2 : f);
function frac(m, a, b) {
  if (b <= a) return m >= b ? 1 : 0;
  return clamp((m - a) / (b - a), 0, 1);
}
function curveAt(m, w, s) {
  const p = Math.max(0, Math.min(ease(frac(m, w.rs, w.re), s.shape), 1 - ease(frac(m, w.fs, w.fe), s.shape)));
  const b = s.brightness_min + (s.brightness_max - s.brightness_min) * p;
  const m1 = 1e6 / s.kelvin_min;
  const m2 = 1e6 / s.kelvin_max;
  return [b, Math.round(1e6 / (m1 + (m2 - m1) * p))];
}

function setupCanvas(canvas, h) {
  const w = canvas.parentElement.clientWidth;
  const dpr = window.devicePixelRatio || 1;
  canvas.style.height = `${h}px`;
  canvas.style.width = "100%";
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, w, h };
}
function themeColors(el) {
  const cs = getComputedStyle(el);
  const v = (n, fb) => cs.getPropertyValue(n).trim() || fb;
  return {
    text: v("--primary-text-color", "#212121"),
    sub: v("--secondary-text-color", "#727272"),
    grid: v("--divider-color", "rgba(127,127,127,.25)"),
    bg: v("--card-background-color", "#fff"),
    accent: v("--primary-color", "#03a9f4"),
  };
}

/* Przeciąganie wspólne dla widgetów canvas */
function bindDrag(canvas, { hit, move, end, busy }) {
  let active = null;
  canvas.addEventListener("pointerdown", (e) => {
    const r = canvas.getBoundingClientRect();
    const h = hit(e.clientX - r.left, e.clientY - r.top);
    if (!h) return;
    active = h;
    busy(true);
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch (_e) {
      /* syntetyczne zdarzenie */
    }
    e.preventDefault();
  });
  canvas.addEventListener("pointermove", (e) => {
    const r = canvas.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    if (active) move(active, x, y);
    else canvas.style.cursor = hit(x, y) ? "grab" : "default";
  });
  const stop = () => {
    if (!active) return;
    const a = active;
    active = null;
    end(a);
    busy(false);
  };
  canvas.addEventListener("pointerup", stop);
  canvas.addEventListener("pointercancel", stop);
}

/* godziny snu – tak samo jak w sleep.py */
const SLEEP_C = [105, 135, 235];
function sleepWeight(m, windows, shape) {
  let best = 0;
  for (const w of windows || []) {
    if (m >= w.start && m < w.end) return 1;
    let v = 0;
    if (m < w.start && w.fade_in) v = 1 - (w.start - m) / w.fade_in;
    else if (m >= w.end && w.fade_out) v = 1 - (m - w.end) / w.fade_out;
    best = Math.max(best, ease(clamp(v, 0, 1), shape));
  }
  return best;
}
function withSleep([b, k], m, s, windows) {
  const p = sleepWeight(m, windows, s.shape);
  if (!p) return [b, k];
  const m1 = 1e6 / k;
  return [b + (s.sleep_brightness - b) * p, Math.round(1e6 / (m1 + (1e6 / s.sleep_kelvin - m1) * p))];
}
function drawSleep(ctx, windows, X, top, bottom) {
  for (const w of windows || []) {
    const x1 = X(clamp(w.start, 0, 1440));
    const x2 = X(clamp(w.end, 0, 1440));
    if (x2 <= x1) continue;
    ctx.fillStyle = rgba(SLEEP_C, 0.15);
    ctx.fillRect(x1, top, x2 - x1, bottom - top);
    if (x2 - x1 < 16) continue;
    ctx.fillStyle = rgba(SLEEP_C);
    ctx.font = "14px Roboto, Noto, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillText("☾", (x1 + x2) / 2, top + 4);
  }
}

/* doba ze snem – tylko podgląd (tryb ręczny, gdzie nie ma krzywej słońca) */
class PlanChart {
  constructor(canvas, { group, tz }) {
    this.c = canvas;
    this.g = group;
    this.tz = tz;
    this.draw();
  }

  draw() {
    const { ctx, w, h } = setupCanvas(this.c, 130);
    const col = themeColors(this.c);
    const X = (m) => 38 + ((w - 52) * m) / 1440;
    const Y = (b) => 8 + ((h - 30) * (100 - b)) / 100;
    ctx.clearRect(0, 0, w, h);
    drawSleep(ctx, this.g.card.sleep_windows, X, Y(100), Y(0));
    ctx.font = "11px Roboto, Noto, sans-serif";
    ctx.textBaseline = "middle";
    ctx.lineWidth = 1;
    for (const b of [0, 50, 100]) {
      ctx.strokeStyle = col.grid;
      ctx.beginPath();
      ctx.moveTo(X(0), Y(b));
      ctx.lineTo(X(1440), Y(b));
      ctx.stroke();
      ctx.fillStyle = col.sub;
      ctx.textAlign = "right";
      ctx.fillText(`${b}%`, 32, Y(b));
    }
    ctx.textAlign = "center";
    for (let hh = 0; hh <= 24; hh += 3) ctx.fillText(String(hh), X(hh * 60), h - 8);
    const plan = this.g.card.plan || [];
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    for (let i = 1; i < plan.length; i++) {
      ctx.strokeStyle = rgba(kRgb(plan[i][2]));
      ctx.beginPath();
      ctx.moveTo(X(plan[i - 1][0]), Y(plan[i - 1][1]));
      ctx.lineTo(X(plan[i][0]), Y(plan[i][1]));
      ctx.stroke();
    }
    ctx.lineCap = "butt";
    const now = X(minutesInTz(new Date(), this.tz));
    ctx.strokeStyle = col.text;
    ctx.lineWidth = 1;
    ctx.setLineDash([2, 3]);
    ctx.beginPath();
    ctx.moveTo(now, Y(100));
    ctx.lineTo(now, Y(0));
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

/* ------------------------------------------------------- edytor krzywej */
class CurveEditor {
  constructor(canvas, { group, tz, t, onCommit, busy }) {
    this.c = canvas;
    this.g = group;
    this.tz = tz;
    this.t = t;
    this.s = { ...group.settings };
    this.natR = group.sun.natural_sunrise_min;
    this.natS = group.sun.natural_sunset_min;
    this.onCommit = onCommit;
    this.changed = {};
    bindDrag(canvas, {
      hit: (x, y) => this.hit(x, y),
      move: (h, x, y) => this.move(h, x, y),
      end: () => this.commit(),
      busy,
    });
    this.draw();
  }

  geom() {
    const pad = { l: 38, r: 14, t: 34, b: 44 };
    const W = this.w;
    const H = this.h;
    return {
      pad,
      X: (m) => pad.l + ((W - pad.l - pad.r) * clamp(m, 0, 1440)) / 1440,
      Y: (b) => pad.t + ((H - pad.t - pad.b) * (100 - b)) / 100,
      M: (x) => ((x - pad.l) / (W - pad.l - pad.r)) * 1440,
      B: (y) => 100 - ((y - pad.t) / (H - pad.t - pad.b)) * 100,
    };
  }

  handles() {
    const w = windowFrom(this.s, this.natR, this.natS);
    const { X, Y, pad } = this.geom();
    const axis = this.h - pad.b;
    const nightX = w.rs > 120 ? w.rs / 2 : (w.fe + 1440) / 2;
    return [
      { id: "rs", x: X(w.rs), y: axis, shape: "circle", c: [235, 140, 30] },
      { id: "re", x: X(w.re), y: axis, shape: "circle", c: [235, 140, 30] },
      { id: "fs", x: X(w.fs), y: axis, shape: "circle", c: [130, 95, 220] },
      { id: "fe", x: X(w.fe), y: axis, shape: "circle", c: [130, 95, 220] },
      { id: "sr", x: X(w.sr), y: pad.t - 2, shape: "pill", c: [235, 140, 30] },
      { id: "ss", x: X(w.ss), y: pad.t - 2, shape: "pill", c: [130, 95, 220] },
      { id: "limR", x: X(w.limR), y: axis + 16, shape: "tri", c: [235, 140, 30] },
      { id: "limS", x: X(w.limS), y: axis + 16, shape: "tri", c: [130, 95, 220] },
      { id: "max", x: X((w.re + w.fs) / 2), y: Y(this.s.brightness_max), shape: "square" },
      { id: "min", x: X(nightX), y: Y(this.s.brightness_min), shape: "square" },
    ];
  }

  hit(x, y) {
    let best = null;
    let bd = 18 * 18;
    for (const h of this.handles()) {
      const d = (h.x - x) ** 2 + (h.y - y) ** 2;
      if (d < bd) {
        bd = d;
        best = h.id;
      }
    }
    return best;
  }

  set(key, value) {
    if (this.s[key] !== value) {
      this.s[key] = value;
      this.changed[key] = value;
    }
  }

  move(id, x, y) {
    const { M, B } = this.geom();
    const m = M(x);
    const w = windowFrom(this.s, this.natR, this.natS);
    const s5 = (v) => snap(v, 5);
    switch (id) {
      case "rs": this.set("rise_minutes", clamp(s5(2 * (w.sr - m)), 0, 240)); break;
      case "re": this.set("rise_minutes", clamp(s5(2 * (m - w.sr)), 0, 240)); break;
      case "fs": this.set("fall_minutes", clamp(s5(2 * (w.ss - m)), 0, 240)); break;
      case "fe": this.set("fall_minutes", clamp(s5(2 * (m - w.ss)), 0, 240)); break;
      case "sr": if (this.natR != null) this.set("sunrise_offset", clamp(s5(m - this.natR), -180, 180)); break;
      case "ss": if (this.natS != null) this.set("sunset_offset", clamp(s5(m - this.natS), -180, 180)); break;
      case "limR": this.set("latest_sunrise", minToTime(s5(m))); break;
      case "limS": this.set("earliest_sunset", minToTime(s5(m))); break;
      case "max": this.set("brightness_max", clamp(Math.round(B(y)), this.s.brightness_min, 100)); break;
      case "min": this.set("brightness_min", clamp(Math.round(B(y)), 1, this.s.brightness_max)); break;
      default:
    }
    this.dragging = id;
    this.draw();
  }

  commit() {
    this.dragging = null;
    const ch = this.changed;
    this.changed = {};
    this.draw();
    if (Object.keys(ch).length) this.onCommit(ch);
  }

  draw() {
    const { ctx, w, h } = setupCanvas(this.c, this.c.parentElement.clientWidth < 500 ? 230 : 270);
    this.w = w;
    this.h = h;
    const col = themeColors(this.c);
    const { X, Y, pad } = this.geom();
    const t = this.t;
    const s = this.s;
    const win = windowFrom(s, this.natR, this.natS);
    const axis = h - pad.b;
    ctx.clearRect(0, 0, w, h);
    ctx.font = "11px Roboto, Noto, sans-serif";
    const text = (x, y, str, align = "center", color = col.sub, bold = false) => {
      ctx.font = `${bold ? "500 " : ""}11px Roboto, Noto, sans-serif`;
      ctx.fillStyle = color;
      ctx.textAlign = align;
      ctx.textBaseline = "middle";
      ctx.fillText(str, x, y);
    };
    const band = (a, b, c) => {
      const x1 = X(Math.max(0, a));
      const x2 = X(Math.min(1440, b));
      if (x2 > x1) {
        ctx.fillStyle = rgba(c, 0.13);
        ctx.fillRect(x1, pad.t, x2 - x1, axis - pad.t);
      }
    };
    band(win.rs, win.re, [235, 140, 30]);
    band(win.fs, win.fe, [130, 95, 220]);
    const sleepW = this.g.card.sleep_windows || [];
    drawSleep(ctx, sleepW, X, pad.t, axis);
    // siatka
    ctx.strokeStyle = col.grid;
    ctx.lineWidth = 1;
    for (const b of [0, 25, 50, 75, 100]) {
      ctx.beginPath();
      ctx.moveTo(pad.l, Y(b));
      ctx.lineTo(w - pad.r, Y(b));
      ctx.stroke();
      text(pad.l - 6, Y(b), `${b}%`, "right");
    }
    for (let hh = 0; hh <= 24; hh += 3) text(X(hh * 60), axis + 30, String(hh));
    // naturalne wschód/zachód
    const natLine = (m, c) => {
      if (m == null || m < 0 || m > 1440) return;
      ctx.strokeStyle = rgba(c, 0.45);
      ctx.setLineDash([2, 4]);
      ctx.beginPath();
      ctx.moveTo(X(m), pad.t);
      ctx.lineTo(X(m), axis);
      ctx.stroke();
      ctx.setLineDash([]);
    };
    natLine(this.natR, [235, 140, 30]);
    natLine(this.natS, [130, 95, 220]);
    // efektywne
    const effLine = (m, c) => {
      ctx.strokeStyle = rgba(c, 0.9);
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(X(m), pad.t);
      ctx.lineTo(X(m), axis);
      ctx.stroke();
      ctx.setLineDash([]);
    };
    effLine(win.sr, [235, 140, 30]);
    effLine(win.ss, [130, 95, 220]);
    // krzywa
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    let prev = null;
    if (sleepW.length) {
      // krzywa słońca bez snu – cienko, żeby było widać, do czego należą uchwyty
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = col.sub;
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      for (let m = 0; m <= 1440; m += 5) ctx.lineTo(X(m), Y(curveAt(m, win, s)[0]));
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.lineWidth = 3;
    }
    for (let m = 0; m <= 1440; m += 5) {
      const [b, k] = withSleep(curveAt(m, win, s), m, s, sleepW);
      const p = [X(m), Y(b)];
      if (prev) {
        ctx.strokeStyle = rgba(kRgb(k));
        ctx.beginPath();
        ctx.moveTo(prev[0], prev[1]);
        ctx.lineTo(p[0], p[1]);
        ctx.stroke();
      }
      prev = p;
    }
    ctx.lineCap = "butt";
    // oś
    ctx.strokeStyle = col.sub;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad.l, axis);
    ctx.lineTo(w - pad.r, axis);
    ctx.stroke();
    // teraz
    const mNow = minutesInTz(new Date(), this.tz);
    ctx.strokeStyle = col.text;
    ctx.setLineDash([2, 3]);
    ctx.beginPath();
    ctx.moveTo(X(mNow), pad.t);
    ctx.lineTo(X(mNow), axis);
    ctx.stroke();
    ctx.setLineDash([]);
    const [bn, kn] = withSleep(curveAt(mNow, win, s), mNow, s, sleepW);
    ctx.beginPath();
    ctx.arc(X(mNow), Y(bn), 5, 0, 2 * Math.PI);
    ctx.fillStyle = rgba(kRgb(kn));
    ctx.fill();
    ctx.strokeStyle = col.text;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // uchwyty
    for (const hd of this.handles()) {
      const active = this.dragging === hd.id;
      ctx.lineWidth = active ? 3 : 2;
      ctx.fillStyle = col.bg;
      ctx.strokeStyle = hd.c ? rgba(hd.c) : col.text;
      ctx.beginPath();
      if (hd.shape === "circle") ctx.arc(hd.x, hd.y, active ? 9 : 7, 0, 2 * Math.PI);
      else if (hd.shape === "square") ctx.roundRect(hd.x - 14, hd.y - 7, 28, 14, 4);
      else if (hd.shape === "pill") ctx.roundRect(hd.x - 16, hd.y - 9, 32, 18, 9);
      else if (hd.shape === "tri") {
        ctx.moveTo(hd.x, hd.y - 8);
        ctx.lineTo(hd.x - 7, hd.y + 5);
        ctx.lineTo(hd.x + 7, hd.y + 5);
        ctx.closePath();
        ctx.fillStyle = rgba(hd.c);
      }
      ctx.fill();
      ctx.stroke();
      if (hd.shape === "pill") text(hd.x, hd.y, "↔", "center", rgba(hd.c), true);
    }
    // etykiety
    text(X(win.sr), 10, `${t.sunrise} ${hhmm(win.sr)}`, "center", rgba([235, 140, 30]), true);
    text(X(win.ss), 10, `${t.sunset} ${hhmm(win.ss)}`, "center", rgba([130, 95, 220]), true);
    const hs = this.handles();
    const H = Object.fromEntries(hs.map((x) => [x.id, x]));
    text(H.max.x, H.max.y - 15, `max ${s.brightness_max}%`, "center", col.text);
    text(H.min.x, H.min.y - 15, `min ${s.brightness_min}%`, "center", col.text);
    // podpis aktywnego uchwytu
    const info = {
      rs: `${t.rise_d}: ${s.rise_minutes} min (${hhmm(win.rs)}–${hhmm(win.re)})`,
      re: `${t.rise_d}: ${s.rise_minutes} min (${hhmm(win.rs)}–${hhmm(win.re)})`,
      fs: `${t.fall_d}: ${s.fall_minutes} min (${hhmm(win.fs)}–${hhmm(win.fe)})`,
      fe: `${t.fall_d}: ${s.fall_minutes} min (${hhmm(win.fs)}–${hhmm(win.fe)})`,
      sr: `${t.off_rise}: ${s.sunrise_offset > 0 ? "+" : ""}${s.sunrise_offset} min · ${t.natural} ${hhmm(this.natR)}`,
      ss: `${t.off_set}: ${s.sunset_offset > 0 ? "+" : ""}${s.sunset_offset} min · ${t.natural} ${hhmm(this.natS)}`,
      limR: `${t.lim_rise}: ${hhmm(win.limR)}`,
      limS: `${t.lim_set}: ${hhmm(win.limS)}`,
      max: `${t.b_max}: ${s.brightness_max}%`,
      min: `${t.b_min}: ${s.brightness_min}%`,
    }[this.dragging];
    if (info) {
      ctx.font = "500 12px Roboto, Noto, sans-serif";
      const tw = ctx.measureText(info).width + 16;
      const bx = clamp(w / 2 - tw / 2, 4, w - tw - 4);
      ctx.fillStyle = col.bg;
      ctx.strokeStyle = col.grid;
      ctx.beginPath();
      ctx.roundRect(bx, pad.t + 6, tw, 22, 6);
      ctx.fill();
      ctx.stroke();
      text(bx + tw / 2, pad.t + 17, info, "center", col.text, true);
    }
  }
}

/* ------------------------------------------------- pasek zakresu barwy */
class KelvinBar {
  constructor(canvas, { lo, hi, onCommit, busy, t }) {
    this.c = canvas;
    this.lo = lo;
    this.hi = hi;
    this.t = t;
    this.onCommit = onCommit;
    bindDrag(canvas, {
      hit: (x) => {
        const dl = Math.abs(x - this.X(this.lo));
        const dh = Math.abs(x - this.X(this.hi));
        if (Math.min(dl, dh) > 20) return null;
        return dl <= dh ? "lo" : "hi";
      },
      move: (h, x) => {
        const k = clamp(snap(this.K(x), 50), 2000, 6500);
        if (h === "lo") this.lo = Math.min(k, this.hi - 100);
        else this.hi = Math.max(k, this.lo + 100);
        this.active = h;
        this.draw();
      },
      end: () => {
        this.active = null;
        this.draw();
        this.onCommit({ kelvin_min: this.lo, kelvin_max: this.hi });
      },
      busy,
    });
    this.draw();
  }

  X(k) {
    return 14 + ((this.w - 28) * (k - 2000)) / 4500;
  }

  K(x) {
    return 2000 + ((x - 14) / (this.w - 28)) * 4500;
  }

  draw() {
    const { ctx, w, h } = setupCanvas(this.c, 56);
    this.w = w;
    const col = themeColors(this.c);
    ctx.clearRect(0, 0, w, h);
    for (let x = 14; x < w - 14; x += 2) {
      ctx.fillStyle = rgba(kRgb(this.K(x)));
      ctx.fillRect(x, 20, 2.5, 14);
    }
    ctx.fillStyle = "rgba(0,0,0,.35)";
    ctx.fillRect(14, 20, this.X(this.lo) - 14, 14);
    ctx.fillRect(this.X(this.hi), 20, w - 14 - this.X(this.hi), 14);
    ctx.strokeStyle = col.text;
    ctx.lineWidth = 2;
    ctx.strokeRect(this.X(this.lo), 19, this.X(this.hi) - this.X(this.lo), 16);
    for (const [key, k] of [["lo", this.lo], ["hi", this.hi]]) {
      const x = this.X(k);
      ctx.beginPath();
      ctx.arc(x, 27, this.active === key ? 11 : 9, 0, 2 * Math.PI);
      ctx.fillStyle = rgba(kRgb(k));
      ctx.fill();
      ctx.strokeStyle = col.bg;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.strokeStyle = col.text;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.font = "500 11px Roboto, Noto, sans-serif";
      ctx.fillStyle = col.text;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(`${k} K`, clamp(x, 26, w - 26), 8);
    }
    ctx.font = "11px Roboto, Noto, sans-serif";
    ctx.fillStyle = col.sub;
    ctx.textAlign = "left";
    ctx.fillText("2000 K", 14, 47);
    ctx.textAlign = "right";
    ctx.fillText("6500 K", w - 14, 47);
  }
}

/* ------------------------------------------------ kwadrat trybu Ręczny */
class ManualPad {
  constructor(canvas, { b, k, lights, onCommit, busy, t }) {
    this.c = canvas;
    this.b = b;
    this.k = k;
    this.lights = lights;
    this.t = t;
    this.onCommit = onCommit;
    canvas.addEventListener("pointerdown", (e) => {
      const r = canvas.getBoundingClientRect();
      this._place(e.clientX - r.left, e.clientY - r.top);
    });
    bindDrag(canvas, {
      hit: () => "puck",
      move: (_h, x, y) => {
        this.k = clamp(snap(this.K(x), 50), 2000, 6500);
        this.b = clamp(Math.round(this.B(y)), 1, 100);
        this.active = true;
        this.draw();
      },
      end: () => {
        this.active = false;
        this.draw();
        this.onCommit({ manual_brightness: this.b, manual_kelvin: this.k });
      },
      busy,
    });
    this.draw();
  }

  _place(x, y) {
    this.k = clamp(snap(this.K(x), 50), 2000, 6500);
    this.b = clamp(Math.round(this.B(y)), 1, 100);
    this.active = true;
    this.draw();
  }

  X(k) { return 10 + ((this.w - 20) * (k - 2000)) / 4500; }
  K(x) { return 2000 + ((x - 10) / (this.w - 20)) * 4500; }
  Y(b) { return 10 + ((this.h - 36) * (100 - b)) / 99; }
  B(y) { return 100 - ((y - 10) / (this.h - 36)) * 99; }

  draw() {
    const { ctx, w, h } = setupCanvas(this.c, 260);
    this.w = w;
    this.h = h;
    const col = themeColors(this.c);
    ctx.clearRect(0, 0, w, h);
    const top = 10;
    const bottom = h - 26;
    for (let x = 10; x < w - 10; x += 2) {
      ctx.fillStyle = rgba(kRgb(this.K(x)));
      ctx.fillRect(x, top, 2.5, bottom - top);
    }
    const g = ctx.createLinearGradient(0, top, 0, bottom);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(1, "rgba(0,0,0,0.82)");
    ctx.fillStyle = g;
    ctx.fillRect(10, top, w - 20, bottom - top);
    for (const l of this.lights) {
      ctx.beginPath();
      ctx.arc(this.X(l.k || this.k), this.Y(l.b), 5, 0, 2 * Math.PI);
      ctx.fillStyle = l.paused ? "transparent" : "#fff";
      ctx.fill();
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    const px = this.X(this.k);
    const py = this.Y(this.b);
    ctx.beginPath();
    ctx.arc(px, py, this.active ? 15 : 13, 0, 2 * Math.PI);
    ctx.fillStyle = rgba(kRgb(this.k));
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#fff";
    ctx.stroke();
    ctx.font = "500 12px Roboto, Noto, sans-serif";
    ctx.textAlign = px > w - 120 ? "right" : "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#fff";
    ctx.fillText(`${this.b} % · ${this.k} K`, px + (px > w - 120 ? -22 : 22), py);
    ctx.font = "11px Roboto, Noto, sans-serif";
    ctx.fillStyle = col.sub;
    ctx.textAlign = "left";
    ctx.fillText("2000 K", 10, h - 10);
    ctx.textAlign = "right";
    ctx.fillText("6500 K", w - 10, h - 10);
  }
}

/* ------------------------------------------------------------- globus */
let WORLD = null;
const loadWorld = () => (WORLD ||= fetch(`${BASE}/world-110m.json`).then((r) => r.json()).catch(() => []));

class Globe {
  constructor(canvas, { view, home, zones, onMove, onEnd, busy }) {
    this.c = canvas;
    this.onEnd = onEnd;
    this.v = view; // {lat, lon, scale}
    this.home = home;
    this.zones = zones;
    this.onMove = onMove;
    this.busy = busy;
    this.rings = [];
    loadWorld().then((r) => {
      this.rings = r;
      this.draw();
    });
    this._bind();
    this.draw();
  }

  _bind() {
    const c = this.c;
    const pts = new Map();
    let last = null;
    let pinch = null;
    c.addEventListener("pointerdown", (e) => {
      try {
        c.setPointerCapture(e.pointerId);
      } catch (_e) {
        /* syntetyczne zdarzenie */
      }
      pts.set(e.pointerId, [e.clientX, e.clientY]);
      last = [e.clientX, e.clientY];
      this.busy(true);
      c.style.cursor = "grabbing";
      cancelAnimationFrame(this._anim);
    });
    c.addEventListener("pointermove", (e) => {
      if (!pts.has(e.pointerId)) return;
      pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 2) {
        const [a, b] = [...pts.values()];
        const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (pinch) this.v.scale = clamp(this.v.scale * (d / pinch), 1, 8);
        pinch = d;
        this.draw();
        return;
      }
      const R = this.R;
      const dx = e.clientX - last[0];
      const dy = e.clientY - last[1];
      last = [e.clientX, e.clientY];
      this.v.lon = ((this.v.lon - (dx / R) * (180 / Math.PI) + 540) % 360) - 180;
      this.v.lat = clamp(this.v.lat + (dy / R) * (180 / Math.PI), -89, 89);
      this.draw();
      this.onMove(this.v.lat, this.v.lon);
    });
    const up = (e) => {
      pts.delete(e.pointerId);
      pinch = null;
      if (pts.size === 0) {
        this.busy(false);
        c.style.cursor = "grab";
        this.onEnd?.(this.v.lat, this.v.lon);
      }
    };
    c.addEventListener("pointerup", up);
    c.addEventListener("pointercancel", up);
    c.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        this.v.scale = clamp(this.v.scale * (e.deltaY < 0 ? 1.15 : 0.87), 1, 8);
        this.draw();
      },
      { passive: false },
    );
  }

  animateTo(lat, lon) {
    cancelAnimationFrame(this._anim);
    const from = { lat: this.v.lat, lon: this.v.lon };
    let dLon = ((lon - from.lon + 540) % 360) - 180;
    const t0 = performance.now();
    const step = (now) => {
      const f = clamp((now - t0) / 700, 0, 1);
      const e = f < 0.5 ? 2 * f * f : 1 - (-2 * f + 2) ** 2 / 2;
      this.v.lat = from.lat + (lat - from.lat) * e;
      this.v.lon = ((from.lon + dLon * e + 540) % 360) - 180;
      this.draw();
      if (f < 1) this._anim = requestAnimationFrame(step);
      else this.onMove(lat, lon, true);
    };
    this._anim = requestAnimationFrame(step);
  }

  basis() {
    const r = Math.PI / 180;
    const l0 = this.v.lon * r;
    const p0 = this.v.lat * r;
    return {
      f: [Math.cos(p0) * Math.cos(l0), Math.cos(p0) * Math.sin(l0), Math.sin(p0)],
      e: [-Math.sin(l0), Math.cos(l0), 0],
      n: [-Math.sin(p0) * Math.cos(l0), -Math.sin(p0) * Math.sin(l0), Math.cos(p0)],
    };
  }

  draw() {
    const size = Math.min(this.c.parentElement.clientWidth, 360);
    const dpr = window.devicePixelRatio || 1;
    this.c.style.width = `${size}px`;
    this.c.style.height = `${size}px`;
    this.c.width = Math.round(size * dpr);
    this.c.height = Math.round(size * dpr);
    const ctx = this.c.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const col = themeColors(this.c);
    const cx = size / 2;
    const cy = size / 2;
    const R = (size / 2 - 6) * this.v.scale;
    this.R = R;
    const B = this.basis();
    const r = Math.PI / 180;
    const vec = (lat, lon) => [Math.cos(lat * r) * Math.cos(lon * r), Math.cos(lat * r) * Math.sin(lon * r), Math.sin(lat * r)];
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const proj = (lat, lon) => {
      const v = vec(lat, lon);
      let x = dot(v, B.e);
      let y = dot(v, B.n);
      const z = dot(v, B.f);
      if (z < 0) {
        const n = Math.hypot(x, y) || 1;
        x /= n;
        y /= n;
      }
      return [cx + x * R, cy - y * R, z >= 0];
    };

    ctx.clearRect(0, 0, size, size);
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, 2 * Math.PI);
    ctx.fillStyle = "rgba(127,160,200,0.16)";
    ctx.fill();
    ctx.clip();

    // ląd
    ctx.fillStyle = "rgba(127,127,127,0.55)";
    for (const ring of this.rings) {
      ctx.beginPath();
      let any = false;
      for (let i = 0; i < ring.length; i += 2) {
        const p = proj(ring[i + 1], ring[i]);
        if (p[2]) any = true;
        if (i === 0) ctx.moveTo(p[0], p[1]);
        else ctx.lineTo(p[0], p[1]);
      }
      if (any) ctx.fill();
    }
    // siatka
    ctx.strokeStyle = col.grid;
    ctx.lineWidth = 0.7;
    const polyline = (pts) => {
      let pen = false;
      ctx.beginPath();
      for (const [la, lo] of pts) {
        const p = proj(la, lo);
        if (p[2]) {
          if (pen) ctx.lineTo(p[0], p[1]);
          else ctx.moveTo(p[0], p[1]);
          pen = true;
        } else pen = false;
      }
      ctx.stroke();
    };
    for (let lo = -180; lo < 180; lo += 30) polyline(Array.from({ length: 61 }, (_, i) => [-90 + i * 3, lo]));
    for (let la = -60; la <= 60; la += 30) polyline(Array.from({ length: 121 }, (_, i) => [la, -180 + i * 3]));

    // noc
    const now = new Date();
    const doy = Math.floor((now - new Date(Date.UTC(now.getUTCFullYear(), 0, 0))) / 86400000);
    const dec = -23.44 * Math.cos(((2 * Math.PI) / 365) * (doy + 10));
    const subLon = -15 * (now.getUTCHours() + now.getUTCMinutes() / 60 - 12);
    const sun = vec(dec, subLon);
    const n = Math.ceil(size / 2);
    const off = this._night || (this._night = document.createElement("canvas"));
    off.width = n;
    off.height = n;
    const octx = off.getContext("2d");
    const img = octx.createImageData(n, n);
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        const x = ((i + 0.5) * (size / n) - cx) / R;
        const y = (cy - (j + 0.5) * (size / n)) / R;
        const q = x * x + y * y;
        if (q > 1) continue;
        const z = Math.sqrt(1 - q);
        const v = [x * B.e[0] + y * B.n[0] + z * B.f[0], x * B.e[1] + y * B.n[1] + z * B.f[1], x * B.e[2] + y * B.n[2] + z * B.f[2]];
        const d = dot(v, sun);
        if (d < 0.1) {
          const a = clamp((0.1 - d) * 3, 0, 1) * 110;
          const k = (j * n + i) * 4;
          img.data[k] = 20;
          img.data[k + 1] = 22;
          img.data[k + 2] = 70;
          img.data[k + 3] = a;
        }
      }
    }
    octx.putImageData(img, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(off, 0, 0, size, size);

    // strefy i dom
    const dotAt = (lat, lon, fill, label, rad = 4) => {
      const p = proj(lat, lon);
      if (!p[2]) return;
      ctx.beginPath();
      ctx.arc(p[0], p[1], rad, 0, 2 * Math.PI);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = col.bg;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      if (label) {
        ctx.font = "11px Roboto, Noto, sans-serif";
        ctx.fillStyle = col.text;
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillText(label, p[0] + 7, p[1]);
      }
    };
    for (const z of this.zones) if (z.entity_id !== "zone.home") dotAt(z.latitude, z.longitude, "#7F77DD", z.name, 3.5);
    dotAt(this.home.latitude, this.home.longitude, "#1D9E75", null, 5);
    ctx.restore();

    ctx.beginPath();
    ctx.arc(cx, cy, Math.min(R, size / 2 - 1), 0, 2 * Math.PI);
    ctx.strokeStyle = col.grid;
    ctx.lineWidth = 1;
    ctx.stroke();
    // celownik
    ctx.strokeStyle = "#D85A30";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 10, 0, 2 * Math.PI);
    ctx.moveTo(cx - 17, cy);
    ctx.lineTo(cx - 5, cy);
    ctx.moveTo(cx + 5, cy);
    ctx.lineTo(cx + 17, cy);
    ctx.moveTo(cx, cy - 17);
    ctx.lineTo(cx, cy - 5);
    ctx.moveTo(cx, cy + 5);
    ctx.lineTo(cx, cy + 17);
    ctx.stroke();
  }
}

function parseCoords(str) {
  if (!str) return null;
  let s = str.trim().toUpperCase().replace(/°/g, " ");
  let parts;
  if (s.includes(";")) parts = s.split(";").map((p) => p.trim().replace(",", "."));
  else {
    parts = s.split(/[\s,]+/).filter(Boolean);
    if (parts.length === 4 && /^[NSEW]$/.test(parts[1]) && /^[NSEW]$/.test(parts[3])) parts = [parts[0] + parts[1], parts[2] + parts[3]];
  }
  if (parts.length !== 2) return null;
  const val = (p) => {
    const m = /^([+-]?\d+(?:\.\d+)?)\s*([NSEW])?$/.exec(p);
    if (!m) return null;
    let v = Number(m[1]);
    if (m[2] === "S" || m[2] === "W") v = -Math.abs(v);
    return { v, h: m[2] };
  };
  const a = val(parts[0]);
  const b = val(parts[1]);
  if (!a || !b) return null;
  let lat = a.v;
  let lon = b.v;
  if ((a.h === "E" || a.h === "W") && (b.h === "N" || b.h === "S")) [lat, lon] = [b.v, a.v];
  if (Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
  return { lat, lon };
}
const fmtCoords = (lat, lon) => `${lat.toFixed(4)}, ${lon.toFixed(4)}`;
const fmtCoordsNice = (lat, lon) =>
  `${Math.abs(lat).toFixed(2)}° ${lat >= 0 ? "N" : "S"}, ${Math.abs(lon).toFixed(2)}° ${lon >= 0 ? "E" : "W"}`;


/* -------------------------------------------- zmiana strefy: oś planu */
function partsInTz(ms, tz) {
  const p = new Intl.DateTimeFormat("en-GB", {
    timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(new Date(ms));
  const g = (k) => p.find((x) => x.type === k).value;
  return { y: g("year"), mo: g("month"), d: g("day"), h: g("hour"), mi: g("minute") };
}
const dateInTz = (ms, tz) => {
  const p = partsInTz(ms, tz);
  return `${p.y}-${p.mo}-${p.d}`;
};
const ddmm = (ms, tz) => {
  const p = partsInTz(ms, tz);
  return `${p.d}.${p.mo}`;
};
const hmInTz = (iso, tz) => {
  if (!iso) return "–";
  const p = partsInTz(new Date(iso).getTime(), tz);
  return `${p.h}:${p.mi}`;
};
function fmtShift(h, t) {
  const m = Math.round(h * 60);
  if (!m) return "0";
  const a = Math.abs(m);
  const txt = a >= 60 ? `${Math.floor(a / 60)} h${a % 60 ? ` ${a % 60} min` : ""}` : `${a} min`;
  return `${m < 0 ? "−" : "+"}${txt}${t ? ` (${m < 0 ? t.earlier : t.later})` : ""}`;
}

class TravelTimeline {
  /* Oś planu jak w pierwszej propozycji: jeden punkt na dzień, długi pobyt zwinięty w „…”. */
  constructor(canvas, { data, tz, t, onCommit, busy, preview }) {
    this.c = canvas;
    this.d = data;
    this.tz = tz;
    this.t = t;
    this.preview = preview;
    this.onCommit = onCommit;
    const sch = data.schedule;
    this.depTime = hmInTz(sch.departure, tz);
    this.m = {
      start: dateInTz(new Date(sch.start).getTime(), tz),
      dep: dateInTz(new Date(sch.departure).getTime(), tz),
      ret: sch.return ? dateInTz(new Date(sch.return).getTime() + 1000, tz) : null,
    };
    this._columns();
    if (!preview) {
      bindDrag(canvas, {
        hit: (x, y) => {
          if (y < 30) return null;
          let best = null;
          let bd = 16;
          for (const k of ["start", "dep", "ret"]) {
            const i = this.col(this.m[k]);
            if (i == null) continue;
            const dx = Math.abs(this.X(i) - x);
            if (dx < bd) {
              bd = dx;
              best = k;
            }
          }
          return best;
        },
        move: (k, x) => {
          const date = this.dateAt(x);
          if (!date) return;
          if (k === "start" && date <= this.m.dep) this.m.start = date;
          if (k === "dep" && date >= this.m.start && (!this.m.ret || date <= this.m.ret)) this.m.dep = date;
          if (k === "ret" && date >= this.m.dep) this.m.ret = date;
          this.active = k;
          this.draw();
        },
        end: (k) => {
          this.active = null;
          const ch = {};
          if (k === "start") ch.start = this.m.start;
          if (k === "dep") ch.departure = `${this.m.dep}T${this.depTime}`;
          if (k === "ret") ch.return_date = this.m.ret;
          this.draw();
          this.onCommit(ch);
        },
        busy,
      });
    }
    this.draw();
  }

  _columns() {
    const days = this.d.days || [];
    const cols = [];
    let i = 0;
    while (i < days.length) {
      const d = days[i];
      if (d.day_stage === "stay") {
        let j = i;
        while (j + 1 < days.length && days[j + 1].day_stage === "stay") j++;
        if (j - i >= 3) {
          cols.push({ ...days[i] });
          cols.push({ gap: true });
          cols.push({ ...days[j] });
          i = j + 1;
          continue;
        }
      }
      cols.push({ ...d });
      i++;
    }
    this.cols = cols;
  }

  col(date) {
    if (!date) return null;
    const i = this.cols.findIndex((c) => c.date === date);
    return i >= 0 ? i : null;
  }

  dateAt(x) {
    let best = null;
    let bd = Infinity;
    this.cols.forEach((c, i) => {
      if (c.gap) return;
      const dx = Math.abs(this.X(i) - x);
      if (dx < bd) {
        bd = dx;
        best = c.date;
      }
    });
    return best;
  }

  X(i) {
    const n = Math.max(this.cols.length - 1, 1);
    return this.pad.l + ((this.w - this.pad.l - this.pad.r) * i) / n;
  }

  draw() {
    const { ctx, w, h } = setupCanvas(this.c, 230);
    this.w = w;
    this.pad = { l: 46, r: 18, t: 34, b: 30 };
    const col = themeColors(this.c);
    const t = this.t;
    const full = this.d.schedule.full_shift;
    const two = this.d.plan.shift_mode === "target_sun";
    const series = two
      ? [
          { key: "shift_rise", color: "#BA7517", label: t.rise_s },
          { key: "shift_set", color: "#534AB7", label: t.set_s },
        ]
      : [{ key: "day_shift", color: "#D85A30" }];
    const vals = [0, full];
    for (const c of this.cols) if (!c.gap) for (const sr of series) vals.push(c[sr.key] ?? c.day_shift ?? 0);
    if (two) vals.push(this.d.schedule.full_rise ?? 0, this.d.schedule.full_set ?? 0);
    const lo = Math.min(...vals);
    const hi = Math.max(...vals);
    const top = 52;
    const bottom = h - this.pad.b - 14;
    const Y = (v) => top + ((bottom - top) * (hi - v)) / (hi - lo || 1);
    ctx.clearRect(0, 0, w, h);
    const text = (x, y, str, align = "center", color = col.sub, bold = false) => {
      ctx.font = `${bold ? "500 " : ""}11px Roboto, Noto, sans-serif`;
      ctx.fillStyle = color;
      ctx.textAlign = align;
      ctx.textBaseline = "middle";
      ctx.fillText(str, x, y);
    };
    const C = { prep: "#EF9F27", stay: "#B3B3B3", ret: "#7F77DD", line: "#D85A30" };
    const iS = this.col(this.m.start);
    const iD = this.col(this.m.dep);
    const iR = this.col(this.m.ret);
    const last = this.cols.length - 1;
    // pasma etapów
    const band = (a, b, c, label) => {
      if (a == null || b == null || b <= a) return;
      ctx.fillStyle = c;
      ctx.globalAlpha = 0.8;
      ctx.beginPath();
      ctx.roundRect(this.X(a), 22, this.X(b) - this.X(a), 10, 3);
      ctx.fill();
      ctx.globalAlpha = 1;
      text((this.X(a) + this.X(b)) / 2, 12, label);
    };
    const readaptEndIdx = (() => {
      if (iR == null) return null;
      let k = iR;
      while (k + 1 <= last && this.cols[k + 1].day_stage === "readapting") k++;
      return Math.min(k + 1, last);
    })();
    band(iS, iD, C.prep, t.st_preparing);
    band(iD, iR ?? last, C.stay, t.st_stay);
    band(iR, readaptEndIdx, C.ret, t.st_readapting);
    // siatka godzin
    const step = Math.abs(full) > 6 ? 2 : 1;
    ctx.lineWidth = 0.7;
    ctx.strokeStyle = col.grid;
    for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) {
      ctx.beginPath();
      ctx.moveTo(this.pad.l, Y(v));
      ctx.lineTo(w - this.pad.r, Y(v));
      ctx.stroke();
      text(this.pad.l - 6, Y(v), v === 0 ? "0" : `${v > 0 ? "+" : "−"}${Math.abs(v)} h`, "right");
    }
    // linie i punkty (dwie przy „słońcu w miejscu docelowym”: wschód i zachód)
    const today = dateInTz(Date.now(), this.tz);
    for (const sr of series) {
      const val = (c) => c[sr.key] ?? c.day_shift ?? 0;
      const pts = this.cols.map((c, i) => (c.gap ? null : [this.X(i), Y(val(c)), c]));
      ctx.strokeStyle = sr.color;
      ctx.lineWidth = 2.5;
      ctx.lineJoin = "round";
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1] || pts[i - 2];
        const b = pts[i];
        if (!a || !b) continue;
        ctx.setLineDash(pts[i - 1] ? [] : [4, 4]);
        ctx.beginPath();
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      pts.forEach((p) => {
        if (!p) return;
        ctx.beginPath();
        ctx.arc(p[0], p[1], p[2].date === today ? 5.5 : 4, 0, 2 * Math.PI);
        ctx.fillStyle = sr.color;
        ctx.fill();
        if (p[2].date === today) {
          ctx.lineWidth = 2;
          ctx.strokeStyle = col.text;
          ctx.stroke();
        }
      });
    }
    this.cols.forEach((c, i) => {
      if (c.gap) {
        text(this.X(i), (Y(hi) + Y(lo)) / 2, "…", "center", col.sub, true);
        text(this.X(i), h - 12, "…");
        return;
      }
      const [, mm, dd] = c.date.split("-");
      text(this.X(i), h - 12, `${dd}.${mm}`, "center", c.date === today ? col.text : col.sub, c.date === today);
    });
    if (two) {
      let lx = w - this.pad.r;
      for (const sr of [...series].reverse()) {
        ctx.font = "500 11px Roboto, Noto, sans-serif";
        const tw = ctx.measureText(sr.label).width;
        text(lx, 44, sr.label, "right", sr.color, true);
        ctx.fillStyle = sr.color;
        ctx.fillRect(lx - tw - 18, 42, 12, 3);
        lx -= tw + 30;
      }
    }
    // znaczniki
    const mark = (k, label, color) => {
      const i = this.col(this.m[k]);
      if (i == null) return;
      const x = this.X(i);
      ctx.strokeStyle = color;
      ctx.lineWidth = this.active === k ? 2.5 : 1.2;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(x, 36);
      ctx.lineTo(x, bottom + 8);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(x, bottom + 8);
      ctx.lineTo(x - 6, bottom - 3);
      ctx.lineTo(x + 6, bottom - 3);
      ctx.closePath();
      ctx.fill();
      const [, mm, dd] = this.m[k].split("-");
      const lbl = this.active === k ? `${label} ${dd}.${mm}${k === "dep" ? ` ${this.depTime}` : ""}` : label;
      text(x + 5, 44, lbl, "left", color, true);
    };
    mark("start", t.start_m, "#BA7517");
    mark("dep", t.dep_m, "#993C1D");
    mark("ret", t.ret_m, "#534AB7");
    if (this.preview) text(w - this.pad.r, two ? 58 : 44, t.preview_badge, "right", col.text, true);
  }
}

/* -------------------------------------------------------------- panel */
const STYLE = `
  :host { display: block; min-height: 100vh; background: var(--primary-background-color); color: var(--primary-text-color);
          font-family: var(--paper-font-body1_-_font-family, Roboto, Noto, sans-serif); }
  .bar { display: flex; align-items: center; gap: 8px; height: 56px; padding: 0 12px; position: sticky; top: 0; z-index: 2;
         background: var(--app-header-background-color, var(--primary-color)); color: var(--app-header-text-color, #fff); }
  .bar .t { font-size: 20px; font-weight: 400; }
  .wrap { max-width: 980px; margin: 0 auto; padding: 12px 16px 48px; }
  .tabs { display: flex; gap: 4px; border-bottom: 1px solid var(--divider-color); overflow-x: auto; }
  .tab { padding: 10px 14px; font-size: 14px; cursor: pointer; border: none; background: none; color: var(--secondary-text-color);
         border-bottom: 2px solid transparent; font-family: inherit; white-space: nowrap; }
  .tab.on { color: var(--primary-text-color); border-bottom-color: var(--primary-color); }
  .head { display: flex; flex-wrap: wrap; align-items: center; gap: 14px; margin: 14px 0 4px; }
  .sw { display: inline-flex; align-items: center; gap: 8px; cursor: pointer; font-size: 14px; user-select: none; }
  .sw i { width: 36px; height: 20px; border-radius: 10px; background: var(--disabled-color, #bdbdbd); position: relative; transition: background .15s; }
  .sw i::after { content: ""; position: absolute; top: 2px; left: 2px; width: 16px; height: 16px; border-radius: 50%; background: #fff; transition: left .15s; }
  .sw.on i { background: var(--primary-color); }
  .sw.on i::after { left: 18px; }
  .seg { display: inline-flex; border: 1px solid var(--divider-color); border-radius: 8px; overflow: hidden; flex-wrap: wrap; }
  .seg button { border: none; background: none; padding: 7px 12px; font-size: 13px; cursor: pointer; color: var(--secondary-text-color); font-family: inherit; }
  .seg button + button { border-left: 1px solid var(--divider-color); }
  .seg button.on { background: rgba(var(--rgb-primary-color, 3,169,244), .15); color: var(--primary-color); font-weight: 500; }
  .grow { flex: 1; }
  .card { background: var(--card-background-color); border-radius: var(--ha-card-border-radius, 12px); padding: 16px;
          margin-top: 14px; border: 1px solid var(--ha-card-border-color, var(--divider-color)); }
  .ct { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; flex-wrap: wrap; margin-bottom: 8px; }
  .ct h2 { font-size: 16px; font-weight: 500; margin: 0; }
  .hint { font-size: 12px; color: var(--secondary-text-color); }
  canvas { display: block; touch-action: none; }
  .cw { width: 100%; }
  .row2 { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 12px; }
  details summary { cursor: pointer; font-size: 13px; color: var(--secondary-text-color); margin-top: 12px; }
  .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 10px 16px; margin-top: 10px; }
  label.f { display: flex; flex-direction: column; gap: 4px; font-size: 12px; color: var(--secondary-text-color); }
  input[type=number], input[type=time], input[type=text] { font: inherit; font-size: 14px; padding: 7px 9px; border-radius: 6px;
         border: 1px solid var(--divider-color); background: var(--card-background-color); color: var(--primary-text-color); }
  input[type=range] { width: 100%; accent-color: var(--primary-color); }
  .btn { font: inherit; font-size: 13px; padding: 7px 14px; border-radius: 8px; cursor: pointer; border: 1px solid var(--divider-color);
         background: none; color: var(--primary-text-color); }
  .btn.pri { background: var(--primary-color); color: var(--text-primary-color, #fff); border-color: var(--primary-color); }
  .btn.sm { padding: 3px 9px; font-size: 12px; }
  .lights .lr { display: grid; grid-template-columns: minmax(0,1.3fr) minmax(0,1fr) minmax(0,1fr) 196px; gap: 14px; align-items: center;
                padding: 10px 0; border-top: 1px solid var(--divider-color); font-size: 13px; }
  .lights .lr.h { border-top: none; color: var(--secondary-text-color); font-size: 12px; padding-top: 0; }
  .nm { display: flex; align-items: center; gap: 8px; min-width: 0; }
  .nm b { font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .dot { width: 10px; height: 10px; border-radius: 50%; flex: none; box-sizing: border-box; }
  .sub { font-size: 12px; color: var(--secondary-text-color); }
  .sl { display: flex; flex-direction: column; gap: 2px; }
  .pill { font-size: 11px; padding: 2px 8px; border-radius: 10px; white-space: nowrap; }
  .pill.ok { background: rgba(29,158,117,.15); color: #1D9E75; }
  .pill.pa { background: rgba(255,152,0,.18); color: #c77700; }
  .pill.of { background: rgba(127,127,127,.15); color: var(--secondary-text-color); }
  .acts { display: flex; gap: 6px; justify-content: flex-end; align-items: center; }
  .mlab { display: none; }
  .loc { display: flex; flex-wrap: wrap; gap: 20px; align-items: flex-start; }
  .loc .gl { flex: 0 0 auto; width: min(360px, 100%); }
  .loc .info { flex: 1; min-width: 260px; }
  .chips { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; justify-content: center; }
  .chip { font: inherit; font-size: 12px; padding: 4px 10px; border-radius: 14px; border: 1px solid var(--divider-color);
          background: none; color: var(--primary-text-color); cursor: pointer; }
  .chip.on { border-color: var(--primary-color); color: var(--primary-color); }
  .cin { display: flex; gap: 6px; margin: 4px 0 2px; }
  .cin input { flex: 1; font-size: 18px; font-weight: 500; }
  .err { color: var(--error-color, #db4437); font-size: 12px; min-height: 16px; }
  table.tt { width: 100%; border-collapse: collapse; font-size: 13px; margin-top: 6px; }
  table.tt td, table.tt th { padding: 6px 4px; border-top: 1px solid var(--divider-color); text-align: right; }
  table.tt th { font-weight: 400; font-size: 12px; color: var(--secondary-text-color); border-top: none; }
  table.tt td:first-child, table.tt th:first-child { text-align: left; }
  table.tt tr.e td { font-weight: 500; }
  .swatch { width: 44px; height: 44px; border-radius: 10px; flex: none; border: 1px solid var(--divider-color); }
  .toast { position: fixed; left: 50%; bottom: 24px; transform: translateX(-50%); padding: 8px 16px; border-radius: 8px; font-size: 14px;
           background: var(--primary-text-color); color: var(--card-background-color); opacity: 0; transition: opacity .2s; pointer-events: none; z-index: 5; }
  .toast.show { opacity: .92; }
  .empty { padding: 32px 0; color: var(--secondary-text-color); }
  .kvg { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 10px; }
  .kvi { background: rgba(127,127,127,.08); border-radius: 8px; padding: 8px 10px; display: flex; flex-direction: column; gap: 2px; }
  .kvi b { font-size: 14px; font-weight: 500; }
  select { font: inherit; font-size: 14px; padding: 7px 9px; border-radius: 6px; border: 1px solid var(--divider-color);
           background: var(--card-background-color); color: var(--primary-text-color); }
  input[type=date], input[type=datetime-local] { font: inherit; font-size: 14px; padding: 7px 9px; border-radius: 6px;
           border: 1px solid var(--divider-color); background: var(--card-background-color); color: var(--primary-text-color); }
  .sw-c { font-size: 13px; display: inline-flex; gap: 6px; align-items: center; }
  .sec .sh { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
  .shb { flex: 1; display: flex; align-items: baseline; gap: 10px; flex-wrap: wrap; background: none; border: none; padding: 0;
         cursor: pointer; text-align: left; color: inherit; font: inherit; min-width: 200px; }
  .shb h2 { font-size: 16px; font-weight: 500; margin: 0; }
  .chev { display: inline-block; transition: transform .15s; color: var(--secondary-text-color); font-size: 14px; width: 14px; }
  .sec.closed .chev { transform: rotate(-90deg); }
  .sec .sb { margin-top: 12px; }
  .sec.closed .sb { display: none; }
  details.lvl { margin-top: 14px; border-top: 1px solid var(--divider-color); padding-top: 4px; }
  details.lvl > summary { font-size: 13px; font-weight: 500; color: var(--primary-text-color); margin-top: 8px; }
  details.lvl.adv > summary { color: var(--secondary-text-color); }
  .lvlb { margin-top: 10px; }
  .lights .cc { display: none; }
  .lights .ls { grid-column: 1 / -1; display: grid; grid-template-columns: minmax(0,1.3fr) minmax(0,1fr) minmax(0,1fr) 196px; gap: 14px; align-items: center; font-size: 13px; color: var(--secondary-text-color); }
  .lights .ls label { display: flex; align-items: center; gap: 8px; cursor: pointer; min-height: 32px; }
  .lights .ls .sl { display: flex; flex-direction: column; }
  .lights.withcorr .cc { display: flex; }
  .lights.withcorr .ctag { display: none; }
  .lights:not(.withcorr) .lr { grid-template-columns: minmax(0,1fr) auto; }
  .ctag { color: var(--secondary-text-color); }
  .members { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 4px 14px; max-height: 280px;
             overflow-y: auto; margin-top: 8px; padding: 6px; border: 1px solid var(--divider-color); border-radius: 8px; }
  .mem { display: flex; gap: 8px; align-items: flex-start; font-size: 13px; padding: 3px 0; }
  .mem.dis { opacity: .5; }
  .sun-c { color: var(--secondary-text-color); }
  @media (max-width: 640px) {
    .lights .lr { grid-template-columns: 1fr 1fr; }
    .lights .lr .nm { grid-column: 1 / -1; }
    .lights .lr .acts { grid-column: 1 / -1; justify-content: flex-start; }
    .lights .lr.h { display: none; }
    .lights .ls { grid-template-columns: 1fr 1fr; }
    .lights .ls label { grid-column: 1 / -1; }
    .mlab { display: inline; }
  }
`;

class RytmPanel extends HTMLElement {
  constructor() {
    super();
    this._root = this.attachShadow({ mode: "open" });
    this._busy = 0;
    this._pending = false;
    this._globeView = null;
    this._locPending = null;
    this._preview = null;
  }

  set hass(hass) {
    const first = !this._hass;
    this._hass = hass;
    if (this._menu) {
      this._menu.hass = hass;
    }
    if (first) {
      this._shell();
      this._fetch();
      return;
    }
    const sig = this._signature();
    if (sig !== this._sig) {
      this._sig = sig;
      clearTimeout(this._fetchT);
      this._fetchT = setTimeout(() => this._fetch(), 350);
    }
  }

  set narrow(v) {
    this._narrow = v;
    if (this._menu) this._menu.narrow = v;
  }

  set panel(_p) {}

  get t() {
    const lang = (this._hass?.locale?.language || this._hass?.language || "pl").toLowerCase();
    return TXT[lang.startsWith("pl") ? "pl" : "en"];
  }

  _signature() {
    if (!this._data) return "";
    const ids = [];
    for (const g of this._data.groups) ids.push(...Object.values(g.entities), ...(g.card.lights || []));
    for (const e of Object.values(this._hass.entities || {})) {
      if (e.platform === "rytm" && String(e.translation_key || "").startsWith("travel_")) ids.push(e.entity_id);
    }
    return ids.map((id) => this._hass.states[id]?.last_updated || "").join("|");
  }

  _shell() {
    this._root.innerHTML = `<style>${STYLE}</style>
      <div class="bar"><span class="menu"></span><span class="t">${esc(this.t.title)}</span></div>
      <div class="wrap"></div><div class="toast"></div>`;
    try {
      const menu = document.createElement("ha-menu-button");
      menu.hass = this._hass;
      menu.narrow = this._narrow;
      this._root.querySelector(".menu").appendChild(menu);
      this._menu = menu;
    } catch (_e) {
      /* poza HA */
    }
    this._wrap = this._root.querySelector(".wrap");
    this._ro = new ResizeObserver(() => this._redrawCanvases());
    this._ro.observe(this._wrap);
    this._clock = setInterval(() => this._redrawCanvases(), 60000);
  }

  disconnectedCallback() {
    this._ro?.disconnect();
    clearInterval(this._clock);
  }

  _setBusy(on) {
    this._busy = Math.max(0, this._busy + (on ? 1 : -1));
    if (!this._busy && this._pending) {
      this._pending = false;
      this._render();
    }
  }

  async _fetch() {
    try {
      const [groups, travel] = await Promise.all([
        this._hass.callWS({ type: "rytm/groups" }),
        this._hass.callWS({ type: "rytm/travel_get" }).catch(() => null),
      ]);
      this._data = groups;
      this._travel = travel;
      this._sig = this._signature();
    } catch (err) {
      this._wrap.innerHTML = `<div class="empty">${esc(err.message || err)}</div>`;
      return;
    }
    const ids = this._data.groups.map((g) => g.id);
    if (!ids.includes(this._sel)) {
      let saved = null;
      try {
        saved = localStorage.getItem("rytm-panel-group");
      } catch (_e) {
        /* brak storage */
      }
      this._sel = ids.includes(saved) ? saved : ids[0];
    }
    if (this._busy) this._pending = true;
    else this._render();
  }

  _toast(msg) {
    const el = this._root.querySelector(".toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(this._toastT);
    this._toastT = setTimeout(() => el.classList.remove("show"), 1600);
  }

  async _ws(msg, okMsg) {
    try {
      const res = await this._hass.callWS(msg);
      if (res && res.id && this._data) {
        const i = this._data.groups.findIndex((g) => g.id === res.id);
        if (i >= 0) this._data.groups[i] = res;
        this._sig = this._signature();
        if (this._busy) this._pending = true;
        else this._render();
      }
      if (okMsg) this._toast(okMsg);
      return res;
    } catch (err) {
      this._toast(`${this.t.error}: ${err.message || err}`);
      this._fetch();
      return null;
    }
  }

  _update(settings, toast = true) {
    return this._ws({ type: "rytm/update", group_id: this._sel, settings }, toast ? this.t.saved : null);
  }

  get group() {
    return this._data?.groups.find((g) => g.id === this._sel);
  }

  _lights(g) {
    const paused = new Set(g.card.paused || []);
    return (g.card.lights || []).map((id) => {
      const st = this._hass.states[id];
      const a = st?.attributes || {};
      const on = st?.state === "on";
      return {
        id,
        name: a.friendly_name || id,
        on,
        b: on ? (a.brightness != null ? (a.brightness / 255) * 100 : 100) : null,
        k: on && a.color_mode === "color_temp" ? a.color_temp_kelvin : null,
        paused: paused.has(id),
        sleep: (g.card.sleep_lights || {})[id] || null,
        corr: (g.card.corrections || {})[id] || { brightness: 100, kelvin: 0 },
      };
    });
  }

  /* ------------------------------------------------------------ render */
  _isOpen(key, dflt = false) {
    if (!this._openSet) {
      try {
        this._openSet = new Set(JSON.parse(localStorage.getItem("rytm-panel-open") || "null") || ["sec-curve", "sec-loc", "sec-manual", "sec-sleep", "sec-travel", "sec-lights"]);
      } catch (_e) {
        this._openSet = new Set(["sec-curve", "sec-loc", "sec-manual", "sec-sleep", "sec-travel", "sec-lights"]);
      }
    }
    return this._openSet.has(key) || (dflt && !this._openSet.has(`!${key}`));
  }

  _setOpen(key, open) {
    this._isOpen(key);
    this._openSet.delete(key);
    this._openSet.delete(`!${key}`);
    this._openSet.add(open ? key : `!${key}`);
    try {
      localStorage.setItem("rytm-panel-open", JSON.stringify([...this._openSet]));
    } catch (_e) {
      /* brak storage */
    }
  }

  _section(key, title, body, { more = "", adv = "", right = "", sub = "" } = {}) {
    const open = this._isOpen(`sec-${key}`);
    const t = this.t;
    return `<div class="card sec ${open ? "" : "closed"}" data-sec="${key}">
      <div class="sh"><button class="shb" data-shead="${key}" aria-expanded="${open}"><span class="chev">▾</span><h2>${esc(title)}</h2>${sub ? `<span class="hint">${sub}</span>` : ""}</button>${right}</div>
      <div class="sb">${body}
        ${more ? `<details class="lvl" data-det="more-${key}" ${this._isOpen(`more-${key}`) ? "open" : ""}><summary>${esc(t.more)}</summary><div class="lvlb">${more}</div></details>` : ""}
        ${adv ? `<details class="lvl adv" data-det="adv-${key}" ${this._isOpen(`adv-${key}`) ? "open" : ""}><summary>${esc(t.advanced)}</summary><div class="lvlb">${adv}</div></details>` : ""}
      </div></div>`;
  }

  _render() {
    const t = this.t;
    const data = this._data;
    if (!data) return;
    if (!data.groups.length) {
      this._wrap.innerHTML = `<div class="empty">${esc(t.no_groups)}</div>`;
      return;
    }
    const g = this.group;
    const s = g.settings;
    const mode = s.mode;
    const sun = mode === "sun_home" || mode === "sun_zone";
    const tb = g.card.target_brightness;
    const tk = g.card.target_kelvin;
    const lights = this._lights(g);
    const isAdmin = this._hass.user?.is_admin !== false;
    const seg = (key, value, opts) =>
      `<div class="seg" data-seg="${key}">${opts
        .map(([v, label]) => `<button data-v="${v}" class="${v === value ? "on" : ""}">${esc(label)}</button>`)
        .join("")}</div>`;
    const controlSeg = seg("control", s.control, [["both", t.both], ["brightness", t.brightness], ["color_temp", t.color_only]]);

    let html = `<div class="tabs">${data.groups
      .map((x) => `<button class="tab ${x.id === g.id ? "on" : ""}" data-tab="${x.id}">${esc(x.name)}</button>`)
      .join("")}</div>
      <div class="head">
        <span class="sw ${s.enabled ? "on" : ""}" data-sw="enabled"><i></i>${esc(t.rhythm)}</span>
        <span class="sw ${s.sleep ? "on" : ""}" data-sw="sleep"><i></i>${esc(t.sleep)}</span>
        <span class="grow"></span>
        ${seg("mode", mode, [["off", t.off], ["manual", t.manual], ["sun_home", t.sun_home], ["sun_zone", t.sun_zone]])}
      </div>`;

    if (mode === "off") html += `<div class="card"><div class="hint">${esc(t.off_info)}</div></div>`;

    if (sun) {
      html += this._section(
        "curve",
        t.curve,
        `<div class="hint" style="margin-bottom:6px">${esc(t.drag_hint)}</div>
         <div class="cw"><canvas id="curve"></canvas></div>
         <div class="ct" style="margin-top:12px"><span class="hint">${esc(t.color)} – ${esc(t.color_hint)}</span></div>
         <div class="cw"><canvas id="kbar"></canvas></div>`,
        {
          more: `<div class="row2" style="margin-top:0">${seg("shape", s.shape, [["linear", t.linear], ["smooth", t.smooth]])}${controlSeg}</div>
            <div class="grid">
              ${this._num("brightness_min", t.b_min, s.brightness_min, 1, 100, 1, "%")}
              ${this._num("brightness_max", t.b_max, s.brightness_max, 1, 100, 1, "%")}
              ${this._num("kelvin_min", t.k_min, s.kelvin_min, 2000, 6500, 50, "K")}
              ${this._num("kelvin_max", t.k_max, s.kelvin_max, 2000, 6500, 50, "K")}
              ${this._num("sunrise_offset", t.off_rise, s.sunrise_offset, -180, 180, 5, "min")}
              ${this._num("sunset_offset", t.off_set, s.sunset_offset, -180, 180, 5, "min")}
              ${this._time("latest_sunrise", t.lim_rise, s.latest_sunrise)}
              ${this._time("earliest_sunset", t.lim_set, s.earliest_sunset)}
              ${this._num("rise_minutes", t.rise_d, s.rise_minutes, 0, 240, 5, "min")}
              ${this._num("fall_minutes", t.fall_d, s.fall_minutes, 0, 240, 5, "min")}
            </div>`,
          adv: `<div class="hint">${esc(t.adv_curve_hint)}</div>
            <div class="grid">
              ${isAdmin ? `<label class="f">${esc(t.interval)} (s)<input type="number" data-cfg="interval" min="15" max="900" step="5" value="${g.config.interval}"></label>
              <label class="f">${esc(t.transition)} (s)<input type="number" data-cfg="transition" min="0" max="300" step="1" value="${g.config.transition}"></label>` : ""}
              ${this._num("quick_transition", t.quick_tr, s.quick_transition, 0, 30, 1, "s")}
              ${this._num("on_transition", t.on_tr, s.on_transition, 0, 10, 1, "s")}
            </div>${isAdmin ? `<div class="hint" style="margin-top:6px">${esc(t.reload_note)}</div>` : ""}`,
        },
      );
    }

    if (mode === "sun_zone") html += this._section("loc", t.location, this._locationHtml(g));

    if (mode === "manual") {
      html += this._section(
        "manual",
        t.manual_pad,
        `<div class="hint" style="margin-bottom:6px">${esc(t.manual_hint)}</div><div class="cw"><canvas id="pad"></canvas></div>`,
        {
          more: `<div class="row2" style="margin-top:0">${controlSeg}</div><div class="grid">
            ${this._num("manual_brightness", t.brightness, s.manual_brightness, 1, 100, 1, "%")}
            ${this._num("manual_kelvin", t.color, s.manual_kelvin, 2000, 6500, 50, "K")}</div>`,
          adv: `<div class="grid">${this._num("quick_transition", t.quick_tr, s.quick_transition, 0, 30, 1, "s")}
            ${this._num("on_transition", t.on_tr, s.on_transition, 0, 10, 1, "s")}</div>`,
        },
      );
    }

    const forced = (g.card.sleep_windows || []).find((w) => w.forced && s.sleep);
    const from = timeToMin(s.sleep_start);
    const to = timeToMin(s.sleep_end);
    const fill = (txt, o) => esc(txt.replace(/\{(\w)\}/g, (_m, k) => o[k]));
    const sleepNote = forced
      ? s.sleep_schedule && forced.end < 2880 ? fill(t.sleep_until, { c: hhmm(forced.end) }) : esc(t.sleep_forever)
      : g.card.sleep_skipped ? esc(t.sleep_skipped)
      : !s.sleep_schedule ? ""
      : from === to ? esc(t.sleep_same)
      : fill(t.sleep_info, { a: hhmm(from - s.sleep_fade), b: hhmm(from), c: hhmm(to), d: hhmm(to + s.sleep_fade) });
    const sc = rgba(kRgb(s.sleep_kelvin), 0.25 + (0.75 * s.sleep_brightness) / 100);
    html += this._section(
      "sleep",
      t.sleep_card,
      `<div class="hint" style="margin-bottom:8px">${esc(t.sleep_hint)}</div>
       <div style="display:flex;gap:16px;align-items:center">
        <div class="swatch" style="background:${sc}"></div>
        <div class="grid" style="flex:1;margin-top:0">
          ${this._range("sleep_brightness", t.brightness, s.sleep_brightness, 1, 100, 1, "%")}
          ${this._range("sleep_kelvin", t.color, s.sleep_kelvin, 2000, 6500, 50, "K")}
        </div></div>
       <div class="row2"><span class="sw ${s.sleep_schedule ? "on" : ""}" data-sw="sleep_schedule"><i></i>${esc(t.sleep_sched)}</span></div>
       ${s.sleep_schedule ? `<div class="grid">
          ${this._time("sleep_start", t.sleep_from, s.sleep_start)}
          ${this._time("sleep_end", t.sleep_to, s.sleep_end)}
          ${this._num("sleep_fade", t.sleep_fade, s.sleep_fade, 0, 120, 5, "min")}</div>` : ""}
       ${sleepNote ? `<div class="hint" style="margin-top:8px">${sleepNote}</div>` : ""}
       ${mode === "manual" ? `<div class="hint" style="margin:12px 0 4px">${esc(t.sleep_plan)}</div><div class="cw"><canvas id="plan"></canvas></div>` : ""}`,
      { right: `<span class="sw ${s.sleep ? "on" : ""}" data-sw="sleep"><i></i>${esc(t.sleep)}</span>` },
    );

    if (this._travel) html += this._travelSection(mode);

    html += this._section(
      "lights",
      t.lights,
      `<div class="hint" style="margin-bottom:8px">${esc(t.corr_hint)}</div>
       <div class="lights withcorr">
        <div class="lr h"><span>${esc(t.light)}</span><span class="cc">${esc(t.corr_b)}</span><span class="cc">${esc(t.corr_k)}</span><span></span></div>
        ${lights.map((l) => this._lightRow(l)).join("")}</div>
       ${(g.card.paused || []).length > 1 ? `<div class="row2"><button class="btn sm" data-act="resume-all">${esc(t.resume_all)}</button></div>` : ""}`,
      {
        sub: tb != null ? `${esc(t.vs_target)}: ${Math.round(tb)} % · ${tk} K` : "",
        adv: `<div class="grid">
            ${this._num("tolerance_brightness", t.tol_b, s.tolerance_brightness, 1, 20, 1, "%")}
            ${this._num("tolerance_mired", t.tol_m, s.tolerance_mired, 2, 60, 1, "mired")}
            ${this._num("transition_grace", t.grace, s.transition_grace, 0, 120, 1, "s")}
            ${this._num("return_grace", t.ret_grace, s.return_grace, 0, 120, 1, "s")}
            ${isAdmin ? `<label class="f" style="flex-direction:row;align-items:center;gap:8px;margin-top:18px"><input type="checkbox" data-cfg="separate_commands" ${g.config.separate_commands ? "checked" : ""}>${esc(t.separate)}</label>` : ""}
          </div>
          <div class="hint" style="margin-top:6px">${esc(t.tol_hint)} ${esc(t.ret_hint)}</div>
          ${isAdmin ? this._membersHtml(g) : ""}`,
      },
    );

    if (this._globe) cancelAnimationFrame(this._globe._anim);
    if (this._tGlobe) cancelAnimationFrame(this._tGlobe._anim);
    this._wrap.innerHTML = html;
    this._bind(g, lights);
  }

  _membersHtml(g) {
    const t = this.t;
    const mine = new Set(g.card.lights || []);
    const other = new Map();
    for (const x of this._data.groups) if (x.id !== g.id) for (const l of x.card.lights || []) other.set(l, x.name);
    const q = (this._memberFilter || "").toLowerCase();
    const all = Object.keys(this._hass.states)
      .filter((id) => id.startsWith("light."))
      .map((id) => ({ id, name: this._hass.states[id].attributes.friendly_name || id }))
      .filter((l) => !q || l.id.toLowerCase().includes(q) || l.name.toLowerCase().includes(q))
      .sort((a, b) => (mine.has(b.id) - mine.has(a.id)) || a.name.localeCompare(b.name));
    return `<div class="ct" style="margin-top:16px"><h2 style="font-size:14px">${esc(t.group_cfg)}</h2></div>
      <div class="grid" style="margin-top:4px"><label class="f">${esc(t.group_name)}<input type="text" id="grp-name" value="${esc(g.name)}"></label>
        <label class="f">${esc(t.find_light)}<input type="text" id="grp-filter" value="${esc(this._memberFilter || "")}" placeholder="light."></label></div>
      <div class="members">${all
        .map((l) => {
          const taken = other.get(l.id);
          return `<label class="mem ${taken ? "dis" : ""}"><input type="checkbox" data-member="${esc(l.id)}" ${mine.has(l.id) ? "checked" : ""} ${taken ? "disabled" : ""}>
            <span>${esc(l.name)}<span class="sub"> ${esc(l.id)}${taken ? ` · ${esc(t.in_group)} ${esc(taken)}` : ""}</span></span></label>`;
        })
        .join("")}</div>
      <div class="row2"><button class="btn" data-act="save-group">${esc(t.save_reload)}</button></div>`;
  }

  _num(key, label, value, min, max, step, unit) {
    return `<label class="f">${esc(label)} (${unit})<input type="number" data-set="${key}" min="${min}" max="${max}" step="${step}" value="${value}"></label>`;
  }

  _time(key, label, value) {
    return `<label class="f">${esc(label)}<input type="time" data-set="${key}" step="300" value="${String(value).slice(0, 5)}"></label>`;
  }

  _range(key, label, value, min, max, step, unit) {
    return `<label class="f sl">${esc(label)}: <b data-out="${key}">${value} ${unit}</b>
      <input type="range" data-rng="${key}" data-unit="${unit}" min="${min}" max="${max}" step="${step}" value="${value}"></label>`;
  }

  _lightRow(l) {
    const t = this.t;
    const c = l.on ? rgba(kRgb(l.k || 3000)) : "transparent";
    const dot = l.on
      ? l.paused
        ? `border:2px solid ${c}`
        : `background:${c}`
      : "border:1.5px solid var(--secondary-text-color)";
    const val = l.on ? `${Math.round(l.b)} %${l.k ? ` · ${l.k} K` : ""}` : t.light_off;
    const status = !l.on ? `<span class="pill of">${esc(t.light_off)}</span>` : l.paused ? `<span class="pill pa">${esc(t.paused)}</span>` : `<span class="pill ok">${esc(t.steers)}</span>`;
    const hasCorr = l.corr.brightness !== 100 || l.corr.kelvin !== 0;
    const kTxt = `${l.corr.kelvin > 0 ? "+" : l.corr.kelvin < 0 ? "−" : ""}${Math.abs(l.corr.kelvin)} K`;
    const corrTag = hasCorr ? ` · ${t.corr_short} ${Math.round(l.corr.brightness)} %${l.corr.kelvin ? ` ${kTxt}` : ""}` : "";
    return `<div class="lr" data-light="${esc(l.id)}">
      <span class="nm"><span class="dot" style="${dot}"></span><span style="min-width:0"><b>${esc(l.name)}</b><div class="sub">${esc(val)}<span class="ctag">${esc(corrTag)}</span></div></span></span>
      <span class="sl cc"><input type="range" data-corr="brightness" min="30" max="150" step="1" value="${l.corr.brightness}"><span class="sub"><span class="mlab">${esc(t.corr_b)} </span><span data-cout="brightness">${Math.round(l.corr.brightness)} %</span></span></span>
      <span class="sl cc"><input type="range" data-corr="kelvin" min="-1000" max="1000" step="50" value="${l.corr.kelvin}"><span class="sub"><span class="mlab">${esc(t.corr_k)} </span><span data-cout="kelvin">${kTxt}</span></span></span>
      <span class="acts">${status}
        ${hasCorr ? `<button class="btn sm cc" data-act="reset" title="${esc(t.reset)}">↺</button>` : ""}
        ${l.paused ? `<button class="btn sm" data-act="resume">${esc(t.resume)}</button>` : l.on ? `<button class="btn sm" data-act="pause">${esc(t.pause)}</button>` : ""}
      </span>
      <div class="ls"><label><input type="checkbox" data-own ${l.sleep ? "checked" : ""}>☾ ${esc(t.own_sleep)}</label>
        ${l.sleep ? [["brightness", t.corr_b_l, 1, 100, 1, "%"], ["kelvin", t.corr_k_l, 2000, 6500, 50, "K"]]
          .map(([key, lab, lo, hi, step, unit]) => {
            const v = l.sleep[key] ?? this.group.settings[`sleep_${key}`];
            return `<span class="sl"><input type="range" data-ls="${key}" data-unit="${unit}" aria-label="${esc(`${l.name}: ${t.sleep}, ${lab}`)}" min="${lo}" max="${hi}" step="${step}" value="${v}"><span class="sub">${esc(lab)} <span data-lsout="${key}">${v} ${unit}</span></span></span>`;
          })
          .join("") : ""}</div>
    </div>`;
  }

  _locationHtml(g) {
    const t = this.t;
    const s = g.settings;
    const zones = this._data.zones;
    const savedZone = s.zone && s.zone !== "coordinates" ? zones.find((z) => z.entity_id === s.zone) : null;
    const savedTxt = savedZone ? savedZone.name : `${t.coordinates} ${fmtCoordsNice(g.card.location[0], g.card.location[1])}`;
    const pendZone = this._locPending?.zone;
    return `<div class="card">
      <div class="ct"><h2>${esc(t.location)}</h2><span class="hint">${esc(t.loc_hint)}</span></div>
      <div class="loc">
        <div class="gl"><canvas id="globe" style="cursor:grab;margin:0 auto"></canvas>
          <div class="chips">${zones
            .map((z) => `<button class="chip ${pendZone === z.entity_id ? "on" : ""}" data-zone="${esc(z.entity_id)}">${esc(z.name)}</button>`)
            .join("")}</div>
        </div>
        <div class="info">
          <div class="hint">${esc(t.under_cross)}</div>
          <div class="cin"><input type="text" id="coords" placeholder="${esc(t.coords_ph)}" autocomplete="off"><button class="btn" data-act="go">${esc(t.go)}</button></div>
          <div class="err" id="coords-err"></div>
          <div class="hint" id="tzl">–</div>
          <table class="tt">
            <tr><th></th><th>${esc(t.there)}</th><th>${esc(this._data.time_zone === "Europe/Warsaw" ? t.pl_time : t.home_time)}</th></tr>
            <tr><td>${esc(t.nat_rise)}</td><td id="nr1">–</td><td id="nr2">–</td></tr>
            <tr class="e"><td>${esc(t.eff_rise)}</td><td id="er1">–</td><td id="er2">–</td></tr>
            <tr><td>${esc(t.nat_set)}</td><td id="ns1">–</td><td id="ns2">–</td></tr>
            <tr class="e"><td>${esc(t.eff_set)}</td><td id="es1">–</td><td id="es2">–</td></tr>
          </table>
          <div class="hint" id="locnote" style="margin-top:8px;line-height:1.5"></div>
          <div class="hint" style="margin-top:12px">${esc(t.day_bar)}</div>
          <div class="cw"><canvas id="daybar"></canvas></div>
          <div class="hint" style="margin-top:10px">${esc(t.saved_loc)}: <b>${esc(savedTxt)}</b> <span id="unsaved"></span></div>
          <div class="row2"><button class="btn pri" data-act="save-loc">${esc(t.save_loc)}</button><button class="btn" data-act="revert-loc">${esc(t.revert)}</button></div>
        </div>
      </div>
    </div>`;
  }

  /* ------------------------------------------------------------ zdarzenia */
  _bind(g, lights) {
    const $ = (sel) => this._root.querySelector(sel);
    const $$ = (sel) => [...this._root.querySelectorAll(sel)];
    const busy = (on) => this._setBusy(on);
    const t = this.t;
    const visible = (el) => el && el.offsetParent !== null;

    $$("[data-tab]").forEach((b) =>
      b.addEventListener("click", () => {
        this._sel = b.dataset.tab;
        this._locPending = null;
        this._globeView = null;
        this._memberFilter = "";
        try {
          localStorage.setItem("rytm-panel-group", this._sel);
        } catch (_e) {
          /* brak storage */
        }
        this._render();
      }),
    );
    // nagłówki sekcji – zwijanie
    $$("[data-shead]").forEach((b) =>
      b.addEventListener("click", () => {
        const key = `sec-${b.dataset.shead}`;
        this._setOpen(key, !this._isOpen(key));
        this._render();
      }),
    );
    // poziomy „Więcej ustawień” i „Zaawansowane”
    $$("details[data-det]").forEach((d) =>
      d.addEventListener("toggle", () => {
        const key = d.dataset.det;
        if (this._isOpen(key) === d.open) return;
        this._setOpen(key, d.open);
        if (d.querySelector("canvas") && d.open) this._render();
      }),
    );
    $$("[data-sw]").forEach((el) =>
      el.addEventListener("click", () => this._update({ [el.dataset.sw]: !el.classList.contains("on") })),
    );
    $$("[data-seg]").forEach((el) =>
      el.querySelectorAll("button").forEach((b) =>
        b.addEventListener("click", () => {
          if (!b.classList.contains("on")) this._update({ [el.dataset.seg]: b.dataset.v });
        }),
      ),
    );
    $$("[data-set]").forEach((inp) => {
      inp.addEventListener("focus", () => busy(true));
      inp.addEventListener("blur", () => busy(false));
      inp.addEventListener("change", () => {
        const key = inp.dataset.set;
        const v = inp.type === "time" ? `${inp.value}:00` : Number(inp.value);
        if (inp.value !== "") this._update({ [key]: v });
      });
    });
    $$("[data-cfg]").forEach((inp) => {
      inp.addEventListener("focus", () => busy(true));
      inp.addEventListener("blur", () => busy(false));
      inp.addEventListener("change", async () => {
        const key = inp.dataset.cfg;
        const v = inp.type === "checkbox" ? inp.checked : Number(inp.value);
        const res = await this._ws({ type: "rytm/config", group_id: g.id, [key]: v });
        if (res) {
          this._toast(t.saved);
          setTimeout(() => this._fetch(), 1500);
        }
      });
    });
    $$("[data-rng]").forEach((inp) => {
      const out = $(`[data-out="${inp.dataset.rng}"]`);
      holdWhileDragging(inp, busy);
      inp.addEventListener("input", () => (out.textContent = `${inp.value} ${inp.dataset.unit}`));
      inp.addEventListener("change", () => this._update({ [inp.dataset.rng]: Number(inp.value) }));
    });

    // światła
    $$("[data-light]").forEach((row) => {
      const id = row.dataset.light;
      row.querySelectorAll("[data-corr]").forEach((inp) => {
        const key = inp.dataset.corr;
        const out = row.querySelector(`[data-cout="${key}"]`);
        holdWhileDragging(inp, busy);
        inp.addEventListener("input", () => {
          const v = Number(inp.value);
          out.textContent = key === "brightness" ? `${v} %` : `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v)} K`;
        });
        inp.addEventListener("change", () => {
          this._ws({ type: "rytm/correction", group_id: g.id, entity_id: id, [key]: Number(inp.value) }, t.saved);
        });
      });
      const sleepWs = (values) => this._ws({ type: "rytm/sleep_light", group_id: g.id, entity_id: id, ...values }, t.saved);
      row.querySelector("[data-own]").addEventListener("change", (e) => {
        const gs = g.settings;
        sleepWs(e.target.checked ? { brightness: gs.sleep_brightness, kelvin: gs.sleep_kelvin } : { brightness: null, kelvin: null });
      });
      row.querySelectorAll("[data-ls]").forEach((inp) => {
        const out = row.querySelector(`[data-lsout="${inp.dataset.ls}"]`);
        holdWhileDragging(inp, busy);
        inp.addEventListener("input", () => (out.textContent = `${inp.value} ${inp.dataset.unit}`));
        inp.addEventListener("change", () => sleepWs({ [inp.dataset.ls]: Number(inp.value) }));
      });
      row.querySelector('[data-act="reset"]')?.addEventListener("click", () =>
        this._ws({ type: "rytm/correction", group_id: g.id, entity_id: id, brightness: 100, kelvin: 0 }, t.saved),
      );
      row.querySelector('[data-act="pause"]')?.addEventListener("click", () =>
        this._ws({ type: "rytm/pause", group_id: g.id, entity_id: [id] }),
      );
      row.querySelector('[data-act="resume"]')?.addEventListener("click", () =>
        this._ws({ type: "rytm/resume", group_id: g.id, entity_id: [id] }),
      );
    });
    $('[data-act="resume-all"]')?.addEventListener("click", () => this._ws({ type: "rytm/resume", group_id: g.id }));

    // skład grupy (zaawansowane)
    const filter = $("#grp-filter");
    if (filter) {
      filter.addEventListener("focus", () => busy(true));
      filter.addEventListener("blur", () => busy(false));
      filter.addEventListener("input", () => {
        clearTimeout(this._filterT);
        this._filterT = setTimeout(() => {
          this._memberFilter = filter.value;
          const pos = filter.selectionStart;
          this._setBusy(false);
          this._render();
          const f2 = this._root.querySelector("#grp-filter");
          f2?.focus();
          f2?.setSelectionRange(pos, pos);
        }, 300);
      });
      const nameIn = $("#grp-name");
      nameIn.addEventListener("focus", () => busy(true));
      nameIn.addEventListener("blur", () => busy(false));
      $('[data-act="save-group"]').addEventListener("click", async () => {
        const chosen = new Set(g.card.lights || []);
        $$("[data-member]").forEach((cb) => (cb.checked ? chosen.add(cb.dataset.member) : chosen.delete(cb.dataset.member)));
        if (!chosen.size) {
          this._toast(t.need_light);
          return;
        }
        const res = await this._ws({ type: "rytm/config", group_id: g.id, name: nameIn.value.trim() || g.name, lights: [...chosen] });
        if (res) {
          this._toast(t.saved);
          setTimeout(() => this._fetch(), 1500);
        }
      });
    }

    // widgety (tylko w otwartych sekcjach)
    this._widgets = [];
    const commit = (ch) => this._update(ch);
    const curve = $("#curve");
    if (visible(curve)) this._widgets.push(new CurveEditor(curve, { group: g, tz: this._data.time_zone, t, onCommit: commit, busy }));
    const plan = $("#plan");
    if (visible(plan)) this._widgets.push(new PlanChart(plan, { group: g, tz: this._data.time_zone }));
    const kbar = $("#kbar");
    if (visible(kbar)) this._widgets.push(new KelvinBar(kbar, { lo: g.settings.kelvin_min, hi: g.settings.kelvin_max, onCommit: commit, busy, t }));
    const pad = $("#pad");
    if (visible(pad))
      this._widgets.push(
        new ManualPad(pad, { b: g.settings.manual_brightness, k: g.settings.manual_kelvin, lights: lights.filter((l) => l.on), onCommit: commit, busy, t }),
      );
    if (visible($("#globe"))) this._bindLocation(g);
    if ($("#tz-card")) this._bindTravel();
  }

  _bindLocation(g) {
    const $ = (sel) => this._root.querySelector(sel);
    const t = this.t;
    const saved = { lat: g.card.location[0], lon: g.card.location[1] };
    if (!this._globeView) this._globeView = { lat: saved.lat, lon: saved.lon, scale: 1 };
    const input = $("#coords");
    const err = $("#coords-err");
    const unsaved = $("#unsaved");
    const markUnsaved = () => (unsaved.textContent = this._locPending ? `· ${t.unsaved}` : "");
    const showCoords = (lat, lon) => {
      if (this._root.activeElement !== input) input.value = fmtCoords(lat, lon);
    };
    const onMove = (lat, lon, settled) => {
      showCoords(lat, lon);
      if (!settled && this._locPending?.zone) this._locPending = { lat, lon };
      else if (!settled) this._locPending = { lat, lon };
      markUnsaved();
      this._root.querySelectorAll("[data-zone]").forEach((c) => c.classList.toggle("on", c.dataset.zone === this._locPending?.zone));
      clearTimeout(this._prevT);
      this._prevT = setTimeout(() => this._loadPreview(g, lat, lon), settled ? 0 : 150);
    };
    const globe = new Globe($("#globe"), {
      view: this._globeView,
      home: this._data.home,
      zones: this._data.zones,
      onMove,
      busy: (on) => this._setBusy(on),
    });
    this._widgets.push(globe);
    this._globe = globe;
    showCoords(this._globeView.lat, this._globeView.lon);
    markUnsaved();
    this._loadPreview(g, this._globeView.lat, this._globeView.lon);

    const go = () => {
      const p = parseCoords(input.value);
      if (!p) {
        err.textContent = t.coords_err;
        return;
      }
      err.textContent = "";
      input.blur();
      this._locPending = { lat: p.lat, lon: p.lon };
      markUnsaved();
      globe.animateTo(p.lat, p.lon);
    };
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") go();
    });
    input.addEventListener("input", () => (err.textContent = ""));
    input.addEventListener("focus", () => this._setBusy(true));
    input.addEventListener("blur", () => this._setBusy(false));
    $('[data-act="go"]').addEventListener("click", go);
    this._root.querySelectorAll("[data-zone]").forEach((chip) =>
      chip.addEventListener("click", () => {
        const z = this._data.zones.find((x) => x.entity_id === chip.dataset.zone);
        if (!z) return;
        this._locPending = { zone: z.entity_id, lat: z.latitude, lon: z.longitude };
        markUnsaved();
        globe.animateTo(z.latitude, z.longitude);
        setTimeout(() => {
          this._locPending = { zone: z.entity_id, lat: z.latitude, lon: z.longitude };
          this._root.querySelectorAll("[data-zone]").forEach((c) => c.classList.toggle("on", c.dataset.zone === z.entity_id));
          markUnsaved();
        }, 720);
      }),
    );
    $('[data-act="save-loc"]').addEventListener("click", async () => {
      const p = this._locPending || { lat: this._globeView.lat, lon: this._globeView.lon };
      const settings = p.zone
        ? { zone: p.zone }
        : { zone: "coordinates", latitude: Math.round(p.lat * 1e5) / 1e5, longitude: Math.round(p.lon * 1e5) / 1e5 };
      this._locPending = null;
      await this._update(settings);
    });
    $('[data-act="revert-loc"]').addEventListener("click", () => {
      this._locPending = null;
      markUnsaved();
      globe.animateTo(saved.lat, saved.lon);
      setTimeout(() => {
        this._locPending = null;
        markUnsaved();
      }, 720);
    });
  }

  async _loadPreview(g, lat, lon) {
    const reqId = (this._prevReq = (this._prevReq || 0) + 1);
    let p;
    try {
      p = await this._hass.callWS({ type: "rytm/location_preview", group_id: g.id, latitude: lat, longitude: lon });
    } catch (_e) {
      return;
    }
    if (reqId !== this._prevReq) return;
    this._preview = p;
    this._showPreview(p);
  }

  _showPreview(p) {
    const $ = (sel) => this._root.querySelector(sel);
    if (!$("#nr1")) return;
    const t = this.t;
    const homeTz = this._data.time_zone;
    const off = p.utc_offset_hours;
    const offTxt = `UTC${off >= 0 ? "+" : "−"}${Math.abs(off) % 1 ? Math.abs(off).toFixed(1) : Math.abs(off)}`;
    $("#tzl").textContent = p.time_zone_exact ? `${p.time_zone} (${offTxt})` : `≈ ${offTxt} – ${t.approx_tz}`;
    const there = (iso) => fmtInTz(iso, p.time_zone, off);
    const home = (iso) => fmtInTz(iso, homeTz, 0);
    const polarTxt = p.polar === "day" ? t.polar_day : p.polar === "night" ? t.polar_night : "–";
    $("#nr1").textContent = there(p.natural_sunrise) || polarTxt;
    $("#nr2").textContent = home(p.natural_sunrise) || polarTxt;
    $("#ns1").textContent = there(p.natural_sunset) || polarTxt;
    $("#ns2").textContent = home(p.natural_sunset) || polarTxt;
    $("#er1").textContent = there(p.sunrise);
    $("#er2").textContent = home(p.sunrise);
    $("#es1").textContent = there(p.sunset);
    $("#es2").textContent = home(p.sunset);
    const notes = [];
    if (p.polar) notes.push(t.polar_note);
    else {
      if (p.sunrise_limited) notes.push(t.lim_rise_note);
      if (p.sunset_limited) notes.push(t.lim_set_note);
    }
    $("#locnote").textContent = `${t.eff_note} ${p.polar ? notes.join(" ") : notes.length ? `${notes.join(", ")}.` : t.no_limits}`;
    this._drawDayBar(p);
  }

  _drawDayBar(p) {
    const canvas = this._root.querySelector("#daybar");
    if (!canvas || !p) return;
    const { ctx, w } = setupCanvas(canvas, 34);
    const col = themeColors(canvas);
    const tz = this._data.time_zone;
    const X = (m) => 4 + ((w - 8) * m) / 1440;
    ctx.fillStyle = "rgba(38,33,92,.3)";
    ctx.fillRect(X(0), 6, X(1440) - X(0), 12);
    const a = minutesInTz(new Date(p.rise_start), tz);
    let b = minutesInTz(new Date(p.fall_end), tz);
    if (b < a) b += 1440;
    ctx.fillStyle = "rgba(239,159,39,.85)";
    const seg = (x1, x2) => ctx.fillRect(X(x1), 6, X(x2) - X(x1), 12);
    if (b > 1440) {
      seg(a, 1440);
      seg(0, b - 1440);
    } else seg(a, b);
    const now = minutesInTz(new Date(), tz);
    ctx.strokeStyle = col.text;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(X(now), 2);
    ctx.lineTo(X(now), 22);
    ctx.stroke();
    ctx.font = "11px Roboto, Noto, sans-serif";
    ctx.fillStyle = col.sub;
    ctx.textBaseline = "alphabetic";
    for (const hh of [0, 6, 12, 18, 24]) {
      ctx.textAlign = hh === 0 ? "left" : hh === 24 ? "right" : "center";
      ctx.fillText(String(hh), X(hh * 60), 32);
    }
  }


  /* ------------------------------------------------------ zmiana strefy */
  async _travelSet(plan, toast = true) {
    if (!("target" in plan) && this._travelPreview) {
      // zmiana innych pól przy niezatwierdzonym celu – licz dalej podgląd z tym celem
      const tgt = this._travelPreview.plan.target;
      try {
        await this._hass.callWS({ type: "rytm/travel_set", plan });
        this._travel = await this._hass.callWS({ type: "rytm/travel_get" });
        this._travelPreview = await this._hass.callWS({ type: "rytm/travel_set", dry_run: true, plan: { target: tgt } });
        if (toast) this._toast(this.t.saved);
      } catch (err) {
        this._toast(`${this.t.error}: ${err.message || err}`);
      }
      if (this._busy) this._pending = true;
      else this._render();
      return;
    }
    try {
      this._travel = await this._hass.callWS({ type: "rytm/travel_set", plan });
      if (toast) this._toast(this.t.saved);
    } catch (err) {
      this._toast(`${this.t.error}: ${err.message || err}`);
    }
    if (this._busy) this._pending = true;
    else this._render();
  }

  _travelSection(mode) {
    const t = this.t;
    const tv = this._travelPreview || this._travel;
    const isPreview = !!this._travelPreview;
    const p = tv.plan;
    const sch = tv.schedule;
    const st = tv.status || {};
    const tz = this._data.time_zone;
    const stage = st.stage || "inactive";
    const stageTxt = t[`st_${stage}`] + (st.day ? ` · ${t.day_of} ${st.day} ${t.of} ${st.days}` : "");
    const pillCls = { preparing: "ok", readapting: "ok", stay: "pa" }[stage] || "of";
    const tgt = p.target;
    const targetSun = p.shift_mode === "target_sun";
    const diff = sch ? sch.diff_hours : null;
    const dep = sch ? new Date(sch.departure).getTime() : null;
    const fmtDate = (ms) => (ms ? `${ddmm(ms, tz)} ${hmInTz(new Date(ms).toISOString(), tz)}` : "–");
    const seg = (key, value, opts) =>
      `<div class="seg" data-tseg="${key}">${opts
        .map(([v, label]) => `<button data-v="${v}" class="${v === value ? "on" : ""}">${esc(label)}</button>`)
        .join("")}</div>`;
    const notifyOpts = Object.keys(this._hass.services?.notify || {})
      .filter((n) => n !== "send_message" && n !== "persistent_notification")
      .map((n) => `notify.${n}`);
    const kv = (label, main, sub) => `<div class="kvi"><span class="hint">${esc(label)}</span><b>${main}</b><span class="hint">${sub || ""}</span></div>`;
    const frac = sch && sch.full_shift ? sch.pre_shift / sch.full_shift : 0;
    let preTxt = "–";
    if (sch) {
      preTxt = targetSun && sch.full_rise != null
        ? `${t.rise_s} ${fmtShift(sch.full_rise * frac)} · ${t.set_s} ${fmtShift(sch.full_set * frac)}`
        : `${fmtShift(sch.pre_shift)} ${t.of} ${fmtShift(sch.full_shift)}`;
    }
    const preSub = sch ? (sch.capped ? `<span style="color:#c77700">${esc(t.capped)}</span>` : `${Math.round(frac * 100)} % · ${esc(t.rest_after)}`) : "";
    const startTxt = sch ? ddmm(new Date(sch.start).getTime(), tz) : "–";
    const retTxt = sch && sch.return ? ddmm(new Date(sch.return).getTime() + 1, tz) : t.no_return;
    let tgtSub = "";
    if (tgt) {
      tgtSub = `${esc(tgt.time_zone || "≈")}${diff != null ? ` · ${diff >= 0 ? "+" : "−"}${Math.abs(diff)} h ${esc(t.diff_txt)}` : ""}`;
      if (sch && sch.full_rise != null && targetSun)
        tgtSub += `<br>${esc(t.sun_there)}: ${esc(t.rise_s)} ${esc(fmtShift(sch.full_rise))}, ${esc(t.set_s)} ${esc(fmtShift(sch.full_set))}`;
    }

    // tabela dni
    const today = dateInTz(Date.now(), tz);
    const groupsD = [];
    for (const d of tv.days || []) {
      const key = `${d.stage}|${d.shift_rise}|${d.shift_set}|${hmInTz(d.rise_start, tz)}|${hmInTz(d.fall_end, tz)}`;
      const last = groupsD[groupsD.length - 1];
      if (last && last.key === key && d.date !== today && last.to !== today) last.to = d.date;
      else groupsD.push({ key, from: d.date, to: d.date, d });
    }
    const dlabel = (iso) => ddmm(new Date(`${iso}T12:00:00Z`).getTime(), "UTC");
    const homeLbl = tz === "Europe/Warsaw" ? t.pl_short : t.home_short;
    const localLbl = tgt ? `${t.local_short} (${tgt.name})` : t.local_short;
    const lt = tgt ? tgt.time_zone : null;
    const lOff = tgt ? Math.round(tgt.longitude / 15) : 0;
    const loc = (iso) => fmtInTz(iso, lt, lOff) || "–";
    const star = (on) => (on ? '<sup title="limit">*</sup>' : "");
    const dag = (on) => (on ? '<sup title="bezpiecznik">†</sup>' : "");
    let anyLimit = false;
    let anyGuard = false;
    const rows = groupsD
      .map(({ from, to, d }) => {
        anyLimit ||= d.limited_rise || d.limited_set;
        anyGuard ||= d.guarded;
        return `<tr class="${from === today ? "e" : ""}"><td>${esc(dlabel(from))}${to !== from ? `–${esc(dlabel(to))}` : ""}${from === today ? ` · ${esc(t.today)}` : ""}</td>
        <td>${esc(t[`st_${d.stage}`] || d.stage)}</td>
        <td class="sun-c">${hmInTz(d.natural_rise, tz)} / ${hmInTz(d.natural_set, tz)}</td>
        <td>${esc(fmtShift(d.shift_rise ?? d.shift))}</td><td>${esc(fmtShift(d.shift_set ?? d.shift))}</td>
        <td>${hmInTz(d.rise_start, tz)}–${hmInTz(d.rise_end, tz)}${star(d.limited_rise)}${dag(d.guarded)}</td><td class="loc-c">${loc(d.rise_start)}–${loc(d.rise_end)}</td>
        <td>${hmInTz(d.fall_start, tz)}–${hmInTz(d.fall_end, tz)}${star(d.limited_set)}${dag(d.guarded)}</td><td class="loc-c">${loc(d.fall_start)}–${loc(d.fall_end)}</td></tr>`;
      })
      .join("");
    const lim = tv.settings || {};
    const notes = [];
    if (anyLimit)
      notes.push(
        `* ${t.note_limit.replace("{r}", String(lim.latest_sunrise || "").slice(0, 5)).replace("{s}", String(lim.earliest_sunset || "").slice(0, 5))} ${p.shift_limits === false ? t.note_limit_home : t.note_limit_shift}`,
      );
    if (anyGuard) notes.push(`† ${t.note_guard.replace("{e}", String(p.earliest_light).slice(0, 5)).replace("{l}", String(p.latest_dim).slice(0, 5))}`);
    const table = rows
      ? `<div class="ct" style="margin-top:14px"><h2 style="font-size:14px">${esc(t.days_table)}</h2><span class="hint">${tv.reference_group ? `${esc(t.ref_group)} ${esc(tv.reference_group)}` : ""}</span></div>
        <div style="overflow-x:auto"><table class="tt" style="min-width:820px">
          <tr><th rowspan="2">${esc(t.col_day)}</th><th rowspan="2">${esc(t.col_stage)}</th><th rowspan="2" class="sun-c">${esc(t.col_sun)}</th>
            <th colspan="2" style="text-align:center">${esc(t.col_shift)}</th>
            <th colspan="2" style="text-align:center">${esc(t.col_up)}</th><th colspan="2" style="text-align:center">${esc(t.col_down)}</th></tr>
          <tr><th>${esc(t.rise_s)}</th><th>${esc(t.set_s)}</th><th>${esc(homeLbl)}</th><th class="loc-c">${esc(localLbl)}</th><th>${esc(homeLbl)}</th><th class="loc-c">${esc(localLbl)}</th></tr>
          ${rows}</table></div>
        ${notes.map((n) => `<div class="hint" style="margin-top:6px">${esc(n)}</div>`).join("")}`
      : "";

    const top = `${mode === "sun_home" || mode === "sun_zone" ? "" : `<div class="hint" style="margin-bottom:8px">${esc(t.tz_only_sun)}</div>`}
      <div class="kvg">
        ${kv(t.target, tgt ? `${esc(tgt.name)}${isPreview ? ` <span class="hint">(${esc(t.preview_badge.split(" – ")[0])})</span>` : ""}` : esc(t.no_target), tgtSub)}
        ${kv(t.departure, esc(fmtDate(dep)), sch ? `${esc(t.prep_from)} ${esc(startTxt)}` : "")}
        ${kv(t.before_dep, esc(preTxt), preSub)}
        ${kv(t.ret, esc(retTxt), sch && sch.return ? `${esc(t.readapt)} ${p.readapt_days} ${esc(t.days_w)}` : "")}
      </div>
      <details class="lvl" data-det="tzt" ${this._isOpen("tzt") || !tgt ? "open" : ""}><summary>${esc(t.tz_target)}</summary>
        <div class="loc" style="margin-top:10px">
          <div class="gl"><canvas id="tz-globe" style="cursor:grab;margin:0 auto"></canvas>
            <div class="chips">${this._data.zones.map((z) => `<button class="chip" data-tzone="${esc(z.entity_id)}">${esc(z.name)}</button>`).join("")}</div></div>
          <div class="info">
            <div class="hint">${esc(t.tz_target_hint)}</div>
            <div class="cin"><input type="text" id="tz-coords" placeholder="${esc(t.coords_ph)}" autocomplete="off"><button class="btn" data-tact="go">${esc(t.go)}</button></div>
            <div class="err" id="tz-coords-err"></div>
            <label class="f">${esc(t.tz_name)}<input type="text" id="tz-name" value="${esc(tgt?.name || "")}"></label>
            <div class="row2"><button class="btn pri" data-tact="set-target">${esc(t.set_target)}</button></div>
          </div>
        </div>
      </details>
      <div class="grid" style="margin-top:14px">
        <label class="f">${esc(t.dep_at)}<input type="datetime-local" data-tset="departure" value="${esc(p.departure || "")}"></label>
        <label class="f">${esc(t.ret_at)}<span style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="tz-has-ret" ${p.return_date ? "checked" : ""}>
          <input type="date" data-tset="return_date" value="${esc(p.return_date || "")}" ${p.return_date ? "" : "disabled"} style="flex:1"></span></label>
      </div>
      <label class="f sl" style="margin-top:12px">${esc(t.pre_part)}: <b data-tout="pre">${Math.round(p.pre_fraction * 100)} %${sch ? ` · ${esc(fmtShift(sch.full_shift * p.pre_fraction))}` : ""}</b>
        <input type="range" data-trng="pre_fraction" min="0" max="100" step="5" value="${Math.round(p.pre_fraction * 100)}"></label>
      <div class="ct" style="margin-top:16px"><h2 style="font-size:14px">${esc(t.plan_chart)}</h2><span class="hint">${sch && !isPreview ? esc(t.plan_hint) : ""}</span></div>
      ${sch ? `<div class="cw"><canvas id="tz-timeline"></canvas></div>` : `<div class="hint" style="padding:18px 12px;border:1px dashed var(--divider-color);border-radius:8px;text-align:center">${esc(t.no_chart)}</div>`}
      <div class="row2"><button class="btn" data-tact="normal-today">${esc(t.normal_today)}</button><button class="btn" data-tact="end">${esc(t.end_plan)}</button></div>`;

    const more = `<div class="grid" style="margin-top:0">
        <label class="f">${esc(t.start_at)}<input type="date" data-tset="start" value="${esc(p.start || "")}"></label>
        <label class="f">${esc(t.readapt_days)}<input type="number" data-tset="readapt_days" min="1" max="21" step="1" value="${p.readapt_days}"></label>
      </div>
      <div class="row2">
        ${seg("profile", p.profile, [["linear", t.p_linear], ["smooth", t.p_smooth], ["accelerating", t.p_accelerating], ["direction", t.p_direction]])}
        ${seg("shift_mode", p.shift_mode, [["home_curve", t.m_home], ["target_sun", t.m_target]])}
        ${seg("direction", p.direction, [["auto", t.d_auto], ["earlier", t.d_earlier], ["later", t.d_later]])}
      </div>
      <div class="hint" style="margin-top:8px">${esc(t[`pd_${p.profile}`] || "")} ${esc(targetSun ? t.md_target : t.md_home)}</div>
      <label class="f sl" style="margin-top:10px;max-width:360px">${esc(t.max_step)}: <b data-tout="step">${p.max_step} h</b>
        <input type="range" data-trng="max_step" min="0.25" max="4" step="0.25" value="${p.max_step}"></label>
      ${table}`;

    const adv = `<div class="grid" style="margin-top:0">
        <label class="f">${esc(t.earliest_light)}<input type="time" data-tset="earliest_light" step="300" value="${String(p.earliest_light).slice(0, 5)}"></label>
        <label class="f">${esc(t.latest_dim)}<input type="time" data-tset="latest_dim" step="300" value="${String(p.latest_dim).slice(0, 5)}"></label>
        <label class="f">${esc(t.during_stay)}<select data-tset="during_stay">${[["normal", t.stay_normal], ["hold", t.stay_hold], ["off", t.stay_off]]
          .map(([v, l]) => `<option value="${v}" ${p.during_stay === v ? "selected" : ""}>${esc(l)}</option>`).join("")}</select></label>
        <label class="f">${esc(t.notify)}<select data-tset="notify"><option value="">${esc(t.notify_none)}</option>${notifyOpts
          .map((n) => `<option value="${esc(n)}" ${p.notify === n ? "selected" : ""}>${esc(n)}</option>`).join("")}</select></label>
        <label class="f">${esc(t.notify_time)}<input type="time" data-tset="notify_time" step="300" value="${String(p.notify_time).slice(0, 5)}"></label>
      </div>
      <label class="sw-c" style="margin-top:12px"><input type="checkbox" id="tz-shift-limits" ${p.shift_limits === false ? "" : "checked"}> ${esc(t.shift_limits)}</label>
      <div class="hint">${esc(t.shift_limits_hint)}</div>
      <div class="hint" style="margin-top:12px">${esc(t.groups_in)}</div>
      <div class="row2" style="margin-top:6px">${this._data.groups
        .map((g) => `<label class="sw-c"><input type="checkbox" data-tgroup="${esc(g.id)}" ${!p.groups.length || p.groups.includes(g.id) ? "checked" : ""}> ${esc(g.name)}</label>`)
        .join("")}</div>`;

    return this._section("travel", t.tz_title, `<div id="tz-card">${top}</div>`, {
      more,
      adv,
      right: `<span style="display:flex;gap:10px;align-items:center"><span class="pill ${pillCls}">${esc(stageTxt)}</span>
        <span class="sw ${p.active ? "on" : ""}" data-tsw="active"><i></i>${esc(t.tz_active)}</span></span>`,
    });
  }

  _bindTravel() {
    const $ = (sel) => this._root.querySelector(sel);
    const $$ = (sel) => [...this._root.querySelectorAll(sel)];
    const t = this.t;
    const tv = this._travel;
    const p = tv.plan;
    const busy = (on) => this._setBusy(on);
    const tz = this._data.time_zone;

    $('[data-tsw="active"]').addEventListener("click", (e) => this._travelSet({ active: !e.currentTarget.classList.contains("on") }));
    $$("[data-tseg]").forEach((el) =>
      el.querySelectorAll("button").forEach((b) =>
        b.addEventListener("click", () => {
          if (!b.classList.contains("on")) this._travelSet({ [el.dataset.tseg]: b.dataset.v });
        }),
      ),
    );
    $$("[data-tset]").forEach((inp) => {
      inp.addEventListener("focus", () => busy(true));
      inp.addEventListener("blur", () => busy(false));
      inp.addEventListener("change", () => {
        const key = inp.dataset.tset;
        let v = inp.value;
        if (inp.type === "number") v = Number(v);
        if (inp.type === "time") v = `${v}:00`;
        if (key === "notify" && !v) v = null;
        if (v === "" && key !== "return_date") return;
        this._travelSet({ [key]: v === "" ? null : v });
      });
    });
    $("#tz-has-ret").addEventListener("change", (e) => {
      if (e.target.checked) {
        const dep = tv.schedule ? new Date(tv.schedule.departure).getTime() : Date.now();
        this._travelSet({ return_date: dateInTz(dep + 7 * 86400000, tz) });
      } else this._travelSet({ return_date: null });
    });
    $$("[data-trng]").forEach((inp) => {
      holdWhileDragging(inp, busy);
      const key = inp.dataset.trng;
      inp.addEventListener("input", () => {
        if (key === "pre_fraction") {
          const f = Number(inp.value) / 100;
          $('[data-tout="pre"]').textContent = `${inp.value} %${tv.schedule ? ` · ${fmtShift(tv.schedule.full_shift * f)}` : ""}`;
        } else $('[data-tout="step"]').textContent = `${inp.value} h`;
      });
      inp.addEventListener("change", () =>
        this._travelSet({ [key]: key === "pre_fraction" ? Number(inp.value) / 100 : Number(inp.value) }),
      );
    });
    $("#tz-shift-limits")?.addEventListener("change", (e) => this._travelSet({ shift_limits: e.target.checked }));
    $$("[data-tgroup]").forEach((cb) =>
      cb.addEventListener("change", () => {
        const all = this._data.groups.map((g) => g.id);
        const sel = $$("[data-tgroup]").filter((x) => x.checked).map((x) => x.dataset.tgroup);
        this._travelSet({ groups: sel.length === all.length ? [] : sel });
      }),
    );
    $('[data-tact="normal-today"]').addEventListener("click", () => this._travelSet({ normal_today: dateInTz(Date.now(), tz) }));
    $('[data-tact="end"]').addEventListener("click", () => this._travelSet({ active: false }));

    // oś planu
    const tl = $("#tz-timeline");
    const tvx = this._travelPreview || tv;
    if (tl && tl.offsetParent !== null && tvx.days?.length && tvx.schedule)
      this._widgets.push(new TravelTimeline(tl, { data: tvx, tz, t, onCommit: (ch) => this._travelSet(ch), busy, preview: !!this._travelPreview }));

    // globus celu
    const gc = $("#tz-globe");
    if (!gc || gc.offsetParent === null) return;
    if (!this._tView) {
      const tg = p.target || this._data.home;
      this._tView = { lat: tg.latitude, lon: tg.longitude, scale: 1 };
    }
    const input = $("#tz-coords");
    const err = $("#tz-coords-err");
    const nameIn = $("#tz-name");
    const show = (lat, lon) => {
      if (this._root.activeElement !== input) input.value = fmtCoords(lat, lon);
    };
    const previewTarget = () => {
      clearTimeout(this._tPrevT);
      this._tPrevT = setTimeout(async () => {
        const c = this._tPending;
        if (!c) return;
        try {
          this._travelPreview = await this._hass.callWS({
            type: "rytm/travel_set",
            dry_run: true,
            plan: { target: { latitude: c.lat, longitude: c.lon, name: nameIn.value.trim() || null, zone: c.zone || null } },
          });
        } catch (_e) {
          return;
        }
        if (this._busy) this._pending = true;
        else this._render();
      }, 400);
    };
    const globe = new Globe(gc, {
      view: this._tView,
      home: this._data.home,
      zones: this._data.zones,
      onMove: (lat, lon, settled) => {
        show(lat, lon);
        if (!settled && !this._tPending?.zone) this._tPending = { lat, lon };
        else if (!settled) this._tPending = { lat, lon };
        if (settled) previewTarget();
      },
      onEnd: () => previewTarget(),
      busy,
    });
    this._tGlobe = globe;
    this._widgets.push(globe);
    show(this._tView.lat, this._tView.lon);
    const go = () => {
      const c = parseCoords(input.value);
      if (!c) {
        err.textContent = t.coords_err;
        return;
      }
      err.textContent = "";
      input.blur();
      this._tPending = { lat: c.lat, lon: c.lon };
      globe.animateTo(c.lat, c.lon);
      previewTarget();
    };
    input.addEventListener("keydown", (e) => e.key === "Enter" && go());
    input.addEventListener("input", () => (err.textContent = ""));
    input.addEventListener("focus", () => busy(true));
    input.addEventListener("blur", () => busy(false));
    nameIn.addEventListener("focus", () => busy(true));
    nameIn.addEventListener("blur", () => busy(false));
    $('[data-tact="go"]').addEventListener("click", go);
    $$("[data-tzone]").forEach((chip) =>
      chip.addEventListener("click", () => {
        const z = this._data.zones.find((x) => x.entity_id === chip.dataset.tzone);
        if (!z) return;
        this._tPending = { lat: z.latitude, lon: z.longitude, zone: z.entity_id };
        nameIn.value = z.name;
        globe.animateTo(z.latitude, z.longitude);
        previewTarget();
      }),
    );
    $('[data-tact="set-target"]').addEventListener("click", () => {
      const c = this._tPending || { lat: this._tView.lat, lon: this._tView.lon };
      const target = {
        latitude: Math.round(c.lat * 1e5) / 1e5,
        longitude: Math.round(c.lon * 1e5) / 1e5,
        name: nameIn.value.trim() || null,
        zone: c.zone || null,
      };
      this._tPending = null;
      this._travelPreview = null;
      this._setOpen("tzt", false);
      this._travelSet({ target });
    });
  }

  _redrawCanvases() {
    if (this._busy) return;
    for (const w of this._widgets || []) w.draw();
    if (this._preview) this._drawDayBar(this._preview);
  }
}

if (!customElements.get("rytm-panel")) {
  customElements.define("rytm-panel", RytmPanel);
  console.info(`%c RYTM ŚWIATŁA – panel %c ${PANEL_VERSION} `, "background:#ff9628;color:#000", "background:#333;color:#fff");
}
