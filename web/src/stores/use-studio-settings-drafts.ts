import { create } from "zustand";

export type WritingSettings = { url: string; model: string; key: string; remember: boolean };
export type MediaSettings = { origin: string; name: string; key: string; remember: boolean; selected?: string };
type Draft<T> = { base: T; value: T };
type Drafts = { writing?: Draft<WritingSettings>; media?: Draft<MediaSettings> };

// Deliberately memory only. Credentials never enter history, localStorage,
// application documents, backups or diagnostics through this store.
export const useStudioSettingsDrafts = create<Drafts>(() => ({}));
export function updateSettingsDraft<K extends keyof Drafts>(kind: K, value: NonNullable<Drafts[K]>["value"], initial: NonNullable<Drafts[K]>["value"]) {
    useStudioSettingsDrafts.setState(state => {
        const base = state[kind]?.base || initial;
        return { [kind]: JSON.stringify(base) === JSON.stringify(value) ? undefined : { base, value } };
    });
}
export function clearSettingsDraft(kind: keyof Drafts) { useStudioSettingsDrafts.setState({ [kind]: undefined }); }
