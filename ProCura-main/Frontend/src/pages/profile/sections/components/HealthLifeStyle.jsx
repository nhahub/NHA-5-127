import React from 'react'
import '../stylesheets/HealthLifeStyle.css';
import { useState, useEffect } from "react";
import Section from '../../../../components/section/components/Section';
import Profile_ActivityLevel from "../../../../assets/icons/Profile_ActivityLevel.svg";
import Profile_Smoking_Health from "../../../../assets/icons/Profile_Smoking_Health.svg";
import Profile_Alcohol_Health from "../../../../assets/icons/Profile_Alcohol_Health.svg";
import Profile_Medical_Health from "../../../../assets/icons/Profile_Medical_Health.svg"
import { apiRequest, getAuthToken } from '../../../../lib/api'
import { useTranslation } from '../../../../i18n'
import { enumLabel } from '../../../../i18n/enums'

export default function HealthLifeStyle() {
    const { t } = useTranslation()
    const [profile, setProfile] = useState({
        activityLevel: "Moderate",
        smokingStatus: "No",
        alcoholStatus:"No",
        medicalCondition: "None",
    });

useEffect(() => {
  const token = getAuthToken()
  if (!token) return
  apiRequest('/auth/me', { token })
    .then(({ user }) => {
      const p = user.profile ?? {}
      setProfile({
        activityLevel: p.activityLevel ?? 'Moderate',
        smokingStatus: p.smokingStatus ?? 'No',
        alcoholStatus: p.alcoholStatus ?? 'No',
        medicalCondition: p.medicalCondition ?? 'None',
      })
    })
    .catch((error) => console.error('Failed to load profile health details:', error))
}, []);
    return (
         <div className='health-section'>
            <Section title={t('profile.healthLifestyle')}>
                <div className='health-info-container'>
                    <div className="info-item">
                        <span>{t('profile.activityLevel')}</span>
                        <div className="info-value">
                                <img src={Profile_ActivityLevel} alt={t('profile.activityLevel')} className='info-icon' />
                                <p>{enumLabel('activityLevel', profile.activityLevel, t)}</p>
                            </div>
                        </div>
                
                        <div className="info-item">
                        <span>{t('profile.smoking')}</span>
                            <div className="info-value">
                                <img src={Profile_Smoking_Health} alt={t('profile.smoking')} className='info-icon' />
                                <p>{enumLabel('yesNo', profile.smokingStatus, t)}</p>
                            </div>
                        </div>
                
                        <div className="info-item">
                        <span>{t('profile.alcohol')}</span>
                            <div className="info-value">
                                <img src={Profile_Alcohol_Health} alt={t('profile.alcohol')} className='info-icon' />
                                <p>{enumLabel('yesNo', profile.alcoholStatus, t)}</p>
                            </div>
                        </div>
                
                        <div className="info-item">
                        <span>{t('profile.medicalConditions')}</span>
                            <div className="info-value">
                                <img src={Profile_Medical_Health} alt={t('profile.medicalConditions')} className='info-icon' />
                                <p>{enumLabel('medicalCondition', profile.medicalCondition, t)}</p>
                            </div>
                        </div>
                </div>
            </Section>
        </div>
    )
}
