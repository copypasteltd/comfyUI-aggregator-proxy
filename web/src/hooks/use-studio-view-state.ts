import { type Dispatch, type SetStateAction } from "react";
import { create } from "zustand";
import { useLocation } from "react-router-dom";
import { useStudioStore } from "@/stores/use-studio-store";

const useViews = create<{ values: Record<string, unknown> }>(() => ({ values: {} }));
// Session UI state only, separated by the existing API identity. No selection,
// business document, request body or Key is copied into this map.
export function useStudioViewState<T>(field: string, initial: T): [T, Dispatch<SetStateAction<T>>] {
    const { pathname } = useLocation();
    const identity = useStudioStore(state => (state.client || state.localIdentity)?.fingerprint || "local");
    const key = `${identity}:${pathname}:${field}`;
    const stored = useViews(state => state.values[key]);
    return [stored === undefined ? initial : stored as T, action => useViews.setState(state => {
        const previous = state.values[key] === undefined ? initial : state.values[key] as T;
        const value = typeof action === "function" ? (action as (value: T) => T)(previous) : action;
        return { values: { ...state.values, [key]: value } };
    })];
}
