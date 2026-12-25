# For Kais: summary and to-do (25 December 2026)

What is new in this batch, what we need to decide together, and what has to happen before the app goes public. Tick things off here or answer in the pull request.

Husam also has a few points for you directly. Please talk about those first.

## Summary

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
- Known and still open: several verses pasted together are not found, only words from one verse. The address `/tarteel?view=list` without a word keeps loading.

**API**
- The assistant's word search understands everyday spelling.
- Dictionary answers are kept in memory, so the other website is asked less often.

**Tested** in the engines of Safari and Chrome, on eight screen sizes. **Not tested:** a real phone, a screen reader, the live server, and the assistant's answers in this round.

## To do: Kais

- [ ] Talk with Husam about the points not in this file.
- [ ] Review and merge, in this order, with normal merge commits (not squash):
  - API: [1](https://github.com/kaisbitar/digitz-book-express/pull/1), [2](https://github.com/kaisbitar/digitz-book-express/pull/2), [3](https://github.com/kaisbitar/digitz-book-express/pull/3), then the pull request with this batch
  - App: [75](https://github.com/kaisbitar/digitz-book/pull/75), [76](https://github.com/kaisbitar/digitz-book/pull/76), [77](https://github.com/kaisbitar/digitz-book/pull/77), [78](https://github.com/kaisbitar/digitz-book/pull/78), [79](https://github.com/kaisbitar/digitz-book/pull/79), [80](https://github.com/kaisbitar/digitz-book/pull/80), then the pull request with this batch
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

**New features**
- [ ] Bawabat: endings only, or also pairs inside a verse? One gate or two for عليم حكيم and حكيم عليم? Who checks the list of about 348 verses?
- [ ] Two-letter roots: always drop the third letter?
- [ ] Root list: do you agree with الناس under نوس and الملائكة under ألك?

**Assistant and accounts**
- [ ] Monthly budget, who holds the account, and who gets access first.
- [ ] Notes for everyone without an account, kept in their own browser?
- [ ] Sync between devices: now or later? See `docs/proposals/backend-sessions.md`.

## Before the app goes public

- [ ] Imprint and privacy page.
- [ ] Host the font ourselves instead of loading it from Google.
- [ ] Dictionaries: ask the website for permission, and check the licence of the Ibn Faris text.
- [ ] People review the AI-written drafts: context titles, letter meanings, root meanings, the gate list, the assistant's instructions.
- [ ] Test together on a real iPhone and a real Android phone.
