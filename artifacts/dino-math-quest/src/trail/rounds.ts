import { CLOZES, getWord, HEART_WORDS, LADDERS, TRAIL_WORDS, WORD_SORTS, type Cloze, type HeartWord, type SortSet, type TrailWord } from './words';
import { PICTURES, solve, type Block, type TriCell } from './blocks';
import type { SkillId } from './skills';
import type { Rng } from './engine';

/** Everything one round needs to draw itself. Pure data, so a script can check thousands. */
export type SceneSpec =
  | { type: 'where'; a: string; rel: Rel; b: string }
  | { type: 'count'; a: string; n: number }
  | { type: 'size'; a: string; size: 'big' | 'little' };
export type Rel = 'on' | 'in' | 'under' | 'next to' | 'above' | 'below' | 'behind' | 'in front of';
export type FlatName = 'circle' | 'square' | 'triangle' | 'rectangle' | 'hexagon';
export type SolidName = 'cube' | 'cone' | 'cylinder' | 'sphere';
export type FakeName = 'open' | 'bent' | 'star' | 'oval' | 'kite';
export interface ShapeTile { shape: FlatName | SolidName | FakeName; turn: number; stretch: number; size: number; hue: number; ok: boolean; why: string }
export interface SortItem { shape: 'circle' | 'square' | 'triangle'; color: string; bin: string }

export type Round =
  | { kind: 'feed'; target: number; start: number; food: string }
  | { kind: 'tens'; target: number }
  | { kind: 'nests'; whole: number; ways: number; start: number }
  | { kind: 'cave'; mode: 'in' | 'out' | 'hidden'; a: number; b: number; answer: number }
  | { kind: 'compare'; a: number; b: number; numerals: boolean; trick: boolean; icon: string }
  | { kind: 'hop'; from: number; by: number; step: number; lo: number; hi: number }
  | { kind: 'lineup'; ask: 'longest' | 'shortest'; items: { len: number; off: number; hue: number }[] }
  | { kind: 'weigh'; heavy: string; light: string; heavyLeft: boolean; ask: 'heavier' | 'lighter' }
  | { kind: 'sort'; bins: { id: string; label: string; color?: string; shape?: SortItem['shape'] }[]; items: SortItem[]; ask: 'most' | 'fewest'; answer: string }
  | { kind: 'shapefind'; ask: string; rule: string; tiles: ShapeTile[] }
  | { kind: 'shapebuild'; cells: TriCell[]; blocks: Block[]; lines: boolean; name: string }
  | { kind: 'trace'; text: string; mode: 'path' | 'dots' | 'memory'; show?: { icon: string; count: number; word?: string } }
  | { kind: 'build'; word: TrailWord; tray: string[] }
  | { kind: 'read'; word: TrailWord; choices: TrailWord[] }
  | { kind: 'pick'; word: TrailWord; choices: string[] }
  | { kind: 'missing'; word: TrailWord; at: number; choices: string[] }
  | { kind: 'ladder'; steps: TrailWord[]; trays: string[][]; onlyAt: number | null }
  | { kind: 'heart'; heart: HeartWord; tray: string[] }
  | { kind: 'cloze'; cloze: Cloze; choices: string[] }
  | { kind: 'wordsort'; bins: SortSet['bins']; items: { word: string; bin: string }[] }
  | { kind: 'sentence'; words: string[]; tiles: string[]; scene: SceneSpec }
  | { kind: 'scene'; text: string; choices: SceneSpec[]; answer: number }
  | { kind: 'twins'; rows: { big: string; choices: string[] }[] };

const int = (r: Rng, lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));
const one = <T,>(r: Rng, list: readonly T[]): T => list[Math.floor(r() * list.length)];
export function mix<T>(r: Rng, list: readonly T[]): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const uniq = <T,>(list: T[]) => [...new Set(list)];

/* ── words ─────────────────────────────────────────────────── */

const VOWELS = ['a', 'e', 'i', 'o', 'u'];
const TEAMS = ['sh', 'ch', 'th', 'ck', 'ng', 'll'];
const LONG = ['oo', 'oa', 'ee', 'ai', 'ea'];
/** Letters that children really mix up, by sound or by shape. */
const NEAR: Record<string, string[]> = {
  b: ['d', 'p'], d: ['b', 't'], p: ['b', 'q'], c: ['s', 'g'], k: ['h', 'g'], g: ['k', 'j'], t: ['d', 'f'], f: ['v', 't'], v: ['f', 'w'],
  m: ['n', 'w'], n: ['m', 'h'], s: ['x', 'f'], z: ['x', 'n'], l: ['r', 'i'], r: ['l', 'w'], w: ['v', 'm'], h: ['n', 'k'], j: ['g', 'y'], x: ['z', 's'], y: ['j', 'v'], q: ['p', 'g'],
  sh: ['ch', 's'], ch: ['sh', 'ck'], ck: ['ch', 'g'], ng: ['n', 'g'], ll: ['sh', 'r'], th: ['sh', 't'],
};
export const isVowelPart = (p: string) => VOWELS.includes(p) || LONG.includes(p);
/**
 * Letters that can say the same sound. "kup" is good listening, so the game must
 * never offer it and then call it wrong: spelling by sound cannot tell c from k.
 */
const ALIKE = [['c', 'k', 'ck'], ['s', 'z', 'c'], ['ee', 'ea', 'e'], ['l', 'll']];
export const soundsAlike = (a: string, b: string) => a !== b && ALIKE.some((g) => g.includes(a) && g.includes(b));
const unlike = (needed: string[]) => (p: string) => !needed.includes(p) && !needed.some((n) => soundsAlike(n, p));
const bySound = (w: string) => w.replace(/c(?=[eiy])/g, 's').replace(/ck|c/g, 'k').replace(/z/g, 's').replace(/ea/g, 'ee').replace(/ll/g, 'l');
const nearParts = (p: string): string[] =>
  VOWELS.includes(p) ? VOWELS.filter((v) => v !== p) : LONG.includes(p) ? LONG.filter((v) => v !== p) : NEAR[p] ?? ['m', 's'];

export function wordDistance(a: TrailWord, b: TrailWord): number {
  if (a.parts.length !== b.parts.length) return 3 + Math.abs(a.parts.length - b.parts.length);
  return a.parts.filter((p, i) => p !== b.parts[i]).length;
}
const ofKind = (...kinds: TrailWord['kind'][]) => TRAIL_WORDS.filter((w) => kinds.includes(w.kind));

function tray(r: Rng, needed: string[], size: number, extra: string[] = []): string[] {
  const foils = mix(r, uniq([...extra, ...needed.flatMap(nearParts)])).filter(unlike(needed));
  // Repeated letters need repeated tiles: a tray must always be able to spell its word.
  return mix(r, [...needed, ...foils.slice(0, Math.max(0, size - needed.length))]);
}

const NON_WORD_SAFE = /^(shit|fuk|fuc|dik|dic|tit|cok|cum|ass|fag|nig|sex|poo|pis|kok|coc|cunt|hoe|dam|god|gun|kil|die)/;

const TWIN_SETS = [
  'c o s v w x z u k p'.split(' '),
  'a b d e f g h i j l m n q r t y'.split(' '),
  'b d p q g n h'.split(' '),
];

const NOUNS = ['cat', 'dog', 'pig', 'hen', 'fox', 'duck', 'frog'];
const PLACES = ['box', 'bed', 'log', 'bus', 'rock'];
const NUMBER_WORDS = ['', 'one', 'two', 'three', 'four', 'five', 'six'];
const plural = (w: string) => (/(x|s|sh|ch)$/.test(w) ? `${w}es` : `${w}s`);
export const sceneText = (s: SceneSpec): string =>
  s.type === 'count' ? `${NUMBER_WORDS[s.n]} ${s.n === 1 ? s.a : plural(s.a)}`
    : s.type === 'size' ? `a ${s.size} ${s.a}`
      : `The ${s.a} is ${s.rel} the ${s.b}.`;

function sceneRound(r: Rng, level: number): Round {
  const a = one(r, NOUNS);
  const b2 = one(r, NOUNS.filter((n) => n !== a));
  let target: SceneSpec;
  let foils: SceneSpec[];
  if (level === 0) {
    if (r() < 0.6) {
      const n = int(r, 1, 5);
      target = { type: 'count', a, n };
      foils = [{ type: 'count', a, n: n === 5 ? 3 : n + 1 }, { type: 'count', a: b2, n }];
    } else {
      const size = one(r, ['big', 'little'] as const);
      target = { type: 'size', a, size };
      foils = [{ type: 'size', a, size: size === 'big' ? 'little' : 'big' }, { type: 'size', a: b2, size }];
    }
  } else if (level === 1) {
    const place = one(r, PLACES);
    const rel = one(r, place === 'box' ? (['on', 'in', 'under'] as const) : (['on', 'under'] as const));
    target = { type: 'where', a, rel, b: place };
    foils = [{ ...target, rel: rel === 'on' ? 'under' : 'on' }, { ...target, a: b2 }];
  } else if (level === 2) {
    const place = one(r, ['box', 'log', 'rock', 'bed']);
    const rel = one(r, ['on', 'under'] as const);
    target = { type: 'where', a, rel, b: place };
    // Same words, different order: only reading in order finds it.
    foils = [{ type: 'where', a: place, rel, b: a }, { type: 'where', a, rel, b: place === 'box' ? 'log' : 'box' }];
  } else {
    const place = one(r, ['box', 'log', 'rock']);
    const rels: Rel[] = ['above', 'below', 'behind', 'in front of', 'next to'];
    const opposite: Record<string, Rel> = { above: 'below', below: 'above', behind: 'in front of', 'in front of': 'behind', 'next to': 'behind' };
    const rel = one(r, rels);
    target = { type: 'where', a, rel, b: place };
    const rest = rels.filter((x) => x !== rel && x !== opposite[rel]);
    foils = [{ type: 'where', a, rel: opposite[rel], b: place }, { type: 'where', a, rel: one(r, rest), b: place }];
  }
  const choices = mix(r, [target, ...foils]);
  return { kind: 'scene', text: sceneText(target), choices, answer: choices.indexOf(target) };
}

function sentenceRound(r: Rng, level: number): Round {
  const a = one(r, NOUNS);
  if (level === 0) {
    const size = one(r, ['big', 'little'] as const);
    const scene: SceneSpec = { type: 'size', a, size };
    const words = r() < 0.5 ? ['I', 'see', 'a', size, a] : ['The', a, 'is', size];
    return { kind: 'sentence', words, tiles: mix(r, words), scene };
  }
  const b = one(r, PLACES);
  const scene: SceneSpec = { type: 'where', a, rel: one(r, ['on', 'under'] as const), b };
  const rel = (scene as { rel: Rel }).rel;
  if (level === 1) {
    const words = ['The', a, 'is', rel, 'the', b];
    return { kind: 'sentence', words, tiles: mix(r, words), scene };
  }
  const asks = r() < 0.5;
  const words = asks ? ['Is', 'the', a, rel, 'the', b, '?'] : ['The', a, 'is', rel, 'the', b, '.'];
  return { kind: 'sentence', words, tiles: mix(r, [...words, asks ? '.' : '?']), scene };
}

function pickRound(r: Rng, level: number): Round {
  if (level === 4) {
    // The right picture word against near-miss spellings.
    const word = one(r, ofKind('digraph', 'long', 'blend').filter((w) => w.parts.length >= 3));
    const misses: string[] = [];
    for (let guard = 0; misses.length < 3 && guard < 200; guard++) {
      const i = int(r, 0, word.parts.length - 1);
      const swap = one(r, nearParts(word.parts[i]));
      const p = [...word.parts];
      if (r() < 0.35 && p.length > 1) { const j = i === 0 ? 0 : i - 1; [p[j], p[j + 1]] = [p[j + 1], p[j]]; } else p[i] = swap;
      const s = p.join('');
      if (bySound(s) !== bySound(word.word) && !misses.includes(s) && !NON_WORD_SAFE.test(s)) misses.push(s);
    }
    return { kind: 'pick', word, choices: mix(r, [word.word, ...misses]) };
  }
  if (level === 3) {
    const sets = [['net', 'ten', 'tent'], ['pot', 'top', 'pop'], ['tub', 'but', 'tap'], ['pan', 'nap', 'pat'], ['bat', 'tab', 'dad'], ['pin', 'nip', 'pig'], ['bus', 'sub', 'sun'], ['bed', 'deb', 'bad'], ['bag', 'gab', 'dog'], ['map', 'pam', 'nap'], ['cat', 'tack', 'act'], ['ten', 'net', 'den']];
    const set = one(r, sets);
    return { kind: 'pick', word: getWord(set[0]), choices: mix(r, set) };
  }
  // One box differs, and the place it differs moves from easy (first) to hard (vowel).
  const at = [0, 2, 1][level];
  const real: Record<number, string[][]> = {
    0: [['cat', 'hat', 'bat', 'rat'], ['pan', 'can', 'van', 'fan'], ['dog', 'log', 'fog'], ['box', 'fox'], ['pen', 'hen', 'ten', 'men'], ['bug', 'hug', 'rug', 'mug'], ['net', 'jet', 'pet', 'wet'], ['cap', 'map', 'nap', 'tap'], ['pot', 'hot', 'dot'], ['sun', 'run', 'bun', 'fun']],
    2: [['cat', 'can', 'cap', 'cab'], ['bat', 'bag', 'bad'], ['pin', 'pig', 'pit'], ['hut', 'hug', 'hum'], ['bus', 'bug', 'bun', 'but'], ['lip', 'lid', 'lit'], ['web', 'wet'], ['leg', 'let', 'led'], ['pen', 'pet', 'peg'], ['map', 'mat', 'mad', 'man']],
    1: [['pin', 'pen', 'pan'], ['bag', 'bug', 'big'], ['hat', 'hot', 'hut', 'hit'], ['cup', 'cap', 'cop'], ['net', 'nut', 'not'], ['pot', 'pet', 'pat', 'pit'], ['cat', 'cut', 'cot'], ['bed', 'bad', 'bud'], ['log', 'leg', 'lug'], ['six', 'sax', 'sox'], ['bus', 'bas', 'bis'], ['tub', 'tab']],
  };
  const set = one(r, real[at]);
  const known = set.filter((w) => TRAIL_WORDS.some((t) => t.word === w));
  const word = getWord(one(r, known));
  return { kind: 'pick', word, choices: mix(r, [word.word, ...mix(r, set.filter((w) => w !== word.word)).slice(0, 3)]) };
}

/* ── math ──────────────────────────────────────────────────── */

const FOODS = ['🫐', '🍓', '🍎', '🌿'];
const FOLK = ['🦕', '🐢', '🦋', '🐚', '🥚'];
const COLORS = ['red', 'blue', 'yellow'] as const;

const flat = (shape: ShapeTile['shape'], turn: number, stretch: number, size: number, hue: number, ok: boolean, why: string): ShapeTile => ({ shape, turn, stretch, size, hue, ok, why });
const WHY: Record<string, string> = {
  circle: 'It is round. No corners.', square: '4 corners. 4 sides the same.', triangle: '3 corners. 3 sides.', rectangle: '4 square corners.', hexagon: '6 corners. 6 sides.',
  open: 'It has a gap. It is not closed.', bent: 'A side is bent.', star: 'Count the points. Too many.', oval: 'It is round, but too long.', kite: '4 corners, but they are pointy.',
  cube: 'All the faces are squares.', cone: 'It has one point.', cylinder: 'Two flat round ends.', sphere: 'It is round like a ball.',
};

function shapeRound(r: Rng, level: number): Round {
  const hue = () => int(r, 0, 5);
  const size = () => 0.7 + r() * 0.3;
  const tile = (shape: ShapeTile['shape'], ok: boolean, wild: boolean): ShapeTile =>
    flat(shape, wild ? one(r, [15, 40, 75, 110, 160, 200, 250, 320]) : 0, wild && (shape === 'triangle' || shape === 'rectangle') ? 0.55 + r() * 0.45 : 1, wild ? size() : 1, hue(), ok, WHY[shape]);
  if (level === 3) {
    const all: SolidName[] = ['cube', 'cone', 'cylinder', 'sphere'];
    const t = one(r, all);
    const others = mix(r, all.filter((s) => s !== t));
    const tiles = mix(r, [tile(t, true, false), tile(t, true, false), tile(t, true, false), ...others.map((s) => tile(s, false, false)), tile(others[0], false, false), tile(others[1], false, false), tile(others[2], false, false)]);
    return { kind: 'shapefind', ask: `${t}s`, rule: WHY[t], tiles };
  }
  if (level === 4) {
    const wantSolid = r() < 0.5;
    const solids = mix(r, ['cube', 'cone', 'cylinder', 'sphere', 'cube'] as SolidName[]).slice(0, 4);
    const flats = mix(r, ['circle', 'square', 'triangle', 'hexagon', 'rectangle'] as FlatName[]).slice(0, 5);
    const tiles = [...solids.map((s) => ({ ...tile(s, wantSolid, false), why: 'It is solid. You could hold it.' })), ...flats.map((s) => ({ ...tile(s, !wantSolid, false), why: 'It is flat, like paper.' }))];
    return { kind: 'shapefind', ask: wantSolid ? 'solid shapes' : 'flat shapes', rule: wantSolid ? 'Solid: you could hold it.' : 'Flat: like paper.', tiles: mix(r, tiles) };
  }
  if (level === 2 && r() < 0.5) {
    const n = one(r, [3, 4, 6]);
    const yes: FlatName[] = n === 3 ? ['triangle'] : n === 4 ? ['square', 'rectangle'] : ['hexagon'];
    const no = (['circle', 'triangle', 'square', 'rectangle', 'hexagon'] as FlatName[]).filter((s) => !yes.includes(s));
    const tiles = [0, 1, 2, 3].map((i) => tile(yes[i % yes.length], true, true)).concat([0, 1, 2, 3, 4].map((i) => tile(no[i % no.length], false, true)));
    return { kind: 'shapefind', ask: `shapes with ${n} corners`, rule: `Touch each corner. Look for ${n}.`, tiles: mix(r, tiles) };
  }
  const t: FlatName = level === 0 ? one(r, ['circle', 'square', 'triangle'] as const) : level === 1 ? one(r, ['triangle', 'rectangle', 'square', 'circle'] as const) : one(r, ['hexagon', 'rectangle'] as const);
  const wild = level > 0;
  const fakes: Record<FlatName, ShapeTile['shape'][]> = {
    triangle: ['open', 'bent', 'star', 'square', 'kite'], square: ['rectangle', 'kite', 'triangle', 'rectangle', 'circle'],
    rectangle: ['triangle', 'kite', 'hexagon', 'oval', 'triangle'], circle: ['oval', 'hexagon', 'oval', 'square', 'star'], hexagon: ['square', 'triangle', 'circle', 'star', 'rectangle'],
  };
  const plain = (['circle', 'square', 'triangle'] as const).filter((s) => s !== t);
  const no = wild ? fakes[t] : [plain[0], plain[1], plain[0], plain[1], plain[0]];
  const yes = [0, 1, 2, 3].map(() => tile(t, true, wild));
  // A square is a rectangle. If one ever shows up in a rectangle hunt it must count.
  return { kind: 'shapefind', ask: `${t}s`, rule: WHY[t], tiles: mix(r, [...yes, ...no.map((s) => tile(s, false, wild))]) };
}

function sortRound(r: Rng, level: number): Round {
  const byShape = level === 1 || (level >= 2 && r() < 0.5);
  const n = level >= 2 ? 3 : 2;
  const shapes = ['circle', 'square', 'triangle'] as const;
  const ids: string[] = mix(r, byShape ? shapes : COLORS).slice(0, n);
  const counts = mix(r, n === 2 ? one(r, [[2, 4], [3, 4], [5, 3]]) : one(r, [[1, 3, 4], [2, 3, 5], [2, 4, 3]]));
  const items: SortItem[] = ids.flatMap((id, i) => Array.from({ length: counts[i] }, () => ({
    // Colour is noise when she sorts by shape, and the other way round.
    shape: (byShape ? id : one(r, shapes)) as SortItem['shape'], color: byShape ? one(r, COLORS) : id, bin: id,
  })));
  const ask = level === 3 ? 'fewest' : 'most';
  const goal = ask === 'most' ? Math.max(...counts) : Math.min(...counts);
  return {
    kind: 'sort', ask, answer: ids[counts.indexOf(goal)], items: mix(r, items),
    bins: ids.map((id) => ({ id, label: id, color: byShape ? undefined : id, shape: byShape ? (id as SortItem['shape']) : undefined })),
  };
}

/* ── the one entry point ───────────────────────────────────── */

export function makeRound(skill: SkillId, level: number, r: Rng): Round {
  switch (skill) {
    case 'feed': {
      const food = one(r, FOODS);
      if (level === 0) return { kind: 'feed', target: int(r, 2, 5), start: 0, food };
      if (level === 1) return { kind: 'feed', target: int(r, 6, 10), start: 0, food };
      if (level === 2) { const start = int(r, 3, 6); return { kind: 'feed', target: start + int(r, 2, 10 - start), start, food }; }
      return { kind: 'feed', target: int(r, 11, 20), start: 0, food };
    }
    case 'tens':
      if (level === 0) return { kind: 'tens', target: int(r, 11, 14) };
      if (level === 1) return { kind: 'tens', target: int(r, 15, 19) };
      if (level === 2) return { kind: 'tens', target: int(r, 2, 10) * 10 };
      return { kind: 'tens', target: int(r, 2, 6) * 10 + int(r, 1, 9) };
    case 'nests': {
      const whole = level === 0 ? int(r, 3, 4) : level === 1 ? 5 : level === 2 ? int(r, 6, 7) : int(r, 8, 10);
      return { kind: 'nests', whole, ways: [2, 3, 3, 4][level], start: int(r, 0, whole) };
    }
    case 'cave': {
      const max = level < 2 ? 5 : 10;
      const mode = level === 0 ? 'in' : level === 1 ? 'out' : level === 2 ? one(r, ['in', 'out'] as const) : 'hidden';
      if (mode === 'in') { const a = int(r, 1, max - 1); const b = int(r, r() < 0.12 ? 0 : 1, max - a); return { kind: 'cave', mode, a, b, answer: a + b }; }
      // Partners of ten (K.OA.4) are the goal of the hidden level, so ten comes up half the time.
      const a = mode === 'hidden' && r() < 0.5 ? 10 : int(r, level < 2 ? 2 : 5, max);
      const b = int(r, 1, a - (mode === 'hidden' ? 1 : 0));
      return { kind: 'cave', mode, a, b, answer: a - b };
    }
    case 'compare': {
      const max = level === 0 ? 5 : 10;
      const a = int(r, 1, max);
      let b = a;
      if (r() > 0.25) { const near = [a - 2, a - 1, a + 1, a + 2].filter((v) => v >= 1 && v <= max); b = one(r, near); }
      return { kind: 'compare', a, b, numerals: level === 2, trick: level === 1, icon: one(r, FOLK) };
    }
    case 'hop': {
      if (level === 3) { const from = int(r, 0, 6); const by = int(r, 2, Math.min(4, 10 - from)); return { kind: 'hop', from: from * 10, by, step: 10, lo: 0, hi: 100 }; }
      if (level === 4) { const ten = int(r, 2, 9) * 10; const from = ten - int(r, 1, 3); const by = int(r, 3, 5); return { kind: 'hop', from, by, step: 1, lo: ten - 5, hi: ten + 5 }; }
      const lo = level === 2 ? 10 : 0;
      const back = level > 0 && r() < 0.4;
      const by = level === 0 ? int(r, 1, 3) : int(r, 2, 5);
      const from = back ? int(r, lo + by, lo + 10) : int(r, lo + (level === 0 ? 1 : 0), lo + 10 - by);
      return { kind: 'hop', from, by: back ? -by : by, step: 1, lo, hi: lo + 10 };
    }
    case 'lineup': {
      if (level === 3) {
        const pairs = [['🪨', '🍃'], ['🐘', '🐭'], ['🚚', '🧢'], ['🍉', '🍓'], ['🛁', '🧦'], ['🚲', '🎈']];
        const [heavy, light] = one(r, pairs);
        return { kind: 'weigh', heavy, light, heavyLeft: r() < 0.5, ask: one(r, ['heavier', 'lighter'] as const) };
      }
      const n = level === 2 ? 3 : 2;
      const lens = mix(r, n === 3 ? one(r, [[4, 5, 6], [3, 5, 6], [4, 6, 7]]) : level === 0 ? one(r, [[3, 6], [4, 7]]) : one(r, [[4, 5], [5, 6], [5, 7]]));
      const longest = Math.max(...lens);
      // Past level 0 the short one is pushed forward, so its tip sticks out furthest.
      const items = lens.map((len) => ({ len, off: level === 0 ? 0 : len === longest ? 0 : Math.min(10 - len, longest - len + 1), hue: 0 }));
      const hues = mix(r, [0, 1, 2]);
      return { kind: 'lineup', ask: r() < 0.6 ? 'longest' : 'shortest', items: items.map((it, i) => ({ ...it, hue: hues[i] })) };
    }
    case 'sort': return sortRound(r, level);
    case 'shapefind': return shapeRound(r, level);
    case 'shapebuild': {
      const pic = one(r, PICTURES[level]);
      return { kind: 'shapebuild', cells: pic.cells, blocks: pic.blocks, lines: level === 0, name: pic.name };
    }
    case 'writenum':
      if (level === 0) return { kind: 'trace', text: String(int(r, 0, 5)), mode: 'path' };
      if (level === 1) return { kind: 'trace', text: String(int(r, 6, 9)), mode: 'path' };
      if (level === 2) return { kind: 'trace', text: String(int(r, 10, 20)), mode: 'dots' };
      { const count = int(r, 3, 12); return { kind: 'trace', text: String(count), mode: 'memory', show: { icon: one(r, FOLK), count } }; }
    case 'writeletter': {
      if (level === 0) return { kind: 'trace', text: one(r, 'cloitvu'.split('')), mode: 'path' };
      if (level === 1) return { kind: 'trace', text: one(r, 'abdefghjkmnpqrswxyz'.split('')), mode: 'path' };
      if (level === 2) return { kind: 'trace', text: one(r, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')), mode: 'dots' };
      const w = one(r, ofKind('cvc'));
      return { kind: 'trace', text: w.word[0], mode: 'memory', show: { icon: w.icon, count: 1, word: w.word } };
    }
    case 'build': {
      const pool = [ofKind('cvc'), ofKind('cvc'), ofKind('digraph'), ofKind('blend'), ofKind('long')][level];
      const word = one(r, pool);
      const extra = level === 0 ? [] : level === 2 ? mix(r, TEAMS).slice(0, 2) : level === 4 ? mix(r, [...LONG, 'e']).slice(0, 3) : VOWELS;
      return { kind: 'build', word, tray: tray(r, word.parts, level === 0 ? 5 : level === 1 ? 8 : 9, extra) };
    }
    case 'read': {
      const pool = level < 2 ? ofKind('cvc') : level === 2 ? ofKind('digraph', 'blend') : ofKind('long');
      const word = one(r, pool);
      const all = level < 2 ? pool : level === 2 ? ofKind('digraph', 'blend', 'cvc') : ofKind('long', 'cvc');
      const others = mix(r, all.filter((w) => w.word !== word.word)).map((w) => ({ w, d: wordDistance(w, word) + (w.word[0] === word.word[0] ? -0.5 : 0) }));
      const foils = level === 0 ? others.filter((o) => o.d >= 3 && o.w.word[0] !== word.word[0]) : others.sort((x, y) => x.d - y.d);
      return { kind: 'read', word, choices: mix(r, [word, ...foils.slice(0, level === 0 ? 2 : 3).map((o) => o.w)]) };
    }
    case 'pick': return pickRound(r, level);
    case 'missing': {
      const pool = level < 3 ? ofKind('cvc') : ofKind('digraph', 'long').filter((w) => w.parts.some((p) => p.length > 1));
      const word = one(r, pool);
      const at = level === 0 ? 0 : level === 1 ? word.parts.length - 1 : level === 2 ? 1 : word.parts.findIndex((p) => p.length > 1);
      const answer = word.parts[at];
      // Never offer a letter that makes a different real word of the bank with the same picture clue open to debate.
      const foils = level === 3 ? mix(r, LONG.includes(answer) ? LONG : TEAMS).filter(unlike([answer])) : uniq([...nearParts(answer), ...mix(r, ['m', 's', 't', 'p', 'l'])]).filter(unlike([answer]));
      return { kind: 'missing', word, at, choices: mix(r, [answer, ...foils.slice(0, level === 2 ? 4 : 3)]) };
    }
    case 'ladder': {
      const chain = one(r, LADDERS[level]);
      const from = chain.length > 4 ? int(r, 0, chain.length - 4) : 0;
      let words = chain.slice(from, from + 4);
      if (r() < 0.5) words = [...words].reverse();
      const steps = words.map(getWord);
      const trays = steps.slice(1).map((w, i) => {
        const at = w.parts.findIndex((p, j) => p !== steps[i].parts[j]);
        const p = w.parts[at];
        const bad = nearParts(p).filter((x) => x !== steps[i].parts[at]);
        return mix(r, [p, ...uniq([...bad, 's', 'm', 'l', 't']).filter((x) => unlike([p])(x) && x !== steps[i].parts[at]).slice(0, 3)]);
      });
      return { kind: 'ladder', steps, trays, onlyAt: level === 0 ? 0 : level === 1 ? 2 : null };
    }
    case 'heart': {
      if (level === 3) { const cloze = one(r, CLOZES); return { kind: 'cloze', cloze, choices: mix(r, [cloze.answer, ...cloze.foils]) }; }
      const heart = one(r, HEART_WORDS[level]);
      const letters = heart.word.split('');
      return { kind: 'heart', heart, tray: tray(r, letters, Math.max(5, letters.length + 3), ['u', 'e', 'o']) };
    }
    case 'wordsort': {
      const set = one(r, WORD_SORTS[level]);
      const each = set.bins.length === 3 ? 2 : 3;
      const items = set.bins.flatMap((b) => mix(r, set.words[b.id]).slice(0, each).map((word) => ({ word, bin: b.id })));
      return { kind: 'wordsort', bins: set.bins, items: mix(r, items) };
    }
    case 'sentence': return sentenceRound(r, level);
    case 'scene': return sceneRound(r, level);
    case 'twins': {
      const letters = mix(r, TWIN_SETS[level]).slice(0, 4);
      return {
        kind: 'twins',
        rows: letters.map((l) => ({ big: l.toUpperCase(), choices: mix(r, [l, ...mix(r, level === 2 ? 'bdpqg'.split('') : [...(NEAR[l] ?? []), ...TWIN_SETS[level]]).filter((x, i, a) => x !== l && x.length === 1 && a.indexOf(x) === i).slice(0, 3)]) })),
      };
    }
  }
}

/** Every way a round could be unfair to a child. Returns problems; empty means playable. */
export function auditRound(q: Round): string[] {
  const bad: string[] = [];
  const need = (ok: boolean, msg: string) => { if (!ok) bad.push(msg); };
  const spells = (parts: string[], t: string[]) => { const left = [...t]; return parts.every((p) => { const i = left.indexOf(p); if (i < 0) return false; left.splice(i, 1); return true; }); };
  const distinct = (list: unknown[]) => new Set(list.map((x) => JSON.stringify(x))).size === list.length;
  switch (q.kind) {
    case 'feed': need(q.target > q.start && q.target <= 20, 'feed range'); break;
    case 'tens': need(q.target >= 11 && q.target <= 100, 'tens range'); break;
    case 'nests': need(q.whole + 1 >= q.ways && q.whole <= 10, 'nests ways'); break;
    case 'cave': need(q.answer >= 0 && q.answer <= 10 && q.a <= 10 && (q.mode === 'in' ? q.a + q.b : q.a - q.b) === q.answer, 'cave sum'); break;
    case 'compare': need(q.a >= 1 && q.b >= 1 && q.a <= 10 && q.b <= 10, 'compare range'); break;
    case 'hop': { const end = q.from + q.by * q.step; need(end >= q.lo && end <= q.hi && q.from >= q.lo && q.from <= q.hi && q.by !== 0 && end <= 100 , 'hop leaves the path'); break; }
    case 'lineup': need(distinct(q.items.map((i) => i.len)) && distinct(q.items.map((i) => i.hue)) && q.items.every((i) => i.len + i.off <= 10), 'lineup'); break;
    case 'weigh': need(q.heavy !== q.light, 'weigh'); break;
    case 'sort': {
      const n = q.bins.map((b) => q.items.filter((i) => i.bin === b.id).length);
      const goal = q.ask === 'most' ? Math.max(...n) : Math.min(...n);
      need(n.filter((v) => v === goal).length === 1 && n.every((v) => v <= 10) && n[q.bins.findIndex((b) => b.id === q.answer)] === goal, 'sort tie');
      break;
    }
    case 'shapefind': need(q.tiles.length === 9 && q.tiles.some((t) => t.ok) && q.tiles.some((t) => !t.ok), 'shape count'); if (q.ask === 'rectangles') need(!q.tiles.some((t) => t.shape === 'square' && !t.ok), 'a square is a rectangle'); break;
    case 'shapebuild': need(solve(q.cells, q.blocks), `cannot fill ${q.name}`); break;
    case 'trace': need(q.text.length > 0 && q.text.length <= 2, 'trace'); break;
    case 'build': need(spells(q.word.parts, q.tray), `tray cannot spell ${q.word.word}`); need(q.tray.length > q.word.parts.length, 'no foils'); need(q.tray.every((t) => q.word.parts.includes(t) || !q.word.parts.some((p) => soundsAlike(p, t))), `sound-alike tile for ${q.word.word}`); break;
    case 'read': need(q.choices.filter((c) => c.word === q.word.word).length === 1 && q.choices.length >= 3 && distinct(q.choices.map((c) => c.icon)), 'read choices'); break;
    case 'pick': need(q.choices.filter((c) => c === q.word.word).length === 1 && q.choices.length >= 2 && distinct(q.choices), 'pick choices'); need(!q.choices.some((c) => c !== q.word.word && bySound(c) === bySound(q.word.word)), `sound-alike for ${q.word.word}`); break;
    case 'missing': need(q.choices.filter((c) => c === q.word.parts[q.at]).length === 1 && q.choices.length >= 4 && distinct(q.choices), 'missing choices'); need(!q.choices.some((c) => soundsAlike(c, q.word.parts[q.at])), `sound-alike for ${q.word.word}`); break;
    case 'ladder':
      need(q.steps.length >= 2, 'ladder length');
      q.steps.slice(1).forEach((w, i) => {
        const diff = w.parts.map((p, j) => (p !== q.steps[i].parts[j] ? j : -1)).filter((j) => j >= 0);
        need(w.parts.length === q.steps[i].parts.length && diff.length === 1, `ladder ${q.steps[i].word}>${w.word}`);
        need(q.onlyAt === null || diff[0] === q.onlyAt, 'ladder position');
        need(q.trays[i].includes(w.parts[diff[0]]) && q.trays[i].length === 4 && distinct(q.trays[i]) && !q.trays[i].some((t) => soundsAlike(t, w.parts[diff[0]])), 'ladder tray');
      });
      break;
    case 'heart': need(spells(q.heart.word.split(''), q.tray) && q.heart.sentence.toLowerCase().replace(/[^a-z ]/g, '').split(' ').includes(q.heart.word), `heart ${q.heart.word}`); break;
    case 'cloze': need(distinct(q.choices) && q.choices.includes(q.cloze.answer), 'cloze'); break;
    case 'wordsort': need(distinct(q.items.map((i) => i.word)) && q.bins.every((b) => q.items.some((i) => i.bin === b.id)), 'wordsort'); break;
    case 'sentence': need(spells(q.words, q.tiles) && /^[A-Z]/.test(q.words[0]) && q.words.filter((w) => /^[A-Z]/.test(w)).length === 1, 'sentence'); break;
    case 'scene': need(distinct(q.choices) && q.choices.filter((c) => sceneText(c) === q.text).length === 1, 'scene'); break;
    case 'twins': need(q.rows.length === 4 && q.rows.every((x) => distinct(x.choices) && x.choices.length >= 3 && x.choices.includes(x.big.toLowerCase())), 'twins'); break;
  }
  return bad;
}
