import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { getAccessibleVehicles, getVehicle, LESSON_TYPES } from '../lib/fleet'
import { fmt } from '../lib/stats'

const TABS = [
  { key: 'lessons',   label: 'Занятия' },
  { key: 'fuels',     label: 'Топливо' },
  { key: 'odometers', label: 'Пробег'  },
]

export default function History() {
  const { role } = useAuth()
  const vehicles = getAccessibleVehicles(role)
  const ids = vehicles.map(v => v.id)

  const [tab, setTab]       = useState('lessons')
  const [rows, setRows]     = useState([])
  const [loading, setLoading] = useState(false)
  const [delId, setDelId]   = useState(null)

  useEffect(() => { load() }, [tab])

  async function load() {
    setLoading(true)
    let q
    if (tab === 'lessons') {
      q = supabase.from('lessons').select('*').in('vehicle_id', ids).order('recorded_at', { ascending: false }).limit(100)
    } else if (tab === 'fuels') {
      q = supabase.from('fuels').select('*').in('vehicle_id', ids).order('recorded_at', { ascending: false }).limit(100)
    } else {
      q = supabase.from('odometers').select('*').in('vehicle_id', ids).order('recorded_at', { ascending: false }).limit(100)
    }
    const { data } = await q
    setRows(data || [])
    setLoading(false)
  }

  async function del(id) {
    if (delId !== id) { setDelId(id); return }
    await supabase.from(tab).delete().eq('id', id)
    setDelId(null)
    load()
  }

  function lessonLabel(type, vehicleId) {
    const v = getVehicle(vehicleId)
    if (!v) return type
    const lt = LESSON_TYPES[v.type]?.find(x => x.key === type)
    return lt ? lt.label : type
  }

  return (
    <div className="screen">
      <div className="page-header"><div className="page-title">История</div></div>
      <div className="period-tabs">
        {TABS.map(t => (
          <div key={t.key} className={`period-tab ${tab === t.key ? 'active' : ''}`}
            onClick={() => setTab(t.key)}>{t.label}</div>
        ))}
      </div>

      {loading && <div className="spinner"><div className="spin" /></div>}
      {!loading && rows.length === 0 && (
        <div className="empty"><div className="empty-icon">📋</div><div className="empty-text">Нет записей</div></div>
      )}
      {!loading && rows.length > 0 && (
        <div className="card">
          {rows.map(r => (
            <div key={r.id} className="entry-item">
              <div className="entry-left">
                <div className="entry-title">
                  {tab === 'lessons'   && <>{getVehicle(r.vehicle_id)?.name} · {lessonLabel(r.lesson_type, r.vehicle_id)}</>}
                  {tab === 'fuels'     && <>{getVehicle(r.vehicle_id)?.name} · {fmt(r.litres, 1)} л</>}
                  {tab === 'odometers' && <>{getVehicle(r.vehicle_id)?.name} · {r.odometer} км</>}
                </div>
                <div className="entry-date">{fmtDate(r.recorded_at)}</div>
              </div>
              <div className="entry-right">
                {tab === 'lessons'   && <div className="entry-amount">{fmt(r.amount)} €</div>}
                {tab === 'fuels'     && <div className="entry-amount">{fmt(r.amount_eur)} €</div>}
                <button
                  onClick={() => del(r.id)}
                  style={{ marginTop: 4, background: 'none', border: 'none', color: delId === r.id ? 'var(--red)' : 'var(--mut)', fontSize: 12, cursor: 'pointer', padding: 0 }}>
                  {delId === r.id ? '⚠ Удалить?' : 'Удалить'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function fmtDate(d) {
  if (!d) return ''
  return new Date(d).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', year: 'numeric' })
}
