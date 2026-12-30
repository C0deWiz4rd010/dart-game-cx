import type { Text } from '../../i18n/lang';
import type { callerDe } from './caller.de';
import type { CallerId } from '../../game/audio/caller';

/** Der Ansager der großen Turniere. Er selbst spricht nur Englisch. */
export const callerEn: Text<typeof callerDe> = {
  title: 'Caller',
  note: 'Calls out the scores at the Town and Crown Championships. The voices are computer-made.',
  option: 'Caller at big tournaments',
  voice: 'Voice',
  voices: {
    arena: ['Arena', 'Loud, gets them going'],
    donner: ['Thunder', 'Deep and solemn'],
    schotte: ['Scotsman', 'Cheery, big lungs']
  } satisfies Record<CallerId, [string, string]>,
  hear: 'Listen',
  hearVoice: (name: string) => `Listen to ${name}`,
  when: 'He calls',
  whens: { all: 'Every visit', big: 'Big moments only' },
  gain: 'Volume',
  mute: 'The sound’s off. Switch it on in Settings to hear the sample.',
  loading: 'Loading voice…',
  failed: 'The voice wouldn’t load. Try again with an internet connection.',
  ask: {
    title: 'Take a caller onto the big stage?',
    text: 'He calls out your scores. The voices are computer-made. You can change this in Settings.',
    yes: 'With caller',
    no: 'Without'
  },
  credit: 'Three made-up voices',
  creditText: 'Computer-made, not modelled on any real caller.'
};
