import { nanoid } from "nanoid";
import type { TextDraft } from "@/lib/desk-edit";

const prefix = "comfy-studio:desk-text-v1:";
let owner: string | undefined;
let previousOwner: string | null = null;
export function deskDraftOwner() {
    if (!owner) { previousOwner = sessionStorage.getItem(prefix + "owner"); owner = nanoid(); sessionStorage.setItem(prefix + "owner", owner); }
    return owner;
}
export function previousDeskDraftOwner() { deskDraftOwner(); return previousOwner; }
function key(scope: string, field: string, editor = deskDraftOwner()) { return prefix + JSON.stringify([scope, field, editor]); }
export function readTextDrafts(scope: string, field: string): TextDraft[] {
    const result: TextDraft[] = [];
    for (let i = 0; i < localStorage.length; i++) {
        const name = localStorage.key(i)!; if (!name.startsWith(prefix)) continue;
        let value: unknown; try { value = JSON.parse(localStorage.getItem(name) || "null"); } catch { continue; }
        if (!value || typeof value !== "object") continue;
        const draft = value as TextDraft;
        if (draft.version === 1 && draft.scope === scope && draft.field === field && [draft.owner, draft.base, draft.text, draft.updatedAt].every(item => typeof item === "string")) result.push(draft);
    }
    return result.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}
export function saveTextDraft(scope: string, field: string, base: string, text: string) {
    const previous = localStorage.getItem(key(scope, field));
    if (previous) { const value = JSON.parse(previous); if (value?.version !== 1 || value.scope !== scope || value.field !== field || value.owner !== deskDraftOwner()) throw new Error("草稿格式无法识别，原记录已保留"); }
    const draft: TextDraft = { version: 1, scope, field, owner: deskDraftOwner(), base, text, updatedAt: new Date().toISOString() };
    localStorage.setItem(key(scope, field), JSON.stringify(draft)); return draft;
}
export function removeTextDraft(scope: string, field: string) { localStorage.removeItem(key(scope, field)); }
const flushers = new Set<() => Promise<void>>();
export function registerDeskDraft(flush: () => Promise<void>) { flushers.add(flush); return () => { flushers.delete(flush); }; }
export async function flushDeskDrafts() { for (const flush of [...flushers]) await flush(); }
