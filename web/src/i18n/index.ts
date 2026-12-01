import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import enUS from "@/i18n/locales/en-US";
import zhCN from "@/i18n/locales/zh-CN";
import ruRU from "@/i18n/locales/ru-RU";
import { studioResources } from "./studio-messages";

export type AppLocale = "zh-CN" | "en-US" | "ru-RU";

const LOCALE_STORAGE_KEY = "infinite-canvas:locale";

i18n.use(initReactI18next).init({
    resources: {
        "zh-CN": { translation: zhCN, studio: studioResources["zh-CN"] },
        "en-US": { translation: enUS, studio: studioResources["en-US"] },
        "ru-RU": { translation: ruRU, studio: studioResources["ru-RU"] },
    },
    lng: (() => { try { const value = globalThis.localStorage?.getItem(LOCALE_STORAGE_KEY); return value && ["zh-CN", "en-US", "ru-RU"].includes(value) ? value : "zh-CN"; } catch { return "zh-CN"; } })(),
    fallbackLng: "zh-CN",
    supportedLngs: ["zh-CN", "en-US", "ru-RU"],
    initAsync: false,
    interpolation: { escapeValue: false },
    react: { useSuspense: false },
});

export function changeAppLocale(locale: AppLocale) {
    if (!["zh-CN", "en-US", "ru-RU"].includes(locale)) return Promise.reject(new Error("Unsupported language"));
    try { globalThis.localStorage?.setItem(LOCALE_STORAGE_KEY, locale); } catch { /* The current-page choice remains usable when storage is unavailable. */ }
    return i18n.changeLanguage(locale);
}

export default i18n;
