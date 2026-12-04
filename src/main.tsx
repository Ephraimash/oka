import React from "react";
import ReactDOM from "react-dom/client";
import { HashRouter } from "react-router-dom";
import App from "./App";
import "./mindex.css";

// Desktop Application Shell Optimizations:
// 1. Prevent default web browser context menu on chrome/UI elements (allow on inputs/textareas)
window.addEventListener("contextmenu", (event) => {
  const target = event.target as HTMLElement | null;
  const isInput =
    target?.tagName === "INPUT" ||
    target?.tagName === "TEXTAREA" ||
    Boolean(target?.isContentEditable);
  if (!isInput) {
    event.preventDefault();
  }
});

// 2. Prevent accidental browser shortcuts (F5, Ctrl+R / Cmd+R reload, Ctrl+P print)
window.addEventListener("keydown", (event) => {
  if (
    event.key === "F5" ||
    ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "r")
  ) {
    event.preventDefault();
  }
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "p") {
    event.preventDefault();
  }
});

// 3. Prevent dragging external files or links from taking over the webview window
window.addEventListener("dragover", (event) => event.preventDefault());
window.addEventListener("drop", (event) => event.preventDefault());

// 4. Prevent Ctrl + wheel zoom from distorting desktop UI scaling
window.addEventListener(
  "wheel",
  (event) => {
    if (event.ctrlKey) {
      event.preventDefault();
    }
  },
  { passive: false },
);

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <HashRouter>
      <App />
    </HashRouter>
  </React.StrictMode>,
);

