import { s, useStudioTranslation } from "@/i18n/studio";
import { Button } from "antd";
import { useStudioTransfers } from "@/services/studio-transfer";
import { useStudioStore } from "@/stores/use-studio-store";

export default function StudioTransferTray() {
    useStudioTranslation();
    const { items, cancel, dismiss } = useStudioTransfers();
    const identity = useStudioStore((state) => state.client || state.localIdentity);
    const visible = Object.values(items).filter((item) => item.fingerprint === identity?.fingerprint);
    const labels = { preparing: s("校验本机参考"), upload: s("上传并等待服务确认"), confirm: s("服务已确认素材"), download: s("正在下载"), verify: s("正在校验"), saving: s("正在保存本机"), complete: s("已完成并保存"), stopped: s("已停止本次传输"), error: s("传输尚未完成") };
    if (!visible.length) return null;
    return <aside className="studio-transfer-tray" aria-label={s("素材传输进度")}>{visible.map((item) => <section className="studio-transfer studio-card" key={item.id}>
        <div className="studio-filter-heading"><strong role="status">{labels[item.stage]}</strong>{["download", "preparing", "upload"].includes(item.stage) ? <Button size="small" onClick={() => cancel(item.id)}>{item.direction === "upload" ? s("停止上传") : s("停止下载")}</Button> : ["complete", "stopped", "error"].includes(item.stage) ? <Button size="small" onClick={() => dismiss(item.id)}>{s("关闭提示")}</Button> : null}</div>
        <p className="studio-transfer-name">{item.label}</p><progress aria-label={s("素材传输进度")} value={item.bytes} max={item.total} /><p className="studio-note">{item.bytes === undefined ? s("原件 {{p0}} MiB · 等待服务确认，浏览器未提供网络上传字节进度", {p0: (item.total / 1024 / 1024).toFixed(1)}) : s("{{p0}} / {{p1}} MiB · {{p2}}%{{p3}}", {p0: (item.bytes / 1024 / 1024).toFixed(1), p1: (item.total / 1024 / 1024).toFixed(1), p2: Math.floor(item.bytes / item.total * 100), p3: item.stage === "preparing" ? "（本机校验）" : ""})}</p>
        {item.message && <p>{item.message}</p>}
    </section>)}</aside>;
}
