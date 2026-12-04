import React from 'react'

import "../stylesheets/Layout.css"

import { Outlet, useNavigate } from 'react-router-dom'

import Navbar from '../../navbar/components/Navbar'
import Button from '../../button/components/Button'
import { useTranslation } from '../../../i18n'
import { clearAuth } from '../../../lib/api'
import Sign_Out from '../../../assets/icons/log-out.svg'

export default function Layout() {
    const navigate = useNavigate()
    const { t } = useTranslation()
    return (
        <div className='layout-container'>
            
            <div className="navbar">
            <Navbar />
            </div>

            <main className='main-content'>
                <Outlet />
            </main>
            
            <div className='signout'>
                <Button 
                buttonContent={t('common.signOut')}
                actionOnClick={() => {
                    clearAuth()
                    navigate("/", { replace: true })
                }}
                />
             </div>
        </div>
    )
}
