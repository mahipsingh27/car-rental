import { useContext } from 'react'
import { LoginModalContext } from './loginModalContext.js'

export function useLoginModal() {
  const ctx = useContext(LoginModalContext)
  if (!ctx) {
    throw new Error('useLoginModal must be used within LoginModalProvider')
  }
  return ctx
}
