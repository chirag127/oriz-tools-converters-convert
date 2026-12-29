import { beforeEach, expect, it, vi } from 'vitest'
import type { ChatRequest } from '@chirag127/oriz-ai'

const transport = vi.hoisted(() => ({ chat: vi.fn() }))
vi.mock('@chirag127/oriz-ai', () => ({ createAiClient: () => ({ chat: transport.chat }) }))
beforeEach(() => { transport.chat.mockReset() })

function cancelOnSignal(request: ChatRequest) {
  const { promise, reject } = Promise.withResolvers<string>()
  request.signal!.addEventListener('abort', () => reject(request.signal!.reason), { once: true })
  return { text: promise }
}

import { explainData, inferSchema } from '../src/lib/ai'

it('returns assembled text and sends bounded personal data with the original signal', async () => {
  transport.chat.mockReturnValue({ text: Promise.resolve('Two columns.\nThree rows.') })
  const controller = new AbortController()
  await expect(explainData('x'.repeat(4001), { signal: controller.signal })).resolves.toBe('Two columns.\nThree rows.')
  const request = transport.chat.mock.calls[0][0] as ChatRequest
  expect(request.privacy).toBe('no-log')
  expect(request.signal).toBe(controller.signal)
  expect(request.messages[0]).toEqual({ role: 'system', content: 'You are a concise data analyst. Plain language, no preamble, bullet points only.' })
  expect(request.messages[1].content).toContain('x'.repeat(4000) + '\n… (truncated)')
  expect(request.messages[1].content).not.toContain('x'.repeat(4001))
})

it('cleans a completed JSON schema without changing its content', async () => {
  transport.chat.mockReturnValue({ text: Promise.resolve('```json\n{"type":"object"}\n```') })
  await expect(inferSchema('{"name":"Ada"}')).resolves.toBe('{"type":"object"}')
  expect(transport.chat.mock.calls[0][0].privacy).toBe('no-log')
  expect(transport.chat.mock.calls[0][0].messages[1].content).toContain('{"name":"Ada"}')
})

it('propagates provider failures for the manual fallback', async () => {
  transport.chat.mockReturnValue({ text: Promise.reject(new Error('offline')) })
  await expect(explainData('{}')).rejects.toThrow('offline')
})

it('forwards cancellation to the request and rejects the pending result', async () => {
  transport.chat.mockImplementation(cancelOnSignal)
  const controller = new AbortController()
  const result = inferSchema('{}', { signal: controller.signal })
  const aborted = expect(result).rejects.toMatchObject({ name: 'AbortError' })
  controller.abort()
  await aborted
})
