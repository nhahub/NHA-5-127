import React from 'react'
import '../stylesheets/Personal_info.css'
import { useState, useEffect } from "react";
import Section from '../../../../components/section/components/Section'
import Profile_Gender from "../../../../assets/icons/Profile_Gender.svg"
import Profile_Date from "../../../../assets/icons/Profile_Date.svg"
import Profile_Height from "../../../../assets/icons/Profile_Height.svg"
import Profile_Weight from "../../../../assets/icons/Profile_Weight.svg"
import { apiRequest, getAuthToken } from '../../../../lib/api'
import { useSettings } from '../../../../context/SettingsContext'
import { useTranslation } from '../../../../i18n'
import { enumLabel } from '../../../../i18n/enums'

export default function Personal_info() {
  const { units } = useSettings()
  const { t, isRtl, formatHeight, formatWeight } = useTranslation()
  const [profile, setProfile] = useState({
  dateOfBirth: null,
  gender: "unknown",
  height: null,
  weight: null,
});

useEffect(() => {
  const token = getAuthToken()
  if (!token) return
  apiRequest('/auth/me', { token })
    .then(({ user }) => {
      const p = user.profile ?? {}
      const dob = p.dateOfBirth
        ? new Date(p.dateOfBirth).toLocaleDateString(isRtl ? 'ar-EG' : 'en-GB', { day: '2-digit', month: 'long', year: 'numeric' })
        : null
      setProfile({
        dateOfBirth: dob,
        gender: p.gender ?? 'unknown',
        height: p.heightCm ?? null,
        weight: p.weightKg ?? null,
      })
    })
    .catch((error) => console.error('Failed to load profile details:', error))
}, [isRtl]);
  return (
   <div className='personal-section'>
<Section title={t('profile.personalInformation')}>
 <div className='personal-info-container'>
    <div className="info-item">
        <span>{t('profile.dateOfBirth')}</span>
        <div className="info-value">
            <img src={Profile_Date} alt={t('profile.dateOfBirth')} className='info-icon' />
            <p>{profile.dateOfBirth ?? t('patientHistory.unavailable')}</p>
        </div>
        </div>

        <div className="info-item">
        <span>{t('profile.gender')}</span>
         <div className="info-value">
            <img src={Profile_Gender} alt={t('profile.gender')} className='info-icon' />
            <p>{enumLabel('gender', profile.gender, t)}</p>
        </div>
        </div>

        <div className="info-item">
        <span>{t('profile.height')}</span>
         <div className="info-value">
            <img src={Profile_Height} alt={t('profile.height')} className='info-icon' />
            <p>{profile.height === null ? t('patientHistory.unavailable') : formatHeight(profile.height, units.unitSystem)}</p>
        </div>
        </div>

        <div className="info-item">
        <span>{t('profile.weight')}</span>
         <div className="info-value">
            <img src={Profile_Weight} alt={t('profile.weight')} className='info-icon' />
            <p>{profile.weight === null ? t('patientHistory.unavailable') : formatWeight(profile.weight, units.unitSystem)}</p>
        </div>
        </div>
 </div>

</Section>
  </div>
  )
}
