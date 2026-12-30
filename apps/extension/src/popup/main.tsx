import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { detectDefaultExtensionTheme } from "../shared/types.js";
import { Popup } from "./Popup.js";
import "./popup.css";

document.documentElement.setAttribute(
  "data-theme",
  detectDefaultExtensionTheme(),
);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Popup />
  </StrictMode>,
);
