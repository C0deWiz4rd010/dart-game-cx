import type { ClipId, Expression } from '../characters/types';
import { FACES, ownMood, watchMood, type Mood, type VisitResult } from '../flow/turnShow';
import type { NerveMood } from './nerves';

type Beat = 'max' | 'big' | 'solid' | 'poor' | 'bust' | 'missed';
type Look = readonly [Expression, ClipId?];
interface Manner {
  own?: Partial<Record<Beat, Look>>;
  watch?: Partial<Record<Beat, Look>>;
}

const beatOf = ({ score, bust, missed }: VisitResult): Beat | null => (bust ? 'bust' : score === 180 ? 'max' : score >= 100 ? 'big' : missed ? 'missed' : score >= 60 ? 'solid' : score < 20 ? 'poor' : null);

/** Gilt für alle, die es nicht anders halten. */
const USUAL: Required<Manner> = {
  own: { missed: ['sad', 'shake'] },
  watch: { max: ['shocked', 'rub'], big: ['shocked'], bust: ['smug'], missed: ['relief'], poor: ['grin'] }
};

/** So reagiert jede Figur auf eigene und fremde Aufnahmen. Im Match klatscht niemand für den anderen, das übernimmt das Publikum. */
const MANNERS: Record<string, Manner> = {
  heinz: { own: { max: ['relief', 'good'], big: ['smile', 'good'], poor: ['squint', 'rub'] }, watch: { max: ['shocked', 'rub'], big: ['squint'], bust: ['relief'], poor: ['neutral'] } },
  mia: { own: { big: ['cheer', 'good'], solid: ['grin', 'good'], poor: ['wink'] }, watch: { max: ['shocked', 'rub'], big: ['angry'], solid: ['focus'], bust: ['grin'], missed: ['relief'] } },
  kalle: { own: { big: ['smug', 'good'], poor: ['sad', 'shake'] }, watch: { max: ['shocked', 'rub'], big: ['neutral'], bust: ['wink'], poor: ['smile'] } },
  bruno: { own: { big: ['cheer', 'good'], poor: ['angry', 'shake'], missed: ['nervous', 'shake'] }, watch: { max: ['shocked', 'shake'], big: ['nervous'], bust: ['relief'] } },
  selma: { own: { max: ['smug', 'good'], big: ['smug'], solid: ['neutral'], poor: ['squint'], missed: ['squint', 'shake'] }, watch: { max: ['squint'], big: ['squint'], bust: ['smug'], missed: ['smug'], poor: ['neutral'] } },
  rex: { own: { big: ['wink', 'good'], solid: ['smug'], poor: ['angry', 'shake'], missed: ['angry', 'shake'] }, watch: { max: ['angry', 'shake'], big: ['angry'], bust: ['wink'], poor: ['smug'] } },
  lotte: { own: { big: ['wink', 'good'], poor: ['relief'] }, watch: { max: ['angry', 'shake'], big: ['squint'], bust: ['wink'], poor: ['smug'] } },
  paul: { own: { max: ['shocked', 'good'], big: ['relief', 'good'], poor: ['sad', 'rub'], missed: ['nervous', 'shake'] }, watch: { max: ['shocked', 'rub'], big: ['nervous'], bust: ['relief'], poor: ['neutral'] } },
  jule: { own: { max: ['cheer', 'good'], big: ['grin', 'good'], solid: ['smile'], poor: ['squint', 'shake'] }, watch: { max: ['angry', 'shake'], big: ['focus'], bust: ['wink'], missed: ['relief'], poor: ['smug'] } },
  uwe: { own: { big: ['cheer', 'good'], solid: ['smile'], poor: ['wink'] }, watch: { max: ['shocked', 'shake'], big: ['neutral'], bust: ['grin'], poor: ['smile'] } },
  joerg: { own: { big: ['smug', 'good'], poor: ['squint', 'rub'], missed: ['sad', 'rub'] }, watch: { max: ['sad', 'rub'], big: ['squint'], bust: ['relief'], poor: ['neutral'] } },
  gerda: { own: { max: ['smug', 'good'], big: ['smile'], solid: ['neutral'], poor: ['squint', 'shake'] }, watch: { max: ['squint', 'shake'], big: ['squint'], bust: ['smug'], missed: ['relief'], poor: ['neutral'] } },
  ronny: { own: { max: ['cheer', 'good'], big: ['wink', 'good'], solid: ['smug'], poor: ['shocked', 'rub'], missed: ['nervous', 'rub'] }, watch: { max: ['shocked', 'rub'], big: ['nervous'], bust: ['grin'], poor: ['smug'] } },
  willi: { own: { max: ['cheer', 'good'], big: ['grin', 'good'], poor: ['wink'], missed: ['squint', 'rub'] }, watch: { max: ['shocked', 'rub'], big: ['squint'], bust: ['wink'], poor: ['smile'] } },
  pia: { own: { max: ['cheer', 'good'], big: ['cheer', 'good'], solid: ['wink'], poor: ['angry', 'rub'], missed: ['shocked', 'rub'] }, watch: { max: ['angry', 'rub'], big: ['shocked'], bust: ['grin'], poor: ['wink'] } },
  enno: { own: { max: ['smile', 'good'], big: ['neutral', 'good'], poor: ['neutral'], missed: ['squint'], bust: ['squint', 'shake'] }, watch: { max: ['squint'], big: ['neutral'], bust: ['neutral'], missed: ['neutral'], poor: ['neutral'] } },
  violetta: { own: { max: ['cheer', 'good'], big: ['wink', 'good'], solid: ['smile'], poor: ['sad', 'rub'], missed: ['shocked', 'rub'] }, watch: { max: ['shocked', 'shake'], big: ['squint'], bust: ['smug'], poor: ['wink'] } },
  buchhalter: { own: { max: ['neutral', 'good'], big: ['neutral'], solid: ['neutral'], poor: ['nervous', 'rub'], missed: ['nervous', 'shake'] }, watch: { max: ['nervous', 'rub'], big: ['nervous'], bust: ['relief'], missed: ['relief'], poor: ['neutral'] } },
  kron: { own: { max: ['smug', 'good'], big: ['smug'], solid: ['neutral'], poor: ['squint'], missed: ['angry'] }, watch: { max: ['squint'], big: ['neutral'], bust: ['smug'], missed: ['smug'], poor: ['neutral'] } },
  /** Die eigene Figur. */
  owner: { own: { big: ['cheer', 'good'], poor: ['sad', 'shake'] }, watch: { max: ['shocked', 'rub'], big: ['squint', 'shake'], solid: ['focus'], bust: ['grin'], missed: ['relief'], poor: ['smile'] } }
};

const BIG: readonly (Beat | null)[] = ['max', 'big', 'bust', 'missed'];

/** Reaktion auf eine Aufnahme, passend zum Charakter. Sieg und Niederlage sehen bei allen gleich groß aus. Druck verrät sich im Gesicht. */
export const mannerOf = (id: string, result: VisitResult, own: boolean, nerves: NerveMood = 'calm'): Mood => {
  const usual = own ? ownMood(result) : watchMood(result, nerves);
  if (result.won) return usual;
  const beat = beatOf(result);
  const side = own ? 'own' : 'watch';
  const look = beat && (MANNERS[id]?.[side]?.[beat] ?? USUAL[side][beat]);
  if (!look) return usual;
  const [expression, clip] = look;
  // Wer nur zuschaut und zittert, freut sich nicht mit. Über Patzer des anderen atmet auch er auf.
  const face = own || beat === 'bust' || beat === 'missed' || beat === 'poor' ? undefined : FACES[nerves];
  return { clip: clip ?? (own ? usual.clip : null), expression: face ?? expression, big: usual.big || BIG.includes(beat) };
};
