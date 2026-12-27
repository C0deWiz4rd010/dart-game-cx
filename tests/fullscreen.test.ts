import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { FullView, type FullHost } from '../src/fullscreen';
import { defaultSave, parseSave } from '../src/game/save/schema';

const setup = (over: Partial<FullHost> = {}, choice: boolean | undefined = true) => {
  let full = false;
  const host = {
    supported: true,
    touch: true,
    isFull: () => full,
    isBusy: () => false,
    enter: vi.fn(async () => void (full = true)),
    leave: vi.fn(async () => void (full = false)),
    ...over
  };
  return { host, lose: () => void (full = false), view: new FullView(host, () => choice) };
};

describe('Vollbild', () => {
  it('kommt am Handy auf Wunsch mit dem ersten Tipp und nach dem Verlassen wieder', async () => {
    const { host, view, lose } = setup();
    view.tapped();
    view.tapped();
    expect(host.enter).toHaveBeenCalledTimes(1);
    lose();
    view.tapped();
    expect(host.enter).toHaveBeenCalledTimes(2);
  });

  it('lässt Rechner, offene Dialoge und alle in Ruhe, die es nicht wollen', () => {
    for (const { host, view } of [setup({ touch: false }), setup({ isBusy: () => true }), setup({}, false), setup({ supported: false })]) {
      view.tapped();
      expect(host.enter).not.toHaveBeenCalled();
    }
  });

  it('geht mit demselben Tipp aus, der es gerade zurückgeholt hat', async () => {
    const { host, view } = setup();
    view.tapped();
    await view.set(false);
    expect(host.leave).toHaveBeenCalledTimes(1);
    expect(host.isFull()).toBe(false);
  });

  it('zeigt am Rechner, was zu sehen ist, und am Handy die Wahl', () => {
    expect(setup({ touch: false }).view.shown).toBe(false);
    expect(setup().view.shown).toBe(true);
  });

  it('lässt die Leisten des Handys von Haus aus stehen', () => {
    const { host } = setup();
    const view = new FullView(host, () => undefined);
    view.tapped();
    expect(host.enter).not.toHaveBeenCalled();
    expect([view.wanted, setup().view.wanted, setup({}, false).view.wanted]).toEqual([false, true, false]);
  });

  it('drängelt nicht, wenn der Browser ablehnt', async () => {
    const { host, view } = setup({ enter: vi.fn(async () => { throw new Error('nein'); }) });
    view.tapped();
    await Promise.resolve();
    await Promise.resolve();
    view.tapped();
    view.tapped();
    view.tapped();
    expect(host.enter).toHaveBeenCalledTimes(1);
    view.tapped();
    expect(host.enter).toHaveBeenCalledTimes(2);
  });

  it('der Schalter wirkt sofort, auch am Rechner', async () => {
    const { host, view } = setup({ touch: false });
    await view.set(true);
    await view.set(true);
    await view.set(false);
    expect([host.enter, host.leave].map((run) => vi.mocked(run).mock.calls.length)).toEqual([1, 1]);
  });

  it('merkt sich nur eine eigene Wahl', () => {
    const read = (fullscreen: unknown) => parseSave({ ...defaultSave(), settings: { ...defaultSave().settings, fullscreen } })?.settings.fullscreen;
    expect([read(true), read(false), read(undefined), read('ja')]).toEqual([true, false, undefined, undefined]);
  });

  it('die abgelegte App startet mit den Leisten des Handys', () => {
    const manifest = JSON.parse(new TextDecoder().decode(readFileSync('public/manifest.webmanifest'))) as Record<string, unknown>;
    expect([manifest.display, manifest.display_override]).toEqual(['standalone', undefined]);
  });
});
