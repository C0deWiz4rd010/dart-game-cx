interface NativeBridge {
  isNativePlatform?: () => boolean;
}

/** In der Android-App läuft dasselbe Spiel ohne alles, was nur im Browser Sinn ergibt. */
export const isNativeApp = (): boolean => (globalThis as { Capacitor?: NativeBridge }).Capacitor?.isNativePlatform?.() === true;
