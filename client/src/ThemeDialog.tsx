import { useState } from 'react';
import { useQueryClient, useMutation } from '@tanstack/react-query';
import { themesApi, Theme } from './api';

const COLORS = ['#324B6B', '#0085CC', '#65A6E4', '#263349', '#616A74', '#006B73', '#00A078', '#5887DA', '#724896', '#EBAB00', '#FD5000', '#D7004D'];

type ThemePatch = { name?: string; description?: string; color?: string };

export function ThemeDialog({ open, theme, onClose, onSave }: { open: boolean; theme: Theme | null; onClose: () => void; onSave: () => void }) {
  const qc = useQueryClient();
  const [name, setName] = useState(theme?.name ?? '');
  const [description, setDescription] = useState(theme?.description ?? '');
  const [color, setColor] = useState(theme?.color ?? '#324B6B');

  const createMut = useMutation({ mutationFn: themesApi.create, onSuccess: () => { qc.invalidateQueries({ queryKey: ['themes'] }); onClose(); onSave(); } });
  const updateMut = useMutation({ mutationFn: ({ id, body }: { id: string; body: ThemePatch }) => themesApi.update(id, body), onSuccess: () => { qc.invalidateQueries({ queryKey: ['themes'] }); onClose(); onSave(); } });
  const deleteMut = useMutation({ mutationFn: themesApi.remove, onSuccess: () => { qc.invalidateQueries({ queryKey: ['themes'] }); onClose(); onSave(); } });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (theme) updateMut.mutate({ id: theme.id, body: { name, description, color } });
    else createMut.mutate({ name, description, color });
  };

  const handleDelete = () => { if (theme) deleteMut.mutate(theme.id); };

  if (!open) return null;
  return (
    <dialog open className="modal" style={{ display: 'block', border: 'none', padding: 0, boxShadow: '0 20px 60px rgba(38,51,73,.35)', borderRadius: '4px' }}>
      <div className="dlg-head"><h2>{theme ? 'Modifier le thème' : 'Nouveau thème'}</h2></div>
      <div className="dlg-body">
        <label>Nom du thème <input name="name" required maxLength={120} defaultValue={name} onChange={e => setName(e.target.value)} /></label>
        <label>Description (facultative) <input name="description" maxLength={300} defaultValue={description} onChange={e => setDescription(e.target.value)} /></label>
        <div>
          <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>Couleur</label>
          <div className="colors">{COLORS.map(c => (
            <label key={c} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <input type="radio" name="theme-color" value={c} defaultChecked={c === color} onChange={() => setColor(c)} />
              <span style={{ background: c, width: 28, height: 28, border: `2px solid ${c === color ? '#222' : 'transparent'}`, borderRadius: 2, transform: 'skewX(-16.5deg)' }} />
            </label>
          ))}</div>
        </div>
      </div>
      <div className="dlg-foot">
        {theme && <button type="button" className="btn danger small" onClick={handleDelete}>Supprimer</button>}
        <button type="button" className="btn ghost small" onClick={onClose}>Annuler</button>
        <button type="submit" className="btn small" onClick={handleSubmit}>Enregistrer</button>
      </div>
    </dialog>
  );
}
