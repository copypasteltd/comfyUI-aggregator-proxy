import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { readDeskRoute } from "./dsh/desk.js";
import Desk from "./dsh/index.jsx";
import "./desk.css";
import "./dsh/host-theme.css";
import "./dsh/integration.css";

export default function DeskPage() {
    const location = useLocation();
    useEffect(() => readDeskRoute(), [location.pathname, location.search]);
    return <Desk />;
}
