import { parseAlbum, type AlbumState } from '../album/state';
import { AVATAR_COUNTS } from '../characters/avatar';
import { OWN_POSTURES, type OwnPosture } from '../characters/posture';
import { parseUnseen, type Honoured } from '../album/award';
import { parseCoasters, type CoasterState } from '../album/coasters';
import { parseHonour, type Honour } from '../album/medals';
import { parseChronicle, type Chronicle } from '../career/chronicle';
import { parseFeud, type FeudState } from '../career/feud';
import { isOpponent } from '../career/ladder';
import { parseSides, type SideBook } from '../tale/sides';
import { parseTale, type TaleState } from '../tale/tale';
import { parseSeason } from '../career/season';
import { parseFieldBook, type FieldBook } from '../career/fieldStats';
import { parseGrouping, type Grouping } from '../career/grouping';
import type { FinishLight } from '../flow/finishMarks';
import { parseArcade, type ArcadeState } from '../arcade/purse';
import { parsePub, type PubState } from '../bar/pub';
import { parseHouse, type HouseId } from '../career/house';
import { parsePress, type PressState } from '../career/press';
import { parseBestThrow, type BestThrow } from '../extras/bestThrow';
import { parseErrands, type ErrandState } from '../extras/errands';
import { parseGoals, type GoalState } from '../extras/goals';
import { parseBets, type BetState } from '../extras/bet';
import { parseGhosts, type Ghost } from '../extras/ghosts';
import { parseWeekly, type WeeklyState } from '../extras/weekly';
import { parseRpg, type RpgState } from '../rpg/state';
import { DART_SETS } from '../darts/catalogue';
import { parseSetStats, type SetStats } from '../darts/setStats';
import { CALLERS, CALLER_DEFAULT, CALLER_GAIN, type CallerSettings } from '../audio/caller';
import { ASSIST_IDS, type AssistId } from '../throw/assist';
import type { AssistRun } from '../throw/assistAdvice';
import { BARREL_TYPES } from '../throw/dartStats';
import type { InputKind } from '../throw/timing';
import { parseChoice, type SetupChoice } from './setupChoice';
import { namesText, profileName } from '../../ui/texts/names';

export type Handedness = 'left' | 'right';
export type QualitySetting = 'auto' | 'low' | 'medium' | 'high';
export type MotionSetting = 'system' | 'on' | 'off';

export interface DartLoadout {
  name: string;
  /** Set aus `darts/catalogue.ts` oder ein früherer Barrel-Typ, beides versteht `dartSetById`. */
  barrelId: string;
  /** Ab hier: Baukasten vor den Sets. Das Aussehen kommt jetzt ganz vom Set, alte Angaben bleiben nur erhalten. */
  tipShape: 'classic' | 'needle' | 'grip';
  flightShape: 'kite' | 'slim' | 'delta';
  gripPattern: 'ring' | 'spiral' | 'knurl';
  flightPattern: 'solid' | 'stripe' | 'pulse';
  colors: { tip: string; barrel: string; shaft: string; flight: string };
}

export interface AvatarConfig {
  version: 1;
  head: number;
  hair: number;
  outfit: number;
  accessory: number | null;
  colors: { skin: string; hair: string; top: string; bottom: string; accent: string };
  logo: string | null;
}

export interface PlayerProfile {
  name: string;
  handedness: Handedness;
  assist: AssistId;
  /** Letzte Zeitfehler je Eingabeart, Grundlage der Kalibrierung. */
  timingErrorsMs: Record<InputKind, number[]>;
  dart: DartLoadout;
  avatar: AvatarConfig | null;
  /** Jubel nach einem Sieg, `null` ist die Siegerfaust. Fehlt in älteren Ständen. */
  gesture?: string | null;
  /** Haltung der eigenen Figur, ohne Angabe steht sie wie gebaut. */
  posture?: OwnPosture;
}

export interface SettingsV2 {
  sound: boolean;
  /** Leisten des Geräts ausblenden. Ohne Angabe am Handy an, am Rechner aus. */
  fullscreen?: boolean;
  /** Fehlt in älteren Ständen, dann ist sie an. */
  music: boolean;
  vibration: boolean;
  quality: QualitySetting;
  aimGain: number;
  reducedMotion: MotionSetting;
  palette: 'classic' | 'colorblind';
  /** Einmal drücken zum Ausholen, noch einmal zum Werfen. */
  pressToThrow: boolean;
  /** Umsehen in den Räumen, siehe `LookTaste`. Fehlt in älteren Ständen. */
  flipX?: boolean;
  flipY?: boolean;
  lookSpeed?: number;
  /** Meistersterne neben den Zahlen der Scheibe. Fehlt, solange sie an sind. */
  stars?: false;
  /** Leuchtende Felder beim Checkout. Fehlt, solange alle leuchten. */
  finish?: Exclude<FinishLight, 'all'>;
  /** Druck bei großen Matches. Fehlt, solange er an ist. */
  pressure?: false;
  /** Ansager bei Stadt- und Kronenmeisterschaft. Fehlt, bis man das erste Mal gefragt wurde. */
  caller?: CallerSettings;
  /** Beim Zielen rückt die Kamera näher. Fehlt, solange sie das tut. */
  holdZoom?: false;
  /** Grobe Pixel am Automaten, erst nach dem Geheimcode. Fehlt in älteren Ständen. */
  pixels?: boolean;
}

export interface LifetimeStats {
  darts: number;
  points: number;
  legsWon: number;
  legsLost: number;
  checkoutDarts: number;
  checkouts: number;
  count180: number;
  highestVisit: number;
  highestCheckout: number;
  busts: number;
  bounces: number;
  perMode: Record<string, { played: number; won: number }>;
}

export interface CupState {
  /** Fehlt bei der Stadtmeisterschaft, auch in älteren Ständen. Die Kronenmeisterschaft hat 16 Plätze statt acht. */
  kind?: 'krone';
  seed: number;
  round: number;
  slots: string[];
  results: { round: number; a: string; b: string; winner: string; legs: [number, number] }[];
  status: 'running' | 'won' | 'lost';
}

/** Eine Saison der Kneipenliga, siehe `career/season.ts`. Alles andere folgt aus diesen Zahlen. */
export interface SeasonState {
  seed: number;
  /** Die wievielte Saison, ab 0. Danach richtet sich ihre Besonderheit. */
  no: number;
  /** Kreisliga, Bezirksliga, Oberliga. */
  division: 0 | 1 | 2;
  /** So viel stärker sind alle durch die eigenen Titel, festgelegt am Saisonstart. */
  grown: number;
  /** Eigene Legs und die des Gegners je Spieltag. */
  results: [number, number][];
  /** Meistertitel je Klasse. */
  titles: [number, number, number];
  fame: number;
  /** Mit Leuten von auswärts gelost. Fehlt bei Saisons aus früheren Fassungen, damit deren Spielplan bleibt. */
  away?: true;
}

export interface CareerState {
  tier: 'kneipe' | 'verein' | 'stadt';
  beaten: Record<string, number>;
  /** Siege in der Leiter, sobald sie sich von `beaten` unterscheiden. Turniersiege stehen nur dort. */
  ladder?: Record<string, number>;
  met: Record<string, number>;
  cup: CupState | null;
  cupsWon: number;
  /** Gewonnene Kronenmeisterschaften. Fehlt bis zur ersten. */
  crownsWon?: number;
  seedCounter: number;
  /** Siege in der Arcade-Liga je Schritt aus `career/league.ts`. Fehlt in älteren Ständen. */
  league?: Record<string, number>;
  /** Kneipenliga. Fehlt, bis die erste Saison beginnt. */
  season?: SeasonState;
  /** Knappe Ligaspiele, laufende Serie und offener Einsatz mit dem Erzrivalen, siehe `career/feud.ts`. */
  feud?: FeudState;
  /** Die Geschichte „Rettet den Pfeil“, siehe `tale/tale.ts`. Fehlt, bis die erste Szene gespielt ist. */
  tale?: TaleState;
  /** Die kleinen Geschichten der Stammgäste, siehe `tale/sides.ts`. */
  sides?: SideBook;
}

export interface LegLog {
  day: string;
  mode: string;
  assist: AssistId;
  opponent: string | null;
  offset: number;
  darts: number;
  points: number;
  won: boolean;
}

export const GUEST_IDS = ['guest', 'guest2', 'guest3'] as const;
export type ProfileId = 'owner' | (typeof GUEST_IDS)[number];

/** Orte mit einer kurzen Einführung beim ersten Besuch. */
export const TIP_IDS = ['automat', 'werkbank', 'training', 'sterne', 'puls'] as const;
export type TipId = (typeof TIP_IDS)[number];

export interface SaveV2 {
  version: 2;
  revision: number;
  updatedAt: string;
  settings: SettingsV2;
  /** 1 = kennt nur die alte Steuerung, 2 = kennt Zielen, Halten, Loslassen. */
  tutorialVersion: 0 | 1 | 2;
  owner: PlayerProfile;
  guest: PlayerProfile;
  /** Dritter und vierter Mitspieler. Ältere Stände bekommen sie beim Laden dazu. */
  guest2: PlayerProfile;
  guest3: PlayerProfile;
  /** Wenigste Darts je Format, z. B. `x01:501:double`. */
  bests: Record<string, number | null>;
  stats: LifetimeStats;
  /** Je Dart-Set, Schlüssel ist dessen Kennung. Fehlt in älteren Ständen. */
  setStats?: Record<string, SetStats>;
  career: CareerState;
  wallet: { coins: number; unlocked: string[] };
  daily: { day: string; goalId: string; progress: number; done: boolean; swapped?: boolean } | null;
  achievements: Record<string, string>;
  tuningLog: LegLog[];
  /** Stufen, Training, Talente und Ausbau der Sets, siehe `rpg/state.ts`. Fehlt in älteren Ständen. */
  rpg?: RpgState;
  /** Bilanz gegen jede Figur, siehe `album/state.ts`. Fehlt in älteren Ständen. */
  album?: AlbumState;
  /** Angesteckte Orden und Titel. Fehlt in älteren Ständen. */
  honour?: Honour;
  /** Gesammelte Bierdeckel. Fehlt in älteren Ständen. */
  coasters?: CoasterState;
  /** Verdient, aber noch nicht feierlich überreicht. */
  unseen?: Honoured[];
  /** Zuletzt gefeierter Rang im Ruhm. */
  famed?: number;
  /** Einführungen, die schon weggetippt sind. */
  tips?: TipId[];
  /** Waren, die man im Laden schon gesehen hat. Fehlt vor dem ersten Besuch. */
  shopSeen?: string[];
  /** Im Laden Gekauftes gleich benutzen. */
  wearBought?: true;
  /** Woran die Ergebniskarte merkt, dass eine andere Wurfhilfe besser passt. Fehlt in älteren Ständen. */
  assistRun?: AssistRun;
  /** Zuletzt gewählte Regeln und Gegner im freien Spiel. Fehlt in älteren Ständen. */
  setup?: SetupChoice;
  /** Aufträge der Gäste, siehe `extras/`. Die vier folgenden fehlen in älteren Ständen. */
  errands?: ErrandState;
  /** Checkout-Wetten im Match. */
  bets?: BetState;
  /** Kleine Tagesziele und Stempelkarte der Woche. */
  goals?: GoalState;
  /** Bester Durchgang je Format zum Nachspielen. */
  ghosts?: Record<string, Ghost>;
  /** Automat der Woche. */
  weekly?: WeeklyState;
  /** Marken, Lose und Rekorde der Spielhalle. */
  arcade?: ArcadeState;
  /** Kater, Quiz und besondere Abende in der Kneipe. */
  pub?: PubState;
  /** Ausgaben des Kneipenboten. */
  press?: PressState;
  /** Gewählte Hausregeln, siehe `career/house.ts`. */
  house?: HouseId[];
  /** Wurf des Tages. */
  bestThrow?: BestThrow;
  /** Wie eng die eigenen Darts um ihr Ziel liegen, je Monat. */
  grouping?: Grouping;
  /** Wochen, Matchbuch und Marken. Fehlt in älteren Ständen. */
  chronicle?: Chronicle;
  /** Treffer je Feld und Doppelquoten, je Scheibe. */
  fields?: FieldBook;
}

export const DEFAULT_LOADOUT: DartLoadout = {
  name: 'Strike One',
  barrelId: 'allround',
  tipShape: 'classic',
  flightShape: 'kite',
  gripPattern: 'ring',
  flightPattern: 'stripe',
  colors: { tip: '#bfc8cf', barrel: '#d79b54', shaft: '#7cd8ff', flight: '#4af6ac' }
};

const defaultProfile = (name: string): PlayerProfile => ({
  name,
  handedness: 'right',
  assist: 'locker',
  timingErrorsMs: { touch: [], mouse: [], key: [] },
  dart: { ...DEFAULT_LOADOUT, colors: { ...DEFAULT_LOADOUT.colors } },
  avatar: null,
  gesture: null
});

export const defaultSave = (): SaveV2 => ({
  version: 2,
  revision: 0,
  updatedAt: '',
  settings: { sound: true, music: true, vibration: true, quality: 'auto', aimGain: 1, reducedMotion: 'system', palette: 'classic', pressToThrow: false },
  tutorialVersion: 0,
  owner: defaultProfile(namesText.seats[0]),
  guest: defaultProfile(namesText.seats[1]),
  guest2: defaultProfile(namesText.seats[2]),
  guest3: defaultProfile(namesText.seats[3]),
  bests: {},
  stats: {
    darts: 0, points: 0, legsWon: 0, legsLost: 0, checkoutDarts: 0, checkouts: 0,
    count180: 0, highestVisit: 0, highestCheckout: 0, busts: 0, bounces: 0, perMode: {}
  },
  career: { tier: 'kneipe', beaten: {}, met: {}, cup: null, cupsWon: 0, seedCounter: 0 },
  wallet: { coins: 0, unlocked: [] },
  daily: null,
  achievements: {},
  tuningLog: []
});

// Jedes Feld wird einzeln geprüft. Ein kaputtes Feld fällt auf seinen Standard zurück, der Rest bleibt erhalten.

type Raw = Record<string, unknown>;

export const asRecord = (value: unknown): Raw =>
  typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Raw) : {};
export const asBool = (value: unknown, fallback: boolean): boolean => (typeof value === 'boolean' ? value : fallback);
export const asOneOf = <T extends string>(value: unknown, options: readonly T[], fallback: T): T =>
  options.includes(value as T) ? (value as T) : fallback;
export const asColour = (value: unknown, fallback: string): string =>
  typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value) ? value.toLowerCase() : fallback;
export const asText = (value: unknown, max: number, fallback: string): string => {
  const text = typeof value === 'string' ? [...value.replace(/[\u0000-\u001f\u007f]/g, '').trim()].slice(0, max).join('') : '';
  return text || fallback;
};
const asNumber = (value: unknown, min: number, max: number, fallback: number): number =>
  typeof value === 'number' && Number.isFinite(value) ? Math.min(Math.max(value, min), max) : fallback;
const parseCaller = (value: unknown): CallerSettings => {
  const { on, voice, when, gain } = asRecord(value);
  return { on: asBool(on, false), voice: asOneOf(voice, CALLERS, CALLER_DEFAULT.voice), when: asOneOf(when, ['all', 'big'], 'all'), gain: asNumber(gain, CALLER_GAIN.min, CALLER_GAIN.max, 1) };
};
const asCount = (value: unknown): number => Math.round(asNumber(value, 0, 1e9, 0));
const asList = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
/** Eigene Einträge ohne `__proto__`, damit ein veränderter Spielstand nichts unterschiebt. */
const asMap = <T>(value: unknown, read: (entry: unknown) => T | undefined): Record<string, T> => {
  const out: Record<string, T> = {};
  for (const [key, entry] of Object.entries(asRecord(value))) {
    const parsed = key === '__proto__' ? undefined : read(entry);
    if (parsed !== undefined) out[key] = parsed;
  }
  return out;
};
const texts = (value: unknown): string[] => asList(value).filter((v): v is string => typeof v === 'string');

const samples = (value: unknown): number[] =>
  asList(value).filter((v): v is number => typeof v === 'number' && Math.abs(v) < 150).slice(-20);

export const parseLoadout = (value: unknown): DartLoadout => {
  const raw = asRecord(value);
  const colors = asRecord(raw.colors);
  const base = DEFAULT_LOADOUT;
  return {
    name: asText(raw.name, 18, base.name),
    barrelId: asOneOf(raw.barrelId, [...BARREL_TYPES, ...DART_SETS].map((type) => type.id), base.barrelId),
    tipShape: asOneOf(raw.tipShape, ['classic', 'needle', 'grip'], base.tipShape),
    flightShape: asOneOf(raw.flightShape, ['kite', 'slim', 'delta'], base.flightShape),
    gripPattern: asOneOf(raw.gripPattern, ['ring', 'spiral', 'knurl'], base.gripPattern),
    flightPattern: asOneOf(raw.flightPattern, ['solid', 'stripe', 'pulse'], base.flightPattern),
    colors: {
      tip: asColour(colors.tip, base.colors.tip),
      barrel: asColour(colors.barrel, base.colors.barrel),
      shaft: asColour(colors.shaft, base.colors.shaft),
      flight: asColour(colors.flight, base.colors.flight)
    }
  };
};

const parseAvatar = (value: unknown): AvatarConfig | null => {
  const raw = asRecord(value);
  if (raw.version !== 1) return null;
  const colors = asRecord(raw.colors);
  return {
    version: 1,
    head: Math.round(asNumber(raw.head, 0, AVATAR_COUNTS.head - 1, 0)),
    hair: Math.round(asNumber(raw.hair, 0, AVATAR_COUNTS.hair - 1, 0)),
    outfit: Math.round(asNumber(raw.outfit, 0, AVATAR_COUNTS.outfit - 1, 0)),
    accessory: raw.accessory === null ? null : Math.round(asNumber(raw.accessory, 0, AVATAR_COUNTS.accessory - 1, 0)),
    colors: {
      skin: asColour(colors.skin, '#d9a07a'),
      hair: asColour(colors.hair, '#4a3020'),
      top: asColour(colors.top, '#2f7f79'),
      bottom: asColour(colors.bottom, '#2b3240'),
      accent: asColour(colors.accent, '#d2a550')
    },
    logo: typeof raw.logo === 'string' ? asText(raw.logo, 24, '') || null : null
  };
};

const parseProfile = (value: unknown, base: PlayerProfile): PlayerProfile => {
  const raw = asRecord(value);
  const errors = asRecord(raw.timingErrorsMs);
  return {
    name: profileName(asText(raw.name, 14, base.name)),
    handedness: asOneOf(raw.handedness, ['left', 'right'], base.handedness),
    assist: asOneOf(raw.assist, ASSIST_IDS, base.assist),
    timingErrorsMs: { touch: samples(errors.touch), mouse: samples(errors.mouse), key: samples(errors.key) },
    dart: parseLoadout(raw.dart),
    avatar: parseAvatar(raw.avatar),
    gesture: typeof raw.gesture === 'string' ? asText(raw.gesture, 24, '') || null : null,
    ...((OWN_POSTURES as readonly unknown[]).includes(raw.posture) && { posture: raw.posture as OwnPosture })
  };
};

const parseAssistRun = (value: unknown): AssistRun => {
  const raw = asRecord(value);
  return { assist: asOneOf(raw.assist, ASSIST_IDS, 'locker'), streak: Math.round(asNumber(raw.streak, -9, 9, 0)), offered: ASSIST_IDS.filter((id) => asList(raw.offered).includes(id)) };
};

const parseCup = (value: unknown): CupState | null => {
  const raw = asRecord(value);
  const slots = texts(raw.slots);
  const isCrown = raw.kind === 'krone';
  const size = isCrown ? 16 : 8;
  const last = isCrown ? 3 : 2;
  if (slots.length !== size || new Set(slots).size !== size) return null;
  return {
    ...(isCrown && { kind: 'krone' as const }),
    seed: asCount(raw.seed),
    round: Math.round(asNumber(raw.round, 0, last, 0)),
    slots,
    results: asList(raw.results).map((entry) => {
      const r = asRecord(entry);
      const legs = asList(r.legs);
      return {
        round: Math.round(asNumber(r.round, 0, last, 0)),
        a: String(r.a ?? ''),
        b: String(r.b ?? ''),
        winner: String(r.winner ?? ''),
        legs: [asCount(legs[0]), asCount(legs[1])] as [number, number]
      };
    }),
    status: asOneOf(raw.status, ['running', 'won', 'lost'], 'running')
  };
};

/** Liest ein v2-Dokument. `null`, wenn es keines ist. */
export const parseSave = (value: unknown): SaveV2 | null => {
  const raw = asRecord(value);
  if (raw.version !== 2) return null;
  const base = defaultSave();
  const settings = asRecord(raw.settings);
  const stats = asRecord(raw.stats);
  const career = asRecord(raw.career);
  const wallet = asRecord(raw.wallet);
  const daily = asRecord(raw.daily);
  const season = parseSeason(career.season, asCount);
  const feud = parseFeud(career.feud, asCount);
  const tale = parseTale(career.tale, asCount, isOpponent);
  const sides = parseSides(career.sides, asCount);
  const weekly = parseWeekly(raw.weekly);
  const bestThrow = parseBestThrow(raw.bestThrow);
  const arcade = parseArcade(raw.arcade);
  const grouping = parseGrouping(raw.grouping);
  return {
    version: 2,
    revision: asCount(raw.revision),
    updatedAt: asText(raw.updatedAt, 40, ''),
    settings: {
      sound: asBool(settings.sound, base.settings.sound),
      music: asBool(settings.music, base.settings.music),
      vibration: asBool(settings.vibration, base.settings.vibration),
      quality: asOneOf(settings.quality, ['auto', 'low', 'medium', 'high'], base.settings.quality),
      aimGain: asNumber(settings.aimGain, 0.7, 1.3, base.settings.aimGain),
      reducedMotion: asOneOf(settings.reducedMotion, ['system', 'on', 'off'], base.settings.reducedMotion),
      palette: asOneOf(settings.palette, ['classic', 'colorblind'], base.settings.palette),
      pressToThrow: asBool(settings.pressToThrow, base.settings.pressToThrow),
      ...(settings.flipX === true && { flipX: true }),
      ...(settings.flipY === true && { flipY: true }),
      ...(settings.lookSpeed !== undefined && { lookSpeed: asNumber(settings.lookSpeed, 0.5, 2, 1) }),
      ...(settings.stars === false && { stars: false as const }),
      ...((settings.finish === 'next' || settings.finish === 'off') && { finish: settings.finish }),
      ...(typeof settings.fullscreen === 'boolean' && { fullscreen: settings.fullscreen }),
      ...(settings.pressure === false && { pressure: false as const }),
      ...(settings.caller !== undefined && { caller: parseCaller(settings.caller) }),
      ...(settings.holdZoom === false && { holdZoom: false as const }),
      ...(settings.pixels === true && { pixels: true })
    },
    tutorialVersion: ([0, 1, 2] as const).find((v) => v === raw.tutorialVersion) ?? 0,
    owner: parseProfile(raw.owner, base.owner),
    guest: parseProfile(raw.guest, base.guest),
    guest2: parseProfile(raw.guest2, base.guest2),
    guest3: parseProfile(raw.guest3, base.guest3),
    bests: asMap(raw.bests, (v) => (typeof v === 'number' && v > 0 ? Math.round(v) : v === null ? null : undefined)),
    stats: {
      darts: asCount(stats.darts),
      points: asCount(stats.points),
      legsWon: asCount(stats.legsWon),
      legsLost: asCount(stats.legsLost),
      checkoutDarts: asCount(stats.checkoutDarts),
      checkouts: asCount(stats.checkouts),
      count180: asCount(stats.count180),
      highestVisit: Math.min(asCount(stats.highestVisit), 180),
      highestCheckout: Math.min(asCount(stats.highestCheckout), 180),
      busts: asCount(stats.busts),
      bounces: asCount(stats.bounces),
      perMode: asMap(stats.perMode, (v) => ({ played: asCount(asRecord(v).played), won: asCount(asRecord(v).won) }))
    },
    ...(raw.rpg === undefined ? {} : { rpg: parseRpg(raw.rpg) }),
    ...(raw.album === undefined ? {} : { album: parseAlbum(raw.album) }),
    ...(raw.honour === undefined ? {} : { honour: parseHonour(raw.honour) }),
    ...(raw.coasters === undefined ? {} : { coasters: parseCoasters(raw.coasters) }),
    ...(raw.famed !== undefined && { famed: asCount(raw.famed) }),
    ...(raw.unseen === undefined ? {} : { unseen: parseUnseen(raw.unseen) }),
    ...(raw.setup !== undefined && { setup: parseChoice(raw.setup) }),
    ...(Array.isArray(raw.tips) && { tips: TIP_IDS.filter((id) => (raw.tips as unknown[]).includes(id)) }),
    ...(raw.wearBought === true && { wearBought: true as const }),
    ...(Array.isArray(raw.shopSeen) && { shopSeen: [...new Set(texts(raw.shopSeen))] }),
    ...(raw.assistRun !== undefined && { assistRun: parseAssistRun(raw.assistRun) }),
    ...(raw.errands === undefined ? {} : { errands: parseErrands(raw.errands) }),
    ...(raw.goals !== undefined && { goals: parseGoals(raw.goals) }),
    ...(raw.bets === undefined ? {} : { bets: parseBets(raw.bets) }),
    ...(raw.ghosts === undefined ? {} : { ghosts: parseGhosts(raw.ghosts) }),
    ...(weekly && { weekly }),
    ...(bestThrow && { bestThrow }),
    ...(arcade && { arcade }),
    ...(raw.pub !== undefined && { pub: parsePub(raw.pub) }),
    ...(raw.press !== undefined && { press: parsePress(raw.press) }),
    ...(raw.house !== undefined && { house: parseHouse(raw.house) }),
    ...(grouping && { grouping }),
    ...(raw.chronicle !== undefined && { chronicle: parseChronicle(raw.chronicle) }),
    ...(raw.fields !== undefined && { fields: parseFieldBook(raw.fields) }),
    ...(raw.setStats === undefined ? {} : { setStats: asMap(raw.setStats, parseSetStats) }),
    career: {
      tier: asOneOf(career.tier, ['kneipe', 'verein', 'stadt'], 'kneipe'),
      beaten: asMap(career.beaten, asCount),
      ...(career.ladder === undefined ? {} : { ladder: asMap(career.ladder, asCount) }),
      met: asMap(career.met, asCount),
      cup: parseCup(career.cup),
      cupsWon: asCount(career.cupsWon),
      ...(career.crownsWon !== undefined && { crownsWon: asCount(career.crownsWon) }),
      seedCounter: asCount(career.seedCounter),
      ...(career.league === undefined ? {} : { league: asMap(career.league, asCount) }),
      ...(season && { season }),
      ...(feud && { feud }),
      ...(tale && { tale }),
      ...(sides && { sides })
    },
    wallet: { coins: asCount(wallet.coins), unlocked: [...new Set(texts(wallet.unlocked))] },
    daily:
      typeof daily.day === 'string' && typeof daily.goalId === 'string'
        ? { day: daily.day, goalId: daily.goalId, progress: asCount(daily.progress), done: asBool(daily.done, false), ...(daily.swapped === true && { swapped: true }) }
        : null,
    achievements: asMap(raw.achievements, (v) => (typeof v === 'string' ? v : undefined)),
    tuningLog: asList(raw.tuningLog)
      .slice(-50)
      .map((entry) => {
        const r = asRecord(entry);
        return {
          day: asText(r.day, 10, ''),
          mode: asText(r.mode, 24, ''),
          assist: asOneOf(r.assist, ASSIST_IDS, 'locker'),
          opponent: typeof r.opponent === 'string' ? r.opponent : null,
          offset: asNumber(r.offset, -100, 100, 0),
          darts: asCount(r.darts),
          points: asCount(r.points),
          won: asBool(r.won, false)
        };
      })
  };
};
