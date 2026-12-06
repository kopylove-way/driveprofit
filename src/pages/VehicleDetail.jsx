import { useState, useEffect, useRef } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { getVehicle, LESSON_TYPES, DEFAULT_PRICES, VEHICLE_TYPES } from '../lib/fleet'
import { calcStats, fmt, fmtEur, periodDates } from '../lib/stats'

const PERIODS = [
  { key: 'month', label: 'Месяц' },
  { key: 'year',  label: 'Год' },
  { key: 'all',   label: 'Всё время' },
]

export default function VehicleDetail({ vehicleId, onBack }) {
  const { user } = useAuth()
  const vehicle = getVehicle(vehicleId)
  const [period, setPeriod]   = useState('month')
  const [stats, setStats]     = useState(null)
  const [loading, setLoading] = useState(true)
  const [tab, setTab]         = useState('stats')
  const [photoUrl, setPhotoUrl] = useState(null)
  const [uploadingPhoto, setUploadingPhoto] = useState(false)
  const [lastOdo, setLastOdo] = useState(null)
  const fileRef = useRef()

  useEffect(() => { loadStats() }, [period])
  useEffect(() => { loadPhoto(); loadLastOdo() }, [vehicleId])

  async function loadStats() {
    setLoading(true)
    const { from: f, to: t } = periodDates(period)
    const [l, fu, od] = await Promise.all([
      supabase.from('lessons').select('amount,lesson_type').eq('vehicle_id', vehicleId)
        .gte('recorded_at', f).lte('recorded_at', t),
      supabase.from('fuels').select('litres,amount_eur').eq('vehicle_id', vehicleId)
        .gte('recorded_at', f).lte('recorded_at', t),
      supabase.from('odometers').select('odometer,recorded_at').eq('vehicle_id', vehicleId)
        .order('recorded_at', { ascending: true }),
    ])
    setStats(calcStats(l.data || [], fu.data || [], od.data || []))
    setLoading(false)
  }

  async function loadPhoto() {
    const { data } = await supabase.from('vehicle_photos').select('url').eq('vehicle_id', vehicleId).maybeSingle()
    if (data?.url) setPhotoUrl(data.url)
  }

  async function loadLastOdo() {
    const { data } = await supabase.from('odometers').select('odometer,recorded_at')
      .eq('vehicle_id', vehicleId).order('recorded_at', { ascending: false }).limit(1).maybeSingle()
    if (data) setLastOdo(data)
  }

  async function handlePhotoUpload(e) {
    const file = e.target.files[0]
    if (!file) return
    setUploadingPhoto(true)
    const ext = file.name.split('.').pop()
    const path = `vehicle-${vehicleId}-${Date.now()}.${ext}`
    const { error: upErr } = await supabase.storage.from('vehicle-photos').upload(path, file, { upsert: true })
    if (upErr) { alert('Ошибка загрузки фото'); setUploadingPhoto(false); return }
    const { data: { publicUrl } } = supabase.storage.from('vehicle-photos').getPublicUrl(path)
    await supabase.from('vehicle_photos').upsert({ vehicle_id: vehicleId, url: publicUrl }, { onConflict: 'vehicle_id' })
    setPhotoUrl(publicUrl)
    setUploadingPhoto(false)
  }

  if (!vehicle) return null

  return (
    <div className="screen">
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
        <button onClick={onBack} style={{ background: 'none', border: 'none', color: 'var(--acc)', fontSize: 15, cursor: 'pointer', padding: 0 }}>
          ← Назад
        </button>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 20, fontWeight: 700 }}>{vehicle.name}</div>
          <div style={{ fontSize: 13, color: 'var(--mut)' }}>{typeLabel(vehicle.type)}</div>
        </div>
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden', marginBottom: 12 }}>
        {photoUrl ? (
          <img src={photoUrl} alt={vehicle.name}
            style={{ width: '100%', height: 180, objectFit: 'cover', display: 'block' }} />
        ) : (
          <div style={{ height: 120, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--mut)', flexDirection: 'column', gap: 8 }}>
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0110 0v4"/></svg>
            <span style={{ fontSize: 13 }}>Фото не добавлено</span>
          </div>
        )}
        <div style={{ padding: '10px 14px' }}>
          <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handlePhotoUpload} />
          <button className="btn btn-ghost" style={{ padding: '8px 14px', fontSize: 14, width: 'auto' }}
            onClick={() => fileRef.current.click()} disabled={uploadingPhoto}>
            {uploadingPhoto ? 'Загрузка...' : photoUrl ? '📷 Сменить фото' : '📷 Добавить фото'}
          </button>
        </div>
      </div>

      {lastOdo && (
        <div className="card" style={{ marginBottom: 12, padding: '12px 16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: 'var(--mut)', fontSize: 14 }}>Последний пробег</span>
            <b>{lastOdo.odometer.toLocaleString('ru-RU')} км</b>
          </div>
          <div style={{ fontSize: 12, color: 'var(--mut)', marginTop: 2 }}>{fmtDate(lastOdo.recorded_at)}</div>
        </div>
      )}

      <div className="period-tabs" style={{ marginBottom: 12 }}>
        {[
          { key: 'stats',  label: '📊 Сводка' },
          { key: 'lesson', label: '🎓 Занятие' },
          { key: 'fuel',   label: '⛽ Топливо' },
          { key: 'odo',    label: '📍 Пробег' },
        ].map(t => (
          <div key={t.key} className={`period-tab ${tab === t.key ? 'active' : ''}`}
            onClick={() => setTab(t.key)}>{t.label}</div>
        ))}
      </div>

      {tab === 'stats' && (
        <>
          <div className="period-tabs">
            {PERIODS.map(p => (
              <div key={p.key} className={`period-tab ${period === p.key ? 'active' : ''}`}
                onClick={() => setPeriod(p.key)}>{p.label}</div>
            ))}
          </div>
          {loading && <div className="spinner"><div className="spin" /></div>}
          {!loading && stats && <VehicleStats data={stats} />}
        </>
      )}
      {tab === 'lesson' && <AddLessonForm vehicleId={vehicleId} vehicle={vehicle} userId={user.id} onSaved={loadStats} />}
      {tab === 'fuel'   && <AddFuelForm vehicleId={vehicleId} userId={user.id} onSaved={loadStats} />}
      {tab === 'odo'    && <AddOdoForm vehicleId={vehicleId} userId={user.id} onSaved={() => { loadStats(); loadLastOdo() }} lastOdo={lastOdo} />}
    </div>
  )
}

function VehicleStats({ data: d }) {
  return (
    <>
      <div className="card">
        <div className="grid3">
          <div className="big-stat"><div className="big-num" style={{ fontSize: 22 }}>{fmt(d.income)} €</div><div className="big-label">Доход</div></div>
          <div className="big-stat"><div className="big-num" style={{ fontSize: 22, color: d.net >= 0 ? 'var(--green)' : 'var(--red)' }}>{fmt(d.net)} €</div><div className="big-label">После топлива</div></div>
          <div className="big-stat"><div className="big-num" style={{ fontSize: 22 }}>{d.totalLessons}</div><div className="big-label">Занятий</div></div>
        </div>
      </div>
      <div className="card">
        <div className="card-title">Топливо</div>
        <div className="stat-row"><span className="stat-label">Всего литров</span><b className="stat-value">{fmt(d.totalLitres, 1)} л</b></div>
        <div className="stat-row"><span className="stat-label">Всего потрачено</span><b className="stat-value">{fmtEur(d.totalFuelEur)}</b></div>
        <div className="stat-row"><span className="stat-label">Средняя цена литра</span><b className="stat-value">{fmt(d.avgPrice, 3)} €/л</b></div>
        {d.km > 0 && <div className="stat-row"><span className="stat-label">Расход на 100 км</span><b className="stat-value">{fmt(d.consumption, 1)} л/100 км</b></div>}
        {d.km > 0 && <div className="stat-row"><span className="stat-label">Пробег за период</span><b className="stat-value">{fmt(d.km, 0)} км</b></div>}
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

function AddLessonForm({ vehicleId, vehicle, userId, onSaved }) {
  const lessonTypes = LESSON_TYPES[vehicle.type]
  const defaults    = DEFAULT_PRICES[vehicle.type]
  const [type, setType]   = useState('')
  const [qty, setQty]     = useState('1')
  const [price, setPrice] = useState('')
  const [date, setDate]   = useState(today())
  const [loading, setLoading] = useState(false)
  const [ok, setOk]       = useState(false)
  const [error, setError] = useState('')

  function pickType(key) { setType(key); const def = defaults[key]; setPrice(def != null ? String(def) : '') }

  async function submit(e) {
    e.preventDefault()
    if (!type || !price) { setError('Выберите тип и введите цену'); return }
    setLoading(true); setError('')
    const rows = Array.from({ length: Math.max(1, parseInt(qty) || 1) }, () => ({
      vehicle_id: Number(vehicleId), lesson_type: type,
      amount: parseFloat(price.replace(',', '.')), recorded_at: date, instructor_id: userId,
    }))
    const { error: err } = await supabase.from('lessons').insert(rows)
    if (err) setError(err.message)
    else { setOk(true); setQty('1'); setPrice(defaults[type] != null ? String(defaults[type]) : ''); setTimeout(() => setOk(false), 2000); onSaved() }
    setLoading(false)
  }

  return (
    <form onSubmit={submit}>
      {error && <div className="alert alert-error">{error}</div>}
      {ok    && <div className="alert alert-success">Сохранено ✓</div>}
      <div className="card">
        <div className="card-title">Тип занятия</div>
        <div className="vehicle-grid">
          {lessonTypes.map(lt => (
            <div key={lt.key} className={`vehicle-chip ${type === lt.key ? 'selected' : ''}`}
              onClick={() => pickType(lt.key)}>{lt.label}</div>
          ))}
        </div>
      </div>
      {type && (
        <div className="card">
          <div className="grid2">
            <div className="field"><label>Количество</label><input type="number" inputMode="numeric" min="1" value={qty} onChange={e => setQty(e.target.value)} /></div>
            <div className="field"><label>Цена, €</label><input type="text" inputMode="decimal" value={price} onChange={e => setPrice(e.target.value)} /></div>
          </div>
          <div className="field"><label>Дата</label><input type="date" value={date} onChange={e => setDate(e.target.value)} /></div>
          <button className="btn btn-primary" type="submit" disabled={loading}>{loading ? 'Сохранение...' : 'Сохранить'}</button>
        </div>
      )}
    </form>
  )
}

function AddFuelForm({ vehicleId, userId, onSaved }) {
  const [litres, setLitres] = useState('')
  const [amount, setAmount] = useState('')
  const [date, setDate]     = useState(today())
  const [loading, setLoading] = useState(false)
  const [ok, setOk]         = useState(false)
  const [error, setError]   = useState('')
  function norm(v) { return v.replace(',', '.') }

  async function submit(e) {
    e.preventDefault()
    if (!litres || !amount) { setError('Заполните все поля'); return }
    setLoading(true); setError('')
    const { error: err } = await supabase.from('fuels').insert({
      vehicle_id: Number(vehicleId), litres: parseFloat(norm(litres)),
      amount_eur: parseFloat(norm(amount)), recorded_at: date, instructor_id: userId,
    })
    if (err) setError(err.message)
    else { setOk(true); setLitres(''); setAmount(''); setTimeout(() => setOk(false), 2000); onSaved() }
    setLoading(false)
  }

  const pricePerL = litres && amount ? (parseFloat(norm(amount)) / parseFloat(norm(litres))).toFixed(3) : null

  return (
    <form onSubmit={submit}>
      {error && <div className="alert alert-error">{error}</div>}
      {ok    && <div className="alert alert-success">Сохранено ✓</div>}
      <div className="card">
        <div className="grid2">
          <div className="field"><label>Литры</label><input type="text" inputMode="decimal" value={litres} onChange={e => setLitres(e.target.value)} placeholder="45.0" /></div>
          <div className="field"><label>Сумма, €</label><input type="text" inputMode="decimal" value={amount} onChange={e => setAmount(e.target.value)} placeholder="72.00" /></div>
        </div>
        {pricePerL && <div className="hint" style={{ marginBottom: 12 }}>Цена литра: {pricePerL} €/л</div>}
        <div className="field"><label>Дата</label><input type="date" value={date} onChange={e => setDate(e.target.value)} /></div>
        <button className="btn btn-primary" type="submit" disabled={loading}>{loading ? 'Сохранение...' : 'Сохранить заправку'}</button>
      </div>
    </form>
  )
}

function AddOdoForm({ vehicleId, userId, onSaved, lastOdo }) {
  const [odometer, setOdometer] = useState('')
  const [date, setDate]         = useState(today())
  const [loading, setLoading]   = useState(false)
  const [ok, setOk]             = useState(false)
  const [error, setError]       = useState('')

  async function submit(e) {
    e.preventDefault()
    if (!odometer) { setError('Введите показание одометра'); return }
    setLoading(true); setError('')
    const { error: err } = await supabase.from('odometers').insert({
      vehicle_id: Number(vehicleId), odometer: parseInt(odometer),
      recorded_at: date, instructor_id: userId,
    })
    if (err) setError(err.message)
    else { setOk(true); setOdometer(''); setTimeout(() => setOk(false), 2000); onSaved() }
    setLoading(false)
  }

  const diff = lastOdo && odometer ? parseInt(odometer) - lastOdo.odometer : null

  return (
    <form onSubmit={submit}>
      {error && <div className="alert alert-error">{error}</div>}
      {ok    && <div className="alert alert-success">Сохранено ✓</div>}
      <div className="card">
        {lastOdo && (
          <div style={{ marginBottom: 12, padding: '10px 12px', background: 'var(--bg)', borderRadius: 8 }}>
            <div style={{ fontSize: 13, color: 'var(--mut)' }}>Предыдущее показание</div>
            <div style={{ fontWeight: 600 }}>{lastOdo.odometer.toLocaleString('ru-RU')} км · {fmtDate(lastOdo.recorded_at)}</div>
          </div>
        )}
        <div className="field"><label>Новое показание одометра, км</label>
          <input type="number" inputMode="numeric" value={odometer}
            onChange={e => setOdometer(e.target.value)} placeholder={lastOdo ? String(lastOdo.odometer + 100) : '25000'} /></div>
        {diff !== null && diff > 0 && <div className="hint" style={{ marginBottom: 12 }}>Пробег с прошлого раза: +{diff.toLocaleString('ru-RU')} км</div>}
        <div className="field"><label>Дата</label><input type="date" value={date} onChange={e => setDate(e.target.value)} /></div>
        <button className="btn btn-primary" type="submit" disabled={loading}>{loading ? 'Сохранение...' : 'Сохранить'}</button>
      </div>
    </form>
  )
}

function typeLabel(t) {
  if (t === VEHICLE_TYPES.CAR_AUTO)   return 'Автомобиль · автомат'
  if (t === VEHICLE_TYPES.CAR_MANUAL) return 'Автомобиль · механика'
  return 'Мотоцикл'
}

function today() { return new Date().toISOString().slice(0, 10) }
function fmtDate(d) {
  if (!d) return ''
  return new Date(d).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', year: 'numeric' })
}