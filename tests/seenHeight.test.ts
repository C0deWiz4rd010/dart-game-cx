import { describe, expect, it } from 'vitest';
import { seenHeight } from '../src/ui/seenHeight';

const at = (page: number, seen: number, more: { scale?: number; typing?: boolean } = {}) => seenHeight({ page, seen, scale: 1, typing: false, ...more });

describe('sichtbare Höhe', () => {
  it('lässt die Seite in Ruhe, wenn alles zu sehen ist', () => {
    expect(at(780, 780)).toBeNull();
    expect(at(780, 779)).toBeNull();
    expect(at(780, 836)).toBeNull();
  });

  it('kürzt die Seite um die Leiste des Browsers', () => {
    expect(at(836, 780)).toBe(780);
    expect(at(836, 771.6)).toBe(771);
    // Uhr, Adresszeile und Tasten zusammen
    expect(at(360, 280)).toBe(280);
  });

  it('ändert nichts, solange getippt oder gezoomt wird', () => {
    expect(at(780, 420, { typing: true })).toBeUndefined();
    expect(at(780, 390, { scale: 2 })).toBeUndefined();
    expect(at(780, 420)).toBeUndefined();
  });
});
