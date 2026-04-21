import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getApiBase } from '../../config/api'
import { clearAdminToken, getAdminToken, setAdminToken } from '../../config/adminAuth'

const AdminGate = ({ children }) => {
  const navigate = useNavigate()
  const [token, setToken] = useState(() => getAdminToken())
  const [sessionChecked, setSessionChecked] = useState(() => !getAdminToken())
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const apiBase = getApiBase()

  useEffect(() => {
    const t = getAdminToken()
    if (!t || !apiBase) {
      setSessionChecked(true)
      return
    }
    let cancelled = false
    ;(async () => {
      try {
        const res = await fetch(`${apiBase}/api/admin/me`, {
          headers: { Authorization: t },
        })
        const data = await res.json().catch(() => ({}))
        if (cancelled) return
        if (!res.ok || data.success === false) {
          clearAdminToken()
          setToken(null)
          if (data.message) setError(data.message)
        }
      } catch {
        if (!cancelled) {
          clearAdminToken()
          setToken(null)
        }
      } finally {
        if (!cancelled) setSessionChecked(true)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [apiBase])

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      if (!apiBase) {
        throw new Error('Set VITE_API_URL in client .env to your server URL.')
      }
      const res = await fetch(`${apiBase}/api/admin/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data.success || !data.token) {
        throw new Error(data.message || 'Login failed')
      }
      setAdminToken(data.token)
      setToken(data.token)
      setSessionChecked(true)
    } catch (err) {
      setError(err.message || 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  const logoutAdmin = () => {
    clearAdminToken()
    setToken(null)
    setSessionChecked(true)
    setError('')
    setEmail('')
    setPassword('')
    navigate('/', { replace: true })
  }

  if (!sessionChecked) {
    return (
      <div className='min-h-screen flex items-center justify-center px-4 bg-gray-50 text-gray-600 text-sm'>
        Checking admin session…
      </div>
    )
  }

  if (!token) {
    return (
      <div className='min-h-screen flex flex-col items-center justify-center px-4 bg-gray-50 text-gray-700'>
        <p className='text-sm text-gray-500 mb-6 max-w-md text-center'>
          Admin dashboard. Sign in with the same <strong>ADMIN_EMAIL</strong> and <strong>ADMIN_PASSWORD</strong> as in your server <code className='text-xs'>.env</code> (restart the server after you change them). Email is matched case-insensitively.
        </p>
        <form onSubmit={submit} className='w-full max-w-sm border border-gray-200 rounded-xl p-6 bg-white shadow-sm space-y-4'>
          {error && <p className='text-sm text-red-600'>{error}</p>}
          <div>
            <label className='text-xs text-gray-500'>Email</label>
            <input
              type='email'
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className='mt-1 w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none'
            />
          </div>
          <div>
            <label className='text-xs text-gray-500'>Password</label>
            <input
              type='password'
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className='mt-1 w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none'
            />
          </div>
          <button
            type='submit'
            disabled={loading}
            className='w-full py-2 rounded-lg bg-gray-900 text-white text-sm font-medium disabled:opacity-60'
          >
            {loading ? 'Signing in…' : 'Sign in as admin'}
          </button>
        </form>
      </div>
    )
  }

  return (
    <>
      <div className='flex justify-end px-4 py-2 border-b border-borderColor bg-white'>
        <button type='button' onClick={logoutAdmin} className='text-xs text-gray-500 underline cursor-pointer'>
          Admin sign out
        </button>
      </div>
      {children}
    </>
  )
}

export default AdminGate
