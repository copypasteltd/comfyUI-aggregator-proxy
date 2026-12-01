import { createContext, useContext, useEffect, useRef, useState } from "react";
import { Alert, Button, Input } from "antd";
import { s } from "@/i18n/studio";
import { editDeskText, textDraftConflict, type TextDraft } from "@/lib/desk-edit";
import { deskDraftOwner, previousDeskDraftOwner, readTextDrafts, registerDeskDraft, removeTextDraft, saveTextDraft } from "@/services/desk-drafts";
import { useDeskStore } from "@/stores/use-desk-store";
import { acquireDeskPreview } from "@/services/desk-preview";
import type { DeskFile } from "@/services/desk-types";

export const DeskTextScope = createContext("");
export function DeskFilePreview({ file }: { file?: DeskFile }) {
    const ref = useRef<HTMLSpanElement>(null), [visible, setVisible] = useState(false), [url, setUrl] = useState("");
    useEffect(() => {
        if (!ref.current) return;
        if (!globalThis.IntersectionObserver) { setVisible(true); return; }
        const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting)); observer.observe(ref.current); return () => observer.disconnect();
    }, [file?.id]);
    useEffect(() => {
        setUrl(""); if (!file || !visible) return;
        const preview = acquireDeskPreview(file); let active = true;
        void preview.url.then(value => { if (active) setUrl(value); }).catch(() => {});
        return () => { active = false; preview.release(); };
    }, [file?.sha256, visible]);
    return <span ref={ref} className="desk-preview">{file && (url ? <img className="desk-card-image" src={url} alt={file.name} loading="lazy" /> : <span className="desk-file-name">{file.name}</span>)}</span>;
}

export function DeskText({ label, value, onCommit, fieldId, scopeId, multiline = false, placeholder, disabled = false, plain = false, inputClassName, minRows = 3 }: { label: string; value: string; onCommit?: (value: string) => unknown; fieldId?: string; scopeId?: string; multiline?: boolean; placeholder?: string; disabled?: boolean; plain?: boolean; inputClassName?: string; minRows?: number }) {
    const parentScope = useContext(DeskTextScope), scope = scopeId || parentScope, field = fieldId || label;
    const [draft, setDraft] = useState(value), [base, setBase] = useState(value), [savedDrafts, setSavedDrafts] = useState<TextDraft[]>([]), [error, setError] = useState(""), [saving, setSaving] = useState(false);
    const state = useRef({ draft, base, value, composing: false }); state.current = { ...state.current, draft, base, value };
    const working = useRef<Promise<void> | undefined>(undefined), commit = useRef<() => Promise<void>>(async () => {});
    const dirty = draft !== value, conflict = textDraftConflict(base, value, draft);
    useEffect(() => {
        try {
            const drafts = scope ? readTextDrafts(scope, field) : [], own = drafts.find(item => item.owner === deskDraftOwner()) || drafts.find(item => item.owner === previousDeskDraftOwner());
            setSavedDrafts(drafts.filter(item => item.owner !== deskDraftOwner()));
            state.current = { draft: own?.text ?? value, base: own?.base ?? value, value, composing: false };
            setDraft(own?.text ?? value); setBase(own?.base ?? value); setError("");
        } catch { setError("草稿无法保存，请保留本页并复制文字"); }
    }, [scope, field]);
    useEffect(() => { const refresh = () => { try { if (scope) setSavedDrafts(readTextDrafts(scope, field).filter(item => item.owner !== deskDraftOwner())); } catch { setError("草稿无法保存，请保留本页并复制文字"); } }; window.addEventListener("storage", refresh); return () => window.removeEventListener("storage", refresh); }, [scope, field]);
    useEffect(() => { if (state.current.draft === state.current.base || state.current.draft === value) { setDraft(value); setBase(value); } }, [value]);
    commit.current = async () => {
        if (working.current) { await working.current; if (state.current.draft !== state.current.value) await commit.current(); return; }
        const current = { ...state.current };
        if (current.composing) throw new Error("输入法组合输入尚未结束，请先完成输入");
        if (current.draft === current.value || disabled) return;
        if (textDraftConflict(current.base, current.value, current.draft)) throw new Error("该字段已在另一处修改，两个版本均已保留");
        const pending = (async () => {
            setSaving(true);
            try {
                if (scope && fieldId) await useDeskStore.getState().update(data => editDeskText(data, scope, field, current.base, current.draft));
                else if (onCommit) await onCommit(current.draft);
                else throw new Error("原内容已修改，请保留建议并重新核对");
                if (state.current.draft === current.draft) { setBase(current.draft); state.current.base = current.draft; state.current.value = current.draft; if (scope) removeTextDraft(scope, field); }
                else { setBase(current.draft); state.current.base = current.draft; state.current.value = current.draft; if (scope) saveTextDraft(scope, field, current.draft, state.current.draft); }
                setError("");
            } catch (reason) { setError(reason instanceof Error ? reason.message : "本机保存失败"); throw reason; }
            finally { setSaving(false); }
        })();
        working.current = pending; try { await pending; } finally { working.current = undefined; }
    };
    useEffect(() => registerDeskDraft(() => commit.current()), [scope, field]);
    useEffect(() => {
        if (!dirty) return;
        const warn = (event: BeforeUnloadEvent) => { if (error) { event.preventDefault(); event.returnValue = ""; } };
        window.addEventListener("beforeunload", warn); return () => window.removeEventListener("beforeunload", warn);
    }, [dirty, error]);
    const change = (text: string, startingBase = base) => { setDraft(text); state.current.draft = text; try { if (scope) saveTextDraft(scope, field, startingBase, text); setError(""); } catch { setError("草稿无法保存，请保留本页并复制文字"); } };
    const common = { "aria-label": s(label), className: inputClassName, value: draft, disabled, placeholder: placeholder && s(placeholder), onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => change(event.target.value), onCompositionStart: () => { state.current.composing = true; }, onCompositionEnd: () => { state.current.composing = false; }, onBlur: () => { if (!state.current.composing) void commit.current().catch(() => {}); } };
    return <div className={"desk-field" + (plain ? " dsh-auto-field" : "")}><label><span className={plain ? "md-sr" : undefined}>{s(label)}</span>{multiline ? <Input.TextArea {...common} autoSize={{ minRows }} /> : <Input {...common} />}</label>
        <small role="status">{s(saving ? "正在保存…" : dirty ? "草稿保留在本机" : "已保存")}</small>
        {(conflict || error) && <Alert type="warning" title={s(error || "该字段已在另一处修改，两个版本均已保留")} description={<><p>{s("当前已保存内容")}: {value}</p><Button onClick={() => { setBase(value); change(draft, value); }}>{s("以当前版本为基础保留草稿")}</Button><Button onClick={() => { setDraft(value); setBase(value); if (scope) removeTextDraft(scope, field); setError(""); }}>{s("使用已保存内容")}</Button></>} />}
        {savedDrafts.filter(item => item.text !== value).map(item => <details key={item.owner}><summary>{s("其他页面保留的草稿")}</summary><p>{item.text}</p><Button onClick={() => { setBase(item.base); change(item.text, item.base); }}>{s("恢复该草稿")}</Button></details>)}
    </div>;
}
