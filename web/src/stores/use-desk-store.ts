import { create } from "zustand";
import equal from "fast-deep-equal";
import { assertDesk, emptyDesk } from "@/lib/desk";
import { mutateAppState, readAppState } from "@/services/studio-app-state";
import type { DeskDocument } from "@/services/desk-types";

export const deskStorageKey = "comfy-studio:desk-v1";
type Change = (current: DeskDocument) => DeskDocument;
let hydration: Promise<void> | undefined;
const history: { before: DeskDocument; after: DeskDocument }[] = [];
let channel: BroadcastChannel | undefined;
const pending = new Set<Promise<void>>();
export async function flushDeskWrites() { while (pending.size) await Promise.all([...pending]); }
type State = { data: DeskDocument; hydrated: boolean; error: string; canUndo: boolean; hydrate: () => Promise<void>; reload: () => Promise<void>; update: (change: Change, undoable?: boolean) => Promise<void>; undo: () => Promise<void> };
function read(value: unknown): DeskDocument { if (value === undefined || value === null) return emptyDesk(); assertDesk(value); return value; }
export const useDeskStore = create<State>((set, get) => ({
    data: emptyDesk(), hydrated: false, error: "", canUndo: false,
    hydrate: () => hydration ||= (async () => {
        try {
            await get().reload();
            if (globalThis.BroadcastChannel) { channel = new BroadcastChannel("comfy-studio:desk-v1"); channel.onmessage = () => void get().reload().catch(() => {}); }
        } catch (error) { set({ error: error instanceof Error ? error.message : "本机工作台无法读取" }); }
    })(),
    reload: async () => {
        try { const data = read(await readAppState(deskStorageKey)); if (data.revision >= get().data.revision) set({ data, hydrated: true, error: "" }); }
        catch (error) { set({ error: error instanceof Error ? error.message : "本机工作台无法读取" }); throw error; }
    },
    update: (change, undoable = true) => {
        const writing = (async () => {
        await get().hydrate(); if (!get().hydrated) throw new Error(get().error);
        let before: DeskDocument;
        try {
            const data = await mutateAppState(deskStorageKey, (value) => { const current = read(value); before = current; const next = change(structuredClone(current)); next.revision = current.revision + 1; assertDesk(next); return next; });
            if (undoable) history.push({ before: before!, after: data });
            if (data.revision >= get().data.revision) set({ data, error: "", canUndo: history.length > 0 });
            channel?.postMessage({ revision: data.revision });
        } catch (error) { set({ error: error instanceof Error ? error.message : "本机保存失败" }); throw error; }
        })();
        pending.add(writing); void writing.then(() => pending.delete(writing), () => pending.delete(writing)); return writing;
    },
    undo: async () => {
        const entry = history.at(-1); if (!entry) return;
        await get().update((current) => {
            if (!equal({ ...current, revision: 0 }, { ...entry.after, revision: 0 })) throw new Error("其他操作已改变内容，请重新核对后再撤销");
            return { ...entry.before };
        }, false);
        history.pop(); set({ canUndo: history.length > 0 });
    },
}));
