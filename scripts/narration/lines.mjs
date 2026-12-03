// Collects every fixed sentence the guided session can speak, so each can be voiced once.
// Lines with a {wish}/{outcome}/{obstacle}/{plan} slot are split into the text before and after it.
import fs from "fs";
import vm from "vm";
import crypto from "crypto";

const ctx = {}; ctx.window = ctx; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(new URL("../../js/content.js", import.meta.url), "utf8"), ctx);
const MED = ctx.M.MED;

const texts = new Set();
const add = s => { s = s.trim().replace(/^\.\s*/, "").trim(); if (s) texts.add(s); };
const SLOT = /\{(wish|outcome|obstacle|plan)\}/;

MED.settle.flat().concat(MED.outcomeVivid, MED.obstacleVivid, MED.planVivid, MED.close, MED.extra || []).forEach(add);
for (const k of ["wish", "outcome", "obstacle", "plan"]) {
  for (const s of MED[k]) { const [pre, post] = s.split(SLOT).filter((_, i) => i !== 1); add(pre); add(post || ""); }
}
add("Close your eyes, and breathe in slowly.");

export const id = t => crypto.createHash("sha1").update(t).digest("hex").slice(0, 10);
process.stdout.write(JSON.stringify([...texts].map(text => ({id: id(text), text})), null, 1));
