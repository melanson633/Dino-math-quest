import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useGame } from '../context/GameContext';
import { DINOS } from '../lib/dinos';
import { DinoArt } from '../components/DinoArt';
import { EggIncubationBar } from '../components/EggIncubationBar';
import { playCorrect, playTap, playWrong } from '../lib/audio';
import { SKILLS, type Skill, type SkillId } from './skills';
import { isSolid, skillState, topLevel, TRIP_LENGTH, type TrailState } from './engine';
import { makeRound, type Round } from './rounds';
import { Tap, Word } from './kit';
import * as W from './actsWords';
import * as M from './actsMath';
import * as S from './actsShapes';

/* eslint-disable @typescript-eslint/no-explicit-any */
const ACTS: Record<Round['kind'], React.ComponentType<any>> = {
  feed: M.FeedAct, tens: M.TensAct, nests: M.NestsAct, cave: M.CaveAct, compare: M.CompareAct, hop: M.HopAct, lineup: M.LineupAct, weigh: M.WeighAct, sort: M.SortAct,
  shapefind: S.ShapeFindAct, shapebuild: S.ShapeBuildAct, trace: S.TraceAct,
  build: W.BuildAct, read: W.ReadAct, pick: W.PickAct, missing: W.MissingAct, ladder: W.LadderAct, heart: W.HeartAct, cloze: W.ClozeAct, wordsort: W.WordSortAct, sentence: W.SentenceAct, scene: W.SceneAct, twins: W.TwinsAct,
};

function askFor(q: Round): string {
  switch (q.kind) {
    case 'feed': return q.start > 0 ? `Dino has ${q.start}. Make ${q.target}.` : `Give Dino ${q.target}.`;
    case 'tens': return `Make ${q.target} eggs.`;
    case 'nests': return `Use two nests. Find ${q.ways} ways.`;
    case 'cave': return 'Look at the cave.';
    case 'compare': return 'Which has more? Or same?';
    case 'hop': return `Dino is on ${q.from}.`;
    case 'lineup': return q.items.some((i) => i.off > 0) ? 'Slide them. Then pick.' : 'Look at both.';
    case 'weigh': return 'Look at the bar.';
    case 'sort': return 'Put each one in its home.';
    case 'shapefind': return 'Shape hunt!';
    case 'shapebuild': return 'Fill the gray shape.';
    case 'trace': return !q.show ? `Write ${q.text}.` : q.show.word ? 'Write the first letter.' : 'How many? Write it.';
    case 'build': return 'Spell it.';
    case 'read': return 'Read it. Tap the picture.';
    case 'pick': return 'Find the word.';
    case 'missing': return 'Find the lost letter.';
    case 'ladder': return 'Swap one letter.';
    case 'heart': return 'Look. Hide. Spell.';
    case 'cloze': return 'Which word fits?';
    case 'wordsort': return 'Put each word in its home.';
    case 'sentence': return 'Build the sentence.';
    case 'scene': return 'Read it. Find the picture.';
    case 'twins': return 'Find the twins.';
  }
}

/* ── rounds she has just seen should not come straight back ── */
const lately: string[] = [];
/** Words met on this trip, shown again at the end to read once more. */
let tripWords: string[] = [];
function signature(q: Round): string {
  if ('word' in q) return `${q.kind}:${q.word.word}`;
  if (q.kind === 'heart') return `heart:${q.heart.word}`;
  if (q.kind === 'cloze') return `cloze:${q.cloze.answer}`;
  if (q.kind === 'ladder') return `ladder:${q.steps[0].word}${q.steps[1].word}`;
  if (q.kind === 'scene') return q.text;
  if (q.kind === 'sentence') return q.words.join(' ');
  if (q.kind === 'nests') return `nests:${q.whole}`;
  if (q.kind === 'shapebuild') return `build:${q.name}`;
  if (q.kind === 'trace') return `trace:${q.text}`;
  return JSON.stringify(q);
}
function freshRound(skill: SkillId, level: number): Round {
  let q = makeRound(skill, level, Math.random);
  for (let i = 0; i < 12 && lately.includes(signature(q)); i++) q = makeRound(skill, level, Math.random);
  lately.unshift(signature(q));
  lately.length = Math.min(lately.length, 14);
  return q;
}
const wordsIn = (q: Round): string[] => ('word' in q ? [q.word.word] : q.kind === 'heart' ? [q.heart.word] : q.kind === 'ladder' ? q.steps.map((s) => s.word) : []);

/* ── one round ─────────────────────────────────────────────── */

function Play({ skill, level, step }: { skill: SkillId; level: number; step: number }) {
  const { state, finishTrailRound, setTrip } = useGame();
  const q = useMemo(() => freshRound(skill, level), [skill, level]);
  const [misses, setMisses] = useState(0);
  const [helped, setHelped] = useState(false);
  const [done, setDone] = useState(false);
  const [note, setNote] = useState<{ body: React.ReactNode; tone: 'slip' | 'tell' | 'win' } | null>(null);
  const [idle, setIdle] = useState(false);
  const Act = ACTS[q.kind];
  const guide = helped || misses >= 2;

  // If a new activity puzzles her, the help button glows. Nothing counts down and nothing ends.
  useEffect(() => {
    if (done || guide || idle) return;
    const t = setTimeout(() => setIdle(true), skillState(state.trail, skill).n === 0 ? 9000 : 25000);
    return () => clearTimeout(t);
  }, [done, guide, idle, note, skill, state.trail]);

  const win = (body?: React.ReactNode) => {
    if (done) return;
    setDone(true); playCorrect();
    tripWords = [...new Set([...tripWords, ...wordsIn(q)])];
    setNote({ body: body ?? 'You did it!', tone: 'win' });
  };

  return (
    <div className="mx-auto flex min-h-full w-full max-w-2xl flex-col gap-3 px-3 pb-6 sm:px-5" data-testid="trail-round" data-kind={q.kind} data-skill={skill} data-level={level}>
      <div className="flex items-center gap-2">
        <Tap onClick={() => { playTap(); setTrip(null); }} data-testid="trail-map" aria-label="Back to the trail map" className="text-3xl">🗺️</Tap>
        <p className="flex min-h-[64px] flex-1 items-center rounded-3xl bg-white/95 px-4 text-2xl font-black leading-tight text-slate-800 shadow-lg sm:text-3xl" data-testid="trail-ask">{askFor(q)}</p>
        <Tap tone="vowel" pulse={idle && !guide && !done} disabled={done} onClick={() => { playTap(); setHelped(true); }} data-testid="trail-help" aria-label="Show me" className="gap-1 text-xl"><span className="text-3xl">👀</span><span className="hidden sm:inline">Show me</span></Tap>
      </div>
      <div className="flex justify-center gap-1.5" aria-label={`step ${step + 1} of ${TRIP_LENGTH}`}>
        {Array.from({ length: TRIP_LENGTH }, (_, i) => <span key={i} className={`text-xl ${i < step || (i === step && done) ? '' : 'opacity-30 grayscale'}`}>{i < step || (i === step && done) ? '🌸' : '🌱'}</span>)}
      </div>

      <div className="mt-auto" />
      <Act q={q} guide={guide && !done} done={done} win={win}
        miss={(body: React.ReactNode) => { setMisses((m) => m + 1); setIdle(false); playWrong(); setNote({ body, tone: 'slip' }); }}
        tell={(body: React.ReactNode) => { setIdle(false); setNote(body ? { body, tone: 'tell' } : null); }} />

      <div className="sticky bottom-3 mb-auto z-30 flex min-h-[84px] items-center gap-3" aria-live="polite">
        <AnimatePresence mode="popLayout">
          {note && (
            <motion.p key={`${misses}-${note.tone}`} initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0 }} data-testid="trail-note" data-tone={note.tone}
              className={`flex min-h-[72px] flex-1 items-center justify-center gap-2 rounded-3xl border-4 px-4 py-2 text-center text-xl font-bold leading-snug text-slate-900 shadow-xl sm:text-2xl ${note.tone === 'win' ? 'border-emerald-400 bg-emerald-100' : note.tone === 'slip' ? 'border-amber-300 bg-amber-50' : 'border-sky-200 bg-white'}`}>
              <span>{note.body}</span>
            </motion.p>
          )}
        </AnimatePresence>
        {/* She moves on when she is ready, so there is time to read the finished word. */}
        {done && <Tap tone="go" pulse onClick={() => { playTap(); finishTrailRound(skill, level, { misses, helped }); }} data-testid="trail-next" aria-label="Next" className={`${note ? '' : 'mx-auto'} h-[84px] min-w-[104px] text-5xl`}>➜</Tap>}
      </div>
    </div>
  );
}

/* ── map ───────────────────────────────────────────────────── */

export function growth(t: TrailState, id: SkillId): string {
  const s = skillState(t, id);
  if (s.n === 0) return '';
  if (isSolid(t, id)) return '🌳';
  const part = s.best / topLevel(id);
  return part >= 1 ? '🌸' : part >= 0.5 ? '🌿' : '🌱';
}

function Stop({ k }: { k: Skill }) {
  const { state, beginTrip } = useGame();
  const plant = growth(state.trail, k.id);
  return (
    <button type="button" data-testid={`trail-stop-${k.id}`} onClick={() => { playTap(); tripWords = []; beginTrip(k.id); }}
      className="relative flex min-h-[112px] flex-col items-center justify-center gap-1 rounded-3xl border-4 border-white bg-white/90 p-2 shadow-md active:scale-95">
      <span className="text-5xl leading-none" aria-hidden="true">{k.icon}</span>
      <span className="text-center text-lg font-black leading-tight text-slate-800">{k.name}</span>
      {plant && <span className="absolute -right-1 -top-2 text-3xl" aria-hidden="true">{plant}</span>}
    </button>
  );
}

function TrailMap() {
  const { goToScreen, beginTrip } = useGame();
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 pb-8">
      <button type="button" data-testid="trail-go" onClick={() => { playTap(); tripWords = []; beginTrip(null); }}
        className="flex min-h-[132px] items-center justify-center gap-5 rounded-[2.5rem] border-4 border-white bg-emerald-600 text-white shadow-[0_8px_0_0_#065f46] active:translate-y-2 active:shadow-none">
        <DinoArt dino={DINOS[0]} decorative className="h-24 w-24 object-contain" />
        <span className="text-6xl font-black">Go!</span><span className="text-5xl" aria-hidden="true">➜</span>
      </button>
      {(['words', 'math'] as const).map((area) => (
        <section key={area} className={`rounded-[2rem] p-4 ${area === 'words' ? 'bg-sky-200/80' : 'bg-lime-200/80'}`}>
          <h2 className="mb-3 text-center text-2xl font-black text-slate-800">{area === 'words' ? '🔤 Words' : '🔢 Numbers and Shapes'}</h2>
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">{SKILLS.filter((k) => k.area === area).map((k) => <Stop key={k.id} k={k} />)}</div>
        </section>
      ))}
      <Tap onClick={() => goToScreen('home')} data-testid="button-trail-home" className="text-2xl">🏝️ Home</Tap>
    </div>
  );
}

function TripEnd() {
  const { state, setTrip, goToScreen, beginTrip } = useGame();
  const focus = state.trail.trip?.focus ?? null;
  const next = DINOS.find((d) => d.unlockAt > state.totalCorrect) ?? null;
  const before = [...DINOS].reverse().find((d) => d.unlockAt <= state.totalCorrect)?.unlockAt ?? 0;
  const left = next ? next.unlockAt - state.totalCorrect : 0;
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col items-center gap-5 px-5 pb-8 text-center" data-testid="trail-end">
      <h1 className="text-4xl font-black text-slate-800">You did the trail!</h1>
      <div className="text-6xl">🌸🌸🌸🌸🌸🌸</div>
      {tripWords.length > 0 && (
        <div className="w-full rounded-[2rem] border-4 border-white bg-white/90 p-5 shadow-lg">
          <p className="mb-2 text-2xl font-black text-slate-600">Can you read these?</p>
          <p className="flex flex-wrap justify-center gap-x-5 gap-y-1 text-4xl">{tripWords.slice(0, 8).map((w) => <Word key={w}>{w}</Word>)}</p>
        </div>
      )}
      <div className="w-full rounded-3xl bg-emerald-800/80 p-1"><EggIncubationBar nextDino={next} answersRemaining={left} totalToUnlock={Math.max(1, (next?.unlockAt ?? 0) - before)} /></div>
      <Tap tone="go" onClick={() => { tripWords = []; beginTrip(focus); }} data-testid="trail-again" className="h-24 w-full text-4xl">Again ↻</Tap>
      <Tap onClick={() => setTrip(null)} data-testid="trail-to-map" className="w-full text-3xl">🗺️ Map</Tap>
      <Tap onClick={() => goToScreen('home')} className="w-full text-3xl">🏝️ Home</Tap>
    </div>
  );
}

export function TrailScreen() {
  const { state } = useGame();
  const { trip, round } = state.trail;
  return (
    <div className="absolute inset-0 overflow-y-auto bg-gradient-to-b from-sky-200 via-emerald-100 to-amber-100 pt-24">
      {!trip ? <TrailMap /> : trip.step >= TRIP_LENGTH || !trip.now ? <TripEnd /> : <Play key={`${round}-${trip.now.skill}`} skill={trip.now.skill} level={trip.now.level} step={trip.step} />}
    </div>
  );
}
