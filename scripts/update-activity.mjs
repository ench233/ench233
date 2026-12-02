// Generates pure-vector animated Activity SVGs (light & dark) + link pill SVGs
// 100% CSP-safe on GitHub (no external fonts, no <image>, pure SVG + inline CSS keyframes)
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";

const LOGIN = "ench233";
const OUT_DIR = new URL("../assets/", import.meta.url);
mkdirSync(OUT_DIR, { recursive: true });

function loadCalendarFromSnapshot(filePath) {
  const raw = readFileSync(filePath);
  const txt = (raw[0] === 0xff && raw[1] === 0xfe ? raw.toString("utf16le") : raw.toString("utf8")).replace(/^\uFEFF/, "");
  const json = JSON.parse(txt);
  return json.data.user.contributionsCollection.contributionCalendar;
}

async function fetchCalendarLive(token) {
  const query = `query($login: String!) {
    user(login: $login) {
      contributionsCollection {
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              date
              contributionCount
              contributionLevel
            }
          }
        }
      }
    }
  }`;
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${token}`,
      "Content-Type": "application/json",
      "User-Agent": "ench233-profile-updater"
    },
    body: JSON.stringify({ query, variables: { login: LOGIN } })
  });
  if (!res.ok) throw new Error(`GitHub GraphQL failed: ${res.status}`);
  const data = await res.json();
  if (data.errors) throw new Error(JSON.stringify(data.errors));
  return data.data.user.contributionsCollection.contributionCalendar;
}

const lvMap = { NONE: 0, FIRST_QUARTILE: 1, SECOND_QUARTILE: 2, THIRD_QUARTILE: 3, FOURTH_QUARTILE: 4 };
const utc = d => new Date(d + "T00:00:00Z");
const fmtNum = n => Math.round(n).toLocaleString("en-US");
const fmtDot = d => d.replace(/-/g, ".");
const fmtMD = d => { const t = utc(d); return `${t.getUTCMonth() + 1}.${t.getUTCDate()}`; };
const fullFmt = new Intl.DateTimeFormat("zh-CN", { dateStyle: "long", timeZone: "UTC" });
const wkFmt = new Intl.DateTimeFormat("zh-CN", { weekday: "short", timeZone: "UTC" });

function buildActivitySvg(cal, mode) {
  const isDark = mode === "dark";
  const c = isDark ? {
    bg: "#0d1526",
    bg2: "#1a2944",
    border: "rgba(237,243,255,0.16)",
    panelBg: "#121e35",
    panelBorder: "rgba(237,243,255,0.20)",
    panelHi: "rgba(237,243,255,0.12)",
    ink: "#edf3ff",
    mute: "#aebfdf",
    accent: "#bdadeb",
    value: "#dfd4ff",
    ruleSub: "rgba(237,243,255,0.28)",
    shapeFill: "rgba(189,173,235,0.09)",
    shapeStroke: "rgba(189,173,235,0.18)"
  } : {
    bg: "#1f2a44",
    bg2: "#2d3b5c",
    border: "rgba(233,240,251,0.18)",
    panelBg: "#253352",
    panelBorder: "rgba(233,240,251,0.24)",
    panelHi: "rgba(233,240,251,0.14)",
    ink: "#e9f0fb",
    mute: "#a9b9d8",
    accent: "#c6bfea",
    value: "#ddd8f3",
    ruleSub: "rgba(233,240,251,0.30)",
    shapeFill: "rgba(198,191,234,0.10)",
    shapeStroke: "rgba(198,191,234,0.20)"
  };

  const levelFill = ["#2f3e60", "#4d6aa3", "#7f9fdc", "#b9b0ee", "#f1edff"];
  const days = cal.weeks.flatMap(w => w.contributionDays).map(d => [d.date, d.contributionCount, lvMap[d.contributionLevel] ?? 0]);
  const total = cal.totalContributions;
  const active = days.filter(d => d[1] > 0).length;
  const bestIdx = days.reduce((m, d, i) => (d[1] > days[m][1] ? i : m), 0);
  let run = 0, streak = 0, streakEnd = 0;
  days.forEach(([, n], i) => { run = n ? run + 1 : 0; if (run > streak) { streak = run; streakEnd = i; } });
  const sum = days.reduce((s, d) => s + d[1], 0);
  const avg = active ? (sum / active).toFixed(1) : "0";
  const latest = days.at(-1);
  const latestDate = utc(latest[0]);
  const latestText = `${fullFmt.format(latestDate)} ${wkFmt.format(latestDate)} · ${latest[1] ? `${latest[1]} 次贡献` : "无贡献"}`;
  const rangeText = `${fmtDot(days[0][0])} – ${fmtDot(latest[0])}`;
  const streakRange = streak ? `天最长连续 · ${fmtMD(days[streakEnd - streak + 1][0])} – ${fmtMD(days[streakEnd][0])}` : "天最长连续";

  // Grid geometry inside panel: panel x=32..864 (w=832), symmetric 18px inner margin
  const weeks = cal.weeks;
  const weeksN = weeks.length;
  const gridLeft = 74;
  const gridTop = 228;
  const cell = 11.5;
  const gap = 3.12;
  const step = cell + gap;

  const monthsSvg = [];
  const cellsSvg = [];
  let prevMonth = -1;
  const monthMarks = [];

  weeks.forEach((wk, wi) => {
    wk.contributionDays.forEach(day => {
      const dt = utc(day.date);
      const dow = dt.getUTCDay();
      const lv = lvMap[day.contributionLevel] ?? 0;
      const x = +(gridLeft + wi * step).toFixed(2);
      const y = +(gridTop + dow * step).toFixed(2);

      if ((wi === 0 && dow === dt.getUTCDay() && prevMonth === -1) || dt.getUTCDate() === 1) {
        const m = dt.getUTCMonth() + 1;
        if (m !== prevMonth) {
          monthMarks.push({ wi, label: `${m}月` });
          prevMonth = m;
        }
      }

      if (lv === 4) {
        cellsSvg.push(
          `<rect class="l4" x="${x}" y="${y}" width="${cell}" height="${cell}" rx="2.8" fill="${levelFill[4]}" filter="url(#starGlow)"/>`
        );
      } else if (lv === 0) {
        cellsSvg.push(
          `<rect x="${x}" y="${y}" width="${cell}" height="${cell}" rx="2.8" fill="${levelFill[0]}" stroke="rgba(233,240,251,0.08)" stroke-width="0.7"/>`
        );
      } else {
        cellsSvg.push(
          `<rect x="${x}" y="${y}" width="${cell}" height="${cell}" rx="2.8" fill="${levelFill[lv]}"/>`
        );
      }
    });
  });

  monthMarks.forEach((m, idx) => {
    const nextW = monthMarks[idx + 1]?.wi ?? weeksN;
    if (nextW - m.wi < 3) return;
    const x = +(gridLeft + m.wi * step).toFixed(2);
    monthsSvg.push(`<text x="${x}" y="218" class="mono-lbl">${m.label}</text>`);
  });

  const weekdaysSvg = [[1, "一"], [3, "三"], [5, "五"]].map(([dow, lbl]) => {
    const y = +(gridTop + dow * step + cell * 0.78).toFixed(2);
    return `<text x="50" y="${y}" class="mono-lbl">${lbl}</text>`;
  }).join("");

  const legendBoxes = levelFill.map((fill, idx) => {
    const x = 744 + idx * 17;
    const extra = idx === 0
      ? ` stroke="rgba(233,240,251,0.14)" stroke-width="0.8"`
      : idx === 4 ? ` filter="url(#starGlow)"` : "";
    return `<rect x="${x}" y="339.5" width="11.5" height="11.5" rx="3" fill="${fill}"${extra}/>`;
  }).join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="896" height="392" viewBox="0 0 896 392" role="img" aria-label="GitHub 贡献统计：过去一年共 ${fmtNum(total)} 次贡献">
  <defs>
    <clipPath id="cardClip"><rect width="896" height="392" rx="22"/></clipPath>
    <filter id="starGlow" x="-45%" y="-45%" width="190%" height="190%">
      <feGaussianBlur stdDeviation="2.4" result="b"/>
      <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
    <linearGradient id="shapeGrad" x1="0%" y1="0%" x2="100%" y2="80%">
      <stop offset="0%" stop-color="${c.accent}" stop-opacity="0.14"/>
      <stop offset="100%" stop-color="${c.accent}" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="panelTopHi" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${c.panelHi}" stop-opacity="0.3"/>
      <stop offset="50%" stop-color="${c.panelHi}" stop-opacity="1"/>
      <stop offset="100%" stop-color="${c.panelHi}" stop-opacity="0.3"/>
    </linearGradient>
    <style>
      .sans{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","HarmonyOS Sans SC","Microsoft YaHei",sans-serif}
      .disp{font-family:"Avenir Next","SF Pro Display",-apple-system,"Segoe UI","Helvetica Neue",Arial,sans-serif;font-weight:800;letter-spacing:-.04em}
      .mono{font-family:ui-monospace,"SF Mono","Cascadia Mono",Menlo,Consolas,monospace}
      .kicker{font-size:12px;font-weight:700;letter-spacing:.08em;fill:${c.accent}}
      .pill-txt{font-size:11.5px;font-weight:600;fill:${c.mute}}
      .main-num{font-size:74px;fill:${c.value}}
      .sub-num{font-size:32px;fill:${c.ink}}
      .lbl{font-size:12.5px;font-weight:500;fill:${c.mute}}
      .mono-lbl{font-family:ui-monospace,"SF Mono","Cascadia Mono",Menlo,Consolas,monospace;font-size:10.5px;font-weight:600;fill:${c.mute}}
      .detail{font-size:12.5px;font-weight:600;fill:${c.ink}}
      .leg-lbl{font-size:11px;font-weight:500;fill:${c.mute}}
      .l4{animation:starPulse 3.6s ease-in-out infinite}
      @keyframes starPulse{0%,100%{opacity:1}50%{opacity:.74}}
      @media (prefers-reduced-motion:reduce){.l4{animation:none}}
    </style>
  </defs>

  <g clip-path="url(#cardClip)">
    <rect width="896" height="392" fill="${c.bg}"/>
    <circle cx="52" cy="36" r="218" fill="${c.bg2}" opacity="0.56"/>
    <g transform="translate(606 16) rotate(-11)">
      <path d="M56 0 H248 V54 C248 84 224 108 194 108 H0 V56 C0 25 25 0 56 0 Z" fill="url(#shapeGrad)"/>
      <path d="M56 0 H248 V54 C248 84 224 108 194 108 H0 V56 C0 25 25 0 56 0 Z" transform="translate(12 8)" fill="none" stroke="${c.shapeStroke}" stroke-width="1"/>
    </g>

    <!-- Header bar -->
    <rect x="32" y="29" width="44" height="2" rx="1" fill="${c.ink}"/>
    <text x="86" y="34" class="disp kicker">GITHUB 贡献</text>
    <rect x="646" y="18" width="218" height="26" rx="13" fill="rgba(233,240,251,0.06)" stroke="${c.ruleSub}" stroke-width="1"/>
    <text x="755" y="35" text-anchor="middle" class="mono pill-txt">${rangeText}</text>

    <!-- Primary metric (left 5 cols) -->
    <rect x="32" y="58" width="368" height="2" fill="${c.ink}"/>
    <text x="32" y="139" class="disp main-num">${fmtNum(total)}</text>
    <text x="32" y="172" class="sans lbl">过去一年的贡献 · @${LOGIN}</text>

    <!-- Secondary 2x2 metrics (right 7 cols) -->
    <rect x="434" y="58" width="198" height="1.5" fill="${c.ruleSub}"/>
    <text x="434" y="96" class="disp sub-num">${active}</text>
    <text x="434" y="114" class="sans lbl">天有贡献，共 ${days.length} 天</text>

    <rect x="664" y="58" width="200" height="1.5" fill="${c.ruleSub}"/>
    <text x="664" y="96" class="disp sub-num">${days[bestIdx][1]}</text>
    <text x="664" y="114" class="sans lbl">单日最多 · ${fmtMD(days[bestIdx][0])}</text>

    <rect x="434" y="128" width="198" height="1.5" fill="${c.ruleSub}"/>
    <text x="434" y="164" class="disp sub-num">${streak}</text>
    <text x="434" y="181" class="sans lbl">${streakRange}</text>

    <rect x="664" y="128" width="200" height="1.5" fill="${c.ruleSub}"/>
    <text x="664" y="164" class="disp sub-num">${avg}</text>
    <text x="664" y="181" class="sans lbl">次 · 活跃日平均</text>

    <!-- Heatmap Panel -->
    <rect x="32" y="198" width="832" height="168" rx="16" fill="${c.panelBg}" stroke="${c.panelBorder}" stroke-width="1.2"/>
    <line x1="48" y1="199" x2="848" y2="199" stroke="url(#panelTopHi)" stroke-width="1"/>

    ${monthsSvg.join("\n    ")}
    ${weekdaysSvg}
    ${cellsSvg.join("\n    ")}

    <!-- Panel Footer -->
    <text x="50" y="349.5" class="sans detail">最新记录 · ${latestText}</text>
    <text x="726" y="349" class="sans leg-lbl">少</text>
    ${legendBoxes}
    <text x="833" y="349" class="sans leg-lbl">多</text>
  </g>
  <rect x="0.75" y="0.75" width="894.5" height="390.5" rx="21.25" fill="none" stroke="${c.border}" stroke-width="1.5"/>
</svg>
`;
}

function buildPillSvg({ label, sub, icon, mode, width = 248 }) {
  const isDark = mode === "dark";
  const bg = isDark ? "#121c2f" : "#eaf2fc";
  const bg2 = isDark ? "#1b2844" : "#f4f8fe";
  const border = isDark ? "rgba(234,241,255,0.22)" : "rgba(23,35,59,0.20)";
  const ink = isDark ? "#eaf1ff" : "#17233b";
  const mute = isDark ? "#aebddb" : "#4f6385";
  const violet = isDark ? "#bbabff" : "#6a58c8";
  const iconSvg = icon === "site"
    ? `<circle cx="24" cy="21" r="4.5" fill="${violet}"/>`
    : `<g transform="translate(17 13)" fill="${ink}" opacity="0.88"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8"/></g>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="42" viewBox="0 0 ${width} 42" role="img" aria-label="${label} ${sub}">
  <defs>
    <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${bg2}"/>
      <stop offset="100%" stop-color="${bg}"/>
    </linearGradient>
    <style>
      .t{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;font-size:13px;font-weight:700;fill:${ink}}
      .s{font-family:ui-monospace,"SF Mono",Menlo,Consolas,monospace;font-size:12px;font-weight:600;fill:${mute}}
      .a{font-family:-apple-system,"Segoe UI",Arial,sans-serif;font-size:13px;font-weight:700;fill:${violet}}
    </style>
  </defs>
  <rect x="0.75" y="0.75" width="${width - 1.5}" height="40.5" rx="20.25" fill="url(#g)" stroke="${border}" stroke-width="1.3"/>
  ${iconSvg}
  <text x="40" y="25.5" class="t">${label}</text>
  <text x="${width - 34}" y="25.5" text-anchor="end" class="s">${sub}</text>
  <text x="${width - 19}" y="25" text-anchor="middle" class="a">↗</text>
</svg>
`;
}

async function main() {
  const snapArg = process.argv[2];
  let cal;
  if (snapArg) {
    cal = loadCalendarFromSnapshot(snapArg);
  } else if (process.env.GH_STATS_TOKEN) {
    cal = await fetchCalendarLive(process.env.GH_STATS_TOKEN);
  } else {
    throw new Error("Provide a snapshot path or GH_STATS_TOKEN env var");
  }

  for (const mode of ["light", "dark"]) {
    writeFileSync(new URL(`activity-${mode}.svg`, OUT_DIR), buildActivitySvg(cal, mode), "utf8");
    writeFileSync(new URL(`pill-site-${mode}.svg`, OUT_DIR), buildPillSvg({
      label: "个人主页", sub: "enchnya.com", icon: "site", mode, width: 224
    }), "utf8");
    writeFileSync(new URL(`pill-repos-${mode}.svg`, OUT_DIR), buildPillSvg({
      label: "全部仓库", sub: "@ench233", icon: "github", mode, width: 214
    }), "utf8");
  }
  console.log("Generated light/dark Activity & Pill SVGs:", cal.totalContributions, "contributions");
}

main();
