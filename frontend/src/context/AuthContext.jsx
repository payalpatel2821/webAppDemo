import { createContext, useContext, useEffect, useState } from 'react'
import api from '../services/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('token'))
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(!!localStorage.getItem('token'))

  // On mount, restore user from token
  useEffect(() => {
    if (token) {
      api.get('/api/profile')
        .then((res) => setUser(res.data))
        .catch(() => {
          localStorage.removeItem('token')
          setToken(null)
        })
        .finally(() => setLoading(false))
    } else {
      setLoading(false)
    }
  }, [])

  const saveToken = (newToken) => {
    localStorage.setItem('token', newToken)
    setToken(newToken)
  }

  const login = async (email, password) => {
    const { data } = await api.post('/api/login', { email, password })
    saveToken(data.access_token)
    const profile = await api.get('/api/profile', {
      headers: { Authorization: `Bearer ${data.access_token}` },
    })
    setUser(profile.data)
  }

  const register = async (name, email, password) => {
    await api.post('/api/register', { name, email, password })
    await login(email, password)
  }

  const logout = () => {
    localStorage.removeItem('token')
    setToken(null)
    setUser(null)
  }

  return (
    <AuthContext.Provider
      value={{ user, token, login, register, logout, isAuthenticated: !!token, loading }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
