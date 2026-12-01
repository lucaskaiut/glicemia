import { useState } from 'react'
import { Button, Field, Input, Modal, Select, Textarea } from '@/shared/design-system'
import { isApiError } from '@/shared/api/errors'
import { useCreateReading } from '../hooks/useGlucose'
import type { MealTag } from '../types'
import { MEAL_OPTIONS } from '../utils/glucose'

function nowLocalInput(): string {
  const d = new Date()
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset())
  return d.toISOString().slice(0, 16)
}

/**
 * Formulário de medição manual. Montado só enquanto aberto, para que a
 * data/hora sugerida seja sempre a do momento em que o usuário o abre.
 */
function NewReadingForm({ onClose }: { onClose: () => void }) {
  const create = useCreateReading()
  const [measuredAt, setMeasuredAt] = useState(nowLocalInput)
  const [value, setValue] = useState('')
  const [meal, setMeal] = useState<MealTag>('none')
  const [notes, setNotes] = useState('')
  const [error, setError] = useState<string | null>(null)

  const submit = async () => {
    setError(null)
    try {
      await create.mutateAsync({ measured_at: measuredAt, value_mg_dl: Number(value), meal_tag: meal, notes: notes || null })
      onClose()
    } catch (e) {
      setError(isApiError(e) ? e.message : 'Não foi possível salvar.')
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title="Nova medição"
      description="Para medições feitas sem o glicosímetro conectado (ou em outro aparelho)."
      footer={
        <>
          <Button variant="ghost" onClick={onClose} className="flex-1 sm:flex-none">Cancelar</Button>
          <Button onClick={submit} loading={create.isPending} disabled={!value} className="flex-1 sm:flex-none">Salvar</Button>
        </>
      }
    >
      <form
        className="grid gap-4 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault()
          if (value) submit()
        }}
      >
        <Field label="Glicose (mg/dL)" htmlFor="value" required error={error ?? undefined}>
          <Input
            id="value"
            type="number"
            inputMode="numeric"
            min={10}
            max={1000}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            autoFocus
            className="font-display text-lg"
          />
        </Field>
        <Field label="Data e hora" htmlFor="measured_at" required>
          <Input id="measured_at" type="datetime-local" value={measuredAt} onChange={(e) => setMeasuredAt(e.target.value)} />
        </Field>
        <Field label="Refeição" htmlFor="meal" className="sm:col-span-2">
          <Select id="meal" options={MEAL_OPTIONS} value={meal} onChange={(e) => setMeal(e.target.value as MealTag)} />
        </Field>
        <Field label="Observação" htmlFor="notes" className="sm:col-span-2">
          <Textarea id="notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={500} />
        </Field>
        <button type="submit" hidden aria-hidden="true" tabIndex={-1} />
      </form>
    </Modal>
  )
}

export function NewReadingModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return open ? <NewReadingForm onClose={onClose} /> : null
}
