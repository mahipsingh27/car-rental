import React, { useState } from 'react'
import Title from '../../components/owner/Title'
import { assets } from '../../assets/assets'
import { useNavigate } from 'react-router-dom'
import { getApiBase } from '../../config/api'
import { getAdminToken } from '../../config/adminAuth'

const AddCar = () => {
  const navigate = useNavigate()
  const currency = import.meta.env.VITE_CURRENCY
  const [submitting, setSubmitting] = useState(false)
  const [image, setImage] = useState(null)
  const [car, setCar] = useState({
    brand: '',
    model: '',
    year: 0,
    pricePerDay: 0,
    category: '',
    transmission: '',
    fuel_type: '',
    seating_capacity: '',
    location: '',
    description: '',
  })

  const onSubmitHandler = async (e) => {
    e.preventDefault()
    if (!image) {
      alert('Please choose a car image.')
      return
    }
    const apiBase = getApiBase()
    const token = getAdminToken()
    if (!apiBase) {
      alert('Set VITE_API_URL in client .env to your server URL.')
      return
    }
    if (!token) {
      alert('Admin session expired. Sign in again from the admin dashboard.')
      return
    }
    setSubmitting(true)
    try {
      const carData = JSON.stringify({
        brand: car.brand.trim(),
        model: car.model.trim(),
        year: Number(car.year) || new Date().getFullYear(),
        pricePerDay: Number(car.pricePerDay) || 0,
        category: car.category,
        transmission: car.transmission,
        fuel_type: car.fuel_type,
        seating_capacity: Number(car.seating_capacity) || 4,
        location: car.location,
        description: car.description.trim(),
      })
      const fd = new FormData()
      fd.append('image', image)
      fd.append('carData', carData)
      const res = await fetch(`${apiBase}/api/admin/cars`, {
        method: 'POST',
        headers: { Authorization: token },
        body: fd,
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || data.success === false) {
        throw new Error(data.message || 'Could not add car')
      }
      alert('Car saved to the database. It appears on the Cars page and can be booked.')
      navigate('/owner/manage-cars')
    } catch (err) {
      alert(err.message || 'Could not add car')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className='px-4 p-10 md:px-10 flex-1'>
      <Title title="Add New Car" subtitle="Fill in the details to add a new car to your fleet"/>
      <form onSubmit={onSubmitHandler} className='flex flex-col gap-5 text-gray-500 text-sm mt-6 max-w-xl'>
        <div className='flex items-center gap-2 w-full'>
          <label htmlFor="car-image">
            <img src={image ? URL.createObjectURL(image) : assets.upload_icon} alt="" className='h-14 rounded cursor-pointer'/>
            <input type="file" id='car-image' accept='image/*' hidden onChange={(e) => setImage(e.target.files?.[0] || null)}/>
          </label>
          <p className='text-sm text-gray-500'>Upload a picture of your car</p>
        </div>
        <div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
          <div className='flex flex-col w-full'>
            <label>Brand</label>
            <input type="text" placeholder='e.g. BMW,Mercedes,Audi....' required className='px-3 py-2 mt-1 border border-borderColor rounded-md outline-none' value={car.brand} onChange={(e) => setCar({ ...car, brand: e.target.value })}/>
          </div>
          <div className='flex flex-col w-full'>
            <label>Model</label>
            <input type="text" placeholder='e.g. X3,CLK,GLC....' required className='px-3 py-2 mt-1 border border-borderColor rounded-md outline-none' value={car.model} onChange={(e) => setCar({ ...car, model: e.target.value })}/>
          </div>
        </div>
        <div className='grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6'>
          <div className='flex flex-col w-full'>
            <label>Year</label>
            <input type="number" placeholder='e.g. 2020,2021,2022....' required className='px-3 py-2 mt-1 border border-borderColor rounded-md outline-none' value={car.year} onChange={(e) => setCar({ ...car, year: e.target.value })}/>
          </div>
          <div className='flex flex-col w-full'>
            <label>Daily Price ({currency})</label>
            <input type="number" placeholder='e.g. 50,100,150....' required className='px-3 py-2 mt-1 border border-borderColor rounded-md outline-none' value={car.pricePerDay} onChange={(e) => setCar({ ...car, pricePerDay: e.target.value })}/>
          </div>
          <div className='flex flex-col w-full'>
            <label>Category</label>
            <select required onChange={(e) => setCar({ ...car, category: e.target.value })} value={car.category} className='px-3 py-2 mt-1 border border-borderColor rounded-md outline-none'>
              <option value="">Select a Category</option>
              <option value="Sedan">Sedan</option>
              <option value="SUV">SUV</option>
              <option value="Van">Van</option>
            </select>
          </div>
        </div>
        <div className='gird grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6'>
          <div className='flex flex-col w-full'>
            <label>Transmission</label>
            <select required onChange={(e) => setCar({ ...car, transmission: e.target.value })} value={car.transmission} className='px-3 py-2 mt-1 border border-borderColor rounded-md outline-none'>
              <option value="">Select Transmission</option>
              <option value="Manual">Manual</option>
              <option value="Automatic">Automatic</option>
              <option value="Semi Automatic">Semi Automatic</option>
            </select>
          </div>
          <div className='flex flex-col w-full'>
            <label>Fuel Type</label>
            <select required onChange={(e) => setCar({ ...car, fuel_type: e.target.value })} value={car.fuel_type} className='px-3 py-2 mt-1 border border-borderColor rounded-md outline-none'>
              <option value="">Select Fuel Type</option>
              <option value="Gas">Gas</option>
              <option value="Petrol">Petrol</option>
              <option value="Diesel">Diesel</option>
              <option value="Electric">Electric</option>
              <option value="Hybrid">Hybrid</option>
            </select>
          </div>
          <div className='flex flex-col w-full'>
            <label>Seating Capacity</label>
            <input type="number" placeholder='4' required className='px-3 py-2 mt-1 border border-borderColor rounded-md outline-none' value={car.seating_capacity} onChange={(e) => setCar({ ...car, seating_capacity: e.target.value })}/>
          </div>
        </div>
        <div className='flex flex-col w-full'>
          <label>Location</label>
          <select required onChange={(e) => setCar({ ...car, location: e.target.value })} value={car.location} className='px-3 py-2 mt-1 border border-borderColor rounded-md outline-none'>
            <option value="">Select Location</option>
            <option value="New York">New York</option>
            <option value="Los Angeles">Los Angeles</option>
            <option value="Chicago">Chicago</option>
            <option value="Houston">Houston</option>
          </select>
        </div>
        <div className='flex flex-col w-full'>
          <label>Description</label>
          <textarea required rows={5} placeholder='e.g. A luxurious SUV with lot of space and powerful engine.' className='px-3 py-2 mt-1 border border-borderColor rounded-md outline-none' value={car.description} onChange={(e) => setCar({ ...car, description: e.target.value })}/>
        </div>
        <button type='submit' disabled={submitting} className='flex items-center gap-2 px-4 py-2.5 mt-4 bg-primary text-white rounded-md font-medium w-max cursor-pointer disabled:opacity-60'>
          <img src={assets.tick_icon} alt="" />{submitting ? 'Saving…' : 'List Your Car'}
        </button>
      </form>
    </div>
  )
}

export default AddCar
