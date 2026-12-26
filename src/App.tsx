import { useEffect, useState } from 'react'
import {
  BookOpenText,
  Bookmark,
  Building2,
  LayoutDashboard,
  Menu,
  Moon,
  Radar,
  Sun,
  Table2,
  X,
} from 'lucide-react'
import { byId, meta, permits } from './lib/data'
import { pageUrl, useLocalStorage, useRoute, type Route } from './lib/hooks'
import Dashboard from './pages/Dashboard'
import Explorer from './pages/Explorer'
import Companies from './pages/Companies'
import Saved from './pages/Saved'
import Method from './pages/Method'
import ProjectDrawer from './components/ProjectDrawer'

const NAV: { page: Route['page']; label: string; icon: typeof LayoutDashboard }[] = [
  { page: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { page: 'explorer', label: 'Explorer', icon: Table2 },
  { page: 'companies', label: 'Companies', icon: Building2 },
  { page: 'saved', label: 'Saved', icon: Bookmark },
  { page: 'method', label: 'Data & Scoring', icon: BookOpenText },
]

export interface AppCtx {
  saved: string[]
  toggleSave: (id: string) => void
  open: (id: string) => void
  go: (r: Route) => void
}

export default function App() {
  const [route, go] = useRoute()
  const [saved, setSaved] = useLocalStorage<string[]>('bs-saved', [])
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'))
  const [menu, setMenu] = useState(false)

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
    try {
      localStorage.setItem('bs-theme', dark ? 'dark' : 'light')
    } catch {
      /* ignore */
    }
  }, [dark])

  useEffect(() => {
    setMenu(false)
    window.scrollTo({ top: 0 })
  }, [route.page])

  // each page gets its own browser-tab title, so shared links and history are easy to tell apart
  const project = route.project ? byId.get(route.project) : undefined
  useEffect(() => {
    const page = NAV.find((n) => n.page === route.page)?.label
    document.title = project ? `${project.address} · BuildSignal` : route.page === 'dashboard' ? 'BuildSignal · Construction Intelligence' : `${page} · BuildSignal`
  }, [route.page, project])

  const ctx: AppCtx = {
    saved,
    toggleSave: (id) => setSaved((s) => (s.includes(id) ? s.filter((x) => x !== id) : [id, ...s])),
    open: (id) => go({ ...route, project: id }),
    go,
  }

  const sidebar = (
    <div className="flex h-full flex-col">
      <a href={pageUrl('dashboard')} className="flex items-center gap-2.5 px-5 pt-6 pb-8">
        <div className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-accent to-accent-2 text-white shadow-lg shadow-cyan-500/20">
          <Radar size={19} strokeWidth={2.4} />
        </div>
        <div>
          <div className="text-[15px] font-semibold tracking-tight">BuildSignal</div>
          <div className="text-[11px] text-ink-3">Construction intelligence</div>
        </div>
      </a>
      <nav className="flex flex-col gap-1 px-3">
        {NAV.map(({ page, label, icon: Icon }) => {
          const active = route.page === page
          return (
            <a
              key={page}
              href={pageUrl(page)}
              className={`group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                active ? 'bg-accent/10 text-ink' : 'text-ink-2 hover:bg-panel-2 hover:text-ink'
              }`}
            >
              {active && <span className="absolute inset-y-2 left-0 w-[3px] rounded-full bg-accent" />}
              <Icon size={18} className={active ? 'text-accent' : 'text-ink-3 group-hover:text-ink-2'} />
              {label}
              {page === 'saved' && saved.length > 0 && (
                <span className="ml-auto rounded-full bg-accent/15 px-2 py-0.5 text-[11px] font-semibold text-accent">{saved.length}</span>
              )}
            </a>
          )
        })}
      </nav>
      <div className="mt-auto space-y-3 p-4">
        <div className="rounded-xl border border-line bg-panel-2 p-3.5 text-xs leading-relaxed text-ink-3">
          <div className="mb-1 flex items-center gap-1.5 font-semibold text-ink-2">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
            </span>
            Public data snapshot
          </div>
          {permits.length} permits from Chicago &amp; NYC open data, extracted {meta.extractedOn}. Not a live feed.
        </div>
        <button
          onClick={() => setDark((d) => !d)}
          className="flex w-full items-center justify-between rounded-lg border border-line px-3 py-2 text-sm text-ink-2 transition hover:text-ink"
        >
          <span className="flex items-center gap-2">
            {dark ? <Moon size={15} /> : <Sun size={15} />}
            {dark ? 'Dark' : 'Light'} theme
          </span>
          <span className={`relative h-5 w-9 rounded-full transition ${dark ? 'bg-accent' : 'bg-line'}`}>
            <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${dark ? 'left-[18px]' : 'left-0.5'}`} />
          </span>
        </button>
      </div>
    </div>
  )

  return (
    <div className="glow min-h-screen">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-line bg-panel/80 backdrop-blur-xl lg:block">{sidebar}</aside>

      {/* mobile header */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-panel/85 px-4 py-3 backdrop-blur-xl lg:hidden">
        <a href={pageUrl('dashboard')} className="flex items-center gap-2 font-semibold">
          <div className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-accent to-accent-2 text-white">
            <Radar size={17} />
          </div>
          BuildSignal
        </a>
        <button onClick={() => setMenu(true)} className="rounded-lg p-2 text-ink-2 hover:bg-panel-2" aria-label="Open menu">
          <Menu size={20} />
        </button>
      </header>
      {menu && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="fade absolute inset-0 bg-black/50" onClick={() => setMenu(false)} />
          <div className="absolute inset-y-0 left-0 w-72 border-r border-line bg-panel">
            <button onClick={() => setMenu(false)} className="absolute top-5 right-4 rounded-lg p-1.5 text-ink-3 hover:bg-panel-2" aria-label="Close menu">
              <X size={18} />
            </button>
            {sidebar}
          </div>
        </div>
      )}

      <main className="px-4 py-6 sm:px-6 lg:ml-64 lg:px-10 lg:py-9">
        <div key={route.page} className="rise mx-auto max-w-[1400px]">
          {route.page === 'dashboard' && <Dashboard ctx={ctx} />}
          {route.page === 'explorer' && <Explorer ctx={ctx} />}
          {route.page === 'companies' && <Companies ctx={ctx} />}
          {route.page === 'saved' && <Saved ctx={ctx} />}
          {route.page === 'method' && <Method />}
        </div>
      </main>

      {project && <ProjectDrawer key={project.id} p={project} ctx={ctx} onClose={() => go({ page: route.page })} />}
    </div>
  )
}
