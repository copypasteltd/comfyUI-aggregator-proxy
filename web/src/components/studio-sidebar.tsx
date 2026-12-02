import type { ReactNode } from "react";
import { NavLink } from "react-router-dom";
import { Boxes, BookOpen, HardDrive, Infinity, Settings, Layers3, Lightbulb, ListTodo, Moon, PanelsTopLeft, Sun } from "lucide-react";
import { s, useStudioTranslation } from "@/i18n/studio";
import { changeAppLocale } from "@/i18n";
import { useThemeStore } from "@/stores/use-theme-store";
import { useStudioConnectionStatus } from "@/components/studio-connection-status";

export const studioSections = [
    { path: "/desk", icon: Lightbulb, label: "灵感中心" },
    { path: "/canvas", icon: PanelsTopLeft, label: "画布" },
    { path: "/models", icon: Boxes, label: "模型" },
    { path: "/tasks", icon: ListTodo, label: "任务" },
    { path: "/assets", icon: Layers3, label: "素材" },
    { path: "/library", icon: BookOpen, label: "案例" },
];

// The separate cleanup document deliberately uses document navigation. SPA
// routes retain their in-memory connections and editors through NavLink.
export default function StudioSidebar({ staticPage = false }: { staticPage?: boolean }) {
    const { locale } = useStudioTranslation();
    const { theme, setTheme } = useThemeStore();
    const { healthy: connected } = useStudioConnectionStatus();
    const link = (to: string, label: string, children: ReactNode, className = "") => staticPage
        ? <a key={to} href={import.meta.env.BASE_URL + to.slice(1)} className={className + (to === "/storage" ? " active" : "")} aria-label={s(label)} title={s(label)}>{children}</a>
        : <NavLink key={to} to={to} className={className || undefined} aria-label={s(label)} title={s(label)}>{children}</NavLink>;
    return <aside className="dsh-rail" aria-label={s("主导航")}>
        {link("/desk", "灵感中心", <Infinity size={23} strokeWidth={1.6} />, "dsh-rail-brand")}
        <nav aria-label={s("主导航")}>{studioSections.map(({ path, icon: Icon, label }) => link(path, label, <><Icon size={18} strokeWidth={1.6} /><span className="dsh-rail-label">{s(label)}</span></>))}</nav>
        <div className="dsh-rail-bottom">
            {link("/storage", "查看本机存储空间", <><HardDrive size={17} /><span className="dsh-rail-label">{s("本机存储")}</span></>)}
            <select className="dsh-rail-language" aria-label={s("界面语言")} value={locale} onChange={event => void changeAppLocale(event.target.value as typeof locale)}><option value="zh-CN">中</option><option value="en-US">EN</option><option value="ru-RU">РУ</option></select>
            <button type="button" aria-label={theme === "dark" ? s("切换到浅色") : s("切换到深色")} aria-pressed={theme === "dark"} onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>{theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}</button>
            {link("/config", "设置", <><Settings size={17} strokeWidth={1.6} /><span className="dsh-rail-label">{s("设置")}</span><span className="dsh-connection-dot" data-connected={connected} /></>)}
        </div>
    </aside>;
}
