import { Component, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Button } from "antd";
import { s } from "@/i18n/studio";

export default class StudioRouteBoundary extends Component<{ children: ReactNode; resetKey: string }, { failed: boolean }> {
    state = { failed: false };
    static getDerivedStateFromError() { return { failed: true }; }
    componentDidUpdate(previous: Readonly<{ children: ReactNode; resetKey: string }>) {
        if (previous.resetKey !== this.props.resetKey && this.state.failed) this.setState({ failed: false });
    }
    render() {
        if (!this.state.failed) return this.props.children;
        return <main className="studio-page"><section className="studio-card" role="alert"><h1>{s("此页面暂时无法打开")}</h1><p>{s("请检查网络后重试。已保存的作品与任务仍保留；刷新前请复制尚未保存的配置。")}</p><div className="studio-actions"><Link className="studio-inline-link" to="/desk">{s("返回灵感中心")}</Link><Button onClick={() => window.location.reload()}>{s("刷新重试")}</Button></div></section></main>;
    }
}
