import { App } from "antd";
import copy from "copy-to-clipboard";
import { useTranslation } from "react-i18next";

export function useCopyText() {
    const { message } = App.useApp();
    const { t } = useTranslation();

    return async (value: string, successText = t("common.copied")) => {
        const copied = await copy(value).catch(() => false);
        if (copied) message.success(successText); else message.warning(t("canvas.sidePanel.copyFailed"));
        return copied;
    };
}
