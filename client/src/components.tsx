import type { CSSProperties } from 'react';

export const accent = (color: string) => ({ '--accent': color }) as CSSProperties;
export const plural = (n: number, word: string) => `${n} ${word}${n > 1 ? 's' : ''}`;

/** Texte avec les occurrences de la recherche surlignées. */
export function Highlight({ text, query }: { text: string; query: string }) {
  if (!query) return text;
  const re = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
  // Avec un groupe capturant, split place les occurrences aux indices impairs
  return text.split(re).map((part, i) => (i % 2 ? <mark key={i}>{part}</mark> : part));
}
