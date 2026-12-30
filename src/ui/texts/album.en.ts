import type { Text } from '../../i18n/lang';
import type { albumDe } from './album.de';
import type { Quirk, Stage, whereToMeet } from '../../game/album/rivals';
import type { Rarity } from '../../game/album/sets';

/** Texte des Sammelalbums. */
export const albumEn: Text<typeof albumDe> = {
  title: 'Album',
  tile: (percent: number) => `${percent} % entdeckt`,
  tabs: { sets: 'Pfeile', rivals: 'Gegner', medals: 'Orden', coasters: 'Deckel', finds: 'Halle' },
  progress: (n: number, all: number, percent: number) => `${n} von ${all} · ${percent} %`,
  search: 'Suchen',
  filter: 'Anzeigen',
  filters: { all: 'Alle', got: 'Im Album', open: 'Fehlt noch' },
  nothing: 'Dazu gibt es nichts im Album.',
  unknown: '???',
  previous: 'Vorheriger Eintrag',
  next: 'Nächster Eintrag',
  rarity: { gewoehnlich: 'Gewöhnlich', ungewoehnlich: 'Ungewöhnlich', selten: 'Selten', episch: 'Episch', legendaer: 'Legendär' } as Record<Rarity, string>,
  set: {
    missing: 'Fehlt noch',
    throwers: 'Damit wirft',
    stranger: 'jemand, den du noch nicht kennst',
    compare: 'Vergleichen mit',
    alone: 'Niemandem',
    level: 'Stufe'
  },
  rival: {
    where: {
      kneipe: 'Sitzt abends in der Kneipe.',
      verein: 'Spielt im Verein. Erst müssen die drei Stammgäste besiegt sein.',
      turnier: 'Spielt bei der Stadtmeisterschaft und in der Kneipenliga mit.',
      auswaerts: 'Kommt von auswärts und spielt in der Kneipenliga mit.',
      hafen: 'Ist am Hafen im „Klabauter“ zu Hause und spielt in der Kneipenliga mit.',
      zelt: 'Ist im Festzelt zu Hause und spielt in der Kneipenliga mit.',
      krone: 'Spielt nur um die Krone. Davon redet bisher kaum jemand.',
      spielhalle: 'Führt die Spielhalle und wartet dort am Automaten.',
      liga: 'Steht am Ende der Arcade-Liga.'
    } as Record<ReturnType<typeof whereToMeet>, string>,
    strength: 'Stärke',
    record: 'Bilanz',
    won: (won: number, lost: number) => `${won} gewonnen, ${lost} verloren`,
    high: 'Höchste Aufnahme',
    own: 'Deine beste dagegen',
    dart: 'Wirft mit',
    quirks: 'Eigenheiten',
    quirksOpen: 'Wie jemand tickt, merkt man erst beim Gewinnen. Schlag diese Figur einmal.',
    story: 'Geschichte',
    storyOpen: (left: number) => `Noch ${left === 1 ? 'ein Sieg' : `${left} Siege`}, dann wird erzählt.`,
    rim: ['Ohne Rand', 'Bronzener Rand', 'Silberner Rand', 'Goldener Rand'],
    stage: (stage: Stage) => `Stufe ${['I', 'II', 'III'][stage - 1]}`,
    stageNote: (strength: number, coins: number, done: boolean) => `Schnitt ${strength} · ${done ? '✓ ' : ''}${coins} Münzen`,
    stageLocked: (before: Stage) => `Erst Stufe ${['I', 'II', 'III'][before - 1]} gewinnen`,
    rematch: 'Revanche',
    against: (name: string) => `Revanche gegen ${name}`,
    goOn: (stage: Stage) => `Weiter: Stufe ${['I', 'II', 'III'][stage - 1]}`,
    back: 'Zum Album',
    fresh: (name: string) => `Neue Karte: ${name}`,
    newRim: (name: string, rim: 1 | 2 | 3) => `${name}: ${['bronzener', 'silberner', 'goldener'][rim - 1]} Kartenrand`
  },
  quirks: {
    launisch: 'Hat gute und schlechte Tage, manchmal im selben Leg.',
    verlaesslich: 'Wirft immer gleich gut. Auf einen Aussetzer wartest du vergeblich.',
    doppelangst: 'Wird beim Schlussdoppel nervös. Bleib dran, auch wenn du hinten liegst.',
    abgebrueht: 'Wird besser, je näher das Ende kommt.',
    stur: 'Zielt immer auf die Triple 20, auch wenn etwas anderes klüger wäre.',
    gemuetlich: 'Lässt sich vor jedem Wurf Zeit.',
    eilig: 'Wirft, ohne lange zu überlegen.',
    unauffaellig: 'Keine Schwäche bekannt. Und das ist schon die Auskunft.'
  } as Record<Quirk, string>,
  stories: {
    heinz: 'Heinz hat 41 Jahre lang Straßenbahnen gefahren, immer Linie 6, nie zu spät. Seine Pfeile hat er von einem Matrosen gewonnen, der den Anker darauf nicht hergeben wollte. Die Endhaltestelle der Linie 6 lag direkt vor der Kneipe, und irgendwann ist Heinz einfach sitzen geblieben.',
    mia: 'Mia fährt tagsüber Pakete mit dem Rad aus und wirft, wie sie fährt: schnell und knapp an allem vorbei. Mit zehn hat sie eine Lampe in der Spielhalle zerschossen. Lotte hat ihr dafür nicht Hausverbot gegeben, sondern den ersten Satz Pfeile.',
    kalle: 'Kalle hat die Kneipe beim Würfeln gewonnen und am nächsten Tag gemerkt, dass eine Hypothek dabei war. Seitdem zielt er auf die Triple 20. „Wenn schon, dann richtig“, sagt er. Einmal hat er die 180 geworfen, 1998, und es war keiner da.',
    bruno: 'Bruno schmiedet Gartentore und hat sich die Pfeile selbst gegossen, darum wiegen sie so viel. Vor der Meisterprüfung hat ihm die Hand gezittert, vor der Hochzeit auch, und vor jedem Schlussdoppel tut sie es bis heute. Die Ehe hält trotzdem.',
    selma: 'Dr. Frost hat über die Flugbahn von Hagelkörnern promoviert und kam in die Kneipe, um ihre Formeln zu prüfen. Sie führt Buch über jeden ihrer Würfe. Auf Seite 214 steht nur ein Wort: „Zufall?“ Sie hat es dreimal unterstrichen.',
    rex: 'Bevor er Rex war, hieß er Reinhold und stand auf der Kegelbahn seiner Eltern hinter den Kugeln. Das Kostüm hat seine Oma genäht. Sie sitzt bei jedem Finale in der dritten Reihe, und genau dann wirft er am besten.',
    paul: 'Paul durfte als Kind nie mitspielen, weil Heinz immer „gleich“ gesagt hat. Also hat er allein geübt, vierzig Jahre lang, im Gartenhaus. Heinz weiß bis heute nicht, wie gut sein Bruder ist, und Paul erzählt es ihm auch nicht.',
    jule: 'Jule hat das Radrennen gewonnen, bei dem Mia Zweite wurde, und ihr zum Trost das Dartspielen beigebracht. Seitdem wetten die beiden um den Abwasch. Mia hat sehr saubere Hände.',
    uwe: 'Uwe behauptet, die Frikadellen seien der einzige Grund für sein Kommen. Er hat allerdings einen Schlüssel zur Kneipe, seinen eigenen Haken an der Garderobe und in einem Glas neben der Kasse drei Pfeile, auf denen „Uwe“ steht.',
    joerg: 'Jörg trägt Klaviere in den vierten Stock und kann keines davon spielen. Einmal hat er im Treppenhaus Pause gemacht, einen Ton angeschlagen und vor Schreck die Bank fallen lassen. Beim Werfen ist er deshalb lieber laut.',
    gerda: 'Gerda führt die Vereinskasse und hat in zwanzig Jahren genau einen Pfennig vermisst. Sie fand ihn 2003 hinter der Dartscheibe. Seitdem lässt sie dort niemanden mehr allein.',
    ronny: 'Ronny hat 37 Videos von Rex auswendig gelernt, samt Verbeugung. Nur den Wurf hat er sich selbst beigebracht, weil auf den Videos immer jemand davorstand. Rex kennt ihn. Er nennt ihn „den mit den Haaren“.',
    willi: 'Opa Willi hat 1961 beim Schützenfest auf Luftballons geworfen und so viele Lebkuchenherzen gewonnen, dass der Budenbesitzer mit ihm teilen musste. Seine Hände zittern seit Jahren. „Die Hand schon“, sagt er, „der Pfeil nicht.“',
    pia: 'Pia Funke wollte nur zeigen, wie man eine Lampe repariert. Dann fiel ihr ein Pfeil aus der Tasche, mitten ins Bull, und 40.000 Leute haben zugesehen. Seitdem fragt niemand mehr nach der Lampe. Sie flackert übrigens immer noch.',
    enno: 'Enno Tide war 30 Jahre auf einem Bergungsschlepper und hat dort werfen gelernt, bei Seegang, auf eine Scheibe, die mitschwankte. An Land trifft Enno besser, traut dem Boden aber bis heute nicht.',
    violetta: 'Violetta Samt hat im Varieté Rosen vom Hut geworfen, mit verbundenen Augen. Einmal ging es daneben, das Publikum hielt es für den Höhepunkt. Seitdem weiß Violetta: Man muss nur so tun, als wäre es Absicht gewesen.',
    buchhalter: 'Seinen Namen kennt niemand, auf dem Anmeldebogen steht im Feld „Name“ nur „siehe Anlage“. In der Anlage stehen alle 162 Wege, ein Leg zu beenden, nach Schönheit sortiert. Der letzte ist durchgestrichen. Daneben steht: „Glück“.',
    kron: 'Viktor Kron hat den Kronenpalast als Kind durch den Lieferanteneingang betreten und Gläser gespült. Bei seinem ersten Titel war die Küche geschlossen besetzt, alle standen auf der Bühne. Seit dem fünften klatscht in der Küche niemand mehr. Er hat es bemerkt.',
    lotte: 'Lotte war dreimal Meisterin und hat danach alle drei Pokale eingeschmolzen, um den ersten Automaten zu bezahlen. „Pokale stehen rum“, sagt sie, „der Automat verdient Geld.“ Den vierten Titel wollte sie nicht. Es war kein Platz mehr für einen Automaten.',
    dartomat: 'Auf dem Typenschild steht „Baujahr 1986, Prototyp, nicht verkaufen“. Lotte hat ihn auf dem Flohmarkt gekauft. In der ersten Nacht hat er von selbst 301 gespielt, gegen niemanden, und verloren. Darüber spricht er nicht.'
  } as Record<string, string>
};
