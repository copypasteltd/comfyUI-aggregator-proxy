import { create } from "zustand";

export type WritingSettings = { url: string; model: string; key: string; remember: boolean };
export type MediaSettings = { origin: string; name: string; key: string; remember: boolean; selected?: string };
type Settings = { writing: WritingSettings; media: MediaSettings };
type Draft<T> = { base: T; value: T; revision: number };
type Drafts = { writing?: Draft<WritingSettings>; media?: Draft<MediaSettings>; mediaScope?: string; mediaSelection: number; mediaByProfile: Record<string, Draft<MediaSettings>>; pending: { writing: boolean; media: boolean } };
let revision = 0;

// Deliberately memory only. Credentials never enter history, localStorage,
// application documents, backups or diagnostics through this store.
export const useStudioSettingsDrafts = create<Drafts>(() => ({ mediaByProfile: {}, mediaSelection: 0, pending: { writing: false, media: false } }));
export function updateSettingsDraft<K extends keyof Settings>(kind: K, value: Settings[K], initial: Settings[K]) {
    useStudioSettingsDrafts.setState(state => {
        const base = state[kind]?.base || initial;
        const draft = !state.pending[kind] && JSON.stringify(base) === JSON.stringify(value) ? undefined : { base, value, revision: ++revision };
        if (kind === "writing") return { writing: draft as Draft<WritingSettings> | undefined };
        const mediaByProfile = { ...state.mediaByProfile }, scope = state.mediaScope || "new";
        if (draft) mediaByProfile[scope] = draft as Draft<MediaSettings>; else delete mediaByProfile[scope];
        return { media: draft as Draft<MediaSettings> | undefined, mediaByProfile };
    });
}
export function selectMediaDraft(scope: string) {
    useStudioSettingsDrafts.setState(state => ({ mediaScope: scope, mediaSelection: state.mediaSelection + 1, media: state.mediaByProfile[scope] }));
}
export function reviewMediaDraft(scope: string, base: MediaSettings) {
    useStudioSettingsDrafts.setState(state => {
        const current = state.mediaByProfile[scope]; if (!current || state.pending.media) return {};
        const draft = { ...current, base, revision: ++revision };
        return { mediaByProfile: { ...state.mediaByProfile, [scope]: draft }, ...(state.mediaScope === scope ? { media: draft } : {}) };
    });
}
export function clearSettingsDraft(kind: keyof Settings) {
    useStudioSettingsDrafts.setState(state => {
        if (state.pending[kind]) return {};
        if (kind === "writing") return { writing: undefined };
        const mediaByProfile = { ...state.mediaByProfile }; delete mediaByProfile[state.mediaScope || "new"];
        return { media: undefined, mediaByProfile };
    });
}
export function discardMediaDraft(scope: string) {
    useStudioSettingsDrafts.setState(state => {
        if (state.pending.media) return {};
        const mediaByProfile = { ...state.mediaByProfile }; delete mediaByProfile[scope];
        return { mediaByProfile, ...(state.mediaScope === scope ? { media: undefined } : {}) };
    });
}
// Only the submitted revision can be cleared by an asynchronous save. A later
// edit is rebased on the committed profile and remains in session memory.
export function beginSettingsSave(kind: keyof Settings) {
    const state = useStudioSettingsDrafts.getState();
    if (state.pending[kind]) return undefined;
    const token = { kind, scope: state.mediaScope || "new", revision: state[kind]?.revision, selection: state.mediaSelection };
    useStudioSettingsDrafts.setState({ pending: { ...state.pending, [kind]: true } });
    return token;
}
export function mediaSaveStillSelected(token: NonNullable<ReturnType<typeof beginSettingsSave>>) {
    const state = useStudioSettingsDrafts.getState();
    return token.kind === "media" && state.mediaSelection === token.selection && (state.mediaScope || "new") === token.scope;
}
export function finishSettingsSave(token: NonNullable<ReturnType<typeof beginSettingsSave>>, saved?: WritingSettings | MediaSettings, preserveUncommitted = false) {
    useStudioSettingsDrafts.setState(state => {
        const pending = { ...state.pending, [token.kind]: false };
        if (!saved) return { pending };
        if (token.kind === "writing") {
            const current = state.writing;
            return { pending, writing: !current || current.revision === token.revision ? undefined : { ...current, base: saved as WritingSettings } };
        }
        const mediaByProfile = { ...state.mediaByProfile }, current = mediaByProfile[token.scope];
        if (!current || current.revision === token.revision && (!preserveUncommitted || JSON.stringify(current.value) === JSON.stringify(saved))) delete mediaByProfile[token.scope];
        else mediaByProfile[token.scope] = { ...current, base: saved as MediaSettings };
        return { pending, mediaByProfile, media: (state.mediaScope || "new") === token.scope ? mediaByProfile[token.scope] : state.media };
    });
}
