import React, { useEffect, useRef, useState } from 'react'
import { assets } from '../assets/assets'
import Title from '../components/Title'
import { apiFetch, carImageSrc, getStoredAuth } from '../config/api'
import { useLoginModal } from '../context/loginModalHooks.js'
import { useNavigate } from 'react-router-dom'

const MyBookings = () => {
  const navigate = useNavigate()
  const { openLogin } = useLoginModal()
  const prompted = useRef(false)
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const currency = import.meta.env.VITE_CURRENCY

  const fetchMyBookings = async () => {
    setLoading(true)
    setError('')
    try {
      const data = await apiFetch('/api/bookings/my')
      setBookings(data.bookings || [])
    } catch (e) {
      setError(e.message || 'Could not load bookings')
      setBookings([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (getStoredAuth()?.token) {
      prompted.current = false
      fetchMyBookings()
      return
    }
    if (prompted.current) return
    prompted.current = true
    openLogin({ path: '/my-bookings' })
    navigate('/', { replace: true })
  }, [navigate, openLogin])

  if (!getStoredAuth()?.token) return null

  const formatDate = (d) => {
    if (!d) return ''
    const s = typeof d === 'string' ? d : new Date(d).toISOString()
    return s.split('T')[0]
  }

  const statusClass = (status) => {
    if (status === 'confirmed') return 'bg-green-400/15 text-green-600'
    if (status === 'cancelled') return 'bg-red-400/15 text-red-600'
    return 'bg-amber-400/15 text-amber-700'
  }

  return (
    <div className='px-6 md:px-16 lg:px-24 xl:px-32 2xl:px-48 mt-16 text-sm max-w-7xl'>
      <Title title='My Bookings'
        subTitle='View and manage your upcoming and past bookings'
        align='left'/>
      {loading && <p className='text-gray-500 mt-6'>Loading your bookings…</p>}
      {error && <p className='text-red-600 mt-4'>{error}</p>}
      {!loading && !error && bookings.length === 0 && (
        <p className='text-gray-500 mt-12'>You have no bookings yet.</p>
      )}
      <div>
        {bookings.map((booking, index) => (
          <div key={booking._id} className='grid grid-cols-1 md:grid-cols-4 gap-6 p-6 border border-borderColor rounded-lg mt-5 first:mt-12'>
            <div className='md:col-span-1'>
              <div className='rounded-md overflow-hidden mb-3'>
                <img src={carImageSrc(booking.car?.image)} alt="" className='w-full h-auto aspect-video object-cover'/>
              </div>
              <p className='text-lg font-medium mt-2'>{booking.car?.brand} {booking.car?.model}</p>
              <p className='text-gray-500'>{booking.car?.year} . {booking.car?.category} . {booking.car?.location}</p>
            </div>
            <div className='md:col-span-2'>
              <div className='flex items-center gap-2 flex-wrap'>
                <p className='px-3 py-1.5 bg-light rounded'>Booking #{index + 1}</p>
                <p className={`px-3 py-1 text-xs rounded-full ${statusClass(booking.status)}`}>{booking.status}</p>
                {booking.paymentMethod && (
                  <p className='px-3 py-1 text-xs rounded-full bg-gray-100 text-gray-600'>{booking.paymentMethod}</p>
                )}
              </div>
              <div className='flex items-start gap-2 mt-3'>
                <img src={assets.calendar_icon_colored} alt="" className='w-4 h-4 mt-1'/>
                <div>
                  <p className='text-gray-500'>Rental Period</p>
                  <p>{formatDate(booking.pickupDate)} to {formatDate(booking.returnDate)}</p>
                </div>
              </div>
              <div className='flex items-start gap-2 mt-3'>
                <img src={assets.location_icon_colored} alt="" className='w-4 h-4 mt-1'/>
                <div>
                  <p className='text-gray-500'>Pickup Location</p>
                  <p>{booking.car?.location}</p>
                </div>
              </div>
            </div>
            <div className='md:col-span-1 flex flex-col justify-between gap-6'>
              <div className='text-sm text-gray-500 text-right'>
                <p>Total Price</p>
                <h1 className='text-2xl font-semibold text-primary'>
                  {currency}{Number(booking.totalPrice ?? 0).toLocaleString('en-IN')}
                </h1>
                <p>Booked on {formatDate(booking.createdAt)}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default MyBookings
