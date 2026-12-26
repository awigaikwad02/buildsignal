import { Bookmark, Trash2 } from 'lucide-react'
import type { AppCtx } from '../App'
import { byId } from '../lib/data'
import { fmtDate } from '../lib/hooks'
import { formatUsd } from '../lib/scoring'
import { Chip, Empty, PageHeader, SaveButton, ScoreBadge } from '../components/ui'

export default function Saved({ ctx }: { ctx: AppCtx }) {
  const items = ctx.saved.map((id) => byId.get(id)).filter((p) => p !== undefined)
  const total = items.reduce((s, p) => s + (p.reportedCost ?? 0), 0)

  return (
    <>
      <PageHeader eyebrow="Watchlist" title="Saved projects">
        {items.length > 0 && (
          <button
            onClick={() => items.forEach((p) => ctx.toggleSave(p.id))}
            className="flex items-center gap-2 rounded-lg border border-line bg-panel px-3.5 py-2 text-sm text-ink-2 transition hover:border-red-400 hover:text-red-500"
          >
            <Trash2 size={15} /> Clear all
          </button>
        )}
      </PageHeader>

      {items.length === 0 ? (
        <Empty icon={<Bookmark size={22} />} title="No saved projects yet">
          Use the bookmark icon in the Explorer or on a project to build a watchlist. Saved projects stay in this browser (localStorage).
        </Empty>
      ) : (
        <>
          <div className="mb-4 text-sm text-ink-3">
            {items.length} project{items.length > 1 ? 's' : ''} · {formatUsd(total)} reported value · stored locally in this browser
          </div>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {items.map((p) => (
              <div key={p.id} onClick={() => ctx.open(p.id)} className="card group cursor-pointer p-5 transition hover:-translate-y-0.5 hover:border-accent/50">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="truncate font-medium group-hover:text-accent">{p.address}</div>
                    <div className="text-xs text-ink-3">
                      {p.area}, {p.city} · {fmtDate(p.issuedDate)}
                    </div>
                  </div>
                  <SaveButton saved onToggle={() => ctx.toggleSave(p.id)} />
                </div>
                <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-ink-2">{p.description}</p>
                <div className="mt-4 flex items-center justify-between">
                  <Chip>{p.category}</Chip>
                  <ScoreBadge score={p.score} />
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </>
  )
}
