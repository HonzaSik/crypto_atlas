// Compile MDX files to catch syntax errors fast. Usage: node scripts/check-mdx.mjs [file...]
import { compile } from '@mdx-js/mdx'
import { readFile } from 'node:fs/promises'
import { globSync } from 'node:fs'
import { mdxOptions } from '../mdx.config.js'

const files = process.argv.slice(2).length ? process.argv.slice(2) : globSync('src/content/**/*.mdx')
let bad = 0
for (const f of files) {
  try {
    await compile(await readFile(f, 'utf8'), mdxOptions)
    console.log('ok  ', f)
  } catch (e) {
    bad++
    console.log('FAIL', f, '\n     ', String(e.message ?? e).split('\n')[0], e.line ? `(line ${e.line}:${e.column})` : '')
  }
}
process.exit(bad ? 1 : 0)
