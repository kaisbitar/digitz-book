import { LETTER_POSITIONS } from "@/assets/letterPositions"

// Letter meanings used by the dictionary panels and the word summary.
// `short` is the same meaning in a few words, for the word dropdown.
export const letters = [
  {
    letter: "ء",
    name: "همزة",
    short: "ظهور خفيف",
    meaning:
      "ظهور ووضوح أخف من العين، كنصف رسمها. وعلى الألف يبقى الظهور ملتصقًا وغير مكتمل، في بعد زماني ومكاني.",
  },
  {
    letter: "ا",
    name: "ألف",
    short: "امتداد واستمرار",
    meaning:
      "استمرار زماني ومكاني، ووسط الكلمة فاصل يمدّ الفعل. الممدودة امتداد زمني يُقاس، والمقصورة امتداد معنوي لا يُقاس.",
  },
  {
    letter: "ب",
    name: "باء",
    short: "ارتباط وسببية",
    meaning: "ارتباط بواسطة الشيء، وسببية تصل بين طرفين.",
  },
  {
    letter: "ج",
    name: "جيم",
    short: "ثبات بعد حركة",
    meaning:
      "رجة ورجفة: ثبات بعد الحركة واستقرار بعد الانتقال، حركة وثبات في آن.",
  },
  {
    letter: "د",
    name: "دال",
    short: "دفع ثم سدّ",
    meaning:
      "في أول الكلمة دفع خفيف نحو جهة، وفي آخرها سدّ يُغلق المسار. معناه يتبدّل حسب موقعه.",
  },
  {
    letter: "هـ",
    name: "هاء",
    short: "بحث وتردّد",
    meaning:
      "بحث ولفّ: تردّد وعودة في الطلب نفسه. إيقاف البحث وبلوغ المسار يأتيان من غيرها.",
  },
  {
    letter: "و",
    name: "واو",
    short: "استمرار في المكان",
    meaning: "استمرار مكاني وموضعي، كموضع إقامة الصلوة والزكوة.",
  },
  {
    letter: "ز",
    name: "زاي",
    short: "تكرار يُزيح",
    meaning: "تكرار يُزيح الشيء عن موضعه.",
  },
  {
    letter: "ح",
    name: "حاء",
    short: "حركة نامية",
    meaning:
      "حركة نامية: تبدأ في أول الكلمة، وتتعاظم في وسطها، وتبلغ أوجها في آخرها.",
  },
  {
    letter: "ط",
    name: "طاء",
    short: "دفع قوي وانفصال",
    meaning: "دفع قوي يُحدث انفصالًا مفاجئًا، ثم يبلغ هذا الانفصال تمامه.",
  },
  {
    letter: "ي",
    name: "ياء",
    short: "استمرار في الزمن",
    meaning: "استمرار زماني. وفي أول المضارع حدوث جارٍ يمتد في الزمن.",
  },
  {
    letter: "ك",
    name: "كاف",
    short: "ظهور متراكم",
    meaning:
      "ظهور متراكم على غيره: بدء التراكم في أول الكلمة، وبعضه في وسطها، وتمامه في آخرها.",
  },
  {
    letter: "ل",
    name: "لام",
    short: "شمول وإجمال",
    meaning:
      "شمول وإجمال: بدء الاكتمال في أول الكلمة، واستمراره في وسطها، وتمامه في آخرها.",
  },
  {
    letter: "م",
    name: "ميم",
    short: "إحاطة وتموضع",
    meaning: "إحاطة وتموضع. تبدأ أو تتوسط أو تكتمل حسب موقع الحرف.",
  },
  {
    letter: "ن",
    name: "نون",
    short: "احتواء وإنشاء",
    meaning:
      "احتواء وإنشاء مما سبق. في أول الكلمة خروج من المكان، وفي آخرها احتواء كامل.",
  },
  {
    letter: "س",
    name: "سين",
    short: "حركة منظمة منفصلة",
    meaning:
      "تحديد حركة منفصلة منظمة. في الأول يُحدَّد المسار من نقطة سكون، وفي الوسط والآخر سكون وثبات بعد الحركة.",
  },
  {
    letter: "ع",
    name: "عين",
    short: "ظهور كامل وعمل",
    meaning: "ظهور ووضوح كامل وعمل، يكشف الشيء ظهورًا محسوسًا.",
  },
  {
    letter: "ف",
    name: "فاء",
    short: "انفصال عما قبله",
    meaning: "انفصال عما قبله.",
  },
  {
    letter: "ص",
    name: "صاد",
    short: "وصلٌ وجمع",
    meaning: "حركة تصل الأشياء وتجمعها، وتكتمل دورانًا.",
  },
  {
    letter: "ق",
    name: "قاف",
    short: "شدة الفعل",
    meaning:
      "قوة تُعمل فيما معها: تشتد بها الحركة، ويتم بها الانفصال، ويدور بها الجمع. هي شدة الفعل، لا الفعل نفسه.",
  },
  {
    letter: "ر",
    name: "راء",
    short: "تكرار وعودة",
    meaning: "تكرار الحركة داخل الكلمة، فتعود العملية على نفسها.",
  },
  {
    letter: "ش",
    name: "شين",
    short: "تشعّب وانتشار",
    meaning:
      "تشعّب وانتشار: يبدأ في أول الكلمة، ويجري في وسطها، وينتهي في آخرها.",
  },
  {
    letter: "ت",
    name: "تاء",
    short: "انقلاب على الذات",
    meaning: "انقلاب الشيء على ذاته، فيفعل من تلقاء نفسه.",
  },
  {
    letter: "ث",
    name: "ثاء",
    short: "انتشار منضبط",
    meaning: "تفشٍّ منظم، انتشار منضبط.",
  },
  {
    letter: "خ",
    name: "خاء",
    short: "انفصال مع بقاء العلاقة",
    meaning: "انفصال الحركة مع بقاء العلاقة.",
  },
  {
    letter: "ذ",
    name: "ذال",
    short: "توجيه الحركة",
    meaning:
      "تأشير أو تذليل يعيّن جهة الدفع وإلى أين. هي توجيه الحركة، لا دفعًا جديدًا.",
  },
  {
    letter: "ض",
    name: "ضاد",
    short: "تفريق",
    meaning: "تفريق، عكس الصاد في الجمع.",
  },
  {
    letter: "ظ",
    name: "ظاء",
    short: "انفصال إلى اختفاء",
    meaning: "انفصال يؤدي إلى اختفاء.",
  },
  {
    letter: "غ",
    name: "غين",
    short: "استتار",
    meaning: "استتار، عكس العين في الظهور.",
  },
]

const letterByChar = Object.fromEntries(
  letters.map((item) => [item.letter[0], item]),
)

const toRootChar = (char) => {
  if ("أإآٱاىٰ".includes(char) || char === "\u0670") return "ا"
  if (char === "ة") return "ه"
  if (char === "ؤ") return "و"
  if (char === "ئ") return "ي"
  return char
}

const charsOf = (text) =>
  [...String(text || "").replace(/[\u064B-\u0652\sـ]/g, "")]
    .map(toRootChar)
    .filter((key) => letterByChar[key])

// The letters of a root (or of a word without one), once each, with meanings.
export const lettersOf = (root) =>
  [...new Set(charsOf(root))].map((key) => letterByChar[key])

// The letters of a root in order, each read by its place: first, middle or last.
// A letter that repeats next to itself (ربب) is one row with both places.
export const lettersByPlace = (root) => {
  const text = String(root || "")
  // The root أمن opens with a hamza, which our letters keep apart from the alef.
  const keys = charsOf(text.replace(/[أإؤئ]/g, "ء"))
  const rows = []
  keys.forEach((key, i) => {
    const place = i === 0 ? 0 : i === keys.length - 1 ? 2 : 1
    const last = rows.at(-1)
    if (last?.key === key) {
      last.to = i + 1
      last.text = LETTER_POSITIONS[key][place]
      return
    }
    rows.push({
      ...letterByChar[key],
      key,
      from: i + 1,
      to: i + 1,
      text: LETTER_POSITIONS[key][place],
    })
  })
  return rows
}
