// Shared MDX plugin config: used by vite.config.ts and scripts/check-mdx.mjs
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'

export const mdxOptions = {
  remarkPlugins: [remarkGfm, remarkMath],
  rehypePlugins: [rehypeKatex],
  providerImportSource: '@mdx-js/react',
}
