// Nur was die Tests von Node brauchen. So kommt das Projekt ohne @types/node aus.
declare module 'node:fs' {
  export function readFileSync(path: string): Uint8Array<ArrayBuffer>;
  export function readdirSync(path: string): string[];
  export function existsSync(path: string): boolean;
}

declare const process: { env: Record<string, string | undefined> };
