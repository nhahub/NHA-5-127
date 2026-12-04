import React, { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

import '../stylesheets/Sign_In.css'
import ProCura_banner from '../../../assets/logos/ProCura_banner.svg'
import { apiRequest } from '../../../lib/api'

export default function Reset_Password() {
    const location = useLocation()
    const navigate = useNavigate()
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
            setError('Passwords do not match.')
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
                    src={ProCura_banner}
                    alt='ProCura'
                    className='banner'
                    onClick={() => navigate('/get-started')}
                />
            </div>
            <div className='signin-page'>
                <section className='signin-card password-reset-card'>
                    <div className='signin-heading'>
                        <h2>Reset your password</h2>
                        <p>Choose a new password with at least 12 characters.</p>
                    </div>

                    {!token && (
                        <p className='auth-feedback error' role='alert'>
                            This reset link is missing or invalid. Request a new one.
                        </p>
                    )}
                    {error && <p className='auth-feedback error' role='alert'>{error}</p>}
                    {completed ? (
                        <>
                            <p className='auth-feedback success' role='status'>
                                Your password has been reset. You can now sign in.
                            </p>
                            <button
                                className='signin-submit'
                                type='button'
                                onClick={() => navigate('/sign-in')}
                            >
                                Go to Sign In
                            </button>
                        </>
                    ) : token && (
                        <form className='signin-form' onSubmit={handleSubmit}>
                            <label className='auth-form-label' htmlFor='new-password'>New password</label>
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
                            <label className='auth-form-label' htmlFor='confirm-password'>Confirm new password</label>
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
                                {submitting ? 'Resetting...' : 'Reset password'}
                            </button>
                        </form>
                    )}

                    <div className='signin-footer'>
                        Need another link?
                        <button type='button' onClick={() => navigate('/forgot-password')}>Request reset</button>
                    </div>
                </section>
            </div>
        </div>
    )
}
