/// <reference lib="dom" />
/// <reference lib="dom.iterable" />
/// <reference lib="dom.asynciterable" />
/**
 * Plays every Dino Trail skill and level in a real browser: `pnpm run test:trail-play`
 * (start the game first with `pnpm run dev:dino`).
 *
 * The robot turns on "Show me" and then follows only what the screen shows. If
 * it can finish, a stuck child can too. It also checks layout and console errors.
 * Env: DINO_URL, CHROMIUM_PATH, SHOTS (a folder for screenshots), VIEW=phone.
 */
import { chromium, type Page } from "playwright-core";
import { mkdirSync } from "node:fs";
import { SKILLS, type SkillId } from "../../../artifacts/dino-math-quest/src/trail/skills";

const url = process.env.DINO_URL ?? "http://localhost:25918/";
const shots = process.env.SHOTS;
const phone = process.env.VIEW === "phone";
const only = process.env.ONLY?.split(",");
if (shots) mkdirSync(shots, { recursive: true });
const bad: string[] = [];

const T = (id: string) => `[data-testid="${id}"]`;
const done = (p: Page) => p.locator(T("trail-next")).isVisible();
const click = async (p: Page, sel: string) => { await p.locator(sel).first().click({ timeout: 3000 }); await p.waitForTimeout(60); };
const text = (p: Page, sel: string) => p.locator(sel).first().innerText();

async function spell(p: Page, parts: string[]) { for (const x of parts) await p.locator(`${T(`tile-${x}`)}:not([disabled])`).first().click(); }

async function trace(p: Page) {
  const box = (await p.locator(T("trace-pad")).boundingBox())!;
  const vb = (await p.locator(T("trace-pad")).getAttribute("viewBox"))!.split(" ").map(Number);
  const at = (x: number, y: number) => [box.x + ((x - vb[0]) / vb[2]) * box.width, box.y + ((y - vb[1]) / vb[3]) * box.height] as const;
  let held = false, before = "";
  for (let i = 0; i < 700 && !(await done(p)); i++) {
    const dot = p.locator(T("trace-dot"));
    if ((await dot.count()) === 0) { await p.waitForTimeout(20); continue; }
    const [cx, cy, next] = await dot.evaluate((e) => [Number(e.getAttribute("cx")), Number(e.getAttribute("cy")), e.getAttribute("data-next")!] as const);
    const now = `${cx},${cy}`;
    // A new stroke starts far from the last point: lift and go there.
    if (held && before) { const [bx, by] = before.split(",").map(Number); if (Math.hypot(bx - cx, by - cy) > 16) { await p.mouse.up(); held = false; } }
    if (!held) { await p.mouse.move(...at(cx, cy)); await p.mouse.down(); held = true; }
    await p.mouse.move(...at(...(next.split(",").map(Number) as [number, number])));
    if (now === before) { await p.mouse.up(); held = false; }
    before = now;
  }
  await p.mouse.up();
}

async function finish(p: Page, kind: string): Promise<void> {
  if (kind === "trace") return trace(p);
  if (kind === "build") return spell(p, (await p.locator(`${T("look-card")} .font-read`).allInnerTexts()));
  if (kind === "heart") { const w = await p.locator(".text-7xl.font-read").first().innerText(); await click(p, T("heart-cover")); return spell(p, w.replace(/\s/g, "").split("")); }
  if (kind === "read") return click(p, '[data-ok="true"]');
  if (kind === "cave") {
    while (await p.locator(T("cave-go")).isVisible()) await click(p, T("cave-go"));
    const eq = (await text(p, "div.min-h-\\[56px\\]")).replace(/\s/g, "");
    const m = eq.match(/^(\d+)([+−])(\d+)=\?$/), h = eq.match(/^(\d+)=(\d+)\+\?$/);
    return click(p, T(`num-${m ? (m[2] === "+" ? +m[1] + +m[3] : +m[1] - +m[3]) : +h![1] - +h![2]}`));
  }
  if (kind === "nests") {
    for (let i = 0; i < 12 && !(await done(p)); i++) {
      await click(p, T("trail-check"));
      if (await done(p)) return;
      await click(p, i < 11 && (await p.locator(T("egg-l")).count()) > 0 && i % 2 >= 0 && !(await p.evaluate(() => (window as unknown as { up?: boolean }).up)) ? T("egg-l") : T("egg-r"));
      if ((await p.locator(T("egg-l")).count()) === 0) await p.evaluate(() => { (window as unknown as { up?: boolean }).up = true; });
    }
    return;
  }
  if (kind === "shapebuild") {
    // Try each block, each turn, on a grid of points: slow, patient, and legal.
    const box = (await p.locator(T("blocks-board")).boundingBox())!;
    for (const b of ["triangle"]) {
      const usable = (await p.locator(T(`block-${b}`)).count()) > 0;
      const list = usable ? [b] : ["trapezoid"];
      for (const k of list) for (let t = 0; t < 6 && !(await done(p)); t++) {
        await p.locator(T(`block-${k}`)).click();
        for (let y = 0.08; y < 1 && !(await done(p)); y += 0.105) for (let x = 0.05; x < 1; x += 0.06) {
          const before = await p.locator(T("laid")).count();
          const free = await p.evaluate(([px, py]) => { const e = document.elementFromPoint(px, py); return !!e && e.tagName === "polygon" && !e.closest('[data-testid="laid"]'); }, [box.x + x * box.width, box.y + y * box.height]);
          if (free) await p.mouse.click(box.x + x * box.width, box.y + y * box.height);
          if ((await p.locator(T("laid")).count()) < before) break;
        }
        // The last tap can win while this click is on its way. Any other missed click is a real fault.
        if (!(await done(p))) await p.locator(T(`turn-${k}`)).click({ timeout: 3000 }).catch(async (e) => { if (!(await done(p))) throw e; });
      }
    }
    return;
  }
  // Everything else must be finishable by following the glow.
  for (let i = 0; i < 60 && !(await done(p)); i++) {
    const glow = p.locator(".trail-pulse:not([data-testid=trail-help]):not([data-testid=trail-next])").first();
    if ((await glow.count()) === 0) { await p.waitForTimeout(80); continue; }
    await glow.click({ timeout: 3000 });
    await p.waitForTimeout(40);
  }
}

const b = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const ctx = await b.newContext({ viewport: phone ? { width: 390, height: 844 } : { width: 834, height: 1112 }, hasTouch: true });
const p = await ctx.newPage();
const errors: string[] = [];
p.on("pageerror", (e) => errors.push(e.message));
p.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource|ERR_/.test(m.text())) errors.push(m.text()); });
await p.goto(url);

let played = 0;
for (const s of SKILLS) for (let level = 0; level < s.levels.length; level++) for (let rep = 0; rep < Number(process.env.REPS ?? 1); rep++) {
  if (only && !only.includes(s.id)) continue;
  const name = `${s.id}-${level}`;
  await p.evaluate(({ id, lv }: { id: SkillId; lv: number }) => {
    localStorage.setItem("dino-math-quest-state", JSON.stringify({
      totalCorrect: 200, currentBiome: 7, currentScreen: "trail", selectedLearningAreaId: "trail", muteAudio: true,
      trail: { round: 5, skills: { [id]: { lv, best: lv, score: 0, placed: true, n: 1, tops: 0, last: 1, due: 0 } }, recent: [], ease: false, trip: { focus: id, step: 1, now: { skill: id, level: lv } } },
    }));
  }, { id: s.id, lv: level });
  await p.reload();
  await p.waitForSelector(T("trail-round"));
  await p.waitForTimeout(350);
  const kind = (await p.locator(T("trail-round")).getAttribute("data-kind"))!;
  if (shots && rep === 0) await p.screenshot({ path: `${shots}/${name}${phone ? "-phone" : ""}.png` });
  const fit = await p.evaluate(() => {
    const small = [...document.querySelectorAll<HTMLElement>('[data-testid="trail-round"] button')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && Math.min(r.width, r.height) < 44; }).length;
    const frame = document.querySelector('[data-testid="trail-round"]')!.getBoundingClientRect();
    const wide = [...document.querySelectorAll<HTMLElement>('[data-testid="trail-round"] button, [data-testid="trail-round"] svg')].filter((e) => { const r = e.getBoundingClientRect(); return r.right > frame.right + 2 || r.left < frame.left - 2; }).length;
    const sc = document.querySelector('[data-testid="trail-round"]')!.parentElement!;
    return { small, wide, over: sc.scrollHeight - sc.clientHeight };
  });
  if (fit.small > 0) bad.push(`${name}: ${fit.small} tap targets under 44px`);
  if (fit.wide > 0) bad.push(`${name}: ${fit.wide} parts run off the side`);
  if (!phone && fit.over > 4) bad.push(`${name}: needs ${fit.over}px of scrolling on a tablet`);
  try {
    await click(p, T("trail-help"));
    await finish(p, kind);
    await p.locator(T("trail-next")).waitFor({ timeout: 2500 });
    if (shots && rep === 0) { await p.waitForTimeout(500); await p.screenshot({ path: `${shots}/${name}${phone ? "-phone" : ""}-done.png` }); }
    await click(p, T("trail-next"));
    await p.waitForTimeout(80);
    const saved = await p.evaluate(() => JSON.parse(localStorage.getItem("dino-math-quest-state")!));
    if (saved.trail.round !== 6 || saved.totalCorrect !== 201) bad.push(`${name}: round was not saved`);
  } catch (e) {
    bad.push(`${name} (${kind}): could not finish. ${(e as Error).message.split("\n")[0]}`);
    if (shots) await p.screenshot({ path: `${shots}/${name}-STUCK.png` });
  }
  played++;
}
await b.close();
for (const e of new Set(errors)) bad.push(`browser error: ${e}`);
console.log(`${played} rounds played (${phone ? "phone" : "tablet"}).`);
if (bad.length > 0) { console.log(bad.join("\n")); process.exit(1); }
console.log("Every level can be finished, fits the screen, and saves.");
