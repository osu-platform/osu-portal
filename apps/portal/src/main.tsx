/**
 * Application Entry Point
 *
 * Initializes the runtime, updater, and renders the application
 */

import React from "react"
import ReactDOM from "react-dom/client"
import { initRuntime } from "@portal/shared-platform"
import { bootstrapApp } from "@portal/runtime"
import { App } from "./app/App"
import "./app/styles/globals.css"

const root = ReactDOM.createRoot(document.getElementById("root")!)
if (import.meta.env.VITE_MAX_SCHEDULE === "1") {
  import("./app/MaxSchedule").then(({ start }) => start(root))
} else {
  initRuntime().then(() => bootstrapApp())
  root.render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  )
}
