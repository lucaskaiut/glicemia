import { useState } from 'react'
import { ListOrdered, Pencil, Plus, Trash2 } from 'lucide-react'
import {
  Button,
  Card,
  ConfirmDialog,
  DataTable,
  EmptyState,
  Field,
  Input,
  Modal,
  Page,
  PageHeader,
  Pagination,
  Select,
  Textarea,
  type Column,
} from '@/shared/design-system'
import { Can } from '@/app/guards/PermissionGuard'
import { Permission } from '@/shared/constants/permissions'
import { usePermissions } from '@/shared/hooks/usePermissions'
import { useUiStore } from '@/shared/stores/ui.store'
import { RangeBadge } from '../components/RangeBadge'
import { ReadingCardList } from '../components/ReadingCardList'
import { useDeleteReading, useGlucoseReadings, useUpdateReading } from '../hooks/useGlucose'
import type { GlucoseRange, GlucoseReading, MealTag, ReadingFilters } from '../types'
import { MEAL_LABELS, MEAL_OPTIONS, RANGE_META, RANGE_ORDER, fmt } from '../utils/glucose'

const RANGE_OPTIONS = RANGE_ORDER.map((r) => ({ value: r, label: RANGE_META[r].label }))

function EditReadingModal({ reading, onClose }: { reading: GlucoseReading | null; onClose: () => void }) {
  const update = useUpdateReading()
  const [meal, setMeal] = useState<MealTag>(reading?.meal_tag ?? 'none')
  const [notes, setNotes] = useState(reading?.notes ?? '')

  if (!reading) return null

  return (
    <Modal
      open
      onClose={onClose}
      title={`${reading.value_mg_dl} mg/dL`}
      description={fmt.full(reading.measured_at)}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button
            loading={update.isPending}
            onClick={() => update.mutate({ id: reading.id, meal_tag: meal, notes: notes || null }, { onSuccess: onClose })}
          >
            Salvar
          </Button>
        </>
      }
    >
      <div className="grid gap-4">
        <Field label="Refeição" htmlFor="edit-meal">
          <Select id="edit-meal" options={MEAL_OPTIONS} value={meal} onChange={(e) => setMeal(e.target.value as MealTag)} />
        </Field>
        <Field label="Observação" htmlFor="edit-notes" hint="Ex.: o que comeu, atividade física, medicação.">
          <Textarea id="edit-notes" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={500} />
        </Field>
      </div>
    </Modal>
  )
}

export default function ReadingsPage() {
  const { can } = usePermissions()
  const [filters, setFilters] = useState<ReadingFilters>({ page: 1, per_page: 25 })
  const query = useGlucoseReadings(filters)
  const remove = useDeleteReading()
  const openNewReading = useUiStore((state) => state.openNewReading)
  const [editing, setEditing] = useState<GlucoseReading | null>(null)
  const [deleting, setDeleting] = useState<GlucoseReading | null>(null)

  const setFilter = <K extends keyof ReadingFilters>(key: K, value: ReadingFilters[K]) =>
    setFilters((f) => ({ ...f, [key]: value || undefined, page: 1 }))

  const columns: Array<Column<GlucoseReading>> = [
    {
      key: 'when',
      header: 'Quando',
      render: (r) => (
        <div>
          <span className="font-medium text-foreground">{fmt.weekday(r.measured_at)}</span>
          <span className="ml-2 text-muted">{fmt.time(r.measured_at)}</span>
        </div>
      ),
    },
    {
      key: 'value',
      header: 'Glicose',
      render: (r) => (
        <div className="flex items-baseline gap-3">
          <span className="w-12 text-right font-display text-xl text-foreground">{r.value_mg_dl}</span>
          <RangeBadge range={r.range} />
        </div>
      ),
    },
    {
      key: 'meal',
      header: 'Refeição',
      render: (r) => <span className="text-muted">{r.meal_tag === 'none' ? '—' : MEAL_LABELS[r.meal_tag]}</span>,
    },
    {
      key: 'notes',
      header: 'Observação',
      render: (r) => <span className="block max-w-56 truncate text-muted" title={r.notes ?? undefined}>{r.notes ?? '—'}</span>,
    },
    {
      key: 'source',
      header: 'Origem',
      render: (r) => (
        <span className="text-xs text-subtle" title={r.device_measured_at ? `Relógio do aparelho: ${fmt.full(r.device_measured_at)}` : undefined}>
          {r.source === 'manual' ? 'Manual' : (r.device?.name ?? 'Glicosímetro')}
        </span>
      ),
    },
    {
      key: 'actions',
      header: <span className="sr-only">Ações</span>,
      className: 'w-20 text-right',
      render: (r) => (
        <div className="flex justify-end gap-1">
          {can(Permission.GLUCOSE_UPDATE) && (
            <Button variant="ghost" size="sm" onClick={() => setEditing(r)} aria-label="Editar medição">
              <Pencil className="size-4" />
            </Button>
          )}
          {can(Permission.GLUCOSE_DELETE) && (
            <Button variant="ghost" size="sm" onClick={() => setDeleting(r)} aria-label="Remover medição" className="text-danger hover:bg-danger-soft hover:text-danger">
              <Trash2 className="size-4" />
            </Button>
          )}
        </div>
      ),
    },
  ]

  const emptyState = (
    <EmptyState icon={ListOrdered} title="Nenhuma medição encontrada" description="Ajuste os filtros ou conecte o glicosímetro." />
  )

  return (
    <Page>
      <PageHeader
        title="Medições"
        description="Todas as leituras, da mais recente para a mais antiga."
        actions={
          <Can permission={Permission.GLUCOSE_CREATE}>
            <Button onClick={openNewReading} className="hidden md:inline-flex">
              <Plus className="size-4" />
              Nova medição
            </Button>
          </Can>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Field label="De" htmlFor="f-from">
          <Input id="f-from" type="date" value={filters.from ?? ''} onChange={(e) => setFilter('from', e.target.value)} />
        </Field>
        <Field label="Até" htmlFor="f-to">
          <Input id="f-to" type="date" value={filters.to ?? ''} onChange={(e) => setFilter('to', e.target.value)} />
        </Field>
        <Field label="Faixa" htmlFor="f-range">
          <Select id="f-range" placeholder="Todas" options={RANGE_OPTIONS} value={filters.range ?? ''} onChange={(e) => setFilter('range', e.target.value as GlucoseRange)} />
        </Field>
        <Field label="Refeição" htmlFor="f-meal">
          <Select id="f-meal" placeholder="Todas" options={MEAL_OPTIONS} value={filters.meal_tag ?? ''} onChange={(e) => setFilter('meal_tag', e.target.value as MealTag)} />
        </Field>
      </div>

      <div className="md:hidden">
        <ReadingCardList
          readings={query.data?.data ?? []}
          loading={query.isPending}
          emptyState={emptyState}
          onEdit={can(Permission.GLUCOSE_UPDATE) ? setEditing : undefined}
          onDelete={can(Permission.GLUCOSE_DELETE) ? setDeleting : undefined}
        />
      </div>

      <Card className="hidden overflow-hidden md:block">
        <DataTable
          caption="Lista de medições de glicose"
          columns={columns}
          rows={query.data?.data ?? []}
          rowKey={(r) => r.id}
          loading={query.isPending}
          emptyState={emptyState}
        />
      </Card>

      {query.data?.meta && query.data.meta.last_page > 1 && (
        <Pagination meta={query.data.meta} onPageChange={(page) => setFilters((f) => ({ ...f, page }))} />
      )}

      <EditReadingModal key={editing?.id} reading={editing} onClose={() => setEditing(null)} />
      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        onConfirm={() => deleting && remove.mutate(deleting.id, { onSettled: () => setDeleting(null) })}
        loading={remove.isPending}
        title="Remover medição"
        description={deleting ? `Remover a medição de ${deleting.value_mg_dl} mg/dL de ${fmt.full(deleting.measured_at)}? Se ela ainda estiver na memória do glicosímetro, será importada de novo na próxima sincronização.` : ''}
        confirmLabel="Remover"
      />
    </Page>
  )
}
