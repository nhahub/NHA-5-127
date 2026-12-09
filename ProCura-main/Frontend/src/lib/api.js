const API_BASE_URL = '/api'

export function getAuthToken() {
    return localStorage.getItem('authToken') ?? sessionStorage.getItem('authToken')
}

export function clearAuth() {
    localStorage.removeItem('authToken')
    localStorage.removeItem('authUser')
    localStorage.removeItem('procuraPatientId')
    sessionStorage.removeItem('authToken')
    sessionStorage.removeItem('authUser')
}

export async function apiRequest(path, {token = getAuthToken(), ...options} = {}) {
    const headers = new Headers(options.headers)
    if (options.body && !(options.body instanceof FormData)) {
        headers.set('Content-Type', 'application/json')
    }
    if (token) {
        headers.set('Authorization', `Bearer ${token}`)
    }

    const response = await fetch(`${API_BASE_URL}${path}`, {...options, headers})
    const responseText = response.status === 204 ? '' : await response.text()
    let body = null
    if (responseText) {
        try {
            body = JSON.parse(responseText)
        } catch {
            if (response.ok) {
                throw new Error(`The API returned an invalid JSON response (HTTP ${response.status}).`)
            }
        }
    }

    if (!response.ok) {
        const detail = body?.error ?? body?.detail
        const issues = Array.isArray(body?.details) ? body.details : Array.isArray(detail) ? detail : []
        const issueMessages = issues
            .map((issue) => typeof issue === 'string' ? issue : issue.message)
            .filter(Boolean)
        const status = `${response.status} ${response.statusText || 'Request failed'}`
        const fallbackMessage = response.status === 502 || response.status === 503
            ? `The API gateway could not reach the backend (${status}). Check that the backend and Vite proxy are running.`
            : `The API request failed (${status}).`
        const message = typeof detail === 'string'
            ? `${detail}${issueMessages.length ? `: ${issueMessages.join('; ')}` : ''}`
            : issueMessages.join('; ') || fallbackMessage
        throw new Error(message)
    }

    if (response.status !== 204 && !responseText) {
        throw new Error(`The API returned an empty response (HTTP ${response.status}).`)
    }

    return body
}
