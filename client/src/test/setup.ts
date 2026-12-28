import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';

// jsdom n'implémente pas l'ouverture modale de <dialog>
HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) { this.open = true; };

// Node 25 expose un localStorage inutilisable qui masque celui de jsdom : on en fournit un en mémoire.
beforeEach(() => {
  const items = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => items.get(k) ?? null,
    setItem: (k: string, v: string) => { items.set(k, v); },
  });
});

afterEach(cleanup);
