import { s, useStudioTranslation, studioLocale } from "@/i18n/studio";
import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import { Alert, Button, Select } from "antd";
import { changeAppLocale } from "@/i18n";
import { NavLink, useLocation } from "react-router-dom";
import { Boxes, BookOpen, CircleHelp, Infinity, KeyRound, Layers3, Lightbulb, ListTodo, Moon, PanelsTopLeft, Sun } from "lucide-react";
import { useThemeStore } from "@/stores/use-theme-store";
import { useStudioStore } from "@/stores/use-studio-store";
import { useStudioRuntime } from "@/hooks/use-studio-runtime";
import { useStudioLibraryStore } from "@/stores/use-studio-library-store";
import StudioTransferTray from "@/components/studio-transfer-tray";
import { getStudioSaveState, retryStudioSave, subscribeStudioSaveState } from "@/services/studio-persistence";
import { STUDIO_VERSION } from "@/constant/studio-release";
import { cancelIdentityTransfers } from "@/services/studio-transfer";

export default function StudioLayout({ children }: { children: ReactNode }) {
    const { locale } = useStudioTranslation();
    const client = useStudioStore((state) => state.client);
    const catalog = useStudioStore((state) => state.catalog);
    const changes = useStudioStore((state) => state.catalogChanges);
    const dismissChanges = useStudioStore((state) => state.dismissCatalogChanges);
    const hydrate = useStudioStore((state) => state.hydrate);
    const location = useLocation();
    const referenceDesk = location.pathname.startsWith("/desk");
    const save = useSyncExternalStore(subscribeStudioSaveState, getStudioSaveState);
    const theme = useThemeStore((state) => state.theme);
    const setTheme = useThemeStore((state) => state.setTheme);
    useStudioRuntime();
    useEffect(() => { void hydrate(); }, [hydrate]);
    useEffect(() => () => { if (client) cancelIdentityTransfers(client.fingerprint); }, [client]);
    useEffect(() => {
        void useStudioLibraryStore.getState().hydrate();
        const resize = () => document.documentElement.style.setProperty("--studio-viewport-height", `${window.visualViewport?.height || window.innerHeight}px`);
        resize(); window.addEventListener("resize", resize); window.visualViewport?.addEventListener("resize", resize);
        return () => { window.removeEventListener("resize", resize); window.visualViewport?.removeEventListener("resize", resize); document.documentElement.style.removeProperty("--studio-viewport-height"); };
    }, []);
    return <div className={"studio-shell" + (referenceDesk ? " dsh-host studio-dsh-shell" : "")} data-ds-dark-theme={referenceDesk && theme === "dark" ? "" : undefined} data-platform={referenceDesk ? "darwin" : undefined}>
        <a className="studio-skip" href="#studio-content">{s("跳到主要内容")}</a>
        {referenceDesk ? <aside className="dsh-rail"><NavLink to="/desk" className="dsh-rail-brand" aria-label={s("灵感中心")}><Infinity size={23} strokeWidth={1.6} /></NavLink><nav aria-label={s("主导航")}>{[["/desk", Lightbulb, "灵感中心"], ["/canvas", PanelsTopLeft, "画布"], ["/models", Boxes, "模型"], ["/tasks", ListTodo, "任务"], ["/assets", Layers3, "素材"], ["/library", BookOpen, "案例"]].map(([path, Icon, label]) => { const Glyph = Icon as typeof Lightbulb; return <NavLink key={String(path)} to={String(path)} title={s(String(label))} aria-label={s(String(label))}><Glyph size={18} strokeWidth={1.6} /></NavLink>; })}</nav><div className="dsh-rail-bottom"><select className="dsh-rail-language" aria-label={s("界面语言")} value={locale} onChange={event => void changeAppLocale(event.target.value as typeof locale)}><option value="zh-CN">中</option><option value="en-US">EN</option><option value="ru-RU">РУ</option></select><button type="button" aria-label={theme === "dark" ? s("切换到浅色") : s("切换到深色")} onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>{theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}</button><NavLink to="/config" title={s("连接服务")} aria-label={s("连接服务")}><KeyRound size={17} strokeWidth={1.6} /></NavLink></div></aside> : <header className="studio-header">
            <NavLink to="/desk" className="li-brand studio-brand"><i><Infinity size={21} /></i><span>{s("青柠画布")}<small>COMFY STUDIO</small></span></NavLink>
            <nav className="studio-navigation" aria-label={s("主导航")}>
                <NavLink to="/desk" aria-label={s("灵感中心")}><Lightbulb size={17} /><span>{s("灵感中心")}</span></NavLink>
                <NavLink to="/canvas" aria-label={s("画布")}><PanelsTopLeft size={17} /><span>{s("画布")}</span></NavLink>
                <NavLink to="/models" aria-label={s("模型")}><Boxes size={17} /><span>{s("模型")}</span></NavLink>
                <NavLink to="/tasks" aria-label={s("任务")}><ListTodo size={17} /><span>{s("任务")}</span></NavLink>
                <NavLink to="/assets" aria-label={s("素材")}><Layers3 size={17} /><span>{s("素材")}</span></NavLink>
                <NavLink to="/library" aria-label={s("案例")}><BookOpen size={17} /><span>{s("案例")}</span></NavLink>
            </nav>
            <div className="studio-header-actions">
                <Select className="studio-language" aria-label={s("界面语言")} value={locale} onChange={(value) => void changeAppLocale(value)} popupMatchSelectWidth={false} options={[{ value: "zh-CN", label: "中文" }, { value: "en-US", label: "EN" }, { value: "ru-RU", label: "РУ" }]} />
                <Button type="text" className="studio-theme-toggle" aria-label={theme === "dark" ? s("切换到浅色") : s("切换到深色")} title={theme === "dark" ? s("切换到浅色") : s("切换到深色")} aria-pressed={theme === "dark"} icon={theme === "dark" ? <Sun size={18} /> : <Moon size={18} />} onClick={() => setTheme(theme === "dark" ? "light" : "dark")} />
                <NavLink to="/config" className={`studio-connection${client ? " connected" : ""}`} title={client ? s("{{p0}} · {{p1}} 个授权模型", {p0: client.origin, p1: catalog?.models.length || 0}) : s("连接你的生成服务")}><KeyRound size={16} /><span>{client ? s("已连接") : s("连接服务")}</span></NavLink>
            </div>
        </header>}
        {save.error && <Alert className="studio-save-error" role="alert" type="error" showIcon title={s("本机编辑尚未保存")} description={s(save.error)} action={save.canRetry ? <Button onClick={() => { void retryStudioSave().catch(() => {}); }}>{s("重试保存")}</Button> : undefined} />}
        {changes && <Alert className="studio-catalog-notice" type="info" showIcon title={s("服务目录已更新")} description={<><span>{s("新增")}{changes.added.length}{s("、移除")}{changes.removed.length}{s("、发布或说明变化")}{changes.updated.length}{changes.policyChanged ? s(" · Key权限说明更新") : ""}{changes.contractChanged ? s(" · 提交保护声明更新") : ""}。</span><details><summary>{s("查看受影响模型")}</summary><p>{[...changes.added, ...changes.removed, ...changes.updated].join("、") || s("模型列表保留，请核对当前授权范围")}</p></details><NavLink to="/models">{s("查看当前模型")}</NavLink></>} closable onClose={dismissChanges} />}
        <div id="studio-content" tabIndex={-1} className={`studio-content${location.pathname.startsWith("/canvas/") ? " studio-editor" : ""}`}>{children}</div>
        <StudioTransferTray />
        {!referenceDesk && !location.pathname.startsWith("/canvas/") && <footer className="studio-footer"><span>{s("基于 basketikun / infinite-canvas · MIT · 创作版")}{STUDIO_VERSION}</span><span><CircleHelp size={13} /> {s("画布和已保存素材存于当前浏览器")}</span></footer>}
    </div>;
}
