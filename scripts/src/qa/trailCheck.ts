/**
 * Dino Trail proof run: `pnpm run test:trail`
 *
 * 1. Content: builds many rounds of every skill and level, and audits each one
 *    for unfairness (no right answer, two right answers, a tray that cannot
 *    spell its word, a picture that no blocks can fill).
 * 2. Learner model: plays thousands of simulated children through the real
 *    engine and checks that it finds their level, keeps success high, and
 *    starves no skill. Simulated children prove the machinery, not the teaching.
 */
import { SKILLS, type SkillId } from "../../../artifacts/dino-math-quest/src/trail/skills";
import { isSolid, newTrail, pickNext, recordRound, sanitizeTrail, skillState, topLevel, type TrailState } from "../../../artifacts/dino-math-quest/src/trail/engine";
import { auditRound, makeRound } from "../../../artifacts/dino-math-quest/src/trail/rounds";

function rngFrom(seed: number) {
  return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const failures: string[] = [];
const check = (ok: boolean, msg: string) => { console.log(`${ok ? "pass" : "FAIL"}  ${msg}`); if (!ok) failures.push(msg); };

/* 1 ── content */
const PER_LEVEL = 1500;
let made = 0;
const problems = new Map<string, number>();
const variety: string[] = [];
for (const skill of SKILLS) skill.levels.forEach((_, level) => {
  const r = rngFrom(level * 977 + skill.id.length * 131);
  const seen = new Set<string>();
  for (let i = 0; i < PER_LEVEL; i++) {
    const q = makeRound(skill.id, level, r);
    made++;
    for (const p of auditRound(q)) problems.set(`${skill.id}@${level}: ${p}`, (problems.get(`${skill.id}@${level}: ${p}`) ?? 0) + 1);
    seen.add(JSON.stringify(q));
  }
  if (seen.size < 3) variety.push(`${skill.id}@${level} has ${seen.size}`);
});
for (const [p, n] of problems) console.log(`      ${p} (${n}x)`);
check(problems.size === 0, `${made} rounds built, every one is fair`);
check(variety.length === 0, `every level has at least 3 different rounds ${variety.join("; ")}`);

/* 2 ── learner model */
interface Kid { skill: Record<string, number>; learn: number; slip: number }
const guess: Partial<Record<SkillId, number>> = { read: 0.25, pick: 0.25, missing: 0.22, compare: 0.33, scene: 0.33, lineup: 0.45, hop: 0.12, wordsort: 0.05 };
const winChance = (kid: Kid, id: SkillId, level: number) => {
  const g = guess[id] ?? 0.02;
  return g + (1 - g - kid.slip) / (1 + Math.exp(-3 * (kid.skill[id] - level + 0.5)));
};
function play(kid: Kid, rounds: number, r: () => number, cleans = 2) {
  let t: TrailState = newTrail();
  let clean = 0, repeats = 0, longestHard = 0, hardRun = 0;
  const count: Record<string, number> = {};
  for (let i = 0; i < rounds; i++) {
    const q = pickNext(t, r);
    if (t.recent[0] === q.skill) repeats++;
    count[q.skill] = (count[q.skill] ?? 0) + 1;
    const p = winChance(kid, q.skill, q.level);
    const won = r() < p;
    const misses = won ? 0 : r() < 0.5 ? 1 : 2;
    if (won) clean++;
    hardRun = misses >= 2 ? hardRun + 1 : 0;
    longestHard = Math.max(longestHard, hardRun);
    // She learns most from work that is neither trivial nor hopeless.
    kid.skill[q.skill] = Math.min(topLevel(q.skill) + 1, kid.skill[q.skill] + kid.learn * 4 * p * (1 - p));
    t = recordRound(t, q.skill, q.level, { misses, helped: misses >= 2 }, cleans);
  }
  return { t, clean: clean / rounds, repeats, longestHard, count };
}
const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;

for (const [name, base, learn] of [["new to it", -0.3, 0.05], ["on level", 1.5, 0.05], ["far ahead", 9, 0.05]] as const) {
  const r = rngFrom(base * 100 + 7);
  const runs = Array.from({ length: 1000 }, () => {
    const kid: Kid = { learn, slip: 0.04, skill: Object.fromEntries(SKILLS.map((s) => [s.id, base === 9 ? topLevel(s.id) + 1 : Math.max(-0.5, base + (r() - 0.5) * 2)])) };
    const out = play(kid, 240, r);
    const miss = SKILLS.filter((s) => skillState(out.t, s.id).n >= 6).map((s) => Math.abs(skillState(out.t, s.id).lv - Math.max(0, Math.min(topLevel(s.id), Math.round(kid.skill[s.id])))));
    return { ...out, miss: mean(miss), solid: SKILLS.filter((s) => isSolid(out.t, s.id)).length, touched: Object.keys(out.count).length };
  });
  const win = mean(runs.map((x) => x.clean));
  console.log(`      ${name}: clean first try ${(win * 100).toFixed(0)}%, level error ${mean(runs.map((x) => x.miss)).toFixed(2)}, skills met ${mean(runs.map((x) => x.touched)).toFixed(1)}/${SKILLS.length}, solid ${mean(runs.map((x) => x.solid)).toFixed(1)}`);
  check(win >= (base < 0 ? 0.45 : 0.65), `${name}: success stays encouraging`);
  check(mean(runs.map((x) => x.miss)) < 0.75, `${name}: engine finds the right level (within one)`);
  check(runs.every((x) => x.repeats === 0), `${name}: never the same activity twice in a row`);
  if (base >= 0) check(runs.every((x) => x.touched === SKILLS.length), `${name}: no skill is starved`);
}
{
  // The fast start is the promise to a bright child: do not make her prove what she knows.
  const r = rngFrom(5);
  const rounds = Array.from({ length: 1000 }, () => {
    let t = newTrail(); let n = 0;
    while (skillState(t, "build").lv < topLevel("build")) { t = recordRound(t, "build", skillState(t, "build").lv, { misses: r() < 0.04 ? 1 : 0, helped: false }); n++; }
    return n;
  });
  check(mean(rounds) < 5.5, `a fluent speller reaches the top spelling level in ${mean(rounds).toFixed(1)} rounds`);
}
{
  const words = Array.from({ length: 400 }, (_, i) => { const r = rngFrom(i); const o = play({ learn: 0.05, slip: 0.04, skill: Object.fromEntries(SKILLS.map((s) => [s.id, 1])) }, 60, r); return SKILLS.filter((s) => s.area === "words").reduce((n, s) => n + (o.count[s.id] ?? 0), 0) / 60; });
  check(Math.abs(mean(words) - 0.5) < 0.08, `words get ${(mean(words) * 100).toFixed(0)}% of guided play`);
}
{
  const junk: unknown[] = [null, 7, "x", [], { round: -4, skills: { build: { lv: 99, score: "a" }, nope: { lv: 1 } }, recent: ["zzz", "__proto__"], trip: { focus: "toString", step: 400, now: { skill: "bad" } } }, { skills: null, trip: 5 }];
  let ok = true;
  for (const j of junk) { try { const t = sanitizeTrail(j); const q = pickNext(t, Math.random); makeRound(q.skill, q.level, Math.random); if (skillState(t, "build").lv > topLevel("build")) ok = false; } catch (e) { ok = false; console.log("     ", e); } }
  check(ok, "damaged save data never crashes the trail");
  const t = play({ learn: 0.05, slip: 0.04, skill: Object.fromEntries(SKILLS.map((s) => [s.id, 1])) }, 50, rngFrom(3)).t;
  check(JSON.stringify(sanitizeTrail(JSON.parse(JSON.stringify(t))).skills) === JSON.stringify(Object.fromEntries(SKILLS.filter((s) => t.skills[s.id]).map((s) => [s.id, t.skills[s.id]]))), "progress survives save and load");
}
if (failures.length > 0) { console.log(`\n${failures.length} check(s) failed`); process.exit(1); }
console.log("\nAll trail checks passed.");
