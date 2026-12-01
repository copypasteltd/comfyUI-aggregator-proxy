import { Button } from "antd";
import { useStudioTransfers } from "@/services/studio-transfer";

export default function StudioTransferTray() {
    const { items, cancel, dismiss } = useStudioTransfers();
    const labels = { download: "正在下载", verify: "正在校验", saving: "正在保存本机", complete: "已校验并存入本机", stopped: "已停止本次取件", error: "取件未完成" };
    if (!Object.keys(items).length) return null;
    return <aside className="studio-transfer-tray" aria-label="原件传输进度">{Object.values(items).map((item) => <section className="studio-transfer studio-card" key={item.id}>
        <div className="studio-filter-heading"><strong role="status">{labels[item.stage]}</strong>{item.stage === "download" ? <Button size="small" onClick={() => cancel(item.id)}>停止下载</Button> : ["complete", "stopped", "error"].includes(item.stage) ? <Button size="small" onClick={() => dismiss(item.id)}>关闭提示</Button> : null}</div>
        <progress aria-label="原件下载进度" value={item.bytes} max={item.total} /><p className="studio-note">{(item.bytes / 1024 / 1024).toFixed(1)} / {(item.total / 1024 / 1024).toFixed(1)} MiB · {Math.floor(item.bytes / item.total * 100)}%</p>
        {item.message && <p>{item.message}</p>}
    </section>)}</aside>;
}
