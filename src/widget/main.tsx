import "@/styles.css"
import "@/lib/theme"
import { createRoot } from "react-dom/client"
import { Widget } from "@/widget/widget"

addEventListener("contextmenu", (event) => event.preventDefault())
createRoot(document.getElementById("root")!).render(<Widget />)
