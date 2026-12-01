import { s, useStudioTranslation, studioLocale } from "@/i18n/studio";
import { useRef, useState } from "react";
import { Alert, App, Button, Modal, Tag } from "antd";
import { Download, Upload } from "lucide-react";
import { saveAs } from "file-saver";
import { NavLink } from "react-router-dom";
import { useStudioStore } from "@/stores/use-studio-store";
import { notifyStudioTasksChanged } from "@/services/aggregator-engine";
import { exportTaskJournal, restoreTaskJournal } from "@/services/task-journal-recovery";
import { readTaskJournal, type TaskJournalBackup } from "@/services/task-journal-format";

export default function TaskBackup() {
    useStudioTranslation();
    const { message } = App.useApp();
    const { client, profiles, activeProfileId } = useStudioStore();
    const profile = profiles.find((item) => item.id === activeProfileId);
    const input = useRef<HTMLInputElement>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [preview, setPreview] = useState<{ source: string; filename: string; value: TaskJournalBackup } | null>(null);
    const act = async (work: () => Promise<void>) => {
        setBusy(true); setError("");
        try { await work(); }
        catch (reason) { setError(reason instanceof DOMException && reason.name === "QuotaExceededError" ? s("本机存储空间不足，任务清单未导入；请先另存重要作品，释放空间后重新导入。") : reason instanceof Error ? reason.message : s("任务清单操作未完成，原记录已保留")); }
        finally { setBusy(false); }
    };
    return <section className="studio-card" style={{ marginBottom: 24 }} aria-label={s("任务清单备份")}>
        <h2>{s("备份任务清单")}</h2>
        <p className="studio-note" style={{ marginTop: 12 }}>{s("保存原提交和任务编号，供换浏览器后核对。文件含原提示词，请妥善保管；作品和原件请另外导出画布ZIP或另存文件。")}</p>
        <p className="studio-note">{s("此处导出当前原身份的记录。换Key关联的任务请到")}<NavLink to="/task-access" className="studio-inline-link">{s("接管页按原身份备份或恢复")}</NavLink>{s("；访问证明不随清单导出。")}</p>
        <div className="studio-actions">
            <Button icon={<Download size={15} />} disabled={!profile || busy} onClick={() => void act(async () => {
                const source = await exportTaskJournal({ profileId: profile!.id, origin: profile!.origin, fingerprint: profile!.fingerprint });
                saveAs(new Blob([source], { type: "application/json" }), "comfy-studio-tasks.json");
                message.success(s("任务清单已交给浏览器下载；不含媒体原件"));
            })}>{s("导出任务清单")}</Button>
            <Button icon={<Upload size={15} />} disabled={!client || busy} onClick={() => input.current?.click()}>{s("导入任务清单")}</Button>
            <input ref={input} hidden type="file" accept=".json,application/json" aria-label={s("选择任务清单")} onChange={(event) => {
                const file = event.target.files?.[0]; event.target.value = "";
                if (file && client) void act(async () => {
                    setPreview(null);
                    const source = await file.text();
                    const value = readTaskJournal(source, client);
                    if (useStudioStore.getState().client !== client) throw new Error(s("连接已改变，请使用原连接重新选择清单"));
                    setPreview({ source, filename: file.name, value });
                });
            }} />
        </div>
        {!client && <p className="studio-note" style={{ marginTop: 12 }}>{s("已保存的连接可以离线导出；导入前请连接原服务及原API Key。")}</p>}
        {error && !preview && <Alert style={{ marginTop: 16 }} title={s("清单操作未完成")} description={s(error)} type="error" showIcon />}
        <Modal title={s("确认恢复任务清单")} open={Boolean(preview)} width={720} destroyOnHidden onCancel={() => { if (!busy) { setPreview(null); setError(""); } }} footer={<div className="studio-actions" style={{ justifyContent: "flex-end" }}><Button disabled={busy} onClick={() => { setPreview(null); setError(""); }}>{s("取消")}</Button><Button type="primary" disabled={!client} loading={busy} onClick={() => void act(async () => {
            if (!preview || !client || !activeProfileId) throw new Error(s("请连接原服务及原API Key"));
            const result = await restoreTaskJournal(preview.source, { profileId: activeProfileId, origin: client.origin, fingerprint: client.fingerprint }, () => useStudioStore.getState().client === client);
            notifyStudioTasksChanged(); setPreview(null);
            message.success(s("已恢复{{p0}}条，保留本机已有{{p1}}条；请主动核对原任务", {p0: result.added, p1: result.kept}));
        })}>{s("仅导入记录")}</Button></div>}>
            {preview && <div style={{ display: "grid", gap: 16, overflowWrap: "anywhere" }}>
                <p>{preview.filename} · {preview.value.tasks.length}{s("条记录 · 有任务ID")}{preview.value.tasks.filter((task) => task.job).length}{s("条 · 无任务ID")}{preview.value.tasks.filter((task) => !task.job).length}{s("条")}</p>
                <p className="studio-note">{s("原服务：")}{preview.value.identity.origin}</p>
                <Alert title={s("导入后请主动核对")} description={s("现有记录保留；导入不发起生成或查询。已有任务ID可主动查询，无任务ID的备份只读核对原提交；批次关联不会允许补发生成。")} type="info" showIcon />
                {error && <Alert title={s("未导入，原记录已保留")} description={s(error)} type="error" showIcon />}
                <ul style={{ maxHeight: "40vh", overflowY: "auto", margin: 0, padding: 0, listStyle: "none" }}>{preview.value.tasks.map((task) => <li key={task.id} style={{ marginBottom: 16 }}><b>{JSON.parse(task.body).model}</b> <Tag>{task.job ? s("有任务ID") : s("待核对")}</Tag><div style={{ fontSize: 12 }}>{task.job?.id || task.id}</div></li>)}</ul>
            </div>}
        </Modal>
    </section>;
}
