import equal from "fast-deep-equal";
import type { DeskDocument } from "@/services/desk-types";

const collections = ["ideas", "styles", "rules", "metrics", "accounts"] as const;
type Collection = typeof collections[number];
type Row = DeskDocument[Collection][number];
export function deskUndoBaseline(current: DeskDocument, known: DeskDocument) {
    // IDB get() already produced an isolated object. Reuse the immutable UI
    // preimage only after checking equality; stale/foreign writes get a copy.
    return equal(current, known) ? known : structuredClone(current);
}
export type DeskUndo = { rows: { collection: Collection; id: string; before?: Row; after?: Row }[]; orders: { collection: Collection; before: string[]; after: string[] }[]; files: { id: string; before?: DeskDocument["files"][string]; after?: DeskDocument["files"][string] }[]; home: { field: keyof DeskDocument["home"]; before: unknown; after: unknown }[] };
export function createDeskUndo(before: DeskDocument, after: DeskDocument): DeskUndo {
    const change: DeskUndo = { rows: [], orders: [], files: [], home: [] };
    for (const collection of collections) {
        const previous = new Map<string, Row>(before[collection].map(item => [item.id, item])), next = new Map<string, Row>(after[collection].map(item => [item.id, item]));
        for (const id of new Set([...previous.keys(), ...next.keys()])) if (!equal(previous.get(id), next.get(id))) change.rows.push({ collection, id, before: structuredClone(previous.get(id)), after: structuredClone(next.get(id)) });
        const left = [...previous.keys()], right = [...next.keys()];
        if (!equal(left, right)) change.orders.push({ collection, before: left, after: right });
    }
    for (const id of new Set([...Object.keys(before.files), ...Object.keys(after.files)])) if (!equal(before.files[id], after.files[id])) change.files.push({ id, before: structuredClone(before.files[id]), after: structuredClone(after.files[id]) });
    for (const field of Object.keys(before.home) as (keyof DeskDocument["home"])[]) if (!equal(before.home[field], after.home[field])) change.home.push({ field, before: structuredClone(before.home[field]), after: structuredClone(after.home[field]) });
    return change;
}
export function undoDeskChange(data: DeskDocument, change: DeskUndo) {
    const conflict = () => { throw new Error("其他操作已改变内容，请重新核对后再撤销"); };
    for (const row of change.rows) if (!equal(data[row.collection].find(item => item.id === row.id), row.after)) conflict();
    for (const file of change.files) if (!equal(data.files[file.id], file.after)) conflict();
    for (const entry of change.home) if (!equal(data.home[entry.field], entry.after)) conflict();
    for (const order of change.orders) {
        const known = new Set(order.after), current = data[order.collection].filter(item => known.has(item.id)).map(item => item.id);
        if (!equal(current, order.after)) conflict();
    }
    for (const collection of collections) {
        const rows = new Map<string, Row>(data[collection].map(item => [item.id, item]));
        for (const row of change.rows.filter(item => item.collection === collection)) { if (row.before) rows.set(row.id, row.before); else rows.delete(row.id); }
        const order = change.orders.find(item => item.collection === collection)?.before || data[collection].map(item => item.id);
        const orderedIds = new Set(order);
        const sorted = [...order.filter(id => rows.has(id)).map(id => rows.get(id)!), ...[...rows].filter(([id]) => !orderedIds.has(id)).map(([, row]) => row)];
        (data as unknown as Record<string, unknown>)[collection] = sorted;
    }
    for (const file of change.files) { if (file.before) data.files[file.id] = file.before; else delete data.files[file.id]; }
    for (const entry of change.home) (data.home as unknown as Record<string, unknown>)[entry.field] = entry.before;
    return data;
}

export function shareDeskDocument(previous: DeskDocument, next: DeskDocument): DeskDocument {
    const result = { ...next };
    for (const collection of collections) {
        const old = new Map<string, Row>(previous[collection].map(item => [item.id, item]));
        const rows = next[collection].map(item => equal(old.get(item.id), item) ? old.get(item.id)! : item);
        (result as unknown as Record<string, unknown>)[collection] = rows.length === previous[collection].length && rows.every((item, index) => item === previous[collection][index]) ? previous[collection] : rows;
    }
    result.files = Object.fromEntries(Object.entries(next.files).map(([id, file]) => [id, equal(previous.files[id], file) ? previous.files[id] : file]));
    if (equal(Object.keys(previous.files), Object.keys(result.files)) && Object.keys(result.files).every(id => result.files[id] === previous.files[id])) result.files = previous.files;
    if (equal(previous.home, next.home)) result.home = previous.home;
    return result;
}
