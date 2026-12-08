import mdx from '@mdx-js/rollup'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { mdxOptions } from './mdx.config.js'

// Skip `?raw` imports (used by the glossary) so they stay plain text.
function mdxPlugin(): Plugin {
  const m = mdx(mdxOptions) as Plugin & { transform: (this: unknown, code: string, id: string) => unknown }
  return { ...m, enforce: 'pre', transform(code, id) { return id.includes('?raw') ? null : m.transform.call(this, code, id) } } as Plugin
}

export default defineConfig({
  base: './',
  plugins: [mdxPlugin(), react({ include: /\.(jsx|js|mdx|md|tsx|ts)$/ }), tailwindcss()],
})
