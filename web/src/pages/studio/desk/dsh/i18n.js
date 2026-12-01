import { useSyncExternalStore } from 'react';
import i18n, { changeAppLocale } from '@/i18n';
import { s, studioLocale } from '@/i18n/studio';
import { studioMessages } from '@/i18n/studio-messages';
import { EN } from './en/index.js';
import { RU } from './ru.js';
import { EXTRA_EN } from './extra-en.js';

export const lang = () => studioLocale() === 'zh-CN' ? 'zh' : studioLocale() === 'ru-RU' ? 'ru' : 'en';
export const subscribeLang = callback => { i18n.on('languageChanged', callback); return () => i18n.off('languageChanged', callback); };
export const useLang = () => useSyncExternalStore(subscribeLang, lang);
export const setLanguagePreference = value => changeAppLocale(value === 'ru' ? 'ru-RU' : value === 'en' ? 'en-US' : 'zh-CN');
export const plural = (count, one, other) => count === 1 ? one : other;
export function t(key, values = {}) {
    if (!key) return '';
    const normalized = key.replace(/(?<!\{)\{(\w+)\}(?!\})/g, '{{$1}}');
    if (studioMessages[normalized]) return s(normalized, values);
    const text = lang() === 'ru' ? RU[key] ?? EXTRA_EN[key] ?? EN[key] ?? key : lang() === 'en' ? EXTRA_EN[key] ?? EN[key] ?? key : key;
    return text.replace(/\{\{(\w+)\}\}|\{(\w+)\}/g, (match, double, single) => values[double || single] === undefined ? match : String(values[double || single]));
}
