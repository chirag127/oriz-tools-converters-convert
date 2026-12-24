import { Alert, Input, Label, NativeSelect, NativeSelectOption } from '@chirag127/oriz-shell'
import { useMemo, useState } from 'react'
import { convertBases } from '../lib/bases'
import { CopyTile, useCopy } from './Transmute'

const BASES = [
  { id: 2, label: 'Binary (2)' },
  { id: 8, label: 'Octal (8)' },
  { id: 10, label: 'Decimal (10)' },
  { id: 16, label: 'Hex (16)' },
  { id: 36, label: 'Base 36' },
]

export default function BaseConverter() {
  const [input, setInput] = useState('255')
  const [base, setBase] = useState(10)
  const [, copy] = useCopy()

  const result = useMemo(() => {
    if (!input.trim()) return null
    try {
      return { ok: true as const, ...convertBases(input, base) }
    } catch (e) {
      return { ok: false as const, err: (e as Error).message }
    }
  }, [input, base])

  const rows = result?.ok
    ? [
        { k: 'Binary', v: result.binary },
        { k: 'Octal', v: result.octal },
        { k: 'Decimal', v: result.decimal },
        { k: 'Hex', v: result.hex },
      ]
    : []

  return (
    <div>
      <div className="controls">
        <Label htmlFor="bi">Number</Label>
        <Input
          id="bi"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="w-64 font-mono"
          placeholder="e.g. 255, 0xff, 0b1010"
        />
        <Label htmlFor="bb">Input base</Label>
        <NativeSelect id="bb" value={base} onChange={(e) => setBase(Number(e.target.value))}>
          {BASES.map((b) => (
            <NativeSelectOption key={b.id} value={b.id}>
              {b.label}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </div>

      {result && !result.ok && (
        <Alert variant="destructive" className="font-mono">
          {result.err}
        </Alert>
      )}
      {result?.ok && (
        <div className="result-grid">
          {rows.map((r) => (
            <CopyTile key={r.k} label={r.k} value={r.v} onCopy={copy} />
          ))}
        </div>
      )}
    </div>
  )
}
