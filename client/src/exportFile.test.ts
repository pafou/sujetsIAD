import { afterEach, describe, expect, it, vi } from 'vitest';
import exemple from '../../exemple-litterature.json?raw';
import { downloadExport, parseExport } from './exportFile';

const theme = { id: 't1', name: 'T', description: 'd', color: '#0085CC' };
const file = (over: object) => JSON.stringify({ format: 'sujetsIAD', version: 1, themes: [theme], sujets: [], ...over });

describe('parseExport', () => {
  it('lit le fichier d’exemple et compte les jalons ignorés', () => {
    const { data, jalons } = parseExport(exemple);
    expect(data.themes).toHaveLength(11);
    expect(data.sujets).toHaveLength(32);
    expect(jalons).toBe(12);
    expect(data.sujets[0]).not.toHaveProperty('jalons');
  });

  it.each([
    ['texte non JSON', 'bonjour'],
    ['null', 'null'],
    ['autre format', file({ format: 'autre' })],
    ['sans sujets', JSON.stringify({ themes: [] })],
  ])('refuse : %s', (_label, text) => {
    expect(() => parseExport(text)).toThrow();
  });

  it('écarte les sujets dont le thème est absent du fichier', () => {
    const { data } = parseExport(file({ sujets: [{ id: 'a', themeId: 't1', title: 'A' }, { id: 'b', themeId: 'zz', title: 'B' }] }));
    expect(data.sujets.map(s => s.title)).toEqual(['A']);
  });

  it('remplace les valeurs manquantes ou invalides', () => {
    const { data } = parseExport(file({ themes: [{ id: 't1', name: '  ', color: 'rouge' }], sujets: [{ themeId: 't1' }] }));
    expect(data.themes[0]).toEqual({ id: 't1', name: 'Sans nom', description: '', color: '#324B6B' });
    expect(data.sujets[0]).toMatchObject({ title: 'Sans titre', description: '' });
    expect(data.sujets[0].id).toBeTruthy();
  });
});

describe('downloadExport', () => {
  afterEach(() => vi.restoreAllMocks());

  it('produit un fichier daté, au format d’origine et relisible', async () => {
    let blob: Blob | undefined;
    let name = '';
    URL.createObjectURL = vi.fn(b => { blob = b as Blob; return 'blob:x'; });
    URL.revokeObjectURL = vi.fn();
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) { name = this.download; });
    const dates = { created_at: '', updated_at: '' };
    downloadExport([{ ...theme, ...dates }], [{ id: 's1', theme_id: 't1', title: 'S', description: null, ...dates }]);

    expect(name).toMatch(/^sujetsIAD-\d{4}-\d\d-\d\d_\d{4}\.json$/);
    const text = await new Promise<string>(resolve => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result));
      r.readAsText(blob!);
    });
    const sujet = { id: 's1', themeId: 't1', title: 'S', description: '' };
    expect(JSON.parse(text)).toMatchObject({ format: 'sujetsIAD', version: 1 });
    expect(JSON.parse(text).sujets).toEqual([sujet]);
    expect(parseExport(text).data).toMatchObject({ themes: [theme], sujets: [sujet] });
  });
});
