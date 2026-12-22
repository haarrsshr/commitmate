import { z } from 'zod';
import { ApiError } from '../../utils/ApiError.js';
import { aiParsedCommitmentSchema } from '../ai/gemini.service.js';

export const audioParsedCommitmentSchema = aiParsedCommitmentSchema.extend({
  transcript: z.string().trim().max(2000).optional().default(''),
});

const SUPPORTED_MIME_TYPES = new Set([
  'audio/webm',
  'audio/mp4',
  'audio/ogg',
  'audio/wav',
  'audio/mpeg',
  'audio/mp3',
]);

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

function buildAudioPrompt(timezone, now) {
  const nowIso = now.toISOString();
  const localNow = formatLocalReference(now, timezone);
  return [
    'You are CommitMate Audio AI. Listen to the user voice recording in English, Hindi, or Hinglish.',
    'Transcribe what the user said into "transcript", and extract a structured personal commitment.',
    `Current local date/time in user timezone: ${localNow}`,
    `Current UTC timestamp: ${nowIso}`,
    `User timezone: ${timezone}`,
    'Return ONLY a valid JSON object matching this schema:',
    '{',
    '  "transcript": "exact transcription of what the user said",',
    '  "title": "concise commitment title (max 200 chars)",',
    '  "description": "optional extra details or empty string",',
    '  "type": "task" | "meeting" | "appointment" | "event",',
    '  "startAt": "ISO-8601 datetime with timezone offset, or null if no date/time mentioned",',
    '  "endAt": "ISO-8601 datetime with timezone offset, or null",',
    '  "originalLanguage": "english" | "hindi" | "hinglish" | "unknown",',
    '  "reminderMinutes": number (default 30, or extracted lead time in minutes, or null),',
    '  "assistantReply": "brief confirmation or clarification message",',
    '  "needsClarification": boolean',
    '}',
  ].join('\n');
}

export async function parseAudioWithGemini({
  audioBase64,
  mimeType,
  timezone = 'Asia/Kolkata',
  now = new Date(),
  env,
  fetchImpl = fetch,
}) {
  if (!env.GEMINI_API_KEY) {
    throw new ApiError(
      503,
      'Gemini AI is not configured yet. Add GEMINI_API_KEY to server/.env to enable voice processing.'
    );
  }

  const normalizedMime = mimeType.split(';')[0].trim().toLowerCase();
  if (!SUPPORTED_MIME_TYPES.has(normalizedMime)) {
    throw new ApiError(400, `Unsupported audio format: ${normalizedMime}`);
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
        parts: [{ text: buildAudioPrompt(timezone, now) }],
      },
      contents: [
        {
          role: 'user',
          parts: [
            {
              inlineData: {
                mimeType: normalizedMime,
                data: audioBase64,
              },
            },
            { text: 'Transcribe this audio and extract the commitment.' },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.1,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!response.ok) {
    throw new ApiError(502, `Gemini audio request failed (${response.status}).`);
  }

  const payload = await response.json();
  const rawText = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) {
    throw new ApiError(502, 'Gemini audio API returned an empty response.');
  }

  let parsedJson;
  try {
    parsedJson = JSON.parse(rawText);
  } catch {
    throw new ApiError(502, 'Gemini audio API returned invalid JSON.');
  }

  const validated = audioParsedCommitmentSchema.safeParse(parsedJson);
  if (!validated.success) {
    throw new ApiError(502, 'Gemini audio response did not match the expected schema.');
  }

  return validated.data;
}
