import { api } from './api';

export async function parseCommitmentText(text, conversationId) {
  const response = await api.post('/ai/parse', {
    text,
    ...(conversationId ? { conversationId } : {}),
  });
  return response.data?.data;
}
