import { create } from "zustand";
import { mutateAppState, readAppState } from "@/services/studio-app-state";
import { writerEndpoint } from "@/services/api/desk-writer";

const storageKey = "comfy-studio:writer-profile-v1";
type Profile = { version: 1; url: string; model: string; remember: boolean; savedKey?: string };
type State = { hydrated: boolean; url: string; model: string; key: string; remember: boolean; error: string; hydrate: () => Promise<void>; save: (value: { url: string; model: string; key: string; remember: boolean }) => Promise<void>; clear: () => Promise<void> };
let hydration: Promise<void> | undefined;
export const useDeskWriterStore = create<State>((set) => ({
    hydrated: false, url: "", model: "", key: "", remember: false, error: "",
    hydrate: () => hydration ||= (async () => {
        try {
            const value = await readAppState<Profile>(storageKey);
            if (value) {
                if (value.version !== 1 || typeof value.url !== "string" || typeof value.model !== "string" || typeof value.remember !== "boolean" || value.savedKey !== undefined && typeof value.savedKey !== "string") throw new Error("文字连接格式无法识别，原记录已保留");
                if (value.url) writerEndpoint(value.url);
                set({ url: value.url, model: value.model, remember: value.remember, key: value.remember ? value.savedKey || "" : "" });
            }
        } catch { set({ error: "文字连接无法读取，原记录已保留" }); }
        finally { set({ hydrated: true }); }
    })(),
    save: async (value) => {
        writerEndpoint(value.url);
        if (!value.model.trim() || !value.key.trim() || /[\r\n]/.test(value.key)) throw new Error("请填写文字模型和有效 Key");
        await mutateAppState(storageKey, () => ({ version: 1, url: value.url.trim(), model: value.model.trim(), remember: value.remember, ...(value.remember ? { savedKey: value.key } : {}) }));
        set({ ...value, error: "" });
    },
    clear: async () => { await mutateAppState(storageKey, () => ({ version: 1, url: "", model: "", remember: false })); set({ url: "", key: "", model: "", remember: false, error: "" }); },
}));
