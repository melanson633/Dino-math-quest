import React from 'react';
import { motion } from 'framer-motion';
import type { Round, SceneSpec } from './rounds';
import { getWord } from './words';

/** What every activity gets. All feedback is visible: the trail is complete with the sound off. */
export interface ActProps<K extends Round['kind']> {
  q: Extract<Round, { kind: K }>;
  /** Show support: first meeting, a tap on Show me, or two misses. */
  guide: boolean;
  done: boolean;
  /** A slip. The note says what the slip *was*, never just "wrong". */
  miss: (note: React.ReactNode) => void;
  /** Neutral words: no slip counted. */
  tell: (note: React.ReactNode) => void;
  win: (note?: React.ReactNode) => void;
}

export const PULSE = 'trail-pulse';
export const card = 'rounded-[28px] border-4 border-white bg-white/90 shadow-lg';

export function Panel({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={`${card} w-full p-3 sm:p-5 ${className}`}>{children}</div>;
}

type Tone = 'plain' | 'vowel' | 'good' | 'soft' | 'go' | 'pick';
const TONES: Record<Tone, string> = {
  plain: 'border-slate-300 bg-white text-slate-800 shadow-[0_5px_0_0_#cbd5e1]',
  vowel: 'border-amber-300 bg-amber-100 text-amber-950 shadow-[0_5px_0_0_#fcd34d]',
  good: 'border-emerald-500 bg-emerald-200 text-emerald-950 shadow-[0_5px_0_0_#10b981]',
  soft: 'border-slate-200 bg-slate-100 text-slate-400 shadow-none',
  go: 'border-emerald-700 bg-emerald-600 text-white shadow-[0_5px_0_0_#065f46]',
  pick: 'border-sky-400 bg-sky-100 text-sky-950 shadow-[0_5px_0_0_#38bdf8]',
};

export function Tap({ tone = 'plain', pulse = false, wobble = false, className = '', children, ...rest }: {
  tone?: Tone; pulse?: boolean; wobble?: boolean; className?: string; children: React.ReactNode;
  onClick?: () => void; disabled?: boolean; 'aria-label'?: string; 'data-testid'?: string; 'data-ok'?: boolean;
}) {
  return (
    <motion.button
      type="button"
      animate={wobble ? { x: [0, -8, 8, -5, 5, 0] } : { x: 0 }}
      transition={{ duration: 0.35 }}
      className={`flex min-h-[64px] items-center justify-center rounded-3xl border-4 px-3 font-black transition-[box-shadow,background-color,opacity] active:translate-y-1 active:shadow-none ${TONES[tone]} ${pulse ? PULSE : ''} ${className}`}
      {...rest}
    >
      {children}
    </motion.button>
  );
}

export function CheckButton({ onClick, pulse, disabled, label = 'Done' }: { label?: string; onClick: () => void; pulse?: boolean; disabled?: boolean }) {
  return (
    <Tap tone={disabled ? 'soft' : 'go'} pulse={pulse && !disabled} disabled={disabled} onClick={onClick} data-testid="trail-check" className="min-w-[150px] gap-2 text-3xl">
      <span aria-hidden="true">✓</span> {label}
    </Tap>
  );
}

/** A word in the reading font, with the letters that matter coloured in. */
export function Word({ children, hot, className = '' }: { children: string; hot?: (i: number) => boolean; className?: string }) {
  return (
    <span className={`font-read font-bold ${className}`}>
      {hot ? children.split('').map((c, i) => <span key={i} className={hot(i) ? 'inline-block rounded-md bg-amber-300 px-0.5 leading-[1.15]' : ''}>{c}</span>) : children}
    </span>
  );
}

/** Lines two words up and lights the letters that differ. This is the silent version of "listen again". */
export function VersusNote({ got, want }: { got: string; want: string }) {
  const differs = (a: string, b: string) => (i: number) => a[i] !== b[i];
  return <>That says <Word hot={differs(got, want)}>{got}</Word>. Look for <Word hot={differs(want, got)}>{want}</Word>.</>;
}

export function Boxes({ parts, className = '' }: { parts: string[]; className?: string }) {
  return (
    <span className={`inline-flex gap-1.5 ${className}`}>
      {parts.map((p, i) => <span key={i} className="font-read rounded-xl border-4 border-sky-300 bg-sky-50 px-3 font-bold leading-tight">{p}</span>)}
    </span>
  );
}

/** Pictures of "who is where". Drawn in layers so behind and in front are really behind and in front. */
export function Scene({ s, className = '' }: { s: SceneSpec; className?: string }) {
  const at = (icon: string, x: number, y: number, size: number, k: string) => (
    <text key={k} x={x} y={y} fontSize={size} textAnchor="middle" dominantBaseline="central">{icon}</text>
  );
  const pic = (w: string) => getWord(w).icon;
  let body: React.ReactNode;
  if (s.type === 'count') {
    const spots = [[80, 60], [40, 60], [120, 60], [60, 28], [100, 28]];
    body = spots.slice(0, s.n).map(([x, y], i) => at(pic(s.a), x, y + 6, 34, `${i}`));
  } else if (s.type === 'size') {
    body = <>{at('🌼', 136, 92, 24, 'f')}{at(pic(s.a), 72, s.size === 'big' ? 62 : 94, s.size === 'big' ? 88 : 22, 'a')}</>;
  } else {
    const a = pic(s.a), b = pic(s.b);
    const spot: Record<typeof s.rel, React.ReactNode> = {
      on: <>{at(b, 80, 84, 54, 'b')}{at(a, 80, 47, 42, 'a')}</>,
      in: <>{at(a, 80, 44, 42, 'a')}{at(b, 80, 80, 66, 'b')}</>,
      under: <>{at(b, 80, 40, 54, 'b')}{at(a, 80, 84, 40, 'a')}</>,
      'next to': <>{at(b, 48, 76, 52, 'b')}{at(a, 114, 80, 42, 'a')}</>,
      above: <>{at(b, 80, 94, 38, 'b')}{at(a, 80, 24, 36, 'a')}<path d="M80 50 V68" stroke="#94a3b8" strokeWidth="3" strokeDasharray="4 5" /></>,
      below: <>{at(b, 80, 24, 38, 'b')}{at(a, 80, 96, 36, 'a')}<path d="M80 50 V70" stroke="#94a3b8" strokeWidth="3" strokeDasharray="4 5" /></>,
      behind: <>{at(a, 108, 46, 48, 'a')}{at(b, 74, 70, 74, 'b')}</>,
      'in front of': <>{at(b, 74, 52, 78, 'b')}{at(a, 92, 88, 44, 'a')}</>,
    };
    body = spot[s.rel];
  }
  return (
    <svg viewBox="0 0 160 120" className={`h-auto w-full ${className}`} aria-hidden="true">
      <path d="M0 112 H160 V120 H0Z" fill="#a7f3d0" />
      {body}
    </svg>
  );
}

export const FLAT_FILL = ['#fca5a5', '#93c5fd', '#fcd34d', '#86efac', '#c4b5fd', '#fdba74'];
export const SORT_FILL: Record<string, string> = { red: '#ef4444', blue: '#3b82f6', yellow: '#facc15' };
