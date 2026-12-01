import { create } from "zustand";
import localforage from "localforage";
import { nanoid } from "nanoid";
import { AggregatorClient, normalizeOrigin } from "@/services/api/aggregator/client";
import type { Catalog } from "@/services/api/aggregator/types";
import type { IdentityRef } from "@/services/aggregator-journal";
import { catalogChanges, type CatalogChanges } from "@/lib/studio-catalog";
import { connectionDiagnostic, type ConnectionDiagnostic } from "@/lib/studio-diagnostics";

export type StudioProfile = { id: string; name: string; origin: string; fingerprint: string; savedKey?: string };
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
    hydrate: () => Promise<void>;
    connect: (origin: string, key: string, remember: boolean, name?: string, profileId?: string) => Promise<void>;
    disconnect: () => Promise<void>;
    refreshCatalog: () => Promise<void>;
    renameProfile: (id: string, name: string) => Promise<void>;
    removeProfile: (id: string) => Promise<void>;
    dismissCatalogChanges: () => void;
};
const storage = localforage.createInstance({ name: "comfy-aggregator-studio", storeName: "profiles", driver: localforage.INDEXEDDB });
let connectionRevision = 0;
let catalogRevision = 0;
let refreshing: AbortController | undefined;
let hydration: Promise<void> | undefined;
const saveProfiles = (profiles: StudioProfile[], activeProfileId: string) => storage.setItem("connections", { version: 1, profiles, activeProfileId });

export const useStudioStore = create<StudioState>((set, get) => ({
    hydrated: false, profiles: [], activeProfileId: "", client: null, localIdentity: null, catalog: null, loading: false, error: "", catalogChanges: null,
    dismissCatalogChanges: () => set({ catalogChanges: null }),
    hydrate: () => {
        hydration ||= (async () => {
            try {
                const saved = await storage.getItem<{ version: number; profiles: StudioProfile[]; activeProfileId: string }>("connections");
                if (saved) {
                    if (saved.version !== 1 || !Array.isArray(saved.profiles) || !saved.profiles.every((profile) => typeof profile.id === "string" && typeof profile.origin === "string" && typeof profile.fingerprint === "string" && (!profile.savedKey || typeof profile.savedKey === "string"))) throw new Error("连接配置版本不受支持，原数据已保留");
                    set({ profiles: saved.profiles, activeProfileId: saved.activeProfileId });
                    const active = saved.profiles.find((profile) => profile.id === saved.activeProfileId);
                    if (active?.savedKey) await get().connect(active.origin, active.savedKey, true, active.name, active.id);
                }
            } catch (error) { set({ error: error instanceof Error ? error.message : "连接配置读取失败" }); }
            finally { set({ hydrated: true }); }
        })();
        return hydration;
    },
    connect: async (origin, key, remember, name, profileId) => {
        refreshing?.abort();
        const revision = ++connectionRevision;
        set({ loading: true, error: "", client: null, localIdentity: null, catalog: null, catalogChanges: null, diagnostic: undefined, catalogCheckedAt: undefined });
        try {
            const client = new AggregatorClient(origin, key);
            const existing = get().profiles.find((profile) => profile.origin === client.origin && profile.fingerprint === client.fingerprint);
            const profile: StudioProfile = { id: existing?.id || nanoid(), name: name?.trim() || existing?.name || new URL(client.origin).host, origin: normalizeOrigin(origin), fingerprint: client.fingerprint, ...(remember ? { savedKey: key } : {}) };
            // The original Key unlocks only its verified local copies, not remote API access.
            set({ localIdentity: { profileId: profile.id, origin: client.origin, fingerprint: client.fingerprint } });
            const catalog = await client.catalog();
            if (revision !== connectionRevision) return;
            const previous = get().profiles.find((profile) => profile.id === profileId);
            const profiles = [...get().profiles.filter((item) => item.id !== profile.id).map((item) => {
                if (item.id !== previous?.id) return item;
                const { savedKey: _oldKey, ...metadata } = item;
                return metadata;
            }), profile];
            await saveProfiles(profiles, profile.id);
            if (revision === connectionRevision) set({ profiles, activeProfileId: profile.id, client, catalog, catalogCheckedAt: Date.now() });
        } catch (error) {
            if (revision === connectionRevision) set({ error: error instanceof Error ? error.message : "连接失败", diagnostic: connectionDiagnostic(error) });
            throw error;
        } finally { if (revision === connectionRevision) set({ loading: false }); }
    },
    disconnect: async () => {
        refreshing?.abort();
        ++connectionRevision;
        const profiles = get().profiles.map(({ savedKey: _key, ...profile }) => profile.id === get().activeProfileId ? profile : { ...profile, ...( _key ? { savedKey: _key } : {}) });
        set({ client: null, localIdentity: null, catalog: null, loading: false, error: "", profiles, catalogChanges: null, diagnostic: undefined, catalogCheckedAt: undefined });
        await saveProfiles(profiles, get().activeProfileId);
    },
    renameProfile: async (id, name) => {
        const profiles = get().profiles.map((profile) => profile.id === id ? { ...profile, name: name.trim() || new URL(profile.origin).host } : profile);
        await saveProfiles(profiles, get().activeProfileId); set({ profiles });
    },
    removeProfile: async (id) => {
        if (get().activeProfileId === id) await get().disconnect();
        const profiles = get().profiles.filter((profile) => profile.id !== id), activeProfileId = get().activeProfileId === id ? "" : get().activeProfileId;
        await saveProfiles(profiles, activeProfileId); set({ profiles, activeProfileId });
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
