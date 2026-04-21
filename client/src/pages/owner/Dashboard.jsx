import React, { useEffect, useMemo, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { assets } from '../../assets/assets'
import Title from '../../components/owner/Title'
import { getBookingsForAdmin } from '../../utils/adminBookings'
import { getApiBase } from '../../config/api'
import { getAdminToken } from '../../config/adminAuth'

const Dashboard = () => {
  const location = useLocation()
  const currency = import.meta.env.VITE_CURRENCY
  const [totalCars, setTotalCars] = useState(0)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const apiBase = getApiBase()
      const token = getAdminToken()
      if (!apiBase || !token) {
        if (!cancelled) setTotalCars(0)
        return
      }
      try {
        const res = await fetch(`${apiBase}/api/admin/cars`, {
          headers: { Authorization: token },
        })
        const data = await res.json().catch(() => ({}))
        if (!cancelled && data.success && Array.isArray(data.cars)) setTotalCars(data.cars.length)
        else if (!cancelled) setTotalCars(0)
      } catch {
        if (!cancelled) setTotalCars(0)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [location.pathname, location.key])

  const data = useMemo(() => {
    void location.pathname
    void location.key
    const list = getBookingsForAdmin()
    const totalBookings = list.length
    const pendingBookings = list.filter((b) => b.status === 'pending').length
    const completedBookings = list.filter((b) => b.status === 'confirmed').length
    const monthlyRevenue = list
      .filter((b) => b.status === 'confirmed')
      .reduce((sum, b) => sum + (b.price || 0), 0)
    const recentBookings = [...list].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5)
    return {
      totalCars,
      totalBookings,
      pendingBookings,
      completedBookings,
      recentBookings,
      monthlyRevenue,
    }
  }, [location.pathname, location.key, totalCars])

  const dashboardCards = [
    { title: 'Total Cars', value: data.totalCars, icon: assets.carIconColored },
    { title: 'Total Bookings', value: data.totalBookings, icon: assets.listIconColored },
    { title: 'Pending', value: data.pendingBookings, icon: assets.cautionIconColored },
    { title: 'Confirmed', value: data.completedBookings, icon: assets.listIconColored },
  ]

  return (
    <div className='px-4 pt-10 md:px-10 flex-1'>
      <Title title="Admin Dashboard" subtitle="Monitor Overall Performance including cars , bookings and recent activities"/>
      <div className='grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 my-8 max=w=3xl'>
        {dashboardCards.map((card, index) => (
          <div key={index} className='flex gap-2 items-center justify-between p-4 rounded-md border-boderColor'>
            <div>
              <h1 className='text-xs text-gray-500'>{card.title}</h1>
              <p className='text-lg font-semibold'>{card.value}</p>
            </div>
            <div className='flex items-center justify-center w-10 h-10 rounded-full bg-primary/10'>
              <img src={card.icon} alt="" className='h-4 w-4' />
            </div>
          </div>
        ))}
      </div>
      <div className='flex flex-warp items-start gap-6 mb-8 w-full'>
        <div className='p-4 md:p-6 border border-borderColor rounded-md max-w-lg w-full'>
          <h1 className='text-lg font-medium'>Recent Bookings</h1>
          <p className='text-gray-500'>Latest Customer Bookings</p>
          {data.recentBookings.length === 0 ? (
            <p className='text-gray-500 text-sm mt-4'>No sample bookings. Customer bookings from the app appear in Manage Bookings when wired to the API.</p>
          ) : (
            data.recentBookings.map((booking, index) => (
              <div key={booking._id || index} className='mt-4 flex items-center justify-between'>
                <div className='flex items-center gap-2'>
                  <div className='hidden md:flex items-center justify-center w-12 h-12 rounded-full bg-primary/10'>
                    <img src={assets.listIconColored} alt="" className='h-5 w-5'/>
                  </div>
                  <div>
                    <p>{booking.car?.brand} {booking.car?.model}</p>
                    <p className='text-sm text-gray-500'>{String(booking.createdAt).split('T')[0]}</p>
                  </div>
                </div>
                <div className='flex items-center gap-2 font-medium'>
                  <p className='text-sm text-gray-500'>{currency}{booking.price}</p>
                  <p className='px-3 py-0.5 border border-borderColor rounded-full text-sm'>{booking.status}</p>
                </div>
              </div>
            ))
          )}
        </div>
        <div className='p-4 md:p-6 mb-6 border border-borderColor rounded-md w-full md:max-w-xs'>
          <h1 className='text-lg font-medium'>Monthly Revenue</h1>
          <p className='text-gray-500'>Revenue for current month</p>
          <p className='text-3xl mt-6 font-semibold text-primary'>{currency}{data.monthlyRevenue}</p>
        </div>
      </div>
    </div>
  )
}

export default Dashboard
