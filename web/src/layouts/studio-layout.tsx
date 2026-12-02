import { s, useStudioTranslation } from "@/i18n/studio";
import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { Alert, Button } from "antd";
import { NavLink, useLocation } from "react-router-dom";
import StudioSidebar, { studioSections } from "@/components/studio-sidebar";
import { useThemeStore } from "@/stores/use-theme-store";
import { useStudioStore } from "@/stores/use-studio-store";
import { useStudioRuntime } from "@/hooks/use-studio-runtime";
import { useStudioLibraryStore } from "@/stores/use-studio-library-store";
import StudioTransferTray from "@/components/studio-transfer-tray";
import { getStudioSaveState, retryStudioSave, subscribeStudioSaveState } from "@/services/studio-persistence";
import { StudioToolbarContext } from "@/components/studio-workspace-toolbar";
import { SettingsDialog } from "@/pages/studio/desk/dsh/settings.jsx";
import { FormDialog, Toast } from "@/pages/studio/desk/dsh/ui.jsx";
import { DeskExtensions } from "@/pages/studio/desk/extensions.jsx";
import { mountDesk } from "@/pages/studio/desk/dsh/desk.js";
import "@/pages/studio/desk/desk.css";
import sourceCSS from "@/pages/studio/desk/dsh/styles.css?raw";
import "@/pages/studio/desk/dsh/host-theme.css";
import "@/pages/studio/desk/dsh/integration.css";
import "@/styles/studio-workspace.css";
import { cancelIdentityTransfers } from "@/services/studio-transfer";
import { useStudioNavigation } from "@/hooks/use-studio-navigation";
import StudioConnectionStatus from "@/components/studio-connection-status";

export default function StudioLayout({ children }: { children: ReactNode }) {
    useStudioTranslation();
    useStudioNavigation();
    const client = useStudioStore((state) => state.client);
    const changes = useStudioStore((state) => state.catalogChanges);
    const dismissChanges = useStudioStore((state) => state.dismissCatalogChanges);
    const hydrate = useStudioStore((state) => state.hydrate);
    const location = useLocation();
    const desk = location.pathname.startsWith("/desk");
    const editor = location.pathname.startsWith("/canvas/");
    const [toolbar, setToolbar] = useState<HTMLElement | null>(null);
    const section = studioSections.find(item => location.pathname.startsWith(item.path));
    const utility = location.pathname === "/config" || location.pathname === "/storage" || location.pathname === "/task-access";
    const save = useSyncExternalStore(subscribeStudioSaveState, getStudioSaveState);
    const theme = useThemeStore((state) => state.theme);
    useStudioRuntime();
    useEffect(() => mountDesk(), []);
    useEffect(() => { void hydrate(); }, [hydrate]);
    useEffect(() => () => { if (client) cancelIdentityTransfers(client.fingerprint); }, [client]);
    useEffect(() => {
        void useStudioLibraryStore.getState().hydrate();
        const resize = () => document.documentElement.style.setProperty("--studio-viewport-height", `${window.visualViewport?.height || window.innerHeight}px`);
        resize(); window.addEventListener("resize", resize); window.visualViewport?.addEventListener("resize", resize);
        return () => { window.removeEventListener("resize", resize); window.visualViewport?.removeEventListener("resize", resize); document.documentElement.style.removeProperty("--studio-viewport-height"); };
    }, []);
    return <div className="studio-shell dsh-host studio-dsh-shell" data-ds-dark-theme={theme === "dark" ? "" : undefined} data-platform="darwin">
        <style>{sourceCSS}</style>
        <a className="studio-skip" href="#studio-content">{s("跳到主要内容")}</a>
        <StudioSidebar />
        <div className={`md-root studio-workspace${desk ? " workspace-desk" : ""}${editor ? " workspace-canvas" : ""}`}>
            <header className="md-topbar studio-workspace-topbar" ref={setToolbar}>
                {!desk && !editor && <>
                    <nav className="md-nav" aria-label={s("工作台导航")}>
                        {utility ? [["/config", "连接服务"], ["/storage", "本机存储"], ["/task-access", "接管已有任务"]].map(([path, label]) => <NavLink className={location.pathname === path ? "is-on" : ""} key={path} to={path}>{s(label)}</NavLink>) : <span className="workspace-section">{s(section?.label || "灵感中心")}</span>}
                    </nav>
                    <span className="workspace-grow" />
                    <StudioConnectionStatus />
                </>}
            </header>
            <StudioToolbarContext.Provider value={toolbar}>
                <div id="studio-content" tabIndex={-1} className={`studio-content${editor ? " studio-editor" : ""}${desk ? " workspace-desk-content" : ""}`}>{children}</div>
            </StudioToolbarContext.Provider>
            <SettingsDialog />
            <DeskExtensions /><FormDialog />
        </div>
        <aside className="studio-feedback-stack" aria-label={s("工作区通知")}>
        {save.error && <Alert className="studio-save-error" role="alert" type="error" showIcon title={s("本机编辑尚未保存")} description={s(save.error)} action={save.canRetry ? <Button onClick={() => { void retryStudioSave().catch(() => {}); }}>{s("重试保存")}</Button> : undefined} />}
        {changes && <Alert className="studio-catalog-notice" type="info" showIcon title={s("服务目录已更新")} description={<><span>{s("新增")}{changes.added.length}{s("、移除")}{changes.removed.length}{s("、发布或说明变化")}{changes.updated.length}{changes.policyChanged ? s(" · Key权限说明更新") : ""}{changes.contractChanged ? s(" · 提交保护声明更新") : ""}。</span><details><summary>{s("查看受影响模型")}</summary><p>{[...changes.added, ...changes.removed, ...changes.updated].join("、") || s("模型列表保留，请核对当前授权范围")}</p></details><NavLink to="/models">{s("查看当前模型")}</NavLink></>} closable onClose={dismissChanges} />}
        <StudioTransferTray />
        <Toast />
        </aside>
    </div>;
}
