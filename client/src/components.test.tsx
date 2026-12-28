import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Highlight, plural } from './components';

const marks = (text: string, query: string) => {
  const { container } = render(<p><Highlight text={text} query={query} /></p>);
  expect(container.textContent).toBe(text);
  return [...container.querySelectorAll('mark')].map(m => m.textContent);
};

describe('Highlight', () => {
  it('surligne toutes les occurrences sans tenir compte de la casse', () => {
    expect(marks('Fable et fable', 'FABLE')).toEqual(['Fable', 'fable']);
  });
  it.each(['(', '*', '\\', '[', '?', '$'])('accepte le caractère spécial %s', c => {
    expect(marks(`a${c}b`, c)).toEqual([c]);
  });
  it('ne surligne rien sans recherche', () => {
    expect(marks('Fable', '')).toEqual([]);
  });
});

it('plural', () => {
  expect([0, 1, 2].map(n => plural(n, 'sujet'))).toEqual(['0 sujet', '1 sujet', '2 sujets']);
});
