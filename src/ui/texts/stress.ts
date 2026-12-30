import { choose } from '../../i18n/lang';

/** Worauf es in einem Auftrag ankommt: was zu tun ist, welche Zahl, wie oft, welches Gerät. Längeres steht vor Kürzerem. */
const DE = ['Turbo 3000', 'Triple 20', 'rotes Bull', 'rote Bull', 'nur gerade Zahlen', 'geraden Zahlen', 'ungeraden Zahlen', 'verschiedene Zahlen', 'dieselbe Zahl', 'Zahlen in Folge', 'Wirf', 'Triff', 'Gewinne', 'Beende', 'Hol', 'Spiele?', 'Checke', '\\d+(?:\\.\\d{3})*(?:-mal)?', '(?:ein|zwei|drei|vier|fünf|sechs|zehn|zwölf)mal', 'zwei|drei|vier|fünf|hundert', 'Triples?', 'Doppel', 'Bull', 'Primzahl', 'Keksklau', 'Blocksturz', 'Faustkönig', 'Automaten', 'Spielhalle'];
const EN = ['Turbo 3000', 'treble 20', 'red bull', 'only even numbers', 'even numbers', 'odd numbers', 'different numbers', 'same number', 'numbers in a row', 'prime number', 'Score', 'Hit', 'Win', 'Finish', 'Play', 'Throw', 'Check out', '\\d+(?:,\\d{3})*(?: times)?', '(?:two|three|four|five|six|twelve)(?: times)?', 'twice', 'once', 'hundred', 'trebles?', 'doubles?', 'bull', 'Cookie Heist', 'Block Drop', 'Fist King', 'machine', 'arcade'];

/** Nur ganze Wörter, sonst stünde mitten in „Holz“ etwas Fettes. */
const wordsOf = (list: readonly string[]): RegExp => new RegExp(`(?<![\\p{L}\\d])((?:${list.join('|')})(?![\\p{L}\\d]))`, 'giu');
export const STRESS = { de: wordsOf(DE), en: wordsOf(EN) };

/** Zerlegt einen Satz: An ungerader Stelle steht, was hervorgehoben wird. */
export const stressParts = (text: string, words = choose(STRESS.de, STRESS.en)): string[] => text.split(words);
