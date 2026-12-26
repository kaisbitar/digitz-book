import { comma, t } from "@/i18n"
// Where each prophet is mentioned and who is addressed, by exact verse.
//
// STATUS: DRAFT, prepared by an agent and not yet reviewed by the team.
//
// ./mentions/prophets.json   verses that name a prophet or tell his story
// ./mentions/peoples.json    verses that name only his people (قوم نوح)
// ./mentions/addressees.json explicit calls, as "to<from" (musa<allah)
// Each value is a list of verses: "2:51 2:53-55". Rules: AGENTS.md.
// `npm run check:contexts` compares the lists with the names in the text.

export const PROPHETS = {
  adam: "آدم",
  idris: "إدريس",
  nuh: "نوح",
  hud: "هود",
  salih: "صالح",
  ibrahim: "إبراهيم",
  lut: "لوط",
  ismail: "إسماعيل",
  ishaq: "إسحاق",
  yaqub: "يعقوب",
  yusuf: "يوسف",
  ayyub: "أيوب",
  shuaib: "شعيب",
  musa: "موسى",
  harun: "هارون",
  dhulkifl: "ذو الكفل",
  dawud: "داود",
  sulayman: "سليمان",
  ilyas: "إلياس",
  alyasa: "اليسع",
  yunus: "يونس",
  zakariya: "زكريا",
  yahya: "يحيى",
  isa: "عيسى",
  muhammad: "محمد",
}

// Who is called, and by whom.
export const ADDRESSEES = {
  rasul: "الرسول",
  believers: "الذين آمنوا",
  people: "الناس",
  insan: "الإنسان والنفس",
  adamchildren: "بنو آدم",
  israil: "بنو إسرائيل",
  kitab: "أهل الكتاب",
  kuffar: "الذين كفروا",
  ibad: "العباد",
  albab: "أولو الألباب",
  qawm: "القوم",
  jinn: "الجن والإنس",
  angels: "الملائكة",
  iblis: "إبليس",
  adam: "آدم",
  nuh: "نوح",
  hud: "هود",
  salih: "صالح",
  ibrahim: "إبراهيم",
  lut: "لوط",
  shuaib: "شعيب",
  yusuf: "يوسف",
  musa: "موسى",
  harun: "هارون",
  dawud: "داود",
  zakariya: "زكريا",
  yahya: "يحيى",
  isa: "عيسى",
  maryam: "مريم",
}

// How a name reads after إلى, من and ذكر: بنو إسرائيل, but إلى بني إسرائيل. In English the
// names stay as they are.
const AFTER = [
  [/^بنو /, "بني "],
  [/^أولو /, "أولي "],
  [/^ذو /, "ذي "],
  [/^الحواريون$/, "الحواريين"],
  [/^رجلٌ مؤمن$/, "رجلٍ مؤمن"],
  [/^نفرٌ /, "نفرٍ "],
]
export const afterPreposition = (name) => AFTER.reduce((text, [from, to]) => text.replace(from, to), String(name || ""))

export const SPEAKERS = {
  allah: "الله",
  rasul: "الرسول",
  nuh: "نوح",
  hud: "هود",
  salih: "صالح",
  ibrahim: "إبراهيم",
  lut: "لوط",
  shuaib: "شعيب",
  yusuf: "يوسف",
  musa: "موسى",
  harun: "هارون",
  sulayman: "سليمان",
  zakariya: "زكريا",
  isa: "عيسى",
  angels: "الملائكة",
  disciples: "الحواريون",
  people: "قومه",
  firawn: "فرعون",
  man: "رجلٌ مؤمن",
  jinn: "نفرٌ من الجن",
  iblis: "الشيطان",
  other: "غيرهم",
}

// The kinds of thread a reader can follow.
export const THREADS = {
  prophet: { label: "ذِكر", names: PROPHETS },
  to: { label: "النداء إلى", names: ADDRESSEES },
}

// "2:51 2:53-55" => [{ sura: 2, from: 51, to: 51 }, { sura: 2, from: 53, to: 55 }]
const parseVerses = (list) =>
  list.split(" ").map((item) => {
    const [sura, from, to = from] = item.split(/[:-]/).map(Number)
    return { sura, from, to }
  })

const parseLists = (prophets, peoples, addressees) => {
  const lists = [
    ...Object.entries(prophets).map(([key, verses]) => [
      { type: "prophet", key, name: t(PROPHETS[key]) },
      verses,
    ]),
    ...Object.entries(peoples).map(([key, verses]) => [
      { type: "prophet", key, name: t("قوم {name}", { name: t(PROPHETS[key]) }) },
      verses,
    ]),
    ...Object.entries(addressees).map(([call, verses]) => {
      const [key, by] = call.split("<")
      return [{ type: "to", key, name: t(ADDRESSEES[key]), byName: t(SPEAKERS[by]) }, verses]
    }),
  ]
  const suras = {}
  for (const [mention, verses] of lists) {
    for (const { sura, from, to } of parseVerses(verses)) {
      ;(suras[sura] ??= []).push({ ...mention, from, to })
    }
  }
  return suras
}

// All mentions as { suraNumber: [mention] }, loaded once, when first needed.
let loaded = null
export const loadMentions = () => {
  loaded ??= Promise.all([
    import("./mentions/prophets.json"),
    import("./mentions/peoples.json"),
    import("./mentions/addressees.json"),
  ]).then((files) => parseLists(...files.map((file) => file.default)))
  return loaded
}

// The mentions inside a run of verses, one entry per name, in reading order.
// `parts` are the exact verses: [[from, to], ...].
export const mentionsBetween = (mentions, first, last) => {
  const found = new Map()
  for (const { from, to, ...mention } of mentions) {
    if (to < first || from > last) continue
    const id = `${mention.type} ${mention.name} ${mention.byName || ""}`
    if (!found.has(id)) found.set(id, { ...mention, id, parts: [] })
    found.get(id).parts.push([Math.max(from, first), Math.min(to, last)])
  }
  return [...found.values()]
    .map((mention) => ({
      ...mention,
      from: mention.parts[0][0],
      to: mention.parts[mention.parts.length - 1][1],
      range: mention.parts
        .map(([from, to]) => (from === to ? `${from}` : `\u2066${from}-${to}\u2069`))
        .join(comma),
    }))
    .sort((a, b) => a.from - b.from)
}

// The mentions in a passage that belong to the thread being followed.
export const threadMentions = (passage, thread) =>
  thread
    ? passage.mentions.filter(({ type, key }) => type === thread.type && key === thread.key)
    : []
export const inThread = (passage, thread) => threadMentions(passage, thread).length > 0
