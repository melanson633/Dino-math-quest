/**
 * The Dino Trail skill map. One entry per mechanic; each has a short learning
 * trajectory (`levels`, easiest first) and the Massachusetts kindergarten
 * standards it practises (2017 Math and ELA frameworks). Codes are for grown-ups
 * only and never appear on a child screen.
 */
export type SkillId =
  | 'feed' | 'tens' | 'nests' | 'cave' | 'compare' | 'hop' | 'lineup' | 'sort' | 'shapefind' | 'shapebuild' | 'writenum'
  | 'build' | 'read' | 'pick' | 'missing' | 'ladder' | 'heart' | 'sentence' | 'scene' | 'wordsort' | 'twins' | 'writeletter';

export interface Skill {
  id: SkillId;
  area: 'words' | 'math';
  /** Child-facing stop name. Short, readable words only. */
  name: string;
  icon: string;
  standards: string[];
  /** What a grown-up would see her do at each level, easiest first. */
  levels: string[];
  /** Guided play waits until this skill reaches this level. Free choice never waits. */
  after?: [SkillId, number];
  home: string;
}

export const SKILLS: Skill[] = [
  // ── Words: spelling and reading words in print ─────────────────────────────
  { id: 'build', area: 'words', name: 'Spell It', icon: '🧱', standards: ['L.K.2.d', 'L.K.2.e', 'RF.K.2.d'],
    levels: ['Spells three-sound words from a small tray', 'Spells three-sound words with every vowel on offer', 'Spells with letter teams: sh, ck, ch, ng', 'Spells words with blends: frog, tent', 'Spells long-vowel words: cake, moon'],
    home: 'Say a short word. Ask for one finger per sound, then write one letter group per finger.' },
  { id: 'read', area: 'words', name: 'Read It', icon: '📖', standards: ['RF.K.3', 'RF.K.3.a', 'RF.K.3.b'],
    levels: ['Reads three-letter words with clear choices', 'Reads three-letter words when only one letter differs', 'Reads letter teams and blends', 'Reads long-vowel words'],
    home: 'Write a word. Keep the picture hidden until she has read it.' },
  { id: 'pick', area: 'words', name: 'Word Spy', icon: '🔍', standards: ['RF.K.3.d', 'RF.K.1.b'],
    levels: ['Finds a word when the first letter differs', 'Finds a word when the last letter differs', 'Finds a word when the vowel differs', 'Finds a word among mixed-up letters', 'Finds the correct spelling of a longer word'],
    after: ['read', 1], home: 'Write pin, pen, pan. Ask which one writes with ink.' },
  { id: 'missing', area: 'words', name: 'Lost Letter', icon: '🧩', standards: ['RF.K.2.d', 'RF.K.3.b', 'L.K.2.d'],
    levels: ['Finds the first letter', 'Finds the last letter', 'Finds the middle vowel', 'Finds a letter team'],
    home: 'Cover one letter of a word on a cereal box. Ask what is hiding.' },
  { id: 'ladder', area: 'words', name: 'Word Swap', icon: '🔁', standards: ['RF.K.2.e', 'RF.K.3.d', 'RF.K.2.c'],
    levels: ['Swaps the first letter: cat to hat', 'Swaps the last letter: cat to can', 'Chooses which letter to swap', 'Swaps in words with letter teams'],
    after: ['build', 1], home: 'Spell cat with magnets. Ask for hat with only one move.' },
  { id: 'heart', area: 'words', name: 'Heart Words', icon: '💛', standards: ['RF.K.3.c'],
    levels: ['Spells: to, do, my, is, we', 'Spells: the, you, are, was, of', 'Spells: said, have, does, they', 'Chooses the right little word in a sentence'],
    home: 'Point to the tricky part of "said". The s and d are fair. The middle is the part to learn by heart.' },
  { id: 'wordsort', area: 'words', name: 'Word Homes', icon: '🏠', standards: ['RF.K.2.a', 'L.K.5.a', 'L.K.1.c', 'RF.K.3.b'],
    levels: ['Sorts words by ending: -at, -an', 'Reads words and sorts by meaning', 'Sorts one and more than one', 'Sorts words by middle vowel'],
    after: ['read', 1], home: 'Write six words on cards. Sort them two different ways.' },
  { id: 'sentence', area: 'words', name: 'Word Train', icon: '🚂', standards: ['RF.K.1.c', 'L.K.1.a', 'L.K.2.b', 'L.K.2.c'],
    levels: ['Builds a three or four word sentence', 'Builds a six word sentence', 'Builds a sentence and picks its end mark'],
    after: ['read', 1], home: 'Cut a sentence into words. Mix them up and build it again.' },
  { id: 'scene', area: 'words', name: 'Read and Find', icon: '🖼️', standards: ['RF.K.4', 'K.G.1', 'RF.K.1.a'],
    levels: ['Reads "two cats", "a big pig"', 'Reads a sentence with on, in, under', 'Reads who is where: the cat on the box, or the box on the cat', 'Reads above, below, behind, in front of, next to'],
    after: ['read', 1], home: 'Leave a note: "The snack is under the hat."' },
  { id: 'twins', area: 'words', name: 'Letter Twins', icon: '🔠', standards: ['RF.K.1.d'],
    levels: ['Matches big and small letters that look alike', 'Matches big and small letters that look different', 'Tells b, d, p and q apart'],
    home: 'Hunt for a big and a small version of one letter on a sign.' },
  { id: 'writeletter', area: 'words', name: 'Write Letters', icon: '✏️', standards: ['L.K.2.a'],
    levels: ['Traces round and straight letters', 'Traces the other small letters', 'Traces big letters', 'Writes the first letter of a word from memory'],
    home: 'Use a wet finger on a chalkboard. Start at the top.' },

  // ── Math ───────────────────────────────────────────────────────────────────
  { id: 'feed', area: 'math', name: 'Feed Dino', icon: '🫐', standards: ['K.CC.4', 'K.CC.5'],
    levels: ['Counts out 1 to 5', 'Counts out 6 to 10', 'Counts on: has 4, makes 9', 'Counts out 11 to 20'],
    home: 'Ask for exactly 8 grapes. She stops by herself; you say nothing.' },
  { id: 'cave', area: 'math', name: 'Dino Cave', icon: '🕳️', standards: ['K.OA.1', 'K.OA.2', 'K.OA.4', 'K.OA.5'],
    levels: ['Adds within 5 with dinos out of sight', 'Takes away within 5', 'Adds and takes away within 10', 'Finds the hidden part of a number'],
    after: ['feed', 1], home: 'Hide some of 6 coins in your hand. Show the rest. Ask how many hide.' },
  { id: 'nests', area: 'math', name: 'Two Nests', icon: '🪺', standards: ['K.OA.3'],
    levels: ['Splits 3 or 4 two ways', 'Splits 5 three ways', 'Splits 6 or 7 three ways', 'Splits 8, 9 or 10 four ways'],
    after: ['feed', 1], home: 'Put 5 crackers on two plates. Find another way.' },
  { id: 'tens', area: 'math', name: 'Egg Box', icon: '🥚', standards: ['K.NBT.1', 'K.CC.1', 'K.CC.3'],
    levels: ['Builds 11 to 14 as ten and some ones', 'Builds 15 to 19 as ten and some ones', 'Counts by tens to 100', 'Builds numbers like 34 (a step past kindergarten)'],
    after: ['feed', 2], home: 'Fill an egg box with ten things. Add 4 more. Ask how many without counting again.' },
  { id: 'hop', area: 'math', name: 'Stone Hop', icon: '🐾', standards: ['K.CC.1', 'K.CC.2', 'K.OA.1'],
    levels: ['Hops on 1 to 3 from any number', 'Hops on or back within 10', 'Hops on or back within 20', 'Hops by tens', 'Hops past a ten: 38, 39, 40, 41'],
    home: 'On the stairs, say "We are on 6. Three more. Where will we land?"' },
  { id: 'compare', area: 'math', name: 'More or Same', icon: '⚖️', standards: ['K.CC.6', 'K.CC.7'],
    levels: ['Compares groups to 5, with "same"', 'Compares groups to 10 when size tries to trick her', 'Compares written numbers to 10'],
    home: 'Spread 5 buttons wide and push 7 close together. Ask which has more.' },
  { id: 'lineup', area: 'math', name: 'Long and Short', icon: '📏', standards: ['K.MD.1', 'K.MD.2'],
    levels: ['Compares two lengths', 'Lines up the ends before comparing', 'Compares three lengths', 'Reads a balance: heavy goes down'],
    home: 'Compare two pencils. Push one forward. Ask if it got longer.' },
  { id: 'sort', area: 'math', name: 'Sort It', icon: '🧺', standards: ['K.MD.3'],
    levels: ['Sorts by color, then finds the most', 'Sorts by shape when color changes', 'Sorts into three and finds the most', 'Sorts into three and finds the fewest'],
    home: 'Sort the laundry. Count each pile. Which pile has the most?' },
  { id: 'shapefind', area: 'math', name: 'Shape Hunt', icon: '🔺', standards: ['K.G.2', 'K.G.3', 'K.G.4'],
    levels: ['Finds circles, squares, triangles', 'Finds tilted and skinny shapes, and rejects fakes', 'Finds hexagons, and shapes by their corners', 'Finds cubes, cones, cylinders, spheres', 'Tells flat from solid'],
    home: 'Tip a book onto its corner. Ask if it is still a rectangle.' },
  { id: 'shapebuild', area: 'math', name: 'Shape Build', icon: '🔷', standards: ['K.G.6'],
    levels: ['Fills a shape with the lines showing', 'Fills a hexagon with bigger blocks', 'Fills a picture with no lines'],
    home: 'Fold a square into two triangles. What else can the two triangles make?' },
  { id: 'writenum', area: 'math', name: 'Write Numbers', icon: '🖍️', standards: ['K.CC.3', 'L.K.2.f'],
    levels: ['Traces 0 to 5', 'Traces 6 to 9', 'Traces 10 to 20', 'Counts, then writes the number from memory'],
    after: ['feed', 1], home: 'Let her write the numbers on the shopping list.' },
];

export const SKILL_BY_ID = Object.fromEntries(SKILLS.map((s) => [s.id, s])) as Record<SkillId, Skill>;
