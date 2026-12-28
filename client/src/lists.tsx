import { Theme, Sujet } from './api';

export function ThemeSidebar({ themes, selectedId, onSelect, onAdd }: { themes: Theme[]; selectedId: string | null; onSelect: (id: string) => void; onAdd: () => void }) {
  return (
    <aside>
      <div className="panel">
        <div className="panel-title"><span>Thèmes</span><button className="icon-btn" title="Nouveau thème" onClick={onAdd} aria-label="Nouveau thème"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" /></svg></button></div>
        <ul className="theme-list">{themes.map(t => (
          <li key={t.id}><button onClick={() => onSelect(t.id)} className={selectedId === t.id ? 'active' : ''} title={t.name}>
            <span className="swatch" style={{ background: t.color }}></span><span className="name">{t.name}</span><span className="count">{t.id === selectedId ? '—' : ''}</span>
          </button></li>
        ))}</ul>
      </div>
    </aside>
  );
}

export function SujetGrid({ sujets, themes, onEdit, onDelete }: { sujets: Sujet[]; themes: Theme[]; onEdit: (s: Sujet | null) => void; onDelete: (s: Sujet) => void }) {
  const themeById = new Map(themes.map(t => [t.id, t]));
  return (
    <div className="grid">{sujets.map(s => {
      const t = themeById.get(s.theme_id);
      return (
        <div key={s.id} className="card" style={{ '--accent': t?.color ?? '#324B6B' } as any}>
          <h3>{s.title}</h3>
          <p>{s.description || ''}</p>
          <div className="actions">
            <button className="icon-btn" title="Modifier" onClick={() => onEdit(s)}><svg viewBox="0 0 24 24"><path d="M4 20h4l4-16-4-4H4l4 16z" /></svg></button>
            <button className="icon-btn del" title="Supprimer" onClick={() => onDelete(s)}><svg viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" /></svg></button>
          </div>
        </div>
      );
    })}
    <button className="add-card" onClick={() => onEdit(null)}><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" /></svg>Nouveau sujet</button>
  </div>
  );
}
