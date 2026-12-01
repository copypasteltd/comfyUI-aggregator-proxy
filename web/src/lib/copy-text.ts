export async function copyText(value: string) {
    if (navigator.clipboard?.writeText) { try { await navigator.clipboard.writeText(value); return; } catch { /* Native fallback also supports the published HTTP port. */ } }
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const field = document.createElement("textarea"); field.value = value; field.style.cssText = "position:fixed;left:0;top:0;width:1px;height:1px;opacity:0";
    document.body.append(field);
    try { field.focus(); field.select(); if (!document.execCommand("copy")) throw new Error("复制失败，请手工选择正文"); }
    finally { field.remove(); previous?.focus({ preventScroll: true }); }
}
