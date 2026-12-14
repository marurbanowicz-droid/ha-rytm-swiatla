/*
 * Rytm światła – karty Lovelace.
 * Plik jest serwowany przez integrację i ładowany automatycznie.
 *
 *   type: custom:rytm-3d-card
 *   entity: sensor.salon_faza_dnia
 */

const RYTM_VERSION = "0.2.0";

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
      return { id, name: la.friendly_name || id, on, b, k, paused: paused.has(id) };
    });

    /* --- zakres osi barwy --- */
    const ks = a.curve.map((p) => p[2]);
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
    const curve = a.curve.filter((p) => p[0] >= 0 && p[0] <= 1440);
    const faded = source !== "sun";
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
      const txt = l.on
        ? `${l.name} · ${Math.round(l.b)} %${l.k ? ` · ${l.k} K` : ""}${l.paused ? ` · ${t(hass, "paused")}` : ""}`
        : `${l.name} · ${t(hass, "off_light")}`;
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
    this._form.data = { height: 320, ...this._config };
    this._form.schema = [
      { name: "entity", required: true, selector: { entity: { integration: "rytm", domain: "sensor", device_class: "enum" } } },
      { name: "title", selector: { text: {} } },
      { name: "height", selector: { number: { min: 200, max: 900, step: 10, mode: "box", unit_of_measurement: "px" } } },
    ];
  }
}

if (!customElements.get("rytm-3d-card")) {
  customElements.define("rytm-3d-card", Rytm3DCard);
  customElements.define("rytm-3d-card-editor", Rytm3DCardEditor);
  window.customCards = window.customCards || [];
  const plUi = (navigator.language || "").toLowerCase().startsWith("pl");
  window.customCards.push({
    type: "rytm-3d-card",
    name: plUi ? I18N.pl.card_3d : I18N.en.card_3d,
    description: plUi ? I18N.pl.card_3d_desc : I18N.en.card_3d_desc,
    preview: true,
    documentationURL: "https://github.com/marurbanowicz-droid/ha-rytm-swiatla",
  });
  console.info(`%c RYTM ŚWIATŁA %c ${RYTM_VERSION} `, "background:#ff9628;color:#000", "background:#333;color:#fff");
}
