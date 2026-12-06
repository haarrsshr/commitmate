import { api } from './api';

export async function fetchCommitments(params = {}) {
  const response = await api.get('/commitments', { params });
  return response.data?.data?.commitments || [];
}

export async function createCommitment(payload) {
  const response = await api.post('/commitments', payload);
  return response.data?.data?.commitment;
}

export async function updateCommitment(id, payload) {
  const response = await api.patch(`/commitments/${id}`, payload);
  return response.data?.data?.commitment;
}

export async function deleteCommitment(id) {
  await api.delete(`/commitments/${id}`);
}
