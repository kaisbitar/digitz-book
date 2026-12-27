# For Kais: summary and to-do (26 December 2026)

What is new in this batch, what we need to decide together, and what has to happen before the app goes public. Tick things off here or answer in the pull request.

Husam also has a few points for you directly. Please talk about those first.

## New on 26 December: another round of testing

Every feature was tested again with ten very different words (رحمة، الصلاة، إبراهيم، قل، شيء، الم، من، فأسقيناكموه، الموءودة، يا أيها الذين آمنوا), on laptop and phone sizes, in Arabic and English, light and dark. The faults found are fixed.

- **One way back.** Every page has the same back button in the header, and it names where it leads. A page looks as you left it. On a phone, Back first closes an open menu.
- **The list of suras is narrow.** Words, letters and mushaf numbers stand behind a button, **الأعداد**.
- **Bawabat, made again.** All 348 verses were read in their passages. The page shows what the verses of a gate share, what leads to the names, the context, the roots, and open questions. *An AI wrote this from the text alone; no person has reviewed it.* See `docs/proposals/bawabat.md`.
- **Search.** Letters were lost while typing on the results page; رحمة opened رحمت; ألم opened أليم; a pasted long verse stopped the page. All fixed. The arrow keys work in the suggestions.
- **In the sura.** قل is no longer marked inside قلوبهم, the counter is right, and switches that were turned off stay off.
- **Dictionary.** Thirteen more roots open their entry in Ibn Faris.
- **Notes** are on one page with search, a deleted note can be brought back, and a note shows in the word summary.
- **Sessions.** With saving switched off nothing is written down any more, also not after continuing an old session.
- **Keyboard and screen reader.** Menu, list of suras, results and verse view can be used without a mouse.
- **The assistant** has an entry in the menu. A question typed into the search is offered to it.
- **Your number and sound pages.** 19 and الأعداد have one row for each verse (before, 4,206 rows for 398 verses). Letters are counted without vowels on the statistics page (324,116). A long sura no longer stops the sound page. The meaning of the letter values is written there; please check the sentence.
- **Please listen:** on the sound page two thirds of all words had the same highest tone (2000 Hz). They are now brought down by whole octaves instead. If you want the old sound back, it is one line in `QuranSound.vue`.
- **Removed:** five old views that no page opened any more (`WordsOverview`, `WordVerses`, `WordVersesHeader`, `WordPillGroup`, `useSearchTarteel`). Please say if you want one back.

## Also new on 26 December, by day

- **السياق العام.** Every sura has its general context: the one line that ties it together, seen in its first and last verses. الكهف: العمل الصالح. *An AI wrote all 114 from the text alone; no person has reviewed them.* The way of reading comes from غيث البطيخي, the readings are ours.
- **Letters as drawings.** The letters of a root stand first together, as one joined line with one sentence, then one by one with how the breath forms them. All letters: `/letters`. *Also an AI's draft.*
- **The assistant beside the text.** A verse in an answer opens in the middle, and everything else stays. Earlier conversations are kept and can be opened again. The example questions are gone.
- **Copy and share.** Several verses can be chosen and copied. Sharing leads to WhatsApp, Facebook and X. The text of a verse is never cut.
- **تزكية.** A small button for a fault or a wish. With a login, it becomes an issue in this repository, on request with a picture of the screen or dictated. **It is off until it is connected**, see below.
- **Home** has the same menu as the other pages.

## Summary of the batches before

**The Quran text is unchanged.** `npm run check:quran`: 118 files match.

**Search**
- Finds everyday spelling (الليل, الصلاة, يا أيها الناس), words without hamza, and unfinished words. If only a near word is found, it says so.
- Opens places: `2:255`, `البقرة 255`, `سورة الكهف`.
- Roots come from one corrected list in the API. **كل صور الجذر** shows all verses of a root together.

**New**
- **بوابات**: pairs of names of Allah at the end of verses. See `docs/proposals/bawabat.md`.
- **Two-letter roots** under تشابه صوتي. See `docs/proposals/two-letter-roots.md`.
- The whole Quran (المصحف) on one page, loaded sura by sura.
- "Continue reading" on the start page, and sharing a verse.

**Calmer screens**
- Numbers show only after a tap on **123**. ورحمة، برحمة، لرحمة are one line that opens. No study tool was removed.

**Reviewed again on 25 December**
- Two independent readings of the code found faults that the test rounds had missed; 15 are fixed. Among them: sharing a verse before the full text had loaded could send out the copy with missing hamzas, and an invisible button could remove a word on a phone.
- Known and still open: several verses pasted together are not found, only words from one verse.

**API**
- The assistant's word search understands everyday spelling.
- Dictionary answers are kept in memory, so the other website is asked less often.

**Tested** in the engines of Safari and Chrome, on eight screen sizes. **Not tested:** a real phone, a screen reader, the live server, and the assistant's answers in this round.

## To do: Kais

- [ ] Talk with Husam about the points not in this file.
- [ ] Review and merge, in this order, with normal merge commits (not squash):
  - API: [1](https://github.com/kaisbitar/digitz-book-express/pull/1), [2](https://github.com/kaisbitar/digitz-book-express/pull/2), [3](https://github.com/kaisbitar/digitz-book-express/pull/3), [4](https://github.com/kaisbitar/digitz-book-express/pull/4), then the one of 26 December
  - App: [75](https://github.com/kaisbitar/digitz-book/pull/75), [76](https://github.com/kaisbitar/digitz-book/pull/76), [77](https://github.com/kaisbitar/digitz-book/pull/77), [78](https://github.com/kaisbitar/digitz-book/pull/78), [79](https://github.com/kaisbitar/digitz-book/pull/79), [80](https://github.com/kaisbitar/digitz-book/pull/80), [81](https://github.com/kaisbitar/digitz-book/pull/81), then the three of 26 December, lowest number first
- [ ] Connect تزكية. Only you can: the token must come from the owner of the repository. The steps are under "Reports" in the `AGENTS.md` of the API.
- [ ] Before deploying the API: set `USERS_FILE` to a path outside the app folder, and check `CORS_ORIGINS` (it now takes several addresses, with commas).
- [ ] Husam's wish: first put this version online **beside the current one**, at its own preview address (app and API), so that we both can try it on our phones. The current version stays as it is until we agree.
- [ ] Deploy API and app **together**. The app needs the new root list and login.
- [ ] The old Supabase project: is there data in it to save? Then we can remove `supabase/` and its package.

## To decide together

**The text, first**
- [ ] **Which text do we show?** The app shows `quranModel.json`, a copy made for counting: 504 words lack a hamza (2:20) and in 467 the marks are misplaced. **All of them, with their verses: [`docs/TEXT-DIFFERENCES.md`](TEXT-DIFFERENCES.md).** The full text is `allVersesWithTashkeel.json`. Suggestion: show the full one, keep the copy for counting. No file changes.
- [ ] **The basmala** is printed above every sura, also above 9, where the data has none, and above 1, where it is already verse 1. Suggestion: leave it out above those two.
- [ ] **صدق الله العظيم** is added after each sura and is not part of the text. Keep or remove?

**Screens and search**
- [ ] Are the calmer screens right for you both?
- [ ] Context colours: on for every new reader today. Suggestion: off at first, one tap away.
- [ ] Should a search open with the typed form or with the whole root?

- [ ] The number pages count in the copy made for counting, where some hamzas are missing: شيء counts 27 there, 28 in full spelling. Which should count?
- [ ] Marks in a sura: should رحمة also mark ورحمة and فرحمة? Now only when رحمة alone does not stand in that sura.

**New features**
- [ ] Bawabat: endings only, or also pairs inside a verse? One gate or two for عليم حكيم and حكيم عليم? Who checks the list of about 348 verses, and who reviews the study of the gates?
- [ ] Two-letter roots: always drop the third letter?
- [ ] Who reviews السياق العام of the 114 suras, and the drawings of the letters with their notes on the breath? Some suras have a second line that is nearly as strong, for example 17, 43, 59 and 89.
- [ ] Root list: do you agree with الناس under نوس and الملائكة under ألك?

**Assistant and accounts**
- [ ] Monthly budget, who holds the account, and who gets access first.
- [ ] Notes for everyone without an account, kept in their own browser?
- [ ] Sync between devices: now or later? See `docs/proposals/backend-sessions.md`.

## Before the app goes public

- [ ] Imprint and privacy page.
- [ ] Host the font ourselves instead of loading it from Google.
- [ ] Dictionaries: ask the website for permission, and check the licence of the Ibn Faris text.
- [ ] People review the AI-written drafts: context titles, letter meanings, root meanings, the gate list and its study, the general contexts of the suras, the drawings of the letters and the notes on the breath, the assistant's instructions.
- [ ] Test together on a real iPhone and a real Android phone.
