import { api } from './api';

export async function fetchReminders() {
  const response = await api.get('/reminders');
  return response.data?.data?.reminders || [];
}

export async function cancelReminder(id) {
  const response = await api.delete(`/reminders/${id}`);
  return response.data?.data?.reminder;
}
