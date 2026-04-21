import React, { useCallback, useMemo, useState } from 'react'
import { LoginModalContext } from './loginModalContext.js'

export function LoginModalProvider({ children }) {
  const [showLogin, setShowLogin] = useState(false)
  const [afterLoginRedirect, setAfterLoginRedirect] = useState(null)

  const openLogin = useCallback((redirect) => {
    setAfterLoginRedirect(redirect ?? null)
    setShowLogin(true)
  }, [])

  const cancelLogin = useCallback(() => {
    setShowLogin(false)
    setAfterLoginRedirect(null)
  }, [])

  const value = useMemo(
    () => ({
      showLogin,
      setShowLogin,
      afterLoginRedirect,
      setAfterLoginRedirect,
      openLogin,
      cancelLogin,
    }),
    [showLogin, afterLoginRedirect, openLogin, cancelLogin],
  )

  return <LoginModalContext.Provider value={value}>{children}</LoginModalContext.Provider>
}
