import { h } from './dom';
import { stressParts } from './texts/stress';

/** Hebt in einem Auftrag Tätigkeit und Zahl hervor, damit ein Blick genügt. */
export const stressed = (text: string): (HTMLElement | string)[] =>
  stressParts(text).flatMap((part, i) => (part === '' ? [] : [i % 2 === 1 ? h('b', { class: 'key' }, part) : part]));
