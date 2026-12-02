// Same host palette as the original media desk. Used by Ant portals and the
// retained canvas engine, which cannot read CSS variables when drawing nodes.
export const studioFont = "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', 'Helvetica Neue', Helvetica, Arial, sans-serif";
export const studioPalette = {
    light: { ink: "#0f1115", muted: "#6b7280", base: "#ffffff", panel: "#ffffff", border: "rgba(15,17,21,.12)", hover: "rgba(15,17,21,.04)", active: "rgba(15,17,21,.08)", onPrimary: "#ffffff", error: "#b33215" },
    dark: { ink: "#f9fafb", muted: "#9ca3af", base: "#151517", panel: "#2c2c2e", border: "rgba(249,250,251,.12)", hover: "rgba(249,250,251,.06)", active: "rgba(249,250,251,.10)", onPrimary: "#0f1115", error: "#ff9b80" },
} as const;
export function studioCanvasTheme(dark: boolean) {
    const c = studioPalette[dark ? "dark" : "light"];
    return {
        canvas: { background: c.base, dot: c.border, line: c.hover, selectionStroke: c.ink, selectionFill: c.active },
        node: { label: c.muted, fill: c.hover, panel: c.panel, stroke: c.border, activeStroke: c.ink, placeholder: c.muted, text: c.ink, muted: c.muted, faint: c.muted },
        toolbar: { panel: c.panel, border: c.border, item: c.muted, itemHover: c.hover, activeBg: c.active, activeText: c.ink },
    };
}
