import { Vector3 } from 'three';
import { KeyRouter } from '../ui/a11y/keys';
import { applyMotion, onMotionChange, prefersReducedMotion } from '../ui/a11y/motion';
import { DebugOverlay, debugEnabled } from '../ui/debug/DebugOverlay';
import { HitCloud } from '../ui/debug/HitCloud';
import type { MeasurePort } from '../ui/debug/measure';
import type { CardAction, CardContent, HistoryEntry } from '../ui/hud/Hud';
import { albumOf, cardById, cardMatch, isCardId, withMeeting, withVisit, type Stage } from './album/rivals';
import { albumText } from '../ui/texts/album';
import { albumLines, careerNews, defeatLine } from '../ui/hud/careerCard';
import { newsOf, type News } from '../ui/hud/resultCard';
import { TraitWatch } from './rpg/traitWatch';
import { NO_TWEAK, dressedSet, freePolish, gearFor, gearWith, ownGear, plainGear, tweakOf, type DressedSet, type Moment, type Tweak } from './rpg/gear';
import { liftOf, shirtStars, type Lift } from './rpg/lift';
import { playerLevel, practise, rpgOf, skillLevels, skillProgress, styleOf } from './rpg/player';
import { freePoints, hasTalent } from './rpg/talents';
import type { EntranceId } from './rpg/road';
import type { BandId } from './rpg/road';
import { adorned, riseOf, withHanded, wornOf } from './rpg/wear';
import { applauseFor, sighsAt } from './flow/applause';
import { harbourGuests, pubGuests } from './career/calls';
import { hitPicture, type Hit } from '../ui/hitPicture';
import { highlightsOf } from './extras/highlights';
import { createSlip } from '../ui/hud/slip';
import { drillStrain, drillView, heldMs, type DrillState } from './flow/modes/drillMode';
import type { PracticeState } from './flow/modes/practiceMode';
import { trainingText } from '../ui/texts/training';
import { h } from '../ui/dom';
import { skillLift } from '../ui/screens/skillLift';
import { starRow } from '../ui/screens/training';
import { starsFor, withFault } from './rpg/drills';
import { shopText } from '../ui/texts/shop';
import type { Parts } from './rpg/parts';
import { rpgText } from '../ui/texts/rpg';
import { stepName } from '../ui/screens/league';
import { leagueText } from '../ui/texts/league';
import { LEAGUE, MACHINE, isLeagueId, isOpenStep, leagueConfig, nextStep, stepByMatch, stepOf, type LeagueStep } from './career/league';
import { barWanted } from '../ui/screens/bar';
import { bestLeg } from '../ui/screens/statsView';
import { openDialog } from '../ui/a11y/dialog';
import { arcadeText } from '../ui/texts/arcade';
import { barText } from '../ui/texts/bar';
import { finishMarks } from './flow/finishMarks';
import { hitPop, hudModel, matchTitle, messageFor, shortField, soloWin, sparkLabel } from '../ui/hud/matchView';
import { arcadeTip, lightsOf } from '../ui/hud/arcadeViews';
import { runLoop } from '../ui/frameLoop';
import { tellBroken, tellLost } from '../ui/trouble';
import { countsPoints, isStrongVisit, restOf, resultRows, targetOf, visitLine } from '../ui/hud/modeView';
import { MessageQueue, type MessageKind } from '../ui/hud/messageQueue';
import { dailyDeed, deedOf, goalDeed, houseQuests, questsOf } from '../ui/hud/quests';
import { ThrowInput } from '../ui/input/ThrowInput';
import type { MatchRequest } from '../ui/screens/setup';
import { strings } from '../ui/strings';
import { careerText } from '../ui/texts/career';
import { seasonText } from '../ui/texts/season';
import { leagueSlate } from '../ui/leagueSlate';
import { duelCard, presentedBy } from '../ui/hud/duelCard';
import { mainBrand } from './bar/sponsors';
import { playerCard } from '../ui/hud/playerCard';
import { crest, filmFrame, goArt, mirror } from '../ui/hud/finale';
import { face } from '../ui/screens/face';
import { askBet, betDeed, wagerView } from '../ui/hud/betCard';
import { betText } from '../ui/texts/bet';
import { goalsFor } from './extras/goals';
import { answerBet, isBetNear, judgeBet, offerBet, openBet, settleBet, type BetPrize } from './extras/bet';
import { playerCardText } from '../ui/texts/playerCard';
import { feudText } from '../ui/texts/feud';
import { feudOf, eveningOf, type FeudResult } from './career/feud';
import { inPawn, ownAvatar } from './characters/jersey';
import { coasterText } from '../ui/texts/coasters';
import { medalText } from '../ui/texts/medals';
import { showCeremony } from '../ui/ceremony';
import { settle, withCoaster, type Award, type Honoured } from './album/award';
import type { AlbumState } from './album/state';
import { hiddenAt } from './album/coasters';
import { pubOf } from './bar/pub';
import { hasMedal, honourOf, MEDALS } from './album/medals';
import { transferText } from '../ui/texts/transfer';
import { onThisDevice } from './save/transfer';
import { remark } from '../ui/texts/memory';
import { quips } from '../ui/texts/quips';
import { recordTalk } from '../ui/texts/records';
import { rumours } from '../ui/texts/rumours';
import { pubTalks } from '../ui/texts/taleTalks';
import { arcadeTalks, hallTalks, harbourTalks, pubGameText } from '../ui/texts/talks';
import { tutorialText } from '../ui/texts/tutorial';
import type { AppPort } from '../ui/port';
import type { ScreenId } from '../ui/router';
import { Shell } from '../ui/Shell';
import { botBanks, planBotDart } from './ai/botPlanner';
import { QuipPicker, occasionOf, quipMs, type Occasion } from './ai/quips';
import { rivalById, tempoOf } from './ai/roster';
import { Ambience } from './audio/Ambience';
import { loadingDone } from '../ui/loading';
import { Announcer } from './audio/Announcer';
import { AudioBus } from './audio/AudioBus';
import { impactSounds, isStrong } from './audio/impact';
import { isStoryId, bookById, bookRecord, buy, canStartCrown, canStartCup, careerConfig, forfeit, isRankedId, matchById, matchOf, nextMatch, nextUp, openMatches, seatsToday, startCup, venueOf, type CareerBooking, type CareerMatch, dailyCoins, withDaily } from './career/career';
import { cupPlan } from './career/hall';
import { hasRule, houseOf, onHouse, takesHouse, withHouse } from './career/house';
import { houseText } from '../ui/texts/house';
import { kindOf, roundsLeft } from './career/cup';
import { seasonMatch } from './career/season';
import { noseAtDoor, outsideAt, type Outside } from './bar/outside';
import { EVENINGS, birthdayOf, eveningAt, type Evening } from './bar/evenings';
import { eveningTalks } from '../ui/texts/evenings';
import { cupAt } from './career/venues';
import { opponentAt } from './career/ladder';
import { isStage, siteOpen, stageGuest, stageGuests } from './career/venues';
import { PLUSH } from './arcade/plush';
import { TALE_GIFTS, decorKey, ownedDecor, taleProps, withKeepsake, withPins, type Prop } from './bar/decor';
import { countUpBest, highScores } from './bar/arcadeScores';
import { guestsOf, keepSeat } from './bar/guests';
import type { SiteId, VenueId } from './bar/sites';
import { FIGURES, type FigureId } from './characters/figures';
import { allFields, ranksOf } from './career/fieldStats';
import { TWO_THIRDS, offTarget, withOffset } from './career/grouping';
import { emptied, isDue, record, startRecorder, withDarts, type Recorder, type RecorderSetup } from './career/stats';
import { dartSetById, type DartSet } from './darts/catalogue';
import { GameClock } from './flow/GameClock';
import { dartKey, mayChangeDarts, type FlowEffect, type MatchConfig, type MatchState, type Phase, type SeatConfig } from './flow/matchFlow';
import { MatchRunner } from './flow/matchRunner';
import { LESSONS, advance, lessonOf, lessonTarget, startTutorial, type TutorialEvent, type TutorialState } from './flow/tutorial';
import { humanMood, playoffResult, type Mood, type StyleInput, type VisitResult } from './flow/turnShow';
import { PRACTICE_FORMAT, bestKey, botSeat, engineFor, fewerDarts, hasHeadStart, humanSeat, isTraining, matchConfig, rematchConfig, scoreKey, x01Format } from './flow/matchSetup';
import type { MatchFormat } from './flow/modeEngine';
import type { ChallengeState } from './flow/modes/challengeMode';
import type { X01State } from './flow/modes/x01Mode';
import { canFinish, isFinishDart } from './rules/checkout';
import { isMissed } from './rules/x01';
import { threeDartAverage } from './rules/average';
import { BOARD_MM, STEEL, aimPoint, boardOf, fieldById, type BoardId, type PointMm } from './rules/board';
import { newMatchSeed, streamFor } from './rules/rng';
import { OpenMatches } from './save/matchSnapshot';
import { SaveStore, browserStorage } from './save/SaveStore';
import { armSpec, avatarOf, avatarSpec, ghostSpec } from './characters/avatar';
import { winClip } from './characters/gestures';
import { guitar } from './characters/guitar';
import type { ClipId, FigureSpec, ThrowClip } from './characters/types';
import { STYLE_CLIP } from './characters/armPose';
import type { PlayerProfile, ProfileId, SaveV2 } from './save/schema';
import type { SceneSet } from './tale/script';
import { flagsOf } from './tale/tale';
import { sidesDone } from './tale/sides';
import { askCaller } from '../ui/callerAsk';
import type { CallerId } from './audio/caller';
import { goSide, goTale } from '../ui/tale/go';
import { taleIntro } from '../ui/tale/stepCard';
import { lossLines } from '../ui/tale/loss';
import { cluesAt, foundClue, isClueKey, type Clue } from './tale/clues';
import { taleText } from '../ui/texts/tale';
import { localDay } from './systems/day';
import { browserFull } from '../fullscreen';
import { ExtrasKeeper } from './extras/keeper';
import { ghostKey, ghostSeat, ghostsOf } from './extras/ghosts';
import { isWeeklyId, taskOf, weekOf, weeklyMatchId, weeklyOf, weeklySeed } from './extras/weekly';
import { REPLAY, ThrowReplay } from './three/ThrowReplay';
import { withNote } from './career/chronicle';
import { cupIssue, hasPressWall, pressOf, taleIssue, withIssue, type Issue } from './career/press';
import { createNewsroom } from '../ui/paper/newsroom';
import { WALL, paintWall, wallKey } from '../ui/paper/press';
import { openPaper } from '../ui/paper/reader';
import { paperText } from '../ui/texts/paper';
import { stampOf } from './career/stamp';
import { storyCard } from '../ui/hud/storyCard';
import { startStory, tellStory, type MatchStory } from './flow/matchStory';
import { fieldsText } from '../ui/texts/fields';
import { extrasText } from '../ui/texts/extras';
import { buzz } from './systems/haptics';
import { QualityGovernor } from './systems/QualityGovernor';
import { rememberTier, rememberedTier } from './systems/deviceTier';
import { safely } from './systems/safely';
import { FramePacer, type Pace } from './systems/FramePacer';
import { resolveQuality, setChosenQuality, setMeasuredTier, startTier } from './systems/responsive';
import { browserAwake, browserInstall, startScreen } from '../appInstall';
import { setupOffline, type Offline } from '../pwa';
import { GUEST_COUNT, type BarCall } from './three/BarStage';
import type { Honours } from './three/BarTrophies';
import { BoardScene } from './three/BoardScene';
import { ArcadeShow } from '../ui/hud/arcadeShow';
import { NightShow } from '../ui/hud/nightShow';
import { isNightOpen } from './career/night';
import { arcadeOf } from './arcade/purse';
import { TubeScreen } from './flow/tube/tubeScreen';
import { isNightMode } from './flow/modes/arcadeModes';
import type { MachineSkin } from './three/LedBoard';
import { RivalShow, guestSpec } from './three/RivalShow';
import { assetUrl } from './three/assets';
import type { Who } from './three/shots';
import { BigThrow } from './flow/bigThrow';
import { tensionOf } from './flow/drama';
import { PULL_GAP_MS } from './three/dartMotion';
import { boardToWorld } from './three/units';
import { ASSISTS, type Assist, type AssistId } from './throw/assist';
import { adviseAssist, endOf, offered } from './throw/assistAdvice';
import { throwParams } from './throw/dartStats';
import { FlightSystem, type Flight } from './throw/FlightSystem';
import { STYLE_LEVEL, boostOf, fitsStyle, withBoost, type Boost } from './rpg/style';
import { planField } from './flow/rest';
import { styleAt } from './flow/spark';
import { HOT, canBreathe, canCall, feltBy, loadOf, underPressure } from './flow/pressure';
import { mannerOf } from './ai/manners';
import { nervesOf } from './ai/nerves';
import { CornerShow, PHOTO_WAIT_MS } from './cornerShow';
import { pressureFor } from './career/stage';
import { PulseShow } from './pulseShow';
import { pressureText } from '../ui/texts/pressure';
import { harbourText } from '../ui/texts/harbour';
import { tentText } from '../ui/texts/tent';
import { isSwell, onSwell, swellBegins } from './flow/swell';
import { tentMood, type TentMood } from './flow/tent';
import { styleText } from '../ui/texts/style';
import { explainThrow, leftOf, meantPoint, resolveThrow, type ThrowBreakdown } from './throw/resolveThrow';
import { settleLanding, type SettledThrow } from './throw/settleLanding';
import { swayAt, swayPhases, swayTrail, type SwayPhases } from './throw/sway';
import { Calibration, FIRST_RING_MS, evaluateTiming, ringProgress, type InputKind } from './throw/timing';
import { FaceCache } from './systems/faceCache';

/** So lange bleibt etwas stehen, bevor es von selbst weitergeht. */
/** So lange steht das Ergebnis allein da, bevor ein Orden verliehen wird. */
const BELL_MS = 350;
/** Takt der Taschenuhr am Handgelenk. */
const WATCH_MS = 420;
const HONOUR_MS = 900;
/** Mit so viel Rest rechnet jeder mit dem Ende des Legs. */
const CLOSE_REST = 60;
const PACE_MS = { landed: 300, visitEnd: 800, visitEndAlone: 600, unitEnd: 1800, result: 1400 };
/** Der Saal wartet nicht ganz, bis der Ansager fertig ist, bei kurzen Rufen gar nicht. */
const CROWD_AFTER = 0.8;
const CROWD_WAIT_MS = 300;
/** So lange darf das Laden der Figur den Auftritt aufhalten, danach geht es ohne ihn los. */
const ENTRANCE_WAIT_MS = 1500;
/** So lange steht die Duellkarte vor einem Abend gegen den Erzrivalen. */
const SERIES_MS = 4500;
/** Bei „Weniger Bewegung“ gibt es keinen Auftritt, die Karte steht trotzdem so lange wie sonst. */
const CARD_MS = 2200;
/** Länger wartet das Spiel nicht auf die nächste Figur an der Linie. */
const CAST_WAIT_MS = 1200;
/** Zum Ansehen ohne Karriere. */
/** Mit `?abend=strom` ist heute ein besonderer Abend. */
const FORCE_EVENING = EVENINGS.find((id) => new URLSearchParams(window.location.search).get('abend') === id);
/** Wer im Fernsehen zu sehen sein kann. */
const TV_STARS = ['kron', 'violetta', 'pia', 'paul', 'enno'] as const;
const FORCE_VENUE = (['halle', 'palast', 'hafen', 'zelt'] as const).find((id) => new URLSearchParams(window.location.search).has(id));
/** Um diesen Anteil der Karte weicht das Bild in der Bar aus. */
const CARD_SHIFT = 0.32;
const STEP_GAIN = 0.55;
/** So lange nach dem Sieg stoßen die Gäste an. */
const TOAST_MS = 700;
/** So lange sieht man erst seinen Rest, dann kommt die Wette. */
const BET_MS = 650;
const PARTY_MS = 2600;
/** So lange steht beim Einschlag alles still. Der Treffer wirkt dadurch schwerer. */
const HIT_PAUSE_MS = 60;
/** In Werkstatt und Editor steht die Kneipe still, dort zählt das Modell im Vordergrund. */
const STILL_SCREENS: readonly ScreenId[] = ['workshop', 'shop', 'avatar', 'profile'];
const NO_SWAY: PointMm = { x: 0, y: 0 };

interface Launched {
  throwId: number;
  settled: SettledThrow;
}

/** Wie sich eine Aufnahme ohne Punkte anfühlt, je nachdem, wie viele Darts gezählt haben. */
/** Hinter einer Ehrung ruht die Bar. Danach geht es dort weiter, wo sie stand. */
const MOST_BAR_MS = 250;
const HIT_SCORES = [10, 45, 60, 100];
/** Ein Wurf im Stechen, über den sich niemand freut oder ärgert. */
const MIDDLING_MM = 100;

/** Rückgabefach des Automaten. Von dort fliegen die Pfeile des DART-O-MAT in einem Bogen auf die Scheibe. */
const FLAP = { x: 0, y: 0.79, z: 0.08 };
const LOOP = { x: 0.12, y: 1.62, z: 1.9 };
const LOOP_MS = 620;
/** So lange wiegt sich die Hafenkneipe, wenn jemand am Steuerrad dreht. */
const HEAVE_MS = 7500;

/** Wer auf diesem Platz sitzt: man selbst oder das Gegenüber, also Gegner oder Gast. */
const whoOf = ({ seats }: MatchState, seat: number): Who => (seats[seat].profile === 'owner' ? 'self' : 'rival');

const lineUp = ({ seats }: MatchState): string => seats.map(({ name }) => name).join(seats.length > 2 ? ', ' : strings.against);

/** Standbild für alle, die gerade nicht an der Linie stehen. */
const stillOf = ({ rivalId }: SeatConfig): HTMLElement | null => {
  if (rivalId === null) return null;
  const image = document.createElement('img');
  image.alt = '';
  image.src = assetUrl(`portraits/${rivalId}.webp`);
  image.addEventListener('error', () => image.remove());
  return image;
};

const faceOf = ({ opponent }: CareerMatch): HTMLElement => face(opponent.portrait, opponent.name);

const copyOf = (source: HTMLCanvasElement): HTMLCanvasElement => {
  const copy = document.createElement('canvas');
  copy.width = source.width;
  copy.height = source.height;
  copy.getContext('2d')?.drawImage(source, 0, 0);
  return copy;
};

/** Mit einem geliehenen Set in der Hand, sonst mit dem eigenen. */
const lentTo = (save: SaveV2, set: string | undefined): SaveV2 => (set ? { ...save, owner: { ...save.owner, dart: { ...save.owner.dart, barrelId: set } } } : save);

export class GameApp {
  private readonly store = new SaveStore(browserStorage());
  private readonly saveStatus = this.store.load();
  private readonly saved = new OpenMatches(browserStorage());
  private readonly ambience = new Ambience();
  private readonly announcer = new Announcer();
  private readonly audio = new AudioBus({ onStart: (outlets) => {
    this.ambience.start(outlets);
    this.announcer.start(outlets);
  } });
  private readonly ui: Shell;
  private readonly scene: BoardScene;
  private readonly show: RivalShow;
  private readonly faces: FaceCache;
  private readonly replay: ThrowReplay;
  private readonly bigThrow: BigThrow;
  private readonly full = browserFull(() => this.save.settings.fullscreen);
  private readonly extras = new ExtrasKeeper(this.store, localDay);
  private readonly debug: DebugOverlay | null;
  private readonly clock = new GameClock();
  private readonly flights = new FlightSystem<Launched>({
    land: (flight) => this.onLand(flight),
    cancel: (flight) => this.scene.cancelFlight(flight.id)
  });
  private readonly messages = new MessageQueue();
  private readonly keys = new KeyRouter();
  private readonly input: ThrowInput;
  private readonly cloud: HitCloud | null;
  private runner: MatchRunner | null = null;
  /** Zählt die eigenen Würfe, bis sie gebucht sind. */
  private recorder: Recorder | null = null;
  /** Das laufende Match, falls es zur Karriere gehört. */
  private career: CareerMatch | null = null;
  private booking: CareerBooking | null = null;
  /** Fertig, sobald der Gegner in der Kneipe steht. */
  private entrance: Promise<void> = Promise.resolve();
  /** Münzen für 180er und hohe Finishes seit dem Öffnen des Matches. */
  private featCoins = 0;
  /** Verdienst dieses Tabs beim Betreten des Matches. Was danach dazukam, steht auf dem Zettel. */
  private purse = { coins: 0, xp: 0 };
  /** Eigene Treffer, `null` in einem fortgesetzten Match, dort fehlen die ersten. */
  private readonly knack = new TraitWatch();
  private ownHits: Hit[] | null = null;
  /** Verlauf der Reste für den Zettel, `null` ohne X01 oder nach dem Weiterspielen. */
  private story: MatchStory | null = null;
  /** Erfolge und Tagesziel dieses Matches, für die Ergebniskarte. */
  /** Ein Satz, der gleich unter dem Ergebnis steht. */
  private lead: string | null = null;
  private news: News[] = [];
  /** Die Fertigkeit, die in dieser Übung gestiegen ist. */
  private lift: Lift | null = null;
  private feats: string[] = [];
  /** Was noch feierlich überreicht wird, sobald kein Pfeil mehr fliegt. */
  private honours: Honoured[] = [...(this.store.data.unseen ?? [])];
  private isHonouring = false;
  private venue: VenueId = 'kneipe';
  /** Je Platz die Stimmung, die im Festzelt zuletzt angesagt wurde. */
  private toldTent: TentMood[] = [];
  /** Wo man herumgeht. Von der Startseite aus beginnt es immer in der Kneipe. */
  private site: SiteId = 'kneipe';
  private newVersion: (() => void) | null = null;
  private readonly install = browserInstall();
  private readonly awake = browserAwake();
  private readonly device = browserStorage();
  private readonly governor = new QualityGovernor(rememberedTier(this.device, startTier()), startTier());
  /** Die Bar misst für sich. Sechs Figuren sagen nichts über das Tempo im Match. */
  private barGovernor: QualityGovernor | null = null;
  private barVisit = 0;
  /** Wer beim letzten Besuch wo saß. */
  private readonly seated: Partial<Record<SiteId, FigureId[]>> = {};
  /** Gegner des Matches, aus dem man gerade kommt. */
  private freshRival: string | null = null;
  /** Eigene stärkste Aufnahme in diesem Match. */
  private bigVisit = 0;
  private onBarReady: () => void = () => undefined;
  private onBarFrame: () => void = () => undefined;
  private onBarDuel: () => void = () => undefined;
  /** Setzt die laufende Phase nach einer Weile fort. */
  private cancelPace: (() => void) | null = null;
  private history: HistoryEntry[] = [];
  private shownTime = '';
  /** Doppel, Triple und Bull in Folge. */
  /** Ein Leg ist vorbei. Mit dem nächsten Abräumen wird die Scheibe wieder glatt. */
  private legOver = false;
  private strongStreak = 0;
  private dartMemo: { key: string; set: DressedSet } | null = null;
  private sway: { key: string; phases: SwayPhases } | null = null;
  private swayShown: PointMm = NO_SWAY;
  /** Umstände des letzten eigenen Wurfs. */
  private lastTweak = { finishing: false, tiredMs: Infinity };
  private lastFrame = 0;
  private probe: MeasurePort | null = null;
  private readonly port: AppPort;
  private readonly pacer = new FramePacer();
  private offline: Offline | null = null;
  /** Tag, für den Ziele und Kacheln gerade gelten. */
  private shownDay = '';
  /** Das Speichern klappt nicht mehr. Der Hinweis dazu wartet, bis niemand mehr zielt. */
  private isSaveLost = false;
  /** Zeitfehler des fliegenden Darts. Gespeichert wird er erst mit der Wertung, beim Loslassen zählt jede Millisekunde. */
  private lateBy: { profile: ProfileId; kind: InputKind; ms: number } | null = null;
  /** Zeit, die in der Bar vergangen, aber noch nicht zu sehen ist. */
  private barMs = 0;

  constructor(root: HTMLElement) {
    // Raum und Figuren laden gleich in der passenden Größe.
    setChosenQuality(this.save.settings.quality);
    setMeasuredTier(this.governor.tier);
    const app = this;
    const port: AppPort = this.port = {
      get save() {
        return app.save;
      },
      change: (edit) => this.change(edit),
      get newsroom() {
        return app.newsroom;
      },
      rustle: () => this.audio.play('whoosh', { gain: 0.35, rate: 1.5 }),
      playing: () => this.match?.format ?? null,
      play: (request) => void this.unlessOpen(() => this.withRival(request.format.tent ? null : request.seats.find(({ rivalId }) => rivalId)?.rivalId, () => this.play(request)), isTraining(request.format.mode)),
      learn: () => this.learn(),
      playCareer: (matchId) => {
        const match = matchOf(this.save, matchId);
        void this.unlessOpen(() => this.withRival(this.scenery || (match && venueOf(match) !== this.site) ? null : this.site === 'halle' ? match?.opponent.baseId : match?.opponent.id, () => this.playCareer(match)), isRankedId(matchId), isStoryId(matchId) ? matchId : null);
      },
      playLeague: (stepId) => {
        const step = LEAGUE.find(({ id }) => id === stepId);
        if (step) void this.unlessOpen(() => this.playLeague(step), false);
      },
      playWeekly: () => void this.unlessOpen(() => this.playWeekly(), false),
      playGhost: (key) => void this.unlessOpen(() => this.playGhost(key), false),
      sound: (id) => this.audio.play(id),
      hearCaller: (voice, gain) => this.hearCaller(voice, gain),
      hushCaller: () => {
        this.announcer.stop();
        this.applySpace();
      },
      beep: (key) => this.audio.play('arcadeTurn', { gain: 0.5, rate: 0.7 + key * 0.2 }),
      portrait: () => {
        this.sitForPortrait();
        return mirror(this.scene.selfPortrait);
      },
      openMatches: () => this.openMatches(),
      resume: (matchId) => this.resume(matchId),
      discard: (matchId) => this.discard(matchId),
      bar: {
        tap: (at) => this.scene.bar.tap(at),
        cover: (right, bottom) => this.scene.bar.shift(right * CARD_SHIFT, bottom * CARD_SHIFT),
        visit: (id) => this.scene.bar.walkTo(id, true),
        get present() {
          return app.scene.bar.present;
        },
        attend: (id) => this.scene.bar.attend(id),
        rest: (on) => void (this.isAtCabinet = on),
        tune: () => this.audio.prepareTable(),
        figure: (id) => this.scene.figure(this.look(id)),
        paint: (guest) => this.scene.paintGuest(guest),
        folk: (site) => this.folk(site),
        get tonight() {
          return app.tonight();
        },
        furnish: (id) => {
          this.change((save) => void (save.wallet = buy(save, decorKey(id)) ?? save.wallet));
          const owned = this.decorAt(this.site);
          const fresh = owned.find((decor) => decor.id === id);
          if (fresh) this.scene.bar.furnish(owned, fresh);
        },
        look: (id) => {
          const owned = this.decorAt(this.site);
          const old = owned.find((decor) => decor.id === id);
          if (old) this.scene.bar.furnish(owned, old);
        },
        call: (ids) => void (this.scene.bar.callers = ids),
        stage: (scene) => this.stageScene(scene),
        get clues() {
          return app.scenery ? [] : cluesAt(app.save, app.site);
        },
        seekClue: () => this.scene.bar.seekClue(),
        get isAtClue() {
          return app.scene.bar.isAtClue;
        },
        search: (site) => {
          this.scenery = null;
          this.travel(site);
        },
        get scene() {
          return app.scenery;
        },
        cue: (say, readMs) => {
          if (say.dark !== undefined) this.scene.stage.setCandle(say.dark);
          if (say.sound) this.audio.play(say.sound);
          this.scene.bar.cue(say, readMs);
        },
        headAt: (who) => this.scene.bar.headAt(who),
        get site() {
          return app.site;
        },
        get places() {
          return app.scene.bar.places;
        },
        travel: (site) => this.travel(site),
        startCup: () => {
          // Auf der Bühne des Palasts geht es um die Krone.
          const site = this.site === 'palast' ? 'palast' : 'halle';
          this.change((save) => void (save.career = startCup(save.career, cupAt(site))));
          this.travel(site);
        },
        heave: () => {
          this.scene.heave(HEAVE_MS);
          this.audio.play('creak', { gain: 0.9 });
          this.clock.after(1700, () => this.audio.play('creak', { gain: 0.6, rate: 0.85, pan: 0.5 }));
        },
        get outside() {
          return app.outside;
        },
        breathe: (motif) => {
          this.scene.bar.leanToGlass();
          this.scene.street?.breathe(1, motif);
          this.audio.play('exhale', { gain: 0.6 });
          this.change((save) => void (save.pub = { ...pubOf(save), breaths: pubOf(save).breaths + 1 }));
        },
        get evening() {
          return app.evening;
        },
        power: (on) => this.power(on),
        celebrate: (cake) => {
          this.scene.bar.cheer();
          this.crowd(0.8);
          if (!cake) return;
          this.audio.play('exhale', { gain: 0.7 });
          this.clock.after(420, () => this.scene.bar.evening.burn(false));
        },
        unveil: () => {
          this.change((save) => void (save.arcade = { ...arcadeOf(save, localDay()), night: true }));
          this.audio.play('whoosh');
          this.clock.after(260, () => this.audio.play('tin'));
          this.clock.after(700, () => this.audio.play('jackpot'));
          this.scene.unveil();
        },
        toot: () => {
          this.audio.play('horn', { gain: 0.9 });
          // Draußen antwortet ein Schiff.
          this.clock.after(3100, () => this.site === 'hafen' && this.audio.play('horn', { gain: 0.16, rate: 0.8, pan: 0.7 }));
        },
        wave: () => {
          this.scene.bar.wave();
          this.crowd(1);
        },
        parade: () => {
          this.scene.bar.parade();
          this.crowd(1);
          this.clock.after(2600, () => this.scene.bar.isOpen && this.crowd(0.7));
        },
        whereabouts: () => this.scene.bar.whereabouts,
        routeTo: (id) => this.scene.bar.routeTo(id),
        portrait: (canvas) => this.scene.bar.draw(canvas),
        halt: () => this.scene.bar.halt(),
        hurry: () => this.scene.bar.hurry(),
        stay: () => this.scene.bar.stay(),
        onDuel: () => undefined,
        onArrive: () => undefined,
        onSigns: () => undefined,
        turn: (yaw, pitch) => this.scene.bar.turn(yaw, pitch),
        zoom: (by) => this.scene.bar.zoom(by),
        center: () => this.scene.bar.center(),
        address: (id) => this.scene.bar.address(id),
        approach: (id) => this.scene.bar.walkTo(id),
        get mat() {
          return app.scene.bar.mat !== null;
        },
        pick: () => {
          if (this.scene.bar.pick()) this.audio.play('ui');
        },
        get cat() {
          return app.scene.bar.petsCat;
        },
        pet: () => this.scene.bar.pet(),
        steer: (steering) => this.scene.bar.steer(steering),
        onJump: (run) => run(),
        onReady: () => undefined
      },
      reset: () => {
        // Sonst bucht das Schließen des Matches die offene Aufnahme in den frischen Stand.
        this.recorder = null;
        this.extras.end();
        this.honours = [];
        // Beim Schließen sichert sich das Match noch einmal. Danach wird gelöscht.
        this.closeMatch();
        this.store.reset();
        this.saved.clear();
        this.ui.forget();
        this.applySave();
        this.ui.router.home();
      },
      tell: (text, sub) => this.ui.tell(text, sub),
      adopt: (save, matches) => this.swapSave(save, matches),
      sync: () => this.store.refresh(),
      get previous() {
        return app.store.previous?.save ?? null;
      },
      goBack: () => {
        const { previous } = this.store;
        if (previous) this.swapSave(previous.save, previous.matches);
      },
      get update() {
        return app.newVersion;
      },
      install: this.install,
      full: this.full,
      get turn() {
        const { match } = app;
        return match?.seats[match.seat].profile ?? 'owner';
      },
      paintBoard: (paint) => this.scene.paintBoard(paint),
      preview: (who, match, board = 'steel') => {
        if (this.runner) return;
        this.showBoard(board);
        this.setVenue(match ?? null, board);
        void this.show.present(match ? inPawn(this.save, match.opponent) : typeof who === 'string' ? inPawn(this.save, { id: who, baseId: who, palette: {} }) : who);
      }
    };
    this.ui = new Shell(root, port, {
      onSkip: () => this.skip(),
      onBank: () => this.runner?.send({ t: 'bank' }),
      onSpark: () => this.toggleSpark(),
      onBreath: () => this.breathe(),
      onHelper: () => this.callCorner(),
      onPlayer: (seat) => void this.showPlayer(seat),
      onDeed: () => this.audio.play('errand'),
      onSkipTutorial: () => this.endTutorial(() => this.ui.router.leave()),
      onScreen: (id, view) => this.onScreen(id, view),
      hasMatch: () => this.runner !== null
    });

    this.scene = new BoardScene(this.ui.canvasHost, this.ui.hud.stage, {
      quality: this.save.settings.quality,
      reducedMotion: prefersReducedMotion(this.save.settings.reducedMotion),
      handedness: this.save.owner.handedness
    });
    this.scene.bar.onJump = (run) => port.bar.onJump(run);
    this.onBarReady = () => port.bar.onReady();
    this.scene.bar.onArrive = (id) => port.bar.onArrive(id);
    this.scene.bar.onStep = (gain, pan) => this.audio.play('step', { gain: gain * STEP_GAIN, pan, rate: 0.95 + Math.random() * 0.1 });
    this.scene.bar.onHit = ({ thrown: { settled, flightMs }, stuck }, set, gain, pan) => {
      const { x, y } = settled.point;
      const [sound] = impactSounds({
        settled,
        wireDistanceMm: STEEL.wireDistance(settled.point),
        nearestStuckMm: Math.min(...stuck.map((other) => Math.hypot(x - other.x, y - other.y))),
        speedMs: (STEEL.ocheM / flightMs) * 1000,
        weightG: set.stats.weightG
      });
      this.audio.play(sound.id, { gain: sound.gain * gain, rate: sound.rate, pan });
    };
    let ringing = (): void => undefined;
    guitar.tune = () => this.audio.prepareGuitar();
    guitar.mute = () => ringing();
    guitar.play = ({ sound, tone }) => {
      // Der nächste Anschlag beendet den vorigen, wie auf echten Saiten.
      ringing();
      ringing = this.audio.play(sound, { rate: 2 ** (tone / 12) });
    };
    this.scene.bar.finds.onFind = (id) => this.pocket(id);
    this.scene.bar.cat.onSound = (id) => this.audio.play(id, { gain: id === 'purr' ? 0.9 : 0.5 });
    this.scene.bar.evening.onBig = () => {
      this.crowd(0.25);
      this.scene.bar.cheer();
    };
    this.scene.bar.onPet = () => this.change((save) => void (save.pub = { ...pubOf(save), pets: pubOf(save).pets + 1 }));
    this.scene.bar.onToast = () => this.ambience.shot('glas', 0.5, 1.05);
    this.onBarDuel = () => port.bar.onDuel();
    this.onBarFrame = () => port.bar.onSigns(this.scene.bar.signs(), this.scene.bar.near);
    this.scene.sight = () => this.outside;
    this.scene.onGraphics = (there) => {
      this.input.cancel();
      if (there) this.clock.resume('graphics');
      else this.clock.pause('graphics');
      this.ui.setGraphicsLost(!there);
    };
    // Die Punkte kleben am Einschlag. Nach einem Schnitt stünden sie irgendwo im Bild.
    this.scene.drill.onBeat = () => {
      if (this.match && !this.match.paused && this.match.phase === 'aiming') this.audio.play('tick', { gain: 0.5 });
    };
    this.scene.onCut = () => this.ui.hud.clearHit();
    this.show = new RivalShow(this.scene, this.clock);
    this.faces = new FaceCache(this.scene.selfPortrait);
    this.show.onTouch = () => this.audio.play('thud', { gain: 0.35, rate: 0.72 });
    this.replay = new ThrowReplay(this.scene, this.clock);
    this.bigThrow = new BigThrow(this.replay, {
      set: () => this.ownDart() as DressedSet,
      clip: () => this.throwClip,
      keen: () => hasTalent(rpgOf(this.save), 'zeitlupe'),
      ready: () => this.show.isThere && !this.isCalm,
      landed: (point, field) => {
        this.scene.pulseImpact({ kind: 'stuck', field, score: field.score, point });
        this.audio.play('good', { gain: 0.5, rate: 0.8 });
      },
      started: () => {
        this.scene.lowerArm();
        this.audio.play('whoosh', { rate: 0.5 });
      }
    });
    this.nerves = new PulseShow({
      hud: this.ui.hud,
      audio: this.audio,
      scene: this.scene,
      felt: (match, seat) => this.feltAt(match, seat),
      calm: () => this.isCalm,
      vibration: () => this.save.settings.vibration,
      knows: () => this.save.tips?.includes('puls') === true
    });
    this.corner = new CornerShow({ hud: this.ui.hud, scene: this.scene, clock: this.clock, calm: () => this.isCalm });
    this.ui.hud.photo.use(this.scene.snapshot);
    this.input = new ThrowInput(this.ui.hud.stage, this.keys, {
      canAim: () => !this.clock.paused && !this.lessonsOver && this.match?.seats[this.match.seat].kind === 'human',
      canHold: () => this.canHold,
      boardAt: (x, y) => this.scene.boardAt(x, y),
      pressToThrow: () => this.save.settings.pressToThrow,
      onThrow: (aim, holdMs, kind, from) => this.throwDart(aim, holdMs, kind, from),
      onBank: () => this.runner?.send({ t: 'bank' }),
      onSpark: () => this.toggleSpark(),
      onBreath: (down) => this.ui.hud.breath.hold(down),
      onHelper: () => this.callCorner(),
      canSkip: () => !this.clock.paused && this.ui.hud.isSkippable,
      onSkip: () => this.skip(),
      onAbort: (reason) => {
        this.probe?.onAbort(reason);
        this.notice(reason === 'early' ? strings.msg.early : strings.msg.released, strings.msg.ready);
      }
    });
    this.keys.push({
      onKeyDown: (event) => {
        // Im Match bricht Escape nur den Wurf ab, dort führt der Knopf ins Menü.
        // Offene Dialoge schließen sich selbst.
        if (event.key !== 'Escape' || document.querySelector('dialog[open]') || ['home', 'match'].includes(this.ui.router.current)) return false;
        this.ui.router.back();
        return true;
      }
    });
    this.debug = debugEnabled() ? new DebugOverlay(this.scene.info) : null;
    this.cloud = this.debug ? new HitCloud() : null;
    if (this.debug) Object.assign(window, { dartStrike: this });
  }

  private get save(): SaveV2 {
    return this.store.data;
  }

  private get match(): MatchState | null {
    return this.runner?.state ?? null;
  }

  private get canHold(): boolean {
    return !this.clock.paused && !this.lessonsOver && this.match?.phase === 'aiming';
  }

  /** Wer gerade wirft, bringt eigene Hilfe, Hand und Darts mit. */
  private get thrower(): PlayerProfile {
    return this.save[this.throwerId];
  }

  private get throwerId(): ProfileId {
    const { match } = this;
    return match?.seats[match.seat].profile ?? 'owner';
  }

  /** Schreibt jedem Menschen Pfeil und Werte an den Platz. Danach ändert sich im Match nichts mehr daran. */
  private equipped(cfg: MatchConfig): MatchConfig {
    const { format } = cfg;
    const seats = cfg.seats.map((seat): SeatConfig => {
      if (!seat.profile || seat.trial) return seat;
      const own = seat.profile === 'owner' && !format.fair;
      return { ...seat, ...(seat.profile === 'owner' && { honour: honourOf(this.save) }), gear: own ? ownGear(lentTo(this.save, format.borrowed)) : plainGear(this.save[seat.profile].dart.barrelId) };
    });
    const rpg = rpgOf(this.save);
    const perks = {
      ...(hasTalent(rpg, 'langeLeitung') && { time: true as const }),
      ...(hasTalent(rpg, 'nachgluehen') && { glow: true as const }),
      ...(hasTalent(rpg, 'zweiteChance') && { second: true as const })
    };
    const { perks: _old, pressure: _was, swell: _sea, tent: _noise, ...bare } = format;
    const pressure = pressureFor(this.save, matchOf(this.save, cfg.matchId), format, seats);
    // Der Ort steht schon fest, wenn das Match beginnt. Danach bleiben Seegang und Zeltstimmung Teil des Matches, auch nach dem Fortsetzen.
    const plain: MatchFormat = { ...bare, ...(pressure && { pressure }), ...(this.venue === 'hafen' && !isTraining(format.mode) && { swell: true as const }), ...(this.venue === 'zelt' && !isTraining(format.mode) && { tent: true as const }) };
    const alone = seats.filter(({ profile }) => profile !== null).length === 1;
    return { ...cfg, seats, format: alone && !format.fair && Object.keys(perks).length > 0 ? { ...plain, perks } : plain };
  }

  /** Dieser Dart kann das Leg beenden. */
  private isFinishing(state: MatchState): boolean {
    const left = state.playoff ? null : restOf(state, state.seat);
    return left !== null && isFinishDart(left.rest, left.out);
  }

  /** Der Augenblick, nach dem sich Eigenart und Nerven richten. */
  private momentAt(match: MatchState, aim: PointMm, finishing: boolean): Moment {
    const last = match.visitDarts[match.visitDarts.length - 1];
    const aimed = boardOf(match.format).fieldAt(aim);
    return { dart: match.dartInVisit, missed: last !== undefined && isMissed(last), aimed, finishing, again: this.knack.isAgain(aimed), visit: 1 + Math.floor(match.unitDarts[match.seat] / 3) };
  }

  /** Greift die Eigenart gerade? Dann leuchtet der Dart in der Hand und ihr Name steht über der Scheibe. */
  private isKnackOn(match: MatchState, aim: PointMm): boolean {
    return this.knack.isOn(match.seats[match.seat].gear, this.momentAt(match, aim, false), this.thrower.assist);
  }

  /** Was Training und Eigenart an genau diesem Dart ändern. */
  private tweak(aim: PointMm): Tweak {
    const { match } = this;
    const gear = match?.seats[match.seat].gear;
    if (!match || !gear) return NO_TWEAK;
    const { mode } = match.format;
    const strain = mode === 'drill' ? drillStrain(match.mode as DrillState) : null;
    const tweak = tweakOf(gear, this.momentAt(match, aim, strain?.finishing ?? this.isFinishing(match)));
    return strain ? { ...tweak, sway: tweak.sway * strain.sway, tiredMs: tweak.tiredMs + strain.tiredMs } : withBoost(onSwell(underPressure(onHouse(tweak, match.format, match.seat), this.feltIn(match)), match, this.thrower.assist), this.boostAt(match, aim));
  }

  /** Druck auf den, der hier gerade wirft, 0 bis 1. Wird in jedem Bild gebraucht, darum gemerkt. */
  private feltIn(match: MatchState): number {
    const { assist } = this.thrower;
    if (this.feltMemo?.match !== match || this.feltMemo.assist !== assist) this.feltMemo = { match, assist, felt: match.seats[match.seat].kind === 'human' ? feltBy(match, match.seat, assist) : 0 };
    return this.feltMemo.felt;
  }

  /** Die Sprechblase am Knopf hat ihren Dienst getan. */
  private knowPulse(): void {
    if (this.ui.hud.breath.note.hidden) return;
    this.change((save) => void (save.tips = [...(save.tips ?? []), 'puls']));
    this.nerves.hint(false);
  }

  /** Druck auf einen Platz, wie ihn die Anzeige zeigt. */
  private feltAt(match: MatchState, seat: number): number | null {
    const { profile, rivalId } = match.seats[seat];
    if (!match.pulse || rivalId === MACHINE) return null;
    return profile ? feltBy(match, seat, this.save[profile].assist) : nervesOf(match, seat).felt;
  }

  private breathe(): void {
    const { match } = this;
    if (!match || !canBreathe(match, this.feltIn(match))) return;
    this.runner?.send({ t: 'breathe' });
    if (this.match?.pulse?.breathed !== true) return;
    this.nerves.relieve();
    this.corner.react(whoOf(match, match.seat), { clip: null, expression: 'relief' });
    this.knowPulse();
    buzz('land', this.save.settings.vibration);
    this.syncHud();
  }

  /** Einmal im Match hilft, wer in der eigenen Ecke steht. */
  private callCorner(): void {
    const { match } = this;
    if (!match || !canCall(match, this.feltIn(match))) return;
    this.runner?.send({ t: 'corner' });
    if (!this.match?.pulse?.called) return;
    this.ui.hud.helper.say(match.seed);
    this.nerves.relieve();
    this.corner.react(whoOf(match, match.seat), { clip: null, expression: 'relief' });
    buzz('land', this.save.settings.vibration);
    this.syncHud();
  }

  /** Der Kniff, falls er scharf ist und zu diesem Ziel passt. */
  private boostAt(match: MatchState, aim: PointMm): Boost | null {
    const style = match.spark?.armed ? styleAt(match) : null;
    return style && fitsStyle(style, boardOf(match.format).fieldAt(aim), planField(match)) ? boostOf(style, this.thrower.assist) : null;
  }

  /** Was gerade hilft, steht über der Scheibe: erst der Kniff mit seinem Ziel, dann die Eigenart. */
  private helpAt(match: MatchState, aim: PointMm): string | null {
    const names = [match.spark?.armed ? sparkLabel(match, boardOf(match.format).fieldAt(aim)) : null, this.isKnackOn(match, aim) ? this.knackName : null];
    return names.filter((name) => name !== null).join(' · ') || null;
  }

  private readonly nerves: PulseShow;
  private readonly corner: CornerShow;
  private feltMemo: { match: MatchState; assist: AssistId; felt: number } | null = null;

  private toggleSpark(): void {
    const armed = this.match?.spark?.armed;
    this.runner?.send({ t: 'spark' });
    if (this.match?.spark?.armed === armed) return;
    this.audio.play('tick', { gain: 0.6, rate: armed ? 0.8 : 1.3 });
    buzz('land', this.save.settings.vibration);
    this.syncHud();
  }

  /** Der eigene Pfeil mit Teilen, Veredelung und den Werten dieses Matches. Wird in jedem Bild gebraucht, darum gemerkt. */
  private ownDart(): DartSet {
    const { match, save } = this;
    const gear = match?.seats[match.seat].gear;
    const key = `${save.revision}|${this.throwerId}|${match?.matchId}|${match?.seat}`;
    if (this.dartMemo?.key === key) return this.dartMemo.set;
    const dressed = this.throwerId === 'owner' ? this.dressed(gear?.set ?? this.thrower.dart.barrelId, match?.seats[match.seat].trial) : dartSetById(gear?.set ?? this.thrower.dart.barrelId);
    this.dartMemo = { key, set: gear ? { ...dressed, stats: gear.stats } : dressed };
    return this.dartMemo.set;
  }

  /** `trial` sind Teile aus dem Laden, nur zum Ausprobieren angesteckt. */
  private dressed(setId: string, trial?: Parts): DressedSet {
    return dressedSet(this.save, setId, trial && { ...gearFor(this.save, setId), parts: trial });
  }

  /** Alle Darts, die in diesem Match fliegen werden. */
  private dartsIn({ seats }: MatchState): { set: DartSet; own: boolean }[] {
    return seats.map(({ profile, gear, rivalId, trial, ghost }) => {
      // Der Geist warf mit den eigenen Pfeilen.
      if (ghost) return { set: this.dressed(this.save.owner.dart.barrelId), own: false };
      if (!profile) return { set: dartSetById(this.career?.opponent.dart ?? rivalById(rivalId ?? '').dart), own: false };
      const id = gear?.set ?? this.save[profile].dart.barrelId;
      return { set: profile === 'owner' ? this.dressed(id, trial) : dartSetById(id), own: true };
    });
  }

  /** Dart des Werfers oder seines Gegners. */
  private dartOf(bot: boolean): DartSet {
    const { match } = this;
    const rivalId = bot && match ? (match.seats[match.seat].rivalId ?? match.seats.find((seat) => seat.rivalId !== null)?.rivalId) : null;
    return rivalId ? dartSetById(this.career?.opponent.dart ?? rivalById(rivalId).dart) : this.ownDart();
  }

  /** Spielerkarte am Porträt. Solange sie offen ist, steht das Match. */
  private async showPlayer(seat: number): Promise<void> {
    if (!this.match || this.match.holding || this.tutorial || this.clock.paused) return;
    this.input.cancel();
    this.clock.pause('card');
    const body = h('div', {});
    const draw = (isOpen = false): void => {
      const { match, save } = this;
      const entry = match?.seats[seat];
      if (!match || !entry) return;
      const canvas = entry.profile === 'owner' ? this.scene.selfPortrait : null;
      const dart = this.dartsIn(match)[seat].set;
      const card = playerCard({
        save, match, seat, dart,
        portrait: canvas ? copyOf(canvas) : stillOf(entry),
        strip: this.scene.stripPicture(dart, () => draw(isOpen)),
        visits: this.history.flatMap((visit) => (visit.seat === seat && visit.points !== null ? [visit.points] : [])),
        rivalId: entry.rivalId === null ? null : (this.career?.opponent.id ?? entry.rivalId),
        strength: entry.rivalId === null || this.isMachine(entry) ? null : (this.career?.opponent.strength ?? rivalById(entry.rivalId).strength + entry.strengthOffset)
      }, (setId) => {
        this.changeDarts(seat, setId);
        draw(true);
      });
      if (isOpen) card.querySelector('details')?.setAttribute('open', '');
      body.replaceChildren(card);
    };
    draw();
    await openDialog({ title: this.match.seats[seat].name, text: '', body: [body], actions: [{ label: playerCardText.close, value: null, kind: 'primary' }], cancelValue: null, kind: 'player' });
    this.clock.resume('card');
  }

  /** Andere Pfeile zwischen zwei Aufnahmen. Sie bleiben auch nach dem Match in der Hand. */
  private changeDarts(seat: number, setId: string): void {
    const { match } = this;
    const profile = match?.seats[seat].profile;
    if (!match || !profile || !mayChangeDarts(match, seat)) return;
    this.runner?.send({ t: 'gear', seat, gear: gearWith(this.save, profile, setId, match.format.fair === true) });
    this.change((save) => void (save[profile].dart.barrelId = setId));
    if (this.recorder?.seat === seat && this.match) this.recorder = withDarts(this.recorder, this.match);
    this.runner?.keep();
    this.audio.play('tick', { gain: 0.8 });
    if (match.seat === seat && match.phase === 'aiming') this.scene.syncDart(this.dartOf(false));
    this.syncHud();
  }

  /** Oben links steht das eigene Gesicht, auch vor dem ersten Match. Fehlt es noch, kommt die Figur kurz vor die Kamera und geht wieder. */
  private sitForPortrait(): void {
    const spec = this.figureOf('owner');
    const look = JSON.stringify(spec);
    if (this.runner || this.faces.has(look)) return;
    this.scene.onSelfie = () => {
      this.scene.onSelfie = () => undefined;
      this.faces.keep(look);
      // Erst nach dem laufenden Bild. Hat inzwischen ein Match begonnen, wird die Figur gebraucht.
      queueMicrotask(() => !this.runner && void this.scene.self.load(null));
    };
    void this.show.loadSelf(spec);
  }

  private figureOf(who: ProfileId): FigureSpec {
    const { avatar, handedness, posture } = this.save[who];
    const spec = { ...avatarSpec(who === 'owner' ? ownAvatar(this.save) : avatarOf(who, avatar), handedness, who === 'owner' ? shirtStars(rpgOf(this.save)) : 0), posture };
    return who === 'owner' ? adorned(spec, this.save) : spec;
  }

  private armOf(who: ProfileId): FigureSpec {
    return armSpec(who === 'owner' ? ownAvatar(this.save) : avatarOf(who, this.save[who].avatar));
  }

  private get assist(): Assist {
    const own = ASSISTS[this.thrower.assist];
    // Ohne Ring lässt sich der richtige Moment nicht zeigen.
    return this.tutorial && !own.showRing ? ASSISTS.locker : own;
  }

  private get lessonsOver(): boolean {
    return this.tutorial !== null && lessonOf(this.tutorial) === null;
  }

  mount(): void {
    onMotionChange(() => this.applySave());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.input.cancel();
        this.runner?.keep();
        this.clock.pause('tab');
        this.audio.suspend();
      } else {
        this.clock.resume('tab');
        this.audio.resume();
        this.checkDay();
      }
    });
    // Musik gibt es schon im Menü. Welche Geste den Ton freigibt, ist je Browser verschieden.
    for (const type of ['pointerdown', 'pointerup', 'click', 'keydown']) window.addEventListener(type, () => this.audio.unlock(), { capture: true, passive: true });
    // In der App und bei Stammgästen erlaubt der Browser Ton auch ohne Geste. Sonst wartet er hier nur auf die erste.
    void loadingDone.then(() => document.hidden || this.audio.unlock());
    this.clock.onStep((dtMs, nowMs) => this.step(dtMs, nowMs));
    this.applySave();
    this.ui.router.start();
    const first = startScreen(window.location.search);
    if (first) this.ui.router.go(first);
    else if (barWanted()) this.ui.router.go('bar');
    this.install.onChange(() => this.ui.refreshInstall());
    // Die Tafel im Match ist hier noch nicht zu sehen.
    if (this.saveStatus !== 'ok') this.ui.tell(strings.msg[this.saveStatus]);
    this.offline = setupOffline((apply) => {
      this.newVersion = apply;
      if (this.ui.router.current === 'home') this.ui.refreshHome();
    }, this.install);
    this.store.onLost = () => {
      this.isSaveLost = true;
      this.ui.tell(strings.trouble.lost.title);
    };
    runLoop((now) => this.tick(now), () => void tellBroken());
  }

  /** Für `?messen`: holt wie mit der Taste aus und wirft auf die Triple 20. */
  measurePort(): MeasurePort {
    const app = this;
    const { machine } = this.input;
    this.probe = {
      go: (screen) => (screen === 'home' ? this.ui.router.home() : this.ui.router.go(screen)),
      play: (request) => this.play(request),
      get canHold() {
        return app.canHold;
      },
      hold: () => {
        machine.setAim(aimPoint('T20'));
        if (app.canHold) machine.down({ x: 0, y: 0 }, performance.now(), 'key');
      },
      release: () => {
        const event = machine.up(performance.now());
        if (event.type === 'throw') this.throwDart(event.aim, event.holdMs, event.kind, event.from);
      },
      get quality() {
        return `${app.save.settings.quality}/${resolveQuality(app.save.settings.quality)}`;
      },
      get drawn() {
        return app.scene.info.render;
      },
      saveMs: () => {
        const from = performance.now();
        const key = 'dart-strike-messung';
        for (let i = 0; i < 2; i += 1) window.localStorage.setItem(key, JSON.stringify(this.save));
        window.localStorage.removeItem(key);
        this.store.update(() => undefined);
        return performance.now() - from;
      },
      onThrow: () => undefined,
      onAbort: () => undefined
    };
    return this.probe;
  }

  /** Ein Bild. Prüfskripte rufen das unter ?debug im Zeitraffer direkt auf. */
  tick(now: number): boolean {
    const pace = this.paceNow();
    const isDue = this.pacer.due(now, pace);
    if (isDue) this.debug?.begin();
    const dtMs = Math.min(now - this.lastFrame, 100);
    if (isDue && this.runner && !this.clock.paused) this.governor.frame(this.pacer.sinceMs, !document.hidden);
    if (isDue) this.barGovernor?.frame(this.pacer.sinceMs, !document.hidden);
    if (this.barGovernor && this.scene.bar.isResting) this.tuneBar(this.barGovernor);
    this.input.frame(now, dtMs);
    if (this.tutorial && this.canHold) this.teach({ t: 'aim', aim: this.input.machine.aim, dtMs });
    this.lastFrame = now;
    const before = this.clock.renderMs;
    this.clock.frame(now);
    this.barMs += this.clock.renderMs - before;
    if (this.barGovernor && isDue) this.scene.strollBar(Math.min(this.barMs, MOST_BAR_MS));
    if (isDue) this.barMs = 0;
    // Kommen beide in diesem Bild an der Scheibe an, ist die Bar schon zu und die Lautstärke zurückgestellt.
    if (this.barGovernor && isDue) {
      this.onBarFrame();
      const { voices, music } = this.scene.bar.hearing;
      // Ohne Strom schweigt die Musikbox.
      this.ambience.place(voices, music * (this.evening?.isDark ? 0 : 1));
    }
    this.showAim(now);
    this.replay.frame();
    for (const flight of this.flights.active) {
      this.scene.updateFlight(flight.id, flight.path, this.clock.renderMs - flight.startMs);
    }
    if (!isDue) return false;
    this.scene.render();
    this.ui.hud.paintLed();
    this.debug?.end(now);
    return true;
  }

  /** Ein Automat verdeckt die Halle ganz, dann braucht sie niemand zu zeichnen. */
  private isAtCabinet = false;

  /** Wie oft gerade gezeichnet werden muss. */
  private paceNow(): Pace {
    const { current } = this.ui.router;
    if (this.isHonouring || this.isAtCabinet) return 'none';
    if (STILL_SCREENS.includes(current) || this.clock.paused) return 'still';
    if (current === 'bar') return this.scene.bar.isMoving ? 'lively' : 'smooth';
    if (!this.match || current !== 'match') return 'menu';
    return this.canHold || this.flights.active.length > 0 || this.replay.isOn ? 'full' : 'smooth';
  }

  private beat = -1;

  /** Zeigt Ziel, Schwanken und Ring. Genau dieses Schwanken zählt beim Loslassen. */
  private showAim(now: number): void {
    const { match } = this;
    if (!match) return;
    const { machine } = this.input;
    const holding = machine.state === 'holding';
    const holdMs = machine.holdMs(now);
    const params = throwParams(this.dartOf(false).stats);
    const { assist } = this;
    // Während des Haltens gilt das Ziel vom Ausholen. Sonst spränge die Hand, sobald das Gegenhalten ein Feld verlässt.
    const target = holding ? machine.start : machine.aim;
    const tweak = this.tweak(target);
    const help = this.canHold ? this.helpAt(match, target) : null;
    this.scene.glowDart(help !== null && (this.isKnackOn(match, target) || this.boostAt(match, target) !== null));
    this.ui.hud.setKnack(help);
    const swayMm = params.swayMm * assist.sway * tweak.sway;
    machine.swayMm = swayMm;
    if (holding) {
      const key = dartKey(match);
      const id = JSON.stringify(key);
      if (this.sway?.key !== id) this.sway = { key: id, phases: swayPhases(streamFor(key, 'sway')) };
      this.swayShown = swayAt(holdMs, swayMm, this.sway.phases, tweak.tiredMs);
    } else {
      this.swayShown = NO_SWAY;
    }
    this.scene.drill.hold(holding ? holdMs : null, this.swayShown);
    // Die Taschenuhr zählt mit, wenn der nächste Dart das Leg beenden kann.
    const beat = holding && this.ownBand === 'uhr' && this.isFinishing(match) ? Math.floor(holdMs / WATCH_MS) : -1;
    if (beat > this.beat) this.audio.play('tick', { gain: 0.35, rate: beat % 2 ? 1.15 : 1.4 });
    this.beat = beat;
    const human = match.seats[match.seat].kind === 'human';
    // Der Zoom bleibt bis zum Einschlag stehen.
    this.scene.focus(holding || (human && this.flights.active.length > 0) ? machine.aim : null);
    // Der Ring zeigt die echte Zeit. Die Kalibrierung gleicht erst beim Wurf aus, sonst höbe sie sich selbst auf.
    const inWindow = holding && assist.showRing && evaluateTiming(holdMs, 0, params.windowMs * tweak.window, assist).effectiveMs === 0;
    this.scene.setAim(
      {
        aim: { x: machine.aim.x + this.swayShown.x, y: machine.aim.y + this.swayShown.y },
        ring: holding && assist.showRing ? ringProgress(holdMs) : null,
        inWindow,
        dimmed: !this.canHold,
        sway: this.swayShown,
        ...(holding && this.sway && { trail: swayTrail(holdMs, swayMm, this.sway.phases, tweak.tiredMs) }),
        window: assist.timing > 0 ? (params.windowMs * tweak.window * assist.window) / FIRST_RING_MS : 0,
        // Beim Probewurf sieht man auch, wie eng die Darts zusammenbleiben.
        ...(match.seats[match.seat].trial && this.canHold && { spreadMm: TWO_THIRDS * params.residualMm * tweak.residual })
      },
      holding ? Math.min(holdMs / 1000, 1) : 0
    );
  }

  private calibrationMs(kind: InputKind): number {
    return new Calibration(this.thrower.timingErrorsMs[kind]).offsetMs;
  }

  private step(dtMs: number, nowMs: number): void {
    this.flights.step(nowMs);
    if (this.input.machine.state !== 'holding') this.scene.drill.idle(dtMs);
    this.scene.animate(dtMs);
    this.ui.hud.setMessage(this.messages.tick(nowMs));
    this.syncTime();
    this.nerves.step(dtMs, this.match);
    if (this.match?.phase === 'aiming') this.corner.feel(this.feltAt(this.match, this.match.seats.findIndex(({ profile }) => profile === 'owner')));
  }

  /** Uhr und wandernde Lichter ändern sich auch ohne Wurf. */
  private syncTime(): void {
    const { match } = this;
    if (!match || match.paused) return;
    const { timeLimitMs, tick } = engineFor(match.format.mode);
    if (!timeLimitMs && !tick) return;
    const targets = tick ? (lightsOf(match)?.targets.join() ?? '') : '';
    const shown = `${timeLimitMs ? Math.ceil(match.clockMs / 1000) : ''}|${targets}|${tick ? arcadeTip(match) : ''}`;
    if (shown === this.shownTime) return;
    this.shownTime = shown;
    if (match.format.mode === 'memory' && match.phase === 'aiming' && targets) this.audio.play('arcadeTurn', { gain: 0.6, rate: 0.8 + (Number(targets.split(',')[0]) % 20) * 0.05 });
    this.syncHud();
  }

  /** Setzt einen anderen Spielstand ein, `matches` sind seine offenen Matches. */
  private swapSave(next: SaveV2, matches: readonly unknown[]): void {
    // Was noch offen ist, gehört dem alten Stand und wird dort zu Ende gebucht.
    this.closeMatch();
    this.keepHonours();
    const status = this.store.replace(onThisDevice(next, this.save), this.saved.list());
    if (status === 'newerVersion' || status === 'full') return this.ui.tell(status === 'full' ? transferText.full : strings.msg.newerVersion);
    this.saved.restore(matches);
    this.honours = [...(this.save.unseen ?? [])];
    this.freshRival = null;
    this.ui.forget();
    this.applySave();
    this.ui.router.home();
    this.ui.tell(transferText.done, status === 'ok' ? '' : transferText.failed);
  }

  private notice(text: string, sub = ''): void {
    this.messages.push({ kind: 'dart', text, sub }, this.clock.nowMs);
  }

  // --- Match ---------------------------------------------------------------

  /** Menüs über einem laufenden Match halten es an, alle anderen beenden es. Gesichert ist es nach jedem Dart. */
  private onScreen(id: ScreenId, view: HTMLElement): void {
    this.input.cancel();
    this.awake.set(id === 'match' || id === 'bar');
    this.offline?.setBusy(id === 'match' || id === 'bar');
    if (id !== 'bar') this.leaveBar();
    if (id === 'match') {
      this.clock.resume('menu');
    } else if (this.runner && ['settings', 'help', 'credits'].includes(id)) {
      this.clock.pause('menu');
    } else {
      this.closeMatch();
      this.clock.resume('menu');
      this.syncDay();
      this.settleAwards();
      this.honour();
      if (this.isSaveLost) void tellLost(this.port);
      this.isSaveLost = false;
    }
    this.scene.setFreeArea(view);
    if (id === 'home') this.site = 'kneipe';
    if (id === 'bar') this.enterBar();
    // Wer aus einer Szene hinausgeht, findet beim nächsten Mal wieder den gewöhnlichen Raum vor.
    else if (this.scenery || this.evening) {
      this.scenery = this.evening = null;
      this.scene.stage.setCandle(this.match?.format.dim === true, true);
    }
    if (id === 'training') this.scene.drill.prepare();
    if (id === 'workshop') this.audio.prepareBench();
    this.setMood();
  }

  // --- Bar -------------------------------------------------------------------

  /** Die Szene der Geschichte, die gerade aufgebaut ist. */
  private scenery: SceneSet | null = null;

  private stageScene(scene: SceneSet | null): void {
    this.scenery = scene;
    if (scene) this.audio.prepareTale();
    if (scene) this.site = scene.site === 'zelt' ? 'kneipe' : scene.site;
    if (this.barGovernor) this.travel(this.site);
  }

  /** Wer in der Szene steht, sonst ist alles wie an einem gewöhnlichen Abend. */
  private sceneCall(scene: SceneSet): BarCall {
    const guests = scene.cast.map(({ who }) => ({ id: who, spec: this.look(who) }));
    const none = { talks: [], remark: () => null, welcome: null, game: null };
    if (scene.site === 'zelt') return { guests, ...none, honours: null, medals: [], finds: [], decor: [], cup: null, scores: null, scene };
    const call = this.barCall();
    // Zum Schluss hängt die Urkunde schon, auch wenn sie erst danach gebucht wird.
    const decor = scene.isSaved ? this.decorAt('kneipe', true) : call.decor;
    return { ...call, guests, ...none, finds: [], clues: [], decor, scene };
  }

  /** Mit `isWelcome` begrüßt das Publikum, wer auf die Bühne kommt. */
  private enterBar(isWelcome = false): void {
    const { career } = this.save;
    // Nach dem Zurücksetzen sind Halle und Palast wieder zu.
    if (!this.scenery && !siteOpen(career, this.site)) this.site = 'kneipe';
    const where = this.scenery?.site ?? this.site;
    this.venue = where;
    this.tellSponsors();
    this.evening = this.scenery || where !== 'kneipe' ? null : this.tonightIs();
    this.scene.stage.setCandle(this.scenery?.dark === true || this.evening?.isDark === true, true);
    this.showBoard(where === 'spielhalle' ? 'soft' : 'steel');
    this.scene.releaseHidden();
    this.applySpace();
    // Beim Wechsel in den anderen Raum gilt weiter, was in diesem Besuch gemessen wurde.
    this.barGovernor ??= new QualityGovernor(this.governor.tier);
    const visit = (this.barVisit += 1);
    this.scene.lookOut();
    // Die Gäste brauchen den Platz, den die Gegner des letzten Matches noch halten.
    this.show.keep([]);
    this.scene.bar.ownName = this.save.owner.name;
    this.scene.bar.toys = PLUSH.map(({ id }) => id).filter((id) => this.save.arcade?.plush?.[id]);
    void this.scene.enterBar(where, this.figureOf('owner'), this.scenery ? this.sceneCall(this.scenery) : this.barCall()).then(() => {
      // Wer inzwischen gegangen ist, wartet auf den Raum eines späteren Besuchs.
      if (visit !== this.barVisit) return;
      this.freshRival = null;
      this.rockets = Math.max(this.rockets - 1, 0);
      this.someoneLooksIn();
      this.onBarReady();
      if (isWelcome) this.crowd(0.5);
    });
  }

  /** Was heute in der Kneipe los ist. */
  private evening: Evening | null = null;
  /** An diesem Tag ist die Sicherung schon wieder drin. */
  private fixedDay = '';

  private tonightIs(): Evening | null {
    const { career, stats } = this.save;
    const now = new Date();
    const id = FORCE_EVENING ?? eveningAt(now, { games: stats.legsWon + stats.legsLost, crown: kindOf(career.cup) === 'krone' && career.cup?.status === 'running' });
    if (!id) return null;
    const here = this.tonight();
    // Im Fernsehen spielt nur, wer nicht gerade am Tresen sitzt.
    const [a, b] = TV_STARS.filter((star) => !here.includes(star));
    return { id, child: id === 'geburtstag' ? birthdayOf(now, here) : null, isDark: id === 'strom' && this.fixedDay !== localDay(), match: [rivalById(a).name, rivalById(b).name] };
  }

  /** Nach einem Turniersieg steigen draußen Raketen auf, bis zum übernächsten Besuch. */
  private rockets = 0;

  /** Uhrzeit, Wetter und das Plakat zum nächsten Turnier. */
  private get outside(): Outside {
    const { career } = this.save;
    const poster = career.cup ? (kindOf(career.cup) === 'krone' ? 3 : 2) : canStartCrown(career) ? 3 : seasonMatch(career) ? 1 : canStartCup(career) ? 2 : 0;
    return outsideAt(new Date(), { poster, won: this.rockets > 0 });
  }

  /** Ab und zu will der nächste Gegner wissen, wer da übt. */
  private someoneLooksIn(): void {
    if (this.scenery || this.site !== 'kneipe' || !noseAtDoor(this.barVisit)) return;
    const rival = openMatches(this.save.career)[0]?.opponent;
    if (rival && !this.scene.bar.present.includes((rival.baseId ?? rival.id) as FigureId)) void this.scene.street?.peep(rival.portrait ?? rival.id);
  }

  private barCall(): BarCall {
    return isStage(this.site) ? this.stageCall() : this.site === 'spielhalle' ? this.arcadeCall() : this.site === 'hafen' ? this.harbourCall() : this.pubCall();
  }

  /** So viele Gäste sind auf diesem Gerät zu sehen, ohne Kalle oder Lotte. */
  private get visible(): number {
    return GUEST_COUNT[resolveQuality(this.save.settings.quality)] - 1;
  }

  private seat(site: SiteId, guests: readonly FigureId[]): FigureId[] {
    return keepSeat(guests, (this.seated[site] ?? []).slice(0, this.visible), this.save.album?.last?.id);
  }

  /** Wen man heute in der Kneipe wirklich trifft, Kalle zuerst. */
  private tonight(): FigureId[] {
    return ['kalle', ...this.seat('kneipe', pubGuests(this.save)).slice(0, this.visible)];
  }

  /** Wen man an einem Ort heute antrifft, auch ohne dort zu sein. */
  private folk(site: SiteId): FigureId[] {
    if (site === 'kneipe') return this.tonight();
    if (site === 'hafen') return ['enno', ...this.seat(site, harbourGuests(this.save)).slice(0, this.visible)];
    return site === 'spielhalle' ? ['lotte', ...this.seat(site, this.hallGuests()).slice(0, this.visible)] : [];
  }

  /** Wer heute nicht vorn in der Kneipe steht, ist hier. */
  private hallGuests(): FigureId[] {
    const { legsWon, legsLost } = this.save.stats;
    return guestsOf(legsWon + legsLost + 3, null, this.save.album?.last?.id);
  }

  /** Wer im Vorbeigehen etwas sagt und wer gleich beim Eintreten. In der Halle stehen die Turniergegner in fremder Haut. */
  private greeters(present: readonly FigureId[]): Pick<BarCall, 'remark' | 'welcome'> {
    const who = (id: FigureId): string => stageGuest(this.save.career, this.site, id)?.id ?? id;
    const rival = this.freshRival;
    return { remark: (id) => (this.site === 'spielhalle' && Math.random() < 0.6 ? recordTalk(this.save, id) : null) ?? remark(this.save, who(id)), welcome: present.find((id) => who(id) === rival) ?? (this.site === 'spielhalle' && rival === 'lotte' ? 'lotte' : null) };
  }

  private arcadeCall(): BarCall {
    const { bests, owner } = this.save;
    const guests = this.seat('spielhalle', this.hallGuests());
    this.seated.spielhalle = guests;
    const { scores: title, game } = arcadeText;
    return {
      guests: guests.map((id) => ({ id, spec: this.look(id) })), talks: arcadeTalks, ...this.greeters(guests), game: null, honours: null, medals: [], finds: hiddenAt(this.save, 'spielhalle'), clues: cluesAt(this.save, 'spielhalle'), decor: this.decorAt('spielhalle'), cup: null,
      scores: { title, game: game.toLocaleUpperCase('de'), rows: highScores(owner.name, countUpBest(bests)) }
    };
  }

  /** Bei Enno sitzt, wer am Hafen verkehrt, und wer am nächsten Spieltag dort wartet. */
  private harbourCall(): BarCall {
    const guests = this.seat('hafen', harbourGuests(this.save));
    this.seated.hafen = guests;
    return {
      guests: guests.map((id) => ({ id, spec: this.look(id) })), host: this.look('enno'), talks: harbourTalks, ...this.greeters(['enno', ...guests]), game: null, honours: null, medals: [], finds: hiddenAt(this.save, 'hafen'), clues: cluesAt(this.save, 'hafen'), decor: [], cup: null, scores: null
    };
  }

  /** Eine Figur, wie sie heute angezogen ist. */
  private look(id: FigureId): FigureSpec {
    return guestSpec(inPawn(this.save, { id, baseId: id, palette: {} })) ?? FIGURES[id];
  }

  /** Redaktion des Kneipenboten. */
  private readonly newsroom = createNewsroom({
    name: () => this.playerName, own: () => this.figureOf('owner'), look: (id) => this.look(id), shoot: (shot) => this.scene.pressPhoto(shot)
  });
  /** Die Ausgabe zum eben gespielten Match, für die Ergebniskarte. */
  private freshIssue: number | null = null;

  private printIssue(issue: Omit<Issue, 'no'> | null): void {
    if (!issue) return;
    this.store.update((save) => void (save.press = withIssue(pressOf(save), issue)));
    const { issues } = pressOf(this.save);
    this.freshIssue = issues[issues.length - 1].no;
  }

  private pubHonours(): Honours {
    const { career } = this.save;
    const best = bestLeg(this.save);
    return { cups: career.cupsWon, crowns: career.crownsWon, best: best && barText.slate(best.start, best.darts), ...leagueSlate(career, this.playerName) };
  }

  private pubCall(): BarCall {
    const guests = this.seat('kneipe', pubGuests(this.save));
    this.seated.kneipe = guests;
    return {
      guests: guests.map((id) => ({ id, spec: this.look(id) })),
      host: this.look('kalle'),
      talks: [...rumours(this.save, ['kalle', ...guests], (id) => rivalById(id)?.name ?? id), ...(this.evening ? eveningTalks(this.evening.id, ['kalle', ...guests.slice(0, this.visible)]) : []), ...pubTalks(this.save.career)],
      evening: this.evening,
      ...this.greeters(['kalle', ...guests]),
      game: pubGameText,
      honours: this.pubHonours(),
      press: hasPressWall(this.save) ? { key: wallKey(this.save, this.newsroom), ...WALL, paint: (ink) => paintWall(ink, this.newsroom, this.save) } : null,
      medals: this.ownMedals(),
      finds: hiddenAt(this.save, 'kneipe'),
      clues: cluesAt(this.save, 'kneipe'),
      decor: this.decorAt('kneipe'),
      cup: null,
      scores: null
    };
  }

  /** Mit `isSaved` sieht der Pfeil schon aus wie nach dem Ende. */
  private decorAt(site: string, isSaved?: boolean): Prop[] {
    const { career, wallet } = this.save;
    const unlocked = isSaved ? [...wallet.unlocked, ...TALE_GIFTS.map(decorKey)] : wallet.unlocked;
    return [...withPins(withKeepsake(ownedDecor(unlocked, site), flagsOf(career)), sidesDone(career)), ...(site === 'kneipe' ? taleProps(career, isSaved) : [])];
  }

  private ownMedals(): string[] {
    return MEDALS.filter(({ id }) => hasMedal(this.save, id)).map(({ id }) => id);
  }

  private stageCall(): BarCall {
    const { career } = this.save;
    const { site } = this;
    const guests = stageGuests(career, site).map((opponent) => {
      const id = opponent.baseId as FigureId;
      return { id, spec: guestSpec(inPawn(this.save, opponent)) ?? FIGURES[id] };
    });
    const kind = cupAt(site);
    const { title, rounds } = careerText.cups[kind];
    return { guests, talks: hallTalks(guests.map(({ id }) => id)), ...this.greeters(guests.map(({ id }) => id)), game: null, honours: null, medals: [], finds: hiddenAt(this.save, site), clues: cluesAt(this.save, site), decor: [], cup: { title, rounds, plan: cupPlan(career, careerText.cup.you, kind), empty: kind === 'krone' ? barText.palace.noCup : barText.hall.noCup }, scores: null };
  }

  /** Die Sicherung ist wieder drin, oder jemand dreht sie zum Spaß noch einmal heraus. */
  private power(on: boolean): void {
    if (this.evening?.id !== 'strom') return;
    this.evening = { ...this.evening, isDark: !on };
    this.fixedDay = on ? localDay() : '';
    this.audio.play(on ? 'good' : 'fuse', { gain: 0.8 });
    this.scene.stage.setCandle(!on);
    this.scene.bar.evening.burn(!on);
    if (!on) return;
    this.scene.bar.cheer();
    this.crowd(0.7);
  }

  /** Durch die Tür in die Halle oder zurück. Der Bildschirm ist dabei dunkel. */
  private travel(site: SiteId): void {
    // Von draußen, etwa aus dem Laden, steht damit nur fest, wohin der nächste Besuch führt.
    if (!this.barGovernor) {
      this.site = site;
      return;
    }
    const isWelcome = site === 'halle' && this.site !== site;
    this.site = site;
    this.barVisit += 1;
    this.scene.leaveBar();
    this.enterBar(isWelcome);
    this.setMood();
  }

  private leaveBar(): void {
    if (!this.barGovernor) return;
    this.barGovernor = null;
    this.barVisit += 1;
    this.scene.leaveBar();
    this.ambience.place(1, 1);
    void this.scene.setRoom(this.venue);
    // Im Match gilt wieder, was im Match gemessen wurde.
    setMeasuredTier(this.governor.tier, this.governor.tight);
    this.scene.layout();
    this.applyThrower();
  }

  private tuneBar(governor: QualityGovernor): void {
    const tier = governor.decide();
    if (!tier || this.save.settings.quality !== 'auto') return;
    setMeasuredTier(tier);
    this.scene.layout();
    this.scene.bar.setTier(tier);
  }

  /** Die App war offen, während der Tag wechselte. */
  private checkDay(): void {
    if (this.runner || this.shownDay === localDay()) return;
    this.syncDay();
    this.ui.refreshDay();
  }

  /** Neuer Tag, neues Ziel. Nie während eines Matches. */
  private syncDay(): void {
    this.shownDay = localDay();
    // Gerechnet wird auf dem gespeicherten Stand, sonst zahlte ein Ziel nach einem zweiten Tab noch einmal.
    const { daily, career } = withDaily(this.save, localDay());
    if (daily === this.save.daily && career === this.save.career && goalsFor(this.save.goals, daily?.day ?? localDay()) === this.save.goals) return;
    this.store.update((save) => {
      const next = withDaily(save, localDay());
      save.daily = next.daily;
      save.career = next.career;
      save.goals = goalsFor(save.goals, next.daily?.day ?? localDay());
    });
  }

  /** Eine schon entschiedene Turnierrunde geht nicht mehr weiter, etwa wenn ein zweiter Tab sie beendet hat. */
  private openMatches(): MatchState[] {
    const { career } = this.save;
    return this.saved.list().filter(({ matchId }) => (isLeagueId(matchId) ? stepByMatch(career, matchId) !== null : isCardId(matchId) ? cardById(this.save, matchId) !== null : !(isRankedId(matchId) || isStoryId(matchId)) || matchById(career, matchId) !== null));
  }

  /** Nur hier kostet ein offenes Match in Turnier oder Liga den Sieg. Die Oberfläche fragt vorher nach. */
  private discard(matchId: string): void {
    const state = this.saved.find(matchId);
    if (!state) return;
    this.store.update((save) => {
      const lost = forfeit(save, matchId, state.unitsWon[0]);
      if (!lost) return;
      Object.assign(save, lost.save);
      if (lost.end) this.honours.push({ kind: 'season', end: lost.end });
      this.noteSeries(save, matchId, lost.feud);
    });
    this.saved.save(matchId, null);
    this.keepHonours();
    this.settleAwards();
    this.honour();
  }

  /** Ist die Serie entschieden, kommt das Ergebnis zu den Ehrungen. */
  private noteSeries({ career }: SaveV2, matchId: string, result?: FeudResult): void {
    if (!result?.end) return;
    this.honours.push({ kind: 'feud', id: result.id, seed: Number(matchId.split(':')[1]), series: feudOf(career).series[result.id] ?? [0, 0], ...result.end });
  }

  private get playerName(): string {
    return this.save.owner.name || feudText.card.you;
  }

  private resume(matchId: string): void {
    const found = this.saved.find(matchId);
    if (!found) return;
    const state = { ...found, seats: seatsToday(this.save, found) };
    this.open(state.format, state.seats, (runner) => {
      this.bigThrow.hold();
      runner.restore({ ...state, paused: false, holding: false });
      this.bigThrow.reset();
      this.showStuck();
      if (['aiming', 'flight', 'landed', 'botAiming'].includes(state.phase)) this.scene.stage.tension = tensionOf(state);
    }, matchOf(this.save, state.matchId), state.seat);
    // Verlassen, während ein Dart flog: Er fliegt noch einmal, gewertet wird er wie geworfen.
    if (state.phase === 'flight' && state.pending) this.launch(state.throwId, state.pending, state.seats[state.seat].kind === 'bot');
  }

  /** Ein offenes Spiel geht nie still verloren. Turnier und freies Werfen brauchen seinen Platz nicht, Geschichten (`tale`) verdrängen nur einander. */
  private async unlessOpen(start: () => void, apart: boolean, tale: string | null = null): Promise<void> {
    const open = this.openMatches().find(({ matchId }) => (tale ? isStoryId(matchId) && matchId !== tale : !isRankedId(matchId) && !isStoryId(matchId)));
    if (apart || !open) return start();
    const { title, text, resume, fresh, cancel } = strings.overwrite;
    const choice = await openDialog<'resume' | 'fresh' | null>({
      title,
      text: text(lineUp(open), matchTitle(open)),
      actions: [{ label: resume, value: 'resume', kind: 'primary' }, { label: fresh, value: 'fresh', kind: 'danger' }, { label: cancel, value: null }],
      cancelValue: null
    });
    if (choice === 'resume') this.resume(open.matchId);
    if (choice === 'fresh') start();
  }

  /** In der Bar kommt ein stehender Gegner erst mit zur Scheibe. */
  private withRival(id: string | null | undefined, start: () => void): void {
    if (this.ui.router.current === 'bar' && id && id in FIGURES && this.scene.bar.walkToBoard(id as FigureId, start)) this.onBarDuel();
    else start();
  }

  private play({ format, seats }: MatchRequest): void {
    this.open(format, seats, (runner) => runner.start(this.equipped(matchConfig(format, seats, newMatchSeed()))));
  }

  // --- Tutorial --------------------------------------------------------------

  private learn(): void {
    const seats = [humanSeat(this.save.owner.name, 'owner')];
    if (!this.open(PRACTICE_FORMAT, seats, (runner) => runner.start(matchConfig(PRACTICE_FORMAT, seats, newMatchSeed())))) return;
    // Übungswürfe zählen nicht für die Statistik.
    this.recorder = null;
    this.extras.end();
    this.input.machine.setAim(NO_SWAY);
    this.tutorial = startTutorial();
    this.showLesson();
  }

  private teach(event: TutorialEvent): void {
    if (!this.tutorial) return;
    const { index } = this.tutorial;
    this.tutorial = advance(this.tutorial, event);
    if (this.tutorial.index === index) return this.showLesson();
    this.audio.play('ui');
    this.showLesson();
    if (!this.lessonsOver) return;
    const t = tutorialText;
    this.input.cancel(true);
    this.messages.clear();
    this.ui.hud.setCoach(null);
    this.ui.hud.showCard('tutorial', {
      title: t.done,
      lines: [this.tutorial.finished ? t.hit : t.missed],
      actions: [
        { label: t.first, primary: true, run: () => this.endTutorial(() => void this.unlessOpen(() => this.playFirst(), false)) },
        { label: t.home, run: () => this.endTutorial(() => this.ui.router.leave()) }
      ]
    });
  }

  /** Das erste Match nach der Einführung zählt gleich für die Karriere, sofern Heinz dort noch aussteht. */
  private playFirst(): void {
    const { career } = this.save;
    const match = openMatches(career).find(({ opponent }) => opponent.id === 'heinz' && !career.beaten.heinz);
    if (career.tier === 'kneipe' && match) return this.playCareer(match);
    this.play({ format: x01Format(301, 'single'), seats: [humanSeat(this.save.owner.name, 'owner'), botSeat(rivalById('heinz').name, 'heinz')] });
  }

  /** Auch wer überspringt, wird nicht noch einmal gefragt. */
  private endTutorial(then: () => void): void {
    this.store.update((save) => void (save.tutorialVersion = 2));
    then();
  }

  private showLesson(): void {
    const lesson = this.tutorial && lessonOf(this.tutorial);
    this.scene.setTarget(this.tutorial ? lessonTarget(this.tutorial) : null);
    if (!this.tutorial || !lesson) return void this.ui.hud.setCoach(null);
    const { device } = this.input;
    const text = lesson === 'throw' && this.save.settings.pressToThrow ? tutorialText.pressThrow : tutorialText.texts[lesson];
    this.ui.hud.setCoach({ step: this.tutorial.index + 1, of: LESSONS.length, title: tutorialText.titles[lesson], text: text[device] });
  }

  private playCareer(match: CareerMatch | null): void {
    if (!match) return;
    if (match.kind === 'cup' && !this.save.settings.caller) return void askCaller(this.port).then(() => this.playCareer(match));
    // Sonst ließe sich ein fast verlorenes Match durch neues Antreten ungeschehen machen.
    if ((isRankedId(match.id) || isStoryId(match.id)) && this.saved.find(match.id)) return this.resume(match.id);
    const plain = careerConfig(match, humanSeat(this.save.owner.name, 'owner'), newMatchSeed());
    const cfg = takesHouse(match) ? { ...plain, format: withHouse(plain.format, houseOf(this.save), 0) } : plain;
    this.open(cfg.format, cfg.seats, (runner) => runner.start(this.equipped(cfg)), match);
  }

  private playLeague(step: LeagueStep): void {
    if (!isOpenStep(this.save.career, step)) return;
    const cfg = leagueConfig(this.save.career, step, humanSeat(this.save.owner.name, 'owner'), newMatchSeed());
    this.open(cfg.format, cfg.seats, (runner) => runner.start(this.equipped(cfg)));
  }

  private playWeekly(): void {
    // Dieselbe Woche wie auf der Kachel, auch wenn die Uhr zurückgestellt wurde.
    const { week } = weeklyOf(this.save, weekOf(localDay()));
    const cfg = { ...matchConfig(taskOf(week).format, [humanSeat(this.save.owner.name, 'owner')], weeklySeed(week)), matchId: weeklyMatchId(week), run: newMatchSeed() };
    this.open(cfg.format, cfg.seats, (runner) => runner.start(this.equipped(cfg)));
  }

  /** Der Geist wirft genau so, wie man damals geworfen hat. */
  private playGhost(key: string): void {
    const ghost = ghostsOf(this.save)[key];
    if (ghost) this.play({ format: ghost.format, seats: [humanSeat(this.save.owner.name, 'owner'), ghostSeat(extrasText.ghost.seat, ghost)] });
  }

  private closeMatch(): void {
    this.ui.hud.setDuel(null);
    this.replay.cancel();
    this.bigThrow.reset();
    this.extras.end();
    this.bookOpenVisit();
    this.arcade?.rest();
    this.career = null;
    this.announcer.end();
    this.booking = null;
    this.featCoins = 0;
    this.bigVisit = 0;
    this.news = [];
    this.lead = null;
    this.lift = null;
    this.freshIssue = null;
    this.feats = [];
    this.runner?.dispose();
    this.runner = null;
    this.isBest = false;
    this.advised = null;
    this.bustShown = false;
    this.visit = { fields: [], hits: 0, closed: false };
    this.before = null;
    this.quips = null;
    this.tutorial = null;
    this.showLesson();
    this.hush();
    this.show.watch();
    this.input.cancel();
    this.flights.cancelAll('match');
    this.pace(null);
    this.strongStreak = 0;
    this.messages.clear();
    this.ui.hud.setMessage(null);
    this.ui.hud.clearDeeds();
    this.ui.hud.closeWager();
    this.ui.hud.setQuests([]);
    this.ui.hud.hideCard();
    this.ui.hud.setSkippable(false);
    this.history = [];
    this.ui.hud.setHistory(this.history);
    this.scene.portraitWanted = false;
    this.scene.lowerArm();
    this.scene.crossOut(false);
    this.scene.setConfetti(false);
    this.scene.clearBoard();
    this.scene.smoothBoard();
    this.scene.stage.reset();
    this.scene.stage.setCandle(false, true);
    this.legOver = false;
    this.toldTent = [];
    this.scene.drill.set(null);
  }

  /** Geht beim Aufbauen etwas schief, steht man wieder im Menü statt vor einer Scheibe ohne Knöpfe. */
  private open(...[format, seats, begin, career = null, thrower = 0]: Parameters<GameApp['setUp']>): boolean {
    try {
      this.setUp(format, seats, begin, career, thrower);
      return true;
    } catch (error) {
      console.error(error);
      this.closeMatch();
      const { title, text, close } = strings.failed;
      void openDialog({ title, text, actions: [{ label: close, value: null, kind: 'primary' }], cancelValue: null });
      return false;
    }
  }

  /** Jedes Match bekommt einen eigenen Ablauf. Der alte kann danach nichts mehr auslösen. */
  private setUp(format: MatchFormat, seats: readonly SeatConfig[], begin: (runner: MatchRunner) => void, career: CareerMatch | null = null, thrower = 0): void {
    this.closeMatch();
    this.showBoard(boardOf(format).id, isNightMode(format.mode) ? 'nacht' : 'strike');
    this.scene.releaseHidden(format.mode === 'drill');
    const matchId = career?.id ?? '';
    this.career = career;
    if (career?.kind === 'cup') this.announcer.begin();
    this.scene.stage.setCandle(format.dim === true, true);
    this.setVenue(career, boardOf(format).id, format);
    if (format.mode === 'drill') this.audio.prepareDrill();
    this.runner = new MatchRunner(
      { engine: engineFor(format.mode), planBotDart, botBanks },
      this.clock,
      (effect, state) => this.onFlow(effect, state),
      // Freies Training ist nichts zum Fortsetzen und verdrängt kein offenes Match.
      (state) => {
        if (!isTraining(format.mode)) this.saved.save(matchId, state);
      },
      (state) => {
        if (!isTraining(format.mode)) this.saved.keep(matchId, state);
      }
    );
    // Erst die Figur wechseln, sonst tritt beim Auftritt noch der vorige Gegner auf.
    const rivals = seats.flatMap(({ profile }, seat) => (profile === 'owner' ? [] : [seat]));
    // Beim Fortsetzen steht gleich der an der Linie, der dran ist.
    const rivalSeat = rivals.includes(thrower) ? thrower : (rivals[0] ?? -1);
    this.castSeat = rivalSeat;
    this.show.keep(rivals.length > 1 ? rivals.flatMap((seat) => this.rivalSpec(seats[seat]) ?? []) : []);
    this.entrance = this.show.load(rivalSeat < 0 ? null : career ? guestSpec(inPawn(this.save, career.opponent)) : this.rivalSpec(seats[rivalSeat]), this.figureOf('owner'));
    seats.forEach(({ profile }) => {
      if (profile && profile !== 'owner') this.scene.prepareArm(this.armOf(profile));
    });
    // Der Automat hat keine Figur, nur ein Bild.
    const hasFigure = rivalSeat >= 0 && !this.isMachine(seats[rivalSeat]);
    this.scene.portraitWanted = hasFigure;
    // Damit der Pokal bei der Siegerehrung schon da ist.
    const { cup } = this.save.career;
    if (cup && this.career?.kind === 'cup' && roundsLeft(cup) === 0) this.show.prepareCrown(kindOf(cup));
    this.scene.clearPortrait();
    this.corner.reset();
    begin(this.runner);
    if (this.runner.state) void this.scene.prepareDarts(this.dartsIn(this.runner.state));
    this.purse = this.store.gained;
    this.knack.reset();
    this.ownHits = this.runner.state?.stats.every(({ darts }) => darts === 0) ? [] : null;
    this.story = this.runner.state && startStory(this.runner.state);
    // Mit Darts aus dem Laden wird nur probiert, das zählt nirgends.
    const isTrial = seats.some(({ trial }) => trial);
    this.recorder = isTrial ? null : this.runner.state && startRecorder(this.runner.state, this.recorderSetup());
    if (this.runner.state && !isTrial) this.extras.begin(this.runner.state);
    if (questsOf(this.save, this.counting).length > 0 || this.runner.state?.pulse) this.audio.prepareFeast();
    seats.forEach((config, seat) => this.ui.hud.setPortrait(seat, seat === rivalSeat && hasFigure ? this.scene.portrait : config.profile === 'owner' ? this.scene.selfPortrait : stillOf(config)));
    this.syncHud();
    this.ui.router.go('match');
  }

  /** Hängt die Scheibe auf. Am Automaten gehören Lampen und Anzeige dazu, ohne Spiel laufen sie im Leerlauf. */
  private showBoard(id: BoardId, skin: MachineSkin = 'strike'): void {
    this.scene.openNight(isNightOpen(this.save));
    const led = this.scene.setBoard(id, skin);
    this.ui.hud.setLed(led && (led.screen instanceof TubeScreen ? led.tube : led.screen));
    if (!led) this.arcade = null;
    else if (!this.arcade || this.arcadeSkin !== skin) {
      this.arcadeSkin = skin;
      this.arcade = led.screen instanceof TubeScreen ? new NightShow(led.desk, led.screen) : new ArcadeShow(led.desk, led.screen);
      this.arcade.rest();
      this.audio.prepareArcade();
    }
  }

  private isMachine({ rivalId }: SeatConfig): boolean {
    return rivalId === MACHINE;
  }

  private rivalSpec({ rivalId, profile, ghost }: SeatConfig): FigureSpec | null {
    if (ghost) return ghostSpec(this.figureOf('owner'));
    if (profile) return this.figureOf(profile);
    return rivalId && rivalId in FIGURES ? this.look(rivalId as FigureId) : guestSpec(rivalId);
  }

  /**
   * Holt den Spieler dieses Platzes an die Linie und macht danach weiter. Steht er schon dort, sofort.
   * Zu dritt und zu viert ist nur der zu sehen, der gerade wirft.
   */
  private withCast(state: MatchState, seat: number, run: () => void): void {
    const spec = seat >= 0 && whoOf(state, seat) === 'rival' && seat !== this.castSeat ? this.rivalSpec(state.seats[seat]) : null;
    if (!spec) return run();
    const { hud } = this.ui;
    if (this.castSeat >= 0) hud.setPortrait(this.castSeat, copyOf(this.scene.portrait));
    this.castSeat = seat;
    this.scene.clearPortrait();
    hud.setPortrait(seat, this.scene.portrait);
    const { runner } = this;
    const call = (this.castCall += 1);
    let done = false;
    const go = (): void => {
      if (done || this.runner !== runner || this.castCall !== call || this.match?.throwId !== state.throwId || this.match.phase !== state.phase) return;
      done = true;
      run();
    };
    // Lädt die Figur zu lange, geht es ohne sie weiter.
    this.pace(CAST_WAIT_MS, go);
    void this.show.swap(spec).then(go);
  }

  private recorderSetup(): RecorderSetup {
    this.syncDay();
    const { daily, owner } = this.save;
    // Gezählt wird für den Tag des Ziels. Nach einer Reise nach Westen ist der noch einen Tag voraus.
    return { day: daily?.day ?? localDay(), goalId: daily && !daily.done ? daily.goalId : null, assist: owner.assist };
  }

  /** Bucht eigene Aufnahmen und Legs, sobald sie zu Ende sind. */
  private count(effect: FlowEffect): void {
    if (!this.recorder) return;
    this.recorder = record(this.recorder, effect);
    if (!isDue(this.recorder, effect)) return;
    this.book(this.recorder);
    this.keepHonours();
  }

  private book(rec: Recorder): void {
    this.store.update((save) => {
      const booking = bookRecord(save, rec);
      const daily = booking.dailyDone ? dailyCoins(rpgOf(save)) : 0;
      this.featCoins += booking.coins - daily;
      this.announce(booking.achievements, daily, [
        ...newsOf('podest', booking.levelUp ? [booking.levelUp === STYLE_LEVEL ? styleText.open(booking.levelUp) : rpgText.levelUp(booking.levelUp)] : []),
        ...newsOf('pfeile', booking.setUp ? [rpgText.setUp(dartSetById(booking.setUp.set).name, booking.setUp.level)] : []),
        ...newsOf('scheibe', booking.ranks.length > 0 ? [fieldsText.up(booking.ranks)] : [])
      ], booking.levelUp ? 1 : 0);
      Object.assign(save, booking.save);
      if (booking.levelUp) this.audio.prepareFeast();
    });
    this.showRanks();
    this.recorder = emptied(rec);
  }

  /** Meistersterne neben den Zahlen der Scheibe. */
  private showRanks(): void {
    this.scene.setRanks(this.save.settings.stars === false ? [] : ranksOf(allFields(this.save.fields)));
  }

  /** Eine Spur ist gefunden. Die Szene dazu beginnt sofort. */
  private followClue(key: string): void {
    let clue = null as Clue | null;
    this.store.update((save) => {
      const found = foundClue(save, key);
      if (!found) return;
      save.career = found.career;
      clue = found.clue;
    });
    if (!clue) return;
    const { side } = clue;
    this.audio.play('good', { gain: 0.8 });
    void (side ? goSide(this.port, this.ui.router, side) : goTale(this.port, this.ui.router));
  }

  /** Ein versteckter Bierdeckel ist gefunden. */
  private pocket(id: string): void {
    this.scene.bar.halt();
    if (isClueKey(id)) return this.followClue(id);
    this.store.update((save) => void Object.assign(save, withCoaster(save, id, localDay())));
    this.honours.push({ kind: 'coaster', id });
    this.settleAwards();
    this.honour();
  }

  /** Verleiht, was außerhalb einer Aufnahme verdient wurde, und schreibt neue Bierdeckel auf. */
  private settleAwards(): void {
    this.printIssue(taleIssue(this.save, localDay()));
    if (!settle(this.save, localDay())) return;
    let award: Award | null = null;
    // Gerechnet wird auf dem gespeicherten Stand, ein zweiter Tab kann weiter sein.
    this.store.update((save) => {
      award = settle(save, localDay());
      if (award) Object.assign(save, award.save);
    });
    if (award) this.honourAward(award);
    if (this.scene.bar.isOpen) this.scene.bar.redecorate(this.decorAt(this.site), this.site === 'kneipe' ? this.ownMedals() : []);
  }

  private honourAward(award: Award): void {
    const rows: Honoured[] = [...award.rows.map((row) => ({ kind: 'row' as const, row })), ...(award.fame === null ? [] : [{ kind: 'fame' as const, rank: award.fame }])];
    if (this.runner) {
      this.announce(award.medals, 0, newsOf('deckel', award.coasters.length > 0 ? [coasterText.fresh(award.coasters.map(coasterText.nameOf))] : []));
      this.honours.push(...rows);
      this.keepHonours();
      return;
    }
    // Viele Bierdeckel auf einmal bekommt nur, wer mit einem Stand von früher kommt.
    const coasters = award.coasters.length > 3 ? [] : award.coasters.map((id) => ({ kind: 'coaster' as const, id }));
    this.honours.push(...award.medals.map((id) => ({ kind: 'medal' as const, id })), ...coasters, ...rows);
    this.honour();
  }

  /** Merkt sich im Spielstand, was noch nicht überreicht ist. So überlebt es das Schließen der App. */
  private keepHonours(): void {
    const { honours } = this;
    if (honours.length === 0 && !this.save.unseen) return;
    this.store.update((save) => {
      if (honours.length > 0) save.unseen = [...honours];
      else delete save.unseen;
    });
  }

  /** Überreicht alles, was sich angesammelt hat. Mitten im Match wartet es. */
  private honour(): void {
    const rise = riseOf(this.save);
    if (this.probe || (this.honours.length === 0 && !rise) || this.isHonouring || this.replay.isOn) return;
    this.keepHonours();
    if (rise) this.audio.prepareFeast();
    this.isHonouring = true;
    this.scene.bar.hushed = true;
    const items = this.honours.splice(0);
    void showCeremony(items, this.playerName, prefersReducedMotion(this.save.settings.reducedMotion), (kind) => {
      // Die Glocke entsteht erst jetzt, wenn der Aufstieg aus einem alten Stand kommt.
      if (kind === 'level') setTimeout(() => this.audio.play('bell'), BELL_MS);
      else this.audio.play(kind === 'medal' ? 'win' : 'good');
    }, rise && { rise, spec: this.figureOf('owner') }).then(() => {
      if (rise) {
        this.store.update((save) => void Object.assign(save, withHanded(save, rise)));
        this.applyThrower();
      }
      this.isHonouring = false;
      this.scene.bar.hushed = false;
      this.keepHonours();
      this.honour();
    });
  }

  /** Mitten im Match melden sich nur Orden und die ersten `loud` Neuigkeiten. Alles steht nachher auf der Ergebniskarte. */
  private announce(achievements: readonly string[], dailyCoins = 0, ups: readonly News[] = [], loud = 0): void {
    const lines = [...achievements.map(medalText.unlocked), ...ups.slice(0, loud).map(({ text }) => text)];
    for (const text of lines) this.messages.push({ kind: 'feat', text }, this.clock.nowMs);
    if (lines.length > 0) this.audio.play('ui');
    // Auf der Ergebniskarte stehen alle Orden in einer Zeile. Verliehen werden sie danach.
    this.feats.push(...achievements);
    this.honours.push(...achievements.map((id) => ({ kind: 'medal' as const, id })));
    this.news.push(...newsOf('stempel', dailyCoins > 0 ? [careerText.daily.reached(dailyCoins)] : []), ...ups);
    // Das Tagesziel bekommt seinen eigenen Zettel.
    if (dailyCoins > 0 && this.save.daily) this.ui.hud.showDeed(dailyDeed(this.save.daily.goalId, dailyCoins));
  }

  /** Bucht das Ergebnis, sobald es feststeht. Die Karte dazu kommt erst danach, sie darf also nie zu sehen sein müssen. */
  private bookCareer({ matchId, unitsWon, seats, winner, format }: MatchState): void {
    if (!this.career && !isLeagueId(matchId)) return this.bookMeeting(seats, winner);
    this.store.update((save) => {
      this.booking = bookById(save, matchId, [unitsWon[0], unitsWon[1]], localDay(), format.house?.rules);
      if (!this.booking) return;
      if (this.booking.house) this.news.push(...newsOf('muenze', [houseText.paid(this.booking.house)]));
      this.announce(this.booking.achievements, 0, albumLines(save, this.booking.save));
      Object.assign(save, this.booking.save);
      if (this.booking.cupWon) this.rockets = 2;
      if (this.booking.season?.end) this.honours.push({ kind: 'season', end: this.booking.season.end });
      this.noteSeries(save, matchId, this.booking.feud);
      this.noteVisit(save);
    });
    this.keepHonours();
  }

  /** Merkt sich klare Siege und Niederlagen und schlägt höchstens eine andere Wurfhilfe vor. */
  private adviseAssist(state: MatchState): void {
    const end = endOf(state);
    if (!end) return;
    this.store.update((save) => {
      const { run, offer } = adviseAssist(save.assistRun, save.owner.assist, end);
      save.assistRun = run;
      this.advised = offer;
      // Als angeboten gilt es erst, wenn die Karte wirklich erscheint.
    });
  }

  /** Trägt jedes Match gegen andere ins Matchbuch ein. */
  private noteMatch({ matchId, format, seats, winner, unitsWon, stats }: MatchState): void {
    const own = seats.findIndex(({ profile }) => profile === 'owner');
    // Ein zweiter Tab hat dieses Karriere-Match schon entschieden und eingetragen.
    if ((this.career || isLeagueId(matchId)) && !this.booking) return;
    if (own < 0 || winner === null || seats.length < 2 || isTraining(format.mode)) return;
    const others = seats.filter((_, i) => i !== own);
    const [other] = others;
    const vs = others.length > 1 ? null : (this.career?.opponent.id ?? other.rivalId);
    const { darts, points } = stats[own];
    const stamp = stampOf(this.booking, this.story, own, winner === own);
    this.store.update((save) => {
      save.chronicle = withNote(save, {
        day: localDay(),
        mode: bestKey(format) ?? format.mode,
        vs,
        ...(vs === null && { name: others.map(({ name }) => name).join(', ') }),
        won: winner === own,
        ...(others.length === 1 && { legs: [unitsWon[own], unitsWon[1 - own]] as [number, number] }),
        ...(format.mode === 'x01' && darts > 0 && { avg: Math.round((30 * points) / darts) / 10 }),
        ...(stamp && { stamp })
      });
    });
    const numbers = { ...(format.mode === 'x01' && darts > 0 && { avg: Math.round((30 * points) / darts) / 10 }), ...(this.bigVisit > 0 && { big: this.bigVisit }) };
    if (this.booking?.inCup) this.printIssue(cupIssue(this.save, localDay(), numbers));
    if (this.booking?.season?.end?.place === 1) this.printIssue({ day: localDay(), kind: 'liga', won: true, legs: [unitsWon[own], unitsWon[1 - own]], ...(vs && { foe: vs }), ...numbers });
  }

  /** Freie Spiele zählen fürs Album mit. */
  private bookMeeting(seats: readonly SeatConfig[], winner: number | null): void {
    const own = seats.findIndex(({ profile }) => profile === 'owner');
    const rivals = seats.flatMap(({ rivalId }) => (rivalId ? [rivalId] : []));
    if (own < 0 || rivals.length === 0) return;
    this.store.update((save) => {
      const album = rivals.reduce((sum, id) => withMeeting(sum, id, winner === null ? null : winner === own), albumOf(save));
      const lines = albumLines(save, { ...save, album });
      // Zu dritt und zu viert weiß hinterher keiner mehr, wer gegen wen gewonnen hat.
      if (rivals.length > 1) album.last = save.album?.last;
      save.album = album;
      if (rivals.length === 1) this.noteVisit(save);
      this.announce([], 0, lines);
    });
  }

  /** Hängt die eigene stärkste Aufnahme an das eben gebuchte Match. */
  private noteVisit({ album }: SaveV2): void {
    if (!album?.last) return;
    if (this.bigVisit > 0) album.last.big = this.bigVisit;
    this.freshRival = album.last.id;
  }

  /** Höchste Aufnahme je Figur, nur wo Punkte zählen wie im Wettkampf. */
  private markVisit(state: MatchState, seat: number, points: number): void {
    if (!['x01', 'countup'].includes(state.format.mode)) return;
    const { seats } = state;
    const id = (rivalId: string | null): string => this.career?.opponent.id ?? rivalId ?? '';
    const own = seats[seat].profile === 'owner';
    if (own) this.bigVisit = Math.max(this.bigVisit, points);
    const rival = own ? (seats.length === 2 ? seats[1 - seat].rivalId : null) : seats[seat].rivalId;
    if (!rival || !seats.some(({ profile }) => profile === 'owner')) return;
    const mark = (save: SaveV2): AlbumState => withVisit(albumOf(save), id(rival), points, own ? 'own' : 'high');
    if (mark(this.save) !== albumOf(this.save)) this.store.update((save) => void (save.album = mark(save)));
  }

  /** Übungen bringen Übungspunkte und Erfahrung nach Sternen, sonst nichts. */
  private bookDrill({ format, mode, seats }: MatchState): void {
    if (format.mode !== 'drill' || seats[0].profile !== 'owner') return;
    const { drill, score } = mode as DrillState;
    const stars = starsFor(drill, score);
    this.store.update((save) => {
      const before = playerLevel(rpgOf(save)).level;
      const was = skillLevels(rpgOf(save))[drill];
      const { rpg, points, raised } = practise(rpgOf(save), drill, stars, localDay());
      save.rpg = rpg;
      if (raised !== null) this.lift = liftOf(save, drill, was);
      const { level } = playerLevel(rpg);
      const [name] = rpgText.skills[drill];
      this.announce([], 0, [...newsOf('ziel', raised !== null ? [trainingText.raised(name, raised)] : []), ...newsOf('podest', level > before ? [rpgText.levelUp(level)] : [])], 2);
      const { xp, to, level: skill } = skillProgress(rpg, drill);
      this.lead = points === 0 ? trainingText.none : raised === null && to !== null ? trainingText.onward(name, points, to - xp, skill + 1) : trainingText.points(name, points);
    });
  }

  /** Merkt sich für Lottes Rat, woran eigene Würfe scheitern. In den Übungen selbst zählt das nicht. */
  private learnFrom({ settled, verdict, seat }: Extract<FlowEffect, { t: 'dartScored' }>, { format, seats }: MatchState): void {
    const { breakdown } = settled;
    // Wie heiß es war, steht im Stand vor dem Dart.
    const iced = verdict.kind === 'checkout' && this.before !== null && (loadOf(this.before, seat)?.raw ?? 0) >= HOT;
    if (!breakdown || isTraining(format.mode) || seats[seat].profile !== 'owner') return;
    const { finishing, tiredMs } = this.lastTweak;
    this.store.update((save) => {
      const rpg = rpgOf(save);
      save.rpg = { ...rpg, ...(iced && { iced: (rpg.iced ?? 0) + 1, skills: { ...rpg.skills, nerven: rpg.skills.nerven + 1 } }), faults: withFault(rpg.faults, breakdown, { finishing: finishing && verdict.kind !== 'checkout', tired: heldMs(settled) > tiredMs }) };
      save.grouping = withOffset(save.grouping, offTarget(breakdown), localDay());
    });
    if (iced) this.ui.hud.flashKnack(pressureText.iced);
  }

  private noteHit({ settled, breakdown }: SettledThrow): void {
    const off = breakdown && offTarget(breakdown);
    this.ownHits?.push({ ...settled.point, ...(off && { offMm: Math.hypot(off.x, off.y) }) });
  }

  private soundDrill({ format, mode }: MatchState): void {
    if (format.mode !== 'drill') return;
    const { drill, last } = mode as DrillState;
    if (drill === 'auge' && last > 0) this.audio.play('tin');
    if (drill === 'arm' && last > 0) this.audio.play('pop');
    if (drill === 'ruhe' && last < 3) this.audio.play('splash', { gain: 1 - 0.25 * Math.max(last, 0) });
    if (drill === 'timing' && last > 0) this.audio.play('good', { gain: 0.2 * last });
    if (drill === 'nerven' && last > 1) this.crowd(1);
  }

  /** Beim Verlassen zählt für das Dart-Set auch die offene Aufnahme. Alles andere holt das Weiterspielen nach. */
  private bookOpenVisit(): void {
    const rec = this.recorder;
    if (rec && rec.tally.set.darts > 0) this.book({ ...rec, tally: { ...emptied(rec).tally, set: rec.tally.set, fields: rec.tally.fields } });
    this.recorder = null;
  }

  /** Ersetzt den bisherigen Zeitgeber. Die Spieluhr steht in jeder Pause, damit auch dieser. */
  private pace(ms: number | null, run: () => void = () => this.next()): void {
    this.cancelPace?.();
    this.cancelPace = ms === null ? null : this.clock.after(ms, run);
  }

  /** Beendet die Phase, die gerade zu sehen ist. */
  private next(phase: Phase | undefined = this.match?.phase): void {
    this.runner?.send({ t: 'continue', phase });
  }

  private skip(): void {
    // Eine Wiederholung mitten im Match endet mit ihrer Aufnahme, die vom Knopf auf der Karte führt zurück zur Karte.
    if (this.replay.isOn && !this.bigThrow.isOn) return this.replay.finish();
    const cut = this.bigThrow.isOn;
    this.bigThrow.stop();
    const { match } = this;
    this.castCall += 1;
    if (match?.phase === 'intro') return void this.begin();
    // Das Schlussbild führt sofort zur Karte, ein eigener großer Moment zur nächsten Aufnahme.
    if (match?.phase === 'result') {
      this.pace(null);
      if (cut || this.show.isGreeting) this.poseResult(match);
      return void this.showResult(match);
    }
    if (match && ['visitEnd', 'unitEnd'].includes(match.phase) && match.seats[match.seat].kind === 'human') return void this.next();
    this.hush();
    this.flights.cancelAll('vorspulen');
    this.pace(null);
    this.show.watch();
    this.runner?.skip();
    this.showStuck();
  }

  /** Übersprungene und gespeicherte Darts sind nie geflogen, stecken aber trotzdem in der Scheibe. */
  private showStuck(): void {
    const { match } = this;
    if (!match || match.stuck.length === 0) return;
    const bot = match.seats[match.seat].kind === 'bot';
    this.scene.placeStuck(match.stuck, this.dartOf(bot));
  }

  /** Folgt dem Ablauf. Hier wird nur gezeigt, entschieden ist schon alles. */
  private onFlow(effect: FlowEffect, state: MatchState): void {
    this.count(effect);
    // Nur bei Stadt- und Kronenmeisterschaft. Er ruft zuerst, dann tobt der Saal.
    this.announcer.follow(effect, state);
    this.story &&= tellStory(this.story, effect);
    this.arcade?.on(effect, state);
    if (this.arcade && effect.t === 'phase') {
      if (effect.phase === 'intro') this.audio.play('coin');
      else if (state.seats.length > 1 && state.dartInVisit === 0 && (effect.phase === 'aiming' || effect.phase === 'botAiming')) this.audio.play('arcadeTurn');
    }
    const isResult = effect.t === 'phase' && effect.phase === 'result';
    this.store.batch(() => {
      // Jede Buchung für sich. Scheitert eine, kommen die übrigen und die Ergebniskarte trotzdem.
      safely(() => this.extras.follow(effect, state).forEach((news) => {
        if (news.t === 'goal') {
          this.news.push(...newsOf('stempel', extrasText.news(news)));
          return this.ui.hud.showDeed(goalDeed(this.save, news.news));
        }
        if (news.t !== 'errand') return this.announce([], 0, newsOf('strikeomat', extrasText.news(news)), 1);
        this.news.push(...newsOf('zettel', extrasText.news(news)));
        this.ui.hud.showDeed(deedOf(news.done));
      }));
      safely(() => this.followBet(effect, state));
      if (isResult) for (const book of [this.bookCareer, this.bookDrill, this.recordScore, this.settleAwards, this.noteMatch, this.adviseAssist]) safely(() => book.call(this, state));
    });
    const now = this.clock.nowMs;
    // Beim Vorspulen ist der Zustand schon weiter als der Effekt.
    const bot = state.seats['seat' in effect ? effect.seat : state.seat].kind === 'bot';
    let note = '';
    switch (effect.t) {
      case 'phase':
        this.onPhase(state, bot);
        break;
      case 'fly':
        this.launch(effect.throwId, effect.settled, effect.bot);
        break;
      case 'dartScored':
        if (state.seats[effect.seat].profile === 'owner') this.noteHit(effect.settled);
        if (effect.settled.breakdown) note = noteFor(effect.settled.breakdown);
        this.store.batch(() => {
          this.keepTiming();
          this.learnFrom(effect, state);
        });
        this.soundDrill(state);
        if (this.visit.closed) this.visit = { fields: [], hits: 0, closed: false };
        this.visit.fields.push(effect.dart.bounced ? strings.hud.bounced : shortField(effect.dart.fieldId));
        if (effect.verdict.kind === 'hit') this.visit.hits += 1;
        this.teach({ t: 'throw', aim: effect.settled.aim, fieldId: effect.dart.fieldId, offMs: effect.settled.breakdown?.timing.errorMs ?? 0 });
        break;
      case 'sparked':
        this.onSparked(effect);
        break;
      case 'visitClosed':
        this.history = [{ name: state.seats[effect.seat].name, seat: effect.seat, points: countsPoints(state.format.mode) ? (effect.bust ? 0 : effect.score) : null, ...visitLine(state, effect.seat, effect.score, effect.bust, this.visit.fields), strong: isStrongVisit(state.format.mode, effect.score, effect.bust) }, ...this.history];
        this.visit.closed = true;
        this.markVisit(state, effect.seat, effect.bust ? 0 : effect.score);
        if (!bot && effect.score >= 100 && this.before && (this.feltAt(this.before, effect.seat) ?? 0) >= 0.3) this.nerves.relieve();
        this.ui.hud.setHistory(this.history);
        break;
      case 'clearDarts': {
        this.bigThrow.stop();
        const count = this.scene.pullDarts(this.legOver);
        this.legOver = false;
        for (let i = 0; i < count; i += 1) this.clock.after(i * PULL_GAP_MS, () => this.audio.play('pull'));
        break;
      }
      case 'cancelHold':
        this.input.cancel();
        break;
      case 'unitWon':
        this.legOver = true;
        if (!effect.unfinished) this.recordBest(effect.seat, effect.darts, state);
        break;
      case 'banked':
        this.audio.play('coin');
        break;
      default:
        break;
    }
    const message = messageFor(effect, state, note, this.before);
    this.before = state;
    if (message) {
      this.messages.push(message, now);
      this.celebrate(message.kind, !bot);
    }
    this.syncHud();
  }

  private applaud(state: MatchState): void {
    const result = this.visitResult(state);
    const rpg = rpgOf(this.save);
    const level = applauseFor(result.score, ownerThrows(state), this.isArena || this.venue === 'zelt', rpg);
    if (level > 0) this.crowd(level);
    else if (!isTraining(state.format.mode) && sighsAt(result, this.scene.stage.tension, ownerThrows(state), rpg)) this.scene.sigh();
  }

  private celebrate(kind: MessageKind, own: boolean): void {
    const id = ({ bust: 'bust', oneEighty: 'oneEighty', legWin: 'win', matchWin: 'win' } as const)[kind as 'bust'];
    if (!id) return;
    this.audio.play(this.arcade ? ({ bust: 'arcadeBust', oneEighty: 'arcadeMax', win: 'arcadeWin' } as const)[id] : id);
    if (kind === 'oneEighty' || kind === 'matchWin' || (kind === 'legWin' && this.isArena)) this.crowd(own ? 1 : 0.6);
    if (this.venue === 'zelt' && kind !== 'bust') {
      if (kind === 'legWin') this.crowd(own ? 0.9 : 0.5);
      this.clock.after(500, () => this.audio.play('tusch', { gain: own ? 0.8 : 0.5 }));
    }
    if ((kind === 'legWin' || kind === 'matchWin') && this.venue === 'kneipe') this.clock.after(TOAST_MS, () => this.ambience.shot('glas', 0.5));
    if (kind === 'matchWin' && own && (this.isArena || (this.match && ownerThrows(this.match) && hasTalent(rpgOf(this.save), 'konfetti')))) this.scene.setConfetti(true);
    if (!own) return;
    buzz(id, this.save.settings.vibration);
    this.scene.armGesture(id === 'bust' ? 'frust' : 'cheer');
    // Brunos Nieten klirren, wenn die Faust hochgeht.
    if (id !== 'bust' && this.ownBand === 'bruno') [260, 330, 430].forEach((ms, i) => this.clock.after(ms, () => this.audio.play('nextToDart', { gain: 0.5 - i * 0.12, rate: 1.5 + i * 0.15 })));
  }

  /** Eine getroffene Ansage bejubelt der ganze Raum, die anderen Kniffe bekommen ein leises Lob. */
  private onSparked({ style, hit }: Extract<FlowEffect, { t: 'sparked' }>): void {
    if (!hit) return;
    this.ui.hud.flashKnack(styleText.hit(styleText.list[style].trick));
    if (style === 'showman') this.crowd(0.8);
    this.audio.play('good', { gain: 0.6 });
  }

  /** Vor dem ersten eigenen Dart erinnert eine Meldung an die gewählten Hausregeln. */
  private tellHouse({ format: { house }, seat, stats }: MatchState): void {
    if (house?.seat !== seat || stats[seat].darts > 0) return;
    this.messages.push({ kind: 'strain', text: houseText.start(house.rules), sub: house.rules.map((id) => houseText.rules[id][0]).join(', ') }, this.clock.nowMs);
  }

  /** Zu Beginn der eigenen Aufnahme steht kurz da, was nervös macht. */
  private tellPulse(state: MatchState): void {
    const text = this.nerves.reason(state);
    if (text) this.messages.push({ kind: 'strain', text, sub: pressureText.rising }, this.clock.nowMs);
  }

  /** Eine Welle rollt heran. Das Holz knarrt, und einmal je Runde steht es auch da. */
  private tellSwell(): void {
    this.messages.push({ kind: 'strain', text: harbourText.swell, sub: harbourText.swellSub }, this.clock.nowMs);
    this.audio.play('creak', { gain: 0.8 });
    this.clock.after(2300, () => this.scene.swell && this.audio.play('creak', { gain: 0.5, rate: 0.82, pan: -0.5 }));
  }

  /** Schlägt die Stimmung im Festzelt um, hört man es, und es steht auch da. `false` heißt, es gibt nichts zu sagen. */
  private tellTent(state: MatchState): boolean {
    const { seat, seats } = state;
    const mood = tentMood(state, seat);
    const was = this.toldTent[seat] ?? 0;
    this.toldTent[seat] = mood;
    const carries = mood === 2 && was < 2;
    if (!carries && !(mood < 0 && was >= 0)) return false;
    // Allein vor dem Gerät heißt es „du“, sonst steht der Name dabei.
    const name = seats[seat].kind === 'human' && seats.filter(({ kind }) => kind === 'human').length === 1 ? null : seats[seat].name;
    this.messages.push({ kind: 'strain', text: carries ? tentText.carries(name) : tentText.boos(name), sub: name ? undefined : carries ? tentText.carriesSub : tentText.boosSub }, this.clock.nowMs);
    if (carries) this.audio.play('applause', { gain: 0.5, rate: 0.9 });
    else this.audio.play('pfiffe', { gain: name ? 0.35 : 0.6 });
    return true;
  }

  private onPhase(state: MatchState, bot: boolean): void {
    this.scene.crossOut(hasRule(state.format, 'odd', state.seat));
    const { hud } = this.ui;
    this.pace(null);
    this.bigThrow.stop();
    this.setMood();
    if (state.dartInVisit === 0 && ['aiming', 'botAiming'].includes(state.phase)) this.scene.stage.tension = tensionOf(state);
    if (state.dartInVisit === 0 && ['aiming', 'botAiming'].includes(state.phase) && swellBegins(state)) this.tellSwell();
    const tent = state.dartInVisit === 0 && ['aiming', 'botAiming'].includes(state.phase) && this.tellTent(state);
    if (state.dartInVisit === 0 && state.phase === 'aiming' && !bot && !tent) this.tellPulse(state);
    if (state.phase === 'unitEnd' || state.phase === 'result') this.scene.stage.glow();
    hud.setSkippable(bot && ['botAiming', 'flight', 'landed', 'visitEnd'].includes(state.phase));
    // Während der eigene Dart fliegt, darf man schon weiterzielen.
    if (bot || !['aiming', 'flight', 'landed'].includes(state.phase)) this.input.cancel(true);
    if (bot) this.scene.lowerArm();
    if (!['handover', 'result'].includes(state.phase) && !this.lessonsOver) hud.hideCard();
    switch (state.phase) {
      case 'intro':
        this.playIntro(state);
        break;
      case 'handover': {
        const { name } = state.seats[state.seat];
        // Wer noch drückt, soll nicht für den Nächsten ausholen.
        this.input.cancel();
        this.scene.lowerArm();
        this.withCast(state, state.seat, () => {
          if (!this.isCalm) this.show.next(whoOf(state, state.seat));
        });
        hud.showCard(`wechsel-${state.unitNo}-${state.visitNo}`, {
          title: strings.card.ready(name),
          lines: [strings.card.readyText],
          low: true,
          actions: [{ label: strings.card.go, primary: true, run: () => this.next('handover') }]
        });
        break;
      }
      case 'aiming':
        if (state.dartInVisit === 0) {
          this.tuneQuality();
          this.callBet();
          this.tellHouse(state);
        }
        this.applyThrower();
        this.show.watch();
        this.scene.beginAim(this.dartOf(false));
        // Beim letzten Pfeil ist es nie still.
        if (state.format.drill === 'nerven') this.crowd(0.7);
        break;
      case 'botAiming':
        this.corner.hide('rival');
        this.withCast(state, state.seat, () => {
          this.pace(this.show.aim(state.dartInVisit, this.styleInput(state), this.dartOf(true)));
          if (state.dartInVisit > 0) return;
          const { canFinish: isChance, mood } = this.styleInput(state);
          this.speak(state, isChance ? 'chance' : mood === 'calm' ? null : 'nerves');
        });
        break;
      case 'landed':
        this.pace(bot ? this.show.landed(state.outcome?.visitOver ?? false) : PACE_MS.landed);
        break;
      case 'visitEnd':
        this.applaud(state);
        this.speak(state, occasionOf(this.visitResult(state), bot));
        if (bot) {
          this.pace(this.show.visitEnd(this.mannerOf(state, state.seat)));
          this.reactInCorners(state);
        } else {
          this.show.react(this.mannerOf(state, this.castSeat));
          hud.setSkippable(true, true);
          const moment = this.ownMoment(state);
          const photo = !moment && this.reactInCorners(state);
          this.pace(moment || (photo ? PHOTO_WAIT_MS : state.seats.length > 1 ? PACE_MS.visitEnd : PACE_MS.visitEndAlone));
        }
        break;
      case 'unitEnd':
        // Nach dem Vorspulen steht womöglich noch ein anderer an der Linie.
        this.withCast(state, bot ? state.seat : this.castSeat, () => {
          let ms = PACE_MS.unitEnd;
          if (bot) {
            this.show.visitEnd(this.mannerOf(state, state.seat));
            this.reactInCorners(state);
          } else {
            this.show.react(this.mannerOf(state, this.castSeat));
            ms = Math.max(this.ownMoment(state), ms);
          }
          this.pace(ms);
        });
        break;
      case 'result': {
        const { winner } = state;
        hud.setSkippable(true);
        this.withCast(state, winner ?? this.castSeat, () => {
          const party = (): number => (winner === null ? 0 : this.show.finale(whoOf(state, winner), this.winClipOf(state, winner), this.isCalm, state.seats.length === 2));
          const again = this.bigThrow.show(state, () => {
            this.pace(party(), () => this.crownWinner(state));
          });
          if (again) return this.speak(state, 'lose');
          const partyMs = party();
          if (winner === null && this.castSeat >= 0) this.show.visitEnd(this.mannerOf(state, this.castSeat));
          this.speak(state, winner === null ? null : state.seats[winner].kind === 'bot' ? 'win' : 'lose');
          this.pace(partyMs || PACE_MS.result, () => this.crownWinner(state));
        });
        break;
      }
      default:
        break;
    }
  }

  /** Wer ein Turnier gewonnen hat, wird erst geehrt. Danach kommt die Ergebniskarte. */
  private crownWinner(state: MatchState): void {
    const cup = this.booking?.cupWon;
    if (!cup || this.isCalm) return this.showResult(state);
    this.ui.hud.setSkippable(true);
    this.crowd(1);
    const ms = this.show.crowned(this.playerName, cup, () => {
      this.scene.setConfetti(true);
      this.audio.play('win');
      this.crowd(1);
    });
    this.pace(ms, () => this.showResult(state));
  }

  /** Jubel und Trauer ohne Kamerafahrt, hinter der Ergebniskarte. */
  private poseResult(state: MatchState): void {
    const { winner } = state;
    if (winner !== null) this.show.finale(whoOf(state, winner), this.winClipOf(state, winner), true);
  }

  private winClipOf({ seats }: MatchState, seat: number): ClipId {
    const { rivalId, profile } = seats[seat];
    return winClip(rivalId ?? this.save[profile ?? 'owner'].gesture);
  }

  /** Grundlage aller Gefühle nach einer Aufnahme. Ohne Punktestand entscheiden die Treffer. */
  private visitResult(state: MatchState): VisitResult {
    const { mode } = state.format;
    const { playoff } = state;
    const mm = playoff?.mm[playoff.seats.indexOf(state.seat)] ?? null;
    // Zu Beginn des Stechens hat noch niemand geworfen, da zählt die Aufnahme davor. Bei jeder Wiederholung bleiben alle ruhig.
    if (playoff && (mm !== null || playoff.round > 1)) return playoffResult(mm ?? MIDDLING_MM);
    const kind = state.outcome?.verdict.kind;
    const points = countsPoints(mode) ? state.visitDarts.reduce((sum, dart) => sum + dart.points, 0) : mode === 'finish' ? HIT_SCORES[0] : HIT_SCORES[this.visit.hits];
    const won = (state.outcome?.unitWonBy ?? null) !== null || kind === 'checkout';
    return { score: points, bust: kind === 'bust', won, missed: !won && kind !== 'bust' && mode === 'x01' && (state.mode as X01State).rests[state.seat] + points <= CLOSE_REST };
  }

  /** Der Gegner sagt etwas, falls ihm danach ist. Gäste am selben Gerät reden selbst. */
  private speak(state: MatchState, occasion: Occasion | null): void {
    const { rivalId, practice } = state.seats[this.castSeat] ?? {};
    // Der Erzrivale sagt zur Begrüßung, was er geübt hat.
    const lines = occasion === 'greet' && practice ? feudText.practice[practice] : occasion && rivalId ? quips[this.career?.opponent.id ?? rivalId]?.[occasion] : undefined;
    if (!lines || !occasion) return;
    this.quips ??= new QuipPicker(state.seed);
    const choice = this.quips.pick(occasion, state.unitNo * 1000 + state.visitNo, lines.length);
    if (choice === null) return;
    const ms = quipMs(lines[choice]);
    this.hush();
    this.ui.hud.setBubble(lines[choice]);
    this.show.talk(ms);
    this.scene.liveIn('rival', ms);
    if (rivalId === MACHINE) this.arcade?.taunt(lines[choice], ms);
    this.hushBubble = this.clock.after(ms, () => this.hush());
  }

  private hush(): void {
    this.hushBubble?.();
    this.hushBubble = null;
    this.ui.hud.setBubble(null);
  }

  private get isCalm(): boolean {
    return prefersReducedMotion(this.save.settings.reducedMotion);
  }

  /** 180, Überworfen oder Leg-Gewinn eines Spielers bekommt ein Bild von ihm. Liefert die Dauer, 0 ohne Bild. */
  private ownMoment(state: MatchState): number {
    const mood = !isTraining(state.format.mode) && !this.isCalm ? humanMood(this.visitResult(state)) : null;
    // Das erste Überwerfen ist ein Auftritt, jedes weitere nur noch Wartezeit. Dafür reicht die Meldung.
    if (!mood || (mood.clip === 'bust' && this.bustShown)) return 0;
    this.bustShown ||= mood.clip === 'bust';
    this.ui.hud.setSkippable(true);
    const again = this.bigThrow.show(state);
    if (again) return again;
    this.scene.lowerArm();
    return this.show.moment(whoOf(state, state.seat), mood);
  }

  /** Der Gegner tritt auf, sofern seine Figur schon geladen ist. Ein Tipp auf „Vorspulen“ beginnt sofort. */
  private playIntro(state: MatchState, waited = false, marched = false): void {
    const rival = this.castSeat >= 0 ? state.seats[this.castSeat] : undefined;
    const calm = this.isCalm;
    const { career } = this;
    const facts = rival && career && state.seats.length === 2 ? (career.kind === 'tale' ? taleIntro(career) : duelCard(this.save, career)) : null;
    const card = career?.kind === 'cup' && this.save.career.cup ? presentedBy(mainBrand(this.save.career.cup.seed), facts) : facts;
    const isSeries = career?.kind === 'feud' || career?.kind === 'tale';
    const marches = this.venue === 'palast' && rival !== undefined && !calm && !marched && state.seats.length === 2 && !this.isMachine(rival);
    // Die Karte wartet nicht auf die Figur. Im Palast kommt sie erst nach dem Einmarsch.
    if (!waited && !marches) this.ui.hud.setDuel(card);
    if (rival && !calm && !waited && !this.show.isThere) {
      this.ui.hud.setSkippable(true);
      this.pace(isSeries ? SERIES_MS : ENTRANCE_WAIT_MS, () => this.begin());
      return void this.entrance.then(() => {
        if (this.match?.seed === state.seed && this.match.phase === 'intro') this.playIntro(state, true);
      });
    }
    const marchMs = marches ? this.march(rival) : 0;
    if (marchMs > 0) {
      this.ui.hud.setSkippable(true);
      return this.pace(marchMs, () => this.playIntro(state, true, true));
    }
    if (marches || marched) this.ui.hud.setDuel(card);
    const shown = !rival || calm ? 0 : this.isMachine(rival) ? this.show.introMachine() : this.show.intro(calm, wornOf(this.save).entrance);
    // Die Karte zur Serie steht länger, sonst liest sie niemand. Ein Tipp geht sofort weiter.
    const ms = Math.max(shown, isSeries ? SERIES_MS : card ? CARD_MS : 0);
    if (ms === 0) return this.begin();
    if (rival && !this.isMachine(rival) && !calm) this.enter(wornOf(this.save).entrance);
    this.ui.hud.setSkippable(true);
    if (facts) {
      // Name und Bilanz stehen schon auf der Karte.
    } else if (rival?.rivalId && state.seats.length === 2) this.notice(rival.name, career && careerText.opponents[career.opponent.id] ? careerText.opponents[career.opponent.id] : strings.rivals[rival.rivalId]?.title);
    else this.notice(lineUp(state));
    this.speak(state, 'greet');
    this.pace(ms, () => this.begin());
  }

  /** Beide kommen über den Laufsteg des Palasts. Liefert die Dauer. */
  private march(rival: SeatConfig): number {
    const names = { rival: rival.name, self: this.playerName };
    return this.show.march(names, (who) => {
      this.crowd(1);
      this.notice(names[who], who === 'self' ? barText.palace.home : rival.rivalId ? strings.rivals[rival.rivalId]?.title : undefined);
      this.clock.after(1900, () => this.match?.phase === 'intro' && this.crowd(0.6));
    });
  }

  /** Licht und Lärm zum eigenen Auftritt. */
  private enter(entrance: EntranceId | undefined): void {
    if (entrance === 'spot') {
      this.scene.stage.blackout();
      this.clock.after(1100, () => {
        this.scene.stage.glow();
        if (this.match?.phase === 'intro') this.crowd(0.5);
      });
    }
    if (entrance === 'neon') this.crowd(0.9);
    if (entrance === 'konfetti') this.scene.setConfetti(true);
  }

  private begin(): void {
    this.ui.hud.setDuel(null);
    this.pace(null);
    this.scene.setConfetti(false);
    this.hush();
    this.runner?.send({ t: 'start' });
  }

  /** Wie dieser Platz die letzte Aufnahme findet, die eigene oder die des anderen. */
  private mannerOf(state: MatchState, seat: number): Mood {
    const { rivalId = null } = state.seats[seat] ?? {};
    return mannerOf(rivalId ?? 'owner', this.visitResult(state), seat === state.seat, seat >= 0 ? nervesOf(state, seat).mood : 'calm');
  }

  /** Beide Bilder in den Ecken reagieren. Zu zweit springt bei großen Momenten ein Foto heraus, dann `true`. */
  private reactInCorners(state: MatchState): boolean {
    const { seats, seat } = state;
    const own = seats.findIndex(({ profile }) => profile === 'owner');
    const isDuel = seats.length === 2;
    const rival = this.castSeat;
    // Dem Automaten sieht man nichts an, dann gehört das Foto dem Spieler.
    const watcher = isDuel ? (seat === own && rival >= 0 && !this.isMachine(seats[rival]) ? rival : own) : -1;
    let photo = false;
    for (const place of new Set([own, rival])) {
      if (place < 0) continue;
      const mood = this.mannerOf(state, place);
      const isPhoto = place === watcher && mood.big;
      photo ||= isPhoto;
      this.corner.react(whoOf(state, place), isDuel || place === seat ? mood : { ...mood, clip: null }, isPhoto ? seats[place].name : null);
    }
    return photo;
  }

  private styleInput(state: MatchState): StyleInput {
    const { settings } = this.save;
    const { rivalId } = state.seats[state.seat];
    const out = state.format.mode === 'x01' && canFinish((state.mode as X01State).rests[state.seat], 1, state.format.out ?? 'double');
    return {
      visit: state.stats[state.seat].visits,
      tempo: tempoOf(rivalId),
      canFinish: out,
      nervous: out && rivalId !== null && rivalById(rivalId).traits.doublePressure > 0,
      mood: nervesOf(state, state.seat).mood,
      // Zu dritt und zu viert dauern die langen Kamerafahrten zu lange.
      calm: state.seats.length > 2 || prefersReducedMotion(settings.reducedMotion) || resolveQuality(settings.quality) === 'low'
    };
  }

  private showResult(state: MatchState): void {
    this.ui.hud.setSkippable(false);
    const { winner, seats, stats, format } = state;
    if (winner !== null) this.show.together(whoOf(state, winner));
    const best = this.isBest && (winner === null || seats[winner].profile === 'owner');
    const duel = seats.length > 1;
    // Die Karte sagt dasselbe noch einmal, die Meldung kann weg.
    this.messages.clear();
    this.ui.hud.setMessage(null);
    this.hush();
    this.scene.lowerArm();
    const { advised } = this;
    const { advice } = strings.settings;
    const hint = advised && (ASSISTS[advised].coins > ASSISTS[this.save.owner.assist].coins ? advice.normal : advice.easier(advice.names[advised]));
    const values = (read: (i: number) => string): string[] => seats.map((_, i) => read(i));
    const tried = format.mode === 'practice' ? (state.mode as PracticeState) : null;
    const drill = format.mode === 'drill' ? (state.mode as DrillState) : null;
    const stars = drill ? starsFor(drill.drill, drill.score) : 0;
    const champion = winner ?? (drill ? 0 : -1);
    const card: CardContent = {
      crest: crest({
        portrait: champion < 0 ? null : seats[champion].profile === 'owner' ? mirror(this.scene.selfPortrait) : stillOf(seats[champion]),
        name: seats[Math.max(champion, 0)].name,
        wreath: winner !== null || stars > 0,
        mood: winner === null ? (stars > 0 ? 'sieg' : 'leise') : seats[winner].kind === 'bot' && seats.some(({ kind }) => kind === 'human') ? 'leise' : 'sieg'
      }),
      title: drill
        ? trainingText.result[stars]
        : winner === null
          ? strings.card.over
          : duel
            ? strings.msg.matchWon(seats[winner].name)
            : soloWin(state),
      lines: [
        ...(format.mode === 'challenge' ? [strings.card.streak((state.mode as ChallengeState).streak)] : []),
        ...(this.lead ? [this.lead] : []),
        ...(this.career?.kind === 'tale' ? lossLines(this.booking, this.career) : defeatLine(this.booking))
      ],
      news: [
        ...newsOf('krone', best ? [strings.card.best] : []),
        ...careerNews(this.booking),
        ...newsOf('orden', this.feats.length > 0 ? [medalText.summary(this.feats)] : []),
        ...this.news,
        ...newsOf('frage', hint ? [hint] : [])
      ],
      ...(tried && { picture: hitPicture(this.ownHits ?? tried.hits, format.board) }),
      ...(drill && { picture: this.lift ? h('div', { class: 'lifted' }, starRow(stars), skillLift(this.lift, this.save.owner.assist, this.save.settings.reducedMotion)) : starRow(stars) }),
      ...(!tried && { slip: this.slip(state) }),
      story: (this.story && storyCard(this.story, seats.map(({ name }) => name))) ?? undefined,
      table: {
        head: values((i) => (duel ? seats[i].name : '')),
        rows: [
          ...(state.unitsToWin > 1 ? [[strings.card.rows.legs, ...values((i) => String(state.unitsWon[i]))]] : []),
          ...resultRows(state),
          ...(countsPoints(format.mode) ? [[strings.card.rows.average, ...values((i) => strings.number(threeDartAverage([{ points: stats[i].points, dartsThrown: stats[i].darts }])))]] : []),
          [strings.card.rows.darts, ...values((i) => String(stats[i].darts))],
          ...(format.mode === 'x01' ? [[strings.card.rows.busts, ...values((i) => String(stats[i].busts))]] : [])
        ]
      },
      actions: this.career ? this.careerActions(this.career) : isLeagueId(state.matchId) ? this.leagueActions(state) : [
        {
          label: duel ? strings.card.rematch : strings.card.again,
          primary: true,
          art: goArt(duel ? 'duell' : 'pfeile'),
          run: () => {
            this.ui.hud.hideCard();
            this.open(format, seats, (runner) => runner.start(this.equipped(rematchConfig(state, newMatchSeed()))));
          }
        },
        drill ? { label: trainingText.back, art: goArt('ziel'), run: () => this.ui.router.backTo('training') } : seats.some(({ trial }) => trial) ? this.toShelf() : tried ? { label: rpgText.bench.back, art: goArt('pfeile'), run: () => this.ui.router.backTo('workshop') } : { label: strings.card.modes, art: goArt('scheibe'), run: () => this.ui.router.leave() }
      ]
    };
    const again = this.againAction(state);
    if (again) card.actions[0] = again;
    if (advised) {
      this.store.update((save) => void (save.assistRun = save.assistRun && offered(save.assistRun, advised)));
      const take: CardAction = {
        label: advice.take(advice.names[advised]),
        look: 'wide',
        art: goArt('ziel'),
        run: () => {
          this.store.update((save) => void (save.owner.assist = advised));
          this.applySave();
          this.ui.tell(advice.taken(advice.names[advised]));
          // Die Karte bleibt, nur das Angebot ist erledigt.
          this.ui.hud.hideCard();
          card.actions = card.actions.filter((action) => action !== take);
          card.news = card.news?.filter(({ text }) => text !== hint);
          this.ui.hud.showCard(`ergebnis-${state.matchId}`, card);
        }
      };
      card.actions.push(take);
    }
    const { freshIssue } = this;
    if (freshIssue !== null && this.booking) card.actions.splice(1, 0, { label: paperText.fresh, look: 'news', art: goArt('zeitung'), run: () => void openPaper(this.port, freshIssue) });
    const watch = drill ? null : this.watchAction(state, () => this.ui.hud.showCard(`ergebnis-${state.matchId}`, card));
    if (watch) card.actions.push(watch);
    this.ui.hud.showCard(`ergebnis-${state.matchId}`, card);
    // Erst das Ergebnis, dann die Ehrung. Wer schon weitergeklickt hat, bekommt sie danach.
    const { runner } = this;
    setTimeout(() => this.runner === runner && this.ui.router.current === 'match' && this.honour(), HONOUR_MS);
  }

  /** Lohn, eigene Treffer und freie Punkte. `undefined`, wenn es davon nichts gibt. */
  /** So wirft die eigene Figur von außen gesehen. */
  private get throwClip(): ThrowClip | undefined {
    const style = styleOf(rpgOf(this.save));
    return style ? STYLE_CLIP[style] : undefined;
  }

  private get knackName(): string | null {
    const trait = this.match?.seats.find(({ profile }) => profile === 'owner')?.gear?.trait;
    return trait ? rpgText.bench.traits[trait][0] : null;
  }

  private slip({ format, seats }: MatchState): HTMLElement | undefined {
    const { save, purse, booking, featCoins } = this;
    const { gained } = this.store;
    const { xp } = rpgOf(save);
    const coins = Math.max(0, gained.coins - purse.coins);
    const grown = Math.max(0, gained.xp - purse.xp);
    const talents = freePoints(rpgOf(save));
    const setId = dartSetById(save.owner.dart.barrelId).id;
    const polish = freePolish(save, setId);
    const hits = format.mode === 'drill' || !this.ownHits?.length ? null : hitPicture(this.ownHits, format.board);
    if (coins === 0 && grown === 0 && !hits) return undefined;
    const { match, feats, other } = strings.card.sources;
    const won = booking?.coins ?? 0;
    return createSlip({
      coins,
      sources: [[match, won], [feats, featCoins], [other, coins - won - featCoins]],
      xp: { from: Math.max(0, xp - grown), to: xp },
      hits,
      highlights: (limit) => highlightsOf(this.ownHits ?? [], this.history.flatMap(({ seat, points }) => (seats[seat].profile === 'owner' && points !== null ? [points] : [])), format.board, limit),
      knack: this.knackName && this.knack.count > 0 ? rpgText.knack.count(this.knackName, this.knack.count) : null,
      points: [
        ...(talents > 0 ? [{ label: rpgText.points.talent(talents), run: () => this.ui.router.backTo('profile') }] : []),
        ...(polish > 0 ? [{ label: rpgText.points.polish(polish), run: () => this.ui.router.backTo('workshop') }] : [])
      ]
    }, prefersReducedMotion(save.settings.reducedMotion));
  }

  /** Nach einem Probewurf mit Ware: dorthin, wo man sie in der Hand hatte. */
  private toShelf(): CardAction {
    const from = this.ui.router.latest('shop', 'workshop');
    return { label: from === 'shop' ? shopText.back : rpgText.bench.back, art: goArt(from === 'shop' ? 'laden' : 'pfeile'), run: () => this.ui.router.backTo(from) };
  }

  /** Der Automat der Woche und der Geist beginnen von vorn, statt eine gewöhnliche Revanche zu geben. */
  private againAction({ matchId, seats, format }: MatchState): CardAction | null {
    if (isWeeklyId(matchId)) return { label: extrasText.weekly.again, primary: true, art: goArt('strikeomat'), run: () => this.playWeekly() };
    const key = seats.some(({ ghost }) => ghost) ? ghostKey(format) : null;
    return key ? { label: extrasText.ghost.again, primary: true, art: goArt('spiegel'), run: () => this.playGhost(key) } : null;
  }

  /** Zeitlupe vom schönsten Wurf des Tages, sofern er auf dieser Scheibe steckte. */
  private watchAction({ winner, matchId, format, seats }: MatchState, back: () => void): CardAction | null {
    const { bestThrow } = this.save;
    if (!bestThrow || bestThrow.day !== localDay() || bestThrow.board !== boardOf(format).id) return null;
    const { runner } = this;
    const { hud } = this.ui;
    return {
      label: extrasText.best.button,
      look: 'film',
      art: filmFrame(bestThrow),
      run: () => {
        this.show.watch();
        this.scene.setConfetti(false);
        hud.hideCard();
        hud.setSkippable(true);
        this.notice(extrasText.best.watch(bestThrow.field));
        this.audio.play('whoosh', { rate: 0.5 });
        const point = { x: bestThrow.x, y: bestThrow.y };
        const set = dressedSet(this.save, bestThrow.set || this.save.owner.dart.barrelId);
        const stuck = this.match?.stuck ?? [];
        this.replay.play({ point, set, others: [], pace: REPLAY.best, clip: this.throwClip, cheer: 'good', calm: this.isCalm, onLand: () => {
          const field = fieldById(bestThrow.field);
          this.scene.pulseImpact({ kind: 'stuck', field, score: field.score, point });
          this.audio.play('good', { rate: 0.8 });
        }, onDone: () => {
          if (this.runner !== runner || this.match?.matchId !== matchId) return;
          hud.setSkippable(false);
          this.messages.clear();
          hud.setMessage(null);
          this.scene.placeStuck(stuck, this.dartOf(seats[this.match.seat].kind === 'bot'));
          if (winner === null) this.scene.setShot({ kind: 'board' });
          else if (this.match) this.poseResult(this.match);
          back();
          this.honour();
        } });
      }
    };
  }

  /** Nach einem Sieg geht es auf die nächste Stufe, sonst gibt es noch eine Revanche. */
  private cardActions(played: CareerMatch): CardAction[] {
    const { id } = played.opponent;
    const old = Number(played.id.split(':')[2]) as Stage;
    const stage = this.booking?.won && old < 3 ? ((old + 1) as Stage) : old;
    const next = cardMatch(this.save, id, stage);
    const back: CardAction = { label: albumText.rival.back, art: goArt('album'), run: () => this.ui.router.backTo('album') };
    if (!next) return [{ ...back, primary: true }];
    return [{ label: stage === old ? careerText.rematch : albumText.rival.goOn(stage), primary: true, art: faceOf(next), run: () => this.playCareer(next) }, back];
  }

  /** Nach einem Sieg geht die Geschichte weiter, sonst versucht man es noch einmal. */
  private taleActions(played: CareerMatch): CardAction[] {
    const next = nextMatch(this.save.career, played);
    const book: CardAction = { label: taleText.toBook, art: goArt('buch'), run: () => this.ui.router.backTo('tale') };
    if (this.booking?.won !== false || !next) return [{ label: taleText.goOn, primary: true, art: goArt('buch'), run: () => void (played.side ? goSide(this.port, this.ui.router, played.side) : goTale(this.port, this.ui.router)) }, book];
    return [{ label: taleText.retry, primary: true, look: 'again', art: faceOf(next), run: () => this.playCareer(next) }, book];
  }

  private careerActions(played: CareerMatch): CardAction[] {
    if (played.kind === 'card') return this.cardActions(played);
    const { booking } = this;
    if (played.kind === 'tale') return this.taleActions(played);
    const back: CardAction = { label: careerText.toCareer, art: goArt('leiter'), run: () => this.ui.router.backTo('career') };
    // Die Herausforderung wartet in der Karriere.
    if (booking?.asks) return [{ ...back, label: feudText.asks(opponentAt(booking.asks, 0).name), primary: true }];
    // Nach einem Aufstieg gibt es dort Neues zu sehen.
    const next = booking?.tierUp ? null : nextMatch(this.save.career, played);
    if (!next) return [{ ...back, primary: true }];
    const duel = next.kind === 'feud' ? feudOf(this.save.career).duel : null;
    if (duel) return [{ label: feudText.next(eveningOf(duel), next.opponent.name), primary: true, art: faceOf(next), run: () => this.playCareer(next) }, back];
    // Nach einem Duellabend geht es in Liga oder Leiter weiter.
    if (played.kind === 'feud' && next.kind === 'ladder') return [{ label: careerText.onTo(next.opponent.name), primary: true, art: faceOf(next), run: () => this.playCareer(next) }, back];
    if (next.kind !== 'ladder') return [{ label: next.kind === 'season' ? seasonText.next(this.save.career.season?.results.length ?? 0, next.opponent.name) : careerText.cup.next(careerText.cups[next.cup ?? 'stadt'].rounds[this.save.career.cup?.round ?? 0]), primary: true, art: faceOf(next), run: () => this.playCareer(next) }, back];
    // Nach einem Sieg geht es zum Nächsten, wer verloren hat, will erst die Revanche.
    const ahead = booking?.won ? nextUp(this.save.career) : null;
    const rematch: CardAction = { label: careerText.rematch, primary: !ahead, look: 'again', art: ahead ? goArt('duell') : faceOf(next), run: () => this.playCareer(next) };
    return ahead ? [{ label: careerText.onTo(ahead.opponent.name), primary: true, art: faceOf(ahead), run: () => this.playCareer(ahead) }, rematch, back] : [rematch, back];
  }

  /** Nach einem Sieg geht es zum Nächsten, sonst gibt es Revanche. */
  private leagueActions({ matchId, winner }: MatchState): CardAction[] {
    const { career } = this.save;
    const played = stepOf(matchId);
    const fresh = winner === 0 ? nextStep(career) : null;
    const step = fresh ?? played;
    const back: CardAction = { label: leagueText.back, art: goArt('lauflicht'), run: () => this.ui.router.backTo('league') };
    if (!step) return [{ ...back, primary: true }];
    return [{ label: fresh ? leagueText.goOn(stepName(fresh)) : leagueText.again, primary: true, art: face(step.rivalId, stepName(step)), run: () => this.playLeague(step) }, back];
  }

  /** Platz, dessen Figur gerade an der Linie steht, -1 ohne Gegenüber. */
  private castSeat = -1;
  /** Zählt die Wechsel an der Linie. Wer vorspult, wartet auf keinen mehr. */
  private castCall = 0;
  /** Lampen und Anzeige, nur am Automaten. */
  private arcade: ArcadeShow | NightShow | null = null;
  private arcadeSkin: MachineSkin = 'strike';
  private isBest = false;
  /** Wurfhilfe, die die Ergebniskarte anbietet. */
  private advised: AssistId | null = null;
  /** Die laufende Aufnahme. Beim Vorspulen ist der Stand des Matches schon weiter. */
  private visit: { fields: string[]; hits: number; closed: boolean } = { fields: [], hits: 0, closed: false };
  private before: MatchState | null = null;
  private quips: QuipPicker | null = null;
  private hushBubble: (() => void) | null = null;
  private tutorial: TutorialState | null = null;
  /** Das Bild vom Überwerfen gab es in diesem Match schon. */
  private bustShown = false;

  private recordBest(seat: number, darts: number, state: MatchState): void {
    const key = hasHeadStart(state, seat) ? null : bestKey(state.format);
    if (key === null || state.seats[seat].profile !== 'owner') return;
    const old = this.save.bests[key];
    if (typeof old === 'number' && darts >= old) return;
    this.isBest = true;
    this.store.update((save) => void (save.bests[key] = fewerDarts(save.bests[key], darts)));
  }

  /** In Modi mit Punktzahl ist mehr besser, etwa Aufgaben im Finish-Training. */
  private recordScore({ format, mode, seats }: MatchState): void {
    const key = scoreKey(format);
    const seat = seats.findIndex(({ profile }) => profile === 'owner');
    const score = key === null || seat < 0 ? 0 : (engineFor(format.mode).score?.(mode, seat) ?? 0);
    if (key === null || score <= (this.save.bests[key] ?? 0)) return;
    this.isBest = true;
    this.store.update((save) => void (save.bests[key] = score));
  }

  // --- Wurf ----------------------------------------------------------------

  private throwDart(aim: PointMm, holdMs: number, kind: InputKind, from: PointMm): void {
    const { match, runner, assist } = this;
    if (!match || !runner || !this.canHold) return;
    this.hush();
    const key = dartKey(match);
    const meant = meantPoint(aim, { swayMm: this.swayShown, leftMm: leftOf({ aim, from, swayShown: this.swayShown }) });
    const tweak = this.tweak(meant);
    const wasOn = this.isKnackOn(match, meant);
    this.lastTweak = { finishing: this.isFinishing(match), tiredMs: tweak.tiredMs };
    const raw = resolveThrow(
      { aim, from, swayShown: this.swayShown, holdMs, calibrationMs: this.calibrationMs(kind), dart: this.dartOf(false).stats, assist, board: boardOf(match.format), tweak },
      streamFor(key, 'skill')
    );
    const settled = settleLanding(raw.point, match.stuck, { bounce: assist.bounce, board: match.format.board, bounceTimes: tweak.bounce }, streamFor(key, 'settle'));
    if (wasOn || settled.held) this.knack.count += 1;
    // Die Eigenart merkt sich nur, was der Besitzer des Sets geworfen hat.
    if (this.throwerId === 'owner') this.knack.landed(boardOf(match.format).fieldAt(meant), settled.kind === 'stuck' ? settled.field.id : 'MISS');
    // Beim Wasserglas zählt nur das Halten. Wer da früh loslässt, soll keinen Zeitausgleich lernen.
    if (assist.timing > 0 && match.format.drill !== 'ruhe') {
      const { rawMs } = raw.breakdown.timing;
      this.lateBy = { profile: this.throwerId, kind, ms: rawMs };
    }
    this.knowPulse();
    runner.send({ t: 'holdStart' });
    runner.send({ t: 'release', settled: { aim, settled, flightMs: raw.flightMs, breakdown: raw.breakdown } });
    this.probe?.onThrow(raw.breakdown, kind);
    if (this.debug && this.cloud) {
      const b = raw.breakdown;
      this.debug.set('Wolke', this.cloud.add({ x: raw.point.x - aim.x, y: raw.point.y - aim.y }));
      this.debug.set('Wurf', `Zeit ${b.timing.rawMs.toFixed(0)} ms (Ausgleich ${this.calibrationMs(kind).toFixed(0)}) = ${b.timingMm.toFixed(1)} mm · Schwanken ${b.swayMm.x.toFixed(1)}/${b.swayMm.y.toFixed(1)}, übrig ${(b.leftMm ?? b.swayMm).x.toFixed(1)}/${(b.leftMm ?? b.swayMm).y.toFixed(1)} · Rest ${b.residualMm.x.toFixed(1)}/${b.residualMm.y.toFixed(1)}`);
    }
  }

  private keepTiming(): void {
    const { lateBy } = this;
    this.lateBy = null;
    if (!lateBy) return;
    this.store.update((save) => {
      const calibration = new Calibration(save[lateBy.profile].timingErrorsMs[lateBy.kind]);
      calibration.add(lateBy.ms);
      save[lateBy.profile].timingErrorsMs[lateBy.kind] = calibration.toJSON();
    });
  }

  /** Armband an der Hand, die gerade wirft. */
  private get ownBand(): BandId | undefined {
    return this.match?.seats[this.match.seat].profile === 'owner' ? wornOf(this.save).band : undefined;
  }

  private launch(throwId: number, settled: SettledThrow, bot: boolean): void {
    this.audio.play('whoosh');
    const to = boardToWorld(settled.settled.point, new Vector3());
    const machine = bot && this.match !== null && this.isMachine(this.match.seats[this.match.seat]);
    const { from, delayMs } = machine ? { from: FLAP, delayMs: 0 } : bot ? { from: this.show.fly(settled.aim, settled.settled.point), delayMs: 0 } : this.scene.release();
    const path = { from, to: { x: to.x, y: to.y, z: to.z }, startDelayMs: delayMs, durationMs: settled.flightMs, ...(machine && { via: LOOP, durationMs: LOOP_MS }) };
    const flight = this.flights.launch(path, { throwId, settled }, this.clock.nowMs);
    this.scene.showFlight(flight.id, this.dartOf(bot));
  }

  /** Erst beim Einschlag gibt es Punkte. */
  private onLand({ id, path, payload: { throwId, settled } }: Flight<Launched>): void {
    if (settled.settled.kind === 'stuck') this.scene.stick(id, path);
    else this.scene.drop(id, path);
    if (settled.settled.held && this.knackName) this.ui.hud.flashKnack(this.knackName);
    this.scene.pulseImpact(settled.settled, this.match?.seats[this.match.seat].profile === 'owner' ? wornOf(this.save).glow : undefined);
    this.soundImpact(settled);
    if (this.ownBand === 'rex' && settled.settled.kind === 'stuck' && settled.settled.field.score > 20) this.scene.glitter(settled.settled.point);
    this.charmDarts(settled.settled.kind === 'stuck');
    const own = this.match?.seats[this.match.seat].kind === 'human';
    this.runner?.send({ t: 'landed', throwId });
    const pop = this.match && hitPop(settled.settled, this.match);
    const place = pop && this.scene.onScreen(settled.settled.point);
    if (pop && place) this.ui.hud.popHit(place, pop);
    if (own || this.show.isFull) this.hitPause();
  }

  /** Stille Kleinigkeiten nach dem Einstecken: Glanz auf der Gravur, Fäden von Mias Band. */
  private charmDarts(isStuck: boolean): void {
    const { match } = this;
    if (!match || !isStuck || match.seats[match.seat].profile !== 'owner') return;
    if ((this.ownDart() as DressedSet).look?.engraved) this.scene.shineDart();
    if (this.ownBand === 'mia') this.scene.tieDarts();
  }

  private hitPause(): void {
    if (!prefersReducedMotion(this.save.settings.reducedMotion)) this.clock.holdMs(HIT_PAUSE_MS);
  }

  /** Läuft vor der Wertung, solange der neue Dart noch nicht zu den steckenden zählt. */
  private soundImpact({ settled, flightMs }: SettledThrow): void {
    const { match } = this;
    if (!match) return;
    const { x, y } = settled.point;
    const bot = match.seats[match.seat].kind === 'bot';
    const board = boardOf(match.format);
    this.strongStreak = isStrong(settled) ? this.strongStreak + 1 : 0;
    const sounds = impactSounds({
      settled,
      wireDistanceMm: board.wireDistance(settled.point),
      nearestStuckMm: Math.min(...match.stuck.map((other) => Math.hypot(x - other.x, y - other.y))),
      speedMs: (board.ocheM / flightMs) * 1000,
      weightG: this.dartOf(bot).stats.weightG,
      strongStreak: this.strongStreak,
      board: board.id
    });
    for (const { id, gain, rate } of sounds) this.audio.play(id, { gain, rate, pan: (0.3 * x) / BOARD_MM.edge });
    const touched = sounds[0].id === 'wire' || sounds[0].id === 'bounce';
    if (!bot) buzz(isStrong(settled) ? 'strong' : touched ? 'wire' : 'land', this.save.settings.vibration);
  }

  // --- Menüs und Einstellungen ----------------------------------------------

  private change(edit: (save: SaveV2) => void): void {
    const { season } = this.save.career;
    this.store.update(edit);
    if (this.save.career.season?.seed !== season?.seed && this.scene.bar.isOpen && this.site === 'kneipe') this.scene.bar.rewrite(this.pubHonours());
    this.applySave();
    this.settleAwards();
    // Auch eine Lokalrunde kann eine Stufe bringen. Mitten im Match wartet die Feier.
    if (!this.runner) this.honour();
  }

  /** Überträgt Einstellungen und Ausrüstung in Ansicht und Eingabe. */
  private applySave(): void {
    const { settings } = this.save;
    applyMotion(prefersReducedMotion(settings.reducedMotion));
    setChosenQuality(settings.quality);
    this.audio.setEnabled(settings.sound);
    this.ambience.setEnabled(settings.sound);
    this.announcer.use(settings.sound ? (settings.caller ?? null) : null);
    this.setMood();
    this.applySpace();
    this.input.machine.gain = settings.aimGain;
    this.scene.setPalette(settings.palette);
    this.showRanks();
    document.documentElement.dataset.palette = settings.palette;
    this.applyThrower();
    // Wechselt die Wurfhand mitten im Match, wechselt auch der Avatar sie.
    if (this.runner) void this.show.loadSelf(this.figureOf('owner'));
    this.scene.syncDart(this.dartOf(false));
    this.ui.setHand(this.save.owner.handedness);
  }

  /** Der Hauptsponsor gehört zum Turnier, der Spruch auf dem Ring zur Runde. */
  private tellSponsors(match: CareerMatch | null = null): void {
    const { cup } = this.save.career;
    const isCup = match?.kind === 'cup' && cup !== undefined && cup !== null;
    this.scene.setOccasion(isCup ? { isCup, seed: cup.seed, round: cup.round } : { isCup, seed: Math.floor(Math.random() * 997), round: 0 });
  }

  /** Ort des Matches mit seinem Klang. Der Automat steht in der Spielhalle. `?halle`, `?palast`, `?hafen` und `?zelt` zeigen diese Orte immer. */
  private setVenue(match: CareerMatch | null, board: BoardId, format?: MatchFormat): void {
    const { current } = this.ui.router;
    // Ein freies Spiel findet dort statt, wo man gerade ist.
    const here = current === 'bar' ? this.site : current === 'match' ? this.venue : 'kneipe';
    this.venue = FORCE_VENUE ?? (board === 'soft' ? 'spielhalle' : match ? venueOf(match) : format?.tent ? 'zelt' : format?.swell ? 'hafen' : here === 'zelt' ? this.site : here === 'spielhalle' ? 'kneipe' : here);
    this.tellSponsors(match);
    void this.scene.setRoom(this.venue);
    this.applySpace();
    this.setMood();
  }

  /** Musik und Stimmen richten sich danach, ob gerade geworfen wird. */
  private setMood(): void {
    const phase = this.match?.phase;
    const mood = this.ui.router.current !== 'match' ? 'menu' : phase && ['intro', 'unitEnd', 'result'].includes(phase) ? 'show' : 'play';
    this.ambience.set(this.venue, mood, this.save.settings.music);
    if (this.venue === 'hafen') this.audio.prepareHarbour();
    if (this.venue === 'zelt') this.audio.prepareTent();
    if (this.venue === 'kneipe' && this.ui.router.current === 'bar') this.audio.preparePub();
    this.scene.spirit = mood === 'play' && this.match ? tentMood(this.match, this.match.seat) / 2 : 0;
    // Nur solange gespielt wird: Beim Ergebnis steht der Boden wieder still.
    this.scene.swell = mood === 'play' && this.match !== null && isSwell(this.match);
  }

  /** Zwischen zwei Zügen, damit sich das Bild nie beim Zielen ändert. */
  private tuneQuality(): void {
    const tier = this.governor.decide();
    if (this.save.settings.quality !== 'auto' || (!tier && !this.governor.tight)) return;
    setMeasuredTier(this.governor.tier, this.governor.tight);
    if (tier) rememberTier(this.device, tier);
    this.scene.layout();
    this.applySpace();
  }

  /** Große Bühne mit Publikum: Stadthalle oder Kronenpalast. */
  private get isArena(): boolean {
    return isStage(this.venue);
  }

  /** Die Probe klingt wie später in der Halle. */
  private async hearCaller(voice: CallerId, gain: number): Promise<boolean> {
    this.audio.unlock();
    if (resolveQuality(this.save.settings.quality) !== 'low') this.audio.setSpace('arena');
    return this.announcer.sample(voice, gain);
  }

  private applySpace(): void {
    // Der Raumhall kostet auf schwachen Geräten Rechenzeit.
    this.audio.setSpace(resolveQuality(this.save.settings.quality) === 'low' ? 'dry' : this.isArena ? 'arena' : 'pub');
  }

  /** In der Halle reagiert das Publikum, in der Spielhalle die ganze Technik, in der Kneipe die Stammgäste am Tresen. */
  private crowd(level: number): void {
    // Solange der Ansager ruft, hält sich der Saal etwas zurück. Danach bricht es los.
    const wait = this.announcer.leftMs * CROWD_AFTER;
    if (wait < CROWD_WAIT_MS) return this.roar(level);
    this.roar(level * 0.4);
    this.clock.after(wait, () => this.roar(level));
  }

  private roar(level: number): void {
    this.audio.play('applause', { gain: level });
    // Etwas tiefer abgespielt klingen die jungen Stimmen erwachsen.
    this.ambience.shot('jubel', 0.5 * level, 0.86);
    if (this.venue === 'spielhalle') {
      this.scene.cheer(level);
      // Zwei Automaten antworten aus verschiedenen Ecken.
      this.clock.after(650, () => this.audio.play('arcadeTurn', { gain: 0.35 * level, rate: 0.8, pan: -0.8 }));
      this.clock.after(1150, () => this.audio.play('arcadeTurn', { gain: 0.3 * level, rate: 1.25, pan: 0.8 }));
    }
    if (this.venue === 'kneipe' || this.venue === 'hafen' || this.venue === 'zelt') this.scene.cheer(level);
    if (!this.isArena) return;
    this.clock.after(180, () => this.audio.play('applause', { gain: level, rate: 0.88, pan: -0.4 }));
    this.clock.after(420, () => this.audio.play('applause', { gain: level * 0.8, rate: 1.1, pan: 0.4 }));
    this.scene.cheer(level);
  }

  private applyThrower(): void {
    const { settings } = this.save;
    this.scene.updateOptions({
      quality: settings.quality,
      reducedMotion: prefersReducedMotion(settings.reducedMotion),
      handedness: this.match && hasRule(this.match.format, 'hand', this.match.seat) ? (this.thrower.handedness === 'left' ? 'right' : 'left') : this.thrower.handedness,
      pixels: settings.pixels === true,
      holdZoom: settings.holdZoom !== false
    });
    // In der Bar ist der Arm nicht zu sehen, sein Bildspeicher gehört dort den Gästen.
    if (this.scene.bar.isOpen) return;
    const isOwner = this.throwerId === 'owner';
    const { band } = isOwner ? wornOf(this.save) : {};
    if (band === 'mia') this.audio.prepareFeast();
    if (band === 'uhr') this.audio.prepareDrill();
    this.scene.setManner({ style: isOwner ? styleOf(rpgOf(this.save)) : null, lively: !prefersReducedMotion(settings.reducedMotion), ...(isOwner && wornOf(this.save)) });
    this.scene.wearArm(this.armOf(this.throwerId));
  }

  /** Was in diesem Match für Aufträge und Tagesziel zählt. */
  private get counting(): { errands: boolean; daily: boolean } {
    return { errands: this.extras.counts, daily: this.recorder !== null };
  }

  private syncHud(): void {
    if (!this.match) return;
    this.ui.hud.render(hudModel(this.match));
    this.ui.hud.breath.shown = canBreathe(this.match, this.feltIn(this.match));
    this.nerves.hint(true);
    const helper = canCall(this.match, this.feltIn(this.match)) ? this.match.format.pressure?.corner : undefined;
    this.ui.hud.helper.show(helper ?? null, helper && rivalById(helper).name);
    const dart = this.dartOf(this.match.seats[this.match.seat].kind === 'bot');
    const again = () => this.syncHud();
    // Der Dart des anderen soll fertig sein, wenn er hinüberfliegt.
    if (this.match.seats.some(({ kind }) => kind === 'bot')) for (const bot of [false, true]) this.scene.spinPicture(this.dartOf(bot), again);
    this.ui.hud.setDart(this.scene.stripPicture(dart, again), this.match.seat, this.scene.spinPicture(dart, again));
    const bet = openBet(this.save, this.match.matchId);
    this.ui.hud.setWager(bet && wagerView(this.save, bet, isBetNear(bet, this.match)));
    this.ui.hud.setQuests([...houseQuests(this.match.format.house?.rules ?? []), ...questsOf(this.save, this.counting)]);
    this.scene.drill.set(this.match.format.mode === 'drill' ? drillView(this.match.mode as DrillState) : null, this.thrower.handedness === 'left');
    this.arcade?.sync(this.match);
    const lights = lightsOf(this.match);
    if (lights) this.scene.setLights(lights);
    else if (!this.tutorial) this.showTarget(this.match);
  }

  /** Verlangt der Modus kein Feld, leuchtet der Weg auf null. */
  private showTarget(match: MatchState): void {
    const target = targetOf(match);
    if (target) this.scene.setTarget(target);
    else this.scene.setFinish(finishMarks(match, this.save.settings.finish ?? 'all'), ownerThrows(match) && ['aiming', 'flight', 'landed'].includes(match.phase) ? (openBet(this.save, match.matchId)?.field ?? null) : null);
  }

  /** Vielleicht kommt vor dieser Aufnahme jemand mit einer Wette. Das Match steht, bis man geantwortet hat. */
  private callBet(): void {
    this.clock.after(BET_MS, () => {
      const { match } = this;
      if (!match || match.holding || this.clock.paused || !this.extras.counts) return;
      const bet = offerBet(this.save, match, localDay());
      if (!bet) return;
      this.input.cancel();
      this.clock.pause('card');
      this.audio.play('errand', { gain: 0.7 });
      void askBet(this.save, bet).then((isTaken) => {
        this.store.update((save) => void (save.bets = answerBet(save, bet, localDay(), isTaken)));
        this.clock.resume('card');
        this.syncHud();
      });
    });
  }

  private followBet(effect: FlowEffect, state: MatchState): void {
    const bet = openBet(this.save, state.matchId);
    const verdict = bet && judgeBet(bet, effect, state);
    if (!bet || !verdict) return;
    this.ui.hud.closeWager(betText.says[verdict][bet.from]);
    let prize: BetPrize | null = null;
    this.store.update((save) => void (prize = settleBet(save, verdict)));
    if (prize) {
      this.ui.hud.showDeed(betDeed(this.save, bet, prize));
      this.scene.setConfetti(true);
      this.clock.after(PARTY_MS, () => this.match?.phase !== 'result' && this.scene.setConfetti(false));
    }
  }
}

/** Wirft gerade, wem dieses Gerät gehört? */
const ownerThrows = ({ seats, seat }: MatchState): boolean => seats[seat].profile === 'owner';

const noteFor = (breakdown: ThrowBreakdown): string => {
  const note = explainThrow(breakdown);
  if (note.key === 'timing') return note.high ? strings.throwNote.early(note.ms) : strings.throwNote.late(note.ms);
  return strings.throwNote[note.key];
};
