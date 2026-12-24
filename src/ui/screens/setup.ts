import { RIVALS } from '../../game/ai/roster';
import { CHALLENGE_FORMAT, PRACTICE_FORMAT, botSeat, humanSeat, x01Format } from '../../game/flow/matchSetup';
import type { SeatConfig } from '../../game/flow/matchFlow';
import type { MatchFormat } from '../../game/flow/modeEngine';
import type { OutRule } from '../../game/rules/x01';
import { de } from '../strings.de';

export interface SetupChoice {
  /** `solo`, `guest` oder die Kennung eines Gegners. */
  opponent: string;
  start: 170 | 301 | 501;
  out: OutRule;
  legs: number;
  strength: number;
}

export interface SetupNames {
  owner: string;
  guest: string;
}

export interface MatchRequest {
  format: MatchFormat;
  seats: SeatConfig[];
}

export const DEFAULT_CHOICE: SetupChoice = { opponent: 'kalle', start: 301, out: 'single', legs: 1, strength: 0 };

export const requestOf = (choice: SetupChoice, names: SetupNames): MatchRequest => {
  const owner = humanSeat(names.owner, 'owner');
  const rival = RIVALS.find((entry) => entry.id === choice.opponent);
  const other = rival ? [botSeat(rival.name, rival.id, choice.strength)] : choice.opponent === 'guest' ? [humanSeat(names.guest, 'guest')] : [];
  return { format: x01Format(choice.start, choice.out, choice.legs), seats: [owner, ...other] };
};

export interface SetupPort {
  names(): SetupNames;
  onNames(names: SetupNames): void;
  onPlay(request: MatchRequest): void;
}

/** Auswahlgruppe aus echten Radiofeldern, damit Tastatur und Vorleseprogramme sie von selbst verstehen. */
const group = (name: string, label: string, entries: [string, string, string?][], value: string): string =>
  `<fieldset class="chips"><legend>${label}</legend>${entries
    .map(([id, text, note]) => `<label><input type="radio" name="${name}" value="${id}"${id === value ? ' checked' : ''} /><span>${text}${note ? `<small>${note}</small>` : ''}</span></label>`)
    .join('')}</fieldset>`;

export const createSetup = (port: SetupPort): { el: HTMLFormElement; refresh(): void } => {
  const t = de.setup;
  const base = DEFAULT_CHOICE;
  const form = document.createElement('form');
  form.className = 'setup';
  form.innerHTML = `
    ${group('opponent', t.opponent, [...RIVALS.map((r): [string, string, string] => [r.id, r.name, `Ø ${r.strength}`]), ...Object.entries(t.opponents)], base.opponent)}
    <label class="field" data-names="owner"><span>${t.ownName}</span><input type="text" maxlength="14" name="owner" autocomplete="off" /></label>
    <label class="field" data-names="guest"><span>${t.guestName}</span><input type="text" maxlength="14" name="guest" autocomplete="off" /></label>
    ${group('start', t.start, [['170', '170'], ['301', '301'], ['501', '501']], String(base.start))}
    ${group('out', t.out, [['single', de.hud.out.single], ['double', de.hud.out.double]], base.out)}
    ${group('legs', t.legs, [['1', '1'], ['2', '2'], ['3', '3']], String(base.legs))}
    ${group('strength', t.strength, Object.entries(t.strengths), String(base.strength))}
    <button class="primary" type="submit">${t.play}</button>
    <div class="setup__more"><h3>${t.other}</h3>
      <button type="button" data-format="practice"><strong>${de.modes.training.name}</strong><span>${de.modes.training.text}</span></button>
      <button type="button" data-format="challenge"><strong>${de.modes.challenge.name}</strong><span>${de.modes.challenge.text}</span></button>
    </div>`;

  const read = (name: string): string => String(new FormData(form).get(name) ?? '').trim();
  const names = (): SetupNames => {
    const saved = port.names();
    return { owner: read('owner') || saved.owner, guest: read('guest') || saved.guest };
  };
  const sync = (): void => {
    const opponent = read('opponent');
    (form.querySelector('[data-names="guest"]') as HTMLElement).hidden = opponent !== 'guest';
    (form.querySelector('[name="strength"]')?.closest('fieldset') as HTMLElement).hidden = opponent === 'guest' || opponent === 'solo';
  };
  const play = (make: (names: SetupNames) => MatchRequest): void => {
    const current = names();
    port.onNames(current);
    port.onPlay(make(current));
  };

  form.addEventListener('change', sync);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    play((current) =>
      requestOf(
        {
          opponent: read('opponent'),
          start: Number(read('start')) as SetupChoice['start'],
          out: read('out') as OutRule,
          legs: Number(read('legs')),
          strength: Number(read('strength'))
        },
        current
      )
    );
  });
  form.querySelectorAll<HTMLButtonElement>('[data-format]').forEach((button) => {
    const format = button.dataset.format === 'challenge' ? CHALLENGE_FORMAT : PRACTICE_FORMAT;
    button.addEventListener('click', () => play((current) => ({ format, seats: [humanSeat(current.owner, 'owner')] })));
  });

  return {
    el: form,
    refresh: () => {
      const saved = port.names();
      (form.elements.namedItem('owner') as HTMLInputElement).value = saved.owner;
      (form.elements.namedItem('guest') as HTMLInputElement).value = saved.guest;
      sync();
    }
  };
};
