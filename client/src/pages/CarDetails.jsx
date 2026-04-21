import React, { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { assets } from '../assets/assets'
import Loader from '../components/Loader'
import { apiFetch, carImageSrc, getStoredAuth } from '../config/api'
import { useLoginModal } from '../context/loginModalHooks.js'

const CarDetails = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const { openLogin } = useLoginModal()
  const [car, setCar] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const currency = import.meta.env.VITE_CURRENCY

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      setLoading(true)
      setError('')
      try {
        const data = await apiFetch(`/api/cars/${encodeURIComponent(id)}`)
        if (!cancelled) setCar(data.car)
      } catch (e) {
        if (!cancelled) {
          setCar(null)
          setError(e.message || 'Could not load this car')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [id])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!car) return
    const formData = new FormData(e.target)
    const pickupDate = formData.get('pickupDate')
    const returnDate = formData.get('returnDate')

    if (!getStoredAuth()?.token) {
      openLogin({
        path: '/payment',
        state: {
          carId: String(car._id),
          carName: `${car.brand} ${car.model}`,
          pricePerDay: Number(car.pricePerDay) || 0,
          pickupDate: String(pickupDate),
          returnDate: String(returnDate),
        },
      })
      return
    }

    navigate('/payment', {
      state: {
        carId: String(car._id),
        carName: `${car.brand} ${car.model}`,
        pricePerDay: Number(car.pricePerDay) || 0,
        pickupDate: String(pickupDate),
        returnDate: String(returnDate),
      },
    })
  }

  const bookable = car && (car.isAvailable ?? car.isAvaliable ?? true)
  const imageSrc = car ? carImageSrc(car.image) : ''

  if (loading) {
    return <Loader/>
  }

  if (error || !car) {
    return (
      <div className='px-6 md:px-16 lg:px-24 xl:px-32 mt-16 max-w-xl'>
        <p className='text-gray-700'>{error || 'This car could not be found.'}</p>
        <button
          type='button'
          onClick={() => navigate('/cars')}
          className='mt-6 px-6 py-2 bg-primary text-white rounded-lg cursor-pointer'
        >
          Browse available cars
        </button>
      </div>
    )
  }

  return (
    <div className='px-6 md:px-16 lg:px-24 xl:px-32 mt-16'>
      <button onClick={() => navigate(-1)} className='flex items-center gap-2 mb-6 text-gray-500 cursor-pointer'>
        <img src={assets.arrow_icon} alt="" className='rotate-180 opacity-65'/>
        Back to all cars
      </button>
      {!bookable && (
        <p className='mb-4 text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-4 py-3'>
          This vehicle is not available for booking right now.
        </p>
      )}
      <div className='grid grid-cols-1 lg:grid-cols-3 gap-8 lg:gap-12'>
        <div className='lg:col-span-2'>
          <img src={imageSrc} alt="" className='w-full h-auto md:max-h-100 object-cover rounded-xl mb-6 shadow-md' />
          <div className='space-y-6'>
            <div>
              <h1 className='text-3xl font-bold'>{car.brand} {car.model}</h1>
              <p className='text-gray-500 text-lg'>{car.category} . {car.year}</p>
            </div>
            <hr className='border-corderColor my-6'/>
            <div className='grid grid-cols-2 sm:grid-cols-4 gap-4'>
              {[
                { icon: assets.users_icon, text: `${car.seating_capacity} Seats` },
                { icon: assets.fuel_icon, text: car.fuel_type },
                { icon: assets.car_icon, text: car.transmission },
                { icon: assets.location_icon, text: car.location },
              ].map(({ icon, text }) => (
                <div key={text} className='flex flex-col items-center bg-light p-4 rounded-lg'>
                  <img src={icon} alt="" className='h-5 mb-2'/>
                  {text}
                </div>
              ))}
            </div>
            <div>
              <h1 className='text-xl font-medium mb-3'>Description</h1>
              <p className='text-gray-500'>{car.description}</p>
            </div>
            <div>
              <h1 className='text-xl font-medium mb-3'>Features</h1>
              <ul className='grid grid-cols-1 sm:grid-cols-2 gap-2'>
                {['360 Camera', 'Bluetooth', 'GPS', 'Heated Seats', 'Rear View Mirrors'].map((item) => (
                  <li key={item} className='flex items-center text-gray-500'>
                    <img src={assets.check_icon} alt="" className='h-4 mr-2'/>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
        <form onSubmit={handleSubmit} className='shadow-lg h-max sticky top-18 rounded-xl p-6 space-y-6 text-gray-500'>
          <p className='flex items-center justify-between text-2xl text-gray-800 font-semibold'>{currency}{car.pricePerDay}<span className='text-base text-gray-400 font-normal'>per day</span></p>
          <hr className='border-borderColor my-6'/>
          <div className='flex flex-col gap-2'>
            <label htmlFor="pickup-date">Pickup Date</label>
            <input type="date" className='border border-borderColor px-3 py-2 rounded-lg' required id='puckup-date' name='pickupDate' min={new Date().toISOString().split('T')[0]}/>
          </div>
          <div className='flex flex-col gap-2'>
            <label htmlFor="return-date">Return Date</label>
            <input type="date" className='border border-borderColor px-3 py-2 rounded-lg' required id='return-date' name='returnDate'/>
          </div>
          <button
            type='submit'
            disabled={!bookable}
            className='w-full bg-primary hover:bg-primary-dull transition-all py-3 font-medium text-white rounded-xl cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed'
          >
            Book Now
          </button>
          <p className='text-center text-sm'>No credit card required</p>
        </form>
      </div>
    </div>
  )
}

export default CarDetails
