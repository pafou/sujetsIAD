// API des tests de bout en bout (lancée par Playwright), sur une base de test vidée au démarrage.
import { prepareTestDb } from './testDb.js';

await prepareTestDb();
await import('../main.js');
