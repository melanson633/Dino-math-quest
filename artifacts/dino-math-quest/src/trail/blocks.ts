/**
 * Pattern blocks on a triangle grid. A picture is a set of small triangles; a
 * block is a few triangles joined. Any fill that covers the picture is right,
 * so there are many answers, as there are with real wooden blocks (K.G.6).
 */
export type Block = 'triangle' | 'rhombus' | 'trapezoid' | 'hexagon';
/** Triangle in row `r`, position `i`; it points up when r + i is even. */
export interface TriCell { r: number; i: number }

const H = Math.sqrt(3) / 2;
export const isUp = (c: TriCell) => (((c.r + c.i) % 2) + 2) % 2 === 0;
export const key = (c: TriCell) => `${c.r},${c.i}`;
export function corners(c: TriCell): [number, number][] {
  const x = c.i / 2, y = c.r * H;
  return isUp(c) ? [[x + 0.5, y], [x, y + H], [x + 1, y + H]] : [[x, y], [x + 1, y], [x + 0.5, y + H]];
}
export function center(c: TriCell): [number, number] {
  const p = corners(c);
  return [(p[0][0] + p[1][0] + p[2][0]) / 3, (p[0][1] + p[1][1] + p[2][1]) / 3];
}

/** Six turns of each block, as cells relative to the first. Built by walking around one grid point. */
const RING: TriCell[] = [{ r: 0, i: 0 }, { r: 0, i: 1 }, { r: 0, i: 2 }, { r: 1, i: 2 }, { r: 1, i: 1 }, { r: 1, i: 0 }];
// All six touch the point (1, H): up, down, up on row 0; down, up, down on row 1.
const SIZE: Record<Block, number> = { triangle: 1, rhombus: 2, trapezoid: 3, hexagon: 6 };
export function shapeCells(block: Block, turn: number): TriCell[] {
  const t = ((turn % 6) + 6) % 6;
  return Array.from({ length: SIZE[block] }, (_, k) => RING[(t + k) % 6]);
}
export const turnsOf: Record<Block, number> = { triangle: 2, rhombus: 3, trapezoid: 6, hexagon: 1 };

/** Moves that keep every triangle pointing the way it was drawn. */
export const slide = (cells: TriCell[], dr: number, di: number): TriCell[] => cells.map((c) => ({ r: c.r + dr, i: c.i + di }));

export function placements(block: Block, turn: number, open: Set<string>): TriCell[][] {
  const shape = shapeCells(block, turn);
  const out: TriCell[][] = [];
  for (const k of open) {
    const [r, i] = k.split(',').map(Number);
    const dr = r - shape[0].r, di = i - shape[0].i;
    if ((dr + di) % 2 !== 0) continue;
    const moved = slide(shape, dr, di);
    if (moved.every((c) => open.has(key(c)))) out.push(moved);
  }
  return out;
}

export function solve(cells: TriCell[], blocks: Block[]): boolean {
  const go = (open: Set<string>): boolean => {
    if (open.size === 0) return true;
    const first = [...open].sort((a, b) => { const [r1, i1] = a.split(',').map(Number), [r2, i2] = b.split(',').map(Number); return r1 - r2 || i1 - i2; })[0];
    for (const b of blocks) for (let t = 0; t < 6; t++) for (const p of placements(b, t, open)) {
      if (!p.some((c) => key(c) === first)) continue;
      const next = new Set(open); p.forEach((c) => next.delete(key(c)));
      if (go(next)) return true;
    }
    return false;
  };
  return go(new Set(cells.map(key)));
}

const row = (r: number, from: number, to: number): TriCell[] => Array.from({ length: to - from + 1 }, (_, k) => ({ r, i: from + k }));
export interface Picture { name: string; cells: TriCell[]; blocks: Block[] }
const hexagon = [...row(0, 0, 2), ...row(1, 0, 2)];
export const PICTURES: Picture[][] = [
  [
    { name: 'long block', cells: row(0, 0, 3), blocks: ['triangle', 'rhombus'] },
    { name: 'boat', cells: row(0, 1, 5), blocks: ['triangle', 'rhombus', 'trapezoid'] },
    { name: 'big triangle', cells: [...row(0, 2, 2), ...row(1, 1, 3)], blocks: ['triangle', 'trapezoid'] },
    { name: 'hexagon', cells: hexagon, blocks: ['triangle', 'trapezoid'] },
  ],
  [
    { name: 'hexagon', cells: hexagon, blocks: ['rhombus', 'trapezoid'] },
    { name: 'gem', cells: [...row(0, 2, 2), ...row(1, 1, 3), ...row(2, 1, 3), ...row(3, 2, 2)], blocks: ['rhombus', 'trapezoid', 'triangle'] },
    { name: 'big rhombus', cells: [...row(0, 2, 5), ...row(1, 1, 4)], blocks: ['rhombus', 'triangle'] },
  ],
  [
    { name: 'fish', cells: [...hexagon, ...row(0, 4, 5), ...row(1, 4, 5)], blocks: ['hexagon', 'trapezoid', 'rhombus', 'triangle'] },
    { name: 'tree', cells: [...row(0, 4, 4), ...row(1, 3, 5), ...row(2, 2, 6), ...row(3, 3, 5)], blocks: ['hexagon', 'trapezoid', 'rhombus', 'triangle'] },
    { name: 'star', cells: [...row(0, 4, 4), ...row(1, 2, 6), ...row(2, 2, 6), ...row(3, 4, 4)], blocks: ['hexagon', 'trapezoid', 'rhombus', 'triangle'] },
  ],
];
