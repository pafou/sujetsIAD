import { useState, type FormEvent } from 'react';
import type { Sujet, SujetInput, Theme } from './api';
import { Modal } from './Modal';

export function SujetDialog({ sujet, defaultThemeId, themes, busy, onClose, onSave, onDelete }: {
  sujet: Sujet | null; defaultThemeId: string; themes: Theme[]; busy: boolean;
  onClose: () => void; onSave: (body: SujetInput) => void; onDelete: (s: Sujet) => void;
}) {
  const [title, setTitle] = useState(sujet?.title ?? '');
  const [description, setDescription] = useState(sujet?.description ?? '');
  const [themeId, setThemeId] = useState(sujet?.theme_id ?? defaultThemeId);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (title.trim()) onSave({ themeId, title: title.trim(), description: description.trim() });
  };

  return (
    <Modal title={sujet ? 'Modifier le sujet' : 'Nouveau sujet'} onClose={onClose}>
      <form onSubmit={submit}>
        <div className="dlg-body">
          <label>Titre <input required maxLength={200} autoComplete="off" autoFocus value={title} onChange={e => setTitle(e.target.value)} /></label>
          <label>Description <textarea value={description} onChange={e => setDescription(e.target.value)} /></label>
          <label>Thème <select required value={themeId} onChange={e => setThemeId(e.target.value)}>{themes.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
        </div>
        <div className="dlg-foot">
          {sujet && <button type="button" className="btn danger small left" disabled={busy} onClick={() => onDelete(sujet)}>Supprimer</button>}
          <button type="button" className="btn ghost small" onClick={onClose}>Annuler</button>
          <button type="submit" className="btn small" disabled={busy}>Enregistrer</button>
        </div>
      </form>
    </Modal>
  );
}
