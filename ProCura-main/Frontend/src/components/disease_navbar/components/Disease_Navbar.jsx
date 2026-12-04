import React, { useEffect, useState } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'

import '../stylesheets/Disease_Navbar.css'

import Head_Title from '../../head_title/components/Head_Title';
import Dashboard_Page_Title_logo from '../../../assets/icons/Dashboard_Page_Title_logo.svg'
import Patient_Info_Page_Title_logo from '../../../assets/icons/Patient_Info_Page_Title_logo.svg'

import { apiRequest } from '../../../lib/api'
import { useTranslation } from '../../../i18n'

export default function Disease_Navbar({routeStart}) {
    const [userName, setUserName] = useState(' ')
    const { pathname } = useLocation()
    const navigate = useNavigate()
    const { t } = useTranslation()
    const navLinkClass = ({ isActive }) =>
        `disease-nav-item ${isActive ? 'nav-link-active' : ''}`
    const generalNavLinkClass = ({ isActive }) =>
        `disease-nav-item ${isActive || pathname === '/' ? 'nav-link-active' : ''}`
    const diseaseNavItems = [
        { path: 'cardiovascular', label: t('dashboard.cardiovascular') },
        { path: 'chronic-obstructive-pulmonary', label: t('dashboard.copd') },
        { path: 'diabetes', label: t('dashboard.diabetes') },
        { path: 'heart', label: t('dashboard.heart') },
        { path: 'liver', label: t('dashboard.liver') },
    ]
    const navItems = routeStart === '/dashboard'
        ? [{ path: '', label: t('dashboard.general'), isGeneral: true }, ...diseaseNavItems]
        : diseaseNavItems
    const activeNavIndex = Math.max(0, navItems.findIndex(({ path, isGeneral }) =>
        isGeneral
            ? pathname === '/' || pathname === '/dashboard'
            : pathname === `${routeStart}/${path}`
    ))

    const moveToNavItem = (direction) => {
        const nextIndex = (activeNavIndex + direction + navItems.length) % navItems.length
        const nextItem = navItems[nextIndex]
        navigate(nextItem.isGeneral ? routeStart : `${routeStart}/${nextItem.path}`)
    }

    useEffect(() => {
        if (routeStart !== '/dashboard') return
        const token = localStorage.getItem('authToken') ?? sessionStorage.getItem('authToken')
        if (!token) return
        let isMounted = true
        apiRequest('/auth/me', { token })
            .then(({ user }) => {
                if (isMounted) setUserName(user.name?.trim() || t('dashboard.guest'))
            })
            .catch((error) => {
                console.error('Failed to load the dashboard user:', error)
            })
        return () => {
            isMounted = false
        }
    }, [routeStart, t])

    return (
        <div className="">
            {routeStart === '/dashboard'
            &&
            <Head_Title 
            title={t('dashboard.welcome', { name: userName })}
            pageTitle={true}
            subtitle={t('dashboard.summary')}
            logo={Dashboard_Page_Title_logo}
            />}

            {routeStart === '/patient-info'
            &&
            <Head_Title 
            title={t('patientInfo.title')}
            pageTitle={true}
            subtitle={t('patientInfo.subtitle')}
            logo={Patient_Info_Page_Title_logo}
            />}
            <div className='disease-navbar-container'>
                <button
                    className="disease-navbar-arrow disease-navbar-arrow-previous"
                    type="button"
                    aria-label="Previous navigation item"
                    onClick={() => moveToNavItem(-1)}
                >
                    ‹
                </button>
                <div className="disease-navbar-links">
                    {navItems.map(({ path, label, isGeneral }, index) => (
                        <NavLink
                            key={path || 'general'}
                            to={isGeneral ? routeStart : `${routeStart}/${path}`}
                            end={isGeneral}
                            className={({ isActive }) =>
                                `${isGeneral ? generalNavLinkClass({ isActive }) : navLinkClass({ isActive })} ${index === activeNavIndex ? 'disease-nav-mobile-active' : ''}`
                            }
                        >
                            <p className={routeStart === '/dashboard' ? 'disease-nav-link-dashboard' : 'disease-nav-link'}>
                                {label}
                            </p>
                        </NavLink>
                    ))}
                </div>
                <button
                    className="disease-navbar-arrow disease-navbar-arrow-next"
                    type="button"
                    aria-label="Next navigation item"
                    onClick={() => moveToNavItem(1)}
                >
                    ›
                </button>
                <div className="disease-navbar-dots" role="group" aria-label="Disease navigation position">
                    {navItems.map(({ path }, index) => (
                        <span
                            key={path || 'general'}
                            className={`disease-navbar-dot ${index === activeNavIndex ? 'disease-navbar-dot-active' : ''}`}
                            aria-label={`Navigation item ${index + 1} of ${navItems.length}`}
                            aria-current={index === activeNavIndex ? 'true' : undefined}
                        />
                    ))}
                </div>
            </div>
        </div>
    )
}
