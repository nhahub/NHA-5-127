import React from 'react'

import '../stylesheets/About.css'

import { useTranslation } from '../../../../i18n'
import About_image from "../../../../assets/images/About_image.png"
export default function About({id}) {
    const { t } = useTranslation()
    return (
        <div id={id}>
            <div className="about-container">
                <div className="about-content">

                    <div className="about-heading">
                        <p className="about-label">{t('landing.aboutLabel')}</p>

                        <h2>{t('landing.aboutTitle')}</h2>

                        <p className="about-description">
                        {t('landing.aboutDescription')}
                        </p>
                    
                    </div>

                    <div className="about-features">
                        <div className="feature-card">{t('landing.aboutCard1')}</div>
                        <div className="feature-card">{t('landing.aboutCard2')}</div>
                        <div className="feature-card">{t('landing.aboutCard3')}</div>
                        <div className="feature-card">{t('landing.aboutCard4')}</div>
                    </div>

                </div>
            
                <div className="about-image">

                    <img
                        src={About_image}
                        alt={t('landing.aboutImageAlt')}
                        className="about-main-image"
                    />

                    {/* Top Left Card */}
                    <div className="floating-card card-top-left">
                        <div className="floating-icon blue-icon">
                            <span>↗</span>
                        </div>

                        <div>
                            <h4>{t('landing.floatMonitoring')}</h4>
                            <p>{t('landing.floatMonitoringSub')}</p>
                        </div>
                    </div>

                    {/* Top Right Card */}
                    <div className="floating-card card-top-right">
                        <div className="floating-icon green-icon">
                            <span>✓</span>
                        </div>

                        <div>
                            <h4>{t('landing.floatRisk')}</h4>
                            <p>{t('landing.floatRiskSub')}</p>
                        </div>
                    </div>

                    {/* Bottom Left Card */}
                    <div className="floating-card card-bottom-left">
                        <div className="floating-icon purple-icon">
                            <span>♥</span>
                        </div>

                        <div>
                            <h4>{t('landing.floatInsights')}</h4>
                            <p>{t('landing.floatInsightsSub')}</p>
                        </div>
                    </div>

                </div>
            </div>
        </div>
    )
}
