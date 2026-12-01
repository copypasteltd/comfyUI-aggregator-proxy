import { create } from "zustand";
import localforage from "localforage";

type ProjectLabels = { pinned?: boolean; archived?: boolean };
type LibraryData = { version: 1; favorites: Record<string, boolean>; recent: Record<string, number>; assetNames: Record<string, string>; projects: Record<string, ProjectLabels> };
const empty = (): LibraryData => ({ version: 1, favorites: {}, recent: {}, assetNames: {}, projects: {} });
const storage = localforage.createInstance({ name: "infinite-canvas", storeName: "app_state", driver: localforage.INDEXEDDB });
const key = "comfy-studio:library-labels-v1";
export const modelPreferenceKey = (identity: { origin: string; fingerprint: string }, id: string) => `${identity.origin}|${identity.fingerprint}|${id}`;
let hydration: Promise<void> | undefined, writing = Promise.resolve();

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
            const saved = await storage.getItem<LibraryData>(key);
            if (saved) {
                if (saved.version !== 1 || ![saved.favorites, saved.recent, saved.assetNames, saved.projects].every((value) => value && typeof value === "object" && !Array.isArray(value))) throw new Error("本机收藏与名称格式无法识别，已保留原记录");
                set({ data: saved });
            }
            set({ hydrated: true });
        } catch (error) { set({ error: error instanceof Error ? error.message : "本机偏好无法读取" }); }
    })(),
    update: async (change) => {
        await get().hydrate();
        if (!get().hydrated) return;
        const next = change(get().data); set({ data: next });
        writing = writing.catch(() => {}).then(async () => { await storage.setItem(key, next); set({ error: "" }); });
        await writing.catch(() => set({ error: "收藏或名称尚未写入本机，请保留页面并重试操作" }));
    },
    toggleModel: (scope) => get().update((data) => ({ ...data, favorites: { ...data.favorites, [scope]: !data.favorites[scope] } })),
    usedModel: (scope) => get().update((data) => ({ ...data, recent: { ...data.recent, [scope]: Date.now() } })),
    nameAsset: (id, name) => get().update((data) => ({ ...data, assetNames: { ...data.assetNames, [id]: name.trim() } })),
    labelProject: (id, patch) => get().update((data) => ({ ...data, projects: { ...data.projects, [id]: { ...data.projects[id], ...patch } } })),
}));
