import { useEffect, useLayoutEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { useStudioStore } from "@/stores/use-studio-store";
import { useStudioSettingsDrafts } from "@/stores/use-studio-settings-drafts";
import { setDesk } from "@/pages/studio/desk/dsh/desk.js";
import { studioRouteLabel } from "@/lib/studio-route-label";
import { s, useStudioTranslation } from "@/i18n/studio";

const positions = new Map<string, { main: number; inner: number }>();
export function useStudioNavigation() {
    const location = useLocation();
    const { locale } = useStudioTranslation();
    const previousPath = useRef(location.pathname);
    const identity = useStudioStore(state => (state.client || state.localIdentity)?.fingerprint || "local");
    const dirty = useStudioSettingsDrafts(state => Boolean(state.writing || Object.keys(state.mediaByProfile).length || state.pending.writing || state.pending.media));
    useEffect(() => {
        if (!dirty) return;
        const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
        window.addEventListener("beforeunload", warn);
        return () => window.removeEventListener("beforeunload", warn);
    }, [dirty]);
    useEffect(() => { document.title = `${studioRouteLabel(location.pathname, location.search)} · ${s("创作工作台")}`; }, [location.pathname, location.search, locale]);
    useLayoutEffect(() => {
        if (previousPath.current === location.pathname) return;
        previousPath.current = location.pathname;
        setDesk({ settingsOpen: false, modelPickOpen: false });
        const previousFocus = document.activeElement;
        const frame = requestAnimationFrame(() => {
            if (document.activeElement === previousFocus || document.activeElement === document.body) document.getElementById("studio-content")?.focus({ preventScroll: true });
        });
        return () => cancelAnimationFrame(frame);
    }, [location.pathname]);
    useLayoutEffect(() => {
        const element = document.getElementById("studio-content");
        if (!element) return;
        const key = `${identity}:${location.pathname}${location.search}`;
        const saved = positions.get(key) || { main: 0, inner: 0 };
        let restoring = true, frame = 0;
        const inner = () => element.querySelector<HTMLElement>("[data-studio-scroll],.studio-projects-content,.md-content > .md-page");
        const remember = () => { if (!restoring) positions.set(key, { main: element.scrollTop, inner: inner()?.scrollTop || 0 }); };
        const restore = () => {
            if (!restoring || element.querySelector(".studio-route-loading")) return;
            const nested = inner();
            element.scrollTop = saved.main;
            if (nested) nested.scrollTop = saved.inner;
            if (element.scrollTop === saved.main && (!saved.inner || nested?.scrollTop === saved.inner)) {
                restoring = false; observer.disconnect(); resize.disconnect();
            }
        };
        const schedule = () => { if (element.firstElementChild) resize.observe(element.firstElementChild); cancelAnimationFrame(frame); frame = requestAnimationFrame(restore); };
        const observer = new MutationObserver(schedule), resize = new ResizeObserver(schedule);
        observer.observe(element, { childList: true, subtree: true });
        if (element.firstElementChild) resize.observe(element.firstElementChild);
        const interact = () => { restoring = false; observer.disconnect(); resize.disconnect(); remember(); };
        element.scrollTop = 0;
        element.addEventListener("scroll", remember, true);
        for (const event of ["wheel", "pointerdown", "touchstart", "keydown"]) element.addEventListener(event, interact, { passive: true });
        schedule();
        return () => {
            cancelAnimationFrame(frame); observer.disconnect(); resize.disconnect();
            element.removeEventListener("scroll", remember, true);
            for (const event of ["wheel", "pointerdown", "touchstart", "keydown"]) element.removeEventListener(event, interact);
        };
    }, [identity, location.pathname, location.search]);
}
