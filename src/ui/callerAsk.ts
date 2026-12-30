import { CALLER_DEFAULT, type CallerId } from '../game/audio/caller';
import { openDialog } from './a11y/dialog';
import type { AppPort } from './port';
import { voicePicker } from './screens/callerPart';
import { callerText } from './texts/caller';

const t = callerText.ask;

/** Vor dem ersten großen Turnier fragt das Spiel einmal. Die Antwort steht danach in den Optionen. */
export const askCaller = async (app: AppPort): Promise<void> => {
  let voice: CallerId = CALLER_DEFAULT.voice;
  const on = await openDialog({
    title: t.title,
    text: t.text,
    kind: 'caller',
    body: [voicePicker(app, voice, (next) => (voice = next))],
    actions: [{ label: t.no, value: false }, { label: t.yes, value: true, kind: 'primary' }],
    cancelValue: false
  });
  app.hushCaller();
  app.change((save) => void (save.settings.caller = { ...CALLER_DEFAULT, on, voice }));
};
