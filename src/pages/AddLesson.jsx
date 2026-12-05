import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { getAccessibleVehicles, getVehicle, LESSON_TYPES, DEFAULT_PRICES, VEHICLE_TYPES } from '../lib/fleet'

export default function AddLesson({ onDone }) {
  const { role, user } = useAuth()
  const vehicles = getAccessibleVehicles(role)
  const [vehicleId, setVehicleId] = useState('')
  const [type, setType]           = useState('')
  const [qty, setQty]             = useState('1')
  const [price, setPrice]         = useState('')
  const [date, setDate]           = useState(today())
  const [loading, setLoading]     = useState(false)
  const [error, setError]         = useState('')
  const [ok, setOk]               = useState(false)

  const vehicle  = vehicleId ? getVehicle(vehicleId) : null
  const lessonTypes = vehicle ? LESSON_TYPES[vehicle.type] : []
  const defaults    = vehicle ? DEFAULT_PRICES[vehicle.type] : {}

  function pickVehicle(id) {
    setVehicleId(id)
    setType('')
    setPrice('')
  }

  function pickType(key) {
    setType(key)
    const def = defaults[key]
    setPrice(def != null ? String(def) : '')
  }

  function norm(v) { return v.replace(',', '.') }

  async function submit(e) {
    e.preventDefault()
    if (!vehicleId || !type || !price) { setError('Заполните все поля'); return }
    setLoading(true)
    setError('')
    const rows = []
    const count = Math.max(1, parseInt(qty) || 1)
    for (let i = 0; i < count; i++) {
      rows.push({
        vehicle_id: Number(vehicleId),
        lesson_type: type,
        amount: parseFloat(norm(price)),
        recorded_at: date,
        instructor_id: user.id,
      })
    }
    const { error: err } = await supabase.from('lessons').insert(rows)
    if (err) { setError(err.message) }
    else {
      setOk(true)
      setQty('1')
      setPrice(defaults[type] != null ? String(defaults[type]) : '')
      setTimeout(() => setOk(false), 2000)
    }
    setLoading(false)
  }

  return (
    <div className="screen">
      <div className="page-header">
        <div className="page-title">Добавить занятие</div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {ok    && <div className="alert alert-success">Сохранено ✓</div>}

      <form onSubmit={submit}>
        {/* Vehicle */}
        <div className="card">
          <div className="card-title">Транспортное средство</div>
          <div className="vehicle-grid">
            {vehicles.map(v => (
              <div key={v.id}
                className={`vehicle-chip ${vehicleId == v.id ? 'selected' : ''}`}
                onClick={() => pickVehicle(v.id)}>
                {v.name}
                <div className="type-badge">{typeLabel(v.type)}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Type */}
        {vehicle && (
          <div className="card">
            <div className="card-title">Тип занятия</div>
            <div className="vehicle-grid">
              {lessonTypes.map(lt => (
                <div key={lt.key}
                  className={`vehicle-chip ${type === lt.key ? 'selected' : ''}`}
                  onClick={() => pickType(lt.key)}>
                  {lt.label}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Details */}
        {type && (
          <div className="card">
            <div className="grid2">
              <div className="field">
                <label>Количество</label>
                <input type="number" inputMode="numeric" min="1" max="50"
                  value={qty} onChange={e => setQty(e.target.value)} />
                <div className="hint">уроков за раз</div>
              </div>
              <div className="field">
                <label>Цена, €</label>
                <input type="text" inputMode="decimal"
                  value={price} onChange={e => setPrice(e.target.value)}
                  placeholder={defaults[type] != null ? String(defaults[type]) : 'сумма'} />
              </div>
            </div>
            <div className="field">
              <label>Дата</label>
              <input type="date" value={date} onChange={e => setDate(e.target.value)} />
            </div>
            <button className="btn btn-primary" type="submit" disabled={loading}>
              {loading ? 'Сохранение…' : `Сохранить ${qty > 1 ? qty + ' × ' : ''}${price ? price + ' €' : ''}`}
            </button>
          </div>
        )}
      </form>
    </div>
  )
}

function typeLabel(t) {
  if (t === VEHICLE_TYPES.CAR_AUTO)   return 'Автомат'
  if (t === VEHICLE_TYPES.CAR_MANUAL) return 'Механика'
  return 'Мотоцикл'
}

function today() { return new Date().toISOString().slice(0, 10) }
