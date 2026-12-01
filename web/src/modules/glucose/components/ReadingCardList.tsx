import type { ReactNode } from 'react'
import { ChevronRight, Trash2 } from 'lucide-react'
import { Skeleton } from '@/shared/design-system'
import { cn } from '@/shared/utils/cn'
import type { GlucoseReading } from '../types'
import { MEAL_LABELS, RANGE_META, fmt } from '../utils/glucose'
import { RangeBadge } from './RangeBadge'

function groupByDay(readings: GlucoseReading[]): Array<{ day: string; items: GlucoseReading[] }> {
  const groups: Array<{ day: string; items: GlucoseReading[] }> = []
  for (const reading of readings) {
    const day = reading.measured_at.slice(0, 10)
    const last = groups[groups.length - 1]
    if (last?.day === day) last.items.push(reading)
    else groups.push({ day, items: [reading] })
  }
  return groups
}

function ReadingCard({
  reading,
  onEdit,
  onDelete,
}: {
  reading: GlucoseReading
  onEdit?: () => void
  onDelete?: () => void
}) {
  const details = [
    reading.meal_tag === 'none' ? null : MEAL_LABELS[reading.meal_tag],
    reading.source === 'manual' ? 'Manual' : (reading.device?.name ?? 'Glicosímetro'),
  ].filter(Boolean)

  const body = (
    <>
      <span className={cn('absolute inset-y-0 left-0 w-1', RANGE_META[reading.range].bg)} aria-hidden="true" />
      <span className="w-14 shrink-0 text-sm font-medium text-muted tabular-nums">{fmt.time(reading.measured_at)}</span>
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline gap-2">
          <span className="font-display text-[1.75rem] leading-none text-foreground">{reading.value_mg_dl}</span>
          <span className="text-xs text-muted">mg/dL</span>
          <RangeBadge range={reading.range} className="ml-auto shrink-0" />
        </span>
        <span className="mt-1.5 block truncate text-xs text-subtle">{details.join(' · ')}</span>
        {reading.notes && <span className="mt-1 block truncate text-[13px] text-muted">{reading.notes}</span>}
      </span>
    </>
  )

  return (
    <li className="relative flex items-stretch overflow-hidden rounded-xl bg-surface shadow-card">
      {onEdit ? (
        <button
          type="button"
          onClick={onEdit}
          aria-label={`Editar medição de ${reading.value_mg_dl} mg/dL às ${fmt.time(reading.measured_at)}`}
          className="relative flex min-w-0 flex-1 items-center gap-3 py-3.5 pr-2 pl-4 text-left transition-colors active:bg-surface-2"
        >
          {body}
          <ChevronRight className="size-4 shrink-0 text-subtle" aria-hidden="true" />
        </button>
      ) : (
        <div className="relative flex min-w-0 flex-1 items-center gap-3 py-3.5 pr-3 pl-4">{body}</div>
      )}
      {onDelete && (
        <button
          type="button"
          onClick={onDelete}
          aria-label="Remover medição"
          className="flex w-12 shrink-0 items-center justify-center border-l border-border text-subtle transition-colors active:bg-danger-soft active:text-danger"
        >
          <Trash2 className="size-4.5" aria-hidden="true" />
        </button>
      )}
    </li>
  )
}

/** Lista de medições em cartões, agrupada por dia — usada no mobile no lugar da tabela. */
export function ReadingCardList({
  readings,
  loading,
  emptyState,
  onEdit,
  onDelete,
}: {
  readings: GlucoseReading[]
  loading?: boolean
  emptyState: ReactNode
  onEdit?: (reading: GlucoseReading) => void
  onDelete?: (reading: GlucoseReading) => void
}) {
  if (loading) {
    return (
      <div className="grid gap-2">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-18" />
        ))}
      </div>
    )
  }

  if (readings.length === 0) return <div className="rounded-xl bg-surface shadow-card">{emptyState}</div>

  return (
    <div className="flex flex-col gap-5">
      {groupByDay(readings).map((group) => (
        <section key={group.day} aria-label={fmt.weekday(group.day)}>
          <h2 className="mb-2 flex items-baseline justify-between px-1 text-[15px] font-medium text-foreground">
            {fmt.weekday(group.day)}
            <span className="font-sans text-xs font-normal text-subtle">
              {group.items.length} {group.items.length === 1 ? 'medição' : 'medições'}
            </span>
          </h2>
          <ul className="flex flex-col gap-2">
            {group.items.map((reading) => (
              <ReadingCard
                key={reading.id}
                reading={reading}
                onEdit={onEdit && (() => onEdit(reading))}
                onDelete={onDelete && (() => onDelete(reading))}
              />
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
