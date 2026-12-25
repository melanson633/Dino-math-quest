import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FLAT_FILL, Panel, PULSE, Tap, type ActProps } from './kit';
import { center, corners, key, placements, shapeCells, turnsOf, type Block, type TriCell } from './blocks';
import { GLYPHS } from './glyphs';
import type { ShapeTile } from './rounds';
import { playTap } from '../lib/audio';

type Pt = [number, number];
const ring = (n: number, r: number, from = -90): Pt[] => Array.from({ length: n }, (_, i) => { const a = ((from + (360 / n) * i) * Math.PI) / 180; return [50 + r * Math.cos(a), 50 + r * Math.sin(a)]; });
const POINTS: Partial<Record<ShapeTile['shape'], Pt[]>> = {
  triangle: ring(3, 44), square: [[18, 18], [82, 18], [82, 82], [18, 82]], rectangle: [[8, 27], [92, 27], [92, 73], [8, 73]], hexagon: ring(6, 42, 0), kite: [[50, 6], [76, 50], [50, 94], [24, 50]],
  star: ring(5, 45).flatMap((p, i) => [p, ring(5, 19, -54)[i]]),
};

export function ShapeArt({ t, dots }: { t: ShapeTile; dots: boolean }) {
  const f = FLAT_FILL[t.hue], line = { stroke: '#334155', strokeWidth: 3, strokeLinejoin: 'round' as const };
  const pts = POINTS[t.shape];
  const wide = t.shape === 'rectangle' ? `scale(1 ${t.stretch})` : `scale(${t.stretch} 1)`;
  let art: React.ReactNode;
  if (pts) art = <><polygon points={pts.map((p) => p.join(',')).join(' ')} fill={f} {...line} />{dots && t.shape !== 'star' && pts.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="6" fill="#0f172a" />)}</>;
  else if (t.shape === 'circle') art = <circle cx="50" cy="50" r="40" fill={f} {...line} />;
  else if (t.shape === 'oval') art = <ellipse cx="50" cy="50" rx="44" ry="24" fill={f} {...line} />;
  else if (t.shape === 'open') art = <path d="M38 27 L12 74 L88 74 L55 14" fill="none" {...line} strokeWidth={7} strokeLinecap="round" stroke={f} />;
  else if (t.shape === 'bent') art = <path d="M50 8 L12 74 Q50 98 88 74 Q82 34 50 8Z" fill={f} {...line} />;
  else if (t.shape === 'cube') art = <g {...line}><path d="M14 34 H66 V88 H14Z" fill={f} /><path d="M14 34 L34 14 H86 L66 34Z" fill="#fff" fillOpacity=".75" /><path d="M66 34 L86 14 V68 L66 88Z" fill={f} style={{ filter: 'brightness(.8)' }} /></g>;
  else if (t.shape === 'cylinder') art = <g {...line}><path d="M22 24 V78 A28 11 0 0 0 78 78 V24" fill={f} /><ellipse cx="50" cy="24" rx="28" ry="11" fill="#fff" fillOpacity=".8" /></g>;
  else if (t.shape === 'cone') art = <g {...line}><path d="M50 8 L18 78 A32 12 0 0 0 82 78Z" fill={f} /><path d="M18 78 A32 12 0 0 1 82 78" fill="none" strokeDasharray="4 5" /></g>;
  else art = <g {...line}><circle cx="50" cy="50" r="40" fill={f} /><ellipse cx="50" cy="50" rx="40" ry="12" fill="none" strokeDasharray="4 5" /><ellipse cx="36" cy="32" rx="10" ry="7" fill="#fff" stroke="none" /></g>;
  return (
    <svg viewBox="0 0 100 100" className="h-full w-full" aria-hidden="true">
      <g transform={`translate(50 50) rotate(${t.turn}) scale(${t.size}) ${wide} translate(-50 -50)`}>{art}</g>
    </svg>
  );
}

export function ShapeFindAct({ q, guide, done, miss, tell, win }: ActProps<'shapefind'>) {
  const [got, setGot] = useState<number[]>([]);
  const [slip, setSlip] = useState<number[]>([]);
  const all = q.tiles.filter((t) => t.ok).length;
  return (
    <Panel>
      <p className="text-center text-3xl font-black text-slate-800 sm:text-4xl">Tap all the {q.ask}.</p>
      <p className="mb-3 flex min-h-[40px] items-center justify-center gap-2">
        {Array.from({ length: all }, (_, i) => <span key={i} className={`h-5 w-5 rounded-full border-4 border-emerald-500 ${i < got.length ? 'bg-emerald-500' : 'bg-white'}`} />)}
        {guide && <span className="ml-2 text-lg font-bold text-sky-800">{q.rule}</span>}
      </p>
      <div className="mx-auto grid max-w-[560px] grid-cols-3 gap-3">
        {q.tiles.map((t, i) => (
          <button key={i} type="button" aria-label={`shape ${i + 1}`} data-ok={t.ok} data-testid={`shape-${i}`} disabled={done || got.includes(i)}
            onClick={() => {
              playTap();
              if (!t.ok) { setSlip([...slip, i]); miss(t.why); return; }
              const next = [...got, i]; setGot(next);
              if (next.length === all) win(q.rule); else tell(null);
            }}
            className={`aspect-square rounded-3xl border-4 p-2 active:scale-95 ${got.includes(i) ? 'border-emerald-500 bg-emerald-100' : slip.includes(i) ? 'border-amber-300 bg-amber-50' : 'border-slate-200 bg-white'} ${guide && t.ok && !got.includes(i) ? PULSE : ''}`}>
            <ShapeArt t={t} dots={got.includes(i) || slip.includes(i)} />
          </button>
        ))}
      </div>
    </Panel>
  );
}

const BLOCK_FILL: Record<Block, string> = { triangle: '#4ade80', rhombus: '#60a5fa', trapezoid: '#f87171', hexagon: '#facc15' };
const poly = (c: TriCell) => corners(c).map((p) => p.join(',')).join(' ');
const middle = (cells: TriCell[]): Pt => { const m = cells.map(center); return [m.reduce((a, p) => a + p[0], 0) / m.length, m.reduce((a, p) => a + p[1], 0) / m.length]; };

function BlockArt({ block, turn, unit }: { block: Block; turn: number; unit: number }) {
  const cells = shapeCells(block, turn);
  const [cx, cy] = middle(cells);
  return (
    <svg viewBox={`${cx - 1.05} ${cy - 1.05} 2.1 2.1`} width={unit * 2.1} height={unit * 2.1} className="pointer-events-none" aria-hidden="true">
      {cells.map((c) => <polygon key={key(c)} points={poly(c)} fill={BLOCK_FILL[block]} stroke={BLOCK_FILL[block]} strokeWidth=".03" />)}
    </svg>
  );
}

export function ShapeBuildAct({ q, guide, done, miss, tell, win }: ActProps<'shapebuild'>) {
  const [laid, setLaid] = useState<{ block: Block; cells: TriCell[] }[]>([]);
  const [turns, setTurns] = useState<Partial<Record<Block, number>>>({});
  const [held, setHeld] = useState<{ block: Block; x: number; y: number; moved: boolean } | null>(null);
  const [picked, setPicked] = useState<Block>(q.blocks[0]);
  const slips = useRef(0);
  const svg = useRef<SVGSVGElement>(null);
  const box = useMemo(() => {
    const p = q.cells.flatMap(corners); const x = p.map((v) => v[0]), y = p.map((v) => v[1]);
    return { x: Math.min(...x) - 0.15, y: Math.min(...y) - 0.15, w: Math.max(...x) - Math.min(...x) + 0.3, h: Math.max(...y) - Math.min(...y) + 0.3 };
  }, [q]);
  const open = useMemo(() => { const o = new Set(q.cells.map(key)); laid.forEach((l) => l.cells.forEach((c) => o.delete(key(c)))); return o; }, [laid, q]);
  const turnOf = (b: Block) => turns[b] ?? 0;
  const unit = Math.min(100, 460 / box.w, 330 / box.h);

  const lay = (block: Block, clientX: number, clientY: number) => {
    const el = svg.current; if (!el || done) return;
    const r = el.getBoundingClientRect();
    const x = box.x + ((clientX - r.left) / r.width) * box.w, y = box.y + ((clientY - r.top) / r.height) * box.h;
    if (x < box.x - 0.6 || y < box.y - 0.6 || x > box.x + box.w + 0.6 || y > box.y + box.h + 0.6) return;
    const near = (t: number) => placements(block, t, open).map((cells) => { const m = middle(cells); return { cells, d: Math.hypot(m[0] - x, m[1] - y) }; }).sort((a, b) => a.d - b.d)[0];
    const best = near(turnOf(block));
    if (best && best.d < 0.85) {
      playTap();
      const next = [...laid, { block, cells: best.cells }]; setLaid(next);
      if (next.reduce((n, l) => n + l.cells.length, 0) === q.cells.length) win(<>You made it with {next.length} blocks!</>); else tell(null);
      return;
    }
    const other = Array.from({ length: turnsOf[block] }, (_, t) => near(t)).some((p) => p && p.d < 0.85);
    const note = other ? <>It fits if you turn it ↻</> : <>That one is too big there. Try another.</>;
    slips.current += 1;
    // Trying a block and finding it does not fit is the work itself, so it is not a slip until it piles up.
    if (slips.current % 5 === 0) miss(note); else tell(note);
  };
  const stuck = !done && open.size > 0 && !q.blocks.some((b) => Array.from({ length: 6 }, (_, t) => placements(b, t, open)).some((p) => p.length > 0));

  return (
    <Panel className="touch-none select-none">
      <div className="flex min-h-[250px] items-center justify-center rounded-3xl bg-sky-50 p-2">
        <svg ref={svg} data-testid="blocks-board" viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`} width={unit * box.w} height={unit * box.h} className="h-auto max-w-full" onClick={(e) => lay(picked, e.clientX, e.clientY)}>
          {q.cells.map((c) => <polygon key={key(c)} points={poly(c)} fill="#cbd5e1" stroke={q.lines || guide ? '#fff' : '#cbd5e1'} strokeWidth={q.lines || guide ? 0.05 : 0.02} />)}
          {laid.map((l, i) => (
            <g key={i} data-testid="laid" onClick={(e) => { e.stopPropagation(); if (!done) { playTap(); setLaid(laid.filter((_, j) => j !== i)); } }}>
              {l.cells.map((c) => <polygon key={key(c)} points={poly(c)} fill={BLOCK_FILL[l.block]} stroke={BLOCK_FILL[l.block]} strokeWidth=".02" />)}
              {l.cells.flatMap((c) => { const p = corners(c); return [[p[0], p[1]], [p[1], p[2]], [p[2], p[0]]].filter(([a, b]) => !l.cells.some((o) => o !== c && corners(o).filter((v) => [a, b].some((w) => Math.hypot(v[0] - w[0], v[1] - w[1]) < 1e-6)).length === 2)).map(([a, b], j) => <line key={`${key(c)}${j}`} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="#1e293b" strokeWidth=".05" strokeLinecap="round" />); })}
            </g>
          ))}
        </svg>
      </div>
      <p className="my-2 min-h-[32px] text-center text-xl font-bold text-slate-600">{stuck ? 'No block fits now. Tap one to take it back.' : 'Drag a block up. Tap ↻ to turn it.'}</p>
      <div className="flex justify-center gap-2 sm:gap-3">
        {q.blocks.map((b) => (
          <div key={b} className="flex min-w-0 max-w-[124px] flex-1 flex-col items-center gap-2">
            <div role="button" tabIndex={0} aria-label={b} data-testid={`block-${b}`}
              onPointerDown={(e) => { if (done) return; e.currentTarget.setPointerCapture(e.pointerId); setPicked(b); setHeld({ block: b, x: e.clientX, y: e.clientY, moved: false }); }}
              onPointerMove={(e) => setHeld((h) => (h && h.block === b ? { ...h, moved: h.moved || Math.hypot(e.clientX - h.x, e.clientY - h.y) > 8, x: e.clientX, y: e.clientY } : h))}
              onPointerUp={(e) => { if (held?.moved) lay(b, e.clientX, e.clientY); setHeld(null); }} onPointerCancel={() => setHeld(null)}
              className={`flex aspect-square w-full touch-none items-center justify-center overflow-hidden rounded-2xl border-4 bg-white p-1 ${picked === b ? 'border-sky-500' : 'border-slate-200'}`}>
              <BlockArt block={b} turn={turnOf(b)} unit={44} />
            </div>
            {turnsOf[b] > 1 && <Tap aria-label={`turn ${b}`} data-testid={`turn-${b}`} onClick={() => { playTap(); setPicked(b); setTurns({ ...turns, [b]: turnOf(b) + 1 }); }} className="min-h-[52px] w-full max-w-[84px] text-3xl">↻</Tap>}
          </div>
        ))}
      </div>
      {held?.moved && <div className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-1/2 opacity-80" style={{ left: held.x, top: held.y }}><BlockArt block={held.block} turn={turnOf(held.block)} unit={(svg.current?.getBoundingClientRect().width ?? unit * box.w) / box.w} /></div>}
    </Panel>
  );
}

/* ── writing ───────────────────────────────────────────────── */

const STEP = 3.5;
/** Points along each stroke. Following them in order is what makes the letter formed, not just coloured in. */
function samplePath(d: string, dx: number): Pt[] {
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  p.setAttribute('d', d);
  const len = p.getTotalLength(), n = Math.max(1, Math.round(len / STEP));
  return Array.from({ length: n + 1 }, (_, i) => { const q = p.getPointAtLength((len * i) / n); return [q.x + dx, q.y]; });
}

export function TraceAct({ q, guide, done, miss, tell, win }: ActProps<'trace'>) {
  const strokes = useMemo(() => q.text.split('').flatMap((ch, i) => (GLYPHS[ch] ?? []).map((d) => ({ d, dx: i * 62, pts: samplePath(d, i * 62) }))), [q.text]);
  const [s, setS] = useState(0);
  const [at, setAt] = useState(0);
  const pos = useRef({ s: 0, at: 0, off: 0 });
  const [ink, setInk] = useState<Pt[][]>([]);
  const svg = useRef<SVGSVGElement>(null);
  const down = useRef(false);
  const w = q.text.length * 62;
  const showPath = q.mode !== 'memory' || guide || done;
  const cur = strokes[s];
  const next = cur?.pts[Math.min(at + 1, cur.pts.length - 1)];
  useEffect(() => { pos.current = { s: 0, at: 0, off: 0 }; }, [q]);

  const point = (e: React.PointerEvent): Pt => { const r = svg.current!.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * (w + 10) - 5, ((e.clientY - r.top) / r.height) * 116 - 2]; };
  const follow = (p: Pt) => {
    const st = strokes[pos.current.s]; if (!st || done) return;
    const reach = q.mode === 'memory' ? 15 : 12;
    let a = pos.current.at, hit = false;
    // At most three points per move, so a finger cannot jump over a retrace.
    for (let i = 0; i < 3; i++) {
      const t = st.pts[a + 1];
      if (!t || Math.hypot(t[0] - p[0], t[1] - p[1]) >= reach) break;
      a++; hit = true;
    }
    if (hit) pos.current.off = 0; else pos.current.off += 1;
    pos.current.at = a; setAt(a);
    if (a >= st.pts.length - 1) {
      const n = pos.current.s + 1;
      pos.current = { s: n, at: 0, off: 0 }; setS(n); setAt(0); down.current = false;
      if (n >= strokes.length) win(q.show?.word ? <>{q.text} is for {q.show.word} {q.show.icon}</> : <>You wrote {q.text}!</>);
    }
  };
  return (
    <Panel className="select-none">
      {q.show && (
        <div className="mb-2 flex min-h-[90px] flex-wrap items-center justify-center gap-1.5 text-4xl">
          {q.show.word ? <><span className="text-7xl">{q.show.icon}</span><span className="font-read ml-3 text-6xl font-bold"><span className="rounded-xl border-4 border-dashed border-amber-400 px-4 text-amber-500">{done ? q.text : '?'}</span>{q.show.word.slice(1)}</span></>
            : <span className="grid grid-cols-5 gap-1.5 sm:grid-cols-10">{Array.from({ length: q.show.count }, (_, i) => <span key={i}>{q.show!.icon}</span>)}</span>}
        </div>
      )}
      <svg ref={svg} data-testid="trace-pad" viewBox={`-5 -2 ${w + 10} 116`} className="mx-auto block max-h-[46dvh] w-full max-w-[460px] touch-none rounded-3xl bg-amber-50"
        onPointerDown={(e) => { if (done) return; e.currentTarget.setPointerCapture(e.pointerId); down.current = true; const p = point(e); setInk((k) => [...k, [p]]); follow(p); }}
        onPointerMove={(e) => { if (!down.current) return; const p = point(e); setInk((k) => [...k.slice(0, -1), [...(k[k.length - 1] ?? []), p]]); follow(p); }}
        onPointerUp={() => {
          if (down.current && pos.current.off > 14 && !done) {
            setInk([]); pos.current = { ...pos.current, at: 0, off: 0 }; setAt(0);
            miss(<>Start at the green dot. Follow it.</>);
          } else if (!done && down.current) tell(null);
          down.current = false;
        }}>
        <path d={`M-5 10 H${w + 5} M-5 80 H${w + 5}`} stroke="#93c5fd" strokeWidth="1" /><path d={`M-5 45 H${w + 5}`} stroke="#93c5fd" strokeWidth="1" strokeDasharray="4 4" />
        {showPath && strokes.map((k, i) => <path key={i} d={k.d} transform={`translate(${k.dx} 0)`} fill="none" stroke={i < s || done ? '#34d399' : '#e2e8f0'} strokeWidth={q.mode === 'path' || done ? 11 : 5} strokeDasharray={q.mode === 'path' || i < s || done ? undefined : '1 9'} strokeLinecap="round" strokeLinejoin="round" />)}
        {ink.map((k, i) => <polyline key={i} points={k.map((p) => p.join(',')).join(' ')} fill="none" stroke="#0ea5e9" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" opacity={done ? 0.35 : 0.8} />)}
        {cur && !done && next && (
          <>
            {showPath && at < cur.pts.length - 4 && (() => { const a = cur.pts[at], b = cur.pts[Math.min(at + 4, cur.pts.length - 1)]; const ang = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI; return <path d="M7 -4 L14 0 L7 4" transform={`translate(${a[0]} ${a[1]}) rotate(${ang})`} fill="none" stroke="#15803d" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />; })()}
            {(showPath || at === 0) && <circle cx={cur.pts[at][0]} cy={cur.pts[at][1]} r="6" fill="#16a34a" data-testid="trace-dot" data-next={`${next[0].toFixed(1)},${next[1].toFixed(1)}`}><animate attributeName="r" values="5;7;5" dur="1.2s" repeatCount="indefinite" /></circle>}
          </>
        )}
      </svg>
    </Panel>
  );
}
