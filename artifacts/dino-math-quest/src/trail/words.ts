/**
 * Word bank for Dino Trail. Written as graphemes, not letters: `sh-i-p` is three
 * boxes because it is three sounds, which is how Massachusetts asks children to
 * spell (L.K.2.d/e) and how a silent game can still show sound structure.
 *
 * Pictures must be nameable without audio. If a picture has two likely names
 * (kitty/cat is fine, both are taught; mug/cup is not), leave the word out.
 */
export type WordKind = 'cvc' | 'digraph' | 'blend' | 'long';

export interface TrailWord {
  word: string;
  /** Letter groups, one per sound. A silent final e is its own box. */
  parts: string[];
  icon: string;
  kind: WordKind;
}

const bank = (kind: WordKind, rows: string): TrailWord[] =>
  rows.trim().split(/\s+/).map((row) => {
    const [spelling, icon] = row.split('=');
    const parts = spelling.split('-');
    return { word: parts.join(''), parts, icon, kind };
  });

export const TRAIL_WORDS: TrailWord[] = [
  ...bank('cvc', `
    c-a-t=🐱 h-a-t=🎩 b-a-t=🦇 r-a-t=🐀 m-a-p=🗺️ c-a-p=🧢 v-a-n=🚐 c-a-n=🥫 p-a-n=🍳 b-a-g=👜
    d-o-g=🐶 l-o-g=🪵 f-o-x=🦊 b-o-x=📦 p-o-t=🍲 h-o-t=🥵
    p-i-g=🐷 p-i-n=📌 l-i-p=👄 s-i-x=6️⃣ k-i-d=🧒
    s-u-n=☀️ b-u-s=🚌 b-u-g=🐛 c-u-p=🥤 n-u-t=🥜 t-u-b=🛁 r-u-n=🏃 h-u-g=🤗 h-u-t=🛖
    b-e-d=🛏️ h-e-n=🐔 t-e-n=🔟 n-e-t=🥅 p-e-n=🖊️ l-e-g=🦵 w-e-b=🕸️ j-e-t=✈️ r-e-d=🔴`),
  ...bank('digraph', `
    sh-i-p=🚢 f-i-sh=🐟 sh-e-ll=🐚 d-u-ck=🦆 s-o-ck=🧦 l-o-ck=🔒 r-o-ck=🪨 ch-i-ck=🐥 r-i-ng=💍 k-i-ng=🤴 b-e-ll=🔔 b-a-th=🛀`),
  ...bank('blend', `
    f-r-o-g=🐸 c-r-a-b=🦀 d-r-u-m=🥁 f-l-a-g=🚩 s-w-i-m=🏊 t-e-n-t=⛺ h-a-n-d=✋ m-i-l-k=🥛 t-r-u-ck=🚚 c-l-o-ck=🕐 s-l-e-d=🛷`),
  ...bank('long', `
    c-a-k-e=🎂 b-i-k-e=🚲 b-o-n-e=🦴 r-o-s-e=🌹 n-o-s-e=👃 k-i-t-e=🪁 c-o-n-e=🍦 s-n-a-k-e=🐍
    m-oo-n=🌙 b-oa-t=⛵ g-oa-t=🐐 c-oa-t=🧥 r-ai-n=🌧️ t-r-ee=🌳 b-ee=🐝 l-ea-f=🍃 sh-ee-p=🐑 b-oo-k=📖 h-oo-k=🪝 t-r-ai-n=🚂`),
];

const byWord = new Map(TRAIL_WORDS.map((w) => [w.word, w]));
export function getWord(word: string): TrailWord {
  const found = byWord.get(word);
  if (!found) throw new Error(`Unknown trail word: ${word}`);
  return found;
}

/** Each step changes one box. Order matters. */
export const LADDERS: string[][][] = [
  // Level 1: only the first box changes.
  [['cat', 'hat', 'bat', 'rat'], ['pan', 'can', 'van'], ['dog', 'log'], ['box', 'fox'], ['ten', 'pen', 'hen'], ['bug', 'hug'], ['sun', 'run'], ['red', 'bed'], ['net', 'jet'], ['cap', 'map'], ['pot', 'hot']],
  // Level 2: only the last box changes.
  [['cat', 'can', 'cap'], ['bat', 'bag'], ['pin', 'pig'], ['hut', 'hug'], ['bus', 'bug']],
  // Level 3: any box can change.
  [['cap', 'cup'], ['pan', 'pin', 'pen', 'hen'], ['bat', 'bag', 'bug', 'bus'], ['hat', 'hot', 'pot'], ['hug', 'hut', 'hat', 'cat', 'can', 'pan'], ['pig', 'pin', 'pen', 'ten'], ['map', 'cap', 'cat', 'hat', 'hut', 'nut'], ['red', 'bed'], ['bug', 'bag', 'bat', 'cat']],
  // Level 4: teams of letters and quiet e.
  [['sock', 'rock', 'lock'], ['ring', 'king'], ['nose', 'rose'], ['cone', 'bone'], ['goat', 'boat', 'coat'], ['hook', 'book']],
];

export interface HeartWord { word: string; tricky: number[]; sentence: string }
/**
 * High-frequency words (RF.K.3.c). `tricky` marks letters that do not say what
 * a kindergartner expects; the rest can be sounded out. Teaching the regular
 * part *and* the tricky part is what separates this from memorizing a shape.
 */
export const HEART_WORDS: HeartWord[][] = [
  [
    { word: 'to', tricky: [1], sentence: 'I go to bed.' },
    { word: 'do', tricky: [1], sentence: 'I can do it.' },
    { word: 'my', tricky: [1], sentence: 'It is my hat.' },
    { word: 'is', tricky: [1], sentence: 'The sun is hot.' },
    { word: 'he', tricky: [], sentence: 'Yes, he can run.' },
    { word: 'we', tricky: [], sentence: 'Yes, we can hug.' },
    { word: 'go', tricky: [], sentence: 'I can go.' },
  ],
  [
    { word: 'the', tricky: [2], sentence: 'I see the dog.' },
    { word: 'you', tricky: [1, 2], sentence: 'I see you.' },
    { word: 'she', tricky: [], sentence: 'Yes, she is six.' },
    { word: 'are', tricky: [0, 2], sentence: 'We are pals.' },
    { word: 'was', tricky: [1, 2], sentence: 'It was hot.' },
    { word: 'of', tricky: [1], sentence: 'A cup of milk.' },
    { word: 'see', tricky: [], sentence: 'I see a bug.' },
  ],
  [
    { word: 'said', tricky: [1, 2], sentence: 'Mama said yes.' },
    { word: 'have', tricky: [3], sentence: 'I have a cat.' },
    { word: 'does', tricky: [1, 2, 3], sentence: 'He does it.' },
    { word: 'come', tricky: [1, 3], sentence: 'You can come.' },
    { word: 'they', tricky: [2, 3], sentence: 'Yes, they can run.' },
    { word: 'what', tricky: [2], sentence: 'I see what it is.' },
    { word: 'love', tricky: [1, 3], sentence: 'I love Max.' },
  ],
];

export interface Cloze { before: string; after: string; answer: string; foils: string[]; icon: string }
/** Only one choice makes a sentence. Foils look alike, so shape-guessing fails. */
export const CLOZES: Cloze[] = [
  { before: 'I', after: 'a cat.', answer: 'see', foils: ['she', 'the'], icon: '👀🐱' },
  { before: 'The sun', after: 'hot.', answer: 'is', foils: ['it', 'in'], icon: '☀️' },
  { before: 'I', after: 'a dog.', answer: 'have', foils: ['has', 'he'], icon: '🐶' },
  { before: 'The bus', after: 'red.', answer: 'was', foils: ['saw', 'we'], icon: '🚌' },
  { before: 'The pig is in', after: 'mud.', answer: 'the', foils: ['they', 'then'], icon: '🐷' },
  { before: 'We', after: 'big.', answer: 'are', foils: ['is', 'am'], icon: '🦕🦖' },
  { before: 'A cup', after: 'milk.', answer: 'of', foils: ['if', 'off'], icon: '🥤' },
  { before: 'Look at', after: 'hat!', answer: 'my', foils: ['me', 'may'], icon: '🎩' },
  { before: 'I go', after: 'bed.', answer: 'to', foils: ['do', 'top'], icon: '🛏️' },
  { before: 'Mama', after: 'yes.', answer: 'said', foils: ['sad', 'sand'], icon: '💕' },
];

export interface SortSet { bins: { id: string; label: string; icon?: string }[]; words: Record<string, string[]> }
export const WORD_SORTS: SortSet[][] = [
  // Word families: the ending is the clue.
  [
    { bins: [{ id: 'at', label: '-at' }, { id: 'an', label: '-an' }], words: { at: ['cat', 'hat', 'bat', 'rat'], an: ['can', 'van', 'pan'] } },
    { bins: [{ id: 'ug', label: '-ug' }, { id: 'un', label: '-un' }], words: { ug: ['bug', 'hug', 'rug', 'mug'], un: ['sun', 'run', 'fun', 'bun'] } },
    { bins: [{ id: 'en', label: '-en' }, { id: 'et', label: '-et' }], words: { en: ['hen', 'ten', 'pen', 'men'], et: ['net', 'jet', 'pet', 'wet'] } },
    { bins: [{ id: 'ig', label: '-ig' }, { id: 'in', label: '-in' }], words: { ig: ['pig', 'big', 'dig', 'wig'], in: ['pin', 'fin', 'win', 'bin'] } },
  ],
  // Meaning: the word must be read, because nothing else gives it away.
  [
    { bins: [{ id: 'pet', label: 'animals', icon: '🐾' }, { id: 'food', label: 'food', icon: '🍽️' }], words: { pet: ['cat', 'dog', 'pig', 'hen', 'fox', 'rat'], food: ['nut', 'ham', 'jam', 'bun', 'egg', 'fig'] } },
    { bins: [{ id: 'go', label: 'things that go', icon: '🚗' }, { id: 'wear', label: 'things to wear', icon: '👕' }], words: { go: ['bus', 'van', 'jet', 'cab'], wear: ['hat', 'cap', 'sock', 'vest'] } },
  ],
  // One or many (L.K.1.c plurals).
  [
    { bins: [{ id: 'one', label: 'one', icon: '1️⃣' }, { id: 'many', label: 'more', icon: '➕' }], words: { one: ['cat', 'dog', 'pig', 'bug', 'bus'], many: ['cats', 'dogs', 'pigs', 'bugs', 'hats'] } },
    { bins: [{ id: 'one', label: 'one', icon: '1️⃣' }, { id: 'many', label: 'more', icon: '➕' }], words: { one: ['box', 'hat', 'cup', 'hen', 'fox'], many: ['boxes', 'cups', 'hens', 'foxes', 'buses'] } },
  ],
  // Middle vowel, three houses (RF.K.3.b).
  [
    { bins: [{ id: 'a', label: 'a' }, { id: 'i', label: 'i' }, { id: 'o', label: 'o' }], words: { a: ['cat', 'map', 'bag', 'ham'], i: ['pig', 'lip', 'six', 'fin'], o: ['dog', 'hop', 'box', 'mom'] } },
    { bins: [{ id: 'e', label: 'e' }, { id: 'u', label: 'u' }, { id: 'a', label: 'a' }], words: { e: ['bed', 'web', 'hen', 'leg'], u: ['bus', 'cup', 'mud', 'nut'], a: ['van', 'cap', 'jam', 'rat'] } },
  ],
];
