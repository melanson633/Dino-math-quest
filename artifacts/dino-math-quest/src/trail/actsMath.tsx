import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { CheckButton, Panel, PULSE, SORT_FILL, Tap, type ActProps } from './kit';
import { DinoArt } from '../components/DinoArt';
import { DINOS } from '../lib/dinos';
import { playTap } from '../lib/audio';

const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const hero = DINOS[0];
const s = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;

/** Give-N. She decides when to stop, which is what shows she knows how many a number is. */
export function FeedAct({ q, guide, done, miss, win }: ActProps<'feed'>) {
  const [n, setN] = useState(q.start);
  const [count, setCount] = useState(false);
  const cells = Math.max(q.target > 10 ? 20 : 10, n);
  const set = (v: number) => { playTap(); setN(v); setCount(false); };
  return (
    <Panel>
      <div className="flex items-center justify-center gap-5">
        <motion.div animate={done ? { rotate: [0, -6, 6, 0] } : {}} transition={{ repeat: done ? 2 : 0, duration: 0.4 }}><DinoArt dino={hero} decorative className="h-28 w-28 object-contain sm:h-36 sm:w-36" /></motion.div>
        <div className="relative rounded-[2rem] border-4 border-sky-300 bg-sky-50 px-6 py-3 text-center" data-testid="feed-target" data-n={q.target}>
          <span className="text-7xl font-black text-sky-900 sm:text-8xl">{q.target}</span><span className="ml-2 text-5xl" aria-hidden="true">{q.food}</span>
        </div>
      </div>
      {/* Rows of five and ten, so the count can be seen as well as counted. */}
      <div className="mx-auto mt-4 grid max-w-[560px] grid-cols-5 gap-1.5 rounded-3xl bg-emerald-50 p-3 sm:grid-cols-10">
        {range(cells).map((i) => {
          const full = i < n, stuck = i < q.start;
          return (
            <button key={i} type="button" disabled={!full || stuck || done} onClick={() => set(n - 1)} aria-label={full ? 'take one back' : 'empty'}
              className={`relative flex aspect-square items-center justify-center rounded-xl border-2 text-3xl ${full ? (stuck ? 'border-emerald-300 bg-emerald-200' : 'border-emerald-300 bg-white') : 'border-dashed border-emerald-200'}`}>
              {full && <motion.span initial={{ y: 24, scale: 0.6 }} animate={{ y: 0, scale: 1 }}>{q.food}</motion.span>}
              {full && (count || guide || done) && <span className="absolute -right-1 -top-2 rounded-full bg-sky-600 px-1.5 text-sm font-black text-white">{i + 1}</span>}
            </button>
          );
        })}
      </div>
      <div className="mt-5 flex items-center justify-center gap-4">
        <Tap tone="pick" pulse={guide && n < q.target && !done} disabled={done || n >= 20} onClick={() => set(n + 1)} data-testid="feed-add" className="min-w-[130px] text-5xl">+ {q.food}</Tap>
        <CheckButton pulse={guide && n === q.target} disabled={done || n === q.start} onClick={() => {
          if (n === q.target) { win(<>Yum! Just {q.target}.</>); return; }
          setCount(true);
          miss(n > q.target ? <>That is {n}. Dino wants {q.target}. Take some back.</> : <>That is {n}. Dino wants {q.target}. Add more.</>);
        }} />
      </div>
    </Panel>
  );
}

function Carton({ small }: { small?: boolean }) {
  return <span className={`grid grid-cols-5 gap-0.5 rounded-lg border-2 border-amber-500 bg-amber-200 p-1 ${small ? 'text-sm' : 'text-lg'}`}>{range(10).map((i) => <span key={i} className="leading-none">🥚</span>)}</span>;
}

export function TensAct({ q, guide, done, miss, tell, win }: ActProps<'tens'>) {
  const [tens, setTens] = useState(0);
  const [ones, setOnes] = useState(0);
  const total = tens * 10 + ones;
  const wantT = Math.floor(q.target / 10), wantO = q.target % 10;
  const addOne = () => {
    playTap();
    // Ten loose eggs become one box: the idea the whole number system rests on.
    if (ones === 9) { setOnes(0); setTens(tens + 1); tell(<>10 eggs fill a box!</>); } else setOnes(ones + 1);
  };
  return (
    <Panel>
      <div className="flex items-center justify-center gap-4">
        <span className="text-[6rem] font-black leading-none text-sky-900" data-testid="tens-target">{q.target}</span>
        {(guide || done) && <span className="rounded-2xl bg-sky-50 px-4 py-2 text-3xl font-black text-sky-800">{wantT > 1 ? `${wantT * 10}` : '10'}{wantO > 0 || wantT === 1 ? ` + ${wantO}` : ''}</span>}
      </div>
      <div className="mt-3 grid min-h-[210px] grid-cols-[1.7fr_1fr] gap-3">
        <div className="flex flex-wrap content-start justify-center gap-2 rounded-3xl bg-amber-50 p-3">
          {range(tens).map((i) => <motion.button layout initial={{ scale: 0.6 }} animate={{ scale: 1 }} key={i} type="button" disabled={done} aria-label="take a box back" onClick={() => { playTap(); setTens(tens - 1); }}><Carton small={wantT > 4} /></motion.button>)}
        </div>
        <div className="grid grid-cols-3 content-start gap-1 rounded-3xl bg-emerald-50 p-3">
          {range(ones).map((i) => <motion.button initial={{ scale: 0.5 }} animate={{ scale: 1 }} key={i} type="button" disabled={done} aria-label="take an egg back" onClick={() => { playTap(); setOnes(ones - 1); }} className="min-h-[44px] text-4xl">🥚</motion.button>)}
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
        <Tap tone="vowel" pulse={guide && tens < wantT && !done} disabled={done || tens >= 10} onClick={() => { playTap(); setTens(tens + 1); }} data-testid="tens-add10" className="gap-2 text-3xl">+10 <Carton small /></Tap>
        <Tap tone="pick" pulse={guide && tens >= wantT && ones < wantO && !done} disabled={done || total >= 109} onClick={addOne} data-testid="tens-add1" className="gap-1 text-3xl">+1 <span className="text-4xl">🥚</span></Tap>
        <CheckButton pulse={guide && total === q.target} disabled={done || total === 0} onClick={() => {
          if (total === q.target) { win(<>{q.target} is {s(tens, 'ten')}{ones > 0 ? <> and {s(ones, 'one')}</> : ''}!</>); return; }
          miss(<>You made {total}: {s(tens, 'ten')} and {s(ones, 'one')}. We want {q.target}.</>);
        }} />
      </div>
    </Panel>
  );
}

export function NestsAct({ q, guide, done, miss, tell, win }: ActProps<'nests'>) {
  const [left, setLeft] = useState<boolean[]>(() => range(q.whole).map((i) => i < q.start));
  const [ways, setWays] = useState<number[]>([]);
  const [again, setAgain] = useState(0);
  const l = left.filter(Boolean).length;
  const seen = ways.includes(l);
  const nest = (side: boolean) => (
    <div className="flex min-h-[170px] flex-1 flex-col items-center rounded-[2.5rem] border-b-8 border-amber-700 bg-amber-100 p-3">
      <span className="text-6xl font-black text-amber-900" data-testid={side ? 'nest-left' : 'nest-right'}>{side ? l : q.whole - l}</span>
      <div className="flex flex-wrap justify-center gap-1">
        {left.map((x, i) => x === side && (
          <motion.button layoutId={`egg-${i}`} key={i} type="button" disabled={done} data-testid={`egg-${side ? 'l' : 'r'}`} aria-label="move egg" onClick={() => { playTap(); setLeft(left.map((v, j) => (j === i ? !v : v))); }}
            className={`flex h-14 w-14 items-center justify-center rounded-full text-4xl ${guide && seen ? PULSE : ''}`}>🥚</motion.button>
        ))}
      </div>
    </div>
  );
  return (
    <Panel>
      <div className="mb-3 text-center text-6xl font-black text-sky-900">{q.whole} <span aria-hidden="true">🥚</span></div>
      <div className="flex gap-3">{nest(true)}<span className="self-center text-5xl font-black text-slate-500">+</span>{nest(false)}</div>
      <div className="mt-4 flex flex-wrap justify-center gap-2" data-testid="ways">
        {range(q.ways).map((i) => (
          <span key={i} className={`rounded-2xl border-4 px-4 py-2 text-2xl font-black sm:text-3xl ${ways[i] === undefined ? 'border-dashed border-slate-300 text-slate-300' : ways[i] === l && seen && !done ? 'border-amber-400 bg-amber-100' : 'border-emerald-400 bg-emerald-100 text-emerald-950'}`}>
            {ways[i] === undefined ? `${q.whole} = ? + ?` : `${q.whole} = ${ways[i]} + ${q.whole - ways[i]}`}
          </span>
        ))}
      </div>
      <div className="mt-4 flex justify-center">
        <CheckButton label="Keep it" pulse={guide && !seen} disabled={done} onClick={() => {
          if (seen) {
            setAgain(again + 1);
            const note = <>You have that one. Tap an egg to move it.</>;
            // Meeting an old way once is part of looking. Only repeated tries count as stuck.
            if (again >= 1) miss(note); else tell(note);
            return;
          }
          const next = [...ways, l]; setWays(next);
          if (next.length >= q.ways) win(<>You found {q.ways} ways to make {q.whole}!</>); else tell(<>{q.whole} is {l} and {q.whole - l}. Find a new way!</>);
        }} />
      </div>
    </Panel>
  );
}

export function NumberPad({ max, onPick, out, right, disabled, pulse }: { max: number; onPick: (n: number) => void; out: number[]; right: number | null; disabled: boolean; pulse?: number }) {
  return (
    <div className="grid grid-cols-6 gap-2">
      {range(max + 1).map((n) => (
        <Tap key={n} data-testid={`num-${n}`} tone={right === n ? 'good' : out.includes(n) ? 'soft' : 'plain'} pulse={pulse === n} disabled={disabled || out.includes(n)} onClick={() => onPick(n)} className="min-h-[60px] px-0 text-3xl sm:text-4xl">{n}</Tap>
      ))}
    </div>
  );
}

/** Things hide, so she must hold the number in mind. Peeking is the support, and it is always free after a slip. */
export function CaveAct({ q, guide, done, miss, win }: ActProps<'cave'>) {
  const [step, setStep] = useState(0);
  const [out, setOut] = useState<number[]>([]);
  const last = q.mode === 'hidden' ? 1 : 2;
  const ask = step === last;
  const inside = q.mode === 'in' ? (step === 0 ? 0 : step === 1 ? q.a : q.a + q.b) : q.mode === 'out' ? (step === 0 ? 0 : step === 1 ? q.a : q.a - q.b) : step === 0 ? 0 : q.a - q.b;
  const outside = q.mode === 'in' ? (step === 0 ? q.a : step === 1 ? q.b : 0) : q.mode === 'out' ? (step === 0 ? q.a : step === 1 ? 0 : q.b) : step === 0 ? q.a : q.b;
  const peek = done || (ask && (guide || out.length > 0));
  const story = q.mode === 'in' ? [`${q.a} go in.`, `${q.b} more go in.`, 'How many are in the cave?'] : q.mode === 'out' ? [`${q.a} go in.`, `${q.b} come out.`, 'How many are still in?'] : [`${q.a} in all.`, 'How many hide?'];
  const op = q.mode === 'in' ? '+' : '−';
  const dino = (i: number, k: string, cls = '') => <motion.span key={`${k}${i}`} layout initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className={cls}><DinoArt dino={hero} decorative className="h-11 w-11 object-contain sm:h-14 sm:w-14" /></motion.span>;
  return (
    <Panel>
      <p className="text-center text-3xl font-black text-slate-800" data-testid="cave-story">{story[step]}</p>
      <div className="mt-3 flex items-stretch gap-3">
        <div className="relative flex min-h-[190px] w-1/2 flex-wrap content-center items-center justify-center gap-1 overflow-hidden rounded-t-[6rem] rounded-b-2xl bg-stone-600 p-4">
          {range(inside).map((i) => dino(i, 'in', peek ? '' : 'invisible'))}
          {!peek && <span className="absolute inset-0 flex items-center justify-center bg-stone-800 text-7xl font-black text-stone-300">{ask ? '?' : ''}</span>}
        </div>
        <div className="flex min-h-[190px] w-1/2 flex-wrap content-center items-center justify-center gap-1 rounded-2xl bg-emerald-100 p-2">{range(outside).map((i) => dino(i, `out${step}`))}</div>
      </div>
      <div className="my-3 flex min-h-[56px] items-center justify-center gap-3 text-4xl font-black text-sky-900 sm:text-5xl">
        {q.mode === 'hidden' ? <>{q.a} = {step > 0 ? q.b : '…'} + {done ? q.answer : '?'}</> : <>{q.a} {step > 0 ? <>{op} {q.b}</> : ''} {ask && <>= {done ? q.answer : '?'}</>}</>}
      </div>
      {ask ? (
        <NumberPad max={10} out={out} right={done ? q.answer : null} disabled={done} onPick={(n) => {
          playTap();
          if (n === q.answer) win(); else { setOut([...out, n]); miss(n > q.answer ? <>{n} is too many. Peek in and count.</> : <>{n} is not enough. Peek in and count.</>); }
        }} />
      ) : <div className="flex justify-center"><Tap tone="go" pulse onClick={() => { playTap(); setStep(step + 1); }} data-testid="cave-go" className="min-w-[160px] text-4xl">Go ➜</Tap></div>}
    </Panel>
  );
}

export function CompareAct({ q, guide, done, miss, win }: ActProps<'compare'>) {
  const [slip, setSlip] = useState(false);
  const right = q.a === q.b ? 'same' : q.a > q.b ? 'a' : 'b';
  const match = slip || guide || done;
  const pick = (id: string) => {
    playTap();
    if (id === right) { win(right === 'same' ? <>{q.a} and {q.b} are the same!</> : <>{Math.max(q.a, q.b)} is more than {Math.min(q.a, q.b)}.</>); return; }
    setSlip(true); miss(<>Match them up. Is one left over?</>);
  };
  const pile = (n: number, other: number, id: 'a' | 'b') => {
    // In the trick level the smaller group is drawn bigger, so looks cannot answer.
    const size = q.trick && (n < other || (n === other && id === 'b')) ? 'text-5xl sm:text-6xl' : 'text-3xl';
    return (
      <button type="button" disabled={done} onClick={() => pick(id)} data-ok={right === id} data-testid={`pile-${id}`}
        className={`flex min-h-[240px] flex-1 flex-col items-center justify-center rounded-3xl border-4 p-3 active:scale-[0.98] ${done && right === id ? 'border-emerald-500 bg-emerald-100' : 'border-sky-300 bg-sky-50'} ${guide && right === id && !done ? PULSE : ''}`}>
        {q.numerals && <span className="text-8xl font-black text-sky-900">{n}</span>}
        {match ? (
          <span className="mt-2 grid grid-cols-2 gap-x-3 gap-y-0.5">{range(10).map((i) => <span key={i} className={`h-8 text-2xl ${i >= Math.min(n, other) && i < n ? 'rounded-lg bg-amber-300' : ''}`}>{i < n ? q.icon : ''}</span>)}</span>
        ) : !q.numerals && <span className={`flex max-w-[260px] flex-wrap justify-center gap-1 leading-tight ${size}`}>{range(n).map((i) => <span key={i}>{q.icon}</span>)}</span>}
      </button>
    );
  };
  return (
    <Panel>
      <div className="flex items-stretch gap-3">{pile(q.a, q.b, 'a')}{pile(q.b, q.a, 'b')}</div>
      <div className="mt-4 flex justify-center">
        <Tap tone={done && right === 'same' ? 'good' : 'vowel'} data-ok={right === 'same'} pulse={guide && right === 'same' && !done} disabled={done} onClick={() => pick('same')} data-testid="pile-same" className="min-w-[220px] text-3xl">= Same</Tap>
      </div>
    </Panel>
  );
}

export function HopAct({ q, guide, done, miss, win }: ActProps<'hop'>) {
  const stones = range((q.hi - q.lo) / q.step + 1).map((i) => q.lo + i * q.step);
  const end = q.from + q.by * q.step;
  const [slip, setSlip] = useState(false);
  const [bad, setBad] = useState<number | null>(null);
  const dir = Math.sign(q.by), n = Math.abs(q.by);
  const show = slip || guide || done;
  const hopNo = (v: number) => { const k = ((v - q.from) / q.step) * dir; return k >= 1 && k <= n ? k : null; };
  return (
    <Panel>
      <p className="text-center text-3xl font-black text-slate-800 sm:text-4xl">{dir < 0 ? '⬅' : ''} Hop {n} {q.step === 10 ? 'tens ' : ''}{dir < 0 ? 'back' : 'on ➜'}</p>
      <p className="mb-3 text-center text-xl font-bold text-slate-500">Where does Dino land?</p>
      <div className="grid grid-cols-4 gap-x-1.5 gap-y-12 pb-2 pt-14 sm:grid-cols-11">
        {stones.map((v) => {
          const here = done ? v === end : v === q.from;
          const k = hopNo(v);
          return (
            <button key={v} type="button" disabled={done || v === q.from} data-ok={v === end} data-testid={`stone-${v}`}
              onClick={() => {
                playTap();
                if (v === end) { win(dir < 0 ? <>{q.from}, back {n}, is {end}!</> : <>{q.from} and {n} {q.step === 10 ? 'tens ' : 'more '}is {end}!</>); return; }
                setSlip(true); setBad(v);
                miss(v === end - dir * q.step ? <>The stone you start on is not a hop. Look: 1, 2 …</> : dir * (v - q.from) < 0 ? <>Go the other way! {dir < 0 ? '⬅' : '➜'}</> : <>Follow the hops: 1, 2, 3 …</>);
              }}
              className={`relative flex h-16 items-center justify-center rounded-[45%_55%_52%_48%] border-4 text-2xl font-black ${done && v === end ? 'border-emerald-500 bg-emerald-200' : v === q.from ? 'border-sky-400 bg-sky-100 text-sky-900' : v === bad ? 'border-amber-300 bg-amber-50' : 'border-stone-300 bg-stone-100 text-stone-800'} ${guide && v === end && !done ? PULSE : ''}`}>
              {here && <motion.span layoutId="hopper" className="absolute -top-14"><DinoArt dino={hero} decorative className="h-14 w-14 object-contain" /></motion.span>}
              {show && k !== null && !here && <span className="absolute -top-8 rounded-full bg-amber-300 px-2.5 text-lg text-amber-950">{k}</span>}
              {v}
            </button>
          );
        })}
      </div>
    </Panel>
  );
}

const SNAKE = ['#34d399', '#f472b6', '#60a5fa'];
export function LineupAct({ q, guide, done, miss, win }: ActProps<'lineup'>) {
  const [off, setOff] = useState(q.items.map((i) => i.off));
  const board = useRef<HTMLDivElement>(null);
  const drag = useRef<{ i: number; x: number; from: number; moved: boolean } | null>(null);
  const goal = (q.ask === 'longest' ? Math.max : Math.min)(...q.items.map((i) => i.len));
  const flush = off.every((o) => o < 0.3);
  // Support does the lining-up for her; she still has to judge.
  useEffect(() => { if (done || guide) setOff(q.items.map(() => 0)); }, [done, guide, q]);
  const choose = (i: number) => {
    playTap();
    if (q.items[i].len === goal) { win(q.ask === 'longest' ? <>Yes! The longest.</> : <>Yes! The shortest.</>); return; }
    miss(flush ? <>They start together now. Look at the tails.</> : <>Slide them to the wall ⬅ Then look.</>);
  };
  return (
    <Panel>
      <p className="mb-3 text-center text-3xl font-black text-slate-800 sm:text-4xl">Tap the {q.ask}.</p>
      <div ref={board} className="relative flex flex-col gap-5 rounded-2xl border-l-[14px] border-amber-800 bg-emerald-50 py-6">
        {q.items.map((it, i) => (
          <div key={i} className="relative h-20">
            <div role="button" tabIndex={0} data-ok={it.len === goal} data-testid={`long-${i}`} aria-label={`snake ${i + 1}`}
              onKeyDown={(e) => { if (e.key === 'Enter' && !done) choose(i); }}
              onPointerDown={(e) => { if (done) return; e.currentTarget.setPointerCapture(e.pointerId); drag.current = { i, x: e.clientX, from: off[i], moved: false }; }}
              onPointerMove={(e) => {
                const d = drag.current; if (!d || d.i !== i || !board.current) return;
                const dx = e.clientX - d.x; if (Math.abs(dx) > 8) d.moved = true;
                if (d.moved) { const v = Math.max(0, Math.min(10 - it.len, d.from + (dx / board.current.clientWidth) * 10)); setOff((o) => o.map((x, j) => (j === i ? (v < 0.35 ? 0 : v) : x))); }
              }}
              onPointerUp={() => { const d = drag.current; drag.current = null; if (d && !d.moved) choose(i); }}
              className={`absolute top-0 flex h-full cursor-grab touch-none items-center rounded-full border-4 border-black/15 ${done || guide ? 'transition-[left] duration-500' : ''} ${guide && flush && it.len === goal && !done ? PULSE : ''}`}
              style={{ left: `${off[i] * 10}%`, width: `${it.len * 10}%`, background: `repeating-linear-gradient(90deg, ${SNAKE[it.hue]} 0 26px, ${SNAKE[it.hue]}cc 26px 40px)` }}>
              <span className="ml-3 h-4 w-4 rounded-full border-4 border-slate-900 bg-white" />
              {off[i] > 0.3 && <span className="ml-3 text-3xl font-black text-white">⬅</span>}
            </div>
          </div>
        ))}
      </div>
    </Panel>
  );
}

export function WeighAct({ q, guide, done, miss, win }: ActProps<'weigh'>) {
  const [l, r] = q.heavyLeft ? [q.heavy, q.light] : [q.light, q.heavy];
  const want = q.ask === 'heavier' ? q.heavy : q.light;
  const tilt = q.heavyLeft ? -11 : 11;
  const pan = (icon: string) => (
    <Tap tone={done && icon === want ? 'good' : 'plain'} data-ok={icon === want} data-testid={`weigh-${icon === want ? 'yes' : 'no'}`} pulse={guide && icon === want && !done} disabled={done}
      onClick={() => { playTap(); if (icon === want) win(<>Heavy goes down. Light goes up.</>); else miss(<>Look at the bar. The heavy side goes <b>down</b>.</>); }} className="h-28 w-28 text-6xl">{icon}</Tap>
  );
  return (
    <Panel>
      <p className="text-center text-3xl font-black text-slate-800 sm:text-4xl">Tap the {q.ask} one.</p>
      <div className="relative mx-auto h-[390px] max-w-[520px]">
        <motion.div initial={{ rotate: 0 }} animate={{ rotate: tilt }} transition={{ type: 'spring', bounce: 0.5, duration: 1.2 }} className="absolute left-0 right-0 top-[205px] h-5 rounded-full bg-amber-700">
          <motion.div initial={{ rotate: 0 }} animate={{ rotate: -tilt }} className="absolute -top-[118px] left-1">{pan(l)}</motion.div>
          <motion.div initial={{ rotate: 0 }} animate={{ rotate: -tilt }} className="absolute -top-[118px] right-1">{pan(r)}</motion.div>
        </motion.div>
        <div className="absolute left-1/2 top-[220px] -translate-x-1/2 border-x-[50px] border-b-[130px] border-x-transparent border-b-amber-900" />
      </div>
    </Panel>
  );
}

export function SortShape({ shape, color, size = 44 }: { shape: string; color: string; size?: number }) {
  const f = SORT_FILL[color] ?? '#94a3b8';
  return (
    <svg viewBox="0 0 40 40" width={size} height={size} aria-hidden="true">
      {shape === 'circle' ? <circle cx="20" cy="20" r="17" fill={f} /> : shape === 'square' ? <rect x="4" y="4" width="32" height="32" rx="3" fill={f} /> : <path d="M20 3 L38 36 H2Z" fill={f} />}
    </svg>
  );
}

export function SortAct({ q, guide, done, miss, tell, win }: ActProps<'sort'>) {
  const [i, setI] = useState(0);
  const item = q.items[i];
  const drop = (bin: string) => {
    playTap();
    if (!item) {
      if (bin === q.answer) win(<>Yes! The {q.ask}: {q.items.filter((x) => x.bin === bin).length}.</>);
      else miss(<>Count each stack. Which has the {q.ask}?</>);
      return;
    }
    if (bin !== item.bin) { miss(<>This one is <b>{item.bin}</b>.</>); return; }
    if (i + 1 >= q.items.length) tell(<>All sorted! Now look at the stacks.</>);
    setI(i + 1);
  };
  return (
    <Panel className="text-center">
      <div className="flex min-h-[110px] items-center justify-center">
        {item ? <motion.div key={i} initial={{ y: -24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} data-testid="sort-item" data-bin={item.bin}><SortShape shape={item.shape} color={item.color} size={96} /></motion.div>
          : <p className="text-4xl font-black text-slate-800" data-testid="sort-ask">Which has the {q.ask}?</p>}
      </div>
      <div className={`grid gap-3 ${q.bins.length === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
        {q.bins.map((b) => {
          const pile = q.items.slice(0, i).filter((x) => x.bin === b.id);
          return (
            <button key={b.id} type="button" disabled={done} onClick={() => drop(b.id)} data-testid={`bin-${b.id}`}
              className={`flex min-h-[340px] flex-col justify-end overflow-hidden rounded-3xl border-4 bg-white active:scale-[0.98] ${done && b.id === q.answer ? 'border-emerald-500 bg-emerald-50' : 'border-sky-300'} ${guide && !done && (item ? item.bin === b.id : b.id === q.answer) ? PULSE : ''}`}>
              {/* A stack grows like a bar in a graph, so "most" can be seen and then counted. */}
              <span className="flex w-full flex-1 flex-col-reverse items-center gap-1 pb-2">{pile.map((x, k) => <span key={k} className="flex items-center gap-1"><SortShape shape={x.shape} color={x.color} size={42} />{done && <b className="w-5 text-slate-500">{k + 1}</b>}</span>)}</span>
              <span className="flex w-full items-center justify-center gap-2 bg-slate-100 py-2 text-xl font-black text-slate-800">
                {b.shape ? <svg viewBox="0 0 40 40" width="34" height="34">{b.shape === 'circle' ? <circle cx="20" cy="20" r="16" fill="none" stroke="#334155" strokeWidth="4" /> : b.shape === 'square' ? <rect x="4" y="4" width="32" height="32" fill="none" stroke="#334155" strokeWidth="4" /> : <path d="M20 4 L37 36 H3Z" fill="none" stroke="#334155" strokeWidth="4" />}</svg>
                  : <span className="h-7 w-7 rounded-full" style={{ background: SORT_FILL[b.id] }} />}{b.label}
              </span>
            </button>
          );
        })}
      </div>
    </Panel>
  );
}
