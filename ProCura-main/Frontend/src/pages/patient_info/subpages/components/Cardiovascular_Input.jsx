
import React from 'react'
import { useOutletContext, useNavigate } from 'react-router-dom'
import Section from '../../../../components/section/components/Section'
import '../stylesheets/Cardiovascular_Input.css'
import { useTranslation } from '../../../../i18n'
import Button from '../../../../components/button/components/Button'
import Profile_Button_logo from '../../../../assets/icons/Profile_Button_logo.svg'

export default function Cardiovascular_Input() {
    const { formValues, handleInputChange } = useOutletContext()
    const navigate = useNavigate()
    const { t } = useTranslation()

    return (
        <div className="cardiovascular-input-page">

            <Section title={t('dashboard.cardiovascular')}>

                <div className="cardiovascular-section-grid">

                    <div className="cardiovascular-cholesterol-column">

                        <div className="input-fields-container">

                            <div className="input-container">
                                <div className="label-input">
                                    <label
                                        htmlFor="cardiovascular-cholesterol"
                                        className="input-label"
                                    >
                                        {t('patientInfo.cholesterol')}
                                    </label>

                                    <select
                                        id="cardiovascular-cholesterol"
                                        name="cardiovascular:cholesterol"
                                        className="input-field"
                                        value={formValues['cardiovascular:cholesterol'] ?? ''}
                                        onChange={handleInputChange}
                                    >
                                        <option value="">{t('options.selectCholesterol')}</option>
                                        <option value="1">{t('options.normal')}</option>
                                        <option value="2">{t('options.aboveNormal')}</option>
                                        <option value="3">{t('options.wellAboveNormal')}</option>
                                    </select>
                                </div>

                                <p className="description">
    {t('patientInfo.cholesterolDesc')}
    <br />
    <span className="normal-range">
        {t('patientInfo.desirableCholesterolRange')}
    </span>
</p>
                            </div>

                            <div className="input-container">
                                <div className="label-input">
                                    <label
                                        htmlFor="cardiovascular-gluc"
                                        className="input-label"
                                    >
                                        {t('patientInfo.glucoseCategory')}
                                    </label>

                                    <select
                                        id="cardiovascular-gluc"
                                        name="cardiovascular:gluc"
                                        className="input-field"
                                        value={formValues['cardiovascular:gluc'] ?? ''}
                                        onChange={handleInputChange}
                                    >
                                        <option value="">{t('options.selectGlucose')}</option>
                                        <option value="1">{t('options.normal')}</option>
                                        <option value="2">{t('options.aboveNormal')}</option>
                                        <option value="3">{t('options.wellAboveNormal')}</option>
                                    </select>
                                </div>
                                    <p className="description">
    {t('patientInfo.glucoseDesc')}
    <br />
    <span className="normal-range">
        {t('patientInfo.normalFastingGlucoseRange')}
    </span>
</p>
                                
                            </div>

                        </div>
                    </div>

                    {/* Column 2: General Health Information */}
                    <div className="cardiovascular-profile-notice">

                        <div className="cardiovascular-notice-icon">
                            <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                                <circle cx="12" cy="12" r="9" />
                                <path d="M12 11v5m0-8h.01" />
                            </svg>
                        </div>

                        <div className="cardiovascular-notice-content">
                            <h3>{t('patientInfo.cardioNoticeTitle')}</h3>

                            <p>
                                {t('patientInfo.cardioNotice')}
                            </p>

                            <Button
                                buttonContent={t('patientInfo.goToProfile')}
                                actionOnClick={() => navigate('/profile')}
                                logoLeft={Profile_Button_logo}
                            />
                        </div>

                    </div>

                </div>

            </Section>

        </div>
    )
}
