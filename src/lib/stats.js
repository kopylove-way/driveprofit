export function calcStats(lessons, fuels, odometers) {
  // Income
  const income = lessons.reduce((s, l) => s + (Number(l.amount) || 0), 0)
  const totalLessons = lessons.length

  // Fuel
  const totalLitres = fuels.reduce((s, f) => s + (Number(f.litres) || 0), 0)
  const totalFuelEur = fuels.reduce((s, f) => s + (Number(f.amount_eur) || 0), 0)
  const avgPrice = totalLitres > 0 ? totalFuelEur / totalLitres : 0

  // Km from odometer readings
  let km = 0
  if (odometers.length >= 2) {
    const sorted = [...odometers].sort((a, b) => new Date(a.recorded_at) - new Date(b.recorded_at))
    km = sorted[sorted.length - 1].odometer - sorted[0].odometer
  }

  // Net
  const net = income - totalFuelEur

  // Ratios
  const litresPerLesson   = totalLessons > 0 ? totalLitres / totalLessons : 0
  const eurPerLesson      = totalLessons > 0 ? totalFuelEur / totalLessons : 0
  const lessonsPerLitre   = totalLitres > 0  ? totalLessons / totalLitres  : 0
  const lessonsPerEur     = totalFuelEur > 0 ? totalLessons / totalFuelEur : 0
  const consumption       = km > 0 ? (totalLitres / km) * 100 : 0
  const fuelSharePct      = income > 0 ? (totalFuelEur / income) * 100 : 0

  return {
    income, totalLessons, totalLitres, totalFuelEur, avgPrice,
    km, net, litresPerLesson, eurPerLesson, lessonsPerLitre,
    lessonsPerEur, consumption, fuelSharePct
  }
}

export function fmt(n, d = 2) {
  if (!isFinite(n) || n === null || n === undefined) return '—'
  return Number(n).toLocaleString('ru-RU', { minimumFractionDigits: d, maximumFractionDigits: d })
}

export function fmtEur(n) { return fmt(n) + ' €' }

export function periodDates(period, customFrom, customTo) {
  const now = new Date()
  let from, to
  if (period === 'month') {
    from = new Date(now.getFullYear(), now.getMonth(), 1)
    to   = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59)
  } else if (period === 'year') {
    from = new Date(now.getFullYear(), 0, 1)
    to   = new Date(now.getFullYear(), 11, 31, 23, 59, 59)
  } else if (period === 'custom') {
    from = customFrom ? new Date(customFrom) : new Date(now.getFullYear(), now.getMonth(), 1)
    to   = customTo   ? new Date(customTo + 'T23:59:59') : new Date()
  } else {
    // all time
    from = new Date('2020-01-01')
    to   = new Date('2099-12-31')
  }
  return { from: from.toISOString(), to: to.toISOString() }
}
