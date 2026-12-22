// Contexts (السياقات) of every sura. See AGENTS.md for the philosophy, the
// interpretive approach and the writing rules behind this content.
//
// STATUS: DRAFT. Each sura is divided by the subject its verses speak about.
// Titles give one modern, inner reading (the self, awareness, freedom). It is
// an open reading, not a tafsir, and the team has not reviewed it yet.
//
// Passages live in ./contexts/<sura>.json as [firstVerse, theme, title]. A
// passage ends where the next one starts. Run `npm run check:contexts` after
// editing them.

// One colour per subject. `lens` is the inner dimension it is read through.
export const THEMES = {
  revelation: {
    name: "الوحي",
    lens: "الصوت الذي يوقظ الوعي",
    color: "#4B2FC0",
  },
  cosmos: {
    name: "السماء والأرض",
    lens: "اتساع الوعي وإيقاعه",
    color: "#1E90FF",
  },
  human: {
    name: "الإنسان",
    lens: "تكوّن الذات وما تسكن إليه",
    color: "#FF4F6E",
  },
  cattle: {
    name: "الأنعام",
    lens: "غرائز النفس وطاقاتها",
    color: "#7A4A2B",
  },
  water: {
    name: "الماء والثمر",
    lens: "معرفة تحيي وتُثمر",
    color: "#00BFA5",
  },
  bee: {
    name: "النحل",
    lens: "الإصغاء الذي يصير شفاءً",
    color: "#FFD000",
  },
  path: {
    name: "السبيل",
    lens: "سعي حنيف واتجاه داخلي",
    color: "#8FBF00",
  },
  oneness: {
    name: "التوحيد",
    lens: "وحدة الوجهة بدل التشتت",
    color: "#C724D6",
  },
  ego: {
    name: "الاستكبار",
    lens: "انغلاق النفس على ذاتها",
    color: "#37474F",
  },
  hell: {
    name: "العذاب",
    lens: "انهيار ما بُني على الوهم",
    color: "#C21807",
  },
  garden: {
    name: "الجنة والرحمة",
    lens: "سكينة النفس وعودتها",
    color: "#2E9E4F",
  },
  awakening: {
    name: "البعث والساعة",
    lens: "يقظة ومواجهة مع الذات",
    color: "#FF8A00",
  },
  justice: {
    name: "العدل",
    lens: "ميزان الحرية والمسؤولية",
    color: "#006B8F",
  },
  messenger: {
    name: "الرسول",
    lens: "حامل الرسالة فيك",
    color: "#0B7A75",
  },
  people: {
    name: "القوم",
    lens: "وعي الجماعة وما اعتادته",
    color: "#A1887F",
  },
  tyrant: {
    name: "الطغيان",
    lens: "سلطة تستعبد الوعي",
    color: "#6A1B1A",
  },
  devil: {
    name: "الشيطان",
    lens: "وسوسة تفصلك عن ذاتك",
    color: "#5E35B1",
  },
  prayer: {
    name: "الصلاة والشعائر",
    lens: "حضور وصلة وقصد",
    color: "#00ACC1",
  },
  giving: {
    name: "الإنفاق",
    lens: "تحرّر من التعلّق",
    color: "#C0A000",
  },
  family: {
    name: "الأسرة والعلاقات",
    lens: "مودة ومسؤولية بين النفوس",
    color: "#EC6FA8",
  },
  struggle: {
    name: "القتال والجهاد",
    lens: "مواجهة الخوف والعدوان",
    color: "#D84315",
  },
  covenant: {
    name: "العهد والميثاق",
    lens: "وفاء الذات بما التزمت",
    color: "#3F6FB5",
  },
  believers: {
    name: "المؤمنون",
    lens: "من يمنح الأمان لغيره",
    color: "#43A089",
  },
  hypocrisy: {
    name: "النفاق",
    lens: "انقسام الباطن والظاهر",
    color: "#8D6E97",
  },
  knowledge: {
    name: "العلم والحكمة",
    lens: "بصيرة تتعلّم وتتواضع",
    color: "#5C9DFF",
  },
  trial: {
    name: "الابتلاء والصبر",
    lens: "نضج يولد من الشدة",
    color: "#B0682C",
  },
  limits: {
    name: "الحدود والأحكام",
    lens: "ما يصون الكرامة والحرية",
    color: "#607D8B",
  },
}

const files = import.meta.glob("./contexts/*.json", { import: "default" })

const toRgb = (hex) => {
  const number = parseInt(hex.slice(1), 16)
  return [(number >> 16) & 255, (number >> 8) & 255, number & 255].join(", ")
}

// Each sura is its own small chunk, fetched only when that sura is opened.
export const loadContextRows = async (suraNumber) => {
  const load = files[`./contexts/${String(suraNumber).padStart(3, "0")}.json`]
  return load ? load() : []
}

export const buildPassages = (rows, verseCount) =>
  rows
    .filter(([from]) => from <= verseCount)
    .map(([from, theme, title], index) => {
      const to = Math.min((rows[index + 1]?.[0] ?? verseCount + 1) - 1, verseCount)
      const { name, lens, color } = THEMES[theme]
      const range = from === to ? `${from}` : `${from}–${to}`
      return {
        from,
        to,
        range,
        title,
        theme,
        themeName: name,
        lens,
        color,
        rgb: toRgb(color),
      }
    })

// The subjects of one sura, largest first, with the passages of each.
export const groupByTheme = (passages) => {
  const themes = new Map()
  let total = 0
  for (const passage of passages) {
    const { theme, themeName, lens, color, from, to } = passage
    if (!themes.has(theme)) {
      themes.set(theme, { key: theme, name: themeName, lens, color, count: 0, passages: [] })
    }
    const entry = themes.get(theme)
    entry.count += to - from + 1
    entry.passages.push(passage)
    total += to - from + 1
  }
  return [...themes.values()]
    .map((entry) => ({ ...entry, share: entry.count / total }))
    .sort((a, b) => b.count - a.count)
}
