import React from 'react'
import NavbarOwner from '../../components/owner/NavbarOwner'
import Sidebar from '../../components/owner/Sidebar'
import AdminGate from '../../components/owner/AdminGate'
import { Outlet } from 'react-router-dom'

const Layout = () => {
  return (
    <AdminGate>
      <div className='flex flex-col'>
        <NavbarOwner/>
        <div className='flex'>
          <Sidebar/>
          <Outlet/>
        </div>
      </div>
    </AdminGate>
  )
}

export default Layout
