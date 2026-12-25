import React from 'react';
import { useGame } from '../context/GameContext';
import { SKILLS } from './skills';
import { isSolid, skillState } from './engine';
import { growth } from './TrailScreen';

/** For grown-ups only: what she is working on, in plain words, with the state standard codes. */
export function LearningView({ onBack }: { onBack: () => void }) {
  const { state } = useGame();
  const t = state.trail;
  return (
    <div className="flex flex-col gap-4 text-slate-800" data-testid="learning-view">
      <p className="text-sm font-semibold text-slate-600">Dino Trail follows the Massachusetts kindergarten frameworks. Codes are for you. Your child never sees them.</p>
      {(['words', 'math'] as const).map((area) => (
        <section key={area}>
          <h3 className="mb-2 text-xl font-black">{area === 'words' ? 'Words' : 'Numbers and shapes'}</h3>
          <ul className="flex flex-col gap-2">
            {SKILLS.filter((k) => k.area === area).map((k) => {
              const s = skillState(t, k.id);
              return (
                <li key={k.id} className="rounded-2xl bg-slate-50 p-3">
                  <details>
                    <summary className="cursor-pointer text-base font-black">{k.icon} {k.name} <span aria-hidden="true">{growth(t, k.id)}</span>
                      <span className="block text-sm font-semibold text-slate-600">{s.n === 0 ? 'Not tried yet' : isSolid(t, k.id) ? `Solid: ${k.levels[s.lv]}` : `Working on: ${k.levels[s.lv]}`}</span>
                    </summary>
                    <ol className="mt-2 list-decimal pl-5 text-sm font-semibold text-slate-600">{k.levels.map((l, i) => <li key={l} className={i === s.lv && s.n > 0 ? 'font-black text-emerald-800' : ''}>{l}</li>)}</ol>
                    <p className="mt-2 text-sm"><b>At home:</b> {k.home}</p>
                    <p className="mt-1 text-xs font-semibold text-slate-500">{k.standards.join(' · ')}</p>
                  </details>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      <section className="rounded-2xl bg-amber-50 p-3 text-sm font-semibold">
        <h3 className="text-base font-black">What a silent game cannot teach</h3>
        Do these out loud, together: rhyming, clapping syllables, saying the sounds in a word, counting aloud to 100, and talking about stories.
      </section>
      <button type="button" onClick={onBack} data-testid="learning-back" className="h-16 w-full rounded-2xl bg-gray-100 text-xl font-bold text-gray-700">Back</button>
    </div>
  );
}
