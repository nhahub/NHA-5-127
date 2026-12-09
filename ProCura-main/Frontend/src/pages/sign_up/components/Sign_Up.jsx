import React from 'react'
import { useNavigate } from 'react-router-dom'

import '../stylesheets/Sign_Up.css'

import Procura_Logo from '../../../assets/logos/Procura_Logo.svg'
import Procura_Banner from "../../../assets/logos/Procura_Banner.svg"

import { apiRequest, clearAuth } from '../../../lib/api'
import { useTranslation } from '../../../i18n'
import Eye_Closed from "../../../assets/icons/eye-slash.svg"
import Eye_Open from "../../../assets/icons/eye.svg"
import Eye_Closed_Dark from "../../../assets/icons/eye-slash_darkmode.svg"
import Eye_Open_Dark from "../../../assets/icons/eye_darkmode.svg"
import { getAgeFromDateOfBirth } from '../../../utils/age'
import { useSettings } from '../../../context/SettingsContext'

export default function Sign_Up() {

    const navigate = useNavigate()
    const { t } = useTranslation()
    const { theme } = useSettings()
    const isDarkTheme = theme.toLowerCase() === 'dark'
    const eyeClosedIcon = isDarkTheme ? Eye_Closed_Dark : Eye_Closed
    const eyeOpenIcon = isDarkTheme ? Eye_Open_Dark : Eye_Open

    const [error, setError] = React.useState('')
    const [submitting, setSubmitting] = React.useState(false)
    const [showPassword, setShowPassword] = React.useState(false)
const [showConfirmPassword, setShowConfirmPassword] = React.useState(false)

    const handleSubmit = async (e) => {
        e.preventDefault()
        setError('')

        const formData = new FormData(e.target)

        const password = formData.get('password')
        const confirmPassword = formData.get('confirmPassword')
        const fullName = formData.get('fullName')
        const email = formData.get('email')
        const dateOfBirth = formData.get('dateOfBirth')
        const gender = formData.get('gender')
        const age = getAgeFromDateOfBirth(dateOfBirth)

        if (age === null || age > 120) {
            setError(t('auth.invalidAge'))
            return
        }
        if (age < 18) {
            setError(t('auth.minimumAge'))
            return
        }

        if (password !== confirmPassword) {
            setError(t('auth.passwordsDoNotMatch'))
            return
        }

        setSubmitting(true)
        try {
            const result = await apiRequest('/auth/register', {
                method: 'POST',
                body: JSON.stringify({
                    name: fullName,
                    email,
                    password,
                    profile: {
                        dateOfBirth,
                        gender: gender === 'male' ? 'Male' : 'Female',
                    },
                }),
            })
            clearAuth()
            localStorage.setItem('authToken', result.token)
            localStorage.setItem('authUser', JSON.stringify(result.user))
            navigate('/dashboard')
        } catch (requestError) {
            setError(requestError.message)
        } finally {
            setSubmitting(false)
        }
    }

    return (
        <div>
            <div className="signup-content">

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
                    className="signup-shapes"
                    viewBox="0 0 1000 700"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                >
                    <path d="M560 0 C700 15 790 80 790 170 C790 240 900 280 1000 296 L1000 0 Z" />
                    <path d="M0 430 C90 540 190 585 260 568 C330 550 380 565 400 600 C412 625 414 670 416 700 L0 700 Z" />
                    <path d="M1000 507 C930 540 895 580 895 610 C895 650 840 685 790 700 L1000 700 Z" />
                </svg>

                {/* Sign Up content */}
                <div className="signup-page">

                    <div className="signup-card">

                        <div className="signup-tabs">

                            <button className="active" type="button">
                                {t('auth.signUp')}
                            </button>

                            <button
                                type="button"
                                onClick={() => navigate('/sign-in')}
                            >
                                {t('auth.signIn')}
                            </button>

                        </div>

                        <div className="signup-heading">

                            <h2>{t('auth.signUpTitle')}</h2>

                            <p>
                                {t('auth.signUpSubtitle')}
                            </p>

                        </div>

                        <form
                            className="signup-form"
                            method="POST"
                            onSubmit={handleSubmit}
                        >

                           <div className="signup-field">
                             <label htmlFor="fullName">
                                {t('auth.fullName')} <span className="required-star">*</span>
                             </label>

                                    <input
                                        type="text"
                                        id="fullName"
                                        name="fullName"
                                        placeholder={t('auth.fullNamePlaceholder')}
                                        autoComplete="name"
                                        required
                                    />
                                </div>

                    <div className="signup-field">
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
                    <div className="signup-field">
                        <label htmlFor="dateOfBirth">
                            {t('auth.dateOfBirth')} <span className="required-star">*</span>
                        </label>

                        <input
                            type="date"
                            id="dateOfBirth"
                            name="dateOfBirth"
                            autoComplete="bday"
                            required
                        />
                    </div>

<div className="signup-field">
    <label htmlFor="gender">
        {t('auth.gender')} <span className="required-star">*</span>
    </label>

    <select
        id="gender"
        name="gender"
        defaultValue=""
        required
    >
        <option value="" disabled>{t('options.selectGender')}</option>
        <option value="male">{t('options.male')}</option>
        <option value="female">{t('options.female')}</option>
    </select>
</div>
{/* Password */}
<div className="signup-field">
    <label htmlFor="password">
        {t('auth.password')} <span className="required-star">*</span>
    </label>

    <div className="password-wrapper">
        <input
            type={showPassword ? "text" : "password"}
            id="password"
            name="password"
            placeholder={t('auth.passwordPlaceholder')}
            autoComplete="new-password"
            minLength="8"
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


{/* Confirm Password */}
<div className="signup-field">
    <label htmlFor="confirmPassword">
        {t('auth.confirmPassword')} <span className="required-star">*</span>
    </label>

    <div className="password-wrapper">
        <input
            type={showConfirmPassword ? "text" : "password"}
            id="confirmPassword"
            name="confirmPassword"
            placeholder={t('auth.confirmPasswordPlaceholder')}
            autoComplete="new-password"
            minLength="8"
            required
        />

        <button
            type="button"
            className="password-toggle"
            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
        >
            <img
                src={showConfirmPassword ? eyeOpenIcon : eyeClosedIcon}
                alt={showConfirmPassword ? t('auth.hidePassword') : t('auth.showPassword')}
            />
        </button>
    </div>
</div>

                            {error && <p role="alert" style={{ color: '#b91c1c', margin: 0 }}>{error}</p>}
                            <button
                                type="submit"
                                className="signup-submit"
                                disabled={submitting}
                            >
                                {submitting ? t('auth.creatingAccount') : t('auth.createAccount')}
                            </button>

                        </form>

                        <div className="signup-divider">
                            <span></span>
                            <p>{t('common.or')}</p>
                            <span></span>
                        </div>

                        <div className="signup-footer">

                            {t('auth.haveAccount')}

                            <button
                                type="button"
                                onClick={() => navigate('/sign-in')}
                            >
                                {t('auth.signIn')}
                            </button>

                        </div>

                    </div>

                    {/* Branding (bottom-left) */}
                    <div className="signup-branding">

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