interface ThreadTextProps {
  text: string
}

function InlineBold({ text }: { text: string }) {
  const parts = text.split(/(\*\*.+?\*\*)/g)
  return (
    <>
      {parts.map((part, index) =>
        part.startsWith("**") && part.endsWith("**") ? (
          <b key={index}>{part.slice(2, -2)}</b>
        ) : (
          <span key={index}>{part}</span>
        )
      )}
    </>
  )
}

export function ThreadText({ text }: ThreadTextProps) {
  const blocks = text.split(/\n{2,}/)
  if (blocks.length === 1 && !text.includes("\n")) {
    return <InlineBold text={text} />
  }

  return (
    <div className="space-y-2">
      {blocks.map((block, blockIdx) => {
        const lines = block.split("\n").filter((line) => line.trim().length > 0)
        const bulletStart = lines.findIndex((line) => /^[-•]\s+/.test(line.trim()))

        if (bulletStart === -1) {
          return (
            <p key={blockIdx} className="m-0">
              {lines.map((line, lineIdx) => (
                <span key={lineIdx}>
                  {lineIdx > 0 ? <br /> : null}
                  <InlineBold text={line} />
                </span>
              ))}
            </p>
          )
        }

        const introLines = lines.slice(0, bulletStart)
        const listLines = lines.slice(bulletStart)

        return (
          <div key={blockIdx} className="space-y-1">
            {introLines.length > 0 ? (
              <p className="m-0">
                {introLines.map((line, lineIdx) => (
                  <span key={lineIdx}>
                    {lineIdx > 0 ? <br /> : null}
                    <InlineBold text={line} />
                  </span>
                ))}
              </p>
            ) : null}
            <ul className="m-0 list-disc space-y-1 pl-4">
              {listLines.map((line, lineIdx) => {
                const cleaned = line.trim().replace(/^[-•]\s+/, "")
                return (
                  <li key={lineIdx}>
                    <InlineBold text={cleaned} />
                  </li>
                )
              })}
            </ul>
          </div>
        )
      })}
    </div>
  )
}
