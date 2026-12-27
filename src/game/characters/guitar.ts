import type { SoundId } from '../audio/synth';

/** Ein Anschlag der Luftgitarre: Bild im Clip „airGuitar“, Klang und Halbtöne über A. */
export interface Stroke {
  frame: number;
  sound: Extract<SoundId, 'strum' | 'chug' | 'strumEnd'>;
  tone: number;
}

/** Zeitpunkte wie in tools/characters/clips.py: Auf jedem Bild schlägt die Hand unten oder oben an, bei 76 geht die Faust hoch. */
export const RIFF: readonly Stroke[] = [
  { frame: 20, sound: 'strum', tone: 0 },
  { frame: 28, sound: 'chug', tone: 0 },
  { frame: 36, sound: 'strum', tone: 3 },
  { frame: 44, sound: 'strum', tone: 5 },
  { frame: 52, sound: 'chug', tone: 0 },
  { frame: 60, sound: 'strum', tone: -2 },
  { frame: 68, sound: 'strumEnd', tone: 0 }
];

/** Was zwischen zwei Bildern angeschlagen wurde. Nach einem Ruckler zählt nur der letzte Anschlag, sonst scheppern mehrere auf einmal. */
export const strokeBetween = (from: number, to: number): Stroke | null => RIFF.filter(({ frame }) => frame > from && frame <= to).pop() ?? null;

/** Verbindet die Figuren mit dem Ton. Ohne Zuhörer bleibt die Gitarre stumm. */
export const guitar: { tune: () => void; play: (stroke: Stroke) => void; mute: () => void } = { tune: () => undefined, play: () => undefined, mute: () => undefined };
