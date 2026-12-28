import { useState } from 'react';
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { themesApi, sujetsApi, type Theme, type Sujet } from './api';
import { ThemeSidebar, SujetGrid } from './components';
import { ThemeDialog } from './ThemeDialog';
import { SujetDialog } from './SujetDialog';

export default function App() {
  const qc = useQueryClient();
  const [viewTheme, setViewTheme] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [openTheme, setOpenTheme] = useState(false);
  const [openSujet, setOpenSujet] = useState(false);
  const [editingTheme, setEditingTheme] = useState<Theme | null>(null);
  const [editingSujet, setEditingSujet] = useState<Sujet | null>(null);

  const { data: themes = [] } = useQuery({ queryKey: ['themes'], queryFn: themesApi.list });
  const sujetsQuery = useQuery({ queryKey: ['sujets', viewTheme, query], queryFn: () => sujetsApi.list({ themeId: viewTheme ?? undefined, q: query || undefined }) });
  const { data: sujets = [] } = sujetsQuery;

  const deleteSujetMut = useMutation({ mutationFn: sujetsApi.remove, onSuccess: () => { qc.invalidateQueries({ queryKey: ['sujets'] }); } });

  if (themes.length === 0 && sujets.length === 0) {
    return <div className="empty-state"><h2>Chargement…</h2></div>;
  }

  const filteredThemes = themes.filter(t => viewTheme ? t.id === viewTheme : true);

  return (
    <>
      <header>
        <div className="header-inner">
          <div className="brand"><div className="brand-mark" aria-hidden="true"></div><div className="brand-text"><span className="t1">Sujets IAD</span><span className="t2">Gestion des sujets par thème</span></div></div>
          <nav style={{ marginLeft: 'auto', display: 'flex', gap: 4 }}><button className="btn ghost small" onClick={() => { setViewTheme(null); setQuery(''); }}>Tous les thèmes</button></nav>
          <div className="header-actions">
            <div className="search"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7" /><path d="M21 21l-4.5-4.5" /></svg><input type="search" placeholder="Rechercher un sujet…" defaultValue={query} onChange={e => setQuery(e.target.value)} /></div>
            <button className="btn" onClick={() => { setOpenSujet(true); setEditingSujet(null); }}>Nouveau sujet</button>
            <button className="btn ghost" onClick={() => { setOpenTheme(true); setEditingTheme(null); }}>Nouveau thème</button>
          </div>
        </div>
      </header>
      <section className="hero"><div className="hero-inner"><h1><strong>Sujets</strong> par thème</h1><p>Organisez, décrivez et classez vos sujets.</p><div className="stats"><div className="stat"><div className="n">{themes.length}</div><div className="l">Thèmes</div></div><div className="stat"><div className="n">{sujets.length}</div><div className="l">Sujets</div></div></div></div></section>
      <div className="layout">
        <ThemeSidebar themes={themes} selectedId={viewTheme} onSelect={setViewTheme} onAdd={() => { setOpenTheme(true); setEditingTheme(null); }} />
        <main>
          <div className="toolbar"></div>
          <div id="content">
            {filteredThemes.map(t => {
              const ts = sujets.filter((s: Sujet) => s.theme_id === t.id);
              return (
                <div key={t.id} className="theme-section">
                  <div className="theme-head"><span className="bias" style={{ background: t.color }}></span><h2>{t.name}</h2></div>
                  {t.description && <p className="theme-desc">{t.description}</p>}
                  <SujetGrid sujets={ts} themes={themes} onEdit={(s: Sujet | null) => { setOpenSujet(true); setEditingSujet(s); }} onDelete={(s: Sujet) => { if (window.confirm('Supprimer ce sujet ?')) deleteSujetMut.mutate(s.id); }} />
                </div>
              );
            })}
            {filteredThemes.length === 0 && <div className="empty-state"><h2>Aucun thème</h2><p>Créez un thème pour commencer.</p></div>}
          </div>
        </main>
      </div>
      <ThemeDialog open={openTheme} theme={editingTheme} onClose={() => { setOpenTheme(false); setEditingTheme(null); }} onSave={() => { setViewTheme(null); }} />
      <SujetDialog open={openSujet} sujet={editingSujet} themes={themes} onClose={() => { setOpenSujet(false); setEditingSujet(null); }} onSave={() => { setViewTheme(null); }} />
    </>
  );
}
