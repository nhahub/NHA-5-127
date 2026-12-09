
import React, { useEffect, useState } from 'react'

import './Edit_Profile.css'
import { useNavigate } from 'react-router-dom'

import Head_Title from '../../components/head_title/components/Head_Title'
import Profile_Page_Title_logo from '../../assets/icons/Profile_Page_Title_logo.svg'
import Section from '../../components/section/components/Section'
import Button from '../../components/button/components/Button'
// Icons
import Date_Icon from '../../assets/icons/Profile_Date.svg'
import Gender_Icon from '../../assets/icons/Profile_Gender.svg'
import Height_Icon from '../../assets/icons/Profile_Height.svg'
import Weight_Icon from '../../assets/icons/Profile_Weight.svg'

import Activity_Icon from '../../assets/icons/Profile_ActivityLevel.svg'
import Smoking_Icon from '../../assets/icons/Profile_Smoking_Health.svg'
import Alcohol_Icon from '../../assets/icons/Profile_Alcohol_Health.svg'
import Medical_Condition_Icon from '../../assets/icons/Profile_Medical_Health.svg'
import { apiRequest, getAuthToken } from '../../lib/api'
import { useSettings } from '../../context/SettingsContext'
import { useTranslation } from '../../i18n'
import { convertMeasurement, unitForSystem } from '../../utils/measurements'
import { getAgeFromDateOfBirth } from '../../utils/age'

const MIN_HEIGHT_CM = 120
const MAX_HEIGHT_CM = 220
const MIN_WEIGHT_KG = 40
const MAX_WEIGHT_KG = 180
const MAX_UPLOAD_FILE_SIZE = 8 * 1024 * 1024
const MAX_PROFILE_IMAGE_BYTES = 512 * 1024
const SUPPORTED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])

function loadImage(imageUrl, t) {
    return new Promise((resolve, reject) => {
        const image = new Image()
        image.onload = () => resolve(image)
        image.onerror = () => reject(new Error(t('editProfile.errorReadImage')))
        image.src = imageUrl
    })
}

function canvasToBlob(canvas, quality, t) {
    return new Promise((resolve, reject) => {
        canvas.toBlob(
            (blob) => blob
                ? resolve(blob)
                : reject(new Error(t('editProfile.errorProcessImage'))),
            'image/jpeg',
            quality,
        )
    })
}

function blobToDataUrl(blob, t) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(reader.result)
        reader.onerror = () => reject(new Error(t('editProfile.errorPrepareImage')))
        reader.readAsDataURL(blob)
    })
}

async function prepareProfileImage(file, t) {
    if (!SUPPORTED_IMAGE_TYPES.has(file.type)) {
        throw new Error(t('editProfile.errorImageType'))
    }
    if (file.size > MAX_UPLOAD_FILE_SIZE) {
        throw new Error(t('editProfile.errorImageSize'))
    }

    const imageUrl = URL.createObjectURL(file)
    try {
        const image = await loadImage(imageUrl, t)
        const canvas = document.createElement('canvas')
        let targetDimension = 512

        while (targetDimension >= 256) {
            const scale = Math.min(1, targetDimension / Math.max(image.naturalWidth, image.naturalHeight))
            canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
            canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
            const context = canvas.getContext('2d')
            if (!context) throw new Error(t('editProfile.errorBrowserProcess'))
            context.drawImage(image, 0, 0, canvas.width, canvas.height)

            for (const quality of [0.86, 0.76, 0.66, 0.56]) {
                const blob = await canvasToBlob(canvas, quality, t)
                if (blob.type !== 'image/jpeg') {
                    throw new Error(t('editProfile.errorBrowserConvert'))
                }
                if (blob.size <= MAX_PROFILE_IMAGE_BYTES) {
                    return await blobToDataUrl(blob, t)
                }
            }
            targetDimension = Math.floor(targetDimension * 0.75)
        }
    } finally {
        URL.revokeObjectURL(imageUrl)
    }

    throw new Error(t('editProfile.errorImageTooLarge'))
}

export default function Edit_Profile() {
    const { units } = useSettings()
    const { t, unitLabel } = useTranslation()
    const navigate = useNavigate()
    const [profileImage, setProfileImage] = useState('')
    const [profile, setProfile] = useState({
        name: '', email: '', city: '', country: '',
        dateOfBirth: '', gender: 'unknown', height: '', weight: '',
        activityLevel: 'Moderate', smokingStatus: 'No', alcoholStatus: 'No',
        medicalCondition: 'None',
    })
    const [submitting, setSubmitting] = useState(false)
    const [uploading, setUploading] = useState(false)
    const [profileLoading, setProfileLoading] = useState(() => Boolean(getAuthToken()))
    const [error, setError] = useState(() => getAuthToken() ? '' : t('dashboard.signInRequired'))

    const heightUnit = unitLabel(unitForSystem('height', units.unitSystem))
    const weightUnit = unitLabel(unitForSystem('weight', units.unitSystem))

    useEffect(() => {
        const token = getAuthToken()
        if (!token) return
        apiRequest('/auth/me', { token })
            .then(({ user }) => {
                const p = user.profile ?? {}
                setProfileImage(p.image ?? '')
                setProfile({
                    name: user.name ?? '',
                    email: user.email ?? '',
                    city: p.city ?? '',
                    country: p.country ?? '',
                    dateOfBirth: p.dateOfBirth ? p.dateOfBirth.slice(0, 10) : '',
                    gender: p.gender ?? 'unknown',
                    height: p.heightCm ?? '',
                    weight: p.weightKg ?? '',
                    activityLevel: p.activityLevel ?? 'Moderate',
                    smokingStatus: p.smokingStatus ?? 'No',
                    alcoholStatus: p.alcoholStatus ?? 'No',
                    medicalCondition: p.medicalCondition ?? 'None',
                })
            })
            .catch((requestError) => setError(requestError.message))
            .finally(() => setProfileLoading(false))
    }, [t])

    const handleSubmit = async (event) => {
        event.preventDefault()
        setError('')
        if (profile.dateOfBirth) {
            const age = getAgeFromDateOfBirth(profile.dateOfBirth)
            if (age === null || age > 120) {
                setError(t('auth.invalidAge'))
                return
            }
            if (age < 18) {
                setError(t('auth.minimumAge'))
                return
            }
        }
        const token = getAuthToken()
        if (!token) {
            setError(t('dashboard.signInRequired'))
            return
        }
        setSubmitting(true)
        try {
            const result = await apiRequest('/auth/me', {
                method: 'PUT',
                token,
                body: JSON.stringify({
                    name: profile.name,
                    email: profile.email,
                    profile: {
                        city: profile.city,
                        country: profile.country,
                        dateOfBirth: profile.dateOfBirth || undefined,
                        gender: profile.gender,
                        heightCm: profile.height ? Number(profile.height) : undefined,
                        weightKg: profile.weight ? Number(profile.weight) : undefined,
                        activityLevel: profile.activityLevel,
                        smokingStatus: profile.smokingStatus,
                        alcoholStatus: profile.alcoholStatus,
                        medicalCondition: profile.medicalCondition,
                        image: profileImage || undefined,
                    },
                }),
            })
            localStorage.setItem('authUser', JSON.stringify(result.user))
            navigate('/profile')
        } catch (requestError) {
            setError(requestError.message)
        } finally {
            setSubmitting(false)
        }
    }

    const handleImageUpload = async (event) => {
        const input = event.currentTarget
        const file = input.files?.[0]
        if (!file) return

        setError('')
        setUploading(true)
        try {
            setProfileImage(await prepareProfileImage(file, t))
        } catch (uploadError) {
            setError(uploadError.message)
        } finally {
            input.value = ''
            setUploading(false)
        }
    }

    const openDatePicker = (event) => {
        try {
            event.currentTarget.showPicker?.()
        } catch {

        }
    }
    return (
        <div className='edit-profile-page'>

            <Head_Title
                title={t('editProfile.title')}
                pageTitle={true}
                subtitle={t('editProfile.subtitle')}
                logo={Profile_Page_Title_logo}
            />

            <form className='edit-profile-form' onSubmit={handleSubmit}>

                {/* Profile Information */}
                <div className='profile-info-section'>
                    <Section>

                        <div className='profile-info-layout'>

                            <div className='profile-photo'>
    <img
        className='profile-photo-image'
    src={profileImage || Profile_Page_Title_logo}
        alt={t('editProfile.photoAlt')}
    />

    <input
        type='file'
        id='profile-photo'
        name='profile-photo'
        accept='image/jpeg,image/png,image/webp'
        className='visually-hidden'
        onChange={handleImageUpload}
    />

    <label htmlFor='profile-photo' className='upload-photo-label'>
        {uploading ? t('editProfile.processing') : t('editProfile.upload')}
    </label>
</div>

                            <div className='profile-fields'>

                                <div className='form-group'>
                                    <label htmlFor='full-name'>{t('auth.fullName')}</label>
                                    <input
                                        type='text'
                                        id='full-name'
                                        name='full-name'
                                        placeholder={t('editProfile.namePlaceholder')}
                                        value={profile.name}
                                        onChange={(event) => setProfile((current) => ({ ...current, name: event.target.value }))}
                                    />
                                </div>

                                <div className='form-group'>
                                    <label htmlFor='email'>{t('editProfile.email')}</label>
                                    <input
                                        type='email'
                                        id='email'
                                        name='email'
                                        placeholder={t('editProfile.emailPlaceholder')}
                                        value={profile.email}
                                        onChange={(event) => setProfile((current) => ({ ...current, email: event.target.value }))}
                                    />
                                </div>

                                <div className='form-group'>
                                    <label htmlFor='city'>{t('editProfile.city')}</label>
                                    <input
                                        type='text'
                                        id='city'
                                        name='city'
                                                value={profile.city}
                                                onChange={(event) => setProfile((current) => ({ ...current, city: event.target.value }))}

                                    />
                                </div>

                                <div className='form-group'>
                                    <label htmlFor='country'>{t('editProfile.country')}</label>
                                    <input
                                        type='text'
                                        id='country'
                                        name='country'
                                                value={profile.country}
                                                onChange={(event) => setProfile((current) => ({ ...current, country: event.target.value }))}

                                    />
                                </div>

                            </div>

                            <div className='profile-buttons'>
    <Button
        buttonContent={t('common.save')}
        appearance='default'
        type='submit'
        disabled={submitting || uploading || profileLoading}
    />

    <Button
        buttonContent={t('common.cancel')}
        appearance='cancel'
        type='button'
        actionOnClick={() => navigate('/profile')}
    />
</div>

                        </div>

                    </Section>
                </div>


                {/* Personal Information */}
                <Section title={t('profile.personalInformation')}>

                    <div className='details-fields'>

                        <div className='form-group'>
                            <label htmlFor='date-of-birth'>{t('profile.dateOfBirth')}</label>

                            <div className='input-with-icon'>
                                <img src={Date_Icon} alt='' aria-hidden='true' className='field-icon' />

                                <input
                                    type='date'
                                    id='date-of-birth'
                                    name='date-of-birth'
                                    onClick={openDatePicker}
                                    required
                                    value={profile.dateOfBirth}
                                    onChange={(event) => setProfile((current) => ({ ...current, dateOfBirth: event.target.value }))}
                                />
                            </div>
                        </div>


                        <div className='form-group'>
                            <label htmlFor='gender'>{t('profile.gender')}</label>

                            <div className='input-with-icon'>
                                <img src={Gender_Icon} alt='' aria-hidden='true' className='field-icon' />

                                <select id='gender' name='gender' value={profile.gender} onChange={(event) => setProfile((current) => ({ ...current, gender: event.target.value }))}>
                                    <option value='Female'>{t('options.female')}</option>
                                    <option value='Male'>{t('options.male')}</option>
                                </select>
                            </div>
                        </div>


                        <div className='form-group'>
                            <label htmlFor='height'>{t('editProfile.heightWithUnit', { unit: heightUnit })}</label>

                            <div className='input-with-icon'>
                                <img src={Height_Icon} alt='' aria-hidden='true' className='field-icon' />

                                <input
                                    type='number'
                                    id='height'
                                    name='height'
                                    placeholder={units.unitSystem === 'Imperial'
                                        ? `65 ${t('unit.in')}`
                                        : `165 ${t('unit.cm')}`}
                                    min={units.unitSystem === 'Imperial'
                                        ? convertMeasurement(MIN_HEIGHT_CM, 'height', 'cm', 'in')
                                        : MIN_HEIGHT_CM}
                                    max={units.unitSystem === 'Imperial'
                                        ? convertMeasurement(MAX_HEIGHT_CM, 'height', 'cm', 'in')
                                        : MAX_HEIGHT_CM}
                                    step='0.1'
                                    value={profile.height === '' ? '' : units.unitSystem === 'Imperial'
                                        ? convertMeasurement(profile.height, 'height', 'cm', 'in').toFixed(1)
                                        : profile.height}
                                    onChange={(event) => {
                                        const height = event.target.value === '' ? '' : units.unitSystem === 'Imperial'
                                            ? convertMeasurement(event.target.value, 'height', 'in', 'cm')
                                            : event.target.value
                                        setProfile((current) => ({ ...current, height: String(height) }))
                                    }}
                                />
                            </div>
                        </div>


                        <div className='form-group'>
                            <label htmlFor='weight'>{t('editProfile.weightWithUnit', { unit: weightUnit })}</label>

                            <div className='input-with-icon'>
                                <img src={Weight_Icon} alt='' aria-hidden='true' className='field-icon' />

                                <input
                                    type='number'
                                    id='weight'
                                    name='weight'
                                    placeholder={units.unitSystem === 'Imperial'
                                        ? `132 ${t('unit.lbs')}`
                                        : `60 ${t('unit.kg')}`}
                                    min={units.unitSystem === 'Imperial'
                                        ? convertMeasurement(MIN_WEIGHT_KG, 'weight', 'kg', 'lbs')
                                        : MIN_WEIGHT_KG}
                                    max={units.unitSystem === 'Imperial'
                                        ? convertMeasurement(MAX_WEIGHT_KG, 'weight', 'kg', 'lbs')
                                        : MAX_WEIGHT_KG}
                                    step='0.1'
                                    value={profile.weight === '' ? '' : units.unitSystem === 'Imperial'
                                        ? convertMeasurement(profile.weight, 'weight', 'kg', 'lbs').toFixed(1)
                                        : profile.weight}
                                    onChange={(event) => {
                                        const weight = event.target.value === '' ? '' : units.unitSystem === 'Imperial'
                                            ? convertMeasurement(event.target.value, 'weight', 'lbs', 'kg')
                                            : event.target.value
                                        setProfile((current) => ({ ...current, weight: String(weight) }))
                                    }}
                                />
                            </div>
                        </div>

                    </div>

                </Section>


                {/* Health & Lifestyle */}
                <Section title={t('profile.healthLifestyle')}>

                    <div className='details-fields'>

                        <div className='form-group'>
                            <label htmlFor='activity-level'>{t('profile.activityLevel')}</label>

                            <div className='input-with-icon'>
                                <img src={Activity_Icon} alt='' aria-hidden='true' className='field-icon' />

                                <select id='activity-level' name='activity-level' value={profile.activityLevel} onChange={(event) => setProfile((current) => ({ ...current, activityLevel: event.target.value }))}>
                                    <option value='Low'>{t('editProfile.activityLow')}</option>
                                    <option value='Moderate'>{t('editProfile.activityModerate')}</option>
                                    <option value='High'>{t('editProfile.activityHigh')}</option>
                                </select>
                            </div>
                        </div>


                        <div className='form-group'>
                            <label htmlFor='smoking'>{t('profile.smoking')}</label>

                            <div className='input-with-icon'>
                                <img src={Smoking_Icon} alt='' aria-hidden='true' className='field-icon' />

                                <select id='smoking' name='smoking' value={profile.smokingStatus} onChange={(event) => setProfile((current) => ({ ...current, smokingStatus: event.target.value }))}>
                                    <option value='No'>{t('common.no')}</option>
                                    <option value='Yes'>{t('common.yes')}</option>
                                </select>
                            </div>
                        </div>


                        <div className='form-group'>
                            <label htmlFor='alcohol'>{t('profile.alcohol')}</label>

                            <div className='input-with-icon'>
                                <img src={Alcohol_Icon} alt='' aria-hidden='true' className='field-icon' />

                                <select id='alcohol' name='alcohol' value={profile.alcoholStatus} onChange={(event) => setProfile((current) => ({ ...current, alcoholStatus: event.target.value }))}>
                                    <option value='No'>{t('common.no')}</option>
                                    <option value='Yes'>{t('common.yes')}</option>
                                </select>
                            </div>
                        </div>


                        <div className='form-group'>
                            <label htmlFor='medical-condition'>{t('editProfile.medicalCondition')}</label>

                            <div className='input-with-icon'>
                                <img src={Medical_Condition_Icon} alt='' aria-hidden='true' className='field-icon' />

                                <select id='medical-condition' name='medical-condition' value={profile.medicalCondition} onChange={(event) => setProfile((current) => ({ ...current, medicalCondition: event.target.value }))}>
                                    <option value='None'>{t('common.none')}</option>
                                    <option value='Diabetes'>{t('editProfile.conditionDiabetes')}</option>
                                    <option value='Heart Disease'>{t('editProfile.conditionHeartDisease')}</option>
                                    <option value='Hypertension'>{t('editProfile.conditionHypertension')}</option>
                                    <option value='Other'>{t('editProfile.conditionOther')}</option>
                                </select>
                            </div>
                        </div>

                    </div>

                </Section>
                {error && <p role='alert' style={{ color: '#b91c1c' }}>{error}</p>}

            </form>

        </div>
    )
}
 
