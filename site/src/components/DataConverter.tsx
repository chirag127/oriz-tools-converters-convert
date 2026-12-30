import { Alert, Button, Card, CardContent, Label, NativeSelect, NativeSelectOption, Textarea } from '@chirag127/oriz-ui'
import { useCallback, useEffect, useRef, useState } from 'react'
import { onDropZone, downloadBlob, formatBytes, readAsText } from '@chirag127/oz-file'
import { convertData, spreadsheetSafeCsv, FORMAT_LABELS, type DataFormat } from '../lib/dataformats'
import { explainData, inferSchema } from '../lib/ai'
import { TransmuteButton, useCopy } from './Transmute'

const FORMATS: DataFormat[] = ['json', 'yaml', 'csv', 'xml']
const EXT: Record<DataFormat, string> = { json: 'json', yaml: 'yaml', csv: 'csv', xml: 'xml' }

const SAMPLE = `[
  { "id": 1, "name": "Mercury", "au": 0.39, "moons": 0 },
  { "id": 2, "name": "Venus", "au": 0.72, "moons": 0 },
  { "id": 3, "name": "Earth", "au": 1.0, "moons": 1 }
]`

export default function DataConverter() {
  const [from, setFrom] = useState<DataFormat>('json')
  const [to, setTo] = useState<DataFormat>('yaml')
  const [input, setInput] = useState(SAMPLE)
  const [output, setOutput] = useState<{ text: string; format: DataFormat } | null>(null)
  const conversion = useRef(0)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [copied, copy] = useCopy()
  const dropRef = useRef<HTMLTextAreaElement>(null)

  const [aiBusy, setAiBusy] = useState(false)
  const [aiOut, setAiOut] = useState('')
  const [aiErr, setAiErr] = useState('')
  const abort = useRef<AbortController | null>(null)

  const invalidateResult = () => {
    conversion.current++
    setOutput(null)
    setErr('')
    setBusy(false)
  }

  const run = useCallback(async () => {
    const request = ++conversion.current
    setOutput(null)
    setErr('')
    setBusy(true)
    try {
      const text = await convertData(input, from, to)
      if (request === conversion.current) setOutput({ text, format: to })
    } catch (e) {
      if (request === conversion.current) setErr((e as Error).message || String(e))
    } finally {
      if (request === conversion.current) setBusy(false)
    }
  }, [input, from, to])

  useEffect(() => () => { conversion.current++ }, [])

  useEffect(() => {
    const el = dropRef.current
    if (!el) return
    return onDropZone(el, async (files) => {
      if (!files[0]) return
      const text = await readAsText(files[0])
      invalidateResult()
      setInput(text)
    })
  }, [])

  const swap = () => {
    setFrom(to)
    setTo(from)
    setInput(output?.text || input)
    invalidateResult()
  }

  const download = () => {
    if (!output?.text) return
    downloadBlob(new Blob([output.text], { type: 'text/plain' }), `converted.${EXT[output.format]}`)
  }

  const downloadSafeCsv = async () => {
    if (!output?.text || output.format !== 'csv') return
    const request = conversion.current
    try {
      const text = await spreadsheetSafeCsv(output.text)
      if (request === conversion.current) downloadBlob(new Blob([text], { type: 'text/csv' }), 'converted-spreadsheet-safe.csv')
    } catch (e) {
      if (request === conversion.current) setErr((e as Error).message || String(e))
    }
  }

  const ai = async (kind: 'explain' | 'schema') => {
    setAiErr('')
    setAiOut('')
    setAiBusy(true)
    abort.current?.abort()
    abort.current = new AbortController()
    try {
      const fn = kind === 'explain' ? explainData : inferSchema
      setAiOut(await fn(input, { signal: abort.current.signal }))
    } catch (e) {
      setAiErr('AI unavailable right now — core conversion still works. ' + ((e as Error).message || ''))
    } finally {
      setAiBusy(false)
    }
  }

  return (
    <div>
      <div className="controls">
        <Label htmlFor="fromFmt">From</Label>
        <NativeSelect id="fromFmt" value={from} onChange={(e) => { invalidateResult(); setFrom(e.target.value as DataFormat) }}>
          {FORMATS.map((f) => (
            <NativeSelectOption key={f} value={f}>
              {FORMAT_LABELS[f]}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        <Label htmlFor="toFmt">To</Label>
        <NativeSelect id="toFmt" value={to} onChange={(e) => { invalidateResult(); setTo(e.target.value as DataFormat) }}>
          {FORMATS.map((f) => (
            <NativeSelectOption key={f} value={f}>
              {FORMAT_LABELS[f]}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        <Button type="button" variant="outline" onClick={swap} title="Swap direction">
          ⇄ Swap
        </Button>
        <span className="hint">{formatBytes(new Blob([input]).size)} in</span>
      </div>

      <div className="mirror">
        <div className="pane">
          <div className="pane__head">
            <span className="pane__label">Source · {FORMAT_LABELS[from]}</span>
            <Button type="button" variant="outline" size="sm" onClick={() => { invalidateResult(); setInput('') }}>
              Clear
            </Button>
          </div>
          <Textarea
            ref={dropRef}
            className="min-h-80 font-mono"
            value={input}
            spellCheck={false}
            onChange={(e) => { invalidateResult(); setInput(e.target.value) }}
            placeholder={`Paste ${FORMAT_LABELS[from]} or drop a file…`}
            aria-label="Source data"
          />
        </div>

        <div className="circle">
          <TransmuteButton busy={busy} onClick={run} title={`Convert ${FORMAT_LABELS[from]} to ${FORMAT_LABELS[to]}`} />
        </div>

        <div className="pane">
          <div className="pane__head">
            <span className="pane__label">Result · {FORMAT_LABELS[output?.format ?? to]}</span>
            <span style={{ display: 'flex', gap: '0.5rem' }}>
              <Button type="button" variant="outline" size="sm" onClick={() => copy(output?.text ?? '')} disabled={!output?.text}>
                {copied ? '✓ Copied' : 'Copy'}
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={download} disabled={!output?.text}>
                {output?.format === 'csv' ? 'Download raw CSV' : 'Download'}
              </Button>
              {output?.format === 'csv' && <Button type="button" variant="outline" size="sm" onClick={downloadSafeCsv}>
                Download spreadsheet-safe CSV
              </Button>}
            </span>
          </div>
          {output?.format === 'csv' && <p className="hint">Raw CSV preserves values but may execute formulas when opened in a spreadsheet. Use spreadsheet-safe CSV to prefix formula-like cells and headers; this changes those values.</p>}
          <Textarea
            className="min-h-80 bg-muted font-mono"
            value={output?.text ?? ''}
            readOnly
            spellCheck={false}
            placeholder="Result appears here…"
            aria-label="Converted result"
          />
        </div>
      </div>
      {err && <Alert variant="destructive" className="mt-2 font-mono">Error: {err}</Alert>}

      <Card size="sm" className="mt-6"><CardContent>
        <div className="ai__head">
          <strong>AI insight</strong>
          <span className="hint">Optional: describe the data or infer a JSON schema. Selected input is sent to an external AI provider; avoid sensitive data. Providers are selected for their no-log classification, but their handling cannot be independently guaranteed.</span>
          <span style={{ marginLeft: 'auto', display: 'flex', gap: '0.5rem' }}>
            <Button type="button" size="sm" onClick={() => ai('explain')} disabled={aiBusy || !input.trim()}>
              {aiBusy ? <span className="spinner" /> : 'Explain data'}
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => ai('schema')} disabled={aiBusy || !input.trim()}>
              Infer schema
            </Button>
          </span>
        </div>
        {aiBusy && <div className="ai__out">Transmuting insight…</div>}
        {aiOut && <div className="ai__out">{aiOut}</div>}
        {aiErr && <Alert variant="destructive" className="mt-2">{aiErr}</Alert>}
      </CardContent></Card>
    </div>
  )
}
