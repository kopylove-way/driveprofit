import { useState } from 'react'
import { AuthProvider, useAuth } from './lib/auth'
import Login from './pages/Login'
import Stats from './pages/Stats'
import AddLesson from './pages/AddLesson'
import AddFuel from './pages/AddFuel'
import AddOdometer from './pages/AddOdometer'
import History from './pages/History'
import VehicleDetail from './pages/VehicleDetail'

function Inner() {
  const { user, loading, signOut } = useAuth()
  const [tab, setTab] = useState('stats')
  const [openVehicle, setOpenVehicle] = useState(null)

  if (loading) return <div className="spinner" style={{ height: '100vh' }}><div className="spin" /></div>
  if (!user)   return <Login />

  if (openVehicle) return (
    <div className="app">
      <VehicleDetail vehicleId={openVehicle} onBack={() => setOpenVehicle(null)} />
    </div>
  )

  return (
    <div className="app">
      {tab === 'stats'   && <Stats onOpen={id => setOpenVehicle(id)} />}
      {tab === 'lesson'  && <AddLesson />}
      {tab === 'fuel'    && <AddFuel />}
      {tab === 'odo'     && <AddOdometer />}
      {tab === 'history' && <History />}

      <nav className="bottom-nav">
        <button className={`nav-btn ${tab === 'stats' ? 'active' : ''}`} onClick={() => setTab('stats')}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="12" width="4" height="9"/><rect x="10" y="7" width="4" height="14"/><rect x="17" y="3" width="4" height="18"/></svg>
          Сводка
        </button>
        <button className={`nav-btn ${tab === 'lesson' ? 'active' : ''}`} onClick={() => setTab('lesson')}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><path d="M12 8v4l3 3"/></svg>
          Занятие
        </button>
        <button className={`nav-btn ${tab === 'fuel' ? 'active' : ''}`} onClick={() => setTab('fuel')}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 22V8a2 2 0 012-2h8a2 2 0 012 2v14M3 22h14M13