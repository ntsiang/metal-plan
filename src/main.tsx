import "@fontsource-variable/inter/index.css";
import "@fontsource-variable/jetbrains-mono/index.css";
import { lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import "./ui/style.css";
import { Shift } from "./ui/Shift.tsx";

const Archive = lazy(() => import("./archive/Archive.tsx"));
const query = new URLSearchParams(location.search);
createRoot(document.getElementById("root")!).render(
  query.has("archive") || query.has("lab") ? (
    <Suspense fallback={<p>Loading earlier experiments…</p>}>
      <Archive />
    </Suspense>
  ) : (
    <Shift />
  ),
);
