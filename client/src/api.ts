import axios from 'axios';

export const API = axios.create({ baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000' });

export interface Theme {
  id: string;
  name: string;
  description: string | null;
  color: string;
  created_at: string;
  updated_at: string;
}

export interface Sujet {
  id: string;
  theme_id: string;
  title: string;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export const themesApi = {
  list: () => API.get<Theme[]>('/api/v1/themes').then(r => r.data),
  get: (id: string) => API.get<Theme>(`/api/v1/themes/${id}`).then(r => r.data),
  create: (body: Partial<Theme>) => API.post<Theme>('/api/v1/themes', body).then(r => r.data),
  update: (id: string, body: Partial<Theme>) => API.put<Theme>(`/api/v1/themes/${id}`, body).then(r => r.data),
  remove: (id: string) => API.delete(`/api/v1/themes/${id}`).then(() => id),
};

export const sujetsApi = {
  list: (params?: { themeId?: string; q?: string }) => API.get<Sujet[]>('/api/v1/sujets', { params }).then(r => r.data),
  get: (id: string) => API.get<Sujet>(`/api/v1/sujets/${id}`).then(r => r.data),
  create: (body: Partial<Sujet>) => API.post<Sujet>('/api/v1/sujets', body).then(r => r.data),
  update: (id: string, body: Partial<Sujet>) => API.put<Sujet>(`/api/v1/sujets/${id}`, body).then(r => r.data),
  remove: (id: string) => API.delete(`/api/v1/sujets/${id}`).then(() => id),
};
