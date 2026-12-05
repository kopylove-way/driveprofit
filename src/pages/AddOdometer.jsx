import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { getAccessibleVehicles } from '../lib/fleet'

export default function AddOdometer() {
  const { role, user } = useAuth()
  const vehicles = getAccessibleVehicles(role)
  const [vehicleId, setVehicleId] = useState('')
  const [odometer, setOdometer]   = useState('')
  const [date, setDate]           = useState(today())
  const [loading, setLoading]     = useState(false)
  const [error, setError]         = useState('')
  const [ok, setOk]               = useState(false)

  async function submit(e) {
    e.preventDefault()
    if (!vehicleId || !odometer) { setError('Заполните все поля'); return }
    setLoading(true)
    setError('')
    const { error: err } = await supabase.from('odometers').insert({
      vehicle_id: Number(vehicleId),
      odometer: parseInt(odometer),
      recorded_at: date,
      instructor_id: user.id,
    })
    if (err) { setError(err.message) }
    else {
      setOk(true)
      setOdometer('')
      setTimeout(() => setOk(false), 2000)
    }
    setLoading(false)
  }

  return (
    <div className="screen">
      <div className="page-header">
        <div className="page-title">Пробег</div>
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      {ok    && <div className="alert alert-success">Сохранено ✓</div>}
      <form onSubmit={submit}>
        <div className="card">
          <div className="card-title">Транспортное средство</div>
          <div className="vehicle-grid">
            {vehicles.map(v => (
              <div key={v.id}
                className={`vehicle-chip ${vehicleId == v.id ? 'selected' : ''}`}
                onClick={() => setVehicleId(v.id)}>
                {v.name}
              </div>
            ))}
          </div>
        </div>
        <div className="card">
          <div className="field">
            <label>Показание одометра, км</label>
            <input type="number" inputMode="numeric" value={odometer}
              onChange={e => setOdometer(e.target.value)} placeholder="25304" />
          </div>
          <div className="field">
            <label>Дата</label>
            <input type="date" value={date} onChange={e => setDate(e.target.value)} />
          </div>
          <button className="btn btn-primary" type="submit" disabled={loading}>
            {loading ? 'Сохранение…' : 'Сохранить'}
          </button>
        </div>
      </form>
    </div>
  )
}

function today() { return new Date().toISOString().slice(0, 10) }
