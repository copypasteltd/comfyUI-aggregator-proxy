import { create } from "zustand";
import { changeProfiles, readProfiles, renameSavedProfile, subscribeProfiles, profileIdentityRemoved, forgetProfileKey, type StudioProfile, type StudioConnections } from "@/services/studio-profiles";
export type { StudioProfile } from "@/services/studio-profiles";
import { nanoid } from "nanoid";
import { AggregatorClient, normalizeOrigin } from "@/services/api/aggregator/client";
import type { Catalog } from "@/services/api/aggregator/types";
import type { IdentityRef } from "@/services/aggregator-journal";
import { catalogChanges, type CatalogChanges } from "@/lib/studio-catalog";
import { connectionDiagnostic, type ConnectionDiagnostic } from "@/lib/studio-diagnostics";

type StudioState = {
    hydrated: boolean;
    profiles: StudioProfile[];
    activeProfileId: string;
    client: AggregatorClient | null;
    localIdentity: IdentityRef | null;
    catalog: Catalog | null;
    loading: boolean;
    error: string;
    catalogChanges: CatalogChanges | null;
    catalogCheckedAt?: number;
    diagnostic?: ConnectionDiagnostic;
    keyRemovals: { identity: IdentityRef; pending: boolean }[];
    hydrate: () => Promise<void>;
    connect: (origin: string, key: string, remember: boolean, name?: string, profileId?: string) => Promise<void>;
    disconnect: () => Promise<void>;
    retryKeyRemoval: (identity: IdentityRef) => Promise<void>;
    refreshCatalog: () => Promise<void>;
    renameProfile: (id: string, name: string, expectedName?: string) => Promise<void>;
    removeProfile: (id: string) => Promise<void>;
    dismissCatalogChanges: () => void;
};
let connectionRevision = 0;
let catalogRevision = 0;
let refreshing: AbortController | undefined;
let connecting: AbortController | undefined;
let hydration: Promise<void> | undefined;
let watching = false, profileRead = 0;
function applyProfiles(snapshot: StudioConnections) {
    const state = useStudioStore.getState(), active = snapshot.profiles.find(profile => profile.id === state.activeProfileId);
    const identity = state.client || state.localIdentity;
    const identityProfileId = state.client ? state.activeProfileId : state.localIdentity?.profileId;
    if (identity && profileIdentityRemoved(state.profiles, snapshot.profiles, identityProfileId, identity)) {
        connecting?.abort(); refreshing?.abort(); ++connectionRevision;
        useStudioStore.setState({ profiles: snapshot.profiles, activeProfileId: snapshot.activeProfileId, client: null, localIdentity: null, catalog: null, loading: false, catalogCheckedAt: undefined, diagnostic: undefined, error: "连接已在其他标签页移除，请重新选择" });
    } else useStudioStore.setState({ profiles: snapshot.profiles, ...(!identity && !state.loading ? { activeProfileId: active ? state.activeProfileId : snapshot.activeProfileId } : {}) });
}
async function syncProfiles() {
    const current = ++profileRead;
    try { const snapshot = await readProfiles(); if (current === profileRead) applyProfiles(snapshot); }
    catch (error) { if (current === profileRead) useStudioStore.setState({ error: error instanceof Error ? error.message : "连接配置读取失败" }); }
}

export const useStudioStore = create<StudioState>((set, get) => ({
    hydrated: false, profiles: [], activeProfileId: "", client: null, localIdentity: null, catalog: null, loading: false, error: "", catalogChanges: null, keyRemovals: [],
    dismissCatalogChanges: () => set({ catalogChanges: null }),
    hydrate: () => {
        hydration ||= (async () => {
            try {
                if (!watching) { watching = true; subscribeProfiles(() => void syncProfiles()); }
                const saved = await readProfiles();
                set({ profiles: saved.profiles, activeProfileId: saved.activeProfileId });
                const active = saved.profiles.find(profile => profile.id === saved.activeProfileId);
                if (active?.savedKey) await get().connect(active.origin, active.savedKey, true, active.name, active.id);
            } catch (error) { if (!(error instanceof DOMException && error.name === "AbortError")) set({ error: error instanceof Error ? error.message : "连接配置读取失败" }); }
            finally { set({ hydrated: true }); }
        })();
        return hydration;
    },
    connect: async (origin, key, remember, name, profileId) => {
        connecting?.abort(); refreshing?.abort();
        const controller = new AbortController(); connecting = controller;
        const revision = ++connectionRevision;
        const selected = get().profiles.find(profile => profile.id === profileId);
        set({ loading: true, error: "", client: null, localIdentity: null, catalog: null, catalogChanges: null, diagnostic: undefined, catalogCheckedAt: undefined });
        try {
            const client = new AggregatorClient(origin, key);
            const existing = get().profiles.find((profile) => profile.origin === client.origin && profile.fingerprint === client.fingerprint);
            const profile: StudioProfile = { id: existing?.id || nanoid(), name: name?.trim() || existing?.name || new URL(client.origin).host, origin: normalizeOrigin(origin), fingerprint: client.fingerprint, ...(remember ? { savedKey: key } : {}) };
            // The original Key unlocks only its verified local copies, not remote API access.
            set({ localIdentity: { profileId: profile.id, origin: client.origin, fingerprint: client.fingerprint } });
            const catalog = await client.catalog(controller.signal);
            controller.signal.throwIfAborted();
            if (revision !== connectionRevision) throw new DOMException("连接操作已停止，输入仍保留", "AbortError");
            const saved = await changeProfiles(latest => {
                if (revision !== connectionRevision) throw new Error("连接操作已停止，输入仍保留");
                const previous = latest.profiles.find(item => item.id === profileId);
                if (selected && (!previous || previous.fingerprint !== selected.fingerprint || previous.origin !== selected.origin)) throw new Error("此连接已在其他标签页修改，请核对后重试");
                const same = latest.profiles.find(item => item.origin === client.origin && item.fingerprint === client.fingerprint);
                const nameEdited = name !== undefined && name.trim() !== selected?.name;
                if (nameEdited && previous && selected && previous.name !== selected.name) throw new Error("此连接已在其他标签页修改，请核对后重试");
                const merged = { ...profile, id: same?.id || profile.id, name: nameEdited ? profile.name : same?.name || profile.name };
                const profiles = latest.profiles.filter(item => item.id !== merged.id).map(item => {
                    if (item.id !== previous?.id) return item;
                    const { savedKey: _oldKey, ...metadata } = item; return metadata;
                });
                return { ...latest, profiles: [...profiles, merged], activeProfileId: merged.id };
            });
            ++profileRead;
            controller.signal.throwIfAborted();
            if (revision !== connectionRevision) throw new DOMException("连接操作已停止，输入仍保留", "AbortError");
            set({ profiles: saved.profiles, activeProfileId: saved.activeProfileId, localIdentity: { profileId: saved.activeProfileId, origin: client.origin, fingerprint: client.fingerprint }, client, catalog, catalogCheckedAt: Date.now() });
        } catch (error) {
            if (revision === connectionRevision && !controller.signal.aborted) set({ error: error instanceof Error ? error.message : "连接失败", diagnostic: connectionDiagnostic(error) });
            throw error;
        } finally { if (revision === connectionRevision) set({ loading: false }); if (connecting === controller) connecting = undefined; }
    },
    disconnect: async () => {
        connecting?.abort(); refreshing?.abort();
        ++connectionRevision;
        const state = get(), identity = state.client ? { profileId: state.activeProfileId, origin: state.client.origin, fingerprint: state.client.fingerprint } : state.localIdentity || undefined;
        set({ client: null, localIdentity: null, catalog: null, loading: false, error: "", catalogChanges: null, diagnostic: undefined, catalogCheckedAt: undefined });
        if (!identity) return;
        if (!get().keyRemovals.some(item => item.identity.profileId === identity.profileId && item.identity.origin === identity.origin && item.identity.fingerprint === identity.fingerprint)) set(state => ({ keyRemovals: [...state.keyRemovals, { identity, pending: false }] }));
        await get().retryKeyRemoval(identity);
    },
    retryKeyRemoval: async (identity) => {
        const item = get().keyRemovals.find(item => item.identity.profileId === identity.profileId && item.identity.origin === identity.origin && item.identity.fingerprint === identity.fingerprint);
        if (!item || item.pending) return;
        const working = { ...item, pending: true };
        set(state => ({ keyRemovals: state.keyRemovals.map(value => value === item ? working : value) }));
        try {
            const saved = await changeProfiles(latest => forgetProfileKey(latest, identity));
            ++profileRead; applyProfiles(saved);
            set(state => ({ keyRemovals: state.keyRemovals.filter(value => value !== working) }));
        } catch {
            set(state => ({ keyRemovals: state.keyRemovals.map(value => value === working ? { ...working, pending: false } : value) }));
        }
    },
    renameProfile: async (id, name, expectedName) => {
        const previous = get().profiles.find(profile => profile.id === id);
        const saved = await changeProfiles(latest => renameSavedProfile(latest, id, name, expectedName ?? previous?.name ?? ""));
        ++profileRead; applyProfiles(saved);
    },
    removeProfile: async (id) => {
        const previous = get().profiles.find(profile => profile.id === id);
        const saved = await changeProfiles(latest => {
            const current = latest.profiles.find(profile => profile.id === id);
            if (!current || !previous || current.name !== previous.name || current.origin !== previous.origin || current.fingerprint !== previous.fingerprint) throw new Error("此连接已在其他标签页修改，请核对后重试");
            return { ...latest, profiles: latest.profiles.filter(profile => profile.id !== id), activeProfileId: latest.activeProfileId === id ? "" : latest.activeProfileId };
        });
        ++profileRead; applyProfiles(saved);
    },
    refreshCatalog: async () => {
        const { client } = get();
        if (!client) return;
        const revision = connectionRevision;
        const requestRevision = ++catalogRevision;
        refreshing?.abort();
        const controller = new AbortController(); refreshing = controller;
        set({ loading: true, error: "" });
        try {
            const catalog = await client.catalog(controller.signal);
            if (revision === connectionRevision && requestRevision === catalogRevision) set({ catalog, catalogChanges: get().catalog ? catalogChanges(get().catalog!, catalog) : null, catalogCheckedAt: Date.now(), diagnostic: undefined });
        } catch (error) { if (revision === connectionRevision && requestRevision === catalogRevision && !controller.signal.aborted) set({ error: error instanceof Error ? error.message : "目录刷新失败", diagnostic: connectionDiagnostic(error) }); }
        finally { if (revision === connectionRevision && requestRevision === catalogRevision) set({ loading: false }); if (refreshing === controller) refreshing = undefined; }
    },
}));
