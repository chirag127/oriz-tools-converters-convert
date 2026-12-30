import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { ReactElement, ReactNode } from 'react'
import type * as React from 'react'
import DataConverter from '../src/components/DataConverter'
import { convertData, spreadsheetSafeCsv } from '../src/lib/dataformats'
import { downloadBlob } from '@chirag127/oz-file'

// A hook-state harness exercises the component's own event handlers and async
// completions without a DOM dependency. Browser evidence is recorded separately.
const hooks = vi.hoisted(() => {
  const slots: unknown[] = []
  let cursor = 0
  return {
    reset() { slots.length = 0; cursor = 0 },
    render() { cursor = 0 },
    useState(initial: unknown) {
      const index = cursor++
      if (!(index in slots)) slots[index] = initial
      return [slots[index], (value: unknown) => { slots[index] = value }]
    },
    useRef(initial: unknown) {
      const index = cursor++
      if (!(index in slots)) slots[index] = { current: initial }
      return slots[index]
    },
  }
})
vi.mock('react', async (original) => ({
  ...await original<typeof React>(),
  useState: hooks.useState,
  useRef: hooks.useRef,
  useCallback: (callback: unknown) => callback,
  useEffect: () => {},
}))
vi.mock('@chirag127/oriz-ui', () => ({
  Alert: 'Alert', Button: 'Button', Card: 'Card', CardContent: 'CardContent',
  Label: 'Label', NativeSelect: 'NativeSelect', NativeSelectOption: 'NativeSelectOption', Textarea: 'Textarea',
}))
vi.mock('@chirag127/oz-file', () => ({
  downloadBlob: vi.fn(), onDropZone: vi.fn(), readAsText: vi.fn(), formatBytes: (size: number) => String(size),
}))
vi.mock('../src/lib/ai', () => ({ explainData: vi.fn(), inferSchema: vi.fn() }))
vi.mock('../src/components/Transmute', () => ({ TransmuteButton: 'TransmuteButton', useCopy: () => [false, vi.fn()] }))
vi.mock('../src/lib/dataformats', () => ({
  convertData: vi.fn(), spreadsheetSafeCsv: vi.fn(), FORMAT_LABELS: { json: 'JSON', yaml: 'YAML', csv: 'CSV', xml: 'XML' },
}))

type Element = ReactElement<Record<string, any>>
function elements(node: ReactNode): Element[] {
  if (Array.isArray(node)) return node.flatMap(elements)
  if (!node || typeof node !== 'object' || !('props' in node)) return []
  const element = node as Element
  return [element, ...elements(element.props.children)]
}
function render() {
  hooks.render()
  const tree = elements(DataConverter())
  const get = (predicate: (element: Element) => boolean) => {
    const element = tree.find(predicate)
    if (!element) throw new Error('Missing component control')
    return element.props
  }
  return {
    convert: get((element) => element.type === 'TransmuteButton'),
    destination: get((element) => element.props.id === 'toFmt'),
    source: get((element) => element.props['aria-label'] === 'Source data'),
    result: get((element) => element.props['aria-label'] === 'Converted result'),
    download: tree.find((element) => element.type === 'Button' && ['Download', 'Download raw CSV'].includes(element.props.children))?.props,
    safeDownload: tree.find((element) => element.type === 'Button' && element.props.children === 'Download spreadsheet-safe CSV')?.props,
    warnings: tree.filter((element) => element.type === 'p').map((element) => element.props.children),
    alerts: tree.filter((element) => element.type === 'Alert'),
  }
}
function deferred() {
  return Promise.withResolvers<string>()
}

beforeEach(() => { hooks.reset(); vi.clearAllMocks() })

describe('DataConverter result ownership', () => {
  it('downloads the captured format and clears completed output on destination changes', async () => {
    vi.mocked(convertData).mockResolvedValueOnce('name: Mercury\n')
    await render().convert.onClick()
    expect(render().result.value).toBe('name: Mercury\n')
    render().download.onClick()
    expect(downloadBlob).toHaveBeenCalledWith(expect.any(Blob), 'converted.yaml')
    expect(await vi.mocked(downloadBlob).mock.calls[0][0].text()).toBe('name: Mercury\n')
    render().destination.onChange({ target: { value: 'xml' } })
    expect(render().result.value).toBe('')
    expect(render().download.disabled).toBe(true)
  })

  it('offers raw and spreadsheet-safe CSV as distinct downloads', async () => {
    render().destination.onChange({ target: { value: 'csv' } })
    vi.mocked(convertData).mockResolvedValueOnce('=header\r\n=1+1')
    await render().convert.onClick()
    expect(render().warnings.join(' ')).toContain('may execute formulas')
    render().download.onClick()
    expect(await vi.mocked(downloadBlob).mock.calls[0][0].text()).toBe('=header\r\n=1+1')
    expect(downloadBlob).toHaveBeenLastCalledWith(expect.any(Blob), 'converted.csv')
    vi.mocked(spreadsheetSafeCsv).mockResolvedValueOnce('"\'=header"\r\n"\'=1+1"')
    await render().safeDownload.onClick()
    expect(spreadsheetSafeCsv).toHaveBeenCalledWith('=header\r\n=1+1')
    expect(downloadBlob).toHaveBeenLastCalledWith(expect.any(Blob), 'converted-spreadsheet-safe.csv')
    expect(await vi.mocked(downloadBlob).mock.calls[1][0].text()).toBe('"\'=header"\r\n"\'=1+1"')
  })

  it('does not download a safe CSV after the source changes during preparation', async () => {
    render().destination.onChange({ target: { value: 'csv' } })
    vi.mocked(convertData).mockResolvedValueOnce('name\r\n=1+1')
    await render().convert.onClick()
    const pendingCsv = deferred()
    vi.mocked(spreadsheetSafeCsv).mockReturnValueOnce(pendingCsv.promise)
    const pending = render().safeDownload.onClick()
    render().source.onChange({ target: { value: 'new data' } })
    pendingCsv.resolve('name\r\n"\'=1+1"')
    await pending
    expect(downloadBlob).not.toHaveBeenCalled()
  })

  it('ignores a late success after the destination changes', async () => {
    const old = deferred()
    vi.mocked(convertData).mockReturnValueOnce(old.promise)
    const pending = render().convert.onClick()
    expect(render().convert.busy).toBe(true)
    render().destination.onChange({ target: { value: 'xml' } })
    old.resolve('name: Mercury\n')
    await pending
    expect(render().result.value).toBe('')
    expect(render().download.disabled).toBe(true)
    expect(render().convert.busy).toBe(false)
  })

  it('does not let a stale failure clear the newer request or its loading state', async () => {
    const old = deferred()
    const current = deferred()
    vi.mocked(convertData).mockReturnValueOnce(old.promise).mockReturnValueOnce(current.promise)
    const first = render().convert.onClick()
    render().destination.onChange({ target: { value: 'xml' } })
    const second = render().convert.onClick()
    old.reject(new Error('obsolete YAML failure'))
    await first
    expect(render().alerts).toEqual([])
    expect(render().convert.busy).toBe(true)
    current.resolve('<name>Mercury</name>')
    await second
    expect(render().result.value).toBe('<name>Mercury</name>')
    expect(render().convert.busy).toBe(false)
    render().download.onClick()
    expect(downloadBlob).toHaveBeenLastCalledWith(expect.any(Blob), 'converted.xml')
  })

  it('invalidates pending output when the source changes', async () => {
    const old = deferred()
    vi.mocked(convertData).mockReturnValueOnce(old.promise)
    const pending = render().convert.onClick()
    render().source.onChange({ target: { value: '{"name":"Venus"}' } })
    old.resolve('name: Mercury\n')
    await pending
    expect(render().result.value).toBe('')
    expect(render().source.value).toBe('{"name":"Venus"}')
    expect(render().download.disabled).toBe(true)
  })
})
