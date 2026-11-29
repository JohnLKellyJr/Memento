/* Animated lesson diagrams. Each returns an SVG string drawn in a 340 x 200 box. */
window.M = window.M || {};

M.DIAGRAMS = (function () {
  const svg = (inner, label, h) => `<svg class="dg" viewBox="0 0 340 ${h || 200}" role="img" aria-label="${label}">${inner}</svg>`;
  const T = (x, y, s, cls, anchor) => `<text x="${x}" y="${y}" class="${cls || "dt"}" text-anchor="${anchor || "middle"}">${s}</text>`;

  // Habit curve: automaticity rises fast then levels off; asymptote shape from Lally et al. 2010.
  const curvePts = (miss) => {
    const pts = [];
    for (let d = 0; d <= 84; d += 2) {
      let a = 1 - Math.exp(-d / 22);
      if (miss && d >= 30 && d <= 34) a -= 0.04 * (d === 32 ? 1 : 0.5);
      pts.push([30 + d * 3.5, 160 - a * 120]);
    }
    return pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" ");
  };

  return {
    neurons: () => svg(`
      <circle cx="60" cy="100" r="26" class="f-ind"/><circle cx="280" cy="100" r="26" class="f-sun"/>
      <path d="M86 100 C 150 40, 190 160, 254 100" class="syn s1"/>
      <path d="M86 100 C 150 60, 190 140, 254 100" class="syn s2"/>
      <path d="M86 100 C 150 80, 190 120, 254 100" class="syn s3"/>
      <circle r="5" class="pulse"><animateMotion dur="2.4s" repeatCount="indefinite" path="M86 100 C 150 80, 190 120, 254 100"/></circle>
      ${T(60, 150, "Cue")}${T(280, 150, "Action")}
      ${T(170, 186, "Each repetition thickens the connection", "dt mute")}`, "Two nerve cells whose connection grows thicker with repetition"),

    woop: () => {
      const L = [["W", "Wish"], ["O", "Outcome"], ["O", "Obstacle"], ["P", "Plan"]];
      return svg(L.map((l, i) => {
        const x = 46 + i * 82;
        return `<g class="step" style="animation-delay:${i * 0.6}s">
          <circle cx="${x}" cy="84" r="30" class="${i === 2 ? "f-ind" : "f-sun"}"/>
          ${T(x, 95, l[0], "dbig")}${T(x, 140, l[1])}</g>
          ${i < 3 ? `<path d="M${x + 34} 84 H${x + 48}" class="arrow"/>` : ""}`;
      }).join("") + T(170, 182, "Dream, then face the obstacle, then plan", "dt mute"), "The four WOOP steps: Wish, Outcome, Obstacle, Plan");
    },

    fantasy: () => svg(`
      <line x1="170" y1="30" x2="170" y2="150" class="axis"/>
      ${T(170, 22, "0", "dt mute")}
      <rect x="${170 - 0.39 * 300}" y="54" width="${0.39 * 300}" height="30" class="f-ind grow-l"/>
      <rect x="170" y="104" width="${0.41 * 300}" height="30" class="f-sun grow-r"/>
      ${T(160, 47, "Positive fantasies", "dt", "end")}${T(162, 74, "−.39", "dt w", "end")}
      ${T(180, 97, "Positive expectations", "dt", "start")}${T(178, 124, "+.41", "dt w", "start")}
      ${T(170, 176, "Link with job offers two years later", "dt mute")}
      ${T(170, 194, "Oettingen & Mayer 2002, graduates", "dt mute")}`, "Fantasies were linked with fewer job offers, minus 0.39; expectations with more, plus 0.41", 200),

    ifthen: () => svg(`
      <rect x="20" y="60" width="120" height="64" rx="14" class="f-ind"/>
      <rect x="200" y="60" width="120" height="64" rx="14" class="f-sun"/>
      ${T(80, 88, "IF", "dsm w")}${T(80, 108, "coffee poured", "dt w")}
      ${T(260, 88, "THEN", "dsm w")}${T(260, 108, "morning session", "dt w")}
      <path d="M140 92 H196" class="arrow"/>
      <circle r="6" class="pulse"><animateMotion dur="1.6s" repeatCount="indefinite" path="M140 92 H196"/></circle>
      <path d="M260 128 C 260 175, 80 175, 80 128" class="loop"/>
      ${T(170, 186, "The cue triggers the action, every day", "dt mute")}`, "If-then plan: a cue box leads to an action box"),

    curve: () => svg(`
      <line x1="30" y1="160" x2="330" y2="160" class="axis"/><line x1="30" y1="30" x2="30" y2="160" class="axis"/>
      <path d="${curvePts(false)}" class="draw"/>
      <line x1="${30 + 66 * 3.5}" y1="40" x2="${30 + 66 * 3.5}" y2="160" class="dash"/>
      <circle cx="${30 + 66 * 3.5}" cy="${160 - (1 - Math.exp(-66 / 22)) * 120}" r="6" class="f-sun pop"/>
      ${T(30 + 66 * 3.5, 32, "Day 66", "dt sun")}
      ${T(30, 178, "Day 1", "dt mute", "start")}${T(330, 178, "Day 84", "dt mute", "end")}
      ${T(40, 46, "Automatic", "dt mute", "start")}
      ${T(170, 196, "Average shape; real habits took 18 to 254 days", "dt mute")}`, "Habit strength rises quickly then levels off around day 66"),

    miss: () => svg(`
      <line x1="30" y1="160" x2="330" y2="160" class="axis"/>
      <path d="${curvePts(true)}" class="draw"/>
      <circle cx="${30 + 32 * 3.5}" cy="${160 - (1 - Math.exp(-32 / 22) - 0.04) * 120}" r="7" class="f-ind pop"/>
      ${T(30 + 32 * 3.5, 150, "missed day", "dt ind")}
      ${T(170, 186, "One miss barely dents the curve", "dt mute")}`, "Habit curve with a tiny dip where a day was missed"),

    votes: () => {
      let s = "";
      for (let i = 0; i < 40; i++) {
        const x = 50 + (i % 10) * 25, y = 30 + Math.floor(i / 10) * 30;
        s += `<rect x="${x}" y="${y}" width="18" height="18" rx="4" class="vote ${i % 13 === 7 ? "f-ind" : "f-sun"}" style="animation-delay:${i * 0.08}s"/>`;
      }
      return svg(s + T(170, 172, "Each action is one vote for who you're becoming", "dt mute"), "Squares filling up, one per action");
    },

    gap: () => svg(`
      ${T(60, 40, "Who you say", "dt")}${T(60, 56, "you are", "dt")}
      ${T(280, 150, "Who you believe", "dt")}${T(280, 166, "you are", "dt")}
      <circle cx="60" cy="78" r="9" class="f-ind"/><circle cx="280" cy="128" r="9" class="f-sun"/>
      ${[0, 1, 2, 3, 4].map(i => `<rect x="${86 + i * 34}" y="${118 - i * 9}" width="28" height="${10 + i * 9}" rx="3" class="vote f-sun" style="animation-delay:${0.3 + i * 0.35}s;transform-origin:bottom"/>`).join("")}
      ${T(170, 192, "Small actions build the bridge", "dt mute")}`, "Steps of action bridging the gap between a claim and a belief"),

    bps: () => svg(`
      <circle cx="290" cy="70" r="26" class="f-sun sunrise"/>
      <path d="M20 170 C 110 170, 150 110, 290 110" class="path"/>
      <circle r="7" class="f-ind"><animateMotion dur="3.6s" repeatCount="indefinite" path="M20 170 C 110 170, 150 110, 290 110"/></circle>
      ${T(28, 192, "Today", "dt", "start")}${T(318, 150, "A year from now", "dt", "end")}`, "A path from today to a bright future"),

    rehearse: () => svg(`
      ${T(30, 40, "Mental practice", "dt", "start")}
      <rect x="30" y="50" width="280" height="22" rx="6" class="track"/>
      <rect x="30" y="50" width="${0.13 * 280 * 2}" height="22" rx="6" class="f-ind grow-r"/>
      ${T(30, 104, "Mental practice + real reps", "dt", "start")}
      <rect x="30" y="114" width="280" height="22" rx="6" class="track"/>
      <rect x="30" y="114" width="200" height="22" rx="6" class="f-sun grow-r"/>
      ${T(170, 170, "Mental practice helps a little (r = .13, 37 studies)", "dt mute")}
      ${T(170, 188, "Second bar is illustrative, not a measured value", "dt mute")}`, "Mental practice gives a small boost; combined with real practice it matters more"),

    effects: () => {
      const R = [["Growth mindset lessons", 0.05], ["Best Possible Self (optimism)", 0.33], ["WOOP (goals)", 0.34], ["If-then plans (goals)", 0.65]];
      return svg(R.map((r, i) => {
        const y = 24 + i * 40;
        return `${T(20, y, r[0], "dt", "start")}
          <rect x="20" y="${y + 6}" width="300" height="16" rx="5" class="track"/>
          <rect x="20" y="${y + 6}" width="${r[1] / 0.8 * 300}" height="16" rx="5" class="${i === 3 ? "f-sun" : "f-ind"} grow-r" style="animation-delay:${i * 0.2}s"/>
          ${T(26 + r[1] / 0.8 * 300, y + 19, r[1].toFixed(2), "dsm", "start")}`;
      }).join("") + `<line x1="${20 + 0.2 / 0.8 * 300}" y1="28" x2="${20 + 0.2 / 0.8 * 300}" y2="170" class="dash"/>
        <line x1="${20 + 0.5 / 0.8 * 300}" y1="28" x2="${20 + 0.5 / 0.8 * 300}" y2="170" class="dash"/>
        ${T(20 + 0.2 / 0.8 * 300, 186, "small", "dt mute")}${T(20 + 0.5 / 0.8 * 300, 186, "medium", "dt mute")}${T(320, 186, "large", "dt mute", "end")}`,
        "Effect sizes: growth mindset 0.05, Best Possible Self 0.33, WOOP 0.34, if-then plans 0.65", 196);
    },

    grid: () => {
      let s = "";
      const gaps = [9, 23, 24, 40, 51];
      for (let i = 0; i < 66; i++) {
        const x = 20 + (i % 11) * 28, y = 18 + Math.floor(i / 11) * 26;
        s += `<rect x="${x}" y="${y}" width="22" height="20" rx="4" class="vote ${gaps.includes(i) ? "f-gap" : "f-sun"}" style="animation-delay:${i * 0.035}s"/>`;
      }
      return svg(s + T(170, 190, "66 days, a few gaps, still a habit", "dt mute"), "A grid of 66 days mostly filled in with a few gaps");
    }
  };
})();
