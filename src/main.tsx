import { ThemeProvider } from "next-themes";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { HashRouter } from "react-router-dom";
import { App } from "@/App";
import { GroupsDataProvider } from "@/components";
import "@/i18n";
import "@/index.css";

const container = document.getElementById("root");

if (!container) {
  throw new Error("Root element #root not found");
}

createRoot(container).render(
  <StrictMode>
    <ThemeProvider attribute='class' defaultTheme='dark' enableSystem={false}>
      <GroupsDataProvider>
        <HashRouter>
          <App />
        </HashRouter>
      </GroupsDataProvider>
    </ThemeProvider>
  </StrictMode>,
);
