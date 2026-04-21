import React, { useEffect, useState } from 'react'
import { assets, menuLinks } from '../assets/assets'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { clearStoredAuth, getCarRentalUser } from '../config/api'
import { getAdminToken } from '../config/adminAuth'
import { useLoginModal } from '../context/loginModalHooks.js'

const Navbar = () => {
  const location = useLocation()
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const { openLogin } = useLoginModal()
  const user = getCarRentalUser()
  const showAdminDashboard = !!getAdminToken()

  useEffect(() => {
    setOpen(false)
  }, [location.pathname])

  /** Leaving checkout without paying: replace so Back does not return to the payment form with stale state. */
  const navigateFromCheckout = (path) => {
    setOpen(false)
    if (location.pathname === '/payment') {
      navigate(path, { replace: true })
    } else {
      navigate(path)
    }
  }

  const logout = () => {
    clearStoredAuth()
    navigate('/')
  }

  return (
    <div className={`flex items-center justify-between px-6 md:px-16 lg:px-24
     xl:px-32 py-4 text-gray-600 border-b border-borderColor relative transition-all
     ${location.pathname === '/' && 'bg-light'}`}>
      <Link
        to="/"
        onClick={(e) => {
          if (location.pathname === '/payment') {
            e.preventDefault()
            navigateFromCheckout('/')
          } else {
            setOpen(false)
          }
        }}
      >
        <img src={assets.logo} alt="logo" className='h-8' />
      </Link>
      <div className={`max-sm:fixed max-sm:h-screen max-sm:w-full max-sm:top-16
        max-sm:border-t border-borderColor right-0 flex flex-col sm:flex-row
        items-start  sm:items-center gap-4 sm:gap-8 max-sm:p-4 transition-all
        duration-300 z-50 ${location.pathname === '/' ? 'bg-light' : 'bg-white'}
        ${open ? 'max-sm:translate-x-0' : 'max-sm:translate-x-full'}`}>
        {menuLinks.map((link, index) => (
          <Link
            key={index}
            to={link.path}
            onClick={(e) => {
              if (location.pathname === '/payment') {
                e.preventDefault()
                navigateFromCheckout(link.path)
              } else {
                setOpen(false)
              }
            }}
          >
            {link.name}
          </Link>
        ))}
        <div className='hidden lg:flex items-center text-sm gap-2 border
            border-borderColor px-3 rounded-full max-w-56'>
          <input type="text" className='py-1.5 w-full bg-transparent outline-none
                placeholder-gray-500' placeholder='Search products' />
          <img src={assets.search_icon} alt="search" />
        </div>
        <div className='flex max-sm:flex-col items-start sm:items-center gap-6'>
          {showAdminDashboard && (
            <button onClick={() => navigate('/owner')} type='button' className='cursor-pointer'>Dashboard</button>
          )}
          {user?.email ? (
            <>
              <span className='text-sm text-gray-500 max-sm:order-first'>{user.name}</span>
              <Link
                to='/my-bookings'
                className='cursor-pointer'
                onClick={(e) => {
                  if (location.pathname === '/payment') {
                    e.preventDefault()
                    navigateFromCheckout('/my-bookings')
                  } else {
                    setOpen(false)
                  }
                }}
              >
                My bookings
              </Link>
              <button type='button' onClick={logout} className='cursor-pointer px-6 py-2 border border-borderColor rounded-lg'>
                Log out
              </button>
            </>
          ) : (
            <button
              onClick={() => openLogin(null)}
              type='button'
              className='cursor-pointer px-8 py-2 bg-primary
                hover:bg-primary-dull transition-all text-white rounded-lg'
            >
              Login
            </button>
          )}
        </div>
      </div>
      <button className='sm:hidden cursor-pointer' aria-label='Menu' onClick={() => setOpen(!open)}>
        <img src={open ? assets.close_icon : assets.menu_icon} alt="menu" />
      </button>
    </div>
  )
}

export default Navbar
