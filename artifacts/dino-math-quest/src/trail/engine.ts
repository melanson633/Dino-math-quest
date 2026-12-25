import { SKILLS, SKILL_BY_ID, type Skill, type SkillId } from './skills';

/**
 * The silent learner model. It decides what comes next and never shows a score.
 *
 * Shape: a staircase per skill. Until the first slip a clean round moves up at
 * once, so a strong child skips what she knows. After that it takes two clean
 * rounds to go up, and two or three shaky ones to come down. Finished skills come back at
 * growing gaps, because one good day is not mastery.
 */
export interface SkillState {
  lv: number;
  /** Highest level ever reached. The garden grows from this, so it never shrinks. */
  best: number;
  score: number;
  /** True once a slip has ended the fast start. */
  placed: boolean;
  /** Rounds played. */
  n: number;
  /** Clean rounds at the top level; drives review spacing. */
  tops: number;
  last: number;
  due: number;
}
export interface Trip { focus: SkillId | null; step: number; now: { skill: SkillId; level: number } | null }
export interface TrailState {
  round: number;
  skills: Partial<Record<SkillId, SkillState>>;
  recent: SkillId[];
  /** Last round was hard, so the next one should be a sure win. */
  ease: boolean;
  trip: Trip | null;
}
export interface RoundResult { misses: number; helped: boolean }
export type Rng = () => number;

export const TRIP_LENGTH = 6;
export const newTrail = (): TrailState => ({ round: 0, skills: {}, recent: [], ease: false, trip: null });
const fresh = (): SkillState => ({ lv: 0, best: 0, score: 0, placed: false, n: 0, tops: 0, last: 0, due: 0 });
export const skillState = (t: TrailState, id: SkillId): SkillState => t.skills[id] ?? fresh();
export const topLevel = (id: SkillId) => SKILL_BY_ID[id].levels.length - 1;
export const isSolid = (t: TrailState, id: SkillId) => skillState(t, id).tops >= 2;

/** No gate holds forever: a child stuck on one idea must still meet the others. */
const GATES_OPEN = 60;
const REVIEW_GAPS = [6, 14, 30, 60, 120];

export function recordRound(t: TrailState, id: SkillId, level: number, r: RoundResult, cleansToClimb = 2): TrailState {
  const s = { ...skillState(t, id) };
  const top = topLevel(id);
  const clean = r.misses === 0 && !r.helped;
  const hard = r.misses >= 2 || (r.helped && r.misses >= 1);
  const round = t.round + 1;
  s.n += 1;
  s.last = round;

  if (clean) {
    // A win on a deliberately easier round says nothing new about her level.
    if (level >= s.lv) {
      if (s.lv < top) {
        s.score = Math.max(0, s.score) + 1;
        if ((!s.placed && cleansToClimb <= 2) || s.score >= cleansToClimb) { s.lv += 1; s.score = 0; }
      } else {
        s.due = round + REVIEW_GAPS[Math.min(s.tops, REVIEW_GAPS.length - 1)];
        s.tops += 1;
        s.score = 0;
      }
    }
  } else {
    // The fast start can overshoot on lucky taps, so its first slip steps straight back.
    const overshot = !s.placed && s.lv > 0;
    s.placed = true;
    s.score = Math.min(0, s.score) - (hard ? 1 : 0.5);
    if (hard) { s.tops = Math.max(0, s.tops - 1); s.due = 0; }
    if ((overshot && hard) || s.score <= -1.5) { s.lv = Math.max(0, s.lv - 1); s.score = 0; }
  }
  s.best = Math.max(s.best, s.lv);
  return { ...t, round, skills: { ...t.skills, [id]: s }, recent: [id, ...t.recent].slice(0, 4), ease: hard };
}

export function pickNext(t: TrailState, rng: Rng): { skill: SkillId; level: number } {
  const open = SKILLS.filter((k) => !k.after || t.round >= GATES_OPEN || skillState(t, k.after[0]).best >= k.after[1]);
  let pool = open.filter((k) => !t.recent.slice(0, 3).includes(k.id));
  if (pool.length === 0) pool = open;

  // After a hard round: something she has already shown she can do.
  if (t.ease) {
    const sure = pool.filter((k) => skillState(t, k.id).best > 0);
    if (sure.length > 0) {
      const k = sure[Math.floor(rng() * sure.length)];
      return { skill: k.id, level: Math.max(0, skillState(t, k.id).lv - 1) };
    }
  }

  // Words and math take turns, so neither starves.
  const lastArea = t.recent[0] ? SKILL_BY_ID[t.recent[0]].area : null;
  const turn = pool.filter((k) => k.area !== lastArea);
  if (turn.length > 0) pool = turn;

  const weigh = (k: Skill) => {
    const s = skillState(t, k.id);
    if (s.n === 0) return 3;
    const wait = Math.min(3, (t.round - s.last) / 8);
    if (s.tops > 0) return t.round >= s.due ? 1 + wait : 0.05;
    return 1 + wait;
  };
  const weights = pool.map(weigh);
  let roll = rng() * weights.reduce((a, b) => a + b, 0);
  let k = pool[pool.length - 1];
  for (let i = 0; i < pool.length; i++) { roll -= weights[i]; if (roll <= 0) { k = pool[i]; break; } }
  return { skill: k.id, level: skillState(t, k.id).lv };
}

/** Saved state is untrusted: older builds and hand edits must not crash a child's game. */
export function sanitizeTrail(raw: unknown): TrailState {
  const out = newTrail();
  if (!raw || typeof raw !== 'object') return out;
  const r = raw as Partial<TrailState>;
  const int = (v: unknown, max = 1e9) => (Number.isInteger(v) && (v as number) >= 0 ? Math.min(v as number, max) : 0);
  const known = (v: unknown): v is SkillId => typeof v === 'string' && Object.hasOwn(SKILL_BY_ID, v);
  out.round = int(r.round);
  out.ease = r.ease === true;
  out.recent = Array.isArray(r.recent) ? r.recent.filter(known).slice(0, 4) : [];
  for (const k of SKILLS) {
    const s = r.skills && typeof r.skills === 'object' ? r.skills[k.id] : undefined;
    if (!s || typeof s !== 'object') continue;
    const top = topLevel(k.id);
    const lv = int(s.lv, top);
    out.skills[k.id] = {
      lv, best: Math.max(lv, int(s.best, top)), score: Number.isFinite(s.score) ? Math.max(-1, Math.min(2, s.score)) : 0,
      placed: s.placed === true, n: int(s.n), tops: int(s.tops), last: int(s.last, out.round), due: int(s.due),
    };
  }
  if (r.trip && typeof r.trip === 'object') {
    const now = r.trip.now;
    out.trip = {
      focus: known(r.trip.focus) ? r.trip.focus : null,
      step: int(r.trip.step, TRIP_LENGTH),
      now: now && known(now.skill) ? { skill: now.skill, level: int(now.level, topLevel(now.skill)) } : null,
    };
  }
  return out;
}
