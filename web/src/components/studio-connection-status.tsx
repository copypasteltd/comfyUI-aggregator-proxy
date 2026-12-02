import { useSyncExternalStore } from "react";
import { NavLink } from "react-router-dom";
import { s, studioLocale, useStudioTranslation } from "@/i18n/studio";
import { useStudioStore } from "@/stores/use-studio-store";

const subscribe = (change: () => void) => { window.addEventListener("online", change); window.addEventListener("offline", change); return () => { window.removeEventListener("online", change); window.removeEventListener("offline", change); }; };
export default function StudioConnectionStatus({ linked = true }: { linked?: boolean }) {
    useStudioTranslation();
    const { state, label, healthy, detail } = useStudioConnectionStatus();
    const content = <><span className="dsh-connection-dot" data-connected={healthy} /><span>{label}</span></>;
    return linked ? <NavLink to="/config" className="md-open-dock workspace-service" title={detail || label}>{content}</NavLink> : <span className="workspace-service-detail" title={detail || label}>{content}{state.catalogCheckedAt && <small>{s("上次检查：{{time}}", { time: new Date(state.catalogCheckedAt).toLocaleString(studioLocale()) })}</small>}</span>;
}
export function useStudioConnectionStatus() {
    const state = useStudioStore(), online = useSyncExternalStore(subscribe, () => navigator.onLine !== false);
    const label = !online ? s("浏览器离线") : state.loading ? s("正在检查连接") : state.diagnostic || state.error ? s("最近检查未通过") : state.client && state.catalogCheckedAt ? s("上次验证成功") : state.client ? s("连接已配置") : state.localIdentity ? s("本机只读") : s("连接服务");
    const healthy = online && Boolean(state.client && state.catalogCheckedAt && !state.error && !state.diagnostic);
    const profile = state.profiles.find(profile => profile.id === state.activeProfileId);
    const detail = [state.client && profile ? `${profile.name} · ${profile.fingerprint.slice(0, 8)}` : "", state.client?.origin, state.catalogCheckedAt ? s("上次检查：{{time}}", { time: new Date(state.catalogCheckedAt).toLocaleString(studioLocale()) }) : "", state.diagnostic?.status ? `HTTP ${state.diagnostic.status}` : ""].filter(Boolean).join(" · ");
    return { state, label, healthy, detail };
}
