import { createContext, useContext, useState, useEffect } from 'react'
import { authApi } from '../services/authApi'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const stored = localStorage.getItem('daksh-user')
      return stored ? JSON.parse(stored) : null
    } catch {
      return null
    }
  })

  const [onboardingComplete, setOnboardingComplete] = useState(() => {
    try {
      const storedUser = localStorage.getItem('daksh-user')
      if (!storedUser) return false
      const parsed = JSON.parse(storedUser)
      if (parsed.profile?.is_onboarded) return true
      return localStorage.getItem(`daksh-onboarding-${parsed.id}`) === 'true'
    } catch {
      return false
    }
  })

  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem('daksh_access_token')))

  // Hydrate user profile from backend on app load if token exists
  useEffect(() => {
    const token = localStorage.getItem('daksh_access_token')
    if (token) {
      authApi.getCurrentUser()
        .then((userData) => {
          if (userData && userData.email) {
            setUser(userData)
            localStorage.setItem('daksh-user', JSON.stringify(userData))
            if (userData.profile?.is_onboarded) {
              setOnboardingComplete(true)
            }
          }
        })
        .catch((err) => {
          console.warn('Backend user profile hydration note:', err.message)
        })
        .finally(() => {
          setLoading(false)
        })
    } else {
      setLoading(false)
    }
  }, [])

  const login = async (email, password) => {
    if (!email || !password) throw new Error('Invalid credentials')

    const normalizedEmail = email.trim().toLowerCase()
    const savedCustomName = localStorage.getItem(`daksh_display_name_${normalizedEmail}`)

    try {
      const res = await authApi.login(email, password)
      const baseUser = res.user || {
        id: 'u_' + btoa(normalizedEmail).replace(/[^a-zA-Z0-9]/g, '').slice(0, 12),
        email: normalizedEmail,
        name: email.split('@')[0],
      }
      const resolvedName =
        savedCustomName ||
        baseUser.profile?.full_name ||
        baseUser.profile?.first_name ||
        baseUser.name ||
        email.split('@')[0]
      const activeUser = {
        ...baseUser,
        name: resolvedName,
        profile: {
          ...(baseUser.profile || {}),
          first_name: savedCustomName || baseUser.profile?.first_name || resolvedName,
          full_name: savedCustomName || baseUser.profile?.full_name || resolvedName,
        },
      }
      setUser(activeUser)
      localStorage.setItem('daksh-user', JSON.stringify(activeUser))
      localStorage.setItem(`daksh-onboarding-${activeUser.id}`, 'true')
      setOnboardingComplete(true)
      return activeUser
    } catch (err) {
      if (err.isNetworkError) {
        console.warn('Backend unavailable, falling back to local demo session:', err.message)
        const userId = 'u_' + btoa(normalizedEmail).replace(/[^a-zA-Z0-9]/g, '').slice(0, 12)
        const resolvedName = savedCustomName || email.split('@')[0]
        const activeUser = {
          id: userId,
          email: normalizedEmail,
          name: resolvedName,
          profile: { first_name: resolvedName, full_name: resolvedName },
        }
        setUser(activeUser)
        localStorage.setItem('daksh-user', JSON.stringify(activeUser))
        localStorage.setItem(`daksh-onboarding-${userId}`, 'true')
        setOnboardingComplete(true)
        return activeUser
      }
      throw err
    }
  }

  const signup = async (emailOrPayload, passwordArg, extraData = {}) => {
    const isObj = emailOrPayload && typeof emailOrPayload === 'object'
    const email = isObj ? emailOrPayload.email : emailOrPayload
    const password = isObj ? emailOrPayload.password : passwordArg
    const confirmPassword = isObj ? emailOrPayload.confirm_password : (extraData.confirm_password || password)
    const firstName =
      (isObj ? (emailOrPayload.first_name || emailOrPayload.firstName) : (extraData.first_name || extraData.firstName)) ||
      (typeof email === 'string' && email.includes('@') ? email.split('@')[0] : '') ||
      'Candidate'
    const lastName =
      (isObj ? (emailOrPayload.last_name || emailOrPayload.lastName) : (extraData.last_name || extraData.lastName)) ||
      'User'

    if (!email || !password) throw new Error('Please fill all fields')

    try {
      const res = await authApi.register({
        email,
        password,
        confirm_password: confirmPassword || password,
        first_name: firstName,
        last_name: lastName,
      })
      const newUser = res.user || {
        id: 'u_' + btoa(email.toLowerCase()).replace(/[^a-zA-Z0-9]/g, '').slice(0, 12),
        email,
        name: firstName,
      }
      localStorage.removeItem(`daksh-onboarding-${newUser.id}`)
      localStorage.removeItem('daksh-onboarding-complete')
      setOnboardingComplete(false)
      setUser(newUser)
      return newUser
    } catch (err) {
      if (err.isNetworkError) {
        console.warn('Backend unavailable, falling back to local demo session:', err.message)
        const userId = 'u_' + btoa(email.toLowerCase()).replace(/[^a-zA-Z0-9]/g, '').slice(0, 12)
        const newUser = { id: userId, email, name: firstName }
        localStorage.removeItem(`daksh-onboarding-${userId}`)
        localStorage.removeItem('daksh-onboarding-complete')
        setOnboardingComplete(false)
        setUser(newUser)
        localStorage.setItem('daksh-user', JSON.stringify(newUser))
        return newUser
      }
      throw err
    }
  }

  const logout = async () => {
    await authApi.logout()
    setUser(null)
    setOnboardingComplete(false)
    localStorage.removeItem('daksh-user')
  }

  const completeOnboarding = (updatedUser) => {
    if (updatedUser) {
      setUser(updatedUser)

      setOnboardingComplete(Boolean(updatedUser?.profile?.is_onboarded))
      localStorage.setItem('daksh-user', JSON.stringify(updatedUser))
    } else {
      setOnboardingComplete(true)
    }
  }
  const updateDisplayName = (newName) => {
    const trimmed = String(newName || '').trim()
    if (!trimmed) return

    setUser((prev) => {
      if (!prev) return prev
      const updated = {
        ...prev,
        name: trimmed,
        profile: {
          ...(prev.profile || {}),
          first_name: trimmed,
          full_name: trimmed,
        },
      }
      try {
        localStorage.setItem('daksh-user', JSON.stringify(updated))
        if (prev.email) {
          localStorage.setItem(`daksh_display_name_${prev.email.trim().toLowerCase()}`, trimmed)
        }
        const onboardingRaw = localStorage.getItem('daksh-onboarding-data-v4')
        if (onboardingRaw) {
          const parsedOnboarding = JSON.parse(onboardingRaw)
          parsedOnboarding.first_name = trimmed
          localStorage.setItem('daksh-onboarding-data-v4', JSON.stringify(parsedOnboarding))
        }
      } catch (e) {
        console.warn('Failed to persist display name:', e)
      }
      return updated
    })
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        onboardingComplete,
        login,
        signup,
        logout,
        completeOnboarding,
        updateDisplayName,
      }}
    >
      {!loading && children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
