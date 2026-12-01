import type { ReactNode } from "react";
import { useEffect } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { App, ConfigProvider } from "antd";
import enUS from "antd/es/locale/en_US";
import zhCN from "antd/es/locale/zh_CN";
import ruRU from "antd/es/locale/ru_RU";
import dayjs from "dayjs";
import "dayjs/locale/zh-cn";
import "dayjs/locale/ru";
import { useTranslation } from "react-i18next";

import { ClientRootInit } from "@/components/layout/client-root-init";
import type { AppLocale } from "@/i18n";
import { getAntThemeConfig } from "@/lib/app-theme";
import { useThemeStore } from "@/stores/use-theme-store";
import { MANAGED_STUDIO } from "@/constant/studio";

const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            staleTime: 30_000,
            retry: false,
            refetchOnWindowFocus: false,
        },
    },
});

export function AppProviders({ children }: { children: ReactNode }) {
    const { i18n, t } = useTranslation();
    const theme = useThemeStore((state) => state.theme);
    const dark = theme === "dark";
    const locale = i18n.resolvedLanguage as AppLocale;

    useEffect(() => {
        document.documentElement.classList.toggle("dark", dark);
        document.documentElement.style.colorScheme = theme;
        if (MANAGED_STUDIO) { document.body.dataset.c = "studio"; document.body.classList.add("dsh-host"); document.body.toggleAttribute("data-ds-dark-theme", dark); }
    }, [dark, theme]);

    useEffect(() => {
        document.documentElement.lang = locale;
        document.title = MANAGED_STUDIO ? (locale === "zh-CN" ? "青柠画布 · 灵感中心" : locale === "ru-RU" ? "Лаймовый холст · Идеи" : "Lime Canvas · Inspiration") : t("meta.title");
        document.querySelector('meta[name="description"]')?.setAttribute("content", t("meta.description"));
        dayjs.locale(locale === "zh-CN" ? "zh-cn" : locale === "ru-RU" ? "ru" : "en");
    }, [locale, t]);

    return (
        <ConfigProvider locale={locale === "zh-CN" ? zhCN : locale === "ru-RU" ? ruRU : enUS} theme={getAntThemeConfig(dark)}>
                <App message={MANAGED_STUDIO ? { top: 72 } : undefined}>
                    <QueryClientProvider client={queryClient}>
                        <ClientRootInit>{children}</ClientRootInit>
                    </QueryClientProvider>
                </App>
        </ConfigProvider>
    );
}
