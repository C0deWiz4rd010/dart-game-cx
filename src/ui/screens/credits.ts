import { h } from '../dom';
import type { Router } from '../router';
import { strings } from '../strings';
import { callerText } from '../texts/caller';
import { createFrame, type FramedScreen } from './frame';

type Clip = keyof typeof strings.credits.list;

const CC_BY = ['CC BY 3.0', 'https://creativecommons.org/licenses/by/3.0/'] as const;
const CC0 = ['CC0 1.0', 'https://creativecommons.org/publicdomain/zero/1.0/'] as const;

/** Bei CC BY sind Titel, Urheber, Quelle, Lizenz und ein Hinweis auf Änderungen Pflicht. Die Dateien schneidet `tools/audio/clips.mjs`. */
const CREDITS: Record<Clip, { title: string; author: string; source: string; licence: readonly [string, string]; looped: boolean }> = {
  kneipe: { title: 'Sidewalk Shade – slower', author: 'Kevin MacLeod (incompetech.com)', source: 'https://commons.wikimedia.org/wiki/File:Sidewalk_Shade_-_slower_(ISRC_USUAN1200104).mp3', licence: CC_BY, looped: true },
  finale: { title: 'Exhilarate', author: 'Kevin MacLeod (incompetech.com)', source: 'https://commons.wikimedia.org/wiki/File:Exhilarate_(ISRC_USUAN1300028).mp3', licence: CC_BY, looped: true },
  stimmen: { title: 'Crowd of 50-60 People #1', author: 'Joseph Sardin (bigsoundbank.com)', source: 'https://bigsoundbank.com/crowd-of-50-60-people-1-s3515.html', licence: CC0, looped: true },
  jubel: { title: 'Shouts and Applauses of Teens #2', author: 'Denis Chardonnet (bigsoundbank.com)', source: 'https://bigsoundbank.com/shouts-and-applauses-of-teens-2-s0237.html', licence: CC0, looped: false },
  glas: { title: 'Cheers, table glass #1', author: 'Joseph Sardin (bigsoundbank.com)', source: 'https://bigsoundbank.com/cheers-table-glass-1-s1323.html', licence: CC0, looped: false }
};

/** Fünfmal „Quelle“ wäre beim Vorlesen nicht zu unterscheiden, `label` nennt deshalb das Stück. */
const link = (text: string, href: string, label: string): HTMLElement => h('a', { href, 'aria-label': label, target: '_blank', rel: 'noopener noreferrer' }, text);

export const createCredits = (router: Router): FramedScreen => {
  const t = strings.credits;
  const entry = (id: Clip): HTMLElement => {
    const { title, author, source, licence, looped } = CREDITS[id];
    return h('div', { class: 'step credit' }, h('small', {}, t.list[id]), h('strong', { lang: 'en' }, title), h('span', {}, t.by(author)), h('span', {}, looped ? t.changed : t.trimmed), h('p', {}, link(t.source, source, `${t.source}: ${title}`), link(...licence, `${licence[0]}: ${title}`)));
  };
  return createFrame(router, 'credits', t.title, () => [
    h('div', { class: 'stack' }, h('h2', {}, t.music), entry('kneipe'), entry('finale'), h('h2', {}, t.sounds), entry('stimmen'), entry('jubel'), entry('glas'), h('div', { class: 'step credit' }, h('small', {}, callerText.title), h('strong', {}, callerText.credit), h('span', {}, callerText.creditText), h('p', {}, link('VoxCPM2', 'https://github.com/OpenBMB/VoxCPM', 'VoxCPM2'), link('Apache 2.0', 'https://www.apache.org/licenses/LICENSE-2.0', 'Apache 2.0: VoxCPM2'))), h('p', { class: 'note' }, t.rest))
  ]);
};
