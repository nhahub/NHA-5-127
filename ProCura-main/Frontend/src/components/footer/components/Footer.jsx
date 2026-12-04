import React from 'react'

import '../stylesheet/Footer.css'
import ProCura_logo from '../../../assets/logos/Procura_Logo.svg'
import { useTranslation } from '../../../i18n'

export default function Footer() {
    const { t } = useTranslation()

    return (
        <footer className="footer">

            <div className="footer-container">

                <div className="footer-about">

                    <img src={ProCura_logo} alt={t('app.name')} />

                    <p>
                        {t('footer.tagline')}
                        <br />
                        {t('footer.description')}
                    </p>

                </div>

                <div className="footer-column">

                    <h3>{t('footer.quickLinks')}</h3>

                    <ul>
                        <li><a href="#home">{t('footer.home')}</a></li>
                        <li><a href="#about">{t('footer.aboutUs')}</a></li>
                        <li><a href="#features">{t('footer.features')}</a></li>
                    </ul>

                </div>

                <div className="footer-column">

                    <h3>{t('footer.support')}</h3>

                    <ul>
                        <li><a href="#contact">{t('footer.contactUs')}</a></li>
                        <li><a href="#help">{t('footer.helpCenter')}</a></li>
                        <li><a href="#privacy">{t('footer.privacyPolicy')}</a></li>
                        <li><a href="#terms">{t('footer.termsOfService')}</a></li>
                    </ul>

                </div>

                <div className="footer-column">

                    <h3>{t('footer.ourFeatures')}</h3>

                    <ul>
                        <li><a href="#risk">{t('footer.riskPrediction')}</a></li>
                        <li><a href="#monitoring">{t('footer.monitoring')}</a></li>
                        <li><a href="#insights">{t('footer.insights')}</a></li>
                        <li><a href="#history">{t('footer.history')}</a></li>
                    </ul>

                </div>

            </div>

            <div className="footer-bottom">

                <p>
                    {t('footer.rights')}
                </p>

            </div>

        </footer>
    )
}
