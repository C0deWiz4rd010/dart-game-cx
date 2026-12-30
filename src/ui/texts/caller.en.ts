import type { Text } from '../../i18n/lang';
import type { callerDe } from './caller.de';
import type { CallerId } from '../../game/audio/caller';

/** Der Ansager der großen Turniere. Er selbst spricht nur Englisch. */
export const callerEn: Text<typeof callerDe> = {
  title: 'Ansager',
  note: 'Ruft bei Stadt- und Kronenmeisterschaft auf Englisch aus, was geworfen wurde. Die Stimmen sind künstlich erzeugt.',
  option: 'Ansager bei großen Turnieren',
  voice: 'Stimme',
  voices: {
    arena: ['Arena', 'Laut, reißt alle mit'],
    donner: ['Donner', 'Tief und feierlich'],
    schotte: ['Schotte', 'Fröhlich, langer Atem']
  } satisfies Record<CallerId, [string, string]>,
  hear: 'Anhören',
  hearVoice: (name: string) => `${name} anhören`,
  when: 'Er ruft',
  whens: { all: 'Jede Aufnahme', big: 'Nur große Momente' },
  gain: 'Lautstärke',
  mute: 'Der Ton ist aus. Schalte ihn in den Optionen ein, dann hörst du die Probe.',
  loading: 'Stimme wird geladen …',
  failed: 'Die Stimme ließ sich nicht laden. Versuch es mit Internet noch einmal.',
  ask: {
    title: 'Mit Ansager auf die große Bühne?',
    text: 'Er ruft die Punkte auf Englisch aus. Die Stimmen sind künstlich erzeugt. Ändern kannst du das in den Optionen.',
    yes: 'Mit Ansager',
    no: 'Ohne'
  },
  credit: 'Drei erfundene Stimmen',
  creditText: 'Künstlich erzeugt, kein echter Ansager ist ihr Vorbild.'
};
