import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { importApi, sujetsApi, themesApi, type ImportMode, type Sujet, type SujetInput, type Theme, type ThemeInput } from './api';
import { downloadExport, parseExport } from './exportFile';
import { IconExport, IconImport, IconPlus, IconSearch, IconSujets, IconSynthese } from './icons';
import { ImportDialog, type PendingImport } from './ImportDialog';
import { ThemeSection, ThemeSidebar } from './lists';
import { SujetDialog } from './SujetDialog';
import { Synthese } from './Synthese';
import { ThemeDialog } from './ThemeDialog';

type View = 'sujets' | 'synthese';
type Dialog =
  | { kind: 'theme'; theme: Theme | null }
  | { kind: 'sujet'; sujet: Sujet | null; themeId: string }
  | { kind: 'import'; pending: PendingImport };

// Préférences d'affichage propres au navigateur
const PREFS_KEY = 'sujetsIAD.client.prefs';
function loadPrefs(): { view: View; showDesc: boolean } {
  try {
    const p = JSON.parse(localStorage.getItem(PREFS_KEY) || '{}');
    return { view: p.view === 'synthese' ? 'synthese' : 'sujets', showDesc: p.showDesc !== false };
  } catch { return { view: 'sujets', showDesc: true }; }
}

export default function App() {
  const qc = useQueryClient();
  const [prefs, setPrefs] = useState(loadPrefs);
  const [selected, setSelected] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [toast, setToast] = useState({ text: '', show: false });
  const toastTimer = useRef<number | undefined>(undefined);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch { /* stockage indisponible */ }
  }, [prefs]);

  const notify = (text: string) => {
    setToast({ text, show: true });
    clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(t => ({ ...t, show: false })), 2400);
  };

  const themesQuery = useQuery({ queryKey: ['themes'], queryFn: themesApi.list });
  const sujetsQuery = useQuery({ queryKey: ['sujets'], queryFn: sujetsApi.list });
  const themes = themesQuery.data ?? [];
  const sujets = sujetsQuery.data ?? [];
  const ready = themesQuery.isSuccess && sujetsQuery.isSuccess;

  // Toutes les écritures passent ici : rechargement, fermeture du dialogue, notification
  const mutation = useMutation({
    mutationFn: async (run: () => Promise<string>) => {
      const message = await run();
      await Promise.all([qc.invalidateQueries({ queryKey: ['themes'] }), qc.invalidateQueries({ queryKey: ['sujets'] })]);
      return message;
    },
    onSuccess: message => { setDialog(null); notify(message); },
    onError: () => notify('Échec de l’opération : rien n’a été enregistré.'),
  });
  const busy = mutation.isPending;

  const saveTheme = (theme: Theme | null, body: ThemeInput) => mutation.mutate(async () => {
    if (theme) { await themesApi.update(theme.id, body); return 'Thème modifié'; }
    setSelected((await themesApi.create(body)).id);
    return 'Thème créé';
  });
  const deleteTheme = (t: Theme) => {
    const n = sujets.filter(s => s.theme_id === t.id).length;
    if (!window.confirm(n ? `Supprimer le thème « ${t.name} » et ses ${n} sujet(s) ?` : `Supprimer le thème « ${t.name} » ?`)) return;
    mutation.mutate(async () => { await themesApi.remove(t.id); return 'Thème supprimé'; });
  };
  const saveSujet = (sujet: Sujet | null, body: SujetInput) => mutation.mutate(async () => {
    if (sujet) { await sujetsApi.update(sujet.id, body); return 'Sujet modifié'; }
    await sujetsApi.create(body);
    return 'Sujet ajouté';
  });
  const deleteSujet = (s: Sujet) => {
    if (!window.confirm(`Supprimer le sujet « ${s.title} » ?`)) return;
    mutation.mutate(async () => { await sujetsApi.remove(s.id); return 'Sujet supprimé'; });
  };
  const moveDragged = (themeId: string) => {
    const s = sujets.find(x => x.id === draggedId);
    setDraggedId(null);
    if (!s || s.theme_id === themeId) return;
    mutation.mutate(async () => {
      await sujetsApi.update(s.id, { themeId });
      return `Sujet déplacé vers « ${themes.find(t => t.id === themeId)?.name} »`;
    });
  };
  const runImport = (pending: PendingImport, mode: ImportMode) => mutation.mutate(async () => {
    const r = await importApi(mode, pending.data);
    setSelected(null);
    return `Import (${mode}) : ${r.themes} thème(s), ${r.sujets} sujet(s)`;
  });

  const chooseFile = async (file: File | undefined) => {
    if (!file || !ready) return;
    try {
      setDialog({ kind: 'import', pending: { fileName: file.name, ...parseExport(await file.text()) } });
    } catch {
      notify('Fichier invalide : JSON exporté depuis Sujets IAD attendu.');
    }
  };

  const current = themes.find(t => t.id === selected) ?? null;
  const query = search.trim();
  const q = query.toLowerCase();
  const groups = (current ? [current] : themes)
    .map(theme => ({
      theme,
      sujets: sujets.filter(s => s.theme_id === theme.id
        && (!q || s.title.toLowerCase().includes(q) || (s.description ?? '').toLowerCase().includes(q))),
    }))
    .filter(g => !q || g.sujets.length > 0);

  const openTheme = (theme: Theme | null) => setDialog({ kind: 'theme', theme });
  const openSujet = (sujet: Sujet | null, themeId?: string) => {
    if (!themes.length) { openTheme(null); notify('Créez d’abord un thème.'); return; }
    setDialog({ kind: 'sujet', sujet, themeId: themeId ?? current?.id ?? themes[0].id });
  };

  const content = () => {
    if (themesQuery.isError || sujetsQuery.isError) {
      return <div className="empty-state"><h2>Données indisponibles</h2><p>L’API ne répond pas. Vérifiez que le serveur est démarré.</p>
        <button className="btn" onClick={() => { themesQuery.refetch(); sujetsQuery.refetch(); }}>Réessayer</button></div>;
    }
    if (!ready) return <div className="empty-state"><h2>Chargement…</h2></div>;
    if (!themes.length) {
      return <div className="empty-state"><h2>Aucun thème</h2><p>Commencez par créer un thème pour y regrouper vos sujets.</p>
        <button className="btn" onClick={() => openTheme(null)}><IconPlus />Créer un thème</button></div>;
    }
    if (!groups.length) return <div className="empty-state"><h2>Aucun résultat</h2><p>Aucun sujet ne correspond à « {query} ».</p></div>;
    if (prefs.view === 'synthese') {
      return <Synthese groups={groups} query={query} filterLabel={current ? `Thème : ${current.name}` : 'Tous les thèmes'}
        showDesc={prefs.showDesc} onShowDesc={showDesc => setPrefs(p => ({ ...p, showDesc }))}
        onEditTheme={openTheme} onEditSujet={openSujet} />;
    }
    return groups.map(g => (
      <ThemeSection key={g.theme.id} theme={g.theme} sujets={g.sujets} query={query}
        draggedId={draggedId} onDrag={setDraggedId} onDropSujet={moveDragged}
        onEditTheme={openTheme} onAdd={id => openSujet(null, id)} onEdit={openSujet} onDelete={deleteSujet} />
    ));
  };

  const navButton = (view: View, label: string, icon: React.ReactNode) => (
    <button className={prefs.view === view ? 'active' : ''} aria-current={prefs.view === view ? 'page' : undefined}
      onClick={() => setPrefs(p => ({ ...p, view }))}>{icon}{label}</button>
  );

  return (
    <div
      onDragOver={e => { if (!draggedId && e.dataTransfer.types.includes('Files')) e.preventDefault(); }}
      onDrop={e => { if (!draggedId && e.dataTransfer.files.length) { e.preventDefault(); chooseFile(e.dataTransfer.files[0]); } }}
    >
      <header>
        <div className="header-inner">
          <div className="brand">
            <div className="brand-mark" aria-hidden="true" />
            <div className="brand-text"><span className="t1">Sujets IAD</span><span className="t2">Gestion des sujets par thème</span></div>
          </div>
          <nav className="main-nav" aria-label="Menu principal">
            {navButton('sujets', 'Sujets', <IconSujets />)}
            {navButton('synthese', 'Synthèse', <IconSynthese />)}
          </nav>
          <div className="header-actions">
            <button className="btn ghost small" title="Importer un fichier JSON" disabled={!ready} onClick={() => fileInput.current?.click()}><IconImport />Importer</button>
            <button className="btn ghost small" title="Exporter en JSON" disabled={!ready} onClick={() => {
              downloadExport(themes, sujets);
              notify(`Export effectué : ${themes.length} thème(s), ${sujets.length} sujet(s)`);
            }}><IconExport />Exporter</button>
            <input ref={fileInput} type="file" accept="application/json,.json" hidden
              onChange={e => { const file = e.target.files?.[0]; chooseFile(file); e.target.value = ''; }} />
          </div>
        </div>
      </header>

      <section className="hero">
        <div className="hero-inner">
          <h1><strong>Sujets</strong> par thème</h1>
          <p>Organisez, décrivez et classez vos sujets.</p>
          <div className="stats">
            <div className="stat"><div className="n">{themes.length}</div><div className="l">Thèmes</div></div>
            <div className="stat"><div className="n">{sujets.length}</div><div className="l">Sujets</div></div>
          </div>
        </div>
      </section>

      <div className="layout">
        <ThemeSidebar themes={themes} sujets={sujets} selectedId={current?.id ?? null} dragging={draggedId !== null}
          onSelect={setSelected} onAdd={() => openTheme(null)} onDropSujet={moveDragged} />
        <main>
          <div className="toolbar">
            <div className="search">
              <IconSearch />
              <input type="search" value={search} onChange={e => setSearch(e.target.value)} aria-label="Rechercher"
                placeholder={prefs.view === 'synthese' ? 'Filtrer la synthèse…' : 'Rechercher un sujet (titre ou description)…'} />
            </div>
            <button className="btn" disabled={!ready} onClick={() => openSujet(null)}><IconPlus />Nouveau sujet</button>
          </div>
          {content()}
        </main>
      </div>

      <footer>Sujets IAD</footer>

      {dialog?.kind === 'theme' && <ThemeDialog theme={dialog.theme} themes={themes} busy={busy}
        onClose={() => setDialog(null)} onSave={body => saveTheme(dialog.theme, body)} onDelete={deleteTheme} />}
      {dialog?.kind === 'sujet' && <SujetDialog sujet={dialog.sujet} defaultThemeId={dialog.themeId} themes={themes} busy={busy}
        onClose={() => setDialog(null)} onSave={body => saveSujet(dialog.sujet, body)} onDelete={deleteSujet} />}
      {dialog?.kind === 'import' && <ImportDialog pending={dialog.pending} nbThemes={themes.length} nbSujets={sujets.length} busy={busy}
        onClose={() => setDialog(null)} onImport={mode => runImport(dialog.pending, mode)} />}

      <div className={toast.show ? 'toast show' : 'toast'} role="status" aria-live="polite">{toast.text}</div>
    </div>
  );
}
