import axios from 'axios';
import type { ExportFile } from './exportFile';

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

// Corps attendus par l'API (themeId en entrée, theme_id en sortie)
export interface ThemeInput { name: string; description: string; color: string }
export interface SujetInput { themeId: string; title: string; description: string }
export type ImportMode = 'fusionner' | 'remplacer';

export const themesApi = {
  list: () => API.get<Theme[]>('/api/v1/themes').then(r => r.data),
  create: (body: ThemeInput) => API.post<Theme>('/api/v1/themes', body).then(r => r.data),
  update: (id: string, body: Partial<ThemeInput>) => API.put<Theme>(`/api/v1/themes/${id}`, body).then(r => r.data),
  remove: (id: string) => API.delete(`/api/v1/themes/${id}`).then(() => id),
};

export const sujetsApi = {
  list: () => API.get<Sujet[]>('/api/v1/sujets').then(r => r.data),
  create: (body: SujetInput) => API.post<Sujet>('/api/v1/sujets', body).then(r => r.data),
  update: (id: string, body: Partial<SujetInput>) => API.put<Sujet>(`/api/v1/sujets/${id}`, body).then(r => r.data),
  remove: (id: string) => API.delete(`/api/v1/sujets/${id}`).then(() => id),
};

export const importApi = (mode: ImportMode, data: ExportFile) =>
  API.post<{ themes: number; sujets: number }>('/api/v1/import', { mode, data }).then(r => r.data);
