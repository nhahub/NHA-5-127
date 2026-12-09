import React, { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

import '../stylesheets/Sign_In.css'
import Procura_Banner from '../../../assets/logos/Procura_Banner.svg'
import Procura_Logo from '../../../assets/logos/Procura_Logo.svg'
import { apiRequest } from '../../../lib/api'
import { useTranslation } from '../../../i18n'

export default function Reset_Password() {
    const location = useLocation()
    const navigate = useNavigate()
    const { t } = useTranslation()
    const [token] = useState(() => new URLSearchParams(location.hash.slice(1)).get('token') ?? '')
    const [password, setPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')
    const [error, setError] = useState('')
    const [completed, setCompleted] = useState(false)
    const [submitting, setSubmitting] = useState(false)

    useEffect(() => {
        if (token) navigate(`${location.pathname}${location.search}`, { replace: true })
    }, [location.pathname, location.search, navigate, token])

    const handleSubmit = async (event) => {
        event.preventDefault()
        setError('')
        if (password !== confirmPassword) {
            setError(t('auth.passwordsDoNotMatch'))
            return
        }

        setSubmitting(true)
        try {
            await apiRequest('/auth/reset-password', {
                method: 'POST',
                body: JSON.stringify({ token, password }),
            })
            setCompleted(true)
        } catch (requestError) {
            setError(requestError.message)
        } finally {
            setSubmitting(false)
        }
    }

    return (
        <div className='signin-content'>
            <div className='banner-container'>
                <img
                    src={Procura_Banner}
                    alt='ProCura'
                    className='banner'
                    onClick={() => navigate('/get-started')}
                />
            </div>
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
            <div className='signin-page'>
                <section className='signin-card password-reset-card'>
                    <div className='signin-heading'>
                        <h2>{t('auth.resetTitle')}</h2>
                        <p>{t('auth.resetSubtitle')}</p>
                    </div>

                    {!token && (
                        <p className='auth-feedback error' role='alert'>
                            {t('auth.invalidResetLink')}
                        </p>
                    )}
                    {error && <p className='auth-feedback error' role='alert'>{error}</p>}
                    {completed ? (
                        <>
                            <p className='auth-feedback success' role='status'>
                                {t('auth.resetDone')}
                            </p>
                            <button
                                className='signin-submit'
                                type='button'
                                onClick={() => navigate('/sign-in')}
                            >
                                {t('auth.goToSignIn')}
                            </button>
                        </>
                    ) : token && (
                        <form className='signin-form' onSubmit={handleSubmit}>
                            <label className='auth-form-label' htmlFor='new-password'>{t('auth.newPassword')}</label>
                            <input
                                id='new-password'
                                type='password'
                                autoComplete='new-password'
                                minLength={12}
                                maxLength={128}
                                value={password}
                                onChange={(event) => setPassword(event.target.value)}
                                required
                            />
                            <label className='auth-form-label' htmlFor='confirm-password'>{t('auth.confirmNewPassword')}</label>
                            <input
                                id='confirm-password'
                                type='password'
                                autoComplete='new-password'
                                minLength={12}
                                maxLength={128}
                                value={confirmPassword}
                                onChange={(event) => setConfirmPassword(event.target.value)}
                                required
                            />
                            <button className='signin-submit' type='submit' disabled={submitting}>
                                {submitting ? t('auth.resetting') : t('auth.resetPassword')}
                            </button>
                        </form>
                    )}

                    <div className='signin-footer'>
                        {t('auth.needAnotherLink')}
                        <button type='button' onClick={() => navigate('/forgot-password')}>{t('auth.requestReset')}</button>
                    </div>
                </section>
            </div>
            <div className="signin-branding">
                <img src={Procura_Logo} alt="ProCura" />
                <p>
                    {t('nav.slogan1')}
                    <br />
                    {t('nav.slogan2')}
                </p>
            </div>
        </div>
    )
}
