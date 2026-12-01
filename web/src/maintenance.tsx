import "@/pages/studio/desk/dsh/host-theme.css";
import "@/pages/studio/desk/dsh/integration.css";
import sourceCSS from "@/pages/studio/desk/dsh/styles.css?raw";
import { s, useStudioTranslation, studioLocale } from "@/i18n/studio";
import { useCallback, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { Alert, App, Button, ConfigProvider, Empty, Popconfirm, Tag, Select } from "antd";
import zhCN from "antd/es/locale/zh_CN";
import enUS from "antd/es/locale/en_US";
import ruRU from "antd/es/locale/ru_RU";
import { changeAppLocale, type AppLocale } from "./i18n";
import { useThemeStore } from "./stores/use-theme-store";
import { ArrowLeft, Download, RefreshCw, Trash2 } from "lucide-react";
import { saveAs } from "file-saver";
import "antd/dist/reset.css";
import "./styles/globals.css";
import "./styles/studio.css";
import "@/styles/studio-workspace.css";
import { getAntThemeConfig } from "./lib/app-theme";
import { editorProbes, probeStudioEditor, subscribeEditorProbes, validEditorClaim } from "./services/studio-editor-session";
import { deleteUnusedLocalMedia, readCleanupOriginal, readCleanupSnapshot, type CleanupFile, type CleanupSnapshot } from "./services/studio-local-media-cleanup";

const bytes = (value: number) => value < 1024 ? `${value} B` : value < 1024 ** 2 ? `${(value / 1024).toFixed(1)} KiB` : `${(value / 1024 ** 2).toFixed(2)} MiB`;

function MaintenancePage() {
    useStudioTranslation();
    const [snapshot, setSnapshot] = useState<CleanupSnapshot>();
    const [probes, setProbes] = useState(editorProbes);
    const [busy, setBusy] = useState(false), [loading, setLoading] = useState(false);
    const [error, setError] = useState(""), [notice, setNotice] = useState("");
    const refreshRevision = useRef(0);
    const refresh = useCallback(async () => {
        const revision = ++refreshRevision.current;
        setLoading(true);
        try {
            const next = await readCleanupSnapshot();
            if (revision !== refreshRevision.current) return;
            setSnapshot(next); setError("");
            next.editors.forEach(probeStudioEditor);
        } catch (reason) { if (revision === refreshRevision.current) setError(reason instanceof Error ? reason.message : s("检查未完成，文件继续保留")); }
        finally { if (revision === refreshRevision.current) setLoading(false); }
    }, []);
    useEffect(() => {
        const released = new Set(editorProbes().filter((probe) => probe.state === "released").map((probe) => probe.id));
        void refresh();
        const unsubscribe = subscribeEditorProbes(() => {
            const next = editorProbes(); setProbes(next);
            const changed = next.filter((probe) => probe.state === "released" && !released.has(probe.id));
            changed.forEach((probe) => released.add(probe.id));
            if (changed.length) void refresh();
        });
        return () => { ++refreshRevision.current; unsubscribe(); };
    }, [refresh]);
    const remove = async (files: CleanupFile[]) => {
        if (busy) return;
        setBusy(true); setError(""); setNotice("");
        try {
            const deleted = await deleteUnusedLocalMedia(files);
            setNotice(s("已清理 {{p0}} 份本机原件，内容合计 {{p1}}。浏览器实际占用可能稍后更新。", {p0: deleted.files, p1: bytes(deleted.bytes)}));
            await refresh();
        } catch (reason) { setError(reason instanceof Error ? reason.message : s("未删除任何原件，请重新检查")); }
        finally { setBusy(false); }
    };
    const download = async (file: CleanupFile) => {
        setBusy(true); setError("");
        try {
            const extension = ({ "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "image/gif": "gif", "video/mp4": "mp4", "video/webm": "webm", "audio/wav": "wav", "audio/mpeg": "mp3", "audio/ogg": "ogg", "model/gltf-binary": "glb" } as Record<string, string>)[file.mimeType] || "bin";
            saveAs(await readCleanupOriginal(file.id), `${file.id.replace(/:/g, "-")}.${extension}`);
        }
        catch (reason) { setError(reason instanceof Error ? reason.message : s("备份未完成")); }
        finally { setBusy(false); }
    };
    const candidates = snapshot?.files.filter((file) => !file.references.length) || [];
    return <div className="studio-shell" style={{ minHeight: "100dvh", height: "auto" }}>
        <main className="studio-page" style={{ width: "100%" }}>
            <div className="studio-actions"><a className="studio-inline-link" href={`${import.meta.env.BASE_URL}storage`}><ArrowLeft size={16} /> {s("返回画布")}</a><span className="li-lab">LOCAL ORIGINALS</span></div>
            <div className="studio-page-heading" style={{ marginTop: 28 }}><h1>{s("本机安全清理")}</h1><p>{s("新版上传与导入的原件在这里手动回收。先保存并离开其他画布页面，再检查引用。建议先下载重要原件；删除后无法从本机恢复。")}</p></div>
            <Alert type="info" showIcon title={s("保护画布、回收站和原任务")} description={s("只清理新版统一保存且没有引用的原件。旧版原件、生成原件、参考上传缓存和缩略图在此保留。清理不会调用生成服务。")} />
            <div className="studio-actions" style={{ marginTop: 22 }}><Button icon={<RefreshCw size={16} />} loading={loading} disabled={busy} onClick={() => void refresh()}>{s("重新检查")}</Button><Popconfirm title={s("清理 {{p0}} 份未引用原件？", {p0: candidates.length})} description={s("删除时重新核对全部引用；任一文件状态变化则整批保留。请确认重要原件已经另存。")} okText={s("清理原件")} cancelText={s("保留")} onConfirm={() => remove(candidates)} disabled={busy || loading || !snapshot?.canDelete || !candidates.length}><Button icon={<Trash2 size={16} />} disabled={busy || loading || !snapshot?.canDelete || !candidates.length} loading={busy}>{s("清理全部未引用原件")}</Button></Popconfirm></div>
            {error && <Alert style={{ marginTop: 20 }} type="error" showIcon title={s("操作未完成，原记录已保留")} description={s(error)} />}
            {notice && <Alert style={{ marginTop: 20 }} type="success" showIcon title={notice} />}
            {!!snapshot?.editors.length && <section className="studio-card" style={{ marginTop: 20 }}><h2>{s("仍有页面占用，暂不清理")}</h2><p>{s("请在其他画布页面保存并离开，或关闭包含画布历史页的标签。浏览器确认连接释放后会更新；不会按时间强制解除占用。")}</p>{snapshot.editors.map((entry, index) => {
                const known = validEditorClaim(entry), probe = known ? probes.find((value) => value.id === entry.id) : undefined;
                return <p className="studio-break" key={known ? entry.id : index}>{known ? entry.id : s("未知页面记录")} · {probe?.message || s("无法确认该页面已离开，文件继续保留")}</p>;
            })}</section>}
            {!!snapshot?.issues.length && <Alert style={{ marginTop: 20 }} type="warning" showIcon title={s("引用未能完整核对，暂不清理")} description={snapshot.issues.map((issue) => s(issue)).join("; ")} />}
            {snapshot && <section className="studio-card" style={{ marginTop: 20 }}><h2>{s("新版本机原件 ·")}{snapshot.files.length} {s("份")}</h2><p className="studio-note">{s("未引用")}{candidates.length} {s("份 ·")}{bytes(candidates.reduce((total, file) => total + file.bytes, 0))}{s("。引用会在实际删除时重新核对。")}</p>{!snapshot.files.length ? <Empty description={s("暂无新版本机原件，旧版文件继续保留")} /> : snapshot.files.map((file) => <article key={file.id} style={{ borderTop: "1px solid var(--line)", padding: "20px 0" }}>
                <div className="studio-actions" style={{ justifyContent: "space-between" }}><strong className="studio-break">{file.kind === "image" ? s("图片原件") : s("媒体原件")}</strong><Tag>{bytes(file.bytes)}</Tag></div>
                <p className="studio-break studio-note">{file.id}</p><p>{file.references.length ? s("保留 · {{p0}}", {p0: file.references.join("、")}) : s("未发现已保存引用")}</p>
                <div className="studio-actions"><Button icon={<Download size={15} />} disabled={busy || loading} onClick={() => void download(file)}>{s("下载原件备份")}</Button><Popconfirm title={s("清理这份本机原件？")} description={s("删除后无法从本机恢复。重要原件请先下载。")} okText={s("清理原件")} cancelText={s("保留")} onConfirm={() => remove([file])} disabled={busy || loading || !snapshot.canDelete || !!file.references.length}><Button icon={<Trash2 size={15} />} disabled={busy || loading || !snapshot.canDelete || !!file.references.length}>{s("清理原件")}</Button></Popconfirm></div>
            </article>)}</section>}
        </main>
    </div>;
}

document.body.style.fontFamily = "var(--dsw-font-family)";
document.body.style.overflow = "auto";
function MaintenanceRoot() {
    const { locale } = useStudioTranslation(), { theme, setTheme } = useThemeStore();
    useEffect(() => { document.body.dataset.c = "studio"; document.body.classList.add("dsh-host"); document.body.toggleAttribute("data-ds-dark-theme", theme === "dark"); document.documentElement.classList.toggle("dark", theme === "dark"); document.documentElement.style.colorScheme = theme; document.documentElement.lang = locale; document.title = s("本机安全清理"); }, [theme, locale]);
    return <ConfigProvider locale={locale === "zh-CN" ? zhCN : locale === "ru-RU" ? ruRU : enUS} theme={getAntThemeConfig(theme === "dark")}><App><style>{sourceCSS}</style><div className="studio-shell studio-dsh-shell dsh-host"><aside className="dsh-rail"><a href="/studio/desk" aria-label={s("灵感中心")}>∞</a><a href="/studio/storage" aria-label={s("查看本机存储空间")}>↩</a></aside><div className="md-root studio-workspace"><div className="studio-content"><div className="studio-actions" style={{ padding: 16 }}><Select aria-label={s("界面语言")} value={locale} onChange={(value: AppLocale) => void changeAppLocale(value)} options={[{ value: "zh-CN", label: "中文" }, { value: "en-US", label: "EN" }, { value: "ru-RU", label: "РУ" }]} /><Button onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>{s(theme === "dark" ? "切换到浅色" : "切换到深色")}</Button></div><MaintenancePage /></div></div></div></App></ConfigProvider>;
}
createRoot(document.getElementById("root")!).render(<MaintenanceRoot />);
