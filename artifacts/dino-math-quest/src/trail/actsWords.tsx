import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Boxes, Panel, Scene, Tap, VersusNote, Word, type ActProps } from './kit';
import { isVowelPart } from './rounds';
import { playTap } from '../lib/audio';
import { TRAIL_WORDS } from './words';

const SWAPS: Record<string, string> = { ck: 'c or k', c: 'k', k: 'c', s: 'z', ll: 'l' };
const place = (i: number, n: number) => (i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle');
const pictureOf = (w: string) => TRAIL_WORDS.find((x) => x.word === w)?.icon;

/** Runs a later step only while the round is still on screen. */
function useLater() {
  const ids = useRef<number[]>([]);
  useEffect(() => () => ids.current.forEach(clearTimeout), []);
  return (fn: () => void, ms: number) => { ids.current.push(window.setTimeout(fn, ms)); };
}

/**
 * Boxes plus letter tiles. Right letters stay; only the odd one comes back, so a
 * near-miss spelling is treated as mostly right, which it is.
 */
function Speller({ parts, tray, done, onRight, onWrong, onTouch, hearts = [] }: {
  parts: string[]; tray: string[]; done: boolean; onRight: () => void; onTouch?: () => void;
  onWrong: (at: number, got: string) => void; hearts?: number[];
}) {
  const [slots, setSlots] = useState<(number | null)[]>(() => parts.map(() => null));
  const [held, setHeld] = useState(false);
  const later = useLater();
  const locked = (i: number) => slots[i] !== null && done;

  const put = (tile: number) => {
    if (held || done || slots.includes(tile)) return;
    const at = slots.indexOf(null);
    if (at < 0) return;
    playTap(); onTouch?.();
    const next = [...slots]; next[at] = tile; setSlots(next);
    if (next.includes(null)) return;
    const wrong = next.map((t, i) => (tray[t as number] === parts[i] ? -1 : i)).filter((i) => i >= 0);
    if (wrong.length === 0) { onRight(); return; }
    setHeld(true);
    onWrong(wrong[0], tray[next[wrong[0]] as number]);
    later(() => { setSlots(next.map((t, i) => (wrong.includes(i) ? null : t))); setHeld(false); }, 1100);
  };
  const back = (i: number) => { if (held || locked(i)) return; playTap(); setSlots(slots.map((t, j) => (j === i ? null : t))); };

  return (
    <>
      <div className="flex justify-center gap-2" data-testid="trail-boxes">
        {parts.map((p, i) => {
          const t = slots[i];
          const right = t !== null && tray[t] === p;
          const tone = done || (held && right) ? 'border-emerald-500 bg-emerald-200' : held && t !== null ? 'border-amber-400 bg-amber-100' : t !== null ? 'border-sky-400 bg-white' : 'border-dashed border-sky-300 bg-sky-50';
          return (
            <button key={i} type="button" onClick={() => back(i)} aria-label={`box ${i + 1}`}
              className={`font-read relative flex h-20 min-w-[68px] items-center justify-center rounded-2xl border-4 px-3 text-5xl font-bold text-slate-800 sm:h-24 sm:min-w-[88px] sm:text-6xl ${tone}`}>
              {t !== null ? tray[t] : ''}
              {hearts.includes(i) && <span className="absolute -bottom-4 text-xl" aria-hidden="true">💛</span>}
            </button>
          );
        })}
      </div>
      <div className="mt-7 flex flex-wrap justify-center gap-2.5">
        {tray.map((t, i) => (
          <Tap key={i} tone={slots.includes(i) ? 'soft' : isVowelPart(t) ? 'vowel' : 'plain'} disabled={done || slots.includes(i)} onClick={() => put(i)}
            data-testid={`tile-${t}`} className={`font-read h-[72px] min-w-[72px] text-4xl sm:h-20 sm:min-w-[84px] sm:text-5xl ${slots.includes(i) ? 'opacity-30' : ''}`}>
            {t}
          </Tap>
        ))}
      </div>
    </>
  );
}

const spellNote = (parts: string[], at: number, got: string): React.ReactNode => {
  const want = parts[at];
  const fair = SWAPS[want]?.split(' or ').includes(got);
  if (fair) return <><Word>{got}</Word> can say that too! This word needs a different one.</>;
  if (want === 'e' && at === parts.length - 1) return <>The end is a quiet letter. It says nothing!</>;
  if (isVowelPart(want)) return <>So close! Try a new letter in the <b>{place(at, parts.length)}</b>.</>;
  return <>Good letters! Look at the <b>{place(at, parts.length)}</b>.</>;
};

/** Look, cover, spell: the word shows for support, then hides as soon as she starts. */
function LookCard({ word, hide, parts }: { word: string; hide: boolean; parts?: string[] }) {
  return (
    <div className="flex min-h-[60px] items-center justify-center text-4xl" data-testid="look-card">
      {hide ? <span className="rounded-full bg-slate-100 px-5 py-2 text-xl font-black text-slate-500">🙈 Now you!</span> : parts ? <Boxes parts={parts} /> : <Word className="text-5xl">{word}</Word>}
    </div>
  );
}

export function BuildAct({ q, guide, done, miss, win }: ActProps<'build'>) {
  const [covered, setCovered] = useState(false);
  useEffect(() => { if (guide) setCovered(false); }, [guide]);
  return (
    <Panel className="text-center">
      <div className="text-[5.5rem] leading-none sm:text-[7.5rem]" aria-hidden="true">{q.word.icon}</div>
      <div className="my-2">{guide && !done ? <LookCard word={q.word.word} parts={q.word.parts} hide={covered} /> : <div className="min-h-[60px]" />}</div>
      <Speller parts={q.word.parts} tray={q.tray} done={done} onTouch={() => setCovered(true)}
        onWrong={(at, got) => { miss(spellNote(q.word.parts, at, got)); setCovered(false); }} onRight={() => win(<>You spelled <Word>{q.word.word}</Word>!</>)} />
    </Panel>
  );
}

export function HeartAct({ q, guide, done, miss, win }: ActProps<'heart'>) {
  const { word, tricky, sentence } = q.heart;
  const [covered, setCovered] = useState(false);
  useEffect(() => { if (guide) setCovered(false); }, [guide]);
  const letters = word.split('');
  return (
    <Panel className="text-center">
      <div className="flex min-h-[130px] flex-col items-center justify-center gap-3">
        {covered && !done ? <span className="text-7xl" aria-hidden="true">🙈</span> : (
          <Word className="text-7xl sm:text-8xl" hot={(i) => tricky.includes(i)}>{word}</Word>
        )}
        <p className="text-2xl font-bold text-slate-600">
          {done ? <Word className="text-3xl">{sentence}</Word> : covered ? 'Spell it now.' : tricky.length > 0 ? '💛 = tricky letters' : 'Look at each letter.'}
        </p>
      </div>
      {!covered && !done && <Tap tone="go" pulse={guide} onClick={() => setCovered(true)} className="mx-auto mb-4 px-8 text-2xl" data-testid="heart-cover">Hide it 🙈</Tap>}
      <div className={covered || done ? 'pt-2' : 'pointer-events-none pt-2 opacity-25'}>
        <Speller parts={letters} tray={q.tray} done={done} hearts={tricky}
          onWrong={(at) => { miss(tricky.includes(at) ? <>That is the tricky part. Look again. 💛</> : <>Look at the <b>{place(at, letters.length)}</b>.</>); setCovered(false); }}
          onRight={() => win(<>You know <Word>{word}</Word> by heart!</>)} />
      </div>
    </Panel>
  );
}

export function ReadAct({ q, guide, done, miss, win }: ActProps<'read'>) {
  const [out, setOut] = useState<string[]>([]);
  return (
    <Panel className="text-center">
      {/* The word stands alone. There is no picture to guess from until it has been read. */}
      <div className="flex min-h-[130px] items-center justify-center text-7xl sm:text-8xl">
        {guide || done ? <Boxes parts={q.word.parts} className="text-6xl sm:text-7xl" /> : <Word>{q.word.word}</Word>}
      </div>
      <div className={`mt-4 grid gap-3 ${q.choices.length > 3 ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3'}`}>
        {q.choices.map((c) => {
          const ok = c.word === q.word.word;
          return (
            <Tap key={c.word} data-ok={ok} data-testid={`choice-${c.word}`} tone={done && ok ? 'good' : out.includes(c.word) ? 'soft' : 'plain'} disabled={done || out.includes(c.word)}
              onClick={() => { playTap(); if (ok) win(<>Yes! <Word>{c.word}</Word> {c.icon}</>); else { setOut([...out, c.word]); miss(<VersusNote got={c.word} want={q.word.word} />); } }}
              className="min-h-[120px] flex-col text-6xl sm:min-h-[150px]">
              <span className={out.includes(c.word) ? 'opacity-40' : ''} aria-hidden="true">{c.icon}</span>
              {(out.includes(c.word) || (done && ok)) && <Word className="text-2xl text-slate-600">{c.word}</Word>}
            </Tap>
          );
        })}
      </div>
    </Panel>
  );
}

export function PickAct({ q, guide, done, miss, win }: ActProps<'pick'>) {
  const [out, setOut] = useState<string[]>([]);
  return (
    <Panel className="text-center">
      <div className="py-2 text-[6.5rem] leading-none sm:text-[8rem]" aria-hidden="true">{q.word.icon}</div>
      <div className={`mt-4 grid gap-3 ${q.choices.length === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
        {q.choices.map((c) => {
          const ok = c === q.word.word;
          return (
            <Tap key={c} data-ok={ok} data-testid={`choice-${c}`} tone={done && ok ? 'good' : out.includes(c) ? 'soft' : 'plain'} pulse={guide && ok && !done} disabled={done || out.includes(c)}
              onClick={() => { playTap(); if (ok) win(<>Yes! <Word>{c}</Word> {q.word.icon}</>); else { setOut([...out, c]); miss(<VersusNote got={c} want={q.word.word} />); } }}
              className="font-read min-h-[92px] px-1 text-4xl sm:min-h-[110px] sm:text-6xl">{c}</Tap>
          );
        })}
      </div>
    </Panel>
  );
}

export function MissingAct({ q, guide, done, miss, win }: ActProps<'missing'>) {
  const [out, setOut] = useState<string[]>([]);
  const [trial, setTrial] = useState<string | null>(null);
  const later = useLater();
  const answer = q.word.parts[q.at];
  return (
    <Panel className="text-center">
      <div className="text-[6rem] leading-none sm:text-[7.5rem]" aria-hidden="true">{q.word.icon}</div>
      <div className="mt-4 flex justify-center gap-2">
        {q.word.parts.map((p, i) => (
          <span key={i} className={`font-read flex h-24 min-w-[76px] items-center justify-center rounded-2xl border-4 px-3 text-6xl font-bold ${i !== q.at ? 'border-slate-200 bg-white' : done ? 'border-emerald-500 bg-emerald-200' : 'border-dashed border-amber-400 bg-amber-50 text-amber-700'}`}>
            {i !== q.at ? p : done ? answer : trial ?? '?'}
          </span>
        ))}
      </div>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        {q.choices.map((c) => (
          <Tap key={c} data-ok={c === answer} data-testid={`choice-${c}`} tone={out.includes(c) ? 'soft' : isVowelPart(c) ? 'vowel' : 'plain'} pulse={guide && c === answer && !done} disabled={done || out.includes(c) || trial !== null}
            onClick={() => {
              playTap();
              if (c === answer) { win(<><Word>{q.word.word}</Word> {q.word.icon}</>); return; }
              const made = q.word.parts.map((p, i) => (i === q.at ? c : p)).join('');
              setTrial(c); setOut([...out, c]);
              const pic = pictureOf(made);
              miss(pic ? <>That makes <Word>{made}</Word> {pic}. We want {q.word.icon}.</> : <>That makes <Word>{made}</Word>. We want {q.word.icon}.</>);
              later(() => setTrial(null), 1200);
            }}
            className="font-read h-20 min-w-[80px] text-5xl">{c}</Tap>
        ))}
      </div>
    </Panel>
  );
}

export function LadderAct({ q, guide, done, miss, tell, win }: ActProps<'ladder'>) {
  const [step, setStep] = useState(0);
  const now = q.steps[step], goal = q.steps[step + 1];
  const at = goal ? now.parts.findIndex((p, i) => p !== goal.parts[i]) : -1;
  const [slot, setSlot] = useState<number | null>(q.onlyAt);
  const change = (p: string) => {
    if (slot === null || !goal) return;
    playTap();
    if (slot === at && p === goal.parts[at]) {
      const last = step + 2 >= q.steps.length;
      setStep(step + 1); setSlot(q.onlyAt);
      if (last) win(<>One letter makes a new word!</>); else tell(<>Yes! <Word>{goal.word}</Word> {goal.icon}</>);
      return;
    }
    if (slot !== at) { miss(<>Keep that one. Swap a different letter.</>); setSlot(null); return; }
    const made = now.parts.map((x, i) => (i === slot ? p : x)).join('');
    miss(<>That makes <Word>{made}</Word> {pictureOf(made) ?? ''}. We want {goal.icon}.</>);
  };
  return (
    <Panel className="text-center">
      <div className="mb-3 flex items-center justify-center gap-2 text-4xl sm:text-5xl">
        {q.steps.map((s, i) => (
          <React.Fragment key={s.word}>
            {i > 0 && <span className="text-2xl text-slate-400">➜</span>}
            <span className={`rounded-2xl p-1.5 ${i === step + 1 ? 'bg-amber-200 ring-4 ring-amber-400' : i <= step ? '' : 'opacity-35'}`} aria-hidden="true">{s.icon}</span>
          </React.Fragment>
        ))}
      </div>
      {goal && <p className="mb-3 text-2xl font-black text-slate-600">Make {goal.icon}</p>}
      <div className="flex justify-center gap-2">
        {now.parts.map((p, i) => (
          <motion.button key={`${step}-${i}`} type="button" initial={{ scale: 0.9 }} animate={{ scale: slot === i && !done ? 1.08 : 1 }} disabled={done || q.onlyAt !== null}
            data-testid={`ladder-box-${i}`} onClick={() => { playTap(); setSlot(i); }}
            className={`font-read flex h-24 min-w-[80px] items-center justify-center rounded-2xl border-4 px-3 text-6xl font-bold ${done ? 'border-emerald-500 bg-emerald-200' : slot === i ? 'border-amber-500 bg-amber-100' : 'border-sky-300 bg-white'} ${guide && slot === null && i === at ? 'trail-pulse' : ''}`}>
            {p}
          </motion.button>
        ))}
      </div>
      {goal && (
        <div className={`mt-6 flex justify-center gap-3 ${slot === null ? 'pointer-events-none opacity-25' : ''}`}>
          {q.trays[step].map((p) => (
            <Tap key={p} tone={isVowelPart(p) ? 'vowel' : 'plain'} pulse={guide && slot === at && p === goal.parts[at]} data-testid={`tile-${p}`} onClick={() => change(p)} className="font-read h-20 min-w-[76px] text-5xl">{p}</Tap>
          ))}
        </div>
      )}
      {goal && slot === null && <p className="mt-3 text-xl font-bold text-slate-500">👆 Tap the letter to swap.</p>}
    </Panel>
  );
}

export function ClozeAct({ q, guide, done, miss, win }: ActProps<'cloze'>) {
  const { before, after, answer, icon } = q.cloze;
  const [out, setOut] = useState<string[]>([]);
  return (
    <Panel className="text-center">
      <div className="text-7xl" aria-hidden="true">{icon}</div>
      <p className="font-read my-6 text-4xl font-bold leading-relaxed sm:text-5xl">
        {before} <span className={`inline-block min-w-[110px] rounded-2xl border-4 px-3 ${done ? 'border-emerald-500 bg-emerald-200' : 'border-dashed border-amber-400 bg-amber-50'}`}>{done ? answer : '\u00a0'}</span> {after}
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        {q.choices.map((c) => (
          <Tap key={c} data-ok={c === answer} data-testid={`choice-${c}`} pulse={guide && c === answer && !done} tone={out.includes(c) ? 'soft' : 'plain'} disabled={done || out.includes(c)}
            onClick={() => { playTap(); if (c === answer) win(); else { setOut([...out, c]); miss(<>Read it: {before} <Word className="rounded-md bg-amber-200 px-1">{c}</Word> {after} Hmm!</>); } }}
            className="font-read h-20 min-w-[110px] text-4xl sm:text-5xl">{c}</Tap>
        ))}
      </div>
    </Panel>
  );
}

export function WordSortAct({ q, guide, done, miss, win }: ActProps<'wordsort'>) {
  const [i, setI] = useState(0);
  const item = q.items[i];
  const drop = (bin: string) => {
    if (!item) return;
    playTap();
    if (bin !== item.bin) {
      const b = q.bins.find((x) => x.id === item.bin)!;
      const pic = pictureOf(item.word);
      miss(b.label.startsWith('-') ? <>Look at the end: <Word hot={(k) => k > 0}>{item.word}</Word></>
        : b.label.length === 1 ? <>Look in the middle: <Word hot={(k) => item.word[k] === b.label}>{item.word}</Word></>
          : item.bin === 'many' ? <>See the end: <Word hot={(k) => k === item.word.length - 1}>{item.word}</Word>. That is more than one.</>
            : item.bin === 'one' ? <>Just one <Word>{item.word}</Word>. No s for more.</>
              : <>Read it again: <Word>{item.word}</Word> {pic ?? ''}</>);
      return;
    }
    if (i + 1 >= q.items.length) win(<>Every word is home!</>);
    setI(i + 1);
  };
  return (
    <Panel className="text-center">
      <div className="flex min-h-[120px] items-center justify-center">
        {item ? <motion.div key={item.word} initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="font-read rounded-3xl border-4 border-amber-300 bg-amber-50 px-8 py-3 text-6xl font-bold" data-testid="sort-word" data-bin={item.bin}>{item.word}</motion.div> : <span className="text-7xl">🎉</span>}
      </div>
      <div className={`mt-4 grid gap-3 ${q.bins.length === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
        {q.bins.map((b) => (
          <button key={b.id} type="button" disabled={done} onClick={() => drop(b.id)} data-testid={`bin-${b.id}`}
            className={`flex min-h-[230px] flex-col overflow-hidden rounded-3xl border-4 border-sky-300 bg-sky-50 active:scale-[0.98] ${guide && item?.bin === b.id ? 'trail-pulse' : ''}`}>
            <span className="flex w-full items-center justify-center gap-2 bg-sky-500 py-3 text-3xl font-black text-white">
              {b.icon && <span aria-hidden="true">{b.icon}</span>}<span className={b.label.length > 7 ? 'text-xl leading-tight' : 'font-read'}>{b.label}</span>
            </span>
            <span className="flex w-full flex-col items-center gap-1 p-2">
              {q.items.slice(0, i).filter((x) => x.bin === b.id).map((x) => (
                <span key={x.word} className="text-3xl"><Word>{x.word}</Word> <span aria-hidden="true">{pictureOf(x.word) ?? ''}</span></span>
              ))}
            </span>
          </button>
        ))}
      </div>
    </Panel>
  );
}

export function SentenceAct({ q, guide, done, miss, win }: ActProps<'sentence'>) {
  const [slots, setSlots] = useState<(number | null)[]>(() => q.words.map(() => null));
  const [held, setHeld] = useState(false);
  const later = useLater();
  const at = slots.indexOf(null);
  const put = (t: number) => {
    if (held || done || at < 0 || slots.includes(t)) return;
    playTap();
    const next = [...slots]; next[at] = t; setSlots(next);
    if (next.includes(null)) return;
    const bad = next.findIndex((x, i) => q.tiles[x as number] !== q.words[i]);
    if (bad < 0) { win(<><Word>{q.words.join(' ').replace(/ ([.?])/, '$1')}</Word></>); return; }
    const got = q.tiles[next[bad] as number];
    miss(bad === 0 ? <>A sentence starts with a <b>big letter</b>.</> : /[.?]/.test(q.words[bad]) && /[.?]/.test(got)
      ? (q.words[bad] === '?' ? <>This one asks. It ends with <Word>?</Word></> : <>This one tells. It ends with <Word>.</Word></>)
      : /[.?]/.test(got) ? <>The end mark goes last.</> : <>Read it from the start. Does it match?</>);
    setHeld(true);
    later(() => { setSlots(next.map((x, i) => (i < bad ? x : null))); setHeld(false); }, 1300);
  };
  const back = (i: number) => { if (held || done) return; playTap(); setSlots(slots.map((x, j) => (j === i ? null : x))); };
  return (
    <Panel className="text-center">
      <div className="mx-auto w-52 rounded-3xl bg-sky-50 sm:w-72"><Scene s={q.scene} /></div>
      <div className="mt-4 flex flex-wrap items-end justify-center gap-1.5">
        <span className="text-5xl" aria-hidden="true">🚂</span>
        {slots.map((t, i) => (
          <button key={i} type="button" onClick={() => back(i)} aria-label={`word ${i + 1}`}
            className={`font-read h-16 min-w-[58px] rounded-2xl border-4 px-2.5 text-3xl font-bold sm:h-[72px] sm:text-4xl ${done ? 'border-emerald-500 bg-emerald-200' : t !== null ? (held && q.tiles[t] !== q.words[i] ? 'border-amber-400 bg-amber-100' : 'border-sky-400 bg-white') : 'border-dashed border-sky-300 bg-sky-50'}`}>
            {t !== null ? q.tiles[t] : ''}
          </button>
        ))}
      </div>
      <div className="mt-6 flex flex-wrap justify-center gap-2.5">
        {q.tiles.map((w, i) => (
          <Tap key={i} data-testid={`tile-${w}`} tone={slots.includes(i) ? 'soft' : 'pick'} disabled={done || slots.includes(i)} pulse={guide && !held && at >= 0 && w === q.words[at] && !slots.includes(i)}
            onClick={() => put(i)} className={`font-read min-w-[72px] text-3xl sm:text-4xl ${slots.includes(i) ? 'opacity-30' : ''}`}>{w}</Tap>
        ))}
      </div>
    </Panel>
  );
}

export function SceneAct({ q, guide, done, miss, win }: ActProps<'scene'>) {
  const [out, setOut] = useState<number[]>([]);
  const goal = q.choices[q.answer];
  return (
    <Panel className="text-center">
      <p className="font-read py-6 text-4xl font-bold leading-snug sm:text-5xl" data-testid="scene-text">{q.text}</p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {q.choices.map((s, i) => {
          const ok = i === q.answer;
          return (
            <Tap key={i} data-ok={ok} data-testid={`scene-${i}`} tone={done && ok ? 'good' : out.includes(i) ? 'soft' : 'plain'} disabled={done || out.includes(i)} pulse={guide && ok && !done}
              onClick={() => {
                playTap();
                if (ok) { win(); return; }
                setOut([...out, i]);
                miss(s.type === 'where' && goal.type === 'where' && s.a === goal.b ? <>Who comes first? Read: <Word>{`The ${goal.a}`}</Word> …</>
                  : s.type === 'where' && goal.type === 'where' && s.rel !== goal.rel ? <>Look at this word: <Word className="rounded-md bg-amber-300 px-1">{goal.rel}</Word></>
                    : <>Read each word again. Which one does not fit?</>);
              }}
              className="flex-col bg-sky-50 p-1">
              <Scene s={s} className={out.includes(i) ? 'opacity-40' : ''} />
            </Tap>
          );
        })}
      </div>
    </Panel>
  );
}

export function TwinsAct({ q, guide, done, miss, tell, win }: ActProps<'twins'>) {
  const [i, setI] = useState(0);
  const [out, setOut] = useState<string[]>([]);
  const r = q.rows[Math.min(i, q.rows.length - 1)];
  return (
    <Panel className="text-center">
      <div className="mb-4 flex justify-center gap-3">
        {q.rows.map((x, k) => (
          <span key={x.big} className={`font-read rounded-2xl px-3 py-1 text-3xl font-bold ${k < i || done ? 'bg-emerald-200 text-emerald-950' : k === i ? 'bg-amber-200' : 'bg-slate-100 text-slate-300'}`}>{x.big}{k < i || done ? x.big.toLowerCase() : ''}</span>
        ))}
      </div>
      <div className="font-read text-[9rem] font-bold leading-none text-sky-700">{r.big}</div>
      <p className="mb-4 mt-2 text-2xl font-black text-slate-600">Find the little one.</p>
      <div className="flex flex-wrap justify-center gap-3">
        {r.choices.map((c) => {
          const ok = c === r.big.toLowerCase();
          return (
            <Tap key={c} data-ok={ok} data-testid={`choice-${c}`} tone={out.includes(c) ? 'soft' : 'plain'} pulse={guide && ok && !done} disabled={done || out.includes(c)}
              onClick={() => {
                playTap();
                if (!ok) { setOut([...out, c]); miss(<>That is little <Word>{c.toUpperCase()}</Word>. We want {'\u201C'}<Word>{r.big}</Word>{'\u201D'}.</>); return; }
                setOut([]);
                if (i + 1 >= q.rows.length) win(<>All the twins are home!</>); else { tell(<><Word>{r.big + c}</Word> Twins!</>); setI(i + 1); }
              }}
              className="font-read h-24 min-w-[88px] text-6xl">{c}</Tap>
          );
        })}
      </div>
    </Panel>
  );
}
