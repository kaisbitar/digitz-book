// The rules of a study session, kept apart from the store so they can be tested.

// A session is over after this long without activity: the usual web standard.
export const IDLE_LIMIT = 30 * 60 * 1000
export const MAX_TABS = 20

export const lastActive = (session) => session.spans.at(-1)?.[1] ?? session.createdAt

export const isOver = (session, now = Date.now()) => now - lastActive(session) >= IDLE_LIMIT

// Sessions saved before tabs existed.
export const complete = (session) => ({
  searches: [],
  opened: [],
  chat: [],
  // Conversations put aside in this session: { id, messages }.
  chats: [],
  ...session,
  // The name of the open conversation. A session has always had one.
  chatId: session.chatId || `${session.id}:0`,
  tabs: session.tabs || [],
  lastTab: session.lastTab || null,
  spans: session.spans?.length ? session.spans : [[session.createdAt, session.updatedAt]],
})

// What was asked in a session, in the open conversation and in those put aside. A
// conversation can stand in several sessions: a question belongs to the one that was
// running when it was asked.
const NEAR = 2 * 1000
export const questionsOf = (session) =>
  [...session.chats.flatMap(({ messages }) => messages), ...session.chat].filter(
    ({ role, at }) => role === "user" && (!at || session.spans.some(([from, to]) => at >= from - NEAR && at <= to + NEAR)),
  )

// Every conversation of these sessions, the newest first. One that was opened again in a
// later session stands there with what was added, and only once.
export const conversationsOf = (sessions, activeId) => {
  const found = new Map()
  for (const session of sessions) {
    for (const { id, messages } of [{ id: session.chatId, messages: session.chat }, ...session.chats]) {
      const question = messages.find(({ role }) => role === "user")?.content
      if (!question) continue
      const at = Math.max(...messages.map((message) => message.at || 0)) || session.createdAt
      const isOpen = session.id === activeId && id === session.chatId
      const old = found.get(id)
      if (old && !isOpen && (old.isOpen || old.at >= at)) continue
      found.set(id, { id, title: question.slice(0, 120), at, messages, isOpen })
    }
  }
  return [...found.values()].sort((a, b) => b.at - a.at)
}

export const activeTime = (session) =>
  session.spans.reduce((sum, [from, to]) => sum + Math.max(0, to - from), 0)

// Each tab holds one word, one sura, or the conversation.
export const tabKey = (tab) =>
  tab.kind === "search" ? `search:${tab.word}` : tab.kind === "sura" ? `sura:${tab.sura}` : tab.kind

// Changes the tab with this key, or adds it at the end. When there are too many,
// the one left unused the longest goes; what was done in it stays in the session.
export const putTab = (tabs, tab, now = Date.now()) => {
  const key = tabKey(tab)
  const next = tabs.some((old) => old.key === key)
    ? tabs.map((old) => (old.key === key ? { ...old, ...tab, at: now } : old))
    : [...tabs, { ...tab, key, at: now }]
  if (next.length <= MAX_TABS) return next
  const oldest = next.reduce((a, b) => (b.at < a.at ? b : a))
  return next.filter((item) => item !== oldest)
}

const startOfDay = (time) => new Date(time).setHours(0, 0, 0, 0)

// Midnight, `days` away. Not a multiple of 24 hours: clocks change twice a year.
const shiftDays = (time, days) => {
  const date = new Date(time)
  date.setDate(date.getDate() + days)
  return date.getTime()
}

// Everything the reader did in the `length` days that end `back` periods ago.
export const overview = (sessions, { length = 7, back = 0, now = Date.now() } = {}) => {
  const to = shiftDays(startOfDay(now), 1 - back * length)
  const from = shiftDays(to, -length)
  const inside = (time) => time >= from && time < to

  const days = Array.from({ length }, (_, i) => ({ date: shiftDays(from, i), time: 0 }))
  const words = new Map()
  const suras = new Map()
  let count = 0
  let questions = 0

  for (const session of sessions) {
    let took = false
    for (const [start, end] of session.spans) {
      if (inside(start) || inside(end) || (start < from && end >= to)) took = true
      for (const day of days) {
        const next = shiftDays(day.date, 1)
        day.time += Math.max(0, Math.min(end, next) - Math.max(start, day.date))
      }
    }
    if (took) count += 1

    // `ats`: every time it was done. Older sessions have only the last one, and how often.
    for (const { word, at, n = 1, ats } of session.searches) {
      const times = ats ? ats.filter(inside) : inside(at) ? Array(n).fill(at) : []
      if (!times.length) continue
      const item = words.get(word) || { word, n: 0, at: 0 }
      words.set(word, { word, n: item.n + times.length, at: Math.max(item.at, ...times) })
    }
    for (const { sura, name, verse, at: last, ats = [last] } of session.opened) {
      const times = ats.filter(inside)
      if (!times.length) continue
      const at = Math.max(...times)
      const item = suras.get(sura) || { sura, name, verses: new Set(), at: 0 }
      item.verses.add(verse)
      item.name ||= name
      item.at = Math.max(item.at, at)
      suras.set(sura, item)
    }
    questions += questionsOf(session).filter((m) => inside(m.at)).length
  }

  return {
    from,
    to: to - 1,
    days,
    sessions: count,
    questions,
    time: days.reduce((sum, day) => sum + day.time, 0),
    words: [...words.values()].sort((a, b) => b.n - a.n || b.at - a.at),
    suras: [...suras.values()]
      .map((item) => ({ ...item, verses: item.verses.size }))
      .sort((a, b) => b.verses - a.verses || b.at - a.at),
  }
}
