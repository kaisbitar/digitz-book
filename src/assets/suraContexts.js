import { t } from "@/i18n"
import { mentionsBetween } from "@/assets/contextMentions"

// Contexts (السياقات) of every sura. See AGENTS.md for the philosophy, the
// interpretive approach and the writing rules behind this content.
//
// STATUS: DRAFT. Each sura is divided by the subject its verses speak about.
// Titles give one modern, inner reading (the self, awareness, freedom). It is
// an open reading, not a tafsir, and the team has not reviewed it yet.
//
// Passages live in ./contexts/<sura>.json as [firstVerse, theme, title]. A
// passage ends where the next one starts. Who is mentioned or addressed is kept
// by verse in contextMentions.js. Run `npm run check:contexts` after editing.
//
// Colours: meaning comes first (the comment beside each one says what it
// carries), then the shade inside that hue is chosen so that neighbouring
// passages stay apart as tints, also for colour-blind readers. الجنة is green,
// not blue: blue already carries السماء, الماء and العدل, and the Quran itself
// pictures the garden in green. Measure before changing one.

// One colour per subject. `lens` is the inner dimension it is read through.
export const THEMES = {
  revelation: {
    name: "الوحي",
    lens: "الصوت الذي يوقظ الوعي",
    color: "#FCCB01", // ذهبي: نورٌ ينزل
  },
  cosmos: {
    name: "السماء والأرض",
    lens: "اتساع الوعي وإيقاعه",
    color: "#5FBCFF", // أزرق السماء
  },
  human: {
    name: "الإنسان",
    lens: "تكوّن الذات وما تسكن إليه",
    color: "#FD8E98", // ورديّ دافئ كلون الجسد الحي
  },
  cattle: {
    name: "الأنعام",
    lens: "غرائز النفس وطاقاتها",
    color: "#5B2E1A", // بنيّ الأرض والحيوان
  },
  water: {
    name: "الماء والثمر",
    lens: "معرفة تحيي وتُثمر",
    color: "#23EDF4", // سماويّ مائيّ صافٍ
  },
  bee: {
    name: "النحل",
    lens: "الإصغاء الذي يصير شفاءً",
    color: "#FDFD00", // أصفر النحل والعسل
  },
  path: {
    name: "السبيل",
    lens: "سعي حنيف واتجاه داخلي",
    color: "#7ECC43", // أخضر فاتح: حركة ونموّ
  },
  oneness: {
    name: "التوحيد",
    lens: "وحدة الوجهة بدل التشتت",
    color: "#790D97", // بنفسجيّ: السموّ ووحدة الوجهة
  },
  ego: {
    name: "الاستكبار",
    lens: "انغلاق النفس على ذاتها",
    color: "#414A4F", // رماديّ داكن: انغلاق
  },
  hell: {
    name: "العذاب",
    lens: "انهيار ما بُني على الوهم",
    color: "#FD0800", // أحمر النار
  },
  garden: {
    name: "الجنة والرحمة",
    lens: "سكينة النفس وعودتها",
    color: "#227B36", // أخضر الجنان
  },
  awakening: {
    name: "البعث والساعة",
    lens: "يقظة ومواجهة مع الذات",
    color: "#F68405", // برتقاليّ الفجر: يقظة
  },
  justice: {
    name: "العدل",
    lens: "ميزان الحرية والمسؤولية",
    color: "#0068EC", // أزرق صافٍ: اتزان
  },
  messenger: {
    name: "الرسول",
    lens: "حامل الرسالة فيك",
    color: "#067D97", // أزرق مخضرّ هادئ: أمانة
  },
  people: {
    name: "القوم",
    lens: "وعي الجماعة وما اعتادته",
    color: "#A77E65", // رمليّ: عادة الجماعة وأرضها
  },
  tyrant: {
    name: "الطغيان",
    lens: "سلطة تستعبد الوعي",
    color: "#500508", // أحمر قاتم كالدم اليابس
  },
  devil: {
    name: "الشيطان",
    lens: "وسوسة تفصلك عن ذاتك",
    color: "#240A33", // سوادٌ بنفسجيّ: ظلمة خادعة
  },
  prayer: {
    name: "الصلاة والشعائر",
    lens: "حضور وصلة وقصد",
    color: "#9071E9", // بنفسجيّ فاتح: سكون روحيّ
  },
  giving: {
    name: "الإنفاق",
    lens: "تحرّر من التعلّق",
    color: "#897203", // ذهب معتّق: المال حين يُبذل
  },
  family: {
    name: "الأسرة والعلاقات",
    lens: "مودة ومسؤولية بين النفوس",
    color: "#F43678", // ورديّ: المودّة
  },
  struggle: {
    name: "القتال والجهاد",
    lens: "مواجهة الخوف والعدوان",
    color: "#F74000", // أحمر برتقاليّ: خطر ومواجهة
  },
  covenant: {
    name: "العهد والميثاق",
    lens: "وفاء الذات بما التزمت",
    color: "#0A0A6B", // كحليّ: ثبات ووفاء
  },
  believers: {
    name: "المؤمنون",
    lens: "من يمنح الأمان لغيره",
    color: "#0AE9AA", // أخضر نعناعيّ: أمنٌ وطمأنينة
  },
  hypocrisy: {
    name: "النفاق",
    lens: "انقسام الباطن والظاهر",
    color: "#C4DD20", // أخضر مصفرّ مريب: ظاهر غير الباطن
  },
  knowledge: {
    name: "العلم والحكمة",
    lens: "بصيرة تتعلّم وتتواضع",
    color: "#1B1DE2", // أزرق نيليّ: عمق البصيرة
  },
  trial: {
    name: "الابتلاء والصبر",
    lens: "نضج يولد من الشدة",
    color: "#B37B33", // طينٌ مشويّ: ما يُنضجه اللهب
  },
  limits: {
    name: "الحدود والأحكام",
    lens: "ما يصون الكرامة والحرية",
    color: "#88A1BD", // رماديّ مزرقّ: سياجٌ هادئ
  },
}

// How strong the background is: the share of colour over the page, per theme.
export const STRENGTH = { light: 0.4, dark: 0.48 }

const files = import.meta.glob("./contexts/*.json", { import: "default" })

const channels = (hex) => {
  const number = parseInt(hex.slice(1), 16)
  return [(number >> 16) & 255, (number >> 8) & 255, number & 255]
}
const toRgb = (hex) => channels(hex).join(", ")

const luminance = (rgb) => {
  const [r, g, b] = rgb.map((value) => {
    const c = value / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a, b) => {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (high + 0.05) / (low + 0.05)
}

// The strongest tint that keeps the verse text readable (WCAG AA, 4.5:1).
// Bright colours such as النحل get a lower ceiling in dark mode.
const PAGES = {
  light: { text: "#212121", backgrounds: ["#FFFFFF", "#FAFAFA"] },
  dark: { text: "#CDD6F4", backgrounds: ["#1E1E2E", "#121212"] },
}
const maxAlpha = (color, { text, backgrounds }) => {
  let alpha = 0.7
  const ok = (a) =>
    backgrounds.every((background) => {
      const mixed = channels(color).map(
        (c, i) => a * c + (1 - a) * channels(background)[i],
      )
      return contrast(channels(text), mixed) >= 4.5
    })
  while (alpha > 0.1 && !ok(alpha)) alpha -= 0.01
  return alpha.toFixed(2)
}
const ceilings = new Map()
const ceilingFor = (color) => {
  if (!ceilings.has(color)) {
    ceilings.set(color, {
      light: maxAlpha(color, PAGES.light),
      dark: maxAlpha(color, PAGES.dark),
    })
  }
  return ceilings.get(color)
}

// Each sura is its own small chunk, fetched only when that sura is opened.
export const loadContextRows = async (suraNumber) => {
  const load = files[`./contexts/${String(suraNumber).padStart(3, "0")}.json`]
  return load ? load() : []
}

// السياق العام of a sura (generalContexts.json): its one line, where it opens and closes,
// the roots that carry it and how its parts serve it. Loaded once, when first asked for.
export const loadGeneralContext = async (suraNumber) =>
  (await import("@/assets/generalContexts.json")).default[suraNumber] || null

// All suras at once, for a search across the Quran: { suraNumber: rows }.
export const loadAllContextRows = async () => {
  const entries = await Promise.all(
    Object.entries(files).map(async ([path, load]) => [
      parseInt(path.match(/(\d{3})\.json$/)[1]),
      await load(),
    ]),
  )
  return Object.fromEntries(entries)
}

// `mentions` are those of the same sura (loadMentions).
export const buildPassages = (rows, verseCount, mentions = []) =>
  rows
    .filter(([from]) => from <= verseCount)
    .map(([from, theme, title], index) => {
      const to = Math.min((rows[index + 1]?.[0] ?? verseCount + 1) - 1, verseCount)
      const { name, lens, color } = THEMES[theme]
      const range = from === to ? `${from}` : `\u2066${from}-${to}\u2069`
      return {
        from,
        to,
        range,
        title,
        theme,
        themeName: t(name),
        lens: t(lens),
        color,
        rgb: toRgb(color),
        ceiling: ceilingFor(color),
        mentions: mentionsBetween(mentions, from, to),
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
