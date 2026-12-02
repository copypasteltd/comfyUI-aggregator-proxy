import type { ThemeConfig } from "antd";
import { theme as antdTheme } from "antd";
import { MANAGED_STUDIO } from "@/constant/studio";
import { studioFont, studioPalette } from "@/lib/studio-theme";

const neutral = {
    light: {
        primary: "#171717",
        primaryHover: "#000000",
        primaryText: "#ffffff",
        elevatedBg: "#ffffff",
        itemHoverBg: "rgba(23, 23, 23, 0.06)",
        itemSelectedBg: "rgba(23, 23, 23, 0.1)",
        itemSelectedHoverBg: "rgba(23, 23, 23, 0.14)",
        itemText: "#171717",
        tableSelectedBg: "rgba(17, 17, 17, 0.05)",
        tableSelectedHoverBg: "rgba(17, 17, 17, 0.08)",
    },
    dark: {
        primary: "#fafafa",
        primaryHover: "#ffffff",
        primaryText: "#171717",
        elevatedBg: "#1c1917",
        itemHoverBg: "rgba(250, 250, 249, 0.08)",
        itemSelectedBg: "rgba(250, 250, 249, 0.12)",
        itemSelectedHoverBg: "rgba(250, 250, 249, 0.16)",
        itemText: "#fafafa",
        tableSelectedBg: "rgba(255, 255, 255, 0.08)",
        tableSelectedHoverBg: "rgba(255, 255, 255, 0.12)",
    },
};

export function getAntThemeConfig(dark: boolean): ThemeConfig {
    if (MANAGED_STUDIO) {
        const c = studioPalette[dark ? "dark" : "light"];
        return {
            algorithm: dark ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
            token: { colorPrimary: c.ink, colorPrimaryHover: c.muted, colorPrimaryActive: c.ink, colorInfo: c.ink, colorInfoBg: c.panel, colorInfoBorder: c.border, colorInfoText: c.ink, colorText: c.ink, colorTextSecondary: c.muted, colorTextLightSolid: c.onPrimary, colorLink: c.ink, colorLinkHover: c.muted, colorBgLayout: c.base, colorBgContainer: c.panel, colorBgElevated: c.panel, colorBorder: c.border, colorError: c.error, controlItemBgActive: c.active, controlItemBgHover: c.hover, borderRadius: 12, controlHeight: 36, fontSize: 14, fontFamily: studioFont },
            components: {
                Button: { primaryShadow: "none", defaultShadow: "none", fontWeight: 400, primaryColor: c.onPrimary, defaultColor: c.ink, defaultHoverColor: c.ink, defaultActiveColor: c.ink, defaultHoverBg: c.hover },
                Select: { optionSelectedBg: c.active, optionSelectedColor: c.ink, optionActiveBg: c.hover },
                Dropdown: { colorBgElevated: c.panel, controlItemBgHover: c.hover, controlItemBgActive: c.active },
                Menu: { itemSelectedBg: c.active, itemSelectedColor: c.ink, itemHoverBg: c.hover },
                Drawer: { colorBgElevated: c.panel }, Modal: { contentBg: c.panel, headerBg: c.panel }, Tag: { defaultBg: c.hover, defaultColor: c.ink },
                Table: { headerBg: c.hover, rowHoverBg: c.hover, rowSelectedBg: c.active },
            },
        };
    }
    const color = dark ? neutral.dark : neutral.light;

    return {
        algorithm: dark ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
        cssVar: { key: dark ? "infinite-canvas-dark" : "infinite-canvas-light" },
        token: {
            colorPrimary: color.primary,
            colorInfo: color.primary,
            colorLink: color.primary,
            colorLinkHover: color.primaryHover,
            colorLinkActive: color.primary,
            colorTextLightSolid: color.primaryText,
            colorBgElevated: color.elevatedBg,
            controlItemBgHover: color.itemHoverBg,
            controlItemBgActive: color.itemSelectedBg,
            controlItemBgActiveHover: color.itemSelectedHoverBg,
        },
        components: {
            Button: {
                primaryShadow: "none",
            },
            Dropdown: {
                colorBgElevated: color.elevatedBg,
                colorText: color.itemText,
                controlItemBgHover: color.itemHoverBg,
                controlItemBgActive: color.itemSelectedBg,
                controlItemBgActiveHover: color.itemSelectedHoverBg,
            },
            Menu: {
                popupBg: color.elevatedBg,
                itemActiveBg: color.itemSelectedBg,
                itemHoverBg: color.itemHoverBg,
                itemSelectedBg: color.itemSelectedBg,
                itemSelectedColor: color.itemText,
                darkPopupBg: neutral.dark.elevatedBg,
                darkItemHoverBg: neutral.dark.itemHoverBg,
                darkItemSelectedBg: neutral.dark.itemSelectedBg,
                darkItemSelectedColor: neutral.dark.itemText,
            },
            Select: {
                optionActiveBg: color.itemHoverBg,
                optionSelectedBg: color.itemSelectedBg,
                optionSelectedColor: color.itemText,
            },
            Table: {
                rowSelectedBg: color.tableSelectedBg,
                rowSelectedHoverBg: color.tableSelectedHoverBg,
            },
        },
    };
}
