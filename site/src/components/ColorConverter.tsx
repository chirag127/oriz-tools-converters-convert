import { Alert, Card, CardContent, Input, Label } from '@chirag127/oriz-shell'
import { useMemo, useState } from 'react'
import { convertColor } from '../lib/color'
import { CopyTile, useCopy } from './Transmute'

export default function ColorConverter() {
  const [input, setInput] = useState('#7c3aed')
  const [, copy] = useCopy()

  const result = useMemo(() => {
    if (!input.trim()) return null
    try {
      return { ok: true as const, ...convertColor(input) }
    } catch (e) {
      return { ok: false as const, err: (e as Error).message }
    }
  }, [input])

  const rows = result?.ok
    ? [
        { k: 'HEX', v: result.hex },
        { k: 'RGB', v: result.rgb },
        { k: 'HSL', v: result.hsl },
      ]
    : []

  return (
    <div>
      <div className="controls">
        <Label htmlFor="ci">Color</Label>
        <Input
          id="ci"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="w-80 max-w-full font-mono"
          placeholder="#7c3aed · rgb(124,58,237) · hsl(262,83%,58%)"
        />
        <Input
          type="color"
          aria-label="Pick a color"
          className="h-9 w-12 p-1"
          value={result?.ok ? result.swatch : '#000000'}
          onChange={(e) => setInput(e.target.value)}
        />
      </div>

      {result && !result.ok && (
        <Alert variant="destructive" className="font-mono">
          {result.err}
        </Alert>
      )}
      {result?.ok && (
        <div className="result-grid">
          <Card size="sm">
            <CardContent>
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Swatch</span>
              <div className="swatch" style={{ background: result.hex }} />
            </CardContent>
          </Card>
          {rows.map((r) => (
            <CopyTile key={r.k} label={r.k} value={r.v} onCopy={copy} />
          ))}
        </div>
      )}
    </div>
  )
}
