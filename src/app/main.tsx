import "@/styles.css"
import "@/lib/theme"
import { createRoot } from "react-dom/client"
import { App } from "@/app/app"

addEventListener("contextmenu", (event) => event.preventDefault())
createRoot(document.getElementById("root")!).render(<App />)
