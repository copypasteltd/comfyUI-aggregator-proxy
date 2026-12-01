import { useTranslation } from "react-i18next";
import i18n, { type AppLocale } from "@/i18n";

export const studioLocale = () => (i18n.resolvedLanguage || "zh-CN") as AppLocale;
export function s(key: string | undefined | null, values: Record<string, unknown> = {}): string {
    if (!key) return "";
    return String(i18n.t(key, { ns: "studio", keySeparator: false, nsSeparator: false, defaultValue: key, replace: values }));
}
export function useStudioTranslation() {
    useTranslation();
    return { s, locale: studioLocale() };
}
export function formatStudioDate(value: string | number | Date, options: Intl.DateTimeFormatOptions = { dateStyle: "medium", timeStyle: "short" }) {
    const date = new Date(value);
    return Number.isFinite(date.getTime()) ? new Intl.DateTimeFormat(studioLocale(), options).format(date) : "—";
}
export const studioNumber = (value: number) => new Intl.NumberFormat(studioLocale()).format(value);
