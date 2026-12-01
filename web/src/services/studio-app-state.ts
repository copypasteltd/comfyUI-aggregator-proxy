import localforage from "localforage";

const storage = localforage.createInstance({ name: "infinite-canvas", storeName: "app_state", driver: localforage.INDEXEDDB });

export async function readAppState<T>(key: string): Promise<T | null> {
    return storage.getItem<T>(key);
}

// Read the latest value and apply a domain mutation under the same native lock.
// This adds keys to the existing store without changing its layout or journal v5.
export async function mutateAppState<T>(key: string, change: (current: unknown) => T): Promise<T> {
    await storage.ready();
    return new Promise((resolve, reject) => {
        const request = indexedDB.open("infinite-canvas");
        request.onupgradeneeded = () => request.transaction!.abort();
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
            const db = request.result;
            if (!db.objectStoreNames.contains("app_state")) { db.close(); reject(new Error("本机状态结构无法识别，原数据已保留")); return; }
            const tx = db.transaction("app_state", "readwrite"), store = tx.objectStore("app_state");
            let result: T, failure: unknown;
            tx.oncomplete = () => { db.close(); resolve(result); };
            tx.onabort = () => { db.close(); reject(failure || tx.error || new Error("本机操作尚未保存")); };
            const read = store.get(key);
            read.onsuccess = () => {
                try { result = change(read.result); store.put(result, key); }
                catch (error) { failure = error; tx.abort(); }
            };
        };
    });
}
