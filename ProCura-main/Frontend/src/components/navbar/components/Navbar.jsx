import React from 'react'

import '../stylesheets/Navbar.css'
import { Link, NavLink, useLocation } from 'react-router-dom'

import Procura_Logo_Name from '../../../assets/logos/Procura_Logo_Name.svg'
import Dashboard_Nav_logo from '../../../assets/icons/Dashboard_Nav_logo.svg'
import Patient_Info_Nav_logo from '../../../assets/icons/Patient_Info_Nav_logo.svg'
import Patient_History_Nav_logo from '../../../assets/icons/Patient_History_Nav_logo.svg'
import Settings_Nav_logo from '../../../assets/icons/Settings_Nav_logo.svg'
import Profile_Nav_logo from '../../../assets/icons/Profile_Nav_logo.svg'
import Procura_Logo from '../../../assets/logos/Procura_Logo.svg'
import { useTranslation } from '../../../i18n'

export default function Navbar() {
    const { pathname } = useLocation()
    const { t } = useTranslation()

    const navLinkClass = ({ isActive }) => `nav-item ${isActive ? 'nav-item-active' : ''}`;
    const dashboardNavLinkClass = ({ isActive }) =>
        navLinkClass({ isActive: isActive || pathname === '/' })

    return (
        <nav className='navbar-container'>

            <Link to='/'>
                <img src={Procura_Logo_Name} alt={t('app.name')} className='logo' />
            </Link>

            <NavLink
            to='/dashboard'
            className={dashboardNavLinkClass}
            >
                <img src={Dashboard_Nav_logo} className="nav-icon" alt="" />
                <p className="nav-link">
                    {t('nav.dashboard')}
                </p>
            </NavLink>
            <NavLink to='/patient-info' className={navLinkClass}>
                <img src={Patient_Info_Nav_logo} className="nav-icon" alt="" />
                <p className="nav-link">
                    {t('nav.patientInfo')}
                </p>
            </NavLink>
            <NavLink to='/patient-history' className={navLinkClass}>
                <img src={Patient_History_Nav_logo} className="nav-icon" alt="" /> 
                <p className="nav-link">
                    {t('nav.patientHistory')}
                </p>
            </NavLink>
            <NavLink to='/settings' className={navLinkClass}>
                <img src={Settings_Nav_logo} className="nav-icon" alt="" />
                <p className="nav-link">
                    {t('nav.settings')}
                </p>
            </NavLink>
            <NavLink to='/profile' className={navLinkClass}>
                <img src={Profile_Nav_logo} className="nav-icon" alt="" />
                <p className="nav-link">
                    {t('nav.profile')}
                </p>
            </NavLink>

            <div className="slogan-container">
                <img src={Procura_Logo} className="slogan-logo" alt="" />
                <div className="slogan-text">
                    <p className="">{t('nav.slogan1')}</p>
                    <p className="">{t('nav.slogan2')}</p>
                </div>
            </div>
        </nav>
    )
}
