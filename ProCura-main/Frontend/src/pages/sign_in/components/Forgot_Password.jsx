import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'

import '../stylesheets/Sign_In.css'
import ProCura_banner from '../../../assets/logos/ProCura_banner.svg'
import { apiRequest } from '../../../lib/api'

export default function Forgot_Password() {
    const navigate = useNavigate()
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
                    src={ProCura_banner}
                    alt='ProCura'
                    className='banner'
                    onClick={() => navigate('/get-started')}
                />
            </div>
            <div className='signin-page'>
                <section className='signin-card password-reset-card'>
                    <div className='signin-heading'>
                        <h2>Forgot password?</h2>
                        <p>Enter your account email and we will send a password reset link.</p>
                    </div>

                    <form className='signin-form' onSubmit={handleSubmit}>
                        <label className='auth-form-label' htmlFor='reset-email'>Email address</label>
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
                            {submitting ? 'Sending...' : 'Send reset link'}
                        </button>
                    </form>

                    <div className='signin-footer'>
                        Remembered your password?
                        <button type='button' onClick={() => navigate('/sign-in')}>Sign In</button>
                    </div>
                </section>
            </div>
        </div>
    )
}
