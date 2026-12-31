import "@fontsource-variable/inter/index.css";
import "@fontsource-variable/jetbrains-mono/index.css";
import { createRoot } from "react-dom/client";
import "./ui/style.css";
import { Shift } from "./ui/Shift.tsx";

createRoot(document.getElementById("root")!).render(<Shift />);
