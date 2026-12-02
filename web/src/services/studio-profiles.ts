import localforage from "localforage";

export type StudioProfile = { id: string; name: string; origin: string; fingerprint: string; savedKey?: string };
export type StudioConnections = { version: 1; profiles: StudioProfile[]; activeProfileId: string };
export function forgetProfileKey(latest: StudioConnections, identity?: { profileId?: string; origin: string; fingerprint: string }) {
    return { ...latest, profiles: latest.profiles.map(profile => {
        if (!identity || profile.id !== identity.profileId || profile.origin !== identity.origin || profile.fingerprint !== identity.fingerprint) return profile;
        const { savedKey: _key, ...metadata } = profile; return metadata;
    }) };
}
export function profileIdentityRemoved(previous: StudioProfile[], next: StudioProfile[], id: string | undefined, identity: Pick<StudioProfile, "origin" | "fingerprint">) {
    const matches = (profile: StudioProfile) => profile.id === id && profile.origin === identity.origin && profile.fingerprint === identity.fingerprint;
    return previous.some(matches) && !next.some(matches);
}
const storage = localforage.createInstance({ name: "comfy-aggregator-studio", storeName: "profiles", driver: localforage.INDEXEDDB });
const listeners = new Set<() => void>();
let channel: BroadcastChannel | undefined;
function openChannel() { if (!channel && globalThis.BroadcastChannel && listeners.size) { channel = new BroadcastChannel("comfy-studio-profiles"); channel.onmessage = () => listeners.forEach(listener => listener()); } }
globalThis.addEventListener?.("pagehide", () => { channel?.close(); channel = undefined; });
globalThis.addEventListener?.("pageshow", () => { openChannel(); listeners.forEach(listener => listener()); });
globalThis.addEventListener?.("focus", () => listeners.forEach(listener => listener()));
export function subscribeProfiles(listener: () => void) { listeners.add(listener); openChannel(); return () => { listeners.delete(listener); if (!listeners.size) { channel?.close(); channel = undefined; } }; }
export function profileSnapshot(value: unknown): StudioConnections {
    if (value === null || value === undefined) return { version: 1, profiles: [], activeProfileId: "" };
    const record = value as StudioConnections;
    if (record.version !== 1 || typeof record.activeProfileId !== "string" || !Array.isArray(record.profiles) || !record.profiles.every(profile => typeof profile.id === "string" && typeof profile.name === "string" && typeof profile.origin === "string" && typeof profile.fingerprint === "string" && (profile.savedKey === undefined || typeof profile.savedKey === "string")) || new Set(record.profiles.map(profile => profile.id)).size !== record.profiles.length) throw new Error("连接配置版本不受支持，原数据已保留");
    return record;
}
export async function readProfiles() { return profileSnapshot(await storage.getItem("connections")); }
// The same v1 record and existing object store are retained. No credentials are
// broadcast: other tabs reread their own origin's committed record.
export async function changeProfiles(change: (latest: StudioConnections) => StudioConnections) {
    await storage.ready();
    const saved = await new Promise<StudioConnections>((resolve, reject) => {
        const request = indexedDB.open("comfy-aggregator-studio");
        request.onupgradeneeded = () => request.transaction!.abort(); request.onerror = () => reject(request.error);
        request.onsuccess = () => {
            const db = request.result;
            if (!db.objectStoreNames.contains("profiles")) { db.close(); reject(new Error("连接配置版本不受支持，原数据已保留")); return; }
            const tx = db.transaction("profiles", "readwrite"), store = tx.objectStore("profiles"); let result: StudioConnections, failure: unknown;
            tx.oncomplete = () => { db.close(); resolve(result); }; tx.onabort = () => { db.close(); reject(failure || tx.error || new Error("连接配置尚未保存，请重试")); };
            const read = store.get("connections");
            read.onsuccess = () => { try { result = profileSnapshot(change(profileSnapshot(read.result))); store.put(result, "connections"); } catch (error) { failure = error; tx.abort(); } };
        };
    });
    channel?.postMessage({ version: 1 }); return saved;
}
export function renameSavedProfile(latest: StudioConnections, id: string, name: string, expectedName: string) {
    const profile = latest.profiles.find(profile => profile.id === id);
    if (!profile || profile.name !== expectedName) throw new Error("此连接已在其他标签页修改，请核对后重试");
    return { ...latest, profiles: latest.profiles.map(profile => profile.id === id ? { ...profile, name: name.trim() || new URL(profile.origin).host } : profile) };
}
