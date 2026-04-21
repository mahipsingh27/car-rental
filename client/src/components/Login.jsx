import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLoginModal } from '../context/loginModalHooks.js'
import { apiFetch, setStoredAuth } from '../config/api'
import { setAdminToken } from '../config/adminAuth'

const Login = () => {
  const navigate = useNavigate()
  const { cancelLogin, afterLoginRedirect } = useLoginModal()
  const [state, setState] = useState('login')
  const [loading, setLoading] = useState(false)

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
  })

  const onSubmitHandler = async (event) => {
    event.preventDefault()
    setLoading(true)
    try {
      const next = afterLoginRedirect

      const trySetAdminSession = async (email, password) => {
        try {
          const adminData = await apiFetch('/api/admin/login', {
            method: 'POST',
            body: { email, password },
          })
          if (adminData?.token) {
            setAdminToken(adminData.token)
            return true
          }
        } catch {
          // Not admin creds (or admin not configured) – ignore.
        }
        return false
      }

      if (state === 'register') {
        const data = await apiFetch('/api/user/register', {
          method: 'POST',
          body: {
            name: formData.name,
            email: formData.email,
            password: formData.password,
          },
        })
        setStoredAuth({ token: data.token, user: data.user })
        const isAdmin = await trySetAdminSession(formData.email, formData.password)
        cancelLogin()
        if (next?.path) {
          navigate(next.path, { state: next.state })
        } else if (isAdmin) {
          navigate('/owner')
        }
        return
      }

      const body = { email: formData.email, password: formData.password }

      try {
        // If these are admin credentials, also store the admin token
        // so /owner dashboard opens immediately.
        const isAdmin = await trySetAdminSession(formData.email, formData.password)

        const data = await apiFetch('/api/user/login', { method: 'POST', body })
        setStoredAuth({ token: data.token, user: data.user })
        cancelLogin()
        if (next?.path) {
          navigate(next.path, { state: next.state })
        } else if (isAdmin) {
          navigate('/owner')
        }
        return
      } catch (eUser) {
        const msg = String(eUser.message || '').toLowerCase()
        const tryAdmin = msg.includes('user not found') || msg.includes('not found')
        if (!tryAdmin) {
          throw eUser
        }
        const adminData = await apiFetch('/api/admin/login', { method: 'POST', body })
        setAdminToken(adminData.token)
        cancelLogin()
        const customerOnly = ['/payment', '/my-bookings']
        if (next?.path && !customerOnly.includes(next.path)) {
          navigate(next.path, { state: next.state })
        } else if (next?.path) {
          navigate('/owner')
        } else {
          navigate('/')
        }
      }
    } catch (e) {
      alert(e.message || 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }
  return (
    <div onClick={cancelLogin} className='fixed inset-0 z-[100] flex items-center justify-center px-4 text-sm text-gray-600 bg-black/50'>
      <form onClick={(e) => e.stopPropagation()}
        onSubmit={onSubmitHandler}
        className="sm:w-87.5 w-full text-center bg-gray-900 border border-gray-800 rounded-2xl px-8">
        <h1 className="text-white text-3xl mt-10 font-medium">
          {state === 'login' ? 'Login' : 'Sign up'}
        </h1>

        <p className="text-gray-400 text-sm mt-2">Please sign in to continue</p>

        {state !== 'login' && (
          <div className="flex items-center mt-6 w-full bg-gray-800 border border-gray-700 h-12 rounded-full overflow-hidden pl-6 gap-2 ">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" className="text-gray-400" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"> <circle cx="12" cy="8" r="5" /> <path d="M20 21a8 8 0 0 0-16 0" /> </svg>
            <input type="text" name="name" placeholder="Name" className="w-full bg-transparent text-white placeholder-gray-400 border-none outline-none " value={formData.name} onChange={handleChange} required />
          </div>
        )}

        <div className="flex items-center w-full mt-4 bg-gray-800 border border-gray-700 h-12 rounded-full overflow-hidden pl-6 gap-2 ">
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" className="text-gray-400" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"> <path d="m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7" /> <rect x="2" y="4" width="20" height="16" rx="2" /> </svg>
          <input type="email" name="email" placeholder="Email id" className="w-full bg-transparent text-white placeholder-gray-400 border-none outline-none " value={formData.email} onChange={handleChange} required />
        </div>

        <div className=" flex items-center mt-4 w-full bg-gray-800 border border-gray-700 h-12 rounded-full overflow-hidden pl-6 gap-2 ">
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" className="text-gray-400" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"> <rect width="18" height="11" x="3" y="11" rx="2" ry="2" /> <path d="M7 11V7a5 5 0 0 1 10 0v4" /> </svg>
          <input type="password" name="password" placeholder="Password" minLength={8} className="w-full bg-transparent text-white placeholder-gray-400 border-none outline-none" value={formData.password} onChange={handleChange} required />
        </div>

        <div className="mt-4 text-left">
          <button type="button" className="text-sm text-indigo-400 hover:underline">
            Forget password?
          </button>
        </div>

        <button type="submit" disabled={loading} className="mt-2 w-full h-11 rounded-full text-white bg-indigo-600 hover:bg-indigo-500 transition disabled:opacity-60" >
          {loading ? 'Please wait…' : state === 'login' ? 'Login' : 'Sign up'}
        </button>

        <p onClick={() => setState((prev) => (prev === 'login' ? 'register' : 'login'))} className="text-gray-400 text-sm mt-3 mb-11 cursor-pointer" >
          {state === 'login' ? "Don't have an account?" : 'Already have an account?'}
          <span className="text-indigo-400 hover:underline ml-1">click here</span>
        </p>
      </form>
    </div>
  )
}

export default Login
