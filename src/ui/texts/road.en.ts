import type { Text } from '../../i18n/lang';
import type { roadDe } from './road.de';
import type { Reward, Wear, WearKind } from '../../game/rpg/road';

type Names = { [K in WearKind]: Record<NonNullable<Wear[K]>, readonly [name: string, text: string]> };

const names: Names = {
  band: {
    leder: ['Lederband', 'Vom Flohmarkt, mit Tasche fürs Kleingeld: 3 Münzen mehr je Sieg'],
    schweiss: ['Schweißband', 'Frottee, der Streifen hat die Farbe deines Trikots'],
    mia: ['Freundschaftsband', 'Von Mia geknüpft, bunte Fäden verbinden deine drei Pfeile'],
    uhr: ['Taschenuhr am Band', 'Von Heinz, sie tickt hörbar, wenn du ausmachen kannst'],
    bruno: ['Nietenband', 'Aus Brunos Werkstatt, die Nieten klirren beim Jubeln'],
    rex: ['Glitzerarmband', 'Von Rex, gute Treffer glitzern'],
    wette: ['Wettband', 'Rot und Gold geflochten, Zeichen für drei gewonnene Wetten am Tresen']
  },
  sign: {
    daumen: ['Daumen hoch', 'Schlicht und herzlich'],
    victory: ['Victory', 'Zwei Finger für die Kamera'],
    eins: ['Nummer eins', 'Der Zeigefinger sagt alles'],
    rock: ['Rockhand', 'Laut, auch ohne Ton']
  },
  entrance: {
    gruss: ['Winken', 'Ein Gruß in die Runde'],
    spot: ['Licht aus, Spot an', 'Der Raum wird dunkel, dann gehört er dir'],
    neon: ['Neongewitter', 'Alle Lichter pulsieren zu deinem Auftritt'],
    verbeugung: ['Verbeugung', 'Ganz alte Schule'],
    konfetti: ['Konfettiregen', 'Feiern, bevor es losgeht']
  },
  glow: {
    minze: ['Minze', 'Treffer leuchten hellgrün'],
    rosa: ['Rosa', 'Treffer leuchten rosa'],
    eis: ['Eis', 'Treffer leuchten eisblau'],
    violett: ['Violett', 'Treffer leuchten violett'],
    feuer: ['Feuer', 'Treffer leuchten orange'],
    regenbogen: ['Regenbogen', 'Treffer leuchten in allen Farben'],
    bernstein: ['Bernstein', 'Treffer leuchten warm wie Malzbier'],
    polarlicht: ['Polarlicht', 'Treffer leuchten wie der Himmel im Norden'],
    mitternacht: ['Mitternacht', 'Treffer leuchten tiefblau']
  }
};

/** Was klingt oder etwas bringt. Alles andere sieht man nur. */
const NOTICED: Record<string, string> = { 'band-leder': 'Bringt Münzen', 'band-uhr': 'Kann man hören', 'band-bruno': 'Kann man hören', 'entrance-spot': 'Kann man hören', 'entrance-neon': 'Kann man hören' };

/** Texte zur Stufenleiste, zum Anlegen und zum Aufstieg. */
export const roadEn: Text<typeof roadDe> = {
  title: 'Dein Weg',
  kinds: { band: 'Armband', sign: 'Handzeichen', entrance: 'Auftritt', glow: 'Leuchtfarbe' } as Record<WearKind, string>,
  names,
  none: { band: 'Ohne', sign: 'Faust', entrance: 'Zurückhaltend', glow: 'Wie immer' } as Record<WearKind, string>,
  noneText: { band: 'Das Handgelenk bleibt frei', sign: 'Der Klassiker nach einem großen Wurf', entrance: 'Du nickst nur kurz in die Runde', glow: 'Je besser der Treffer, desto wärmer das Licht' } as Record<WearKind, string>,
  close: 'Fertig',
  locked: (how: string) => `${how}. Nur zur Ansicht`,
  worn: 'Das trägst du gerade',
  /** Woran man merkt, dass man es trägt. */
  noticed: (kind: WearKind, id: string | null): string | null => (id === null ? null : NOTICED[`${kind}-${id}`] ?? 'Nur fürs Auge'),
  textOf: (reward: Reward): string | null => (reward.kind === 'talent' || reward.kind === 'style' ? null : (names[reward.kind] as Record<string, readonly [string, string]>)[reward.id][1]),
  fromLevel: (level: number) => `Ab Stufe ${level}`,
  fromFame: (fame: number) => `Ab ${fame.toLocaleString('en-GB')} Ruhm`,
  fromGift: (from: string, have: number, wins: number) => `Geschenk von ${from} nach ${wins === 1 ? 'einem Sieg' : `${wins} Siegen`}, bisher ${have}`,
  next: (kind: string, name: string, level: number) => `${kind}: ${name} ab Stufe ${level}`,
  gift: (name: string, from: string, have: number, wins: number) => `${name}: ${from} schenkt es dir nach ${wins === 1 ? '1 Sieg' : `${wins} Siegen`}, bisher ${have}`,
  rewardOf: (reward: Reward): readonly [name: string, kind: string] =>
    reward.kind === 'talent' ? ['Talentpunkt', 'Für einen Bierdeckel'] : reward.kind === 'style' ? ['Spielstil', 'Wähl ihn bei Lotte'] : [(names[reward.kind] as Record<string, readonly [string, string]>)[reward.id][0], roadEn.kinds[reward.kind]],
  up: {
    kicker: 'Kalle schlägt die Glocke',
    title: (from: number, to: number) => (to - from > 1 ? `Stufe ${to}, gleich ${to - from} Stufen auf einmal!` : `Stufe ${to}!`),
    fresh: 'Neu für dich',
    since: 'Seit der letzten Feier',
    average: 'Schnitt',
    from: 'vorher',
    now: 'jetzt'
  }
};
