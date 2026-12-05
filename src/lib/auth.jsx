import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from './supabase'

const AuthCtx = createContext(null)

// Роли по email
const ROLE_MAP = {
  'vladimir@forbest.ee': 'admin',
  'roman@forbest.ee':    'roman',
  'andrei@forbest.ee':   'andrei',
}

export function AuthProvider({ children }) {
  const [user, setUser]   = useState(null)
  const [role, setRole]   = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      apply(session?.user)
      setLoading(false)
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, session) => {
      apply(session?.user)
    })
    return () => subscription.unsubscribe()
  }, [])

  function apply(u) {
    setUser(u ?? null)
    setRole(u ? (ROLE_MAP[u.email] ?? 'roman') : null)
  }

  async function signIn(email, password) {
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    return error
  }

  async function signOut() {
    await supabase.auth.signOut()
  }

  return (
    <AuthCtx.Provider value={{ user, role, loading, signIn, signOut }}>
      {children}
    </AuthCtx.Provider>
  )
}

export function useAuth() { return useContext(AuthCtx) }
