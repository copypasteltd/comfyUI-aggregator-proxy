import { create } from "zustand";
import { mutateAppState, readAppState } from "@/services/studio-app-state";

type ProjectLabels = { pinned?: boolean; archived?: boolean };
type LibraryData = { version: 1; revision?: number; favorites: Record<string, boolean>; recent: Record<string, number>; assetNames: Record<string, string>; projects: Record<string, ProjectLabels> };
const empty = (): LibraryData => ({ version: 1, favorites: {}, recent: {}, assetNames: {}, projects: {} });
const key = "comfy-studio:library-labels-v1";
export const modelPreferenceKey = (identity: { origin: string; fingerprint: string }, id: string) => `${identity.origin}|${identity.fingerprint}|${id}`;
let hydration: Promise<void> | undefined;
let channel: BroadcastChannel | undefined;
export function validLibraryData(value: unknown): value is LibraryData {
    const record = (item: unknown): item is Record<string, unknown> => Boolean(item && typeof item === "object" && !Array.isArray(item));
    if (!record(value) || value.version !== 1 || value.revision !== undefined && (!Number.isSafeInteger(value.revision) || Number(value.revision) < 0) || ![value.favorites, value.recent, value.assetNames, value.projects].every(record)) return false;
    return Object.values(value.favorites as Record<string, unknown>).every((item) => typeof item === "boolean")
        && Object.values(value.recent as Record<string, unknown>).every((item) => typeof item === "number" && Number.isFinite(item) && item >= 0)
        && Object.values(value.assetNames as Record<string, unknown>).every((item) => typeof item === "string")
        && Object.values(value.projects as Record<string, unknown>).every((item) => record(item) && ["pinned", "archived"].every((name) => item[name] === undefined || typeof item[name] === "boolean"));
}

type State = {
    hydrated: boolean; data: LibraryData; error: string;
    hydrate: () => Promise<void>;
    update: (change: (data: LibraryData) => LibraryData) => Promise<void>;
    toggleModel: (scope: string) => Promise<void>;
    usedModel: (scope: string) => Promise<void>;
    nameAsset: (id: string, name: string) => Promise<void>;
    labelProject: (id: string, patch: ProjectLabels) => Promise<void>;
};
export const useStudioLibraryStore = create<State>((set, get) => ({
    hydrated: false, data: empty(), error: "",
    hydrate: () => hydration ||= (async () => {
        try {
            const saved = await readAppState<LibraryData>(key);
            if (saved) {
                if (!validLibraryData(saved)) throw new Error("本机收藏与名称格式无法识别，已保留原记录");
                if ((saved.revision || 0) >= (get().data.revision || 0)) set({ data: saved });
            }
            set({ hydrated: true });
            if (globalThis.BroadcastChannel && !channel) { channel = new BroadcastChannel(key); channel.onmessage = () => { void readAppState<LibraryData>(key).then((saved) => { if (saved && validLibraryData(saved) && (saved.revision || 0) >= (get().data.revision || 0)) set({ data: saved }); }).catch(() => set({ error: "本机整理偏好尚未同步，请重新读取" })); }; }
        } catch (error) { set({ error: error instanceof Error ? error.message : "本机偏好无法读取" }); }
    })(),
    update: async (change) => {
        await get().hydrate();
        if (!get().hydrated) return;
        try {
            const next = await mutateAppState(key, (saved) => {
                if (saved !== undefined && saved !== null && !validLibraryData(saved)) throw new Error("本机收藏与名称格式无法识别，已保留原记录");
                const current = saved ? saved as LibraryData : empty();
                return { ...change(current), revision: (current.revision || 0) + 1 };
            });
            if ((next.revision || 0) >= (get().data.revision || 0)) set({ data: next, error: "" });
            channel?.postMessage({ revision: next.revision });
        } catch { set({ error: "收藏或名称尚未写入本机，请保留页面并重试操作" }); }
    },
    toggleModel: (scope) => get().update((data) => ({ ...data, favorites: { ...data.favorites, [scope]: !data.favorites[scope] } })),
    usedModel: (scope) => get().update((data) => ({ ...data, recent: { ...data.recent, [scope]: Date.now() } })),
    nameAsset: (id, name) => get().update((data) => ({ ...data, assetNames: { ...data.assetNames, [id]: name.trim() } })),
    labelProject: (id, patch) => get().update((data) => ({ ...data, projects: { ...data.projects, [id]: { ...data.projects[id], ...patch } } })),
}));
