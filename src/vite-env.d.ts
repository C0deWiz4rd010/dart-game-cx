/// <reference types="vite/client" />

interface Window {
  /** Aus `index.html`: zeigt statt des Ladebalkens einen Fehler mit „Erneut versuchen“. */
  ladefehler(text?: string): void;
}
