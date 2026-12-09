
import React from 'react'
import Section from '../../../../components/section/components/Section';
import { useOutletContext } from 'react-router-dom';
import '../stylesheets/Liver_Input.css';
import { useTranslation } from '../../../../i18n';

export default function Liver_Input() {
    const { formValues, handleInputChange } = useOutletContext()
    const { t } = useTranslation()

    return (
        <div className="liver-input-page">

            <Section title={t('dashboard.liver')}>
                <div className="input-fields-container">

                    <div className="input-container">
                        <div className="label-input">
                            <label htmlFor="liver-total-bilirubin" className="input-label">
                                {t('patientInfo.totalBilirubin')}:
                            </label>
                            <input
                                type="number"
                                min="0.05"
                                max="100"
                                step="0.01"
                                id="liver-total-bilirubin"
                                name="liver:total_bilirubin"
                                placeholder={t('patientInfo.enterMeasurement', { value: t('patientInfo.totalBilirubin') })}
                                className="input-field"
                                value={formValues['liver:total_bilirubin'] ?? ''}
                                onChange={handleInputChange}
                            />
                        </div>
                      <p className="description">
    {t('patientInfo.totalBilirubinDesc')}
    <br /><span className="normal-range">{t('patientInfo.totalBilirubinRange')}</span>
</p>
                    </div>

                    <div className="input-container">
                        <div className="label-input">
                            <label htmlFor="liver-direct-bilirubin" className="input-label">
                                {t('patientInfo.directBilirubin')}:
                            </label>
                            <input
                                type="number"
                                min="0"
                                max="50"
                                step="0.01"
                                id="liver-direct-bilirubin"
                                name="liver:direct_bilirubin"
                                placeholder={t('patientInfo.enterMeasurement', { value: t('patientInfo.directBilirubin') })}
                                className="input-field"
                                value={formValues['liver:direct_bilirubin'] ?? ''}
                                onChange={handleInputChange}
                            />
                        </div>
                      <p className="description">
    {t('patientInfo.directBilirubinDesc')}
    <br /><span className="normal-range">{t('patientInfo.directBilirubinRange')}</span>
</p>
                    </div>

                    <div className="input-container">
                        <div className="label-input">
                            <label htmlFor="liver-alkaline-phosphotase" className="input-label">
                                {t('patientInfo.alkalinePhosphatase')}:
                            </label>
                            <input
                                type="number"
                                min="10"
                                max="5000"
                                step="1"
                                id="liver-alkaline-phosphotase"
                                name="liver:alkaline_phosphotase"
                                placeholder={t('patientInfo.enterMeasurement', { value: t('patientInfo.alkalinePhosphatase') })}
                                className="input-field"
                                value={formValues['liver:alkaline_phosphotase'] ?? ''}
                                onChange={handleInputChange}
                            />
                        </div>
                      <p className="description">
    {t('patientInfo.alkalinePhosphataseDesc')}
    <br /><span className="normal-range">{t('patientInfo.alkalinePhosphataseRange')}</span>
</p>
                    </div>

                    <div className="input-container">
                        <div className="label-input">
                            <label htmlFor="liver-alamine-aminotransferase" className="input-label">
                                {t('patientInfo.alt')}:
                            </label>
                            <input
                                type="number"
                                min="1"
                                max="5000"
                                step="1"
                                id="liver-alamine-aminotransferase"
                                name="liver:alamine_aminotransferase"
                                placeholder={t('patientInfo.enterMeasurement', { value: t('patientInfo.alt') })}
                                className="input-field"
                                value={formValues['liver:alamine_aminotransferase'] ?? ''}
                                onChange={handleInputChange}
                            />
                        </div>
                      <p className="description">
    {t('patientInfo.altDesc')}
    <br /><span className="normal-range">{t('patientInfo.altRange')}</span>
</p>
                    </div>

                    <div className="input-container">
                        <div className="label-input">
                            <label htmlFor="liver-aspartate-aminotransferase" className="input-label">
                                {t('patientInfo.ast')}:
                            </label>
                            <input
                                type="number"
                                min="1"
                                max="10000"
                                step="1"
                                id="liver-aspartate-aminotransferase"
                                name="liver:aspartate_aminotransferase"
                                placeholder={t('patientInfo.enterMeasurement', { value: t('patientInfo.ast') })}
                                className="input-field"
                                value={formValues['liver:aspartate_aminotransferase'] ?? ''}
                                onChange={handleInputChange}
                            />
                        </div>
                      <p className="description">
    {t('patientInfo.astDesc')}
    <br /><span className="normal-range">{t('patientInfo.astRange')}</span>
</p>
                    </div>

                    <div className="input-container">
                        <div className="label-input">
                            <label htmlFor="liver-total-proteins" className="input-label">
                                {t('patientInfo.totalProteins')}:
                            </label>
                            <input
                                type="number"
                                min="1"
                                max="20"
                                step="0.1"
                                id="liver-total-proteins"
                                name="liver:total_proteins"
                                placeholder={t('patientInfo.enterMeasurement', { value: t('patientInfo.totalProteins') })}
                                className="input-field"
                                value={formValues['liver:total_proteins'] ?? ''}
                                onChange={handleInputChange}
                            />
                        </div>
                      <p className="description">
    {t('patientInfo.totalProteinsDesc')}
    <br /><span className="normal-range">{t('patientInfo.totalProteinsRange')}</span>
</p>
                    </div>

                    <div className="input-container">
                        <div className="label-input">
                            <label htmlFor="liver-albumin" className="input-label">
                                {t('patientInfo.albumin')}:
                            </label>
                            <input
                                type="number"
                                min="0.5"
                                max="12"
                                step="0.1"
                                id="liver-albumin"
                                name="liver:albumin"
                                placeholder={t('patientInfo.enterMeasurement', { value: t('patientInfo.albumin') })}
                                className="input-field"
                                value={formValues['liver:albumin'] ?? ''}
                                onChange={handleInputChange}
                            />
                        </div>
                    <p className="description">
    {t('patientInfo.albuminDesc')}
    <br /><span className="normal-range">{t('patientInfo.albuminRange')}</span>
</p>
                    </div>

                    <div className="input-container">
                        <div className="label-input">
                            <label htmlFor="liver-albumin-and-globulin-ratio" className="input-label">
                                {t('patientInfo.albuminGlobulinRatio')}:
                            </label>
                            <input
                                type="number"
                                min="0.1"
                                max="10"
                                step="0.01"
                                id="liver-albumin-and-globulin-ratio"
                                name="liver:albumin_and_globulin_ratio"
                                placeholder={t('patientInfo.enterMeasurement', { value: t('patientInfo.albuminGlobulinRatio') })}
                                className="input-field"
                                value={formValues['liver:albumin_and_globulin_ratio'] ?? ''}
                                onChange={handleInputChange}
                            />
                        </div>
                      <p className="description">
    {t('patientInfo.albuminGlobulinRatioDesc')}
    <br /><span className="normal-range">{t('patientInfo.albuminGlobulinRatioRange')}</span>
</p>
                    </div>

                </div>
            </Section>

        </div>
    )
}