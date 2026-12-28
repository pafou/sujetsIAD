import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Base dédiée (créée au besoin) : les tests vident les tables.
    env: { DATABASE_URL: process.env.TEST_DATABASE_URL || 'postgresql://localhost:5432/sujetsiad_test' },
    fileParallelism: false, // les fichiers partagent la base de test
    include: ['src/**/*.test.ts'],
    exclude: ['dist/**', 'node_modules/**'],
  },
});
