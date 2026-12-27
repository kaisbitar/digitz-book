// What a letter does in its place in a root, drawn as one line from right to left.
//
// The line says what our own words under it say (`letterPositions.js`): it grows with ح, repeats
// itself with ر, comes to a wall with a د at the end. That a letter is a movement is the idea of
// عالم سبيط النيلي (اللغة الموحدة). The lines are ours, drawn by an AI: a draft, to be reviewed.
// docs/proposals/letter-movement.md
//
// A letter has a room of its own: x from 0 (right) to 1 (left), y from -1 to 1 (up).
//   run(u)  where the line is, for u from 0 to 1
//   until   where on it the movement ends, if not at 1
//   parts   [from, to, look] in u, if the line does not look the same all along; what is in
//           none of them is a gap. look: { dash, faint, bold }
//   more    other marks: { line: [[x, y], …] }, { ring: [x, y, r], fill } or an arc, with a look
//   size, faint   what the point at the end is like
//   ends    the movement comes to rest here: no arrow leads on

const TURN = Math.PI * 2
const between = (a, b, t) => a + (b - a) * t
const smooth = (t) => t * t * (3 - 2 * t)
const flat = (u) => [u, 0]
const wave = (times) => (u) => Math.sin(u * times * TURN)
// Up and down again; at the end of a root it stays where it has come to.
const hill = (u, place) => (place === 2 ? smooth(Math.min(1, u / 0.8)) : Math.sin(u * Math.PI) ** 2)
// Along these points, as far on as they are apart.
const along = (points) => {
  const far = [0]
  for (let i = 1; i < points.length; i++) far.push(far[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]))
  return (u) => {
    const at = u * far.at(-1)
    const i = Math.max(1, far.findIndex((value) => value >= at - 1e-9))
    const t = (at - far[i - 1]) / (far[i] - far[i - 1] || 1)
    return [between(points[i - 1][0], points[i][0], t), between(points[i - 1][1], points[i][1], t)]
  }
}
// One turn in the middle, and on.
const loop = (size) => (u) => {
  const turn = Math.min(1, Math.max(0, (u - 0.25) / 0.5))
  return [between(0, 1, u) - 0.16 * Math.sin(turn * TURN) * (size + 0.4), size * (1 - Math.cos(turn * TURN)) * 0.5]
}

const LETTERS = {
  // ظهور خفيف: a small rise, half of that of ع.
  ء: (place) => ({ run: (u) => [u, 0.42 * hill(u, place)], faint: () => 0.75 }),
  // امتداد: it simply goes on.
  ا: () => ({ run: flat }),
  // ارتباط: two points, tied to each other.
  // At the end it stays there: «تستقرّ الحركة في ارتباط».
  ب: (place) => {
    const far = place === 2 ? 0.71 : 1
    const parts = [[0, 0.22], [0.36, 0.64, { bold: 2 }], [0.78, 1]].slice(0, place === 2 ? 2 : 3)
    return {
      run: (u) => [far * u, 0],
      parts: parts.map(([from, to, look]) => [from / far, to / far, look]),
      more: [{ ring: [0.29, 0, 0.26] }, { ring: [0.71, 0, 0.26] }],
      ends: place === 2,
    }
  },
  // انقلاب على الذات: it turns back over itself.
  ت: () => ({ run: loop(0.95) }),
  // انتشار منضبط: in even rows.
  ث: (place) => ({
    run: flat,
    more: [0.36, 0.72].flatMap((y) => [y, -y].map((side) => ({ line: place === 2 ? [[0.2, 0], [0.45, side], [1, side]] : [[0.12, 0], [0.32, side], [0.68, side], [0.88, 0]] }))),
  }),
  // ثبات بعد حركة: a shake that settles.
  ج: () => ({ run: (u) => [u, u < 0.6 ? 0.85 * (1 - u / 0.6) * Math.sin((u / 0.6) * 3 * TURN) : 0], ends: true }),
  // حركة نامية: it begins, it grows, it is at its height.
  ح: (place) => {
    const [from, to] = [[0.06, 0.5], [0.2, 0.75], [0.35, 1]][place]
    const [small, large] = [[1, 1.35], [1, 1.45], [1, 1.8]][place]
    return { run: (u) => [u, between(from, to, u) * wave(2)(u) * (u > 0.95 && place < 2 ? (1 - u) / 0.05 : 1)], size: (u) => between(small, large, smooth(u)) }
  },
  // انفصال مع بقاء العلاقة: it breaks off, and a thread remains.
  خ: () => ({ run: flat, parts: [[0, 0.28], [0.72, 1]], more: [{ line: Array.from({ length: 13 }, (_, i) => [0.28 + (0.44 * i) / 12, -0.4 * Math.sin((i / 12) * Math.PI)]), dash: true }] }),
  // دفع نحو جهة. في آخر الجذر: سدّ.
  د: (place) =>
    place === 2
      ? { run: (u) => [0.86 * u, 0], parts: [[0, 1, { bold: 1 }]], more: [{ line: [[0.94, -0.95], [0.94, 0.95]], bold: 3 }], ends: true }
      : { run: flat, parts: [[0, 1, { bold: 1 }]], more: [0.38, -0.38].map((y) => ({ line: [[0.08, y], [0.42, y]] })) },
  // توجيه: where to is set beforehand.
  ذ: (place) => {
    const far = place === 2 ? 0.74 : 1
    return { run: (u) => [far * u, 0], parts: [[0, 0.62 / far, { dash: true }], [0.62 / far, 1]], more: [{ ring: [0.74, 0, 0.5] }], ends: place === 2 }
  },
  // تكرار: again, and again.
  ر: () => ({ run: (u) => [u, 0.7 * Math.abs(Math.sin(u * 3 * Math.PI))] }),
  // تكرار يُزيح: again and again, and each time further from its place.
  ز: (place) => ({
    run: (u) => [u, 0.45 * Math.abs(Math.sin(u * 3 * Math.PI)) - 0.85 * (place === 2 ? u : u < 0.85 ? u / 0.85 : (1 - u) / 0.15)],
    more: [{ line: [[0, 0], [0.8, 0]], dash: true, faint: 0.5 }],
  }),
  // حركة منظمة منفصلة: from rest, in equal steps. في الوسط والآخر: سكون بعد الحركة.
  س: (place) => {
    const steps = [[0.14, 0.28], [0.38, 0.52], [0.62, 0.76]]
    return place === 0
      ? { run: flat, parts: [...steps, [0.86, 1]].map((part) => [...part, { bold: 1 }]), more: [{ ring: [0.03, 0, 0.1], fill: 1 }] }
      : {
          run: flat,
          // At the end of a root it has come to rest.
          until: place === 2 ? 0.62 : 1,
          parts: [[0, 0.12, { bold: 1 }], [0.22, 0.34, { bold: 1 }], [0.44, 0.56, { bold: 1 }], ...(place === 2 ? [] : [[0.62, 1]])],
          ends: true,
        }
  },
  // تشعّب: into many ways, in no order.
  ش: (place) => ({
    run: flat,
    more: [[0.15, 0.55, 0.95], [0.3, 0.7, -0.8], [0.45, 0.95, 0.55], [0.6, 1, -0.45], [0.2, 0.42, -0.6]].slice(0, 3 + place).map(([from, to, y]) => ({ line: [[from, 0], [between(from, to, 0.5), y * 0.35], [to, y]] })),
  }),
  // وصل وجمع: what was apart comes into one line.
  ص: () => ({ run: flat, more: [0.9, 0.45, -0.45, -0.9].map((y) => ({ line: [[0, y], [0.35, y * 0.7], [0.75, 0]] })) }),
  // تفريق: one line comes apart.
  ض: (place) => ({
    run: (u) => [u, 0.7 * (u < 0.3 ? 0 : place === 2 ? smooth((u - 0.3) / 0.7) : Math.sin(((u - 0.3) / 0.7) * Math.PI))],
    more: [{ line: [[0.3, 0], [0.55, -0.35], [0.95, -0.8]] }],
  }),
  // دفع قوي وانفصال مفاجئ: a push, and it is off.
  ط: (place) => {
    const gap = [0.16, 0.26, 0.4][place]
    return { run: flat, parts: [[0, 0.45, { bold: 3 }], [0.45 + gap, 1]], more: [{ line: [[0.47, -0.6], [0.41, 0.6]] }] }
  },
  // انفصال إلى اختفاء: less, and less.
  ظ: (place) => {
    const rest = [0.45, 0.3, 0.05][place]
    return { run: flat, parts: [[0, 0.3], [0.42, 0.58, { faint: 0.6 }], [0.7, 0.8, { faint: 0.4 }], [0.92, 1, { faint: 0.22 }]], faint: (u) => between(1, rest, smooth(u)), size: (u) => between(1, 0.75, u), ends: place === 2 }
  },
  // ظهور كامل: high, for all to see.
  ع: (place) => ({ run: (u) => [u, hill(u, place)], parts: [[0, 1, { bold: 1 }]] }),
  // استتار: the other way, below and covered.
  غ: (place) => {
    const covered = { dash: true, faint: 0.5 }
    return {
      run: (u) => [u, -0.85 * hill(u, place)],
      parts: place === 2 ? [[0, 0.3], [0.3, 1, covered]] : [[0, 0.24], [0.24, 0.76, covered], [0.76, 1]],
      more: [{ line: [[place === 2 ? 0.28 : 0.2, -0.2], [place === 2 ? 1 : 0.8, -0.2]], bold: 1 }],
      faint: (u) => 1 - 0.65 * hill(u, place),
      ends: place === 2,
    }
  },
  // انفصال عما قبله: a clean cut.
  ف: () => ({ run: flat, parts: [[0, 0.32], [0.6, 1]], more: [{ line: [[0.38, 0.6], [0.32, -0.6]] }] }),
  // شدة الفعل: the same line, with force.
  ق: (place) => ({ run: flat, parts: [[0, 1, { bold: [3, 4, 5][place] }]], size: (u) => between(1, [1.2, 1.3, 1.4][place], u) }),
  // تراكم: one upon the other.
  ك: (place) => {
    const steps = place + 2
    const top = [0.55, 0.75, 1][place]
    const points = [[0, 0]]
    for (let i = 1; i <= steps; i++) {
      const x = (0.72 * i) / steps
      points.push([x, (top * (i - 1)) / steps], [x, (top * i) / steps])
    }
    return { run: along([...points, [0.86, top], ...(place === 2 ? [[1, top]] : [[1, 0]])]) }
  },
  // شمول: one bow over the whole.
  ل: (place) => {
    const high = [0.6, 0.8, 1][place]
    return { run: (u) => [u, high * Math.sqrt(Math.max(0, 1 - (2 * u - 1) ** 2))], ...(place === 2 && { more: [{ line: [[0, 0], [1, 0]], faint: 0.5 }] }) }
  },
  // إحاطة: a ring round it. It begins, it closes, it is closed.
  م: (place) => {
    const open = [0.5, 0.25, 0][place]
    const ring = Array.from({ length: 41 }, (_, i) => (open / 2 + ((1 - open) * i) / 40) * TURN)
    // Once it is closed the dot stays within: «يستقرّ المعنى في موضعه».
    return { run: place === 2 ? (u) => [0.5 * u, 0] : flat, more: [{ around: [0.5, 0, 0.85], angles: ring, bold: 1 }], ends: place === 2 }
  },
  // احتواء: out of the bowl at first, wholly within it at the end.
  ن: (place) =>
    [
      { run: (u) => [u, u < 0.75 ? -0.85 * Math.cos((u / 0.75) * (Math.PI / 2)) ** 2 : 0] },
      { run: (u) => [u, -0.85 * Math.sin(u * Math.PI)] },
      { run: (u) => [u < 0.7 ? between(0, 0.78, u / 0.7) : between(0.78, 0.5, (u - 0.7) / 0.3), u < 0.7 ? -0.9 * Math.sin((u / 0.7) * Math.PI * 0.72) : between(-0.7, -0.25, (u - 0.7) / 0.3)], more: [{ line: Array.from({ length: 21 }, (_, i) => [0.08 + (0.84 * i) / 20, 0.1 - 1.05 * Math.sin((i / 20) * Math.PI)]), bold: 1 }], ends: true },
    ][place],
  // بحث وتردّد: there and back, and there.
  ه: () => ({ run: along([[0, 0], [0.72, 0.42], [0.76, 0.3], [0.28, 0.02], [0.28, -0.1], [0.74, -0.42], [0.8, -0.34], [1, 0]]) }),
  // استمرار في المكان: on its own ground.
  و: () => ({ run: flat, more: [{ line: [[0.12, -0.42], [0.88, -0.42]] }, ...[0.25, 0.5, 0.75].map((x) => ({ line: [[x, -0.42], [x + 0.06, -0.72]] }))] }),
  // استمرار في الزمن: on and on, beat by beat.
  ي: () => ({ run: flat, more: [0.15, 0.38, 0.62, 0.85].map((x) => ({ line: [[x, -0.3], [x, -0.62]] })) }),
}

export const DRAWN_LETTERS = Object.keys(LETTERS)

const HEIGHT = 72
const EDGE = 12
const TAIL = 24 // where the line leads on
const ALONE = 150 // the room of a letter by itself, and in its root
const JOINED = 112
const HIGH = 26
const COUNT = 60

const round = (number) => Math.round(number * 10) / 10
const styled = ({ dash, faint = 1, bold = 0, fill }) => ({
  "stroke-width": round(2 + 0.9 * bold),
  "stroke-dasharray": dash ? "3 5" : undefined,
  opacity: faint < 1 ? faint : undefined,
  fill: fill ? "currentColor" : "none",
})
const path = (points, look = {}) => ({ d: `M${points.join("L")}`, look: styled(look) })

// The marks of one letter. `spot` turns a place in its room into one in the drawing.
const marksOf = (letter, spot) => {
  const marks = (letter.parts || [[0, 1]]).map(([from, to, look]) =>
    path(Array.from({ length: COUNT + 1 }, (_, i) => spot(...letter.run(from + ((to - from) * i) / COUNT))), look),
  )
  for (const mark of letter.more || []) {
    // Beside the line all is thinner than the line.
    const look = { bold: -0.3, ...mark }
    if (mark.line) marks.push(path(mark.line.map(([x, y]) => spot(x, y)), look))
    else {
      const [x, y, r] = mark.ring || mark.around
      const [cx, cy] = spot(x, y)
      if (mark.ring) marks.push({ cx, cy, r: round(r * HIGH), look: styled(look) })
      else marks.push(path(mark.angles.map((angle) => [round(cx - r * HIGH * Math.cos(angle)), round(cy + r * HIGH * Math.sin(angle))]), look))
    }
  }
  return marks
}

// Letters one after the other on one line, from right to left. What an <svg> needs: the marks,
// where each letter begins, the middle of its room, and where the movement ends. Null if one of
// them is no letter of ours.
const draw = (steps, room) => {
  const letters = steps.map(({ key, place }) => LETTERS[key]?.(place))
  if (!letters.length || letters.some((letter) => !letter)) return null
  const width = EDGE + letters.length * room + TAIL
  const spotOf = (i) => (x, y) => [round(width - EDGE - (i + x) * room), round(HEIGHT / 2 - y * HIGH)]
  const marks = letters.flatMap((letter, i) => marksOf(letter, spotOf(i)))
  const last = letters.at(-1)
  const until = last.until ?? 1
  const [x, y] = spotOf(letters.length - 1)(...last.run(until))
  if (!last.ends) {
    marks.push(path([[x, y], [6, y]], { dash: true, faint: 0.55 }), path([[11, y - 5], [5, y], [11, y + 5]], { faint: 0.55 }))
  }
  return {
    width,
    height: HEIGHT,
    marks,
    starts: letters.map((letter, i) => spotOf(i)(...letter.run(0))),
    middles: letters.map((_, i) => spotOf(i)(0.5, 0)[0]),
    end: { x, y, r: round(5 * (last.size?.(until) ?? 1)), faint: last.faint?.(until) ?? 1 },
  }
}

// One letter by itself, as in the table.
export const drawingOf = (key, place) => draw([{ key, place }], ALONE)
// The letters of a root together: the same drawings, joined. `steps`: [{ key, place }]
export const rootDrawing = (steps) => draw(steps, JOINED)
