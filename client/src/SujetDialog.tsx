import { useState } from 'react';
import { useQueryClient, useMutation } from '@tanstack/react-query';
import { sujetsApi, Sujet, Theme } from './api';

type SujetPatch = { theme_id?: string; title?: string; description?: string };

export function SujetDialog({ open, sujet, themes, onClose, onSave }: { open: boolean; sujet: Sujet | null; themes: Theme[]; onClose: () => void; onSave: () => void }) {
  const qc = useQueryClient();
  const [title, setTitle] = useState(sujet?.title ?? '');
  const [description, setDescription] = useState(sujet?.description ?? '');
  const [themeId, setThemeId] = useState(sujet?.theme_id ?? themes[0]?.id ?? '');

  const createMut = useMutation({ mutationFn: sujetsApi.create, onSuccess: () => { qc.invalidateQueries({ queryKey: ['sujets'] }); onClose(); onSave(); } });
  const updateMut = useMutation({ mutationFn: ({ id, body }: { id: string; body: SujetPatch }) => sujetsApi.update(id, body), onSuccess: () => { qc.invalidateQueries({ queryKey: ['sujets'] }); onClose(); onSave(); } });
  const deleteMut = useMutation({ mutationFn: sujetsApi.remove, onSuccess: () => { qc.invalidateQueries({ queryKey: ['sujets'] }); onClose(); onSave(); } });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (sujet) updateMut.mutate({ id: sujet.id, body: { theme_id: themeId, title, description } });
    else createMut.mutate({ theme_id: themeId, title, description });
  };

  const handleDelete = () => { if (sujet) deleteMut.mutate(sujet.id); };

  if (!open) return null;
  return (
    <dialog open className="modal" style={{ display: 'block', border: 'none', padding: 0, boxShadow: '0 20px 60px rgba(38,51,73,.35)', borderRadius: '4px' }}>
      <div className="dlg-head"><h2>{sujet ? 'Modifier le sujet' : 'Nouveau sujet'}</h2></div>
      <div className="dlg-body">
        <label>Titre <input name="title" required maxLength={200} defaultValue={title} onChange={e => setTitle(e.target.value)} /></label>
        <label>Description <textarea name="description" defaultValue={description} onChange={e => setDescription(e.target.value)}></textarea></label>
        <label>Thème <select name="themeId" required defaultValue={themeId} onChange={e => setThemeId(e.target.value)}>{themes.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
      </div>
      <div className="dlg-foot">
        {sujet && <button type="button" className="btn danger small" onClick={handleDelete}>Supprimer</button>}
        <button type="button" className="btn ghost small" onClick={onClose}>Annuler</button>
        <button type="submit" className="btn small" onClick={handleSubmit}>Enregistrer</button>
      </div>
    </dialog>
  );
}
