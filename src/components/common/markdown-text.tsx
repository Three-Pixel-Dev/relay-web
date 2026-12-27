import ReactMarkdown from "react-markdown"
import remarkGfm from "remark-gfm"

import { cn } from "@/lib/utils"
import { sanitizeMarkdown } from "@/util/markdown"

interface MarkdownTextProps {
  children: string
  className?: string
}

export function MarkdownText({ children, className }: MarkdownTextProps) {
  const content = sanitizeMarkdown(children)
  return (
    <div className={cn("space-y-2.5 text-[13px] leading-relaxed text-foreground", className)}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children: c }) => (
            <h2 className="mt-4 text-[15px] font-bold text-foreground first:mt-0">{c}</h2>
          ),
          h2: ({ children: c }) => (
            <h3 className="mt-3.5 text-[14px] font-bold text-foreground first:mt-0">{c}</h3>
          ),
          h3: ({ children: c }) => (
            <h4 className="mt-3 text-[13.5px] font-semibold text-foreground first:mt-0">{c}</h4>
          ),
          p: ({ children: c }) => <p className="leading-relaxed">{c}</p>,
          strong: ({ children: c }) => <strong className="font-semibold text-foreground">{c}</strong>,
          em: ({ children: c }) => <em className="italic">{c}</em>,
          ul: ({ children: c }) => <ul className="list-disc space-y-1 pl-5">{c}</ul>,
          ol: ({ children: c }) => <ol className="list-decimal space-y-1 pl-5">{c}</ol>,
          li: ({ children: c }) => <li className="leading-relaxed">{c}</li>,
          blockquote: ({ children: c }) => (
            <blockquote className="rounded-r-md border-l-2 border-primary bg-muted/60 px-3 py-2 text-muted-foreground">
              {c}
            </blockquote>
          ),
          hr: () => <hr className="my-3 border-border" />,
          code: ({ children: c }) => (
            <code className="rounded bg-muted px-1 py-0.5 font-mono text-[12px]">{c}</code>
          ),
          table: ({ children: c }) => (
            <div className="my-2 overflow-x-auto">
              <table className="w-full border-collapse text-left text-[12px]">{c}</table>
            </div>
          ),
          thead: ({ children: c }) => <thead className="bg-muted">{c}</thead>,
          th: ({ children: c }) => (
            <th className="break-words border border-border px-2.5 py-1.5 font-semibold text-foreground [overflow-wrap:anywhere]">{c}</th>
          ),
          td: ({ children: c }) => (
            <td className="break-words border border-border px-2.5 py-1.5 text-muted-foreground [overflow-wrap:anywhere]">{c}</td>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  )
}

