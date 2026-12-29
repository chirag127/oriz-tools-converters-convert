import { Button, Card, CardContent, Input, Label, Textarea } from '@chirag127/oriz-ui'
import { useMemo, useState } from 'react'
import { analyze, remaining, topKeywords } from './wordcount'

const STATS: { key: keyof ReturnType<typeof analyze>; label: string; suffix?: string }[] = [
  { key: 'words', label: 'Words' },
  { key: 'characters', label: 'Characters' },
  { key: 'charactersNoSpaces', label: 'Characters, no spaces' },
  { key: 'sentences', label: 'Sentences' },
  { key: 'paragraphs', label: 'Paragraphs' },
  { key: 'lines', label: 'Lines' },
  { key: 'uniqueWords', label: 'Unique words' },
  { key: 'readingMinutes', label: 'Reading time', suffix: ' min' },
  { key: 'speakingMinutes', label: 'Speaking time', suffix: ' min' },
  { key: 'avgWordLength', label: 'Average word length' },
]

export default function WordCounterTool() {
  const [text, setText] = useState('')
  const [limit, setLimit] = useState('280')
  const stats = useMemo(() => analyze(text), [text])
  const keywords = useMemo(() => topKeywords(text, 8), [text])
  const lim = Number(limit)
  const left = Number.isFinite(lim) && limit.trim() !== '' ? remaining(text, lim) : null

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="space-y-3">
          <Label htmlFor="wc-text">Your text</Label>
          <Textarea id="wc-text" rows={12} value={text} onChange={(e) => setText(e.target.value)} placeholder="Type or paste text here. It never leaves your browser." />
          <div className="flex flex-wrap items-end gap-3">
            <div className="space-y-1">
              <Label htmlFor="wc-limit">Character limit</Label>
              <Input id="wc-limit" inputMode="numeric" className="w-32" value={limit} onChange={(e) => setLimit(e.target.value)} />
            </div>
            {left !== null && (
              <p className={left < 0 ? 'text-destructive' : 'text-muted-foreground'} aria-live="polite" data-testid="wc-left">
                {left < 0 ? `${-left} over the limit` : `${left} characters left`}
              </p>
            )}
            <Button type="button" variant="outline" onClick={() => setText('')} disabled={!text}>Clear</Button>
          </div>
        </CardContent>
      </Card>
      <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 10rem), 1fr))' }}>
        {STATS.map((s) => (
          <Card key={s.key}>
            <CardContent>
              <p className="text-xs font-semibold text-muted-foreground">{s.label}</p>
              <p className="text-2xl font-semibold" data-testid={`wc-${s.key}`}>{stats[s.key]}{s.suffix ?? ''}</p>
            </CardContent>
          </Card>
        ))}
      </div>
      {keywords.length > 0 && (
        <Card>
          <CardContent>
            <p className="mb-2 text-sm font-semibold">Top words</p>
            <ul className="flex flex-wrap gap-2">
              {keywords.map((k) => (
                <li key={k.word} className="rounded-md border px-2 py-1 text-sm">{k.word} <span className="text-muted-foreground">{k.count}</span></li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
