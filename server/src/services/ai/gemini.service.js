import { z } from 'zod';
import { ApiError } from '../../utils/ApiError.js';

export const aiParsedCommitmentSchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(2000).optional().default(''),
  type: z.enum(['task', 'meeting', 'appointment', 'event']).default('task'),
  startAt: z.string().nullable().default(null),
  endAt: z.string().nullable().default(null),
  originalLanguage: z.enum(['english', 'hindi', 'hinglish', 'unknown']).default('unknown'),
  reminderMinutes: z.number().int().min(0).max(10080).nullable().optional().default(30),
  assistantReply: z.string().trim().max(500).optional().default('Ready to review and save.'),
  needsClarification: z.boolean().optional().default(false),
});

function formatLocalReference(now, timezone) {
  try {
    return new Intl.DateTimeFormat('en-US', {
      dateStyle: 'full',
      timeStyle: 'short',
      timeZone: timezone,
    }).format(now);
  } catch {
    return now.toISOString();
  }
}

function buildSystemPrompt(timezone, now) {
  const nowIso = now.toISOString();
  const localNow = formatLocalReference(now, timezone);
  return [
    'You are CommitMate AI, an assistant that extracts structured personal commitments from natural language.',
    'You understand English, Hindi (Devanagari), and Hinglish (Hindi written in Latin script, e.g. "Kal shaam 6 baje bijli ka bill bharna hai").',
    `Current local date/time in user timezone: ${localNow}`,
    `Current UTC timestamp: ${nowIso}`,
    `User timezone: ${timezone}`,
    'Return ONLY a valid JSON object matching this schema:',
    '{',
    '  "title": "concise title (max 200 chars)",',
    '  "description": "optional extra details or empty string",',
    '  "type": "task" | "meeting" | "appointment" | "event",',
    '  "startAt": "ISO-8601 datetime with timezone offset, or null if no date/time mentioned",',
    '  "endAt": "ISO-8601 datetime with timezone offset, or null",',
    '  "originalLanguage": "english" | "hindi" | "hinglish" | "unknown",',
    '  "reminderMinutes": number (default 30, or extracted lead time in minutes, or null),',
    '  "assistantReply": "brief, helpful confirmation or clarification question in the user\'s language",',
    '  "needsClarification": boolean',
    '}',
  ].join('\n');
}

export async function parseCommitmentWithGemini({
  text,
  timezone = 'Asia/Kolkata',
  now = new Date(),
  env,
  fetchImpl = fetch,
}) {
  if (!env.GEMINI_API_KEY) {
    throw new ApiError(
      503,
      'Gemini AI is not configured yet. Add GEMINI_API_KEY to server/.env to enable natural-language parsing.'
    );
  }

  const model = env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY)}`;

  const response = await fetchImpl(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: buildSystemPrompt(timezone, now) }],
      },
      contents: [
        {
          role: 'user',
          parts: [{ text }],
        },
      ],
      generationConfig: {
        temperature: 0.1,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!response.ok) {
    const errBody = await response.text().catch(() => '');
    throw new ApiError(
      502,
      `Gemini API request failed (${response.status})${errBody ? ': check your GEMINI_API_KEY and GEMINI_MODEL.' : ''}`
    );
  }

  const payload = await response.json();
  const rawText = payload?.candidates?.[0]?.content?.parts?.[0]?.text;

  if (!rawText) {
    throw new ApiError(502, 'Gemini API returned an empty response.');
  }

  let parsedJson;
  try {
    parsedJson = JSON.parse(rawText);
  } catch {
    throw new ApiError(502, 'Gemini API returned invalid JSON.');
  }

  const validated = aiParsedCommitmentSchema.safeParse(parsedJson);
  if (!validated.success) {
    throw new ApiError(502, 'Gemini API response did not match the expected commitment schema.');
  }

  return validated.data;
}
