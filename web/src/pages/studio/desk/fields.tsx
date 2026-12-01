import { useEffect, useState } from "react";
import { Input } from "antd";
import { s } from "@/i18n/studio";
import type { DeskFile } from "@/services/desk-types";

export function DeskFilePreview({ file }: { file?: DeskFile }) {
    const [url, setUrl] = useState("");
    useEffect(() => { if (!file) return; const value = URL.createObjectURL(file.blob); setUrl(value); return () => { URL.revokeObjectURL(value); }; }, [file?.id]);
    if (!file || !url) return null;
    return file.mime.startsWith("image/") ? <img className="desk-card-image" src={url} alt={file.name} loading="lazy" /> : file.mime.startsWith("video/") ? <video className="desk-card-image" src={url} preload="metadata" muted playsInline /> : <span className="desk-file-name">{file.name}</span>;
}

export function DeskText({ label, value, onCommit, multiline = false, placeholder, disabled = false }: { label: string; value: string; onCommit: (value: string) => void; multiline?: boolean; placeholder?: string; disabled?: boolean }) {
    const [draft, setDraft] = useState(value);
    useEffect(() => setDraft(value), [value]);
    const common = { "aria-label": s(label), value: draft, disabled, placeholder: placeholder && s(placeholder), onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setDraft(event.target.value), onBlur: () => { if (draft !== value) onCommit(draft); } };
    return <label className="desk-field"><span>{s(label)}</span>{multiline ? <Input.TextArea {...common} autoSize={{ minRows: 3 }} /> : <Input {...common} />}</label>;
}
