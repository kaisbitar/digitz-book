# Sound similarity: from three root letters back to two

A first version is built (23 December 2026). No issue created yet.

**Built:** steps 1 to 5 of the plan. Above the family stands what Ibn Faris says of the two letters alone. The list of roots was corrected first: 5,179 words of the Quran had a wrong root (`npm run check:roots` in the API).

**Goal:** make تشابه صوتي in the search results show words that are related by sound. Take the root back from three letters to its first two, and show the roots that share them. For عمل (ع م ل), go back to ع م, and meet عمر, عمد, عمم, عمق, عمه, عمي.

**Needs first:** nothing for a first version. Every word already has its root.

## Today

The list holds words that contain the typed letters in the same order, with ا, و or ي allowed between them. So it mostly finds the word's own family again: for عمل it finds 41 forms, and all 41 belong to the root عمل. For قطع it is 26 of 26, for رحم 47 of 47.

## What two letters open

- We have 1,616 roots of three letters. They form 483 families that share the first two; 358 families have two roots or more. On average a family has 3 to 4 roots, the largest (ف ر) has 14.
- **ع م:** عمل, عمر, عمي, عمد, عمه, عمم, عمق.
- **ق ط:** قطع, قطر, قطف, قطط, قطن.

Does a shared sound carry a shared sense? Ibn Faris, whom we already show, gives both answers:

- He even explains the two letters by themselves: ع م is length, abundance and height, ق ط is cutting something quickly.
- He gives قطط as cutting quickly, قطع as severing, قطف as taking fruit from a tree. These are close.
- But he gives قطن as staying in a place, and says that the words of قطر do not go back to one origin.

So the family is a question to the reader, not a proof.

## Plan

1. In the results, under the word's own root, a section with the two letters as its title, for example **ع م**.
2. One chip for each root of the family, with its number of words in the Quran. The current root is marked.
3. A click on a root shows its opening line from Ibn Faris and its verses, and offers to search it.
4. The third letter beside each root, with our letter meaning (a draft): what does it add to the two?
5. The current list stays, renamed to what it does, or goes, if it adds nothing.
6. Test the rules with a script: weak letters, doubled roots, hamza.

## Take care

- Say in the interface that this is a way of listening to the words, not a dictionary ruling.
- Weak letters (و, ي, ا) and hamza move or vanish. فرّ is written as two letters but its root is فرر.
- Roots with four letters or more, names and particles have no family here.

## To decide

1. Always drop the **third** letter? Or also let the reader hold the first and third, or the last two?
2. Also swap letters that sound close, such as س/ص, ت/ط, ق/ك, ه/ح? This would be similarity by sound in the strict sense. Proposal: a second step.
3. Also the same letters in another order (عمل / علم)? Proposal: a later step of its own.
4. Keep, rename or remove today's list?
5. The name: تشابه صوتي, or الجذر الثنائي?

**Done when:** a search for a word with a three-letter root shows its two-letter family with counts, each root opens its verses, and the note about its limits is visible.
