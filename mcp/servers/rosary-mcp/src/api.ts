/**
 * Catholic rosary — traditional prayers, the twenty mysteries and the usual
 * weekday-to-mysteries mapping. No network and no key: the content is fixed
 * public-domain prayer text with scripture references.
 */
export class RosaryError extends Error {}

export type MysterySet = "joyful" | "luminous" | "sorrowful" | "glorious"

export interface Mystery {
  title: string
  scripture: string
  meditation: string
}

export interface MysteryGroup {
  title: string
  mysteries: Mystery[]
}

export const MYSTERIES: Record<MysterySet, MysteryGroup> = {
  joyful: {
    title: "Joyful Mysteries",
    mysteries: [
      {
        title: "The Annunciation",
        scripture: "Luke 1:26–38",
        meditation: "The angel Gabriel tells Mary that she will be the mother of Jesus, and she says yes to God.",
      },
      {
        title: "The Visitation",
        scripture: "Luke 1:39–56",
        meditation: "Mary visits her cousin Elizabeth, who greets her as blessed among women.",
      },
      {
        title: "The Nativity",
        scripture: "Luke 2:1–20",
        meditation: "Jesus is born in Bethlehem and laid in a manger.",
      },
      {
        title: "The Presentation",
        scripture: "Luke 2:22–38",
        meditation: "Mary and Joseph present the child Jesus in the Temple.",
      },
      {
        title: "The Finding in the Temple",
        scripture: "Luke 2:41–52",
        meditation: "After three days of searching, Mary and Joseph find the young Jesus in the Temple.",
      },
    ],
  },
  luminous: {
    title: "Luminous Mysteries",
    mysteries: [
      {
        title: "The Baptism of Jesus",
        scripture: "Matthew 3:13–17",
        meditation: "Jesus is baptized in the Jordan and the Father calls him his beloved Son.",
      },
      {
        title: "The Wedding at Cana",
        scripture: "John 2:1–12",
        meditation: "At Mary's request, Jesus turns water into wine.",
      },
      {
        title: "The Proclamation of the Kingdom",
        scripture: "Mark 1:14–15",
        meditation: "Jesus announces that the kingdom of God is at hand and calls people to repent and believe.",
      },
      {
        title: "The Transfiguration",
        scripture: "Matthew 17:1–8",
        meditation: "Jesus is shown in glory before Peter, James and John.",
      },
      {
        title: "The Institution of the Eucharist",
        scripture: "Luke 22:19–20",
        meditation: "At the Last Supper, Jesus gives his body and blood to his disciples.",
      },
    ],
  },
  sorrowful: {
    title: "Sorrowful Mysteries",
    mysteries: [
      {
        title: "The Agony in the Garden",
        scripture: "Matthew 26:36–46",
        meditation: "Jesus prays in Gethsemane and accepts the will of the Father.",
      },
      {
        title: "The Scourging at the Pillar",
        scripture: "John 19:1",
        meditation: "Jesus is whipped on the orders of Pilate.",
      },
      {
        title: "The Crowning with Thorns",
        scripture: "Matthew 27:27–31",
        meditation: "The soldiers press a crown of thorns on the head of Jesus and mock him.",
      },
      {
        title: "The Carrying of the Cross",
        scripture: "Luke 23:26–32",
        meditation: "Jesus carries his cross to Calvary.",
      },
      {
        title: "The Crucifixion",
        scripture: "John 19:17–30",
        meditation: "Jesus is crucified and gives his life for the world.",
      },
    ],
  },
  glorious: {
    title: "Glorious Mysteries",
    mysteries: [
      {
        title: "The Resurrection",
        scripture: "Matthew 28:1–10",
        meditation: "Jesus rises from the dead on the third day.",
      },
      {
        title: "The Ascension",
        scripture: "Acts 1:6–11",
        meditation: "Jesus goes up to heaven in the sight of his disciples.",
      },
      {
        title: "The Descent of the Holy Spirit",
        scripture: "Acts 2:1–13",
        meditation: "The Holy Spirit comes upon Mary and the apostles at Pentecost.",
      },
      {
        title: "The Assumption of Mary",
        scripture: "Revelation 12:1 · tradition",
        meditation: "Mary is taken up body and soul into heavenly glory.",
      },
      {
        title: "The Coronation of Mary",
        scripture: "Revelation 12:1 · tradition",
        meditation: "Mary is crowned Queen of Heaven and earth.",
      },
    ],
  },
}

export const DAY_SETS: MysterySet[] = [
  "glorious",
  "joyful",
  "sorrowful",
  "glorious",
  "luminous",
  "sorrowful",
  "joyful",
]

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
]

const SET_ORDER: MysterySet[] = ["joyful", "luminous", "sorrowful", "glorious"]

export const PRAYERS: Record<string, { title: string; text: string }> = {
  sign_of_the_cross: {
    title: "Sign of the Cross",
    text: "In the name of the Father, and of the Son, and of the Holy Spirit. Amen.",
  },
  apostles_creed: {
    title: "Apostles' Creed",
    text: "I believe in God, the Father almighty, Creator of heaven and earth, and in Jesus Christ, his only Son, our Lord, who was conceived by the Holy Spirit, born of the Virgin Mary, suffered under Pontius Pilate, was crucified, died and was buried; he descended into hell; on the third day he rose again from the dead; he ascended into heaven, and is seated at the right hand of God the Father almighty; from there he will come to judge the living and the dead. I believe in the Holy Spirit, the holy catholic Church, the communion of saints, the forgiveness of sins, the resurrection of the body, and life everlasting. Amen.",
  },
  our_father: {
    title: "Our Father",
    text: "Our Father, who art in heaven, hallowed be thy name; thy kingdom come; thy will be done on earth as it is in heaven. Give us this day our daily bread; and forgive us our trespasses as we forgive those who trespass against us; and lead us not into temptation, but deliver us from evil. Amen.",
  },
  hail_mary: {
    title: "Hail Mary",
    text: "Hail Mary, full of grace, the Lord is with thee. Blessed art thou among women, and blessed is the fruit of thy womb, Jesus. Holy Mary, Mother of God, pray for us sinners, now and at the hour of our death. Amen.",
  },
  glory_be: {
    title: "Glory Be",
    text: "Glory be to the Father, and to the Son, and to the Holy Spirit. As it was in the beginning, is now, and ever shall be, world without end. Amen.",
  },
  fatima_prayer: {
    title: "Fatima Prayer",
    text: "O my Jesus, forgive us our sins, save us from the fires of hell; lead all souls to heaven, especially those in most need of your mercy. Amen.",
  },
  hail_holy_queen: {
    title: "Hail Holy Queen",
    text: "Hail, holy Queen, Mother of mercy, our life, our sweetness and our hope. To thee do we cry, poor banished children of Eve; to thee do we send up our sighs, mourning and weeping in this valley of tears. Turn then, most gracious advocate, thine eyes of mercy toward us; and after this our exile show unto us the blessed fruit of thy womb, Jesus. O clement, O loving, O sweet Virgin Mary. Amen.",
  },
}

const PRAYER_ALIASES: Record<string, string> = {
  sign: "sign_of_the_cross",
  "sign of the cross": "sign_of_the_cross",
  creed: "apostles_creed",
  "apostles creed": "apostles_creed",
  "the apostles creed": "apostles_creed",
  "lords prayer": "our_father",
  "lord s prayer": "our_father",
  "our father": "our_father",
  "hail mary": "hail_mary",
  "glory be": "glory_be",
  "fatima prayer": "fatima_prayer",
  fatima: "fatima_prayer",
  "hail holy queen": "hail_holy_queen",
  "salve regina": "hail_holy_queen",
}

function normalize(value: string): string {
  return value
    .toLowerCase()
    .replace(/[’']/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
}

export function normalizeSet(value: string): MysterySet {
  const key = normalize(value).replace(/ mysteries?$/, "").trim() as MysterySet
  if (!SET_ORDER.includes(key)) {
    throw new RosaryError(`Unknown mystery set "${value}". Use one of: ${SET_ORDER.join(", ")}.`)
  }
  return key
}

function parseDate(date?: string): { iso: string; weekday: number; label: string } {
  let iso = (date ?? "").trim()
  if (!iso) {
    const now = new Date()
    iso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`
  }
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso)
  if (!m) throw new RosaryError("date must be YYYY-MM-DD")
  const y = Number(m[1])
  const mo = Number(m[2])
  const d = Number(m[3])
  const dt = new Date(Date.UTC(y, mo - 1, d))
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) {
    throw new RosaryError("date is not a real calendar day")
  }
  const weekday = dt.getUTCDay()
  return { iso, weekday, label: `${WEEKDAYS[weekday]}, ${d} ${MONTHS[mo - 1]} ${y}` }
}

function setForDate(date?: string): { set: MysterySet; label: string } {
  const parsed = parseDate(date)
  return { set: DAY_SETS[parsed.weekday], label: parsed.label }
}

function mysteryLines(set: MysterySet): string[] {
  const group = MYSTERIES[set]
  const lines = [`${group.title}`, ""]
  group.mysteries.forEach((mystery, i) => {
    lines.push(`${i + 1}. ${mystery.title} — ${mystery.scripture}`)
    lines.push(`   ${mystery.meditation}`)
  })
  return lines
}

export function dailyMysteries(opts: { date?: string }): string {
  const { set, label } = setForDate(opts.date)
  return [`Mysteries for ${label} — ${MYSTERIES[set].title}`, "", ...mysteryLines(set).slice(2)].join("\n")
}

export function getMysteries(opts: { set: string }): string {
  const set = normalizeSet(opts.set)
  return [`${MYSTERIES[set].title} — 5 mysteries`, "", ...mysteryLines(set).slice(2)].join("\n")
}

export function getPrayer(opts: { name: string }): string {
  const raw = (opts.name ?? "").trim()
  if (!raw) throw new RosaryError("name must not be empty")
  const norm = normalize(raw)
  const direct = Object.keys(PRAYERS).find((key) => normalize(key) === norm)
  const key = direct ?? PRAYER_ALIASES[norm.replace(/^the /, "")]
  if (!key || !PRAYERS[key]) {
    throw new RosaryError(`Unknown prayer "${raw}". Use list_prayers to see the names.`)
  }
  const prayer = PRAYERS[key]
  return `${prayer.title}\n\n${prayer.text}`
}

export function rosaryGuide(opts: { set?: string; date?: string }): string {
  let set: MysterySet
  let heading: string
  if (opts.set) {
    set = normalizeSet(opts.set)
    heading = `${MYSTERIES[set].title} — full rosary`
  } else {
    const picked = setForDate(opts.date)
    set = picked.set
    heading = `${MYSTERIES[set].title} — full rosary for ${picked.label}`
  }
  const p = (key: string) => PRAYERS[key]
  const lines: string[] = [
    heading,
    "",
    "Opening",
    `+ Sign of the Cross: ${p("sign_of_the_cross").text}`,
    `+ Apostles' Creed: ${p("apostles_creed").text}`,
    `+ Our Father: ${p("our_father").text}`,
    `+ Three Hail Marys (for faith, hope and charity): ${p("hail_mary").text}`,
    `+ Glory Be: ${p("glory_be").text}`,
    "",
  ]
  const ordinals = ["First", "Second", "Third", "Fourth", "Fifth"]
  MYSTERIES[set].mysteries.forEach((mystery, i) => {
    lines.push(`${ordinals[i]} Mystery — ${mystery.title} (${mystery.scripture})`)
    lines.push(`Meditation: ${mystery.meditation}`)
    lines.push(`+ Our Father: ${p("our_father").text}`)
    lines.push(`+ Ten Hail Marys: ${p("hail_mary").text}`)
    lines.push(`+ Glory Be: ${p("glory_be").text}`)
    lines.push(`+ Fatima Prayer: ${p("fatima_prayer").text}`)
    lines.push("")
  })
  lines.push("Closing")
  lines.push(`+ Hail Holy Queen: ${p("hail_holy_queen").text}`)
  lines.push(`+ Sign of the Cross: ${p("sign_of_the_cross").text}`)
  return lines.join("\n")
}

export function listPrayers(): string {
  const lines = ["Rosary prayers", ""]
  for (const key of Object.keys(PRAYERS)) {
    lines.push(`- ${PRAYERS[key].title} (use name "${key.replace(/_/g, " ")}")`)
  }
  lines.push("", "Mystery sets")
  for (const set of SET_ORDER) {
    const days = WEEKDAYS.filter((_, i) => DAY_SETS[i] === set).join(", ")
    lines.push(`- ${set}: ${MYSTERIES[set].title} — usual days: ${days}`)
  }
  lines.push("", "Use daily_mysteries for today's set, get_mysteries for one set, get_prayer for one prayer, and rosary_guide for the full step-by-step rosary.")
  return lines.join("\n")
}
