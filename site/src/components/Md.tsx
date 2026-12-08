import ReactMarkdown from 'react-markdown'
import rehypeKatex from 'rehype-katex'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'

const remark = [remarkGfm, remarkMath]
const rehype = [rehypeKatex]

/** Shared Markdown + $math$ renderer for all question/glossary/flashcard text. */
export function Md({ children, inline = false, className = '' }: { children: string; inline?: boolean; className?: string }) {
  const body = (
    <ReactMarkdown remarkPlugins={remark} rehypePlugins={rehype} components={{
      table: (p) => <div className="overflow-x-auto"><table {...p} /></div>,
    }}>
      {children}
    </ReactMarkdown>
  )
  return <div className={`prose prose-sm max-w-none ${inline ? 'md-inline' : ''} ${className}`}>{body}</div>
}
