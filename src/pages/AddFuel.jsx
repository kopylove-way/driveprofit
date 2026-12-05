import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { getAccessibleVehicles, getVehicle } from '../lib/fleet'

export default function AddFuel({ onDone }) {
  const { role, user } = useAuth()
  const vehicles = getAccessibleVehicles(role)
  const [vehicleId, setVehicleId] = useState('')
  const [litres, setLitres]       = useState('')
  const [amount, setAmount]       = useState('')
  const [date, setDate]           = useState(today())
  const [loading, setLoading]     = useState(false)
  const [error, setError]         = useState('')
  const [ok, setOk]               = useState(false)

  function norm(v) { return v.replace(',', '.') }

  async function submit(e) {
    e.preventDefault()
    if (!vehicleId || !litres || !amount) { setError('Заполните все поля'); return }
    setLoading(true)
    setError('')
    const { error: err } = await supabase.from('fuels').insert({
      vehicle_id: Number(vehicleId),
      litres: parseFloat(norm(litres)),
      amount_eur: parseFloat(norm(amount)),
      recorded_at: date,
      instructor_id: user.id,
    })
    if (err) { setError(err.message) }
    else {
      setOk(true)
      setLitres(''); setAmount('')
      setTimeout(() => setOk(false), 2000)
    }
    setLoading(false)
  }

  const pricePerL = litres && amount
    ? (parseFloat(norm(amount)) / parseFloat(norm(litres))).toFixed(3)
    : null

  return (
    <div className="screen">
      <div className="page-header">
        <div className="page-title">Заправка</div>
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
          <div className="grid2">
            <div className="field">
              <label>Литры</label>
              <input type="text" inputMode="decimal" value={litres}
                onChange={e => setLitres(e.target.value)} placeholder="45.0" />
            </div>
            <div className="field">
              <label>Сумма, €</label>
              <input type="text" inputMode="decimal" value={amount}
                onChange={e => setAmount(e.target.value)} placeholder="72.00" />
            </div>
          </div>
          {pricePerL && (
            <div className="hint" style={{ marginBottom: 12 }}>
              Цена литра: {pricePerL} €/л
            </div>
          )}
          <div className="field">
            <label>Дата</label>
            <input type="date" value={date} onChange={e => setDate(e.target.value)} />
          </div>
          <button className="btn btn-primary" type="submit" disabled={loading}>
            {loading ? 'Сохранение…' : 'Сохранить заправку'}
          </button>
        </div>
      </form>
    </div>
  )
}

function today() { return new Date().toISOString().slice(0, 10) }
