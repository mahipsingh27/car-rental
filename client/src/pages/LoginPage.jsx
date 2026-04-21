import React, { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useLoginModal } from '../context/loginModalHooks.js'

const LoginPage = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const { openLogin } = useLoginModal()

  useEffect(() => {
    const from = location.state?.from
    if (from === '/payment') {
      openLogin({ path: '/payment', state: location.state?.bookingData || {} })
    } else if (from) {
      openLogin({ path: from, state: location.state })
    } else {
      openLogin(null)
    }
    navigate('/', { replace: true })
  }, [location.state, navigate, openLogin])

  return null
}

export default LoginPage
