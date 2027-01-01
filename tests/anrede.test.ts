import { describe, expect, it } from 'vitest';
import { de as stringsDe } from '../src/ui/strings.de';
import { en as stringsEn } from '../src/ui/strings.en';
import { arcadeModesDe } from '../src/ui/texts/arcadeModes.de';
import { edartDe } from '../src/ui/texts/edart.de';
import { extrasDe } from '../src/ui/texts/extras.de';
import { extrasEn } from '../src/ui/texts/extras.en';
import { nightDe } from '../src/ui/texts/night.de';
import { playerCardDe } from '../src/ui/texts/playerCard.de';
import { playerCardEn } from '../src/ui/texts/playerCard.en';
import { softly } from '../src/ui/screens/goods';

/** Wer seinen Namen nicht ändert, heißt „Du“. Jeder Satz muss das vertragen. */
describe('Anrede ohne eigenen Namen', () => {
  it('beugt „Du“', () => {
    expect(edartDe.lead('Du')).toBe('Du führst');
    expect(edartDe.lead('Mia')).toBe('Mia führt');
    expect(arcadeModesDe.bite.bitten('Du', 20)).toBe('Dich gebissen! +20');
    expect(nightDe.bite.from('Du', 20)).toBe('20 von dir');
    expect(playerCardDe.open('Du')).toBe('Deine Spielerkarte');
    expect(playerCardEn.open('You')).toBe('Your player card');
  });

  it('beugt den Geist, unter dem Namen, den er im Spiel trägt', () => {
    const de = extrasDe.ghost.seat;
    const en = extrasEn.ghost.seat;
    expect(stringsDe.msg.matchWon(de)).toBe('Dein Geist gewinnt!');
    expect(stringsDe.msg.legWon(de)).toBe('Leg für deinen Geist');
    expect(stringsEn.msg.matchWon(en)).toBe('Your ghost wins!');
    expect(stringsEn.msg.legWon(en)).toBe('Leg to your ghost');
  });
});

describe('Weiche Trennstellen', () => {
  it('sitzen zwischen den Wortteilen', () => {
    expect(softly('Dampfhammer')).toBe('Dampf\u00adhammer');
    expect(softly('Steamhammer')).toBe('Steam\u00adhammer');
    expect(softly('Hammer')).toBe('Hammer');
  });
});
