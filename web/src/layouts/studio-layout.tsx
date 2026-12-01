import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import { Alert, Button } from "antd";
import { NavLink, useLocation } from "react-router-dom";
import { Boxes, BookOpen, CircleHelp, Infinity, KeyRound, Layers3, ListTodo, Moon, PanelsTopLeft, Sun } from "lucide-react";
import { useThemeStore } from "@/stores/use-theme-store";
import { useStudioStore } from "@/stores/use-studio-store";
import { useStudioRuntime } from "@/hooks/use-studio-runtime";
import { useStudioLibraryStore } from "@/stores/use-studio-library-store";
import StudioTransferTray from "@/components/studio-transfer-tray";
import { getStudioSaveState, retryStudioSave, subscribeStudioSaveState } from "@/services/studio-persistence";
import { STUDIO_VERSION } from "@/constant/studio-release";
import { cancelIdentityTransfers } from "@/services/studio-transfer";

export default function StudioLayout({ children }: { children: ReactNode }) {
    const client = useStudioStore((state) => state.client);
    const catalog = useStudioStore((state) => state.catalog);
    const changes = useStudioStore((state) => state.catalogChanges);
    const dismissChanges = useStudioStore((state) => state.dismissCatalogChanges);
    const hydrate = useStudioStore((state) => state.hydrate);
    const location = useLocation();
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
    return <div className="studio-shell">
        <a className="studio-skip" href="#studio-content">跳到主要内容</a>
        <header className="studio-header">
            <NavLink to="/canvas" className="li-brand studio-brand"><i><Infinity size={21} /></i><span>青柠画布<small>COMFY STUDIO</small></span></NavLink>
            <nav className="studio-navigation" aria-label="主导航">
                <NavLink to="/canvas" aria-label="画布"><PanelsTopLeft size={17} /><span>画布</span></NavLink>
                <NavLink to="/models" aria-label="模型"><Boxes size={17} /><span>模型</span></NavLink>
                <NavLink to="/tasks" aria-label="任务"><ListTodo size={17} /><span>任务</span></NavLink>
                <NavLink to="/assets" aria-label="素材"><Layers3 size={17} /><span>素材</span></NavLink>
                <NavLink to="/library" aria-label="案例"><BookOpen size={17} /><span>案例</span></NavLink>
            </nav>
            <div className="studio-header-actions">
                <Button type="text" className="studio-theme-toggle" aria-label={theme === "dark" ? "切换到浅色" : "切换到深色"} title={theme === "dark" ? "切换到浅色" : "切换到深色"} aria-pressed={theme === "dark"} icon={theme === "dark" ? <Sun size={18} /> : <Moon size={18} />} onClick={() => setTheme(theme === "dark" ? "light" : "dark")} />
                <NavLink to="/config" className={`studio-connection${client ? " connected" : ""}`} title={client ? `${client.origin} · ${catalog?.models.length || 0} 个授权模型` : "连接你的生成服务"}><KeyRound size={16} /><span>{client ? "已连接" : "连接服务"}</span></NavLink>
            </div>
        </header>
        {save.error && <Alert className="studio-save-error" role="alert" type="error" showIcon title="本机编辑尚未保存" description={save.error} action={save.canRetry ? <Button onClick={() => { void retryStudioSave().catch(() => {}); }}>重试保存</Button> : undefined} />}
        {changes && <Alert className="studio-catalog-notice" type="info" showIcon title="服务目录已更新" description={<><span>新增 {changes.added.length}、移除 {changes.removed.length}、发布或说明变化 {changes.updated.length}{changes.policyChanged ? " · Key权限说明更新" : ""}{changes.contractChanged ? " · 提交保护声明更新" : ""}。</span><details><summary>查看受影响模型</summary><p>{[...changes.added, ...changes.removed, ...changes.updated].join("、") || "模型列表保留，请核对当前授权范围"}</p></details><NavLink to="/models">查看当前模型</NavLink></>} closable onClose={dismissChanges} />}
        <div id="studio-content" tabIndex={-1} className={`studio-content${location.pathname.startsWith("/canvas/") ? " studio-editor" : ""}`}>{children}</div>
        <StudioTransferTray />
        {!location.pathname.startsWith("/canvas/") && <footer className="studio-footer"><span>基于 basketikun / infinite-canvas · MIT · 创作版 {STUDIO_VERSION}</span><span><CircleHelp size={13} /> 画布和已保存素材存于当前浏览器</span></footer>}
    </div>;
}
