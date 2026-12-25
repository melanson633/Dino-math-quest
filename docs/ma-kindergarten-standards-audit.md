# Massachusetts kindergarten standards audit

Measured 2026-12-25. Two assumptions shape everything here: **the game is played with
the sound off**, and the player is Charlotte, who already reads simple words.

The skill map in `artifacts/dino-math-quest/src/trail/skills.ts` is the live source.
If this file and the code disagree, the code wins.

## Verdict

Before this work, every math question was a tap on one of three choices, and the
words game was all capital letters. A child could finish many rounds by matching
or by guessing. Most of the math standards had no activity at all.

Dino Trail adds 22 activities and 88 levels. Half of guided play is words. The older
Math and Words games are still there, with repairs listed below.

## Math (2017 framework)

| Standard | What it asks | Before | Now |
| --- | --- | --- | --- |
| K.CC.1 | Count to 100 by ones and tens | No | Stone Hop, Egg Box. Print only; counting aloud needs a person |
| K.CC.2 | Count on from any number | No | Stone Hop |
| K.CC.3 | Write 0 to 20 | No | Write Numbers |
| K.CC.4 | Counting tells how many | Partly | Feed Dino |
| K.CC.5 | Count out a given number | No: picked a numeral | Feed Dino. She stops by herself |
| K.CC.6 | More, less, same | Partly | More or Same. Big and small eggs, so size cannot give the answer |
| K.CC.7 | Compare written numbers to 10 | Partly | More or Same |
| K.OA.1–2 | Add and take away within 10 | 3 choices | Dino Cave. The dinos go out of sight, so she cannot just count them |
| K.OA.3 | Break a number into pairs, more than one way | No | Two Nests |
| K.OA.4 | Find the partner that makes ten | 3 choices | Dino Cave, hidden part. Ten is the whole at least half of the time |
| K.OA.5 | Fluent within 5 | Partly | Dino Cave. No timer, by design |
| K.NBT.1 | 11 to 19 as ten and some ones | No | Egg Box |
| K.MD.1–2 | Describe and compare length and weight | No | Long and Short |
| K.MD.3 | Sort, count, compare the groups | No | Sort It |
| K.G.1 | Above, below, next to, behind | No | Read and Find. She reads the position word |
| K.G.2–3 | Name shapes at any turn or size; flat or solid | Upright only | Shape Hunt |
| K.G.4 | Compare shapes by sides and corners | No | Shape Hunt |
| K.G.5 | Build shapes from parts and draw them | No | **Not covered.** Use sticks, clay and paper |
| K.G.6 | Put shapes together to make bigger ones | No | Shape Build |

## Words (2017 ELA framework: foundational reading and language)

| Standard | What it asks | Before | Now |
| --- | --- | --- | --- |
| RF.K.1.a–c | Left to right; letters make words; spaces | Partly | Word Train, Word Spy, Read and Find |
| RF.K.1.d | All big and small letters | Capitals only | Letter Twins; every trail word is in lowercase |
| RF.K.2.a, c | Rhymes; first part and rest | Sign gave the answer | In print only: Word Homes, Word Swap |
| RF.K.2.b | Count and blend syllables | No | **Not covered.** Needs a voice |
| RF.K.2.d | First, middle and last sound | First letter only | Lost Letter, Spell It |
| RF.K.2.e | Change one sound, make a new word | No | Word Swap |
| RF.K.3.a–b | Letter sounds, long and short vowels | No | Read It, Lost Letter. Print side only |
| RF.K.3.c | Common words by sight | Partly | Heart Words. Only the tricky letters are marked |
| RF.K.3.d | Tell apart words that look alike | No | Word Spy, Word Swap |
| RF.K.4 | Read simple text and understand it | No | Read and Find |
| L.K.1.a | Make complete sentences | No | Word Train. She orders given words; making her own needs talk |
| L.K.1.b | Ask questions | No | **Not covered.** Needs talk |
| L.K.1.c | Plurals, said aloud | No | In print only: Word Homes |
| L.K.2.a | Print big and small letters | No | Write Letters |
| L.K.2.b–c | First capital, end mark | No | Word Train |
| L.K.2.d–e | Write letters for sounds; spell simple words | Letters given in capitals | Spell It |
| L.K.4, L.K.5.b–d, L.K.6 | Word meanings, opposites, new words | No | **Not covered.** Needs talk and books |
| L.K.5.a | Sort into categories | No | Word Homes |

## What a silent game cannot teach

- Letter sounds, rhymes, and syllables out loud.
- Counting out loud.
- Talk about a story, new words in talk, and most of the speaking, literature and writing strands.

These need a person for a few minutes a day. **Settings → What she is learning** gives
one thing to do at home for each activity.

## Design rules that came from the sources

1. **She reads the word before she needs the picture.** Massachusetts law on K–3 literacy
   curricula rejects picture guessing and memorizing whole words as a replacement for
   reading them. The law binds districts, not this game. We follow it because it is right.
2. **One box for each sound, not each letter.** `sh-i-p` is three boxes.
3. **Never call good listening wrong.** `kup` for *cup* is a sensible spelling. The game never
   offers `k` when the answer is `c`. `test:trail` fails if it does.
4. **A slip gets a reason.** "That says b**e**d. Look for b**u**s." Nothing is lost and there is no timer.
5. **Difficulty moves silently.** Two clean rounds go up; repeated friction goes down.

## Repairs to the older games

- Words: a 👀 button shows the word, then hides it. On a slip, only the last letter goes back.
- Words: the wrong choice in a word family now shares the ending, so the sign does not give the answer.
- Math: pattern answers can no longer be found by matching the picture.
- Math: "5 in a row!" was false. It now says "You got 5 more!"

## How this was checked, and what that proves

- `pnpm run test:trail` builds 132,000 rounds and checks each is fair, then runs simulated
  children through the engine. This proves the **machinery**. It says nothing about whether a
  real child learns.
- `pnpm run test:trail-play` finishes all 88 levels in a real browser at tablet and phone
  size, and checks target size, overflow and saving.
- **Not checked:** a real iPad, a real finger on the tracing screens, and Charlotte.

## Sources

- [MA Mathematics Framework, 2017](https://www.doe.mass.edu/frameworks/math/2017-06.pdf)
- [MA ELA and Literacy Framework, 2017](https://www.doe.mass.edu/frameworks/ela/2017-06.pdf)
- [DESE Family Guide, kindergarten](https://www.doe.mass.edu/frameworks/pguide/gK.pdf)
- [M.G.L. c.69 §1E-1/2](https://www.mass.gov/info-details/mass-general-laws-c69-ss-1e-12)
- [LETRS scope and sequence, DESE](https://www.doe.mass.edu/massliteracy/letrs-scope-sequence.pdf)
- Count-out tasks: [Sarnecka and Lee](https://pmc.ncbi.nlm.nih.gov/articles/PMC3127737/)
- Number paths: [Siegler and Ramani 2009](https://doi.org/10.1037/a0014239), [Laski and Siegler 2014](https://doi.org/10.1037/a0034321)
