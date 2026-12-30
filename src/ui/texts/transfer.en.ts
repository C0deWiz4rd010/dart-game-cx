import type { Text } from '../../i18n/lang';
import type { transferDe } from './transfer.de';
import type { ReadProblem } from '../../game/save/transfer';

/** Texte zum Mitnehmen und Einlesen des Spielstands. */
export const transferEn: Text<typeof transferDe> = {
  title: 'Saved game',
  note: 'It only lives on this device. Moving house? Save it here and load it on the other device.',
  take: 'Save to file',
  copy: 'Copy as text',
  read: 'Load',
  back: 'Bring back the old save',
  file: (day: string) => `dart-strike-${day}.txt`,
  saved: 'File saved',
  copied: 'Copied',
  copiedText: 'Paste the text in under ‘Load’ on the other device.',
  byHand: { title: 'Copy the text', text: 'This browser won’t copy by itself. Select the text and copy it.', close: 'Done' },
  open: {
    title: 'Load a save',
    text: 'Choose the file from the other device or paste in the text.',
    file: 'Choose file',
    paste: 'Or paste text',
    next: 'Next',
    cancel: 'Cancel'
  },
  problems: {
    empty: 'Nothing here yet. Choose a file or paste in the text.',
    foreign: 'That isn’t a Dart Strike save.',
    newer: 'This save comes from a newer version. Reload the game here and try again.',
    broken: 'Some of the text is missing. Copy the whole lot again or use the file.'
  } satisfies Record<ReadProblem, string>,
  swap: {
    title: 'Use this save?',
    text: 'It replaces the save on this device, unfinished matches too. The current one is kept and you can bring it back in Settings. Sound, graphics and controls stay as they are.',
    here: 'Here now',
    there: 'New',
    yes: 'Use it',
    no: 'Keep mine'
  },
  rows: { name: 'Name', level: 'Level', coins: 'Coins', medals: 'Medals', tier: 'Career', darts: 'Darts', when: 'Last go' },
  done: 'Save loaded',
  full: 'No room to keep a copy of the current save, so nothing’s changed.',
  failed: 'Saving doesn’t work here. The new save only lasts until you close the game.'
} as const;
