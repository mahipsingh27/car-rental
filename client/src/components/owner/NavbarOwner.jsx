import React from 'react'
import { assets, dummyUserData } from '../../assets/assets'
import { Link } from 'react-router-dom'

const NavbarOwner = () => {
  const user = dummyUserData
  return (
    <div className='flex items-center justify-between px-6 md:px-10 py-4 text-gray-500 border-b border-borderColor relative transition-all'>
      <div className='flex items-center gap-4'>
        <Link to='/' className='flex items-center gap-2 text-sm text-gray-600 hover:text-primary cursor-pointer'>
          <img src={assets.arrow_icon} alt="" className='h-4 rotate-180 opacity-70'/>
          <span>Back to home</span>
        </Link>
        <Link to='/'>
          <img src={assets.logo} alt="" className='h-7'/>
        </Link>
      </div>
      <p>Welcome {user.name || 'Owner'}</p>
    </div>
  )
}

export default NavbarOwner
