import { useSearchParams } from "react-router-dom";
import { s, useStudioTranslation } from "@/i18n/studio";
import MediaConnectionPanel from "./connection";
import { SettingsContent } from "./desk/dsh/settings.jsx";
import { studioTabKeys } from "@/lib/studio-tabs";

export default function SettingsPage() {
    useStudioTranslation();
    const [params, setParams] = useSearchParams();
    const requested = params.get("tab");
    const tab = ["writing", "appearance", "data"].includes(requested || "") ? requested! : "media";
    return <div className="workspace-settings">
        <nav className="workspace-settings-tabs md-capture-tabs" role="tablist" aria-label={s("设置")} onKeyDown={studioTabKeys}>
            {[["media", "媒体服务"], ["writing", "文字 AI 设置"], ["appearance", "外观"], ["data", "数据与备份"]].map(([id, label]) => <button key={id} id={`settings-${id}`} tabIndex={tab === id ? 0 : -1} type="button" role="tab" aria-selected={tab === id} aria-controls="workspace-settings-panel" className={tab === id ? "is-on" : ""} onClick={() => setParams(id === "media" ? {} : { tab: id })}>{s(label)}</button>)}
        </nav>
        <div id="workspace-settings-panel" role="tabpanel" aria-labelledby={`settings-${tab}`}>
            {tab === "media" ? <MediaConnectionPanel /> : <main className="studio-page"><header className="studio-page-heading"><h1>{s(tab === "writing" ? "文字 AI 设置" : tab === "appearance" ? "外观" : "数据与备份")}</h1></header><section className="studio-card workspace-settings-card"><SettingsContent activeTab={tab} inline onClose={() => {}} /></section></main>}
        </div>
    </div>;
}
