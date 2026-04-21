import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { apiFetch, getApiBase, getCarRentalUser, getStoredAuth } from '../config/api'
import { useLoginModal } from '../context/loginModalHooks.js'

const paymentMethods = [
  { id: 'cod', label: 'Cash on Delivery' },
  { id: 'stripe', label: 'Stripe' },
  { id: 'razorpay', label: 'Razorpay' },
]

function computeRentalTotal(draft) {
  if (!draft) return null
  const { pricePerDay, pickupDate, returnDate } = draft
  if (pricePerDay == null || !pickupDate || !returnDate) return null
  const pickup = new Date(pickupDate)
  const ret = new Date(returnDate)
  if (Number.isNaN(pickup.getTime()) || Number.isNaN(ret.getTime()) || ret < pickup) return null
  const diffMs = ret - pickup
  const days = Math.max(1, Math.ceil(diffMs / (24 * 60 * 60 * 1000)))
  const perDay = Number(pricePerDay)
  if (!Number.isFinite(perDay) || perDay <= 0) return null
  return perDay * days
}

const Payment = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const { openLogin } = useLoginModal()
  const prompted = useRef(false)

  const checkoutDraft = useMemo(() => {
    const s = location.state
    if (!s || typeof s !== 'object') return null
    if (s.carId == null || !s.pickupDate || !s.returnDate) return null
    return {
      carId: String(s.carId),
      carName: s.carName != null ? String(s.carName) : '',
      pricePerDay: Number(s.pricePerDay) || 0,
      pickupDate: String(s.pickupDate),
      returnDate: String(s.returnDate),
    }
  }, [location.state])

  const auth = getStoredAuth()
  const savedUser = getCarRentalUser()

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    mobile: '',
    paymentMethod: 'cod',
  })
  const [payLoading, setPayLoading] = useState(false)

  const totalAmount = useMemo(() => computeRentalTotal(checkoutDraft), [checkoutDraft])
  const apiBase = getApiBase()

  useEffect(() => {
    if (location.pathname !== '/payment') {
      prompted.current = false
      return
    }
    const token = getStoredAuth()?.token
    if (token) {
      prompted.current = false
      return
    }
    if (prompted.current) return
    prompted.current = true
    const st = location.state && typeof location.state === 'object' ? location.state : null
    openLogin({ path: '/payment', state: st })
    navigate('/', { replace: true })
  }, [location.pathname, location.state, openLogin, navigate])

  useEffect(() => {
    if (savedUser?.email) {
      setFormData((prev) => ({
        ...prev,
        email: prev.email || savedUser.email,
        name: prev.name || savedUser.name || '',
      }))
    }
  }, [savedUser])

  const handleChange = (event) => {
    const { name, value } = event.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const { paymentMethod } = formData

    if (!checkoutDraft) {
      alert('No rental in progress. Choose a car and dates from the Cars page.')
      navigate('/cars', { replace: true })
      return
    }

    const { carId, pickupDate, returnDate, carName } = checkoutDraft

    if (!carId || !pickupDate || !returnDate) {
      alert('Missing booking details. Please go back to the car page and book again.')
      return
    }

    if (!['cod', 'stripe', 'razorpay'].includes(paymentMethod)) {
      alert('Invalid payment option. Please pick Cash on Delivery, Stripe, or Razorpay.')
      return
    }

    if (paymentMethod === 'cod') {
      setPayLoading(true)
      try {
        await apiFetch('/api/bookings', {
          method: 'POST',
          body: {
            carId,
            pickupDate,
            returnDate,
            paymentMethod: 'cod',
          },
        })
        navigate('/my-bookings', { replace: true, state: null })
      } catch (err) {
        alert(err.message || 'Could not create booking.')
      } finally {
        setPayLoading(false)
      }
      return
    }

    if (totalAmount == null || totalAmount <= 0) {
      alert('Could not compute rental total. Check pickup/return dates and daily price, then try again from the car page.')
      return
    }

    if (!apiBase) {
      alert('VITE_API_URL is not set. Add it to your client .env (e.g. http://localhost:3000) for online payment.')
      return
    }

    setPayLoading(true)
    try {
      const { booking } = await apiFetch('/api/bookings', {
        method: 'POST',
        body: {
          carId,
          pickupDate,
          returnDate,
          paymentMethod,
        },
      })
      const bookingId = booking?._id

      const payload = {
        amount: Number(totalAmount),
        email: formData.email,
        name: formData.name,
        mobile: formData.mobile,
        carName,
        carId,
        pickupDate,
        returnDate,
        bookingId,
      }

      const path =
        paymentMethod === 'stripe'
          ? '/api/payment/stripe/create-checkout-session'
          : '/api/payment/razorpay/create-payment-link'

      const res = await fetch(`${apiBase}${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(auth?.token ? { Authorization: auth.token } : {}) },
        body: JSON.stringify(payload),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(data.error || data.message || res.statusText || 'Payment start failed')
      }
      if (!data.url) {
        throw new Error('Server did not return a payment URL.')
      }
      window.location.assign(data.url)
    } catch (err) {
      alert(err.message || 'Could not start payment.')
    } finally {
      setPayLoading(false)
    }
  }

  if (!auth?.token) return null

  if (!checkoutDraft) {
    return (
      <div className='px-6 md:px-16 lg:px-24 xl:px-32 mt-16 mb-16'>
        <div className='max-w-2xl mx-auto border border-borderColor rounded-xl p-6 md:p-8 shadow-sm'>
          <h1 className='text-2xl font-semibold text-gray-800'>No rental in progress</h1>
          <p className='text-gray-500 mt-3'>
            There is no active checkout. If you left the payment page before paying, your draft was cleared. Choose a car
            and book again.
          </p>
          <div className='mt-8 flex flex-wrap gap-4'>
            <Link
              to='/cars'
              className='inline-flex items-center justify-center px-6 py-2.5 bg-primary text-white rounded-lg font-medium'
            >
              Browse cars
            </Link>
            <Link to='/my-bookings' className='inline-flex items-center justify-center px-6 py-2.5 border border-borderColor rounded-lg font-medium'>
              My bookings
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const { carName, pickupDate, returnDate } = checkoutDraft

  return (
    <div className='px-6 md:px-16 lg:px-24 xl:px-32 mt-16 mb-16'>
      <div className='max-w-2xl mx-auto border border-borderColor rounded-xl p-6 md:p-8 shadow-sm'>
        <h1 className='text-2xl font-semibold text-gray-800'>Payment Gateway</h1>
        <p className='text-gray-500 mt-2'>
          Enter your details and choose a payment option to confirm your car booking.
        </p>

        {(carName || pickupDate || returnDate) && (
          <div className='mt-6 p-4 bg-light rounded-lg text-sm text-gray-700 space-y-1'>
            {carName && <p><span className='font-medium'>Car:</span> {carName}</p>}
            {pickupDate && <p><span className='font-medium'>Pickup:</span> {pickupDate}</p>}
            {returnDate && <p><span className='font-medium'>Return:</span> {returnDate}</p>}
            {totalAmount != null && (
              <p className='pt-2 border-t border-borderColor mt-2'>
                <span className='font-medium'>Estimated total:</span>{' '}
                {import.meta.env.VITE_CURRENCY}
                {totalAmount.toFixed(2)}
              </p>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className='mt-6 space-y-5'>
          <div className='flex flex-col gap-2'>
            <label htmlFor='name'>Full Name</label>
            <input
              id='name'
              name='name'
              type='text'
              required
              value={formData.name}
              onChange={handleChange}
              className='border border-borderColor px-3 py-2 rounded-lg'
              placeholder='Enter your name'
            />
          </div>

          <div className='flex flex-col gap-2'>
            <label htmlFor='email'>Email</label>
            <input
              id='email'
              name='email'
              type='email'
              required
              value={formData.email}
              onChange={handleChange}
              className='border border-borderColor px-3 py-2 rounded-lg'
              placeholder='Enter your email'
            />
          </div>

          <div className='flex flex-col gap-2'>
            <label htmlFor='mobile'>Mobile Number</label>
            <input
              id='mobile'
              name='mobile'
              type='tel'
              required
              value={formData.mobile}
              onChange={handleChange}
              className='border border-borderColor px-3 py-2 rounded-lg'
              placeholder='Enter your mobile number'
            />
          </div>

          <div className='space-y-3'>
            <p className='font-medium text-gray-800'>Select Payment Option</p>
            {paymentMethods.map((method) => (
              <label key={method.id} className='flex items-center gap-3 border border-borderColor rounded-lg px-3 py-2 cursor-pointer'>
                <input
                  type='radio'
                  name='paymentMethod'
                  value={method.id}
                  checked={formData.paymentMethod === method.id}
                  onChange={handleChange}
                />
                <span>{method.label}</span>
              </label>
            ))}
          </div>

          <button
            type='submit'
            disabled={payLoading}
            className='w-full bg-primary hover:bg-primary-dull transition-all py-3 font-medium text-white rounded-xl cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed'
          >
            {payLoading ? 'Please wait…' : 'Proceed to Pay'}
          </button>
        </form>
      </div>
    </div>
  )
}

export default Payment
