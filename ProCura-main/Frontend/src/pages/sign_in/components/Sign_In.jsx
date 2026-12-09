import React, { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

import '../stylesheets/Sign_In.css'

import Procura_Logo from '../../../assets/logos/Procura_Logo.svg'

import Procura_Banner from "../../../assets/logos/Procura_Banner.svg"
import { apiRequest, clearAuth } from '../../../lib/api'
import { useTranslation } from '../../../i18n'
import Eye_Closed from "../../../assets/icons/eye-slash.svg"
import Eye_Open from "../../../assets/icons/eye.svg"
import Eye_Closed_Dark from "../../../assets/icons/eye-slash_darkmode.svg"
import Eye_Open_Dark from "../../../assets/icons/eye_darkmode.svg"
import { useSettings } from '../../../context/SettingsContext'

export default function Sign_In() {

    const navigate = useNavigate()
    const location = useLocation()
    const { t } = useTranslation()
    const { theme } = useSettings()
    const isDarkTheme = theme.toLowerCase() === 'dark'
    const eyeClosedIcon = isDarkTheme ? Eye_Closed_Dark : Eye_Closed
    const eyeOpenIcon = isDarkTheme ? Eye_Open_Dark : Eye_Open

    const [rememberMe, setRememberMe] = useState(false)

    const [error, setError] = useState('')
    const [submitting, setSubmitting] = useState(false)
    const [showPassword, setShowPassword] = useState(false)

    const handleSubmit = async (e) => {
        e.preventDefault()
        setError('')
        setSubmitting(true)

        const formData = new FormData(e.target)

        const email = formData.get('email')
        const password = formData.get('password')

        try {
            const result = await apiRequest('/auth/login', {
                method: 'POST',
                body: JSON.stringify({ email, password }),
            })
            clearAuth()
            if (rememberMe) {
                localStorage.setItem('authToken', result.token)
                localStorage.setItem('authUser', JSON.stringify(result.user))
            } else {
                sessionStorage.setItem('authToken', result.token)
                sessionStorage.setItem('authUser', JSON.stringify(result.user))
            }
            navigate('/dashboard')
        } catch (requestError) {
            setError(requestError.message)
        } finally {
            setSubmitting(false)
        }
    }

    return (
        <div>
            <div className='signin-content'>

            <div className="banner-container">
                <img
                    src={Procura_Banner}
                    alt="ProCura"
                    className="banner"
                    onClick={() => navigate('/get-started')}
                />
                </div>
                {/* Background shapes (decorative) */}
                <svg
                    className="signin-shapes"
                    viewBox="0 0 1000 700"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                >
                    <path d="M560 0 C700 15 790 80 790 170 C790 240 900 280 1000 296 L1000 0 Z" />
                    <path d="M0 430 C90 540 190 585 260 568 C330 550 380 565 400 600 C412 625 414 670 416 700 L0 700 Z" />
                    <path d="M1000 507 C930 540 895 580 895 610 C895 650 840 685 790 700 L1000 700 Z" />
                </svg>
            
                {/* Sign In content */}
                <div className="signin-page">
        
                
                
        
                    <div className="signin-card">
        
                        <div className="signin-tabs">
        
                            <button
                                type="button"
                                onClick={() => navigate('/sign-up')}
                            >
                                {t('auth.signUp')}
                            </button>
        
                            <button className="active" type="button">
                                {t('auth.signIn')}
                            </button>
        
                        </div>
        
                        <div className="signin-heading">
                            <h2>{t('auth.welcomeBack')}</h2>
        
                            <p>
                                {t('auth.signInSubtitle')}
                            </p>
                        </div>
        
                        <form className="signin-form" method="POST" onSubmit={handleSubmit}>
        
                            <div className="signin-field">
    <label htmlFor="email">
        {t('auth.email')} <span className="required-star">*</span>
    </label>

    <input
        type="email"
        id="email"
        name="email"
        placeholder={t('auth.emailPlaceholder')}
        autoComplete="email"
        required
    />
</div>
        
                         <div className="signin-field">
    <label htmlFor="password">
        {t('auth.password')} <span className="required-star">*</span>
    </label>

    <div className="signin-password-wrapper">
        <input
            type={showPassword ? "text" : "password"}
            id="password"
            name="password"
            placeholder={t('auth.passwordPlaceholder')}
            autoComplete="current-password"
            required
        />

        <button
            type="button"
            className="password-toggle"
            onClick={() => setShowPassword(!showPassword)}
        >
            <img
                src={showPassword ? eyeOpenIcon : eyeClosedIcon}
                alt={showPassword ? t('auth.hidePassword') : t('auth.showPassword')}
            />
        </button>
    </div>
</div>
        
                            <div className="signin-options">
        
                                <label className="signin-remember">
                                    <input
                                        type="checkbox"
                                        checked={rememberMe}
                                        onChange={(e) => setRememberMe(e.target.checked)}
                                    />
                                    {t('auth.rememberMe')}
                                </label>
        
                                <button
                                    type="button"
                                    className="signin-forgot"
                                    onClick={() => navigate('/forgot-password')}
                                >
                                    {t('auth.forgotPassword')}
                                </button>
        
                            </div>
        
                            {(error || (location.state?.authRequired && t('auth.signInRequired'))) && (
                                <p role="alert" style={{ color: '#b91c1c', margin: 0 }}>
                                    {error || t('auth.signInRequired')}
                                </p>
                            )}
                            <button type="submit" className="signin-submit" disabled={submitting}>
                                {submitting ? t('auth.signingIn') : t('auth.signIn')}
                            </button>
        
                        </form>
        
                        <div className="signin-divider">
                            <span></span>
                            <p>{t('common.or')}</p>
                            <span></span>
                        </div>
        
                        <div className="signin-footer">
                            {t('auth.noAccount')}
        
                            <button
                                type="button"
                                onClick={() => navigate('/sign-up')}
                            >
                                {t('auth.signUp')}
                            </button>
                        </div>
        
                    </div>
        
                    {/* Branding (bottom-left) */}
                    <div className="signin-branding">
                        <img src={Procura_Logo} alt="ProCura" />
                        <p>
                            {t('nav.slogan1')}
                            <br />
                            {t('nav.slogan2')}
                        </p>
                    </div>
        
        
                </div>
            </div>
                

        </div>
    )
}
