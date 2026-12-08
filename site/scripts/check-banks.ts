// Validate chapter question banks. Usage: node scripts/check-banks.ts [slug...]
// Checks schema, unique ids, answer ranges and that every $math$ renders in KaTeX.
import katex from 'katex'
import { existsSync } from 'node:fs'
import { chapters } from '../src/content/chapters.ts'
import type { ChapterBank } from '../src/content/types.ts'

const slugs = process.argv.slice(2).length ? process.argv.slice(2) : chapters.map((c) => c.slug)
const errors: string[] = []
const seen = new Set<string>()

function checkMath(where: string, s: string) {
  if (typeof s !== 'string' || !s.trim()) return errors.push(`${where}: empty or non-string text`)
  if (/[\f\v\b\t\r]/.test(s) || /\n(eq|ot|abla|u |eg|i |leq|mid)/.test(s)) errors.push(`${where}: control char – a backslash was not doubled (e.g. "\\frac" must be "\\\\frac")`)
  const re = /\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g
  for (const m of s.matchAll(re)) {
    try { katex.renderToString(m[1] ?? m[2], { throwOnError: true, displayMode: !!m[1] }) }
    catch (e) { errors.push(`${where}: KaTeX error in "${m[0]}": ${(e as Error).message}`) }
  }
}

for (const slug of slugs) {
  const file = new URL(`../src/content/chapters/${slug}/questions.ts`, import.meta.url)
  if (!existsSync(file)) { console.log(`skip ${slug} (no questions.ts)`); continue }
  const bank: ChapterBank = (await import(file.href)).default
  for (const q of bank.questions) {
    const w = `${slug}/${q.id}`
    if (!q.id?.startsWith(slug + '-')) errors.push(`${w}: id must start with "${slug}-"`)
    if (seen.has(q.id)) errors.push(`${w}: duplicate id`)
    seen.add(q.id)
    checkMath(`${w}.prompt`, q.prompt)
    if (q.type === 'mcq') {
      q.options.forEach((o, i) => checkMath(`${w}.options[${i}]`, o))
      const ans = Array.isArray(q.answer) ? q.answer : [q.answer]
      if (!ans.every((a) => Number.isInteger(a) && a >= 0 && a < q.options.length)) errors.push(`${w}: answer index out of range`)
      checkMath(`${w}.explanation`, q.explanation)
    } else if (q.type === 'tf') {
      if (typeof q.answer !== 'boolean') errors.push(`${w}: tf answer must be boolean`)
      checkMath(`${w}.explanation`, q.explanation)
    } else if (q.type === 'open') {
      if (!(q.points > 0)) errors.push(`${w}: points must be > 0`)
      checkMath(`${w}.modelAnswer`, q.modelAnswer)
      if (!q.keyPoints?.length) errors.push(`${w}: keyPoints empty`)
      q.keyPoints?.forEach((k, i) => checkMath(`${w}.keyPoints[${i}]`, k))
    } else if (q.type === 'numeric') {
      if (typeof q.answer !== 'number' || Number.isNaN(q.answer)) errors.push(`${w}: numeric answer must be a number`)
      checkMath(`${w}.explanation`, q.explanation)
    } else errors.push(`${w}: unknown type`)
  }
  for (const c of bank.flashcards) {
    if (seen.has(c.id)) errors.push(`${slug}/${c.id}: duplicate id`)
    seen.add(c.id)
    checkMath(`${slug}/${c.id}.front`, c.front)
    checkMath(`${slug}/${c.id}.back`, c.back)
  }
  console.log(`${slug}: ${bank.questions.length} questions, ${bank.flashcards.length} flashcards`)
}
errors.forEach((e) => console.log('ERROR', e))
process.exit(errors.length ? 1 : 0)
