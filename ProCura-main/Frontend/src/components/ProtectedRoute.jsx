import { useEffect, useState } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { apiRequest, clearAuth, getAuthToken } from '../lib/api'

export default function ProtectedRoute() {
    const location = useLocation()
    const [status, setStatus] = useState('checking')

    useEffect(() => {
        let active = true
        const token = getAuthToken()

        if (!token) {
            setStatus('unauthorized')
            return () => {
                active = false
            }
        }

        apiRequest('/auth/me', { token })
            .then(() => {
                if (active) setStatus('authorized')
            })
            .catch(() => {
                if (active) {
                    clearAuth()
                    setStatus('unauthorized')
                }
            })

        return () => {
            active = false
        }
    }, [])

    if (status === 'checking') {
        return null
    }

    if (status === 'unauthorized') {
        return <Navigate
            to="/sign-in"
            replace
            state={{ from: location.pathname, authRequired: true }}
        />
    }

    return <Outlet />
}
