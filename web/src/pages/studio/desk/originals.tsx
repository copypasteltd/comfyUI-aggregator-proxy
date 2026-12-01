import { useMemo } from "react";
import { Button, Drawer, Empty, Tag } from "antd";
import { saveAs } from "file-saver";
import { useDeskStore } from "@/stores/use-desk-store";
import { useStudioTranslation, studioNumber } from "@/i18n/studio";
import { useDeskRoute, useDeskFocusReturn } from "./use-desk-ui";
import { DeskFilePreview } from "./fields";

export function DeskOriginals({ open, close }: { open: boolean; close: () => void }) {
    const { s } = useStudioTranslation(), data = useDeskStore(state => state.data), route = useDeskRoute();
    useDeskFocusReturn(open);
    const rows = useMemo(() => Object.values(data.files).map(file => ({ file, ideas: data.ideas.filter(idea => idea.fileIds.includes(file.id)) })), [data.files, data.ideas]);
    return <Drawer getContainer={() => document.querySelector(".md-root") as HTMLElement || document.body} className="desk-drawer" title={s("捕捉原件")} open={open} onClose={close} size="large"><p>{s("共 {{count}} 个原件，占用 {{bytes}} 字节", { count: rows.length, bytes: studioNumber(rows.reduce((sum, row) => sum + row.file.bytes, 0)) })}</p>
        <p className="studio-note">{s("移除引用不会删除文件。未引用文件仍可能用于撤销或未保存编辑，因此继续保留并包含在完整备份中；没有自动清理期限。")}</p>
        <div className="desk-card-grid">{rows.map(({ file, ideas }) => <article className="studio-card" key={file.id}><DeskFilePreview file={file} /><h3>{file.name}</h3><p>{file.mime} · {studioNumber(file.bytes)} B</p><code className="desk-hash">SHA-256: {file.sha256}</code><p>{s("当前引用：{{count}}", { count: ideas.length })}</p>{ideas.map(idea => <Button key={idea.id} onClick={() => { close(); route.openIdea(idea.id); }}>{idea.title}</Button>)}{!ideas.length && <Tag>{s("未引用，原件继续保留")}</Tag>}<Button onClick={() => saveAs(file.blob, file.name)}>{s("另存原件")}</Button></article>)}</div>{!rows.length && <Empty description={s("暂无捕捉原件")} />}
    </Drawer>;
}
