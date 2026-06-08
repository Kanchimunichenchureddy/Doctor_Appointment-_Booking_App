/*
WHY this file:
- React Context provides GLOBAL STATE that any component can access
- Instead of passing props through 10 levels of components,
  we store auth state here and any component can read it.

WHAT it stores:
- user: the logged-in user's info (id, name, email, role)
- token: the JWT token
- login/logout functions

HOW components use it:
  const { user, token, login, logout } = useAuth()
  // Now every component can check if user is logged in and their role
*/

import { createContext, useContext, useState, useEffect } from 'react'
import { patientAPI, doctorAPI, adminAPI } from '../services/api'
import { toast } from 'react-toastify'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  // Initialize from localStorage (persists across page refreshes)
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('user')
    return saved ? JSON.parse(saved) : null
  })

  const [token, setToken] = useState(() => localStorage.getItem('token'))
  const [loading, setLoading] = useState(false)

  // Save to localStorage whenever state changes
  useEffect(() => {
    if (token && user) {
      localStorage.setItem('token', token)
      localStorage.setItem('user', JSON.stringify(user))
    }
  }, [token, user])

  // ============ PATIENT AUTH ============
  const patientLogin = async (email, password) => {
    setLoading(true)
    try {
      const response = await patientAPI.login({ email, password })
      const { access_token } = response.data

      // Get user profile after login
      setToken(access_token)
      localStorage.setItem('token', access_token)

      const profileRes = await patientAPI.getProfile()
      setUser(profileRes.data)

      toast.success('Welcome back!')
      return true
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Login failed')
      return false
    } finally {
      setLoading(false)
    }
  }

  const patientRegister = async (data) => {
    setLoading(true)
    try {
      await patientAPI.register(data)
      toast.success('Registration successful! Please login.')
      return true
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Registration failed')
      return false
    } finally {
      setLoading(false)
    }
  }

  // ============ DOCTOR AUTH ============
  const doctorLogin = async (email, password) => {
    setLoading(true)
    try {
      const response = await doctorAPI.login({ email, password })
      const { access_token } = response.data

      setToken(access_token)
      localStorage.setItem('token', access_token)

      const profileRes = await doctorAPI.getProfile()
      setUser({ ...profileRes.data.user, doctor_profile: profileRes.data })

      toast.success('Welcome Doctor!')
      return true
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Login failed')
      return false
    } finally {
      setLoading(false)
    }
  }

  // ============ ADMIN AUTH ============
  const adminLogin = async (email, password) => {
    setLoading(true)
    try {
      // Use adminAPI like other roles instead of raw fetch
      const response = await adminAPI.login({ email, password })
      const { access_token } = response.data

      setToken(access_token)
      localStorage.setItem('token', access_token)

      // Fetch real admin profile from database
      const profileRes = await adminAPI.getProfile()
      setUser(profileRes.data)

      toast.success('Welcome Admin!')
      return true
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Login failed')
      return false
    } finally {
      setLoading(false)
    }
  }

  // ============ LOGOUT ============
  const logout = () => {
    setUser(null)
    setToken(null)
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    toast.info('Logged out successfully')
  }

  const value = {
    user,
    token,
    loading,
    patientLogin,
    patientRegister,
    doctorLogin,
    adminLogin,
    logout,
    setUser,
    setToken
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
