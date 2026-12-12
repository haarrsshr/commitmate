import { ApiError } from '../../utils/ApiError.js';

export function isGmailConfigured(env) {
  return Boolean(
    env?.GMAIL_CLIENT_ID && env?.GMAIL_CLIENT_SECRET && env?.GMAIL_REFRESH_TOKEN
  );
}

async function getGmailAccessToken(env, fetchImpl) {
  const params = new URLSearchParams({
    client_id: env.GMAIL_CLIENT_ID,
    client_secret: env.GMAIL_CLIENT_SECRET,
    refresh_token: env.GMAIL_REFRESH_TOKEN,
    grant_type: 'refresh_token',
  });

  const response = await fetchImpl('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: params.toString(),
  });

  if (!response.ok) {
    throw new ApiError(502, `Gmail OAuth token refresh failed (${response.status})`);
  }

  const data = await response.json();
  if (!data.access_token) {
    throw new ApiError(502, 'Gmail OAuth response missing access_token');
  }
  return data.access_token;
}

function encodeBase64Url(str) {
  return Buffer.from(str, 'utf8')
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function formatWhen(date, timezone) {
  if (!date) return 'Scheduled';
  try {
    return new Intl.DateTimeFormat('en-IN', {
      dateStyle: 'full',
      timeStyle: 'short',
      timeZone: timezone || 'Asia/Kolkata',
    }).format(new Date(date));
  } catch {
    return new Date(date).toUTCString();
  }
}

export async function sendReminderEmail({
  to,
  commitment,
  user,
  env,
  fetchImpl = fetch,
}) {
  if (!isGmailConfigured(env)) {
    throw new ApiError(503, 'Gmail sender is not configured');
  }

  const accessToken = await getGmailAccessToken(env, fetchImpl);
  const fromHeader = env.GMAIL_SENDER_EMAIL
    ? `CommitMate <${env.GMAIL_SENDER_EMAIL}>`
    : 'CommitMate <me>';
  const subject = `Reminder: ${commitment.title}`;
  const whenStr = formatWhen(commitment.startAt, user?.timezone || commitment.timezone);

  const bodyLines = [
    `Hi ${user?.name || 'there'},`,
    '',
    `This is your CommitMate reminder for your upcoming ${commitment.type}:`,
    '',
    `Title: ${commitment.title}`,
    `When: ${whenStr}`,
    ...(commitment.description ? [`Notes: ${commitment.description}`] : []),
    '',
    '— CommitMate (Never forget what matters)',
  ];

  const rawMessage = [
    `From: ${fromHeader}`,
    `To: ${to}`,
    `Subject: =?UTF-8?B?${Buffer.from(subject, 'utf8').toString('base64')}?=`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset="UTF-8"',
    '',
    bodyLines.join('\r\n'),
  ].join('\r\n');

  const response = await fetchImpl(
    'https://gmail.googleapis.com/gmail/v1/users/me/messages/send',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        raw: encodeBase64Url(rawMessage),
      }),
    }
  );

  if (!response.ok) {
    throw new ApiError(502, `Gmail send failed (${response.status})`);
  }

  return response.json();
}
