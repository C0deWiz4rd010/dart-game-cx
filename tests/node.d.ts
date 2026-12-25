// Nur was die Tests von Node brauchen. So kommt das Projekt ohne @types/node aus.
declare module 'node:fs' {
  export function readFileSync(path: string): Uint8Array<ArrayBuffer>;
  export function existsSync(path: string): boolean;
}
