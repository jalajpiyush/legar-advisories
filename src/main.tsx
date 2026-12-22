import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { AuthProvider } from "./contexts/AuthContext";

import { AccessPage } from "./pages/AccessPage";
const route = location.pathname.replace(/\/+$/, "");
const access = ["/login", "/signup", "/get-started"].includes(route);
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <AuthProvider>
      {access ? <AccessPage signup={route !== "/login"} /> : <App />}
    </AuthProvider>
  </StrictMode>,
);
