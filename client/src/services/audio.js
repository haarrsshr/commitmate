import { api } from './api';

export async function parseCommitmentAudio({ audioBase64, mimeType }) {
  const response = await api.post(
    '/audio/parse',
    { audioBase64, mimeType },
    { timeout: 30000 }
  );
  return response.data?.data;
}
