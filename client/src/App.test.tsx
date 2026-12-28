import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { API } from './api';
import App from './App';

const dates = { created_at: '', updated_at: '' };
const THEMES = [
  { id: 't1', name: 'Roman', description: '', color: '#324B6B', ...dates },
  { id: 't2', name: 'Poésie', description: '', color: '#0085CC', ...dates },
];
const SUJETS = [
  { id: 's1', theme_id: 't1', title: 'Incipit', description: 'Ouvrir un roman', ...dates },
  { id: 's2', theme_id: 't2', title: 'Sonnet', description: 'Forme fixe', ...dates },
];

// Le réseau est remplacé au niveau d'axios : les tests voient les requêtes telles qu'elles partent.
let themes: typeof THEMES, sujets: typeof SUJETS, down: boolean, failWrites: boolean;
let writes: { method: string; url: string; body: unknown }[];

beforeEach(() => {
  themes = THEMES; sujets = SUJETS; down = false; failWrites = false; writes = [];
  API.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
    const { method = 'get', url = '' } = config;
    if (method !== 'get') writes.push({ method, url, body: config.data ? JSON.parse(config.data) : undefined });
    if (down || (failWrites && method !== 'get')) throw new AxiosError('échec');
    const data = method !== 'get' ? { id: 'nouveau' } : url.endsWith('/themes') ? themes : sujets;
    return { data, status: 200, statusText: 'OK', headers: {}, config };
  };
});
afterEach(() => vi.restoreAllMocks());

const start = () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(<QueryClientProvider client={client}><App /></QueryClientProvider>);
  return userEvent.setup();
};
const card = async (title: string) => within((await screen.findByRole('heading', { name: title })).closest('article')!);
const dialog = () => within(screen.getByRole('dialog'));

describe('Sujets', () => {
  it('la création envoie themeId, le champ attendu par l’API', async () => {
    const user = start();
    await screen.findByText('Incipit');
    await user.click(screen.getByRole('button', { name: 'Nouveau sujet' }));
    await user.type(dialog().getByLabelText('Titre'), '  Nouveau  ');
    await user.type(dialog().getByLabelText('Description'), 'texte');
    await user.selectOptions(dialog().getByLabelText('Thème'), 'Poésie');
    await user.click(dialog().getByRole('button', { name: 'Enregistrer' }));
    await screen.findByText('Sujet ajouté');
    expect(writes).toEqual([{ method: 'post', url: '/api/v1/sujets', body: { themeId: 't2', title: 'Nouveau', description: 'texte' } }]);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('le dialogue de modification est prérempli avec le sujet choisi, à chaque ouverture', async () => {
    const user = start();
    for (const [title, desc, theme] of [['Incipit', 'Ouvrir un roman', 't1'], ['Sonnet', 'Forme fixe', 't2']]) {
      await user.click((await card(title)).getByRole('button', { name: 'Modifier' }));
      expect(dialog().getByLabelText<HTMLInputElement>('Titre').value).toBe(title);
      expect(dialog().getByLabelText<HTMLTextAreaElement>('Description').value).toBe(desc);
      expect(dialog().getByLabelText<HTMLSelectElement>('Thème').value).toBe(theme);
      await user.click(dialog().getByRole('button', { name: 'Annuler' }));
    }
    expect(writes).toEqual([]);
  });

  it.each(['', '   '])('un titre vide (« %s ») n’envoie rien', async title => {
    const user = start();
    await screen.findByText('Incipit');
    await user.click(screen.getByRole('button', { name: 'Nouveau sujet' }));
    if (title) await user.type(dialog().getByLabelText('Titre'), title);
    await user.click(dialog().getByRole('button', { name: 'Enregistrer' }));
    expect(writes).toEqual([]);
    expect(screen.getByRole('dialog')).toBeTruthy();
  });

  it('un échec d’enregistrement garde la saisie', async () => {
    failWrites = true;
    const user = start();
    await screen.findByText('Incipit');
    await user.click(screen.getByRole('button', { name: 'Nouveau sujet' }));
    await user.type(dialog().getByLabelText('Titre'), 'À garder');
    await user.click(dialog().getByRole('button', { name: 'Enregistrer' }));
    await screen.findByText(/Échec de l’opération/);
    expect(dialog().getByLabelText<HTMLInputElement>('Titre').value).toBe('À garder');
  });

  it('ne supprime qu’après confirmation', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    const user = start();
    const del = (await card('Incipit')).getByRole('button', { name: 'Supprimer' });
    await user.click(del);
    expect(writes).toEqual([]);
    confirm.mockReturnValue(true);
    await user.click(del);
    await screen.findByText('Sujet supprimé');
    expect(writes).toEqual([{ method: 'delete', url: '/api/v1/sujets/s1', body: undefined }]);
  });
});

describe('États de la page', () => {
  it('API arrêtée : message, puis « Réessayer » recharge les données', async () => {
    down = true;
    const user = start();
    await screen.findByText('Données indisponibles');
    down = false;
    await user.click(screen.getByRole('button', { name: 'Réessayer' }));
    expect(await screen.findByText('Incipit')).toBeTruthy();
  });

  it('base vide : propose de créer un thème', async () => {
    themes = []; sujets = [];
    const user = start();
    await user.click(await screen.findByRole('button', { name: 'Créer un thème' }));
    await waitFor(() => expect(dialog().getByLabelText('Nom du thème')).toBeTruthy());
  });
});
