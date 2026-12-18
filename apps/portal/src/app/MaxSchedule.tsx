import type { Root } from "react-dom/client"
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom"
import { initRuntime } from "@portal/shared-platform"
import { RuntimeSdkProvider } from "@portal/runtime"
import { SchedulePage, SchedulePlaceholder } from "@portal/modules-schedule"
import { AppRoot } from "@portal/shared-ui"
import {
  ApiProvider,
  QueryProvider,
  RuntimeProvider,
  ThemeProvider,
} from "./providers"
import NuqsProvider from "./providers/NuqsProvider"
import { dotLottieWasmUrl } from "@portal/shared-assets"
import { setWasmUrl } from "@lottiefiles/dotlottie-react"

type Session = { token: string; user_id: string; expires_in: number }
async function launch(): Promise<Session> {
  const params = new URLSearchParams(location.hash.slice(1))
  const telegram = import.meta.env.VITE_MAX_ONLY === "1" ? undefined : params.get("tgWebAppData") || (window as any).Telegram?.WebApp?.initData
  const platform = telegram ? "telegram" : "max"
  const app = (window as any).WebApp
  const init =
    telegram ||
    app?.initData ||
    app?.initDataManager?.initData ||
    new URLSearchParams(location.hash.slice(1)).get("WebAppData")
  if (!init) throw new Error("Open in MAX")
  const hash = new URLSearchParams(init).get("hash")
  if (!hash) throw new Error("Missing signature")
  const key = `${platform}-schedule-session`
  try {
    const saved = JSON.parse(sessionStorage.getItem(key) || "null")
    if (saved?.hash === hash && saved.until > Date.now()) {
      return { ...saved, expires_in: (saved.until - Date.now()) / 1000 }
    }
    sessionStorage.removeItem(key)
  } catch {
    /* WebViews can disable storage. */
  }
  const response = await fetch("/api/v1/launch", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ platform, init_data: init }),
    cache: "no-store",
    redirect: "error",
  })
  if (!response.ok) throw new Error("Launch rejected")
  const session: Session = await response.json()
  try {
    sessionStorage.setItem(
      key,
      JSON.stringify({
        ...session,
        hash,
        until: Date.now() + session.expires_in * 1000,
      })
    )
  } catch {
    /* In-memory session */
  }
  return session
}

export async function start(root: Root) {
  document.title = "Расписание ОГУ"
  const locked = () => {
    document.getElementById("global-loader")?.remove()
    root.render(
      <main
        style={{
          maxWidth: 420,
          margin: "20vh auto",
          padding: "0 24px",
          textAlign: "center",
          fontFamily: "system-ui",
        }}
      >
        <h1 style={{ fontSize: 24 }}>Расписание ОГУ</h1>
        <p style={{ lineHeight: 1.55 }}>
          Откройте расписание из бота в MAX{import.meta.env.VITE_MAX_ONLY === "1" ? "" : " или Telegram"}. Если приложение уже открыто,
          закройте его и запустите снова.
        </p>
      </main>
    )
  }
  try {
    const session = await launch()
    await initRuntime()
    setWasmUrl(dotLottieWasmUrl)
    window.setTimeout(locked, session.expires_in * 1000)
    document.getElementById("global-loader")?.remove()
    root.render(
      <BrowserRouter>
        <NuqsProvider>
          <QueryProvider>
            <RuntimeProvider>
              <ApiProvider>
                <ThemeProvider>
                  <AppRoot>
                    <RuntimeSdkProvider scheduleSession={session}>
                      <Routes>
                        <Route
                          path="/schedule"
                          element={<SchedulePlaceholder />}
                        />
                        <Route
                          path="/schedule/:type/:id/:view"
                          element={<SchedulePage />}
                        />
                        <Route
                          path="*"
                          element={<Navigate to="/schedule" replace />}
                        />
                      </Routes>
                    </RuntimeSdkProvider>
                  </AppRoot>
                </ThemeProvider>
              </ApiProvider>
            </RuntimeProvider>
          </QueryProvider>
        </NuqsProvider>
      </BrowserRouter>
    )
  } catch {
    locked()
  }
}
