import { s, useStudioTranslation } from "@/i18n/studio";
import { useEffect, useState } from "react";
import { Button } from "antd";
import { useStudioTransfers } from "@/services/studio-transfer";
import { useStudioStore } from "@/stores/use-studio-store";
import { useZipProgress } from "@/services/zip-progress";

export default function StudioTransferTray() {
    useStudioTranslation();
    const { items, cancel, dismiss } = useStudioTransfers(), zip = useZipProgress(), [expanded, setExpanded] = useState(false);
    const identity = useStudioStore(state => state.client || state.localIdentity);
    const visible = Object.values(items).filter(item => item.fingerprint === identity?.fingerprint), packs = Object.values(zip.items);
    const active = visible.filter(item => !["complete", "stopped", "error"].includes(item.stage)), activePacks = packs.filter(item => ["prepare", "process"].includes(item.stage));
    const failures = visible.filter(item => item.stage === "error").length + packs.filter(item => item.stage === "error").length;
    const [pinned, setPinned] = useState(false), [interacting, setInteracting] = useState(false);
    const signature = [...visible, ...packs].map(item => `${item.id}:${item.stage}`).join("|");
    useEffect(() => {
        if (!expanded || pinned || interacting || active.length || activePacks.length || visible.some(item => item.stage !== "complete") || packs.some(item => item.stage !== "complete")) return;
        const timer = setTimeout(() => setExpanded(false), 5000);
        return () => clearTimeout(timer);
    }, [signature, expanded, pinned, interacting, active.length, activePacks.length]);
    const labels = { preparing: s("校验本机参考"), upload: s("上传并等待服务确认"), confirm: s("服务已确认素材"), download: s("正在下载"), verify: s("正在校验"), saving: s("正在保存本机"), complete: s("已完成并保存"), stopped: s("已停止本次传输"), error: s("传输尚未完成") };
    if (!visible.length && !packs.length) return null;
    return <aside className="studio-transfer-tray" data-expanded={expanded} aria-label={s("素材传输进度")} onPointerEnter={() => setInteracting(true)} onPointerLeave={event => setInteracting(event.currentTarget.contains(document.activeElement))} onFocusCapture={() => setInteracting(true)} onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setInteracting(false); }}>
        <div className="studio-transfer-summary studio-card"><span role="status">{s("处理中 {{active}} · 失败 {{errors}} · 记录 {{total}}", { active: active.length + activePacks.length, errors: failures, total: visible.length + packs.length })}</span><Button aria-expanded={expanded} onClick={() => { const next = !expanded; setPinned(next && !active.length && !activePacks.length); setExpanded(next); }}>{s(expanded ? "收起传输" : "展开传输")}</Button>{!active.length && !activePacks.length && <Button onClick={() => { visible.forEach(item => dismiss(item.id)); packs.forEach(item => zip.dismiss(item.id)); }}>{s("关闭提示")}</Button>}</div>
        {expanded && <div className="studio-transfer-list">{visible.map(item => <section className="studio-transfer studio-card" key={item.id}>
            <div className="studio-filter-heading"><strong>{labels[item.stage]}</strong>{["download", "preparing", "upload"].includes(item.stage) ? <Button size="small" onClick={() => cancel(item.id)}>{s(item.direction === "upload" ? "停止上传" : "停止下载")}</Button> : ["complete", "stopped", "error"].includes(item.stage) ? <Button size="small" onClick={() => dismiss(item.id)}>{s("关闭提示")}</Button> : null}</div>
            <p className="studio-transfer-name">{item.label}</p><progress aria-label={s("素材传输进度")} value={item.bytes} max={item.total} /><p className="studio-note">{item.bytes === undefined ? s("原件 {{p0}} MiB · 等待服务确认，浏览器未提供网络上传字节进度", {p0: (item.total / 1024 / 1024).toFixed(1)}) : s("{{p0}} / {{p1}} MiB · {{p2}}%{{p3}}", {p0: (item.bytes / 1024 / 1024).toFixed(1), p1: (item.total / 1024 / 1024).toFixed(1), p2: Math.floor(item.bytes / item.total * 100), p3: item.stage === "preparing" ? "（本机校验）" : ""})}</p>{item.message && <p>{s(item.message)}</p>}
        </section>)}{packs.map(item => <section className="studio-transfer studio-card" key={item.id}><div className="studio-filter-heading"><strong>{s(item.operation === "pack" ? "文件打包" : "文件解包")} · {s(({ prepare: "准备文件", process: "正在处理文件", complete: "文件处理完成", stopped: "文件处理已停止", error: "文件处理失败" })[item.stage])}</strong>{["prepare", "process"].includes(item.stage) ? <Button onClick={() => zip.stop(item.id)}>{s("停止")}</Button> : <Button onClick={() => zip.dismiss(item.id)}>{s("关闭提示")}</Button>}</div>{item.total !== undefined && <progress aria-label={s("文件处理进度")} value={item.done} max={item.total} />}{item.error && <p>{s(item.error)}</p>}<p className="studio-note">{s("解包完成后仍须核对全部原件；确认导入后才保存内容。")}</p></section>)}</div>}
    </aside>;
}
