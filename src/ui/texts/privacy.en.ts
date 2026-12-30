import type { Text } from '../../i18n/lang';
import type { privacyDe } from './privacy.de';

export const privacyEn: Text<typeof privacyDe> = {
  title: 'Privacy',
  close: 'Got it',
  short: 'Dart Strike doesn’t collect any data about you.',
  parts: [
    ['What stays on your device', 'Your saved game, your settings and the name you type in are kept on your device only. Nobody else can see them, and that includes us.'],
    ['What there isn’t', 'No account, no adverts, no purchases, no tracking of what you do and nothing passed on to anyone.'],
    ['When you share something', 'If you tap ‘Save to file’ or save a page of the paper, you decide where that file goes.'],
    ['Android backup', 'If backup is switched on in your phone, Google may include your saved game in the backup in your own Google account. You control that in Android’s settings.'],
    ['Deleting', 'In the options, ‘Reset everything’ clears it all. Uninstalling the app removes its data from your device too.'],
    ['Links to other sites', 'The credits link to the sources of the music and sounds. Those sites have their own rules.']
  ],
  web: ['In a browser', 'If you play in a browser, the website’s host sees your IP address in order to send you the game, just as with any other site.'],
  contact: ['Questions?', 'Write to the email address on the game’s store page.'],
  asOf: 'Updated: 30 December 2026'
};
