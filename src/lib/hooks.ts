import { useCallback, useEffect, useState } from 'react'
import { currentRoute, navigate, to } from './nav'

export function useLocalStorage<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const v = localStorage.getItem(key)
      return v ? (JSON.parse(v) as T) : initial
    } catch {
      return initial
    }
  })
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value))
    } catch {
      /* storage unavailable — keep in memory */
    }
  }, [key, value])
  return [value, setValue] as const
}

export type Route = { page: 'dashboard' | 'explorer' | 'companies' | 'saved' | 'method'; project?: string }

function parse(): Route {
  const [path, query] = currentRoute().split('?')
  const page = (['dashboard', 'explorer', 'companies', 'saved', 'method'].includes(path) ? path : 'dashboard') as Route['page']
  const project = new URLSearchParams(query).get('p') ?? undefined
  return { page, project }
}

/** Page URL: the dashboard lives at the app root, other pages at /<page>. */
export const pageUrl = (page: Route['page']) => to(page === 'dashboard' ? '' : page)

/** Tiny History API router with clean URLs (e.g. /method, /explorer?p=ID). */
export function useRoute() {
  const [route, setRoute] = useState<Route>(parse)
  useEffect(() => {
    const on = () => setRoute(parse())
    window.addEventListener('popstate', on)
    return () => window.removeEventListener('popstate', on)
  }, [])
  const go = useCallback((r: Route) => {
    navigate(pageUrl(r.page) + (r.project ? `?p=${encodeURIComponent(r.project)}` : ''))
  }, [])
  return [route, go] as const
}

export function fmtDate(d: string) {
  return new Date(d + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}
