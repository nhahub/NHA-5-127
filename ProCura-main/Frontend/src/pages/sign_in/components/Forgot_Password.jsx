import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'

import '../stylesheets/Sign_In.css'
import Procura_Banner from '../../../assets/logos/Procura_Banner.svg'
import Procura_Logo from '../../../assets/logos/Procura_Logo.svg'
import { apiRequest } from '../../../lib/api'
import { useTranslation } from '../../../i18n'

export default function Forgot_Password() {
    const navigate = useNavigate()
    const { t } = useTranslation()
    const [email, setEmail] = useState('')
    const [message, setMessage] = useState('')
    const [error, setError] = useState('')
    const [submitting, setSubmitting] = useState(false)

    const handleSubmit = async (event) => {
        event.preventDefault()
        setMessage('')
        setError('')
        setSubmitting(true)

        try {
            const result = await apiRequest('/auth/forgot-password', {
                method: 'POST',
                body: JSON.stringify({ email }),
            })
            setMessage(result.message)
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
                        <h2>{t('auth.forgotTitle')}</h2>
                        <p>{t('auth.forgotSubtitle')}</p>
                    </div>

                    <form className='signin-form' onSubmit={handleSubmit}>
                        <label className='auth-form-label' htmlFor='reset-email'>{t('auth.emailLabel')}</label>
                        <input
                            id='reset-email'
                            type='email'
                            name='email'
                            autoComplete='email'
                            value={email}
                            onChange={(event) => setEmail(event.target.value)}
                            required
                        />
                        {error && <p className='auth-feedback error' role='alert'>{error}</p>}
                        {message && <p className='auth-feedback success' role='status'>{message}</p>}
                        <button className='signin-submit' type='submit' disabled={submitting}>
                            {submitting ? t('auth.sending') : t('auth.sendResetLink')}
                        </button>
                    </form>

                    <div className='signin-footer'>
                        {t('auth.rememberedPassword')}
                        <button type='button' onClick={() => navigate('/sign-in')}>{t('auth.signIn')}</button>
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
