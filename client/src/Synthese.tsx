import type { Sujet, Theme } from './api';
import { accent, Highlight, plural } from './components';
import { IconPrint } from './icons';
import { ThemeHead } from './lists';

export function Synthese({ groups, filterLabel, query, showDesc, onShowDesc, onEditTheme, onEditSujet }: {
  groups: { theme: Theme; sujets: Sujet[] }[]; filterLabel: string; query: string;
  showDesc: boolean; onShowDesc: (v: boolean) => void;
  onEditTheme: (t: Theme) => void; onEditSujet: (s: Sujet) => void;
}) {
  const total = groups.reduce((n, g) => n + g.sujets.length, 0);
  const today = new Date().toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
  return (
    <>
      <div className="pl-toolbar">
        <label className="chk"><input type="checkbox" checked={showDesc} onChange={e => onShowDesc(e.target.checked)} /> Afficher les descriptions</label>
        <button className="btn small" title="Imprimer la synthèse (A4 portrait)" onClick={() => window.print()}><IconPrint />Imprimer</button>
      </div>
      <div className="synthese">
        <div className="print-head">
          <span className="bias" />
          <div>
            <h1>Synthèse des sujets IAD</h1>
            <p>{[filterLabel, query && `Filtre : « ${query} »`, plural(total, 'sujet'), `Édité le ${today}`].filter(Boolean).join(' · ')}</p>
          </div>
        </div>
        {groups.map(({ theme, sujets }) => (
          <section key={theme.id} className="sy-theme" style={accent(theme.color)}>
            <ThemeHead theme={theme} count={sujets.length} onEdit={onEditTheme} />
            {showDesc && theme.description && <p className="theme-desc">{theme.description}</p>}
            {sujets.length === 0 ? <p className="sy-none">Aucun sujet dans ce thème.</p> : (
              <ul className="sy-list">{sujets.map(s => (
                <li key={s.id}>
                  <button className="sy-title" title="Modifier le sujet" onClick={() => onEditSujet(s)}><Highlight text={s.title} query={query} /></button>
                  {showDesc && s.description && <p className="sy-desc"><Highlight text={s.description} query={query} /></p>}
                </li>
              ))}</ul>
            )}
          </section>
        ))}
      </div>
    </>
  );
}
