# Bawabat (بوابات): the paired names at the end of verses

A first version is built (23 December 2026). No issue created yet.

**Second version (26 December 2026):** the patterns were made again by reading, not by counting single words. All 348 verses were read in their passages. The page now shows, for every gate, what its verses share, where each verse stands in its sura, who speaks, the roots, and open questions between gates. In each verse the piece that leads to the names is marked. Before, the page showed only the word before the names, which said little and was hard to see. **The study is a draft written by an AI, from the text alone, and no person has reviewed it.** File: `src/assets/gateStudy.json`.

**First version, built:** all six steps of the plan, and more: what leads into the names (والله, وكان الله, إنه هو), and the path of the gates through a sura. The checker is `npm run check:gates`. **Not done:** a review of the list by a person.

**Goal:** many verses end with two names of Allah side by side, such as العزيز الحكيم or سميع عليم. Such a pair is a بوابة, a gate into something. Bring the verses of one gate together, so the reader can look through it and find patterns.

**Needs first:** nothing. The app already has all the data.

## What is in the text

A first automatic count, to be checked by a person:

- About 348 verses end with a gate. There are 55 different gates, in 58 suras; 32 of them come back in two or more verses.
- With and without the article (العليم / عليم) counts as one gate, and so do غفورًا رحيمًا and لَغفور رحيم. The verse always shows its own form.

| Gate | Verses | With ال | Without |
| --- | --- | --- | --- |
| غفور رحيم | 71 | 7 | 64 |
| عزيز حكيم | 47 | 29 | 18 |
| سميع عليم | 32 | 15 | 17 |
| عليم حكيم | 29 | 4 | 25 |
| عزيز رحيم | 13 | 13 | 0 |
| غني حميد | 10 | 5 | 5 |
| سميع بصير | 10 | 4 | 6 |
| تواب رحيم | 9 | 6 | 3 |
| رءوف رحيم | 8 | 0 | 8 |

Patterns that already show:

- **A refrain:** العزيز الرحيم ends 13 verses, 9 of them in sura 26, from 26:9 to 26:217.
- **The article:** عزيز رحيم always has it, رءوف رحيم never.
- **The order:** عليم حكيم 29 times, حكيم عليم 7. غفور رحيم 71 times, الرحيم الغفور once (34:2).
- **What comes before:** واسع عليم follows والله in 6 of 7 verses. عزيز رحيم follows ربك لهو in 8 of 13.
- **Returning roots:** توب in 15 verses of غفور رحيم, سبح in 5 of عزيز حكيم.
- **The path through a sura:** sura 4 passes 33 gates, back and forth between عليم حكيم and غفور رحيم (8 times each).
- **One-time gates:** 23 gates appear once, such as قريب مجيب (11:61) and البر الرحيم (52:28).

These are counts. What they mean stays open for the reader.

## Plan

1. A page **بوابات**, with all gates by number of verses, and a search field.
2. Opening a gate shows its verses in full, with the pair marked by colour. Nothing in the text changes.
3. Beside the verses, the patterns: the suras on a map from 1 to 114, with or without ال, the reversed order, the contexts (السياقات) the verses belong to, and the words that return in them.
4. Neighbouring gates: those that share a name (العزيز with الحكيم, الرحيم, العليم …).
5. In the sura text and the verse view, a quiet way from a verse that ends with a gate to its page.
6. The reader can keep a note on a gate, as on a word.

The list lives in one content file (`src/assets/gates.json`: the pair and its verse numbers, no Quran text). A checker compares it with the text, like `npm run check:contexts`.

## Take care

- The same words can describe someone else. حفيظ عليم is Yusuf about himself (12:55), سميعًا بصيرًا the human being (76:2), العزيز الكريم is said to the one in punishment (44:49), رءوف رحيم the Messenger (9:128), عليّ حكيم the Book (43:4). They are not in the count above.
- رزق كريم or ملك عظيم look alike but are not names.
- The app shows verses and counts. It does not say what a gate means.

## To decide

1. Verse endings only, or pairs inside a verse too (الملك القدوس, 59:23)?
2. Are عليم حكيم and حكيم عليم one gate or two? Proposal: two, linked to each other.
3. Do رب رحيم (36:58) and رب غفور (34:15) count? They are not in the list.
4. Who reviews the study: the line for each verse, the 114 patterns and the 120 questions?
5. What to do with the verses about someone else? Proposal: show them apart, under "the same words, said of others", because the contrast can be a pattern too.
6. Do longer or other endings count, such as عزيز ذو انتقام or على كل شيء قدير? Proposal: later.
7. A page of its own, or a part of ترتيل?
8. The name in English: Bawabat, or Gates?

**Done when:** a person has checked the list, every gate opens its verses with the patterns beside them, and it works in light and dark, by touch, and in English.
