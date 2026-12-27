# The letters of a root as a movement

**Draft.** An AI drew the line and wrote the notes on sound. No person has reviewed them.

## What the reader sees

Under **الحروف**, and in the card of a word, first **all letters of the root together**: their drawings joined to one line, and one sentence, made of a clause for each letter and place (`src/assets/letterClauses.js`). The clauses say what the table says and nothing more.

Below it each letter has a row:

1. **A line**, from right to left, that does what our own text says of the letter in this place. The dot is where the movement ends. An arrow leads on, unless the text says that it comes to rest there.
2. **The same in words**, and small, what the letter means in general.
3. **The breath**: where in the mouth the letter is formed, and what the air does there.

`/letters` shows every letter in its three places.

## Where it comes from

| Source | What we took |
|---|---|
| عالم سبيط النيلي, **اللغة الموحدة**, parts 1 and 2 (page numbers of the [PDF on archive.org](https://archive.org/details/5-qq-rp-gj-jet-ag-olf), read on 26 December 2026) | A letter is a movement (p. 125). Each letter works on what the one before it left (pp. 123, 390). |
| غيث البطيخي, [talk on the meanings of the sounds](https://www.youtube.com/watch?v=5hTbIlLj6BQ), 22 October 2024, read in its automatic transcript | The meaning of each letter, and which of them change with their place. Our texts are nearly his. He names النيلي as his basis. |
| The seventeen places of articulation, as in books of recitation | The notes on the breath. |

The drawings are ours. النيلي draws circles and arrows; we tried that first, and it was too much to take in. A line for the whole root with a running dot and no words told the reader nothing; now the joined line has its sentence under it.

## Where the two differ

We follow our own texts, which means البطيخي.

| Letter | البطيخي, and our text | النيلي |
|---|---|---|
| ب | ties one thing to another | breaks out from where it was hidden (p. 177) |
| ت | turns back on itself | draws its like towards it (p. 147) |
| م | surrounds | completes what is missing (p. 166) |
| ف | parts from what was before | scatters in all directions (p. 402) |
| د at the end | a wall | drives on to the limit (pp. 129, 135) |

Close to each other: ح, ر, ك, ع, ل, ي, and و, ن, ا from remarks in the book. **For س ش ض ط ظ ز ذ ج خ غ his two parts give no movement**, and for ه ق ص ث hardly a remark. A third part is said to hold them; it is not in this PDF.

## What to know

- **The book does not describe a path from throat to lips.** It counts five moving points, three on the tongue, the teeth and the lips (pp. 73 to 76), and says the movement of a letter is that of the air there. The notes on the breath are our addition, from the older science of articulation.
- النيلي gives the third letter no meaning of its own; it finishes what the first two began (pp. 120, 384).
- He works through ح م د in words: it grows, is completed, is driven to its goal (p. 137). Our lines show it growing, surrounded, and coming to a wall.
- The theory is disputed among linguists. The app calls it a reading, not a ruling.
- البطيخي says that some letters do not change with their place (ء ا ب ج ز و ه ط ي س ف خ ذ ث). Our texts give each letter three versions, more than he does.

## To decide

- [ ] Who reviews the drawings, the clauses of the sentence and the notes on the breath?
- [ ] ب ت م ف د: البطيخي, as now, or النيلي?
- [ ] الله has no drawing and no sentence, only its letters. Should it have one, and in whose words?
- [ ] Names, particles and separate letters (كهيعص) are read by the places in the word, since they have no root. Is that right?
- [ ] A doubled letter (ردد) has a row for each place. النيلي sees two and a stop (p. 198).

## Check

`npm run check:letters`: every letter has its words, its breath and a drawing of its own for each place, and all 1,673 roots of the Quran are drawn as one line and make a sentence.
