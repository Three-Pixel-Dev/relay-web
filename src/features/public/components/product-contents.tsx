interface ProductContentsProps {
  sections: string[]
}

export function ProductContents({ sections }: ProductContentsProps) {
  return (
    <ol className="divide-y divide-border border-y border-border">
      {sections.map((title, index) => (
        <li key={index} className="flex items-baseline gap-6 py-6">
          <span
            aria-hidden
            className="w-6 shrink-0 text-base font-semibold text-muted-foreground tabular-nums"
          >
            {index + 1}
          </span>
          <span className="min-w-0 text-lg font-semibold text-pretty break-words sm:text-xl">
            {title}
          </span>
        </li>
      ))}
    </ol>
  )
}
