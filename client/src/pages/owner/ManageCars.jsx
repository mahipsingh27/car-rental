import React, { useCallback, useEffect, useState } from 'react'
import { assets } from '../../assets/assets'
import Title from '../../components/owner/Title'
import { carImageSrc, getApiBase } from '../../config/api'
import { getAdminToken } from '../../config/adminAuth'

const ManageCars = () => {
  const currency = import.meta.env.VITE_CURRENCY
  const [cars, setCars] = useState([])
  const [loading, setLoading] = useState(true)

  const fetchOwnerCars = useCallback(async () => {
    const apiBase = getApiBase()
    const token = getAdminToken()
    if (!apiBase || !token) {
      setCars([])
      return
    }
    try {
      const res = await fetch(`${apiBase}/api/admin/cars`, {
        headers: { Authorization: token },
      })
      const data = await res.json().catch(() => ({}))
      if (data.success && Array.isArray(data.cars)) setCars(data.cars)
      else setCars([])
    } catch {
      setCars([])
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      setLoading(true)
      await fetchOwnerCars()
      if (!cancelled) setLoading(false)
    })()
    return () => {
      cancelled = true
    }
  }, [fetchOwnerCars])

  const removeApiCar = async (id) => {
    if (!window.confirm('Remove this car from the database?')) return
    const apiBase = getApiBase()
    const token = getAdminToken()
    if (!apiBase || !token) {
      alert('API URL or admin session missing.')
      return
    }
    try {
      const res = await fetch(`${apiBase}/api/admin/cars/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: token },
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || data.success === false) {
        throw new Error(data.message || 'Could not remove car')
      }
      await fetchOwnerCars()
    } catch (e) {
      alert(e.message || 'Could not remove car')
    }
  }

  return (
    <div className='px-4 pt-10 md:px-10 w-full'>
      <Title title="Manage Cars" subtitle="Cars in your database (visible to all customers on the Cars page)" />
      {loading ? (
        <p className='text-gray-500 text-sm mt-6'>Loading cars…</p>
      ) : cars.length === 0 ? (
        <p className='text-gray-500 text-sm mt-6 max-w-lg'>
          No cars yet. Use <strong>Add car</strong> to create listings; they are stored in the database and shown to every logged-in or guest user.
        </p>
      ) : (
        <div className='max-w-3xl w-full rounded-md overflow-hidden border border-borderColor mt-6'>
          <table className='w-full border-collapse text-left text-sm text-gray-600'>
            <thead className='text-gray-500'>
              <tr>
                <th className='p-3 font-medium'>Car</th>
                <th className='p-3 font-medium max-md:hidden'>Category</th>
                <th className='p-3 font-medium'>Price</th>
                <th className='p-3 font-medium max-md:hidden'>Status</th>
                <th className='p-3 font-medium'>Actions</th>
              </tr>
            </thead>
            <tbody>
              {cars.map((car, index) => (
                <tr key={car._id || index} className='border-t border-borderColor'>
                  <td className='p-3 flex items-center gap-3'>
                    <img src={carImageSrc(car.image)} alt="" className='h-12 w-12 aspect-square rounded-md object-cover'/>
                    <div className='max-md:hidden'>
                      <p className='font-medium'>{car.brand} {car.model}</p>
                      <p className='text-xs text-gray-500'>{car.seating_capacity} . {car.transmission}</p>
                    </div>
                  </td>
                  <td className='p-3 max-md:hidden'>{car.category}</td>
                  <td className='p-3'>{currency} {car.pricePerDay}/Day</td>
                  <td className='p-3 max-md:hidden'>
                    <span className={`px-3 pt-1 rounded-full text-xs ${(car.isAvailable ?? car.isAvaliable) ? 'bg-green-100 text-green-500' : 'bg-red-100 text-red-500'}`}>
                      {(car.isAvailable ?? car.isAvaliable) ? 'Available' : 'Unavailable'}
                    </span>
                  </td>
                  <td className='flex items-center p-3'>
                    <img src={(car.isAvailable ?? car.isAvaliable) ? assets.eye_close_icon : assets.eye_icon} alt="" className='cursor-pointer'/>
                    <button type='button' onClick={() => removeApiCar(car._id)} className='ml-2 cursor-pointer bg-transparent border-0 p-0' title='Remove from database'>
                      <img src={assets.delete_icon} alt="" className='cursor-pointer'/>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

export default ManageCars
