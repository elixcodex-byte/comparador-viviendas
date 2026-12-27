import type { Property } from './types';

const API = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const r = await fetch(API + '/api' + path, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
    credentials: 'include',
  });

  if (!r.ok) {
    throw new Error((await r.text()) || 'Error ' + r.status);
  }

  return r.json() as Promise<T>;
}

export const api = {
  properties: () => req<{ properties: Property[] }>('/properties'),
  create: (v: Partial<Property>) =>
    req<{ property: Property }>('/properties', {
      method: 'POST',
      body: JSON.stringify(v),
    }),
  update: (id: string, v: Partial<Property>) =>
    req<{ property: Property }>('/properties/' + id, {
      method: 'PATCH',
      body: JSON.stringify(v),
    }),
};
