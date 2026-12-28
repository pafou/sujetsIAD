import { useState } from 'react';
import type { Sujet, Theme } from './api';
import { accent, Highlight, plural } from './components';
import { IconDelete, IconEdit, IconPlus } from './icons';

export function ThemeSidebar({ themes, sujets, selectedId, dragging, onSelect, onAdd, onDropSujet }: {
  themes: Theme[]; sujets: Sujet[]; selectedId: string | null; dragging: boolean;
  onSelect: (id: string | null) => void; onAdd: () => void; onDropSujet: (themeId: string) => void;
}) {
  const [over, setOver] = useState<string | null>(null);
  return (
    <aside>
      <div className="panel">
        <div className="panel-title"><span>Thèmes</span><button className="icon-btn" title="Nouveau thème" aria-label="Nouveau thème" onClick={onAdd}><IconPlus /></button></div>
        <ul className="theme-list">
          <li><button className={selectedId === null ? 'active' : ''} onClick={() => onSelect(null)}>
            <span className="swatch" style={{ background: 'var(--grey-mid)' }} /><span className="name">Tous les thèmes</span><span className="count">{sujets.length}</span>
          </button></li>
          {themes.map(t => (
            <li key={t.id}><button
              className={[selectedId === t.id && 'active', dragging && over === t.id && 'drop-target'].filter(Boolean).join(' ')}
              title={t.name}
              onClick={() => onSelect(t.id)}
              onDragOver={e => { if (dragging) { e.preventDefault(); setOver(t.id); } }}
              onDragLeave={() => setOver(null)}
              onDrop={e => { if (dragging) { e.preventDefault(); setOver(null); onDropSujet(t.id); } }}
            >
              <span className="swatch" style={{ background: t.color }} /><span className="name">{t.name}</span><span className="count">{sujets.filter(s => s.theme_id === t.id).length}</span>
            </button></li>
          ))}
        </ul>
      </div>
    </aside>
  );
}

export function ThemeHead({ theme, count, onEdit }: { theme: Theme; count: number; onEdit: (t: Theme) => void }) {
  return (
    <div className="theme-head">
      <span className="bias" style={{ background: theme.color }} />
      <h2>{theme.name}</h2>
      <span className="meta">{plural(count, 'sujet')}</span>
      <button className="icon-btn" title="Modifier le thème" aria-label="Modifier le thème" onClick={() => onEdit(theme)}><IconEdit /></button>
    </div>
  );
}

export function ThemeSection({ theme, sujets, query, draggedId, onDrag, onDropSujet, onEditTheme, onAdd, onEdit, onDelete }: {
  theme: Theme; sujets: Sujet[]; query: string; draggedId: string | null;
  onDrag: (id: string | null) => void; onDropSujet: (themeId: string) => void; onEditTheme: (t: Theme) => void;
  onAdd: (themeId: string) => void; onEdit: (s: Sujet) => void; onDelete: (s: Sujet) => void;
}) {
  return (
    <section
      className="theme-section"
      onDragOver={e => { if (draggedId) e.preventDefault(); }}
      onDrop={e => { if (draggedId) { e.preventDefault(); onDropSujet(theme.id); } }}
    >
      <ThemeHead theme={theme} count={sujets.length} onEdit={onEditTheme} />
      {theme.description && <p className="theme-desc">{theme.description}</p>}
      <div className="grid">
        {sujets.map(s => (
          <article
            key={s.id}
            className={draggedId === s.id ? 'card dragging' : 'card'}
            style={accent(theme.color)}
            draggable
            onDragStart={e => { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', s.id); onDrag(s.id); }}
            onDragEnd={() => onDrag(null)}
            onDoubleClick={e => { if (!(e.target as HTMLElement).closest('button')) onEdit(s); }}
          >
            <h3><Highlight text={s.title} query={query} /></h3>
            {s.description ? <p><Highlight text={s.description} query={query} /></p> : <p className="empty">Pas de description</p>}
            <div className="actions">
              <button className="icon-btn" title="Modifier" aria-label="Modifier" onClick={() => onEdit(s)}><IconEdit /></button>
              <button className="icon-btn del" title="Supprimer" aria-label="Supprimer" onClick={() => onDelete(s)}><IconDelete /></button>
            </div>
          </article>
        ))}
        {!query && <button className="add-card" onClick={() => onAdd(theme.id)}><IconPlus />Ajouter un sujet</button>}
      </div>
    </section>
  );
}
