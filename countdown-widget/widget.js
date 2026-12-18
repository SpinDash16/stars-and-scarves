// Countdown to the 6-month mark: from Fri, Dec 18, 2026 to Fri, Jun 18, 2027. It comes once: the years are fixed.
const START = [2026, 12, 18], TARGET = [2027, 6, 18];
const MILESTONES = [["Month 1", [2027, 1, 18]], ["Month 2", [2027, 2, 18]], ["Halfway", [2027, 3, 18]], ["Month 4", [2027, 4, 18]], ["Month 5", [2027, 5, 18]], ["The day", [2027, 6, 18]]];

const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o });
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    hero: (label, value, font = 34, o = {}) => VStack({ align: "leading", spacing: 2 }, t(label, 15, "regular", { color: gray }), t(value, font, "bold", { contentTransition: "numericText", accentable: true, ...o })),
    box: (o, ...kids) => VStack({ align: "leading", spacing: 6, padding: 12, background: well, cornerRadius: 16, ...o }, kids),
    root: { containerBackground: { linear: [ground, ground] }, tint: accent, color: ink, lineGap: 3, padding: 4, ...FULL } }; };
const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const dayOf = (when, zone) => {
  if (typeof when === "string" && /^\d{4}-\d{2}-\d{2}([T ][\d:.]+)?$/.test(when)) return dayAt(+when.slice(0, 4), +when.slice(5, 7), +when.slice(8, 10));
  if (typeof when === "number" && Math.abs(when) < 1e7) return when;
  const date = new Date(typeof when === "number" && when >= 1e9 && when < 4e9 ? when * 1000 : when ?? NaN), p = {};
  if (isNaN(date)) return NaN;
  for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date)) p[type] = +value;
  return dayAt(p.year, p.month, p.day);
};
const partsOf = day => { const d = new Date(day * DAY); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, n: d.getUTCDate(), weekday: d.getUTCDay() }; };
const sayDay = (day, locale, options = { weekday: "short", month: "short", day: "numeric" }) => formatOf(locale, { ...options, timeZone: "UTC" }).format(new Date(day * DAY));
const sayIn = n => (n === 0 ? "today" : n === 1 ? "tomorrow" : n === -1 ? "yesterday" : n > 0 ? "in " + n + " days" : -n + " days ago");
const count = (n, one, many = one + "s") => n + " " + (+n === 1 ? one : many);
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });
const share = (part, whole) => (!(whole > 0) || !(part > 0) ? 0 : part >= whole ? 100 : Math.min(Math.max(Math.round(part / whole * 100), 1), 99));

const P = (light, dark) => ({ light, dark }), LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const S = system({ accent: P("#4F46E5", "#818CF8") });
const { t, second, hero, box, root: base, accent: TINT, ink: INK, muted: MUTED } = S;
const TRACK = { color: INK, opacity: 0.15 };

// All the numbers of 1 moment.
const facts = ctx => {
  const start = dayAt(...START), end = dayAt(...TARGET), today = dayOf(ctx.now, ctx.timeZone), total = end - start;
  const left = end - today, gone = Math.min(Math.max(today - start, 0), total);
  let weekends = 0; for (let d = today + 1; d <= end; d++) { const w = partsOf(d).weekday; if (w === 0 || w === 6) weekends++; }
  const endMs = new Date(TARGET[0], TARGET[1] - 1, TARGET[2]).getTime();
  return { start, end, today, total, left, gone, pct: share(gone, total), weekends, weekdays: Math.max(left, 0) - weekends, endMs,
    weeksDone: Math.floor(gone / 7), weeks: Math.ceil(total / 7) };
};
const heroOf = (k, ctx, font = 34) => k.left > 0 ? hero("Until " + sayDay(k.end, ctx.locale, { month: "short", day: "numeric" }), count(k.left, "day"), font, { minScale: 0.8 })
  : k.left === 0 ? hero(sayDay(k.end, ctx.locale, { month: "short", day: "numeric" }), "Today", font) : hero("6 months came", count(-k.left, "day") + " ago", font === 48 ? 34 : 28, { minScale: 0.8 });
// The quiet line under the hero: the date, the hours on the last day, or that it is over.
const lineOf = (k, ctx, font = 15) => k.left === 1 ? HStack({ spacing: 4 }, second("Ends in", font, { fixedSize: true }), Text({ date: k.endMs, style: "timer" }, { font, color: S.gray, monospacedDigit: true, lineLimit: 1 }))
  : second(k.left < 0 ? "Was " + sayDay(k.end, ctx.locale) : sayDay(k.end, ctx.locale, { weekday: "short", month: "short", day: "numeric", year: "numeric" }), font);
const bar = (k, w) => ZStack({ align: "leading", width: w, height: 8, clip: "capsule" }, Capsule({ fill: TRACK }), Rectangle({ fill: TINT, width: Math.max(k.gone / k.total * w, 0.01) }));
const dotsH = (w, columns, rows) => Math.floor(w / (columns + (columns - 1) * 0.3) * (rows + (rows - 1) * 0.3));
const weeksDots = (k, w, columns) => Dots({ data: Array.from({ length: k.weeks }, (_, i) => (i < k.weeksDone ? 1 : 0)), columns, gap: 0.3, shape: "rounded", color: TINT, today: k.left >= 0 ? Math.min(k.weeksDone, k.weeks - 1) : undefined, width: w, height: dotsH(w, columns, Math.ceil(k.weeks / columns)), label: k.weeksDone + " of " + k.weeks + " weeks done" });
const doneLine = (k, font = 15, short = false) => second(k.left < 0 ? (short ? "All done" : "All " + k.weeks + " weeks done") : k.pct + (short ? "% done" : "% of the wait done"), font);
const rowOf = (k, ctx, h) => ([name, when]) => { const d = dayAt(...when), n = d - k.today, past = n < 0;
  return HStack({ spacing: 8, height: h, maxWidth: "infinity" },
    Icon(past ? "check-circle" : "circle", { font: 17, style: past ? "fill" : "regular", color: past ? TINT : MUTED, label: (past ? "Passed, " : "Ahead, ") + name }),
    t(name, 15, "semibold", { ...LEFT, color: past ? S.gray : INK }),
    second(sayDay(d, ctx.locale, { month: "short", day: "numeric" }) + " · " + (past ? "done" : sayIn(n)), 15, { fixedSize: true })); };
const milestones = (k, ctx, h) => List({ id: "marks", spacing: 0 }, Header({ height: 32 }, t("Milestones", 17, "semibold", { ...LEFT, minScale: 0.8 })), MILESTONES.map(rowOf(k, ctx, h)));

widget = {
  layout: 2,
  initialState: {}, refreshMinutes: 720,
  timeline(ctx) { return midnights(ctx.now); },
  render(ctx) {
    const f = ctx.family, k = facts(ctx), W = ctx.width - 40, root = { ...base, align: "leading", spacing: 0 };
    if (f === "small") return VStack(root, heroOf(k, ctx, k.left > 99 ? 28 : 34), Spacer({ minLength: 4 }), lineOf(k, ctx, 13), Spacer({ minLength: 8, maxHeight: 12 }), bar(k, W), Spacer({ minLength: 4, maxHeight: 6 }), doneLine(k, 13, true));
    if (f === "medium") { const right = W - 150 - 16;
      return HStack({ ...root, align: "top", spacing: 16 },
        VStack({ align: "leading", spacing: 0, width: 150, maxHeight: "infinity" }, heroOf(k, ctx), Spacer({ minLength: 4 }), lineOf(k, ctx, 13)),
        VStack({ align: "leading", spacing: 6, width: right, maxHeight: "infinity", frameAlign: "topLeading" }, second("Weeks", 13), weeksDots(k, right, 9), Spacer({ minLength: 0 }), doneLine(k, 13))); }
    const head = HStack({ align: "top", spacing: 8 }, heroOf(k, ctx), Spacer({ minLength: 0 }), VStack({ align: "trailing", spacing: 6 }, lineOf(k, ctx), doneLine(k)));
    const weeks = VStack({ align: "leading", spacing: 6 }, t("26 weeks", 15, "semibold"), weeksDots(k, W, 13));
    if (f === "large") return VStack({ ...root, spacing: 12 }, head, bar(k, W), milestones(k, ctx, (ctx.height - 40 - 60 - 12 - 8 - 12 - 32) / 6));
    const fact = (value, label) => VStack({ align: "leading", spacing: 6, maxWidth: "infinity", frameAlign: "leading" }, t(value, 15, "semibold", { contentTransition: "numericText" }), second(label, 13));
    const split = box({ spacing: 0, padding: 12, margin: { horizontal: -4, bottom: -4 } }, HStack({ spacing: 8 }, fact(String(Math.max(k.left, 0)), "days left"), fact(String(Math.max(k.weekdays, 0)), "weekdays"), fact(String(k.weekends), "weekend days")));
    if (f === "extraWide") { const col = (ctx.width - 40 - 32) / 2;
      return HStack({ ...root, align: "top", spacing: 32 },
        VStack({ align: "leading", spacing: 16, width: col, maxHeight: "infinity" }, head, VStack({ align: "leading", spacing: 6 }, t("26 weeks", 15, "semibold"), weeksDots(k, col, 13)), Spacer({ minLength: 0 }), split),
        VStack({ align: "leading", spacing: 0, width: col, maxHeight: "infinity" }, milestones(k, ctx, (ctx.height - 40 - 32) / 6))); }
    return VStack({ ...root, spacing: 16 }, head, weeks, milestones(k, ctx, 40), split);
  },
  extraWide: ctx => widget.render(ctx),
  lockScreen: {
    circular: ctx => { const k = facts(ctx); return Gauge({ value: k.gone, min: 0, max: k.total, valueLabel: String(Math.max(k.left, 0)), label: "Days", style: "circularCapacity" }); },
    rectangular: ctx => { const k = facts(ctx);
      return VStack({ align: "leading", spacing: 0, maxWidth: "infinity", frameAlign: "leading" },
        Text("6-month mark", { font: 15, weight: "semibold", lineLimit: 1 }),
        Text(k.left > 0 ? count(k.left, "day") + " left" : k.left === 0 ? "Today" : count(-k.left, "day") + " ago", { font: 15, lineLimit: 1, minScale: 0.6 }),
        Progress({ value: k.gone, total: k.total })); },
    inline: ctx => { const k = facts(ctx); return Text(k.left > 0 ? count(k.left, "day") + " to Jun 18" : k.left === 0 ? "Jun 18 is today" : "Jun 18 has passed"); },
  },
};
