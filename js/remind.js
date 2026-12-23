(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 每日提醒（2026-12-23）：做一個行事曆檔（.ics），加進 iPad、手機或電腦的行事曆，時間到就會提醒。
  // 不需要伺服器、不需要帳號；App 沒開也會響。
  const DAYS = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];
  const pad = (n) => String(n).padStart(2, "0");
  // 行事曆檔的特殊字要加反斜線；一行太長要折行（一行最多 75 個位元組）
  const esc = (s) => String(s).replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/([,;])/g, "\\$1");
  function fold(line) {
    const out = [];
    let cur = "",
      n = 0;
    for (const c of line) {
      const b = unescape(encodeURIComponent(c)).length;
      if (n + b > (out.length ? 74 : 75)) {
        out.push(cur);
        cur = "";
        n = 0;
      }
      cur += c;
      n += b;
    }
    out.push(cur);
    return out.join("\r\n ");
  }
  // o：{ time: "19:00", days: [1,2,3,4,5]（0 是星期日）, title, note, url, minutes, id, now }
  function ics(o) {
    const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(o.time || "");
    if (!m) throw Error("時間不對");
    const days = Array.from(new Set(o.days || [])).filter((d) => Number.isInteger(d) && d >= 0 && d <= 6).sort();
    if (!days.length) throw Error("至少選一天");
    const now = o.now || new Date();
    // 第一次：今天或之後第一個選到的日子
    const first = new Date(now.getFullYear(), now.getMonth(), now.getDate(), Number(m[1]), Number(m[2]));
    for (let i = 0; i < 8 && (!days.includes(first.getDay()) || first <= now); i++) first.setDate(first.getDate() + 1);
    const local = (d) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
    const end = new Date(first.getTime() + (o.minutes || 15) * 60000);
    const utc = now.toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
    const rule = days.length === 7 ? "FREQ=DAILY" : `FREQ=WEEKLY;BYDAY=${days.map((d) => DAYS[d]).join(",")}`;
    const lines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Learning Studio//Daily//ZH-TW",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH",
      "BEGIN:VEVENT",
      `UID:learning-studio-${o.id || "daily"}@local`,
      `DTSTAMP:${utc}`,
      `SEQUENCE:${Math.floor(now.getTime() / 60000) % 1000000000}`,
      // 不寫時區：照裝置當地的時間響
      `DTSTART:${local(first)}`,
      `DTEND:${local(end)}`,
      `RRULE:${rule}`,
      `SUMMARY:${esc(o.title)}`,
    ];
    if (o.note) lines.push(`DESCRIPTION:${esc(o.note)}`);
    if (o.url) lines.push(`URL:${o.url}`);
    lines.push("TRANSP:TRANSPARENT", "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${esc(o.title)}`, "TRIGGER:PT0M", "END:VALARM", "END:VEVENT", "END:VCALENDAR");
    return lines.map(fold).join("\r\n") + "\r\n";
  }
  const dayText = (days) => {
    const s = days.slice().sort().join("");
    return s === "0123456" ? "每天" : s === "12345" ? "星期一到五" : s === "06" ? "週末" : "星期" + days.slice().sort((a, b) => (a || 7) - (b || 7)).map((d) => "日一二三四五六"[d]).join("、");
  };
  L.Remind = { ics, dayText };
})(typeof window !== "undefined" ? window : globalThis);
