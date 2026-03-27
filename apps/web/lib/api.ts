const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api';

export type Role = 'patient' | 'doctor' | 'admin';

export interface DrugBrief {
  name: string;
  usage?: string;
  priority?: number;
}

export interface DiseaseBrief {
  name: string;
  description?: string;
  matchCount: number;
  drugs: DrugBrief[];
}

export interface GraphNode {
  id: string;
  label: string;
  type: string;
  properties: Record<string, unknown>;
}

export interface GraphEdge {
  source: string;
  target: string;
  type: string;
}

export interface GraphNetwork {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

export interface ConversationHistoryItem {
  id: string;
  question: string;
  answer: string;
  riskScore: number;
  aiModel?: string | null;
  createdAt?: string;
}

function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('token');
}

export async function register(username: string, password: string) {
  const res = await fetch(`${API_URL}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password, role: 'patient' }),
  });
  if (!res.ok) throw new Error(await res.text());
  const data = await res.json();
  if (typeof window !== 'undefined') {
    localStorage.setItem('token', data.accessToken);
    localStorage.setItem('user', JSON.stringify(data.user));
  }
  return data as { accessToken: string; user: { role: Role } };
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
  return data as { accessToken: string; user: { role: Role } };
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

export const graphApi = {
  search: (symptoms: string) =>
    api<{ diseases: DiseaseBrief[]; drugs: DrugBrief[] }>(`/graph/search?symptoms=${encodeURIComponent(symptoms)}`),
  drugDetails: (name: string) => api<unknown>(`/graph/drugs/${encodeURIComponent(name)}`),
  diseaseNetwork: (name: string) => api<GraphNetwork>(`/graph/diseases/${encodeURIComponent(name)}/network`),
};

export const chatApi = {
  chat: (message: string, sessionId?: string) =>
    api<{ answer: string; riskScore: number; relatedEntities: { diseases: string[]; drugs: string[] } }>(`/chat`, {
      method: 'POST',
      body: { message, sessionId },
    }),
  history: (limit = 20) => api<ConversationHistoryItem[]>(`/chat/history?limit=${limit}`),
};
