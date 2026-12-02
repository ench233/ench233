// Generates self-hosted, CSP-safe dual-theme SVGs for ench233's GitHub Profile README:
// - wave-header-{light,dark}.svg & wave-footer-{light,dark}.svg
// - typing-{light,dark}.svg
// - stats-{light,dark}.svg & langs-{light,dark}.svg (borderless, GitHub-native canvas)
// - activity-graph-{light,dark}.svg (borderless 60-day smooth contribution curve)
// - badge-{site,org,loc}-{light,dark}.svg (crisp flat-square badges)
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

const LOGIN = "ench233";
const OUT_DIR = new URL("../assets/", import.meta.url);
mkdirSync(OUT_DIR, { recursive: true });

// Real aggregate languages strictly across @ench233's authored Necron-Dev repos (no private repo names exposed)
const TOP_LANGS = [
  { name: "Kotlin", pct: 32.1, color: "#A97BFF" },
  { name: "Rust", pct: 29.2, color: "#DEA584" },
  { name: "TypeScript", pct: 12.0, color: "#3178C6" },
  { name: "JavaScript", pct: 9.9, color: "#E5C83B" },
  { name: "Java", pct: 9.5, color: "#B07219" },
  { name: "Python", pct: 3.4, color: "#3572A5" },
  { name: "Dart", pct: 2.9, color: "#00B4AB" },
  { name: "C++", pct: 1.1, color: "#F34B7D" }
];

function loadCalendar(filePath) {
  const raw = readFileSync(filePath);
  const txt = (raw[0] === 0xff && raw[1] === 0xfe ? raw.toString("utf16le") : raw.toString("utf8")).replace(/^\uFEFF/, "");
  return JSON.parse(txt).data.user.contributionsCollection.contributionCalendar;
}

const utc = d => new Date(d + "T00:00:00Z");
const fmtNum = n => Math.round(n).toLocaleString("en-US");
const MON_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const fmtMD = d => { const t = utc(d); return `${MON_EN[t.getUTCMonth()]} ${t.getUTCDate()}`; };
const fmtShort = d => { const t = utc(d); return `${t.getUTCMonth() + 1}.${t.getUTCDate()}`; };

function themeOf(mode) {
  return mode === "dark" ? {
    title: "#bbabff",
    ink: "#e6edf3",
    mute: "#8b949e",
    sub: "#6e7681",
    accent: "#bbabff",
    cyan: "#56ccf2",
    grid: "rgba(230,237,243,0.09)",
    track: "rgba(230,237,243,0.10)",
    wave1: "#252042",
    wave2: "#4b3e91",
    wave3: "#6a58c8",
    badgeL: "#1f293d",
    badgeR: "#5e4cb8",
    badgeAlt: "#2b3d5c",
    badgeTxt: "#edf3ff"
  } : {
    title: "#6a58c8",
    ink: "#1f2328",
    mute: "#59636e",
    sub: "#8c959f",
    accent: "#6a58c8",
    cyan: "#0969da",
    grid: "rgba(31,35,40,0.08)",
    track: "rgba(31,35,40,0.08)",
    wave1: "#e6effc",
    wave2: "#cec6f2",
    wave3: "#7c6ad1",
    badgeL: "#1f2a44",
    badgeR: "#6a58c8",
    badgeAlt: "#455a80",
    badgeTxt: "#ffffff"
  };
}

function buildWaveSvg(mode, flip = false) {
  const t = themeOf(mode);
  const h = flip ? 68 : 88;
  const gTransform = flip ? `transform="translate(0 ${h}) scale(1 -1)"` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="896" height="${h}" viewBox="0 0 896 ${h}" preserveAspectRatio="none">
  <defs>
    <linearGradient id="wg" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${t.wave1}"/>
      <stop offset="52%" stop-color="${t.wave2}"/>
      <stop offset="100%" stop-color="${t.wave3}"/>
    </linearGradient>
    <linearGradient id="wg2" x1="100%" y1="0%" x2="0%" y2="0%">
      <stop offset="0%" stop-color="${t.wave2}" stop-opacity="0.48"/>
      <stop offset="100%" stop-color="${t.wave3}" stop-opacity="0.22"/>
    </linearGradient>
    <style>
      .w1{animation:drift1 14s ease-in-out infinite alternate}
      .w2{animation:drift2 19s ease-in-out infinite alternate}
      @keyframes drift1{0%{transform:translateX(0)}100%{transform:translateX(-48px)}}
      @keyframes drift2{0%{transform:translateX(-36px)}100%{transform:translateX(12px)}}
      @media (prefers-reduced-motion:reduce){.w1,.w2{animation:none}}
    </style>
  </defs>
  <g ${gTransform}>
    <path class="w2" d="M-60 0 H980 V44 C820 74 640 22 460 50 C280 78 120 26 -60 56 Z" fill="url(#wg2)"/>
    <path class="w1" d="M-40 0 H980 V32 C810 68 650 10 470 42 C290 72 130 14 -40 46 Z" fill="url(#wg)" opacity="0.9"/>
  </g>
</svg>
`;
}

function buildTypingSvg(mode) {
  const t = themeOf(mode);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="460" height="44" viewBox="0 0 460 44" role="img" aria-label="Hi, I'm ench ~☆">
  <defs>
    <clipPath id="reveal">
      <rect class="mask" x="88" y="0" width="286" height="44"/>
    </clipPath>
    <style>
      .txt{font-family:"Cascadia Mono","JetBrains Mono","SF Mono",ui-monospace,Consolas,monospace;font-size:23px;font-weight:700;fill:${t.title};letter-spacing:-.01em}
      .sub{fill:${t.ink}}
      .star{fill:${t.cyan}}
      .mask{animation:typeIn 2.2s steps(17,end) 1 both}
      .cur{fill:${t.title};animation:blink 1.05s step-end infinite}
      @keyframes typeIn{from{width:0}to{width:286px}}
      @keyframes blink{0%,49%{opacity:1}50%,100%{opacity:0}}
      @media (prefers-reduced-motion:reduce){.mask{animation:none;width:286px}.cur{animation:none}}
    </style>
  </defs>
  <g clip-path="url(#reveal)">
    <text x="230" y="30" text-anchor="middle" class="txt"><tspan class="sub">Hi, I'm </tspan>ench<tspan class="star"> ~☆</tspan></text>
  </g>
  <rect class="cur" x="345" y="10" width="2.5" height="23" rx="1"/>
</svg>
`;
}

function buildBadgeSvg(label, value, mode, alt = false) {
  const t = themeOf(mode);
  const lw = Math.round(label.length * 7.2 + 18);
  const vw = Math.round(value.length * 7.2 + 20);
  const w = lw + vw;
  const rFill = alt ? t.badgeAlt : t.badgeR;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="24" viewBox="0 0 ${w} 24" role="img" aria-label="${label}: ${value}">
  <style>.m{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Verdana,sans-serif;font-size:11px;fill:${t.badgeTxt}}</style>
  <rect width="${lw}" height="24" fill="${t.badgeL}"/>
  <rect x="${lw}" width="${vw}" height="24" fill="${rFill}"/>
  <text x="${lw / 2}" y="15.5" text-anchor="middle" class="m" font-weight="500">${label}</text>
  <text x="${lw + vw / 2}" y="15.5" text-anchor="middle" class="m" font-weight="700">${value}</text>
</svg>
`;
}

function buildStatsSvg(cal, mode) {
  const t = themeOf(mode);
  const days = cal.weeks.flatMap(w => w.contributionDays);
  const total = cal.totalContributions;
  const active = days.filter(d => d.contributionCount > 0).length;
  const best = days.reduce((m, d) => (d.contributionCount > m.contributionCount ? d : m), days[0]);
  let run = 0, streak = 0, streakEnd = 0;
  days.forEach((d, i) => { run = d.contributionCount ? run + 1 : 0; if (run > streak) { streak = run; streakEnd = i; } });
  const avg = active ? (total / active).toFixed(1) : "0";
  const pct = Math.min(1, active / 180);
  const r = 37, circ = +(2 * Math.PI * r).toFixed(2);
  const dashOffset = +(circ * (1 - pct)).toFixed(2);

  const rows = [
    { icon: "M8 1.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13ZM0 8a8 8 0 1 1 16 0A8 8 0 0 1 0 8Zm8.75-3.25a.75.75 0 0 0-1.5 0v3.5c0 .2.08.39.22.53l2 2a.75.75 0 1 0 1.06-1.06L8.75 7.94V4.75Z", label: "Contributions (1Y):", val: fmtNum(total) },
    { icon: "M4.75 0a.75.75 0 0 1 .75.75V2h5V.75a.75.75 0 0 1 1.5 0V2h1.25c.966 0 1.75.784 1.75 1.75v10.5A1.75 1.75 0 0 1 13.25 16H2.75A1.75 1.75 0 0 1 1 14.25V3.75C1 2.784 1.784 2 2.75 2H4V.75A.75.75 0 0 1 4.75 0ZM2.5 7.5v6.75c0 .138.112.25.25.25h10.5a.25.25 0 0 0 .25-.25V7.5Z", label: "Active Days:", val: `${active} / ${days.length}` },
    { icon: "M9.504.43a1.516 1.516 0 0 1 2.437 1.713L10.415 5.5h2.123c1.57 0 2.346 1.909 1.22 3.004l-7.34 7.142a1.249 1.249 0 0 1-.871.354h-.302a1.25 1.25 0 0 1-1.157-1.723L5.633 10.5H3.462c-1.57 0-2.346-1.909-1.22-3.004L9.503.429Z", label: "Best Single Day:", val: `${best.contributionCount} (${fmtMD(best.date)})` },
    { icon: "M7.998 1.5c.46 0 .88.24 1.11.64l4.5 7.79a1.28 1.28 0 0 1-1.11 1.92H3.5a1.28 1.28 0 0 1-1.11-1.92l4.5-7.79c.23-.4.65-.64 1.108-.64Z", label: "Longest Streak:", val: `${streak} days` },
    { icon: "M1.75 13.25V1.5a.75.75 0 0 0-1.5 0v12c0 .966.784 1.75 1.75 1.75h13.25a.75.75 0 0 0 0-1.5H2a.25.25 0 0 1-.25-.25Zm12.03-8.47a.75.75 0 0 0-1.06-1.06L9.5 6.94 7.78 5.22a.75.75 0 0 0-1.06 0l-3 3a.75.75 0 1 0 1.06 1.06l2.47-2.47 1.72 1.72a.75.75 0 0 0 1.06 0l3.75-3.75Z", label: "Active-Day Avg:", val: `${avg} / day` }
  ];

  const rowsSvg = rows.map((row, idx) => {
    const y = 44 + idx * 23;
    return `
  <g transform="translate(2 ${y})">
    <svg x="0" y="-12" width="14" height="14" viewBox="0 0 16 16"><path fill="${t.accent}" d="${row.icon}"/></svg>
    <text x="22" y="0" class="lbl">${row.label}</text>
    <text x="208" y="0" class="val">${row.val}</text>
  </g>`;
  }).join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="520" height="152" viewBox="0 0 520 152" role="img" aria-label="ench233 GitHub Stats">
  <style>
    .hdr{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Ubuntu,sans-serif;font-size:17px;font-weight:700;fill:${t.title}}
    .lbl{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Ubuntu,sans-serif;font-size:13px;font-weight:600;fill:${t.ink}}
    .val{font-family:"Cascadia Mono","SF Mono",ui-monospace,Consolas,monospace;font-size:13px;font-weight:700;fill:${t.ink}}
    .ring-t{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;font-size:21px;font-weight:800;fill:${t.ink}}
    .ring-s{font-family:ui-monospace,"SF Mono",Consolas,monospace;font-size:10px;font-weight:600;fill:${t.mute}}
    .arc{stroke-dasharray:${circ};stroke-dashoffset:${dashOffset};transform:rotate(-90deg);transform-origin:444px 82px;animation:drawArc 1.3s ease-out both}
    @keyframes drawArc{from{stroke-dashoffset:${circ}}to{stroke-dashoffset:${dashOffset}}}
    @media (prefers-reduced-motion:reduce){.arc{animation:none}}
  </style>
  <text x="2" y="18" class="hdr">ench233's GitHub Stats</text>
  ${rowsSvg}
  <circle cx="444" cy="82" r="${r}" fill="none" stroke="${t.track}" stroke-width="5.5"/>
  <circle class="arc" cx="444" cy="82" r="${r}" fill="none" stroke="${t.accent}" stroke-width="5.5" stroke-linecap="round"/>
  <text x="444" y="84" text-anchor="middle" class="ring-t">A+</text>
  <text x="444" y="100" text-anchor="middle" class="ring-s">${fmtNum(total)} / 1Y</text>
</svg>
`;
}

function buildLangsSvg(mode) {
  const t = themeOf(mode);
  const barX = 2, barY = 32, barW = 496, barH = 9;
  let curX = barX;
  const segs = TOP_LANGS.map(l => {
    const w = +(barW * (l.pct / 100)).toFixed(2);
    const rect = `<rect x="${curX.toFixed(2)}" y="${barY}" width="${(w + 0.4).toFixed(2)}" height="${barH}" fill="${l.color}"/>`;
    curX += w;
    return rect;
  }).join("");

  const legend = TOP_LANGS.map((l, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = 4 + col * 246;
    const y = 63 + row * 21;
    return `<circle cx="${x + 4}" cy="${y - 4}" r="4.5" fill="${l.color}"/>
  <text x="${x + 15}" y="${y}" class="l">${l.name} <tspan class="p">${l.pct.toFixed(1)}%</tspan></text>`;
  }).join("\n  ");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="520" height="138" viewBox="0 0 520 138" role="img" aria-label="Most Used Languages">
  <defs>
    <clipPath id="barClip"><rect x="${barX}" y="${barY}" width="${barW}" height="${barH}" rx="4.5"/></clipPath>
    <style>
      .hdr{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Ubuntu,sans-serif;font-size:17px;font-weight:700;fill:${t.title}}
      .l{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Ubuntu,sans-serif;font-size:12.5px;font-weight:600;fill:${t.ink}}
      .p{font-family:ui-monospace,"SF Mono",Consolas,monospace;font-size:12px;font-weight:500;fill:${t.mute}}
    </style>
  </defs>
  <text x="2" y="18" class="hdr">Most Used Languages</text>
  <g clip-path="url(#barClip)">${segs}</g>
  ${legend}
</svg>
`;
}

function smoothPath(pts) {
  let d = `M ${pts[0].x.toFixed(2)} ${pts[0].y.toFixed(2)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = Math.min(182, Math.max(44, p1.y + (p2.y - p0.y) / 6));
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = Math.min(182, Math.max(44, p2.y - (p3.y - p1.y) / 6));
    d += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }
  return d;
}

function buildActivityGraphSvg(cal, mode) {
  const t = themeOf(mode);
  const allDays = cal.weeks.flatMap(w => w.contributionDays);
  const recent = allDays.slice(-60);
  const maxN = Math.max(1, ...recent.map(d => d.contributionCount));
  const yMax = Math.ceil(maxN / 20) * 20; // 80

  const L = 30, R = 884, T = 44, B = 182, H = B - T;
  const pts = recent.map((d, i) => ({
    x: L + (i / (recent.length - 1)) * (R - L),
    y: B - (d.contributionCount / yMax) * H,
    n: d.contributionCount,
    date: d.date
  }));

  const lineD = smoothPath(pts);
  const areaD = `${lineD} L ${pts.at(-1).x.toFixed(2)} ${B} L ${pts[0].x.toFixed(2)} ${B} Z`;
  const peak = pts.reduce((m, p) => (p.n > m.n ? p : m), pts[0]);

  const yTicks = [0, 20, 40, 60, 80].map(v => {
    const y = +(B - (v / yMax) * H).toFixed(2);
    return `<line x1="${L}" y1="${y}" x2="${R}" y2="${y}" stroke="${t.grid}" stroke-width="1"/>
  <text x="${L - 8}" y="${y + 3.5}" text-anchor="end" class="ax">${v}</text>`;
  }).join("\n  ");

  const xTicks = recent.map((d, i) => ({ d, i })).filter(({ i }) => i % 7 === 0 || i === recent.length - 1).map(({ d, i }) => {
    const x = +(L + (i / (recent.length - 1)) * (R - L)).toFixed(2);
    return `<text x="${x}" y="${B + 18}" text-anchor="middle" class="ax">${fmtShort(d.date)}</text>`;
  }).join("\n  ");

  const dots = pts.filter(p => p.n > 0).map(p => {
    const isPeak = p === peak;
    if (isPeak) {
      return `<circle cx="${p.x.toFixed(2)}" cy="${p.y.toFixed(2)}" r="4.5" fill="${t.cyan}" stroke="${t.title}" stroke-width="2"/>
  <text x="${(p.x + 9).toFixed(2)}" y="${(p.y + 3).toFixed(2)}" class="pk">${p.n} · ${fmtShort(p.date)}</text>`;
    }
    return `<circle cx="${p.x.toFixed(2)}" cy="${p.y.toFixed(2)}" r="2.6" fill="${t.title}"/>`;
  }).join("\n  ");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="896" height="214" viewBox="0 0 896 214" role="img" aria-label="60-Day Contribution Activity Graph">
  <defs>
    <linearGradient id="agLine" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${t.accent}"/>
      <stop offset="55%" stop-color="${t.cyan}"/>
      <stop offset="100%" stop-color="${t.accent}"/>
    </linearGradient>
    <linearGradient id="agFill" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="${t.accent}" stop-opacity="0.26"/>
      <stop offset="100%" stop-color="${t.accent}" stop-opacity="0"/>
    </linearGradient>
    <style>
      .hdr{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Ubuntu,sans-serif;font-size:16px;font-weight:700;fill:${t.title}}
      .sub{font-family:ui-monospace,"SF Mono",Consolas,monospace;font-size:11px;font-weight:500;fill:${t.mute}}
      .ax{font-family:ui-monospace,"SF Mono",Consolas,monospace;font-size:10.5px;fill:${t.mute}}
      .pk{font-family:ui-monospace,"SF Mono",Consolas,monospace;font-size:11px;font-weight:700;fill:${t.title}}
    </style>
  </defs>
  <text x="2" y="22" class="hdr">Contribution Activity</text>
  <text x="${R}" y="22" text-anchor="end" class="sub">Last 60 Days · ${fmtMD(recent[0].date)} – ${fmtMD(recent.at(-1).date)}</text>
  ${yTicks}
  <path d="${areaD}" fill="url(#agFill)"/>
  <path d="${lineD}" fill="none" stroke="url(#agLine)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
  ${dots}
  ${xTicks}
</svg>
`;
}

async function fetchCalendarLive(token) {
  const query = `query($login: String!) {
    user(login: $login) {
      contributionsCollection {
        contributionCalendar {
          totalContributions
          weeks { contributionDays { date contributionCount contributionLevel } }
        }
      }
    }
  }`;
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "User-Agent": "ench233-profile-builder"
    },
    body: JSON.stringify({ query, variables: { login: LOGIN } })
  });
  if (!res.ok) throw new Error(`GitHub GraphQL failed: ${res.status}`);
  const data = await res.json();
  if (data.errors) throw new Error(JSON.stringify(data.errors));
  return data.data.user.contributionsCollection.contributionCalendar;
}

const snapPath = process.argv[2];
const cal = snapPath
  ? loadCalendar(snapPath)
  : process.env.GH_STATS_TOKEN
    ? await fetchCalendarLive(process.env.GH_STATS_TOKEN)
    : loadCalendar("C:/Users/ench/.gemini/antigravity/brain/28e1d01b-4632-4db0-a777-f9a2c5e8a603/scratch/gh_profile.json");

for (const mode of ["light", "dark"]) {
  writeFileSync(new URL(`wave-header-${mode}.svg`, OUT_DIR), buildWaveSvg(mode, false), "utf8");
  writeFileSync(new URL(`wave-footer-${mode}.svg`, OUT_DIR), buildWaveSvg(mode, true), "utf8");
  writeFileSync(new URL(`typing-${mode}.svg`, OUT_DIR), buildTypingSvg(mode), "utf8");
  writeFileSync(new URL(`badge-site-${mode}.svg`, OUT_DIR), buildBadgeSvg("Website", "enchnya.com", mode, false), "utf8");
  writeFileSync(new URL(`badge-org-${mode}.svg`, OUT_DIR), buildBadgeSvg("Org", "Necron-Dev", mode, true), "utf8");
  writeFileSync(new URL(`badge-loc-${mode}.svg`, OUT_DIR), buildBadgeSvg("Location", "Beijing", mode, true), "utf8");
  writeFileSync(new URL(`stats-${mode}.svg`, OUT_DIR), buildStatsSvg(cal, mode), "utf8");
  writeFileSync(new URL(`langs-${mode}.svg`, OUT_DIR), buildLangsSvg(mode), "utf8");
  writeFileSync(new URL(`activity-graph-${mode}.svg`, OUT_DIR), buildActivityGraphSvg(cal, mode), "utf8");
}

console.log("Generated complete classic dual-theme SVG suite:", cal.totalContributions, "contributions");
