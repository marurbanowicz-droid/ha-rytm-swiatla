/*
 * Rytm światła – karty Lovelace.
 * Plik jest serwowany przez integrację i ładowany automatycznie.
 *
 *   type: custom:rytm-card       – paski min–akt.–max + wykres doby
 *   type: custom:rytm-3d-card    – wykres 3D doby
 *   entity: sensor.salon_faza_dnia
 */

const RYTM_VERSION = "0.10.0";

const I18N = {
  pl: {
    time: "czas",
    brightness: "jasność %",
    ctemp: "barwa K",
    now: "teraz",
    rise: "narastanie",
    fall: "opadanie",
    sunrise: "wschód",
    sunset: "zachód",
    paused: "wstrzymane",
    corr: "korekta",
    off_light: "zgaszone",
    hint: "Przeciągnij, aby obrócić · dwuklik: reset widoku",
    mode_off: "Rytm wyłączony",
    mode_manual: "Tryb ręczny",
    mode_sleep: "Sen",
    target: "cel Rytmu",
    entity: "Sensor „Faza dnia” grupy",
    title: "Tytuł (opcjonalnie)",
    height: "Wysokość wykresu",
    no_entity: "Nie znaleziono encji",
    no_curve: "Brak danych krzywej – zaktualizuj integrację Rytm światła i zrestartuj HA.",
    bar_b: "Jasność",
    bar_k: "Barwa",
    card: "Rytm – grupa",
    card_desc: "Paski jasności i barwy (min – teraz – max) oraz wykres doby.",
    show_chart: "Pokaż wykres doby",
    chart_height: "Wysokość wykresu doby",
    paused_n: "Wstrzymane",
    resume: "Wznów",
    lights_on: "świeci",
    range: "zakres",
    card_3d: "Rytm – wykres 3D",
    card_3d_desc: "Doba w 3D: czas, jasność i barwa, z pozycją każdego świecącego światła.",
  },
  en: {
    time: "time",
    brightness: "brightness %",
    ctemp: "colour K",
    now: "now",
    rise: "ramp-up",
    fall: "ramp-down",
    sunrise: "sunrise",
    sunset: "sunset",
    paused: "paused",
    corr: "correction",
    off_light: "off",
    hint: "Drag to rotate · double-click: reset view",
    mode_off: "Rhythm off",
    mode_manual: "Manual mode",
    mode_sleep: "Sleep",
    target: "rhythm target",
    entity: "Group “Phase of day” sensor",
    title: "Title (optional)",
    height: "Chart height",
    no_entity: "Entity not found",
    no_curve: "No curve data – update the Light rhythm integration and restart HA.",
    bar_b: "Brightness",
    bar_k: "Colour",
    card: "Rhythm – group",
    card_desc: "Brightness and colour bars (min – now – max) and the day chart.",
    show_chart: "Show day chart",
    chart_height: "Day chart height",
    paused_n: "Paused",
    resume: "Resume",
    lights_on: "on",
    range: "range",
    card_3d: "Rhythm – 3D chart",
    card_3d_desc: "The day in 3D: time, brightness and colour, with every light that is on.",
  },
};

const lang = (hass) =>
  (hass?.locale?.language || hass?.language || "en").toLowerCase().startsWith("pl") ? "pl" : "en";
const t = (hass, key) => I18N[lang(hass)][key] ?? I18N.en[key] ?? key;

/* ---------------------------------------------------------------- barwy */

// Paleta czytelna na jasnym i ciemnym tle, interpolowana w miredach.
const KELVIN_STOPS = [
  [2000, [255, 106, 0]],
  [2700, [255, 150, 40]],
  [3300, [240, 190, 70]],
  [4000, [190, 205, 160]],
  [5000, [130, 175, 255]],
  [6500, [70, 125, 255]],
];

function kelvinRgb(k) {
  if (!k) return [150, 150, 150];
  const m = 1e6 / Math.min(Math.max(k, 2000), 6500);
  for (let i = 0; i < KELVIN_STOPS.length - 1; i++) {
    const [k1, c1] = KELVIN_STOPS[i];
    const [k2, c2] = KELVIN_STOPS[i + 1];
    const m1 = 1e6 / k1;
    const m2 = 1e6 / k2;
    if (m <= m1 && m >= m2) {
      const f = (m1 - m) / (m1 - m2);
      return c1.map((v, j) => Math.round(v + (c2[j] - v) * f));
    }
  }
  return KELVIN_STOPS[KELVIN_STOPS.length - 1][1];
}
const rgb = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

/* ------------------------------------------------------------------ czas */

function minutesInTz(date, tz) {
  try {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: tz,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    }).formatToParts(date);
    const get = (type) => Number(parts.find((p) => p.type === type)?.value || 0);
    return get("hour") * 60 + get("minute") + get("second") / 60;
  } catch (_e) {
    return date.getHours() * 60 + date.getMinutes();
  }
}
const isoMinutes = (iso, tz, dayIso) => {
  if (!iso) return null;
  const d = new Date(iso);
  let m = minutesInTz(d, tz);
  // zdarzenie poza bieżącą dobą (np. koniec opadania po północy)
  if (dayIso) {
    const diffDays = Math.round((d - new Date(dayIso)) / 86400000);
    if (diffDays >= 1 && m < 720) m += 1440;
  }
  return m;
};
const hhmm = (m) => {
  const mm = ((Math.round(m) % 1440) + 1440) % 1440;
  return `${String(Math.floor(mm / 60)).padStart(2, "0")}:${String(mm % 60).padStart(2, "0")}`;
};

/* ------------------------------------------------------------ wykres 3D */

const DEFAULT_VIEW = { yaw: 0.45, pitch: 0.32 };
const BOX = { X: 1.7, Z: 0.75, D: 6 };

/* Doba tak, jak zobaczą ją światła (tryb + godziny snu); starsza integracja ma tylko krzywą. */
const dayPlan = (a) => (Array.isArray(a.plan) && a.plan.length ? a.plan : a.curve);
const SLEEP_C = [105, 135, 235];

class Rytm3DCard extends HTMLElement {
  static getStubConfig(hass) {
    const entity = Object.keys(hass.states).find(
      (id) => id.startsWith("sensor.") && hass.states[id].attributes?.curve && hass.states[id].attributes?.rise_start
    );
    return { entity: entity || "" };
  }

  static getConfigElement() {
    return document.createElement("rytm-3d-card-editor");
  }

  setConfig(config) {
    if (!config || !config.entity) throw new Error("entity: sensor „Faza dnia” grupy Rytmu");
    this._config = { height: 320, ...config };
    this._view = { ...DEFAULT_VIEW };
    if (this._root) this._applyHeight();
    this._dirty = true;
    this._schedule();
  }

  set hass(hass) {
    this._hass = hass;
    const refs = this._watched().map((id) => hass.states[id]);
    if (!this._refs || refs.length !== this._refs.length || refs.some((r, i) => r !== this._refs[i])) {
      this._refs = refs;
      this._dirty = true;
      this._schedule();
    }
  }

  getCardSize() {
    return Math.ceil((this._config?.height || 320) / 50) + 2;
  }

  getGridOptions() {
    return { columns: 12, min_columns: 6, rows: "auto" };
  }

  connectedCallback() {
    if (!this._root) this._build();
    this._ro = new ResizeObserver(() => {
      this._dirty = true;
      this._schedule();
    });
    this._ro.observe(this._canvasWrap);
    this._timer = setInterval(() => {
      this._dirty = true;
      this._schedule();
    }, 60000);
    this._schedule();
  }

  disconnectedCallback() {
    this._ro?.disconnect();
    clearInterval(this._timer);
  }

  _watched() {
    const st = this._hass?.states[this._config?.entity];
    return [this._config?.entity, ...(st?.attributes?.lights || [])];
  }

  _build() {
    this._root = this.attachShadow({ mode: "open" });
    this._root.innerHTML = `
      <style>
        :host { display: block; }
        ha-card { display: block; overflow: hidden; }
        .head { display: flex; align-items: baseline; justify-content: space-between; gap: 8px;
                padding: 12px 16px 0; }
        .title { font-size: 1.15em; font-weight: 500; color: var(--primary-text-color); }
        .sub { font-size: 0.85em; color: var(--secondary-text-color); white-space: nowrap; }
        .wrap { position: relative; margin: 4px 8px 0; }
        canvas { display: block; width: 100%; cursor: grab; touch-action: pan-y; }
        canvas.drag { cursor: grabbing; }
        .tip { position: absolute; pointer-events: none; padding: 4px 8px; border-radius: 6px;
               background: var(--card-background-color, #fff); color: var(--primary-text-color);
               border: 1px solid var(--divider-color, #ccc); font-size: 12px; white-space: nowrap;
               box-shadow: 0 2px 6px rgba(0,0,0,.2); display: none; z-index: 1; }
        .legend { display: flex; flex-wrap: wrap; gap: 4px 14px; padding: 6px 16px 4px; font-size: 12px;
                  color: var(--primary-text-color); }
        .li { display: inline-flex; align-items: center; gap: 6px; }
        .li.off { color: var(--secondary-text-color); }
        .dot { width: 10px; height: 10px; border-radius: 50%; box-sizing: border-box; flex: none; }
        .hint { padding: 0 16px 10px; font-size: 11px; color: var(--secondary-text-color); }
        .msg { padding: 16px; color: var(--secondary-text-color); }
      </style>
      <ha-card>
        <div class="head"><span class="title"></span><span class="sub"></span></div>
        <div class="wrap"><canvas></canvas><div class="tip"></div></div>
        <div class="legend"></div>
        <div class="hint"></div>
      </ha-card>`;
    this._canvas = this._root.querySelector("canvas");
    this._canvasWrap = this._root.querySelector(".wrap");
    this._tip = this._root.querySelector(".tip");
    this._applyHeight();
    this._bindPointer();
  }

  _applyHeight() {
    this._canvas.style.height = `${this._config.height}px`;
  }

  _bindPointer() {
    const c = this._canvas;
    let start = null;
    c.addEventListener("pointerdown", (e) => {
      start = { x: e.clientX, y: e.clientY, yaw: this._view.yaw, pitch: this._view.pitch, moved: false };
      c.setPointerCapture?.(e.pointerId);
    });
    c.addEventListener("pointermove", (e) => {
      if (start) {
        const dx = e.clientX - start.x;
        const dy = e.clientY - start.y;
        if (Math.abs(dx) + Math.abs(dy) > 4) start.moved = true;
        if (start.moved) {
          c.classList.add("drag");
          this._view.yaw = Math.max(-1.25, Math.min(1.25, start.yaw + dx * 0.008));
          this._view.pitch = Math.max(0.02, Math.min(1.35, start.pitch + dy * 0.008));
          this._tip.style.display = "none";
          this._dirty = true;
          this._schedule();
          return;
        }
      }
      this._hover(e);
    });
    const end = (e) => {
      if (start && !start.moved && e.type === "pointerup") this._hover(e);
      start = null;
      c.classList.remove("drag");
    };
    c.addEventListener("pointerup", end);
    c.addEventListener("pointercancel", end);
    c.addEventListener("pointerleave", () => {
      if (!start) this._tip.style.display = "none";
    });
    c.addEventListener("dblclick", () => {
      this._view = { ...DEFAULT_VIEW };
      this._dirty = true;
      this._schedule();
    });
  }

  _hover(e) {
    const r = this._canvas.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    let best = null;
    let bestD = 14 * 14;
    for (const h of this._hits || []) {
      const d = (h.x - x) ** 2 + (h.y - y) ** 2;
      if (d < bestD - (h.prio || 0)) {
        bestD = d;
        best = h;
      }
    }
    if (!best) {
      this._tip.style.display = "none";
      return;
    }
    this._tip.textContent = best.text;
    this._tip.style.display = "block";
    const w = this._tip.offsetWidth;
    this._tip.style.left = `${Math.min(Math.max(best.x - w / 2, 0), r.width - w)}px`;
    this._tip.style.top = `${Math.max(best.y - 34, 0)}px`;
  }

  _schedule() {
    if (this._raf) return;
    this._raf = requestAnimationFrame(() => {
      this._raf = null;
      if (this._dirty) {
        this._dirty = false;
        this._render();
      }
    });
  }

  _colors() {
    const cs = getComputedStyle(this);
    const v = (name, fb) => cs.getPropertyValue(name).trim() || fb;
    return {
      text: v("--primary-text-color", "#212121"),
      sub: v("--secondary-text-color", "#727272"),
      grid: v("--divider-color", "rgba(127,127,127,.25)"),
      bg: v("--card-background-color", v("--ha-card-background", "#fff")),
    };
  }

  _render() {
    if (!this._root || !this._hass || !this._config) return;
    const hass = this._hass;
    const st = hass.states[this._config.entity];
    const titleEl = this._root.querySelector(".title");
    const subEl = this._root.querySelector(".sub");
    const legend = this._root.querySelector(".legend");
    this._root.querySelector(".hint").textContent = t(hass, "hint");
    const a = st?.attributes || {};
    titleEl.textContent = this._config.title || a.group || "Rytm";

    const W = this._canvasWrap.clientWidth;
    // na wąskim ekranie (telefon) nie zostawiaj pustego miejsca nad i pod wykresem
    const H = Math.round(Math.min(this._config.height, Math.max(200, W * 0.72)));
    this._canvas.style.height = `${H}px`;
    const dpr = window.devicePixelRatio || 1;
    if (!W) return;
    this._canvas.width = Math.round(W * dpr);
    this._canvas.height = Math.round(H * dpr);
    const ctx = this._canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const col = this._colors();
    this._hits = [];

    const message = (txt) => {
      ctx.fillStyle = col.sub;
      ctx.font = "13px Roboto, Noto, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(txt, W / 2, H / 2);
      legend.innerHTML = "";
      subEl.textContent = "";
    };
    if (!st) return message(`${t(hass, "no_entity")}: ${this._config.entity}`);
    if (!Array.isArray(a.curve) || !a.curve.length) return message(t(hass, "no_curve"));

    const tz = hass.config?.time_zone;
    const source = a.target_source || (a.mode === "off" ? "off" : "sun");
    subEl.textContent =
      source === "off" ? t(hass, "mode_off")
      : source === "manual" ? t(hass, "mode_manual")
      : source === "sleep" ? t(hass, "mode_sleep")
      : hass.formatEntityState ? hass.formatEntityState(st) : st.state;

    /* --- dane świateł --- */
    const paused = new Set(a.paused || []);
    const lights = (a.lights || []).map((id) => {
      const ls = hass.states[id];
      const on = ls?.state === "on";
      const la = ls?.attributes || {};
      const b = on ? (la.brightness != null ? (la.brightness / 255) * 100 : 100) : null;
      const k = on && la.color_mode === "color_temp" ? la.color_temp_kelvin : null;
      const c = (a.corrections || {})[id];
      return { id, name: la.friendly_name || id, on, b, k, paused: paused.has(id), corr: c };
    });

    /* --- zakres osi barwy --- */
    const ks = dayPlan(a).concat(a.curve).map((p) => p[2]);
    if (a.target_kelvin) ks.push(a.target_kelvin);
    lights.forEach((l) => l.k && ks.push(l.k));
    let kLo = Math.floor((Math.min(...ks) - 100) / 500) * 500;
    let kHi = Math.ceil((Math.max(...ks) + 100) / 500) * 500;
    if (kHi - kLo < 1000) kHi = kLo + 1000;

    /* --- projekcja --- */
    const { X, Z, D } = BOX;
    const cy = Math.cos(this._view.yaw);
    const sy = Math.sin(this._view.yaw);
    const cp = Math.cos(this._view.pitch);
    const sp = Math.sin(this._view.pitch);
    const raw = (x, y, z) => {
      const x1 = x * cy + z * sy;
      const z1 = -x * sy + z * cy;
      const y0 = y - 0.5;
      const y2 = y0 * cp + z1 * sp;
      const z2 = -y0 * sp + z1 * cp;
      const s = D / (D + z2);
      return [x1 * s, y2 * s];
    };
    const corners = [];
    for (const x of [-X, X]) for (const y of [0, 1]) for (const z of [-Z, Z]) corners.push(raw(x, y, z));
    const minX = Math.min(...corners.map((c) => c[0]));
    const maxX = Math.max(...corners.map((c) => c[0]));
    const minY = Math.min(...corners.map((c) => c[1]));
    const maxY = Math.max(...corners.map((c) => c[1]));
    const pad = { l: 40, r: 46, t: 34, b: 34 };
    const scale = Math.min((W - pad.l - pad.r) / (maxX - minX), (H - pad.t - pad.b) / (maxY - minY));
    const offX = pad.l + (W - pad.l - pad.r - (maxX - minX) * scale) / 2;
    const offY = pad.t + (H - pad.t - pad.b - (maxY - minY) * scale) / 2;
    const P = (x, y, z) => {
      const [px, py] = raw(x, y, z);
      return [offX + (px - minX) * scale, offY + (maxY - py) * scale];
    };
    const wx = (m) => -X + (2 * X * m) / 1440;
    const wy = (b) => Math.min(Math.max(b, 0), 100) / 100;
    const wz = (k) => -Z + (2 * Z * (Math.min(Math.max(k, kLo), kHi) - kLo)) / (kHi - kLo);

    const line = (pts, style, width = 1, dash = null) => {
      ctx.beginPath();
      pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
      ctx.strokeStyle = style;
      ctx.lineWidth = width;
      ctx.setLineDash(dash || []);
      ctx.stroke();
      ctx.setLineDash([]);
    };
    const poly = (pts, fill) => {
      ctx.beginPath();
      pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
    };
    const label = (p, txt, align = "center", color = col.sub, size = 11, base = "middle") => {
      ctx.font = `${size}px Roboto, Noto, sans-serif`;
      ctx.fillStyle = color;
      ctx.textAlign = align;
      ctx.textBaseline = base;
      ctx.fillText(txt, p[0], p[1]);
    };

    /* --- podłoga i tylna ściana --- */
    poly([P(-X, 0, -Z), P(X, 0, -Z), P(X, 0, Z), P(-X, 0, Z)], "rgba(127,127,127,0.06)");
    poly([P(-X, 0, Z), P(X, 0, Z), P(X, 1, Z), P(-X, 1, Z)], "rgba(127,127,127,0.04)");
    for (let h = 0; h <= 24; h += 3) {
      const x = wx(h * 60);
      line([P(x, 0, -Z), P(x, 0, Z), P(x, 1, Z)], col.grid, 1);
      label(P(x, 0, -Z).map((v, i) => v + (i ? 12 : 0)), `${h}`, "center");
    }
    for (let b = 0; b <= 100; b += 25) {
      line([P(-X, wy(b), Z), P(X, wy(b), Z)], col.grid, 1);
      label(P(-X, wy(b), Z).map((v, i) => v - (i ? 0 : 6)), `${b}`, "right");
    }
    const kStep = kHi - kLo > 2500 ? 1000 : 500;
    for (let k = kLo; k <= kHi; k += kStep) {
      line([P(-X, 0, wz(k)), P(X, 0, wz(k))], col.grid, 1);
      label(P(X, 0, wz(k)).map((v, i) => v + (i ? 0 : 6)), `${k}`, "left", rgb(kelvinRgb(k)), 10);
    }
    line([P(-X, 0, -Z), P(X, 0, -Z), P(X, 0, Z), P(-X, 0, Z), P(-X, 0, -Z)], col.sub, 1);
    line([P(-X, 0, Z), P(-X, 1, Z), P(X, 1, Z), P(X, 0, Z)], col.sub, 1);
    label(P(0, 0, -Z).map((v, i) => v + (i ? 26 : 0)), `${t(hass, "time")} [h]`, "center", col.sub, 11);
    label(P(-X, 1, Z).map((v, i) => v + (i ? -14 : 0)), t(hass, "brightness"), "center", col.sub, 11);
    label(P(X, 0, Z).map((v, i) => v + (i ? -12 : 6)), t(hass, "ctemp"), "left", col.sub, 11);

    /* --- płaszczyzny przejść --- */
    const dayIso = a.rise_start;
    const mRS = isoMinutes(a.rise_start, tz);
    const mRE = isoMinutes(a.rise_end, tz, dayIso);
    const mFS = isoMinutes(a.fall_start, tz, dayIso);
    const mFE = isoMinutes(a.fall_end, tz, dayIso);
    const plane = (m, color, txt, side) => {
      if (m == null || m < 0 || m > 1440) return;
      const x = wx(m);
      poly([P(x, 0, -Z), P(x, 0, Z), P(x, 1, Z), P(x, 1, -Z)], rgb(color, 0.07));
      line([P(x, 0, -Z), P(x, 1, -Z), P(x, 1, Z)], rgb(color, 0.55), 1);
      const top = P(x, 1, Z);
      label([top[0] + side * 3, top[1] - 8], hhmm(m), side < 0 ? "right" : "left", rgb(color), 10);
      this._hits.push({ x: top[0], y: top[1], text: `${txt} ${hhmm(m)}`, prio: 20 });
    };
    const riseC = [235, 140, 30];
    const fallC = [130, 95, 220];
    const endWord = lang(hass) === "pl" ? "koniec" : "end";
    plane(mRS, riseC, `${t(hass, "rise")} – start`, -1);
    plane(mRE, riseC, `${t(hass, "rise")} – ${endWord}`, 1);
    plane(mFS, fallC, `${t(hass, "fall")} – start`, -1);
    plane(mFE, fallC, `${t(hass, "fall")} – ${endWord}`, 1);
    const band = (m1, m2, color) => {
      if (m1 == null || m2 == null) return;
      const a1 = Math.max(0, m1);
      const a2 = Math.min(1440, m2);
      if (a2 <= a1) return;
      poly([P(wx(a1), 0, -Z), P(wx(a2), 0, -Z), P(wx(a2), 0, Z), P(wx(a1), 0, Z)], rgb(color, 0.08));
    };
    band(mRS, mRE, riseC);
    band(mFS, mFE, fallC);
    for (const w of a.sleep_windows || []) {
      band(w.start, w.end, SLEEP_C);
      const x1 = Math.max(0, w.start);
      const x2 = Math.min(1440, w.end);
      if (x2 <= x1) continue;
      poly([P(wx(x1), 0, Z), P(wx(x2), 0, Z), P(wx(x2), 1, Z), P(wx(x1), 1, Z)], rgb(SLEEP_C, 0.13));
      const mid = P(wx((x1 + x2) / 2), 0.86, Z);
      label(mid, "☾", "center", rgb(SLEEP_C), 14);
      this._hits.push({ x: mid[0], y: mid[1], prio: 25, text: `${t(hass, "mode_sleep")}${w.forced ? "" : ` ${hhmm(w.start)}–${hhmm(w.end)}`}` });
    }

    /* --- efektywny wschód / zachód --- */
    const sunEvent = (iso, color, txt) => {
      const m = isoMinutes(iso, tz, dayIso);
      if (m == null || m < 0 || m > 1440) return;
      const x = wx(m);
      line([P(x, 0, Z), P(x, 1, Z)], rgb(color, 0.9), 1.5, [5, 4]);
      const p = P(x, 1, Z);
      label([p[0], p[1] - 21], `☀ ${hhmm(m)}`, "center", rgb(color), 10);
      this._hits.push({ x: p[0], y: p[1], text: `${txt} ${hhmm(m)}`, prio: 30 });
    };
    sunEvent(a.sunrise, riseC, t(hass, "sunrise"));
    sunEvent(a.sunset, fallC, t(hass, "sunset"));

    /* --- krzywa i jej rzuty --- */
    const curve = dayPlan(a).filter((p) => p[0] >= 0 && p[0] <= 1440);
    const faded = source === "off" || (!a.plan && source !== "sun");
    line(curve.map(([m, , k]) => P(wx(m), 0, wz(k))), "rgba(127,127,127,0.45)", 1.2);
    line(curve.map(([m, b]) => P(wx(m), wy(b), Z)), "rgba(127,127,127,0.45)", 1.2);
    const pts = curve.map(([m, b, k]) => P(wx(m), wy(b), wz(k)));
    ctx.globalAlpha = faded ? 0.3 : 1;
    line(pts, "rgba(0,0,0,0.35)", 5);
    ctx.lineCap = "round";
    for (let i = 1; i < pts.length; i++) {
      const k = (curve[i - 1][2] + curve[i][2]) / 2;
      line([pts[i - 1], pts[i]], source === "off" ? "rgb(150,150,150)" : rgb(kelvinRgb(k)), 3);
    }
    ctx.lineCap = "butt";
    ctx.globalAlpha = 1;
    curve.forEach(([m, b, k], i) => {
      if (i % 2 === 0)
        this._hits.push({ x: pts[i][0], y: pts[i][1], text: `${hhmm(m)} · ${Math.round(b)} % · ${k} K` });
    });

    /* --- teraz --- */
    const mNow = minutesInTz(new Date(), tz);
    const xNow = wx(mNow);
    line([P(xNow, 0, -Z), P(xNow, 0, Z), P(xNow, 1, Z)], col.text, 1, [2, 3]);
    const nowLbl = P(xNow, 0, -Z);
    label([nowLbl[0], nowLbl[1] + 24], `${t(hass, "now")} ${hhmm(mNow)}`, "center", col.text, 10);

    const tb = a.target_brightness;
    const tk = a.target_kelvin;
    if (source !== "off" && tb != null && tk != null) {
      if (faded) {
        // tryb ręczny / sen: stała linia z wartościami docelowymi
        line([P(-X, wy(tb), wz(tk)), P(X, wy(tb), wz(tk))], rgb(kelvinRgb(tk)), 2.5, [8, 5]);
      }
      const tp = P(xNow, wy(tb), wz(tk));
      line([P(xNow, 0, wz(tk)), tp], col.text, 1, [3, 3]);
      ctx.beginPath();
      ctx.arc(tp[0], tp[1], 8, 0, 2 * Math.PI);
      ctx.strokeStyle = col.text;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      this._hits.push({
        x: tp[0], y: tp[1], prio: 40,
        text: `${t(hass, "target")}: ${Math.round(tb)} % · ${tk} K`,
      });
    }

    /* --- światła --- */
    const groups = new Map();
    for (const l of lights.filter((x) => x.on)) {
      const key = `${Math.round(l.b)}|${l.k ? Math.round(l.k / 50) * 50 : "-"}|${l.paused}`;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(l);
    }
    for (const g of groups.values()) {
      const l = g[0];
      const k = l.k || tk || kLo;
      const p = P(xNow, wy(l.b), wz(k));
      line([P(xNow, 0, wz(k)), p], "rgba(127,127,127,0.7)", 1, [2, 2]);
      const c = rgb(l.k ? kelvinRgb(l.k) : [160, 160, 160]);
      ctx.beginPath();
      if (l.k) ctx.arc(p[0], p[1], 6, 0, 2 * Math.PI);
      else ctx.rect(p[0] - 5.5, p[1] - 5.5, 11, 11);
      ctx.fillStyle = l.paused ? col.bg : c;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = l.paused ? c : "rgba(0,0,0,0.55)";
      ctx.stroke();
      if (g.length > 1) label([p[0] + 9, p[1] - 9], `×${g.length}`, "left", col.text, 11);
      this._hits.push({
        x: p[0], y: p[1], prio: 60,
        text: g
          .map((x) => `${x.name}: ${Math.round(x.b)} %${x.k ? ` · ${x.k} K` : ""}${x.paused ? ` · ${t(hass, "paused")}` : ""}`)
          .join("\n"),
      });
    }

    /* --- legenda --- */
    legend.innerHTML = "";
    for (const l of lights) {
      const el = document.createElement("span");
      el.className = `li${l.on ? "" : " off"}`;
      const dot = document.createElement("span");
      dot.className = "dot";
      const c = l.on ? rgb(l.k ? kelvinRgb(l.k) : [160, 160, 160]) : "transparent";
      if (!l.on) dot.style.border = "1.5px solid var(--secondary-text-color)";
      else if (l.paused) dot.style.border = `2px solid ${c}`;
      else dot.style.background = c;
      if (l.on && !l.k) dot.style.borderRadius = "2px";
      el.appendChild(dot);
      const corrTxt = l.corr
        ? ` · ${t(hass, "corr")} ${Math.round(l.corr.brightness)} %${l.corr.kelvin ? ` ${l.corr.kelvin > 0 ? "+" : "−"}${Math.abs(l.corr.kelvin)} K` : ""}`
        : "";
      const txt = l.on
        ? `${l.name} · ${Math.round(l.b)} %${l.k ? ` · ${l.k} K` : ""}${l.paused ? ` · ${t(hass, "paused")}` : ""}${corrTxt}`
        : `${l.name} · ${t(hass, "off_light")}${corrTxt}`;
      el.appendChild(document.createTextNode(txt));
      legend.appendChild(el);
    }
    this._tip.style.whiteSpace = "pre";
  }
}

/* ---------------------------------------------------------------- edytor */

class Rytm3DCardEditor extends HTMLElement {
  setConfig(config) {
    this._config = config;
    this._update();
  }

  set hass(hass) {
    this._hass = hass;
    this._update();
  }

  _update() {
    if (!this._hass || !this._config) return;
    if (!this._form) {
      this._form = document.createElement("ha-form");
      this._form.computeLabel = (s) => t(this._hass, s.name);
      this._form.addEventListener("value-changed", (e) => {
        const config = { ...this._config, ...e.detail.value };
        Object.keys(config).forEach((k) => (config[k] === "" || config[k] == null) && delete config[k]);
        this._config = config;
        this.dispatchEvent(new CustomEvent("config-changed", { detail: { config }, bubbles: true, composed: true }));
      });
      this.appendChild(this._form);
    }
    this._form.hass = this._hass;
    this._form.data = { ...this._defaults(), ...this._config };
    this._form.schema = this._schema();
  }

  _defaults() {
    return { height: 320 };
  }

  _schema() {
    return [
      { name: "entity", required: true, selector: { entity: { integration: "rytm", domain: "sensor", device_class: "enum" } } },
      { name: "title", selector: { text: {} } },
      { name: "height", selector: { number: { min: 200, max: 900, step: 10, mode: "box", unit_of_measurement: "px" } } },
    ];
  }
}


/* ------------------------------------------------- karta z paskami (etap 3) */

// Encje tej samej grupy (urządzenia) po kluczu tłumaczenia.
function siblings(hass, entityId) {
  const reg = hass.entities?.[entityId];
  const out = {};
  if (!reg?.device_id) return out;
  for (const e of Object.values(hass.entities)) {
    if (e.device_id === reg.device_id && e.platform === "rytm" && e.translation_key) {
      out[`${e.entity_id.split(".")[0]}.${e.translation_key}`] = e.entity_id;
    }
  }
  return out;
}

const fireMoreInfo = (node, entityId) =>
  node.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId }, bubbles: true, composed: true }));

class RytmCard extends HTMLElement {
  static getStubConfig(hass) {
    return Rytm3DCard.getStubConfig(hass);
  }

  static getConfigElement() {
    return document.createElement("rytm-card-editor");
  }

  setConfig(config) {
    if (!config || !config.entity) throw new Error("entity: sensor „Faza dnia” grupy Rytmu");
    this._config = { show_chart: true, chart_height: 150, ...config };
    this._dirty = true;
    this._schedule();
  }

  set hass(hass) {
    this._hass = hass;
    const st = hass.states[this._config?.entity];
    const ids = [this._config?.entity, ...(st?.attributes?.lights || []), ...Object.values(siblings(hass, this._config?.entity))];
    const refs = ids.map((id) => hass.states[id]);
    if (!this._refs || refs.length !== this._refs.length || refs.some((r, i) => r !== this._refs[i])) {
      this._refs = refs;
      this._dirty = true;
      this._schedule();
    }
  }

  getCardSize() {
    return 4 + (this._config?.show_chart ? Math.ceil(this._config.chart_height / 50) : 0);
  }

  getGridOptions() {
    return { columns: 12, min_columns: 6, rows: "auto" };
  }

  connectedCallback() {
    if (!this._root) this._build();
    this._ro = new ResizeObserver(() => {
      this._dirty = true;
      this._schedule();
    });
    this._ro.observe(this._root.querySelector(".chart"));
    this._timer = setInterval(() => {
      this._dirty = true;
      this._schedule();
    }, 60000);
    this._schedule();
  }

  disconnectedCallback() {
    this._ro?.disconnect();
    clearInterval(this._timer);
  }

  _schedule() {
    if (this._raf) return;
    this._raf = requestAnimationFrame(() => {
      this._raf = null;
      if (this._dirty) {
        this._dirty = false;
        this._render();
      }
    });
  }

  _build() {
    this._root = this.attachShadow({ mode: "open" });
    this._root.innerHTML = `
      <style>
        :host { display: block; }
        ha-card { display: block; padding: 12px 16px 14px; }
        .head { display: flex; align-items: center; gap: 8px; }
        .title { font-size: 1.15em; font-weight: 500; color: var(--primary-text-color); flex: 1;
                 overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .chip { font-size: 12px; padding: 3px 10px; border-radius: 12px; cursor: pointer; white-space: nowrap;
                background: rgba(127,127,127,.12); color: var(--primary-text-color); border: none; font-family: inherit; }
        .chip.warn { background: rgba(255,152,0,.18); }
        .chip[hidden] { display: none; }
        .row { margin-top: 12px; }
        .lbl { display: flex; justify-content: space-between; font-size: 13px; color: var(--secondary-text-color);
               margin-bottom: 6px; }
        .lbl b { color: var(--primary-text-color); font-weight: 500; font-size: 15px; }
        .track { position: relative; height: 10px; border-radius: 5px; background: rgba(127,127,127,.15); }
        .range { position: absolute; top: 0; bottom: 0; border-radius: 5px; }
        .mark { position: absolute; top: -5px; width: 20px; height: 20px; margin-left: -10px; border-radius: 50%;
                box-sizing: border-box; border: 3px solid var(--card-background-color, #fff);
                box-shadow: 0 0 0 1.5px var(--primary-text-color); }
        .ldot { position: absolute; top: 14px; width: 8px; height: 8px; margin-left: -4px; border-radius: 50%;
                box-sizing: border-box; }
        .ends { display: flex; justify-content: space-between; font-size: 11px; color: var(--secondary-text-color);
                margin-top: 12px; }
        .chart { position: relative; margin-top: 14px; }
        canvas { display: block; width: 100%; }
        .tip { position: absolute; pointer-events: none; padding: 3px 7px; border-radius: 6px; font-size: 12px;
               background: var(--card-background-color, #fff); color: var(--primary-text-color);
               border: 1px solid var(--divider-color, #ccc); white-space: nowrap; display: none; }
        .foot { display: flex; gap: 16px; margin-top: 8px; font-size: 12px; color: var(--secondary-text-color); flex-wrap: wrap; }
        .off { opacity: .55; }
      </style>
      <ha-card>
        <div class="head">
          <span class="title"></span>
          <button class="chip sleep" hidden></button>
          <button class="chip paused warn" hidden></button>
          <button class="chip mode"></button>
        </div>
        <div class="body">
          <div class="row b">
            <div class="lbl"><span class="name"></span><b class="val"></b></div>
            <div class="track"><div class="range"></div><div class="dots"></div><div class="mark"></div></div>
            <div class="ends"><span class="lo"></span><span class="hi"></span></div>
          </div>
          <div class="row k">
            <div class="lbl"><span class="name"></span><b class="val"></b></div>
            <div class="track"><div class="range"></div><div class="dots"></div><div class="mark"></div></div>
            <div class="ends"><span class="lo"></span><span class="hi"></span></div>
          </div>
          <div class="chart"><canvas></canvas><div class="tip"></div></div>
          <div class="foot"></div>
        </div>
      </ha-card>`;
    const q = (s) => this._root.querySelector(s);
    const more = (key) => {
      const id = this._sib?.[key];
      if (id) fireMoreInfo(this, id);
    };
    q(".mode").addEventListener("click", () => more("select.mode"));
    q(".sleep").addEventListener("click", () => more("switch.sleep"));
    q(".paused").addEventListener("click", () => {
      const btn = this._sib?.["button.resume"];
      if (btn) this._hass.callService("button", "press", { entity_id: btn });
    });
    const canvas = q("canvas");
    canvas.addEventListener("pointermove", (e) => this._hover(e));
    canvas.addEventListener("pointerdown", (e) => this._hover(e));
    canvas.addEventListener("pointerleave", () => (q(".tip").style.display = "none"));
  }

  _hover(e) {
    const tip = this._root.querySelector(".tip");
    const c = this._root.querySelector("canvas");
    const r = c.getBoundingClientRect();
    const x = e.clientX - r.left;
    const pts = this._chartPts || [];
    if (!pts.length) return;
    let best = pts[0];
    for (const p of pts) if (Math.abs(p.x - x) < Math.abs(best.x - x)) best = p;
    tip.textContent = best.text;
    tip.style.display = "block";
    const w = tip.offsetWidth;
    tip.style.left = `${Math.min(Math.max(best.x - w / 2, 0), r.width - w)}px`;
    tip.style.top = `${Math.max(best.y - 30, 0)}px`;
  }

  _bar(row, opts) {
    const { name, value, unit, lo, hi, scaleLo, scaleHi, gradient, rangeColor, markColor, dots } = opts;
    const pos = (v) => `${(100 * (Math.min(Math.max(v, scaleLo), scaleHi) - scaleLo)) / (scaleHi - scaleLo)}%`;
    row.querySelector(".name").textContent = name;
    row.querySelector(".val").textContent = value == null ? "–" : `${Math.round(value)} ${unit}`;
    const track = row.querySelector(".track");
    track.style.background = gradient ? gradient : "rgba(127,127,127,.15)";
    track.style.opacity = gradient ? "1" : "";
    const range = row.querySelector(".range");
    range.style.left = pos(lo);
    range.style.width = `calc(${pos(hi)} - ${pos(lo)})`;
    range.style.background = rangeColor;
    range.style.boxShadow = gradient ? "inset 0 0 0 2px var(--primary-text-color)" : "";
    const mark = row.querySelector(".mark");
    mark.style.display = value == null ? "none" : "block";
    if (value != null) {
      mark.style.left = pos(value);
      mark.style.background = markColor;
    }
    const dotsEl = row.querySelector(".dots");
    dotsEl.innerHTML = "";
    for (const d of dots) {
      const el = document.createElement("div");
      el.className = "ldot";
      el.style.left = pos(d.v);
      if (d.paused) el.style.border = `2px solid ${d.color}`;
      else el.style.background = d.color;
      el.title = d.title;
      dotsEl.appendChild(el);
    }
    row.querySelector(".lo").textContent = `${t(this._hass, "range")}: ${Math.round(lo)} – ${Math.round(hi)} ${unit}`;
    row.querySelector(".hi").textContent = `${Math.round(scaleLo)} – ${Math.round(scaleHi)} ${unit}`;
  }

  _render() {
    if (!this._root || !this._hass || !this._config) return;
    const hass = this._hass;
    const q = (s) => this._root.querySelector(s);
    const st = hass.states[this._config.entity];
    const a = st?.attributes || {};
    this._sib = siblings(hass, this._config.entity);
    q(".title").textContent = this._config.title || a.group || "Rytm";
    const body = q(".body");
    if (!st || !Array.isArray(a.curve)) {
      body.innerHTML = `<div style="padding:8px 0;color:var(--secondary-text-color)">${
        st ? t(hass, "no_curve") : `${t(hass, "no_entity")}: ${this._config.entity}`
      }</div>`;
      return;
    }
    const source = a.target_source || "sun";
    body.classList.toggle("off", source === "off");

    const modeId = this._sib["select.mode"];
    const modeSt = modeId && hass.states[modeId];
    const modeChip = q(".mode");
    modeChip.textContent = modeSt && hass.formatEntityState ? hass.formatEntityState(modeSt) : a.mode;
    const sleepChip = q(".sleep");
    sleepChip.hidden = !a.sleep;
    sleepChip.textContent = `☾ ${t(hass, "mode_sleep")}`;
    const pausedChip = q(".paused");
    const nPaused = (a.paused || []).length;
    pausedChip.hidden = nPaused === 0;
    pausedChip.textContent = `${t(hass, "paused_n")}: ${nPaused} · ${t(hass, "resume")}`;

    const paused = new Set(a.paused || []);
    const lights = (a.lights || [])
      .map((id) => ({ id, s: hass.states[id] }))
      .filter((l) => l.s?.state === "on")
      .map(({ id, s }) => ({
        id,
        name: s.attributes.friendly_name || id,
        b: s.attributes.brightness != null ? (s.attributes.brightness / 255) * 100 : 100,
        k: s.attributes.color_mode === "color_temp" ? s.attributes.color_temp_kelvin : null,
        paused: paused.has(id),
      }));

    const tb = a.target_brightness;
    const tk = a.target_kelvin;
    const kc = (k) => rgb(kelvinRgb(k));
    this._bar(q(".row.b"), {
      name: t(hass, "bar_b"),
      value: tb,
      unit: "%",
      lo: a.brightness_min,
      hi: a.brightness_max,
      scaleLo: 0,
      scaleHi: 100,
      rangeColor: "linear-gradient(90deg, rgba(255,193,7,.35), rgba(255,193,7,.9))",
      markColor: tk ? kc(tk) : "#ffc107",
      dots: lights.map((l) => ({
        v: l.b, paused: l.paused, color: l.k ? kc(l.k) : "#9e9e9e",
        title: `${l.name}: ${Math.round(l.b)} %`,
      })),
    });
    const kScaleLo = Math.min(2000, a.kelvin_min);
    const kScaleHi = Math.max(6500, a.kelvin_max);
    const stops = [];
    for (let i = 0; i <= 10; i++) {
      const m = 1e6 / kScaleLo + ((1e6 / kScaleHi - 1e6 / kScaleLo) * i) / 10;
      const k = 1e6 / m;
      const pct = (100 * (k - kScaleLo)) / (kScaleHi - kScaleLo);
      stops.push(`${kc(k)} ${pct.toFixed(1)}%`);
    }
    this._bar(q(".row.k"), {
      name: t(hass, "bar_k"),
      value: tk,
      unit: "K",
      lo: a.kelvin_min,
      hi: a.kelvin_max,
      scaleLo: kScaleLo,
      scaleHi: kScaleHi,
      gradient: `linear-gradient(90deg, ${stops.join(", ")})`,
      rangeColor: "transparent",
      markColor: tk ? kc(tk) : "#9e9e9e",
      dots: lights
        .filter((l) => l.k)
        .map((l) => ({ v: l.k, paused: l.paused, color: "var(--primary-text-color)", title: `${l.name}: ${l.k} K` })),
    });

    const tz = hass.config?.time_zone;
    const foot = q(".foot");
    const sr = isoMinutes(a.sunrise, tz);
    const ss = isoMinutes(a.sunset, tz, a.rise_start);
    foot.textContent = "";
    const add = (txt) => {
      const sp = document.createElement("span");
      sp.textContent = txt;
      foot.appendChild(sp);
    };
    add(`☀↑ ${hhmm(sr)}   ☀↓ ${hhmm(ss)}`);
    add(`${lights.length}/${(a.lights || []).length} ${t(hass, "lights_on")}`);
    if (hass.formatEntityState) add(hass.formatEntityState(st));

    const chart = q(".chart");
    chart.style.display = this._config.show_chart ? "" : "none";
    if (this._config.show_chart) this._drawChart(a, tz, source);
  }

  _drawChart(a, tz, source) {
    const canvas = this._root.querySelector("canvas");
    const W = this._root.querySelector(".chart").clientWidth;
    const H = this._config.chart_height;
    if (!W) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.style.height = `${H}px`;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const cs = getComputedStyle(this);
    const text = cs.getPropertyValue("--secondary-text-color").trim() || "#727272";
    const strong = cs.getPropertyValue("--primary-text-color").trim() || "#212121";
    const pad = { l: 28, r: 6, t: 8, b: 18 };
    const X = (m) => pad.l + ((W - pad.l - pad.r) * m) / 1440;
    const Y = (b) => pad.t + ((H - pad.t - pad.b) * (100 - b)) / 100;
    ctx.font = "10px Roboto, Noto, sans-serif";
    ctx.fillStyle = text;
    ctx.strokeStyle = "rgba(127,127,127,.2)";
    ctx.lineWidth = 1;
    for (let b = 0; b <= 100; b += 50) {
      ctx.beginPath();
      ctx.moveTo(pad.l, Y(b));
      ctx.lineTo(W - pad.r, Y(b));
      ctx.stroke();
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillText(`${b}%`, pad.l - 4, Y(b));
    }
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    for (let h = 0; h <= 24; h += 3) ctx.fillText(`${h}`, X(h * 60), H - pad.b + 4);

    const band = (m1, m2, c) => {
      if (m1 == null || m2 == null) return;
      const a1 = Math.max(0, m1);
      const a2 = Math.min(1440, m2);
      if (a2 <= a1) return;
      ctx.fillStyle = rgb(c, 0.12);
      ctx.fillRect(X(a1), pad.t, X(a2) - X(a1), H - pad.t - pad.b);
    };
    const day = a.rise_start;
    band(isoMinutes(a.rise_start, tz), isoMinutes(a.rise_end, tz, day), [235, 140, 30]);
    band(isoMinutes(a.fall_start, tz, day), isoMinutes(a.fall_end, tz, day), [130, 95, 220]);

    for (const w of a.sleep_windows || []) {
      band(w.start, w.end, SLEEP_C);
      const x1 = Math.max(0, w.start);
      const x2 = Math.min(1440, w.end);
      if (X(x2) - X(x1) < 14) continue;
      ctx.fillStyle = rgb(SLEEP_C);
      ctx.font = "13px Roboto, Noto, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillText("☾", X((x1 + x2) / 2), pad.t + 2);
    }

    const curve = dayPlan(a).filter((p) => p[0] >= 0 && p[0] <= 1440);
    const live = source !== "off" && (!!a.plan || source === "sun");
    // wypełnienie pod krzywą gradientem barwy
    const grad = ctx.createLinearGradient(X(0), 0, X(1440), 0);
    curve.forEach(([m, , k]) => grad.addColorStop(m / 1440, rgb(kelvinRgb(k), live ? 0.35 : 0.12)));
    ctx.beginPath();
    ctx.moveTo(X(curve[0][0]), Y(0));
    curve.forEach(([m, b]) => ctx.lineTo(X(m), Y(b)));
    ctx.lineTo(X(curve[curve.length - 1][0]), Y(0));
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.globalAlpha = live ? 1 : 0.35;
    ctx.lineWidth = 2.5;
    ctx.lineJoin = "round";
    for (let i = 1; i < curve.length; i++) {
      ctx.beginPath();
      ctx.moveTo(X(curve[i - 1][0]), Y(curve[i - 1][1]));
      ctx.lineTo(X(curve[i][0]), Y(curve[i][1]));
      ctx.strokeStyle = source === "off" ? "#9e9e9e" : rgb(kelvinRgb((curve[i - 1][2] + curve[i][2]) / 2));
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    const tb = a.target_brightness;
    const tk = a.target_kelvin;
    if (!live && source !== "off" && tb != null) {
      ctx.setLineDash([6, 4]);
      ctx.strokeStyle = rgb(kelvinRgb(tk));
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(X(0), Y(tb));
      ctx.lineTo(X(1440), Y(tb));
      ctx.stroke();
      ctx.setLineDash([]);
    }
    const mNow = minutesInTz(new Date(), tz);
    ctx.strokeStyle = strong;
    ctx.lineWidth = 1;
    ctx.setLineDash([2, 3]);
    ctx.beginPath();
    ctx.moveTo(X(mNow), pad.t);
    ctx.lineTo(X(mNow), H - pad.b);
    ctx.stroke();
    ctx.setLineDash([]);
    if (source !== "off" && tb != null) {
      ctx.beginPath();
      ctx.arc(X(mNow), Y(tb), 5, 0, 2 * Math.PI);
      ctx.fillStyle = rgb(kelvinRgb(tk));
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = strong;
      ctx.stroke();
    }
    this._chartPts = curve.map(([m, b, k]) => ({ x: X(m), y: Y(b), text: `${hhmm(m)} · ${Math.round(b)} % · ${k} K` }));
  }
}

class RytmCardEditor extends Rytm3DCardEditor {
  _schema() {
    return [
      { name: "entity", required: true, selector: { entity: { integration: "rytm", domain: "sensor", device_class: "enum" } } },
      { name: "title", selector: { text: {} } },
      { name: "show_chart", selector: { boolean: {} } },
      { name: "chart_height", selector: { number: { min: 80, max: 400, step: 10, mode: "box", unit_of_measurement: "px" } } },
    ];
  }

  _defaults() {
    return { show_chart: true, chart_height: 150 };
  }
}

if (!customElements.get("rytm-3d-card")) {
  customElements.define("rytm-3d-card", Rytm3DCard);
  customElements.define("rytm-3d-card-editor", Rytm3DCardEditor);
  customElements.define("rytm-card", RytmCard);
  customElements.define("rytm-card-editor", RytmCardEditor);
  window.customCards = window.customCards || [];
  const plUi = (navigator.language || "").toLowerCase().startsWith("pl");
  window.customCards.push({
    type: "rytm-card",
    name: plUi ? I18N.pl.card : I18N.en.card,
    description: plUi ? I18N.pl.card_desc : I18N.en.card_desc,
    preview: true,
    documentationURL: "https://github.com/marurbanowicz-droid/ha-rytm-swiatla",
  });
  window.customCards.push({
    type: "rytm-3d-card",
    name: plUi ? I18N.pl.card_3d : I18N.en.card_3d,
    description: plUi ? I18N.pl.card_3d_desc : I18N.en.card_3d_desc,
    preview: true,
    documentationURL: "https://github.com/marurbanowicz-droid/ha-rytm-swiatla",
  });
  console.info(`%c RYTM ŚWIATŁA %c ${RYTM_VERSION} `, "background:#ff9628;color:#000", "background:#333;color:#fff");
}
