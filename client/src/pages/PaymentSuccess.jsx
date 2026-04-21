import React, { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { apiFetch, getStoredAuth } from '../config/api'

const PaymentSuccess = () => {
  const [params] = useSearchParams()
  const provider = params.get('provider')
  const sessionId = params.get('session_id')
  const bookingId = params.get('bookingId')
  const razorpayPaymentId = params.get('razorpay_payment_id')
  const razorpayPaymentLinkStatus = params.get('razorpay_payment_link_status')

  const [confirmError, setConfirmError] = useState('')
  const [confirming, setConfirming] = useState(!!bookingId)

  const providerLabel =
    provider === 'stripe' ? 'Stripe' : provider === 'razorpay' ? 'Razorpay' : 'Online'

  useEffect(() => {
    if (!bookingId || !getStoredAuth()?.token) {
      setConfirming(false)
      return
    }
    let cancelled = false
    ;(async () => {
      setConfirmError('')
      try {
        await apiFetch('/api/bookings/confirm-payment', {
          method: 'POST',
          body: {
            bookingId,
            provider,
            sessionId: sessionId || undefined,
            razorpay_payment_id: razorpayPaymentId || undefined,
            razorpay_payment_link_status: razorpayPaymentLinkStatus || undefined,
          },
        })
      } catch (e) {
        if (!cancelled) setConfirmError(e.message || 'Could not confirm booking')
      } finally {
        if (!cancelled) setConfirming(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [bookingId, provider, sessionId, razorpayPaymentId, razorpayPaymentLinkStatus])

  return (
    <div className='px-6 md:px-16 lg:px-24 xl:px-32 mt-16 mb-16'>
      <div className='max-w-xl mx-auto border border-borderColor rounded-xl p-8 text-center shadow-sm'>
        <h1 className='text-2xl font-semibold text-gray-800'>Payment completed</h1>
        <p className='text-gray-500 mt-3'>Thank you. Your {providerLabel} payment was received.</p>
        {confirming && <p className='text-sm text-gray-500 mt-4'>Confirming your booking…</p>}
        {confirmError && <p className='text-sm text-red-600 mt-4'>{confirmError}</p>}
        {(sessionId || razorpayPaymentId) && (
          <p className='text-xs text-gray-400 mt-4 break-all'>
            Reference: {sessionId || razorpayPaymentId}
          </p>
        )}
        <Link
          to='/my-bookings'
          className='inline-block mt-8 bg-primary hover:bg-primary-dull transition-all px-8 py-3 font-medium text-white rounded-xl'
        >
          View my bookings
        </Link>
      </div>
    </div>
  )
}

export default PaymentSuccess
