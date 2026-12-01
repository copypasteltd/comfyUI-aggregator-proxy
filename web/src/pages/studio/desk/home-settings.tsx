import { Button, Drawer, Radio } from "antd";
import { useStudioTranslation } from "@/i18n/studio";
import { useDeskStore } from "@/stores/use-desk-store";
import { DeskText } from "./fields";
import { useDeskUi, useDeskFocusReturn } from "./use-desk-ui";
import { updateDesk } from "./actions";

export function CustomizeHome() {
    const { s } = useStudioTranslation(), home = useDeskStore(state => state.data.home), open = useDeskUi(state => state.customize);
    useDeskFocusReturn(open);
    return <Drawer getContainer={() => document.querySelector(".md-root") as HTMLElement || document.body} className="desk-drawer" title={s("自定义首页")} open={open} onClose={() => useDeskUi.setState({ customize: false })}><div className="studio-form">
        <DeskText scopeId="home" fieldId="title" label="首页标题" value={home.title} />
        <DeskText scopeId="home" fieldId="subtitle" label="首页简介" value={home.subtitle} multiline />
        <Radio.Group value={home.view} onChange={event => void updateDesk(current => ({ ...current, home: { ...current.home, view: event.target.value } }))} options={[{ value: "scatter", label: s("散落") }, { value: "feed", label: s("信息流") }]} />
        <Button onClick={() => void updateDesk(current => ({ ...current, home: { ...current.home, title: "", subtitle: "", view: "scatter" } }))}>{s("重置布局")}</Button>
    </div></Drawer>;
}
