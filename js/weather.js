(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 小鎮外面的天氣（2026-12-25）：查孩子住的縣市現在的天氣，說說的小鎮就跟著出太陽、下雨、起霧、打雷；
  // 太陽多高、什麼時候天黑，照那個縣市今天真正的日出和日落。
  // 天氣來自 Open-Meteo（https://open-meteo.com/，CC BY 4.0，不用帳號）。只送出縣市的座標：沒有名字、沒有學習紀錄，也不用手機的定位。
  // 選了哪個縣市、要不要查、自己改的天氣、上次查到的天氣，都只存在這台裝置，不進學習紀錄，也不進備份。
  const API = "https://api.open-meteo.com/v1/forecast";
  const CITIES = [
    ["taipei", "臺北市", 25.04, 121.56], ["newtaipei", "新北市", 25.01, 121.46], ["keelung", "基隆市", 25.13, 121.74], ["taoyuan", "桃園市", 24.99, 121.3],
    ["hsinchu", "新竹市", 24.8, 120.97], ["hsinchu-county", "新竹縣", 24.84, 121.01], ["miaoli", "苗栗縣", 24.56, 120.82], ["taichung", "臺中市", 24.16, 120.65],
    ["changhua", "彰化縣", 24.08, 120.54], ["nantou", "南投縣", 23.91, 120.69], ["yunlin", "雲林縣", 23.71, 120.54], ["chiayi", "嘉義市", 23.48, 120.45],
    ["chiayi-county", "嘉義縣", 23.46, 120.29], ["tainan", "臺南市", 22.99, 120.2], ["kaohsiung", "高雄市", 22.62, 120.31], ["pingtung", "屏東縣", 22.68, 120.49],
    ["yilan", "宜蘭縣", 24.75, 121.75], ["hualien", "花蓮縣", 23.99, 121.61], ["taitung", "臺東縣", 22.76, 121.14], ["penghu", "澎湖縣", 23.57, 119.57],
    ["kinmen", "金門縣", 24.43, 118.32], ["lienchiang", "連江縣", 26.16, 119.95],
  ].map(([id, name, lat, lon]) => ({ id, name, lat, lon }));
  const BY = new Map(CITIES.map((c) => [c.id, c]));
  // 窗外看得到的八種天氣。數字給畫面用：雲、雨、霧、雪、雷（0–1）
  const KINDS = {
    sun: { name: "晴天", cloud: 0.08 },
    cloudy: { name: "多雲", cloud: 0.5 },
    grey: { name: "陰天", cloud: 1 },
    drizzle: { name: "毛毛雨", cloud: 0.95, rain: 0.22 },
    rain: { name: "下雨", cloud: 1, rain: 0.6 },
    storm: { name: "雷雨", cloud: 1, rain: 0.95, storm: 1 },
    fog: { name: "起霧", cloud: 0.8, fog: 0.85 },
    snow: { name: "下雪", cloud: 1, snow: 0.7 },
  };
  // WMO 的天氣代碼 → [哪一種, 說給孩子聽的名字, 雲最少, 雲最多, 雨, 雪, 霧, 雷]
  const CODE = {
    0: ["sun", "晴天", 0, 0.12], 1: ["sun", "晴朗，有一點雲", 0.12, 0.34], 2: ["cloudy", "多雲", 0.36, 0.68], 3: ["grey", "陰天", 0.84, 1],
    45: ["fog", "起霧", 0.6, 0.9, 0, 0, 0.8], 48: ["fog", "起霧", 0.6, 0.9, 0, 0, 0.9],
    51: ["drizzle", "毛毛雨", 0.86, 1, 0.16], 53: ["drizzle", "毛毛雨", 0.9, 1, 0.22], 55: ["drizzle", "細細的雨", 0.92, 1, 0.3], 56: ["drizzle", "冰冷的毛毛雨", 0.9, 1, 0.2], 57: ["drizzle", "冰冷的細雨", 0.9, 1, 0.28],
    61: ["rain", "小雨", 0.92, 1, 0.36], 63: ["rain", "下雨", 0.96, 1, 0.6], 65: ["rain", "大雨", 1, 1, 0.9], 66: ["rain", "冰冷的雨", 0.95, 1, 0.42], 67: ["rain", "冰冷的大雨", 1, 1, 0.8],
    71: ["snow", "小雪", 0.94, 1, 0, 0.36], 73: ["snow", "下雪", 1, 1, 0, 0.62], 75: ["snow", "大雪", 1, 1, 0, 0.95], 77: ["snow", "小小的雪粒", 0.94, 1, 0, 0.3],
    80: ["rain", "陣雨", 0.78, 0.95, 0.42], 81: ["rain", "陣雨", 0.86, 1, 0.66], 82: ["rain", "很大的陣雨", 0.96, 1, 1], 85: ["snow", "陣雪", 0.9, 1, 0, 0.5], 86: ["snow", "很大的陣雪", 1, 1, 0, 0.9],
    95: ["storm", "雷雨", 0.96, 1, 0.75, 0, 0, 0.8], 96: ["storm", "雷雨，可能下冰雹", 1, 1, 0.9, 0, 0, 1], 99: ["storm", "大雷雨，可能下冰雹", 1, 1, 1, 0, 0, 1],
  };
  const RAD = Math.PI / 180;
  const { sin, cos, asin, acos, atan2, max, min, abs, round, floor } = Math;
  const clamp = (v, a = 0, b = 1) => max(a, min(b, v));
  const num = (v) => typeof v === "number" && Number.isFinite(v);
  const pad = (n) => String(n).padStart(2, "0");
  const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

  // ---------- 太陽在哪裡 ----------
  // 太陽多高（度）、離正中午多遠（弧度，早上是負的）、半天多長（弧度）
  function solar(date, lat, lon) {
    const d = date.getTime() / 864e5 - 10957.5,
      M = (357.5291 + 0.98560028 * d) * RAD,
      l = M + (1.9148 * sin(M) + 0.02 * sin(2 * M) + 0.0003 * sin(3 * M) + 180 + 102.9372) * RAD,
      e = 23.4397 * RAD,
      dec = asin(sin(l) * sin(e)),
      ra = atan2(sin(l) * cos(e), cos(l)),
      f = lat * RAD;
    let H = ((280.16 + 360.9856235 * d + lon) * RAD - ra) % (2 * Math.PI);
    if (H > Math.PI) H -= 2 * Math.PI;
    if (H < -Math.PI) H += 2 * Math.PI;
    const alt = asin(sin(f) * sin(dec) + cos(f) * cos(dec) * cos(H)) / RAD;
    return { alt, H, half: acos(clamp((sin(-0.833 * RAD) - sin(f) * sin(dec)) / (cos(f) * cos(dec)), -1, 1)) };
  }
  // side：在左邊還是右邊。早上在左邊、傍晚在右邊；天黑以後換月亮，從左邊走到右邊
  function sun(date, city = BY.get("taipei")) {
    const { alt, H, half } = solar(date, city.lat, city.lon),
      T = 2 * Math.PI;
    const side = alt > -3 ? clamp(H / half, -1, 1) : clamp(((H > 0 ? H - half : H + T - half) / (T - 2 * half)) * 2 - 1, -1, 1);
    const phase = alt < -4 ? "night" : alt < 7 ? (H < 0 ? "dawn" : "dusk") : "day";
    const noon = date.getTime() - (H / T) * 864e5,
      half2 = (half / T) * 864e5;
    return { alt, side, phase, rise: new Date(noon - half2), set: new Date(noon + half2) };
  }

  // ---------- 存在這台裝置的設定 ----------
  let store = { get: () => null, set: () => {}, key: "weather", quiet: () => false };
  let mem = null;
  const read = () => {
    if (mem) return mem;
    let v = null;
    try {
      v = JSON.parse(store.get(store.key) || "null");
    } catch (_) {}
    v = v && typeof v === "object" && !Array.isArray(v) ? v : {};
    return (mem = { city: BY.has(v.city) ? v.city : "taipei", off: v.off === true, hand: v.hand && KINDS[v.hand.k] && typeof v.hand.d === "string" ? { d: v.hand.d, k: v.hand.k } : null, got: good(v.got) ? v.got : null });
  };
  const write = () => store.set(store.key, JSON.stringify(mem));
  const setup = (o) => {
    store = { ...store, ...o };
    mem = null;
  };
  const city = () => BY.get(read().city);
  const listeners = new Set();
  const on = (f) => (listeners.add(f), () => listeners.delete(f));
  const emit = () => listeners.forEach((f) => f());
  function setCity(id) {
    if (!BY.has(id) || read().city === id) return;
    mem.city = id;
    mem.got = null; // 別的縣市的天氣不能用
    fail = 0;
    write();
    emit();
    refresh(true);
  }
  function setOff(v) {
    read().off = Boolean(v);
    write();
    emit();
    if (!v) refresh(true);
  }
  // 窗外不一樣：自己改，只有今天算數。給空的就是照查到的
  function setHand(k, now = new Date()) {
    read().hand = KINDS[k] ? { d: dayKey(now), k } : null;
    write();
    emit();
  }
  const hand = (now = new Date()) => (read().hand && mem.hand.d === dayKey(now) ? mem.hand.k : "");

  // ---------- 去查 ----------
  const FRESH = 40 * 60e3; // 多久再查一次
  const HOURS = 72;
  const url = (c) =>
    `${API}?latitude=${c.lat}&longitude=${c.lon}&timezone=Asia%2FTaipei&forecast_days=3` +
    "&current=temperature_2m,apparent_temperature,weather_code,cloud_cover,precipitation,wind_speed_10m,wind_direction_10m" +
    "&hourly=temperature_2m,precipitation_probability,precipitation,weather_code,cloud_cover,wind_speed_10m,wind_direction_10m" +
    "&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max,uv_index_max";
  // 臺灣的時間 "2026-12-25T08:00" → 毫秒
  const ms = (t) => (typeof t === "string" ? Date.parse((/T\d\d:\d\d$/.test(t) ? t + ":00" : t) + "+08:00") : NaN);
  const good = (q) => Boolean(q) && BY.has(q.city) && num(q.at) && Array.isArray(q.h) && q.h.length === 7 && q.h.every((v) => Array.isArray(v)) && num(q.h0);
  // 收到的資料：只留用得到的，不對的不要
  function pack(j, c, at) {
    const n = j && j.current,
      h = j && j.hourly,
      d = j && j.daily;
    if (!n || !h || !Array.isArray(h.time)) return null;
    const t0 = ms(h.time[0]);
    if (!num(t0) || !num(n.temperature_2m) || !num(n.weather_code)) return null;
    const row = (k) => range(min(HOURS, h.time.length)).map((i) => (Array.isArray(h[k]) && num(h[k][i]) ? round(h[k][i] * 10) / 10 : null));
    const step = num(n.interval) && n.interval > 0 ? n.interval : 900;
    return {
      city: c.id,
      at,
      n: [ms(n.time) || at, n.temperature_2m, num(n.apparent_temperature) ? n.apparent_temperature : n.temperature_2m, n.weather_code, num(n.cloud_cover) ? n.cloud_cover : 50, num(n.precipitation) ? (n.precipitation * 3600) / step : 0, num(n.wind_speed_10m) ? n.wind_speed_10m : 5, num(n.wind_direction_10m) ? n.wind_direction_10m : 60],
      h0: t0,
      h: ["temperature_2m", "precipitation_probability", "precipitation", "weather_code", "cloud_cover", "wind_speed_10m", "wind_direction_10m"].map(row),
      d: range(3).map((i) => ["temperature_2m_max", "temperature_2m_min", "precipitation_probability_max", "uv_index_max"].map((k) => (d && Array.isArray(d[k]) && num(d[k][i]) ? d[k][i] : null))),
    };
  }
  const range = (n) => Array.from({ length: n }, (_, i) => i);
  let busy = null,
    fail = 0; // 上次查不到是什麼時候
  function refresh(force) {
    const p = read(),
      t = Date.now();
    if (p.off || store.quiet() || !g.fetch || (g.navigator && g.navigator.onLine === false)) return Promise.resolve(false);
    if (busy) return busy;
    if (!force && ((p.got && p.got.city === p.city && t - p.got.at < FRESH && t >= p.got.at) || (fail && t - fail < 4 * 60e3))) return Promise.resolve(true);
    const c = city(),
      stop = g.AbortController ? new g.AbortController() : null,
      timer = setTimeout(() => stop && stop.abort(), 9000);
    busy = g
      .fetch(url(c), { signal: stop ? stop.signal : undefined, credentials: "omit", referrerPolicy: "no-referrer" })
      .then((r) => (r.ok ? r.json() : Promise.reject(Error("HTTP " + r.status))))
      .then((j) => {
        const q = pack(j, c, Date.now());
        if (!q) throw Error("看不懂收到的天氣");
        if (read().city !== c.id) return false; // 查到一半換了縣市
        fail = 0;
        mem.got = q;
        write();
        emit();
        return true;
      })
      .catch(() => ((fail = Date.now()), emit(), false))
      .finally(() => {
        clearTimeout(timer);
        busy = null;
        if (read().city !== c.id) refresh(true);
      });
    return busy;
  }

  // ---------- 現在的天氣 ----------
  // from："live" 剛查到的、"hours" 之前查到的預報、"hand" 自己改的、"none" 沒有資料（畫成好天氣）
  function now(date = new Date()) {
    const p = read(),
      t = date.getTime(),
      q = !p.off && p.got && p.got.city === p.city ? p.got : null,
      i = q ? floor((t - q.h0) / 36e5) : -1,
      at = (k, d = null) => (q && i >= 0 && i < q.h[k].length && q.h[k][i] !== null ? q.h[k][i] : d);
    let v = null;
    if (q && abs(t - q.n[0]) < 75 * 60e3) v = { from: "live", t: q.n[1], feels: q.n[2], code: q.n[3], cloud: q.n[4], mm: q.n[5], wind: q.n[6], dir: q.n[7] };
    else if (q && at(3) !== null) v = { from: "hours", t: at(0), feels: at(0), code: at(3), cloud: at(4, 50), mm: at(2, 0), wind: at(5, 6), dir: at(6, 60) };
    if (v) {
      v.pop = at(1);
      v.wet = i > 0 && q.h[2][i - 1] !== null ? max(q.h[2][i - 1], (at(2, 0) || 0) * 0.5) : 0; // 剛剛下過雨：地上還是濕的
    }
    const k = hand(date);
    const c = v && (CODE[v.code] || CODE[2]);
    const base = v ? { ...v, kind: c[0], name: c[1] } : { from: "none", t: null, feels: null, code: null, cloud: 24, mm: 0, wind: 7, dir: 70, pop: null, wet: 0, kind: "sun", name: "晴天" };
    return k ? { ...base, from: "hand", real: v ? base : null, kind: k, name: KINDS[k].name } : base;
  }
  // 給畫面用的：太陽多高、雲多少、雨多大、風往哪邊吹（都是 0–1，方向 -1 往左、1 往右）
  function sky(date = new Date()) {
    const w = now(date),
      s = sun(date, city()),
      K = KINDS[w.kind],
      c = w.from === "hand" || w.code === null ? null : CODE[w.code] || CODE[2];
    const cloud = c ? clamp(w.cloud / 100, c[2], c[3]) : w.from === "none" ? 0.24 : K.cloud,
      rain = c ? (c[4] ? clamp(max(c[4], min(1, w.mm / 14)) * (w.mm < 0.05 ? 0.8 : 1)) : w.mm > 0.15 ? 0.18 : 0) : K.rain || 0,
      wind = clamp((w.wind || 0) / 46),
      east = sin((w.dir || 0) * RAD); // 看著南邊：左邊是東、右邊是西。東風往右吹
    return {
      alt: s.alt,
      side: s.side,
      cloud: rain > 0.1 ? max(cloud, 0.8) : cloud,
      rain,
      fog: c ? c[6] || 0 : K.fog || 0,
      snow: c ? c[5] || 0 : K.snow || 0,
      storm: c ? c[7] || 0 : K.storm || 0,
      wind: w.kind === "storm" ? max(wind, 0.5) : wind,
      dir: abs(east) < 0.35 ? (east < 0 ? -0.35 : 0.35) : east,
      from: w.dir,
      wet: rain > 0.1 ? 1 : clamp((w.wet || 0) / 1.2) * 0.8,
      cold: w.feels !== null && w.feels <= 14,
      pop: w.pop === null || w.pop === undefined ? undefined : `${round(w.pop)}%`,
      kind: w.kind,
      phase: s.phase,
    };
  }
  // 今天一整天：每個小時幾度、下雨的機會。沒有資料就是空的
  function day(date = new Date()) {
    const p = read(),
      q = !p.off && p.got && p.got.city === p.city ? p.got : null,
      s = sun(date, city());
    const out = { hours: [], hi: null, lo: null, rise: s.rise, set: s.set, at: q ? q.at : null };
    if (!q) return out;
    const d0 = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime(),
      i0 = round((d0 - q.h0) / 36e5);
    for (let h = 0; h < 24; h++) {
      const i = i0 + h;
      if (i < 0 || i >= q.h[0].length || q.h[0][i] === null) continue;
      out.hours.push({ h, t: q.h[0][i], pop: q.h[1][i], code: q.h[3][i], kind: (CODE[q.h[3][i]] || CODE[2])[0] });
    }
    if (out.hours.length < 24) return { ...out, hours: [] };
    const ts = out.hours.map((v) => v.t);
    out.hi = max(...ts);
    out.lo = min(...ts);
    return out;
  }
  // 一天的哪一段（天空的顏色）："dawn"、"day"、"dusk"、"night"
  const phase = (date = new Date()) => sun(date, city()).phase;

  L.Weather = { CITIES, KINDS, CODE, API, setup, prefs: () => ({ ...read() }), city, setCity, setOff, setHand, hand, refresh, failed: () => !busy && fail > 0, on, now, sky, day, sun, phase, url, pack };
})(typeof window !== "undefined" ? window : globalThis);
