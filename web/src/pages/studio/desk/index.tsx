import { ConfigProvider, theme } from "antd";
import { useThemeStore } from "@/stores/use-theme-store";
import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { readDeskRoute } from "./dsh/desk.js";
import Desk from "./dsh/index.jsx";
import "./desk.css";
import "./dsh/host-theme.css";
import "./dsh/integration.css";

export default function DeskPage() {
    const dark = useThemeStore(state => state.theme) === "dark";
    const location = useLocation();
    useEffect(() => readDeskRoute(), [location.pathname, location.search]);
    return <ConfigProvider getPopupContainer={() => document.querySelector(".md-root") as HTMLElement || document.body} theme={{ algorithm: dark ? theme.darkAlgorithm : theme.defaultAlgorithm, token: { colorPrimary: dark ? "#f9fafb" : "#0f1115", colorText: dark ? "#f9fafb" : "#0f1115", colorBgContainer: dark ? "#2c2c2e" : "#fff", colorBgElevated: dark ? "#2c2c2e" : "#fff", colorPrimaryBg: dark ? "#333" : "#f2f3f4", colorTextLightSolid: dark ? "#0f1115" : "#fff", borderRadius: 12, fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', sans-serif", fontSize: 14 } }}><Desk /></ConfigProvider>;
}
