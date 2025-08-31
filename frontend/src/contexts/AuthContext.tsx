'use client'

import React, { createContext, useContext, useState, useEffect } from 'react'

interface User {
  id: string
  email: string
  firstName: string
  lastName: string
  role: string
}

interface AuthContextType {
  user: User | null
  token: string | null
  login: (token: string, user: User) => Promise<void>
  logout: () => void
  isLoading: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isMounted, setIsMounted] = useState(false)

  // First useEffect to handle client-only mounting
  useEffect(() => {
    setIsMounted(true)
  }, [])

  // Second useEffect for auth initialization - only runs on client
  useEffect(() => {
    if (!isMounted) return
    
    console.log('AuthContext: Initializing (client-side only)...')
    
    // Clean up old auth_token format if it exists
    const oldToken = localStorage.getItem('auth_token')
    if (oldToken) {
      localStorage.removeItem('auth_token')
      console.log('AuthContext: Removed old auth_token format')
    }
    
    // Use access_token to match backend response
    const storedToken = localStorage.getItem('access_token')
    const storedUser = localStorage.getItem('user')
    console.log('AuthContext: Found access_token:', !!storedToken, storedToken?.substring(0, 20) + '...')
    console.log('AuthContext: Found user data:', !!storedUser)

    if (storedToken && storedUser) {
      try {
        const userData = JSON.parse(storedUser)
        console.log('AuthContext: Parsed user data:', userData.email, userData.role)
        setToken(storedToken)
        setUser(userData)
        console.log('AuthContext: User and token restored from localStorage')
      } catch (error) {
        console.error('AuthContext: Error parsing stored user data:', error)
        localStorage.removeItem('access_token')
        localStorage.removeItem('user')
      }
    } else {
      console.log('AuthContext: No stored auth data found, user will need to login')
    }
    setIsLoading(false)
    console.log('AuthContext: Initialization complete, isLoading set to false')
  }, [isMounted])

  const login = async (token: string, user: User) => {
    console.log('AuthContext: Login called with access_token:', !!token, 'user:', user.email)
    // Use access_token key to match backend response format
    localStorage.setItem('access_token', token)
    localStorage.setItem('user', JSON.stringify(user))
    console.log('AuthContext: access_token stored, checking:', localStorage.getItem('access_token')?.substring(0, 20) + '...')
    
    // Update state synchronously and wait for state update
    setToken(token)
    setUser(user)
    console.log('AuthContext: State updated')
    
    // Force a brief wait to ensure state propagation
    await new Promise(resolve => setTimeout(resolve, 100))
    console.log('AuthContext: Login process complete')
  }

  const logout = () => {
    localStorage.removeItem('access_token')
    localStorage.removeItem('auth_token') // Clean up old format too
    localStorage.removeItem('user')
    setToken(null)
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, token, login, logout, isLoading }}>
      <div suppressHydrationWarning>
        {children}
      </div>
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}