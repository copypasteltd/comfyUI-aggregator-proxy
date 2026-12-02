import type { KeyboardEvent } from "react";

export function studioTabKeys(event: KeyboardEvent<HTMLElement>) {
    if (event.nativeEvent.isComposing || !["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    const tabs = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]:not(:disabled)'));
    const index = tabs.indexOf((event.target as HTMLElement).closest('button') as HTMLButtonElement);
    if (index < 0 || !tabs.length) return;
    event.preventDefault();
    const next = event.key === "Home" ? 0 : event.key === "End" ? tabs.length - 1 : (index + (event.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
    tabs[next].focus(); tabs[next].click();
    tabs[next].scrollIntoView({ block: "nearest", inline: "nearest" });
}
