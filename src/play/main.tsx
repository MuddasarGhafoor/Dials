import "@/styles.css"
import "@/lib/theme"
import { createRoot } from "react-dom/client"
import { PlayWindow } from "@/play/play-window"

addEventListener("contextmenu", (event) => event.preventDefault())
createRoot(document.getElementById("root")!).render(<PlayWindow />)
