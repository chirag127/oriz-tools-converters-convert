import {
  Alert,
  Input,
  Label,
  NativeSelect,
  NativeSelectOption,
  Tabs,
  TabsList,
  TabsTrigger,
} from '@chirag127/oriz-shell'
import { useMemo, useState } from 'react'
import { convertTemp, convertUnit, TEMP_UNITS, UNITS, type UnitCategory } from '../lib/units'
import { CopyTile, useCopy } from './Transmute'

const CATS: { id: UnitCategory; label: string }[] = [
  { id: 'length', label: 'Length' },
  { id: 'mass', label: 'Mass' },
  { id: 'temperature', label: 'Temperature' },
  { id: 'data', label: 'Data' },
]

function fmt(n: number): string {
  if (!isFinite(n)) return '—'
  if (n !== 0 && (Math.abs(n) < 1e-4 || Math.abs(n) >= 1e15)) return n.toExponential(6)
  return String(Math.round(n * 1e10) / 1e10)
}

export default function UnitConverter() {
  const [cat, setCat] = useState<UnitCategory>('length')
  const [value, setValue] = useState('1')
  const [, copy] = useCopy()

  const list = cat === 'temperature' ? TEMP_UNITS : UNITS[cat as Exclude<UnitCategory, 'temperature'>]
  const [from, setFrom] = useState(list[0].id)

  const num = parseFloat(value)
  const results = useMemo(() => {
    if (isNaN(num)) return []
    return list.map((u) => {
      const out =
        cat === 'temperature'
          ? convertTemp(num, from, u.id)
          : convertUnit(num, from, u.id, cat as Exclude<UnitCategory, 'temperature'>)
      return { id: u.id, label: u.label, out }
    })
  }, [num, from, cat, list])

  const changeCat = (c: UnitCategory) => {
    setCat(c)
    const l = c === 'temperature' ? TEMP_UNITS : UNITS[c as Exclude<UnitCategory, 'temperature'>]
    setFrom(l[0].id)
  }

  return (
    <div>
      <Tabs value={cat} onValueChange={(v) => changeCat(v as UnitCategory)} className="mb-4">
        <TabsList className="h-auto flex-wrap">
          {CATS.map((c) => (
            <TabsTrigger key={c.id} value={c.id}>
              {c.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      <div className="controls">
        <Label htmlFor="uv">Value</Label>
        <Input id="uv" type="number" value={value} onChange={(e) => setValue(e.target.value)} className="w-36" />
        <Label htmlFor="uf">From</Label>
        <NativeSelect id="uf" value={from} onChange={(e) => setFrom(e.target.value)}>
          {list.map((u) => (
            <NativeSelectOption key={u.id} value={u.id}>
              {u.label}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </div>

      {isNaN(num) ? (
        <Alert variant="destructive">Enter a number.</Alert>
      ) : (
        <div className="result-grid">
          {results.map((r) => (
            <CopyTile key={r.id} label={r.label} value={fmt(r.out)} onCopy={copy} />
          ))}
        </div>
      )}
    </div>
  )
}
