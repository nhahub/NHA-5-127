import React from 'react'

import '../stylesheets/Features.css'

import Section from '../../../../components/section/components/Section'

import { useTranslation } from '../../../../i18n'

import Dashboard_Nav_logo from '../../../../assets/icons/Dashboard_Nav_logo.svg'
import Heart_Rate_icon from '../../../../assets/icons/Heart_Rate_icon.svg'
import Patient_Info_Nav_logo from '../../../../assets/icons/Patient_Info_Nav_logo.svg'
import Blood_Pressure_icon from '../../../../assets/icons/Blood_Pressure_icon.svg'
import Profile_Nav_logo from '../../../../assets/icons/Profile_Nav_logo.svg'
import Settings_Nav_logo from '../../../../assets/icons/Settings_Nav_logo.svg'

const FEATURES = [
    {
        icon: Dashboard_Nav_logo,
        title: 'landing.feature1Title',
        description: 'landing.feature1Desc',
    },
    {
        icon: Heart_Rate_icon,
        title: 'landing.feature2Title',
        description: 'landing.feature2Desc',
    },
    {
        icon: Patient_Info_Nav_logo,
        title: 'landing.feature3Title',
        description: 'landing.feature3Desc',
    },
    {
        icon: Blood_Pressure_icon,
        title: 'landing.feature4Title',
        description: 'landing.feature4Desc',
    },
    {
        icon: Profile_Nav_logo,
        title: 'landing.feature5Title',
        description: 'landing.feature5Desc',
    },
    {
        icon: Settings_Nav_logo,
        title: 'landing.feature6Title',
        description: 'landing.feature6Desc',
    },
]

export default function Features({ id }) {
    const { t } = useTranslation()
    return (
        <div id={id}>
            <div className="features-container">

                <div className="features-heading">
                    <p className="features-label">{t('landing.featuresLabel')}</p>

                    <h2>{t('landing.featuresTitle')}</h2>

                    <p className="features-description">
                        {t('landing.featuresDescription')}
                    </p>
                </div>

                <div className="features-grid">
                    {FEATURES.map(({ icon, title, description }) => (
                        <div className="features-card" key={title}>
                            <Section
                                title={t(title)}
                                subtitle={t(description)}
                                logo={icon}
                            />
                        </div>
                    ))}
                </div>

            </div>
        </div>
    )
}
