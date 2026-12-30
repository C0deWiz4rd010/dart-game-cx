import type { Text } from '../../i18n/lang';
import type { arcadeDe } from './arcade.de';
/** Texte der Spielhalle. */
export const arcadeEn: Text<typeof arcadeDe> = {
  level: (points: number) => `E-Dart, Schnitt ${points}`,
  guest: 'Hier wird mit Softdarts geworfen. Verlieren tut trotzdem weh.',
  welcome: ['Neu hier? Münzen links, Spaß rechts.', 'Willkommen in der Strike Zone. Finger vom Greifarm.'],
  sets: 'Pfeile ansehen',
  setsText: 'Sets kaufen und einpacken',
  training: 'Hier hat Lotte ihre Titel geübt. Dosen, Ballons und viel Geduld.',
  countUp: ['Count-Up', 'Acht Runden, jeder Punkt zählt'],
  warmUp: ['Einwerfen', 'Frei werfen, ohne Punkte'],
  scores: 'HIGHSCORES',
  game: 'Count-Up',
  rank: (place: number, points: number) => (place === 1 ? `Platz 1 mit ${points} Punkten. Lotte tut so, als wäre es ihr egal.` : `Du stehst auf Platz ${place} mit ${points} Punkten.`),
  unranked: 'Spiel eine Runde Count-Up, dann steht dein Name auf der Tafel.'
} as const;
