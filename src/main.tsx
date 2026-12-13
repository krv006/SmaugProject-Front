import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { App } from "@/app";
import { initializeLocale } from "@/shared/i18n";
import "./index.css";

async function start() {
  await initializeLocale();
  const root = document.getElementById("root");
  if (!root) throw new Error("Missing application root");

  createRoot(root).render(
    <StrictMode>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </StrictMode>,
  );
}

void start();
