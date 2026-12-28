import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'

const API = 'http://localhost:3101/api/v1'
const data = {
  format: 'sujetsIAD', version: 1,
  themes: [
    { id: 'roman', name: 'Roman', description: 'En prose', color: '#324B6B' },
    { id: 'poesie', name: 'Poésie', description: '', color: '#0085CC' },
  ],
  sujets: [
    { id: 'incipit', themeId: 'roman', title: 'Incipit', description: 'Ouvrir un roman' },
    { id: 'sonnet', themeId: 'poesie', title: 'Sonnet', description: 'Forme fixe' },
  ],
}

test.beforeEach(async ({ page, request }) => {
  const res = await request.post(`${API}/import`, { data: { mode: 'remplacer', data } })
  expect(res.ok()).toBeTruthy()
  await page.goto('/')
  await expect(card(page, 'Incipit')).toBeVisible()
})

const card = (page: Page, title: string) => page.locator('article', { has: page.getByRole('heading', { name: title, exact: true }) })
const section = (page: Page, theme: string) => page.locator('section.theme-section', { has: page.getByRole('heading', { name: theme, exact: true }) })
const inSidebar = (page: Page, theme: string) => page.locator('aside li button', { hasText: theme })
const save = (page: Page) => page.getByRole('dialog').getByRole('button', { name: 'Enregistrer' }).click()
const importFile = async (page: Page, content: object, mode: string) => {
  await page.locator('input[type=file]').setInputFiles({ name: 'import.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(content)) })
  await page.getByRole('dialog').getByRole('button', { name: mode }).click()
  // Le dialogue ne se ferme qu'une fois l'import terminé (la notification peut dater de l'import précédent)
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.getByRole('status')).toContainText(`Import (${mode.toLowerCase()})`)
}

test('créer, modifier et supprimer un sujet', async ({ page }) => {
  page.on('dialog', d => d.accept())
  await page.getByRole('button', { name: 'Nouveau sujet' }).click()
  await page.getByLabel('Titre').fill('Essai')
  await page.getByRole('dialog').getByLabel('Thème').selectOption('Roman')
  await save(page)
  await expect(card(page, 'Essai')).toBeVisible()
  await page.reload()
  await card(page, 'Essai').getByRole('button', { name: 'Modifier' }).click()
  await page.getByLabel('Titre').fill('Essai revu')
  await save(page)
  await expect(card(page, 'Essai revu')).toBeVisible()
  await page.reload()
  await card(page, 'Essai revu').getByRole('button', { name: 'Supprimer' }).click()
  await expect(card(page, 'Essai revu')).toHaveCount(0)
  await page.reload()
  await expect(page.locator('article')).toHaveCount(2)
})

test('créer, modifier et supprimer un thème', async ({ page }) => {
  let message = ''
  page.on('dialog', d => { message = d.message(); return d.accept() })
  await page.locator('aside').getByRole('button', { name: 'Nouveau thème' }).click()
  await page.getByLabel('Nom du thème').fill('Théâtre')
  await save(page)
  await expect(inSidebar(page, 'Théâtre')).toHaveClass(/active/)
  await page.reload()
  await section(page, 'Théâtre').getByRole('button', { name: 'Modifier le thème' }).click()
  await page.getByLabel('Nom du thème').fill('Tragédie')
  await save(page)
  await expect(inSidebar(page, 'Tragédie')).toBeVisible()
  await section(page, 'Roman').getByRole('button', { name: 'Modifier le thème' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Supprimer' }).click()
  await expect(inSidebar(page, 'Roman')).toHaveCount(0)
  expect(message).toContain('ses 1 sujet(s)')
  await page.reload()
  await expect(card(page, 'Sonnet')).toBeVisible()
  await expect(card(page, 'Incipit')).toHaveCount(0)
})

test('glisser un sujet vers un thème de la colonne de gauche', async ({ page }) => {
  await card(page, 'Incipit').dragTo(inSidebar(page, 'Poésie'))
  await expect(page.getByRole('status')).toHaveText('Sujet déplacé vers « Poésie »')
  await page.reload()
  await expect(section(page, 'Poésie').locator('article')).toHaveCount(2)
})

test('importer en fusionnant met à jour et conserve le reste', async ({ page }) => {
  await importFile(page, {
    ...data, themes: [data.themes[0]],
    sujets: [{ ...data.sujets[0], title: 'Incipit revu' }, { id: 'neuf', themeId: 'roman', title: 'Neuf' }],
  }, 'Fusionner')
  await expect(page.locator('article h3')).toHaveText(['Sonnet', 'Incipit revu', 'Neuf'])
})

test('importer en remplaçant efface l’existant', async ({ page }) => {
  await importFile(page, { ...data, themes: [{ id: 'x', name: 'Seul' }], sujets: [] }, 'Remplacer')
  await expect(page.locator('aside li')).toHaveCount(2) // « Tous les thèmes » et « Seul »
  await expect(page.locator('article')).toHaveCount(0)
})

test('exporter puis réimporter redonne les mêmes données', async ({ page, request }) => {
  const state = async () => {
    const [themes, sujets] = await Promise.all(['themes', 'sujets'].map(async p => (await request.get(`${API}/${p}`)).json()))
    const strip = ({ created_at: _c, updated_at: _u, ...rest }: Record<string, unknown>) => rest
    return { themes: themes.map(strip), sujets: sujets.map(strip) }
  }
  const before = await state()
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Exporter' }).click()
  const exported = JSON.parse(readFileSync(await (await download).path(), 'utf8'))
  await importFile(page, { ...data, themes: [], sujets: [] }, 'Remplacer')
  await expect(page.getByRole('heading', { name: 'Aucun thème' })).toBeVisible()
  await importFile(page, exported, 'Remplacer')
  expect(await state()).toEqual(before)
})
