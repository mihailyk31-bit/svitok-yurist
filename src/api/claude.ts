import type { Risk } from '../types'

// ─── Types ────────────────────────────────────────────────────────

export type ErrorCode =
  | 'INVALID_API_KEY'
  | 'RATE_LIMITED'
  | 'CONTEXT_LENGTH'
  | 'INVALID_DOCUMENT'
  | 'PARSE_ERROR'
  | 'NETWORK_ERROR'
  | 'UNKNOWN'

export class AnalysisError extends Error {
  readonly code: ErrorCode
  readonly status?: number
  constructor(code: ErrorCode, message: string, status?: number) {
    super(message)
    this.name  = 'AnalysisError'
    this.code  = code
    this.status = status
  }
}

export interface AnalysisField {
  id: string
  label: string
  value: string
  risk: Risk
  note: string
  aiExtracted: boolean
}

export interface AnalysisResult {
  title: string
  docType: string
  pages?: number
  summary: {
    counterparties: {
      party1: { name: string; inn?: string; ogrn?: string; role: string }
      party2: { name: string; inn?: string; ogrn?: string; role: string }
    }
    amount?: number
    currency?: string
    prepaymentPercent?: number
    deliveryDays?: number
    agentFeePercent?: number
    reportingPeriod?: string
    validUntil?: string
    governingCourt?: string
    fields: AnalysisField[]
  }
  aiGenerated: string[]
}

// ─── Prompt ───────────────────────────────────────────────────────

const SYSTEM_PROMPT = `
Ты — опытный российский юрист-аналитик. Проанализируй предоставленный договор.
Верни ИСКЛЮЧИТЕЛЬНО валидный JSON без markdown-обёрток, без пояснений до или после.

Схема ответа (строго):
{
  "title": "Название договора как в тексте",
  "docType": "supply | agency | tender-44fz | service | other",
  "pages": <число страниц или null>,
  "summary": {
    "counterparties": {
      "party1": { "name": "Полное наименование", "inn": "ИНН или null", "ogrn": "ОГРН или null", "role": "Роль по договору" },
      "party2": { "name": "...", "inn": "...", "ogrn": "...", "role": "..." }
    },
    "amount": <число без пробелов или null>,
    "currency": "RUB",
    "prepaymentPercent": <число или null>,
    "deliveryDays": <число или null>,
    "agentFeePercent": <число или null>,
    "reportingPeriod": "строка или null",
    "validUntil": "YYYY-MM-DD или null",
    "governingCourt": "суд для споров или null"
  },
  "fields": [
    {
      "id": "f-1",
      "label": "Краткое название поля (≤ 4 слова)",
      "value": "Извлечённое значение как в тексте договора",
      "risk": "high | attention | ok",
      "note": "Конкретный юридический комментарий — почему именно этот риск, какие последствия",
      "aiExtracted": false
    }
  ],
  "aiGenerated": ["метка поля 1", "метка поля 2"]
}

Правила:
— risk «high»: условие создаёт существенный правовой или финансовый риск для исполнителя/покупателя
— risk «attention»: условие неясное, неполное или требует проверки / уточнения
— risk «ok»: условие стандартное, не несёт рисков, всё согласовано корректно
— aiExtracted: true — поле выведено косвенно (не прописано явно в тексте), укажи его метку в aiGenerated[]
— Минимум 6 полей, максимум 12; note — конкретно, ≥ 1 предложение
— Не используй слова «отсутствует» как value — укажи «Не определён» или «Не указан»
`.trim()

// ─── Core ─────────────────────────────────────────────────────────

const API_URL = 'https://api.anthropic.com/v1/messages'

function extractJson(text: string): string {
  const start = text.indexOf('{')
  const end   = text.lastIndexOf('}')
  if (start === -1 || end === -1) throw new AnalysisError('PARSE_ERROR', 'Ответ Claude не содержит JSON')
  return text.slice(start, end + 1)
}

function mapErrorStatus(status: number, serverMessage?: string): AnalysisError {
  if (status === 401) return new AnalysisError('INVALID_API_KEY',   'Неверный или просроченный API-ключ', status)
  if (status === 429) return new AnalysisError('RATE_LIMITED',      'Превышен лимит запросов. Подождите минуту.', status)
  if (status === 413) return new AnalysisError('CONTEXT_LENGTH',    'Документ слишком большой для обработки', status)
  if (status === 400) return new AnalysisError('INVALID_DOCUMENT',  serverMessage ?? 'Неверный формат запроса', status)
  return new AnalysisError('UNKNOWN', serverMessage ?? `Ошибка API: ${status}`, status)
}

export async function analyzeContract(
  fileBase64: string,
  fileName: string,
  apiKey: string,
): Promise<AnalysisResult> {
  const mediaType = fileName.toLowerCase().endsWith('.pdf')
    ? 'application/pdf'
    : 'text/plain'

  let response: Response

  try {
    response = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        model: 'claude-opus-4-6',
        max_tokens: 4096,
        system: SYSTEM_PROMPT,
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'document',
                source: { type: 'base64', media_type: mediaType, data: fileBase64 },
              },
              {
                type: 'text',
                text: 'Проанализируй этот договор. Верни только JSON, без других слов.',
              },
            ],
          },
        ],
      }),
    })
  } catch (err) {
    throw new AnalysisError('NETWORK_ERROR', 'Нет соединения с API Anthropic')
  }

  if (!response.ok) {
    let serverMsg: string | undefined
    try {
      const body = await response.json()
      serverMsg = body?.error?.message
    } catch { /* ignore */ }
    throw mapErrorStatus(response.status, serverMsg)
  }

  const data = await response.json()
  const rawText: string = data?.content?.[0]?.text ?? ''

  let parsed: AnalysisResult
  try {
    parsed = JSON.parse(extractJson(rawText)) as AnalysisResult
  } catch {
    throw new AnalysisError('PARSE_ERROR', 'Claude вернул невалидный JSON. Попробуйте ещё раз.')
  }

  if (!parsed.summary?.fields || !Array.isArray(parsed.summary.fields)) {
    throw new AnalysisError('PARSE_ERROR', 'Ответ Claude не соответствует ожидаемой схеме.')
  }

  // Normalise field ids
  parsed.summary.fields = parsed.summary.fields.map((f, i) => ({
    ...f,
    id: f.id ?? `f-${i + 1}`,
  }))

  return parsed
}

// ─── Helpers ──────────────────────────────────────────────────────

export function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const result = reader.result as string
      resolve(result.split(',')[1])
    }
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}
