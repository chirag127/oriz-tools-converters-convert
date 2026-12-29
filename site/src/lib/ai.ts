/** Optional AI polish over Oriz AI. Never required — core features work if this throws. */
import { createAiClient } from '@chirag127/oriz-ai'

const ai = createAiClient()

/** One chat turn through the Oriz AI provider chain. Personal data stays off logging tiers. */
async function ask(system: string, prompt: string, signal?: AbortSignal): Promise<string> {
  return ai.chat({
    messages: [
      { role: 'system', content: system },
      { role: 'user', content: prompt },
    ],
    signal,
    privacy: 'no-log',
  }).text
}

/** Explain a pasted dataset in plain language. */
export async function explainData(sample: string, opts?: { signal?: AbortSignal }): Promise<string> {
  const prompt = `Describe this dataset in 3-5 short bullet points: what it represents, its fields/types, row count if tabular, and one notable observation. Data:\n\n${clip(sample)}`
  return ask('You are a concise data analyst. Plain language, no preamble, bullet points only.', prompt, opts?.signal)
}

/** Infer a JSON Schema (draft-07) from sample data. Returns the schema as a string. */
export async function inferSchema(sample: string, opts?: { signal?: AbortSignal }): Promise<string> {
  const prompt = `Infer a JSON Schema (draft-07) for this sample data. Return ONLY the JSON schema, no prose, no code fences:\n\n${clip(sample)}`
  const out = await ask('You output only valid JSON. No markdown, no explanation.', prompt, opts?.signal)
  return stripFences(out)
}

function clip(s: string, max = 4000): string {
  return s.length > max ? s.slice(0, max) + '\n… (truncated)' : s
}

function stripFences(s: string): string {
  return s
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '')
    .trim()
}
