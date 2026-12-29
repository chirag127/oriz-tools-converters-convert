import { Button } from '@chirag127/oriz-ui'
import { useState } from 'react'

export function TransmuteButton({ busy, onClick, title }: { busy: boolean; onClick: () => void; title: string }) {
  return (
    <Button
      type="button"
      size="icon-lg"
      className="size-12 rounded-full text-xl"
      data-busy={busy}
      onClick={onClick}
      disabled={busy}
      title={title}
      aria-label={title}
    >
      <span aria-hidden="true">{busy ? '…' : '⇌'}</span>
    </Button>
  )
}

export function useCopy(): [boolean, (text: string) => void] {
  const [copied, setCopied] = useState(false)
  const copy = (text: string) => {
    if (!text) return
    navigator.clipboard?.writeText(text).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 1200)
    })
  }
  return [copied, copy]
}

/** Click-to-copy result tile built from the shadcn Button. */
export function CopyTile({ label, value, onCopy }: { label: string; value: string; onCopy: (v: string) => void }) {
  return (
    <Button
      type="button"
      variant="outline"
      className="h-auto flex-col items-start gap-1 whitespace-normal p-4 text-left"
      onClick={() => onCopy(value)}
      title="Click to copy"
    >
      <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{label}</span>
      <span className="break-all font-mono text-lg font-normal">{value}</span>
    </Button>
  )
}
