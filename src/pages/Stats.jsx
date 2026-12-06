import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { getAccessibleVehicles, VEHICLE_TYPES } from '../lib/fleet'
import { calcStats, fmt, fmtEur, periodDates } from '../lib/stats'

const PERIODS = [
  { key: 'month', label: 'Месяц' },
  { key: 'year',  label: 'Год'   },
  { key: 'all',   label: 'Всё время' },
  { key: 'custom',label: 'Период' },
]

const FILTERS = [
  { key: 'all',    label: 'Все' },
  { key: 'none',   label: 'Снять' },
  { key: 'cars',   label: 'Автомобили' },
  { key: 'auto',   label: 'Автомат' },
  { key: 'moto',   label: 'Мотоциклы' },
]

export default function Stats({ onOpen }) {
  const { role } = useAuth()
  const vehicles = getAccessibleVehicles(role)

  const [selected, setSelected] = useState(vehicles.map(v => v.id))
  const [period, setPeriod]     = useState('month')
  const [from, setFrom]         = useState('')
  const [to, setTo]             = useState('')
  const [data, setData]         = useState(null)
  const [loading, setLoading]   = useState(false)

  useEffect(() => { load() }, [selected, period, from, to])

  async function load() {
    if (!selected.length) { setData(null); return }
    setLoading(true)
    const { from: f, to: t } = periodDates(period, from, to)
    const ids = selected
    const [l, fu, od] = await Promise.all([
      supabase.from('lessons').select('amount').in('vehicle_id', ids)
        .gte('recorded_at', f).lte('recorded_at', t),
      supabase.from('fuels').select('litres,amount_eur').in('vehicle_id', ids)
        .gte('recorded_at', f).lte('recorded_at', t),
      supabase.from('odometers').select('odometer,recorded_at').in('vehicle_id', ids)
        .gte('recorded_at', f).lte('recorded_at', t),
    ])
    setData(calcStats(l.data || [], fu.data || [], od.data || []))
    setLoading(false)
  }

  function toggleVehicle(id) {
    setSelected(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])
  }

  function applyFilter(key) {
    if (key === 'all')  return setSelected(vehicles.map(v => v.id))
    if (key === 'none') return setSelected([])
    if (key === 'cars') return setSelected(vehicles.filter(v => v.type !== VEHICLE_TYPES.MOTO).map(v => v.id))
    if (key === 'auto') return setSelected(vehicles.filter(v => v.type === VEHICLE_TYPES.CAR_AUTO).map(v => v.id))
    if (key === 'moto') return setSelected(vehicles.filter(v => v.type === VEHICLE_TYPES.MOTO).map(v => v.id))
  }

  return (
    <div className="screen">
      <div className="page-header">
        <div className="page-title">Статистика</div>
      </div>

      <div className="period-tabs" style={{ marginBottom: 8 }}>
        {FILTERS.map(f => (
          <div key={f.key} className="period-tab" onClick={() => applyFilter(f.key)}>
            {f.label}
          </div>
        ))}
      </div>

      <div className="card">
        <div className="card-title">Транспортные средства</div>
        {vehicles.map(v => (
          <div key={v.id} className="check-row">
            <div className={`check-box ${selected.includes(v.id) ? 'checked' : ''}`}
              onClick={() => toggleVehicle(v.id)}>
              {selected.includes(v.id) && <svg width="12" height="12" viewBox="0 0 12 12"><path d="M2 6l3 3 5-5" stroke="#fff" strokeWidth="2" fill="none" strokeLinecap="round"/></svg>}
            </div>
            <div className="check-label" onClick={() => toggleVehicle(v.id)}>{v.name}</div>
            <button className="btn btn-ghost btn-sm"
              onClick={() => onOpen && onOpen(v.id)}
              style={{ padding: '5px 12px', fontSize: 13, flexShrink: 0 }}>
              Открыть
            </button>
          </div>
        ))}
      </div>

      <div className="period-tabs">
        {PERIODS.map(p => (
          <div key={p.key} className={"period-tab " + (period === p.key ? 'active' : '')}
            onClick={() => setPeriod(p.key)}>
            {p.label}
          </div>
        ))}
      </div>
      {period === 'custom' && (
        <div className="card grid2" style={{ marginBottom: 12 }}>
          <div className="field"><label>С</label><input type="date" value={from} onChange={e => setFrom(e.target.value)} /></div>
          <div className="field"><label>По</label><input type="date" value={to} onChange={e => setTo(e.target.value)} /></div>
        </div>
      )}

      {loading && <div className="spinner"><div className="spin" /></div>}
      {!loading && data && <StatsCard data={data} />}
      {!loading && !data && <div className="empty"><div className="empty-icon">📊</div><div className="empty-text">Выберите машины</div></div>}
    </div>
  )
}

function StatsCard({ data: d }) {
  return (
    <>
      <div className="card">
        <div className="grid3">
          <div className="big-stat">
            <div className="big-num" style={{ fontSize: 24 }}>{fmt(d.income)} €</div>
            <div className="big-label">Доход</div>
          </div>
          <div className="big-stat">
            <div className="big-num" style={{ fontSize: 24, color: d.net >= 0 ? 'var(--green)' : 'var(--red)' }}>{fmt(d.net)} €</div>
            <div className="big-label">После топлива</div>
          </div>
          <div className="big-stat">
            <div className="big-num" style={{ fontSize: 24 }}>{d.totalLessons}</div>
            <div className="big-label">Занятий</div>
          </div>
        </div>
      </div>
      <div className="card">
        <div className="card-title">Топливо</div>
        <div className="stat-row"><span className="stat-label">Всего литров</span><b className="stat-value">{fmt(d.totalLitres, 1)} л</b></div>
        <div className="stat-row"><span className="stat-label">Всего потрачено</span><b className="stat-value">{fmtEur(d.totalFuelEur)}</b></div>
        <div className="stat-row"><span className="stat-label">Средняя цена литра</span><b className="stat-value">{fmt(d.avgPrice, 3)} €/л</b></div>
        <div className="stat-row"><span className="stat-label">Расход на 100 км</span><b className="stat-value">{fmt(d.consumption, 1)} л/100 км</b></div>
        <div className="stat-row"><span className="stat-label">Пробег</span><b className="stat-value">{fmt(d.km, 0)} км</b></div>
        <div className="stat-row"><span className="stat-label">Доля топлива от дохода</span><b className="stat-value">{fmt(d.fuelSharePct, 1)} %</b></div>
      </div>
      <div className="card">
        <div className="card-title">Эффективность</div>
        <div className="stat-row"><span className="stat-label">Литров на 1 занятие</span><b className="stat-value">{fmt(d.litresPerLesson)} л</b></div>
        <div className="stat-row"><span className="stat-label">€ топлива на 1 занятие</span><b className="stat-value">{fmtEur(d.eurPerLesson)}</b></div>
        <div className="stat-row"><span className="stat-label">Занятий на 1 литр</span><b className="stat-value">{fmt(d.lessonsPerLitre)}</b></div>
        <div className="stat-row"><span className="stat-label">Занятий на 1 €</span><b className="stat-value">{fmt(d.lessonsPerEur)}</b></div>
      </div>
    </>
  )
}
