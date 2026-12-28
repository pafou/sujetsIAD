import { useState, type FormEvent } from 'react';
import type { Theme, ThemeInput } from './api';
import { Modal } from './Modal';

const COLORS = ['#324B6B', '#0085CC', '#65A6E4', '#263349', '#616A74', '#006B73', '#00A078', '#5887DA', '#724896', '#EBAB00', '#FD5000', '#D7004D'];

export function ThemeDialog({ theme, themes, busy, onClose, onSave, onDelete }: {
  theme: Theme | null; themes: Theme[]; busy: boolean;
  onClose: () => void; onSave: (body: ThemeInput) => void; onDelete: (t: Theme) => void;
}) {
  const [name, setName] = useState(theme?.name ?? '');
  const [description, setDescription] = useState(theme?.description ?? '');
  // Nouveau thème : première couleur encore libre
  const [color, setColor] = useState(theme?.color ?? COLORS.find(c => !themes.some(t => t.color === c)) ?? COLORS[0]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (name.trim()) onSave({ name: name.trim(), description: description.trim(), color });
  };

  return (
    <Modal title={theme ? 'Modifier le thème' : 'Nouveau thème'} onClose={onClose}>
      <form onSubmit={submit}>
        <div className="dlg-body">
          <label>Nom du thème <input required maxLength={120} autoComplete="off" autoFocus value={name} onChange={e => setName(e.target.value)} /></label>
          <label>Description (facultative) <input maxLength={300} autoComplete="off" value={description} onChange={e => setDescription(e.target.value)} /></label>
          <div>
            <label style={{ marginBottom: 8 }}>Couleur</label>
            <div className="colors">{COLORS.map(c => (
              <label key={c} title={c}>
                <input type="radio" name="color" value={c} checked={c === color} onChange={() => setColor(c)} />
                <span style={{ background: c }} />
              </label>
            ))}</div>
          </div>
        </div>
        <div className="dlg-foot">
          {theme && <button type="button" className="btn danger small left" disabled={busy} onClick={() => onDelete(theme)}>Supprimer</button>}
          <button type="button" className="btn ghost small" onClick={onClose}>Annuler</button>
          <button type="submit" className="btn small" disabled={busy}>Enregistrer</button>
        </div>
      </form>
    </Modal>
  );
}
