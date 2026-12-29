import { Alert, Button, Card, CardContent, Input, Label, NativeSelect, NativeSelectOption } from '@chirag127/oriz-ui'
import { useMemo, useState } from 'react'
import { CATEGORIES, convert, formatNumber, getCategory, type CategoryId } from './units'

export default function UnitsTool() {
  const [cat, setCat] = useState<CategoryId>('length')
  const [value, setValue] = useState('1')
  const category = getCategory(cat)
  const [from, setFrom] = useState(category.units[0].id)
  const [to, setTo] = useState(category.units[2]?.id ?? category.units[0].id)
  const [copied, setCopied] = useState('')

  const changeCat = (id: CategoryId) => {
    const c = getCategory(id)
    setCat(id)
    setFrom(c.units[0].id)
    setTo(c.units[Math.min(2, c.units.length - 1)].id)
  }

  const num = value.trim() === '' ? NaN : Number(value)
  const main = useMemo(() => (Number.isNaN(num) ? null : convert(num, cat, from, to)), [num, cat, from, to])
  const all = useMemo(
    () => (Number.isNaN(num) ? [] : category.units.map((u) => ({ id: u.id, label: u.label, out: convert(num, cat, from, u.id) }))),
    [num, cat, from, category],
  )

  const copy = (text: string, id: string) => {
    navigator.clipboard?.writeText(text).then(() => {
      setCopied(id)
      setTimeout(() => setCopied(''), 1200)
    })
  }
  const swap = () => {
    setFrom(to)
    setTo(from)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Unit category">
        {CATEGORIES.map((c) => (
          <Button key={c.id} type="button" size="sm" variant={c.id === cat ? 'default' : 'outline'} aria-pressed={c.id === cat} onClick={() => changeCat(c.id)}>
            {c.label}
          </Button>
        ))}
      </div>
      <Card>
        <CardContent className="space-y-4">
          <div className="grid items-end gap-3 sm:grid-cols-[1fr_1fr_auto_1fr]">
            <div className="space-y-1">
              <Label htmlFor="uv">Value</Label>
              <Input id="uv" inputMode="decimal" value={value} onChange={(e) => setValue(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="uf">From</Label>
              <NativeSelect id="uf" value={from} onChange={(e) => setFrom(e.target.value)}>
                {category.units.map((u) => (
                  <NativeSelectOption key={u.id} value={u.id}>{u.label}</NativeSelectOption>
                ))}
              </NativeSelect>
            </div>
            <Button type="button" variant="outline" onClick={swap} aria-label="Swap units">Swap</Button>
            <div className="space-y-1">
              <Label htmlFor="ut">To</Label>
              <NativeSelect id="ut" value={to} onChange={(e) => setTo(e.target.value)}>
                {category.units.map((u) => (
                  <NativeSelectOption key={u.id} value={u.id}>{u.label}</NativeSelectOption>
                ))}
              </NativeSelect>
            </div>
          </div>
          {main === null ? (
            <Alert variant="destructive">Enter a number.</Alert>
          ) : (
            <p className="text-2xl font-semibold" aria-live="polite" data-testid="unit-result">
              {formatNumber(num)} {from} = {formatNumber(main)} {to}
            </p>
          )}
        </CardContent>
      </Card>
      {all.length > 0 && (
        <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 14rem), 1fr))' }}>
          {all.map((r) => (
            <Button key={r.id} type="button" variant="outline" className="h-auto flex-col items-start gap-1 whitespace-normal p-4 text-left" onClick={() => copy(formatNumber(r.out), r.id)} title="Click to copy">
              <span className="text-xs font-semibold text-muted-foreground">{copied === r.id ? 'Copied' : r.label}</span>
              <span className="break-all font-mono text-lg font-normal">{formatNumber(r.out)}</span>
            </Button>
          ))}
        </div>
      )}
    </div>
  )
}
