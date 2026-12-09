import React from 'react'
import Section from '../../../../components/section/components/Section';
import { useSettings } from '../../../../context/SettingsContext';
import { useTranslation } from '../../../../i18n';
import '../stylesheets/General_Health_Input.css';

export default function General_Health_Input({formValues, onInputChange, className=''}) {
    const { units } = useSettings()
    const { t } = useTranslation()
    return (
<div className={`patient-info-general-cell ${className}`}>      
        <Section 
            title={t('patientInfo.generalHealthData')}
            >

                <div className="input-fields-container">
                    <div className="input-container">
                        <div className="label-input">
                            <label htmlFor="blood-pressure-systolic" className='input-label'>{t('patientInfo.bloodPressureLabel', { unit: units.bloodPressureUnit })}</label>
                            <div className="mini-input-container">
                                <input type="number" id="blood-pressure-systolic" name="blood-pressure-systolic" placeholder={t('patientInfo.systolic')} aria-label={t('patientInfo.systolicAria')} className='mini-input-field' value={formValues['blood-pressure-systolic'] ?? ''} onChange={onInputChange} />
                                <input type="number" id="blood-pressure-diastolic" name="blood-pressure-diastolic" placeholder={t('patientInfo.diastolic')} aria-label={t('patientInfo.diastolicAria')} className='mini-input-field' value={formValues['blood-pressure-diastolic'] ?? ''} onChange={onInputChange} />
                            </div>
                        </div>
                        
                    </div>
                    <div className="input-container">
                        <div className="label-input">
                            <label htmlFor="heart-rate-bpm" className='input-label'>{t('patientInfo.heartRateLabel', { unit: units.heartRateUnit })}</label>
                            <input type="number" id="heart-rate-bpm" name="heart-rate-bpm" min="20" max="250" step="1" placeholder={t('patientInfo.heartRatePlaceholder')} className='input-field' value={formValues['heart-rate-bpm'] ?? ''} onChange={onInputChange} />
                        </div>
                        
                    </div>
                    <div className="input-container">
                        <div className="label-input">
                            <label htmlFor="blood-glucose-mmg/dl" className='input-label'>{t('patientInfo.bloodGlucoseLabel', { unit: units.bloodGlucoseUnit })}</label>
                            <input type="number" id="blood-glucose-mmg/dl" name="blood-glucose-mmg/dl" min="20" max="2000" step="any" placeholder={t('patientInfo.bloodGlucosePlaceholder')} className='input-field' value={formValues['blood-glucose-mmg/dl'] ?? ''} onChange={onInputChange} />
                        </div>
                        
                    </div>
                    <div className="input-container">
                        <div className="label-input">
                            <label htmlFor="date" className='input-label'>{t('patientInfo.dateTime')}</label>
                            <div className="mini-input-container">
                                <input type="date" id="date" name="date" placeholder={t('patientInfo.datePlaceholder')} className='mini-input-field' value={formValues.date ?? ''} onChange={onInputChange} />
                                <input type="time" id="time" name="time" placeholder={t('patientInfo.timePlaceholder')} className='mini-input-field' value={formValues.time ?? ''} onChange={onInputChange} />
                            </div>
                        </div>
                        
                    </div>
                </div>

            </Section>
        </div>
    )
}