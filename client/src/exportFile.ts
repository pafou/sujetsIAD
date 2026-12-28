import type { Sujet, Theme } from './api';

// Même format que sujetsIAD.html, pour échanger des fichiers entre les deux.
export interface ExportFile {
  format: 'sujetsIAD';
  version: 1;
  exportedAt?: string;
  themes: { id: string; name: string; description: string; color: string }[];
  sujets: { id: string; themeId: string; title: string; description: string }[];
}

export function downloadExport(themes: Theme[], sujets: Sujet[]) {
  const payload: ExportFile = {
    format: 'sujetsIAD',
    version: 1,
    exportedAt: new Date().toISOString(),
    themes: themes.map(t => ({ id: t.id, name: t.name, description: t.description ?? '', color: t.color })),
    sujets: sujets.map(s => ({ id: s.id, themeId: s.theme_id, title: s.title, description: s.description ?? '' })),
  };
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }));
  const d = new Date(), p = (n: number) => String(n).padStart(2, '0');
  a.download = `sujetsIAD-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/** Lit et normalise un fichier exporté ; lève une erreur si le format n'est pas reconnu. */
export function parseExport(text: string): { data: ExportFile; jalons: number } {
  const d = JSON.parse(text);
  if (!d || !Array.isArray(d.themes) || !Array.isArray(d.sujets)) throw new Error('format');
  if (d.format && d.format !== 'sujetsIAD') throw new Error('format');
  const themes: ExportFile['themes'] = d.themes.map((t: any) => ({
    id: String(t.id || crypto.randomUUID()),
    name: String(t.name || '').trim() || 'Sans nom',
    description: String(t.description || ''),
    color: /^#[0-9a-f]{6}$/i.test(t.color) ? t.color : '#324B6B',
  }));
  const ids = new Set(themes.map(t => t.id));
  const kept = d.sujets.filter((s: any) => ids.has(String(s.themeId)));
  return {
    data: {
      format: 'sujetsIAD',
      version: 1,
      themes,
      sujets: kept.map((s: any) => ({
        id: String(s.id || crypto.randomUUID()),
        themeId: String(s.themeId),
        title: String(s.title || '').trim() || 'Sans titre',
        description: String(s.description || ''),
      })),
    },
    jalons: kept.reduce((n: number, s: any) => n + (Array.isArray(s.jalons) ? s.jalons.length : 0), 0),
  };
}
