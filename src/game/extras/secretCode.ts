/** Die vier Spielertasten des Automaten. Dr. Frost verrät, was er mag: Kreise. */
const CODE = [3, 1, 4, 1] as const;

/** Freigeschalteter Pixel-Look, steht bei den übrigen Freischaltungen. */
export const PIXEL_LOOK = 'look:pixel';

/** Nimmt einen Tastendruck auf und vergisst, was zu lange her ist. */
export const press = (typed: readonly number[], key: number): number[] => [...typed, key].slice(-CODE.length);

export const isCode = (typed: readonly number[]): boolean => typed.length === CODE.length && CODE.every((key, i) => typed[i] === key);
