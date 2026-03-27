const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api';

export interface AuditReview {
  reviewResult: string;
  correctedAnswer?: string;
  doctorReply?: string;
  feedback?: string;
  reviewedAt: string;
}

export interface AuditDetail {
  id: string;
  question: string;
  answer: string;
  riskScore: number;
  graphData: unknown;
  reviews: AuditReview[];
}

function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('token');
}

export async function login(username: string, password: string) {
  const res = await fetch(`${API_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  if (!res.ok) throw new Error(await res.text());
  const data = await res.json();
  if (typeof window !== 'undefined') {
    localStorage.setItem('token', data.accessToken);
    localStorage.setItem('user', JSON.stringify(data.user));
  }
  return data;
}

export function logout() {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  }
}

export async function api<T>(
  path: string,
  options?: Omit<RequestInit, 'body'> & { method?: string; body?: unknown },
): Promise<T> {
  const token = getToken();
  const { method = 'GET', body, ...rest } = options ?? {};
  const res = await fetch(`${API_URL}${path}`, {
    ...rest,
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...rest.headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export const audit = {
  queue: (status?: string) => api<{ id: string; question: string; answer: string; riskScore: number; reviewStatus: string; createdAt: string }[]>(
    `/audit/queue${status ? `?status=${status}` : ''}`,
  ),
  detail: (id: string) => api<AuditDetail>(`/audit/${id}`),
  approve: (id: string) => api<{ success: boolean }>(`/audit/${id}/approve`, { method: 'POST' }),
  correct: (id: string, correctedAnswer: string, feedback?: string) =>
    api<{ success: boolean }>(`/audit/${id}/correct`, { method: 'POST', body: { correctedAnswer, feedback } }),
  reply: (id: string, doctorReply: string) =>
    api<{ success: boolean }>(`/audit/${id}/reply`, { method: 'POST', body: { doctorReply } }),
  flag: (id: string, feedback?: string) =>
    api<{ success: boolean }>(`/audit/${id}/flag`, { method: 'POST', body: { feedback } }),
};
