import React, { useEffect, useState } from 'react'
import Title from '../components/Title'
import { assets } from '../assets/assets'
import CarCard from '../components/CarCard'
import { apiFetch } from '../config/api'

const Cars = () => {
  const [input, setInput] = useState('')
  const [cars, setCars] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    const delay = input.trim() ? 300 : 0
    const timer = setTimeout(() => {
      ;(async () => {
        setLoading(true)
        setError('')
        try {
          const q = input.trim()
          const path = q ? `/api/cars?search=${encodeURIComponent(q)}` : '/api/cars'
          const data = await apiFetch(path)
          if (!cancelled) setCars(data.cars || [])
        } catch (e) {
          if (!cancelled) {
            setCars([])
            setError(e.message || 'Could not load cars')
          }
        } finally {
          if (!cancelled) setLoading(false)
        }
      })()
    }, delay)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [input])

  return (
    <div>
      <div className='flex flex-col items-center py-20 bg-light max-md:px-4'>
        <Title title='Available Cars' subTitle='Browse our selection of available premium vehicles'/>
        <div className='flex items-center bg-white px-4 mt-6 max-w-140 w-full h-12 rounded-full shadow'>
          <img src={assets.search_icon} alt="" className='w-4.5 h-4.5 mr-2'/>
          <input
            onChange={(e) => setInput(e.target.value)}
            value={input}
            type='text'
            placeholder='Search by make, model or feature.'
            className='w-full h-full outline-none text-gray-500'
          />
          <img src={assets.filter_icon} alt="" className='w-4.5 h-4.5 ml-2'/>
        </div>
      </div>
      <div className='px-6 md:px-16 lg:px-24 xl:px-32 mt-10'>
        {error && (
          <p className='text-red-600 text-sm max-w-7xl mx-auto xl:px-20 mb-4'>{error}</p>
        )}
        <p className='text-gray-500 xl:px-20 max-w-7xl mx-auto'>
          {loading ? 'Loading…' : `Showing ${cars.length} car${cars.length === 1 ? '' : 's'}`}
        </p>
        {!loading && !error && cars.length === 0 && (
          <p className='text-gray-500 mt-8 max-w-7xl mx-auto xl:px-20'>
            No vehicles match your search. Cars listed here come from your database — add them in the admin dashboard under Add car.
          </p>
        )}
        <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 mt-4 xl:px-20 max-w-7xl mx-auto'>
          {cars.map((car, index) => (
            <div key={car._id || index}>
              <CarCard car={car}/>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default Cars
