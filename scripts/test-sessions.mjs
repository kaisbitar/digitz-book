// Tests the rules of study sessions. Run: npm run test:sessions
import assert from "node:assert/strict"
import { IDLE_LIMIT, MAX_TABS, activeTime, complete, conversationsOf, isOver, overview, putTab, questionsOf } from "../src/sessions/rules.mjs"

const MIN = 60 * 1000
const at = (text) => new Date(text).getTime()
const session = (changes) => complete({ id: "a", createdAt: 0, updatedAt: 0, ...changes })

// A session is over after 30 minutes, counted from the last activity.
const one = session({ spans: [[0, 10 * MIN]] })
assert.equal(isOver(one, 10 * MIN + IDLE_LIMIT - 1), false)
assert.equal(isOver(one, 10 * MIN + IDLE_LIMIT), true)

// The pause between two visits is not time spent.
assert.equal(activeTime(session({ spans: [[0, 5 * MIN], [900 * MIN, 910 * MIN]] })), 15 * MIN)

// A session saved before tabs existed still opens.
const old = complete({ id: "o", createdAt: 1, updatedAt: 2 })
assert.deepEqual([old.tabs, old.spans], [[], [[1, 2]]])

// One tab for each word and sura; another verse moves the same tab.
let tabs = putTab([], { kind: "search", word: "صبر" }, 1)
tabs = putTab(tabs, { kind: "sura", sura: 2, verse: 1, scroll: 50 }, 2)
tabs = putTab(tabs, { kind: "sura", sura: 2, verse: 153 }, 3)
tabs = putTab(tabs, { kind: "search", word: "صبر" }, 4)
assert.deepEqual(tabs.map((tab) => tab.key), ["search:صبر", "sura:2"])
assert.equal(tabs[1].verse, 153)
assert.equal(tabs[1].scroll, 50)

// Too many tabs: the one unused the longest goes, never the new one.
for (let sura = 3; sura < 3 + MAX_TABS; sura++) tabs = putTab(tabs, { kind: "sura", sura }, sura + 2)
assert.equal(tabs.length, MAX_TABS)
assert.equal(tabs.at(-1).sura, 2 + MAX_TABS)
assert.ok(!tabs.some((tab) => tab.key === "sura:2"))

// The overview counts only what falls inside the period, day by day.
const now = at("2026-12-22T20:00")
const list = [
  session({
    spans: [[at("2026-12-21T23:50"), at("2026-12-22T00:20")]],
    searches: [{ word: "صبر", n: 2, at: at("2026-12-21T23:55") }, { word: "رحم", at: at("2026-12-22T00:10") }],
    opened: [{ sura: 2, name: "البقرة", verse: 1, at: now }, { sura: 2, verse: 153, at: now }],
    chat: [{ role: "user", at: at("2026-12-22T00:15") }, { role: "assistant" }],
  }),
  session({ spans: [[at("2026-12-10T10:00"), at("2026-12-10T10:05")]], searches: [{ word: "صبر", at: at("2026-12-10T10:00") }] }),
]
const week = overview(list, { length: 7, now })
assert.equal(week.sessions, 1)
assert.deepEqual(week.days.slice(-2).map((day) => day.time), [10 * MIN, 20 * MIN])
assert.deepEqual(week.words.map((w) => [w.word, w.n]), [["صبر", 2], ["رحم", 1]])
assert.deepEqual(week.suras.map((s) => [s.name, s.verses]), [["البقرة", 2]])
assert.equal(week.questions, 1)
const month = overview(list, { length: 30, now })
assert.deepEqual([month.sessions, month.words[0].n], [2, 3])
assert.equal(overview(list, { length: 7, back: 1, now }).sessions, 1)
assert.equal(overview([], { now }).time, 0)

// A session of last week that is continued today keeps last week as it was.
const continued = [
  session({
    spans: [[at("2026-12-10T10:00"), at("2026-12-10T10:05")], [at("2026-12-22T10:00"), at("2026-12-22T10:05")]],
    searches: [{ word: "رحم", n: 3, at: at("2026-12-22T10:01"), ats: [at("2026-12-10T10:01"), at("2026-12-10T10:02"), at("2026-12-22T10:01")] }],
    opened: [{ sura: 18, name: "الكهف", verse: 10, at: at("2026-12-22T10:02"), ats: [at("2026-12-10T10:03"), at("2026-12-22T10:02")] }],
  }),
]
assert.deepEqual(overview(continued, { length: 7, now }).words.map((w) => w.n), [1])
const before = overview(continued, { length: 7, back: 1, now })
assert.deepEqual([before.words[0].n, before.suras[0].verses], [2, 1])

// Conversations: the open one, those put aside, and one that was opened again later.
const ask = (content, at) => ({ role: "user", content, at })
const say = (content) => ({ role: "assistant", content })
const same = [ask("ما الحمد؟", 105 * MIN), say("…"), ask("وأين؟", 210 * MIN), say("…")]
const first = session({ id: "s1", createdAt: 100 * MIN, spans: [[100 * MIN, 115 * MIN]], chat: [ask("ما الصبر؟", 110 * MIN), say("…")], chatId: "c2", chats: [{ id: "c1", messages: same }] })
const second = session({ id: "s2", createdAt: 200 * MIN, spans: [[200 * MIN, 215 * MIN]], chat: same, chatId: "c1" })
const talks = conversationsOf([first, second], "s2")
assert.deepEqual(talks.map(({ id, title, isOpen }) => [id, title, isOpen]), [["c1", "ما الحمد؟", true], ["c2", "ما الصبر؟", false]])
assert.equal(talks[0].messages.length, 4)
assert.deepEqual([first, second].map((s) => questionsOf(s).length), [2, 1]) // each counted once
// One saved before conversations had names, and one without a question.
assert.deepEqual(conversationsOf([session({ id: "s3", chat: [ask("قديم", 1)] }), session({ id: "s4" })], null).map(({ id }) => id), ["s3:0"])

// Days are found across a change of clocks.
const spring = overview([], { length: 7, now: at("2026-03-31T12:00") })
assert.deepEqual(spring.days.map((d) => new Date(d.date).getHours()), Array(7).fill(0))

console.log("Session rules: all checks passed.")
