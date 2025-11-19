import { useState, useEffect } from 'react'
import { createClient } from './utils/supabase/client'
import { AuthPage } from './components/AuthPage'
import { TeacherDashboard } from './components/TeacherDashboard'
import { StudentDashboard } from './components/StudentDashboard'
import { Toaster } from './components/ui/sonner'
import { motion } from 'framer-motion'

export default function App() {
  const [user, setUser] = useState<any>(null)
  const [token, setToken] = useState<string>('')
  const [loading, setLoading] = useState(true)

  const supabase = createClient()

  useEffect(() => {
    checkSession()
  }, [])

  const checkSession = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession()
      
      if (session?.user) {
        const userProfile = {
          id: session.user.id,
          email: session.user.email,
          name: session.user.user_metadata?.name || session.user.email?.split('@')[0],
          role: session.user.user_metadata?.role || 'student'
        }
        setUser(userProfile)
        setToken(session.access_token)
      }
    } catch (error) {
      console.error('Session check error:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleAuthSuccess = (userData: any, accessToken: string) => {
    setUser(userData)
    setToken(accessToken)
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
    setUser(null)
    setToken('')
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-solid border-indigo-600 border-r-transparent"></div>
          <p className="mt-4 text-gray-600">Loading EduPulse...</p>
        </div>
      </div>
    )
  }

  if (!user) {
    return (
      <>
        <AuthPage onAuthSuccess={handleAuthSuccess} />
        <Toaster />
      </>
    )
  }

  return (
    <motion.main className="min-h-screen animated-bg p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.7 }}>
      {user.role === 'teacher' ? (
        <TeacherDashboard user={user} token={token} onLogout={handleLogout} />
      ) : (
        <StudentDashboard user={user} token={token} onLogout={handleLogout} />
      )}
      <Toaster />
    </motion.main>
  )
}
