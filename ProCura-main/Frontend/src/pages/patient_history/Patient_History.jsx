import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import Section from '../../components/section/components/Section'
import { apiRequest, getAuthToken } from '../../lib/api'
import { useTranslation } from '../../i18n'
import './Patient_History.css'
import Patient_History_Page_Title_logo from '../../assets/icons/Patient_History_Page_Title_logo.svg'
import Head_Title from '../../components/head_title/components/Head_Title'


const diseaseTypes = ['cardiovascular', 'copd', 'diabetes', 'heart', 'liver', 'general']
const diseaseLabelKeys = {
    cardiovascular: 'dashboard.cardiovascular',
    copd: 'dashboard.copd',
    diabetes: 'dashboard.diabetes',
    heart: 'dashboard.heart',
    liver: 'dashboard.liver',
    general: 'dashboard.generalHealth',
}

function formatScore(prediction, t) {
    const score = Number(prediction.score)
    if (!Number.isFinite(score) || score < 0 || score > 1) {
        return t('patientHistory.unavailable')
    }

    if (prediction.type === 'copd') {
        const relative = Number(prediction.relativeToAverage)
        return Number.isFinite(relative)
            ? t('patientHistory.relativeScore', { value: relative.toFixed(1) })
            : t('patientHistory.unavailable')
    }

    const value = (score * 100).toFixed(1)
    if (['cardiovascular', 'heart', 'liver'].includes(prediction.type)) {
        return t('patientHistory.modelScore', { value })
    }
    return `${value}%`
}

function formatCategory(prediction, t) {
    const category = String(prediction.category ?? '').toLowerCase()
    const categoryKey = {
        low: 'dashboard.riskLow',
        moderate: 'dashboard.riskModerate',
        elevated: 'dashboard.riskModerate',
        high: 'dashboard.riskHigh',
    }[category]
    const label = categoryKey ? t(categoryKey) : prediction.category ?? t('patientHistory.unavailable')

    if (['cardiovascular', 'heart', 'liver'].includes(prediction.type)) {
        return t('dashboard.modelTier', { category: label })
    }
    return t('dashboard.categoryRisk', { category: label })
}

export default function Patient_History() {
    const { t, isRtl } = useTranslation()
    const [patient, setPatient] = useState(null)
    const [history, setHistory] = useState([])
    const [historyErrors, setHistoryErrors] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    useEffect(() => {
        let isMounted = true

        async function loadHistory() {
            const token = getAuthToken()
            if (!token) {
                if (isMounted) {
                    setError(t('dashboard.signInRequired'))
                    setLoading(false)
                }
                return
            }

            try {
                const { patients } = await apiRequest('/patients', { token })
                if (!Array.isArray(patients)) {
                    throw new Error(t('dashboard.noPatientRecords'))
                }

                const savedPatientId = localStorage.getItem('procuraPatientId')
                const selectedPatient = patients.find(
                    (item) => (item._id ?? item.id) === savedPatientId,
                ) ?? patients[0] ?? null
                const patientId = selectedPatient?._id ?? selectedPatient?.id

                if (!selectedPatient || typeof patientId !== 'string') {
                    if (isMounted) {
                        setPatient(null)
                        setHistory([])
                    }
                    return
                }

                const results = await Promise.all(diseaseTypes.map(async (type) => {
                    try {
                        const { predictions } = await apiRequest(
                            `/patients/${patientId}/predictions/${type}`,
                            { token },
                        )
                        if (!Array.isArray(predictions)) {
                            throw new Error(t('dashboard.noPatientRecords'))
                        }
                        return { type, predictions }
                    } catch (requestError) {
                        return { type, error: requestError.message }
                    }
                }))

                if (isMounted) {
                    setPatient(selectedPatient)
                    setHistory(results.flatMap(({ type, predictions = [] }) =>
                        predictions.map((prediction) => ({ ...prediction, type })),
                    ).sort((left, right) =>
                        new Date(right.evaluatedAt).getTime() - new Date(left.evaluatedAt).getTime(),
                    ))
                    setHistoryErrors(results.filter((result) => result.error))
                }
            } catch (requestError) {
                if (isMounted) setError(requestError.message)
            } finally {
                if (isMounted) setLoading(false)
            }
        }

        loadHistory()
        return () => {
            isMounted = false
        }
    }, [t])

    const dateLocale = isRtl ? 'ar-EG-u-nu-latn' : 'en-US'
    const dateOfBirth = patient?.demographics?.dateOfBirth
        ? new Date(patient.demographics.dateOfBirth).toLocaleDateString(dateLocale)
        : t('patientHistory.unavailable')
    const vitals = patient?.vitals ?? {}

    return (
        <div className="patient-history-page">

            <Head_Title
                title={t('patientHistory.title')}
                pageTitle={true}
                subtitle={t('patientHistory.subtitle')}
                logo={Patient_History_Page_Title_logo}
            />

            {error && <p className="patient-history-error" role="alert">{error}</p>}
            {loading ? (
                <p className="patient-history-empty">{t('patientHistory.loading')}</p>
            ) : !patient ? (
                <Section title={t('patientHistory.profile')}>
                    <p className="patient-history-empty">{t('patientHistory.noRecord')}</p>
                    <Link className="patient-history-link" to="/patient-info">
                        {t('patientHistory.addHealthData')}
                    </Link>
                </Section>
            ) : (
                <div className="patient-history-sections">
                    <Section title={t('patientHistory.profile')}>
                        <dl className="patient-history-details">
                            <div>
                                <dt>{t('patientHistory.name')}</dt>
                                <dd>{patient.demographics?.name || t('patientHistory.unavailable')}</dd>
                            </div>
                            <div>
                                <dt>{t('patientHistory.dateOfBirth')}</dt>
                                <dd>{dateOfBirth}</dd>
                            </div>
                            <div>
                                <dt>{t('patientHistory.sex')}</dt>
                                <dd>{patient.demographics?.sex || t('patientHistory.unavailable')}</dd>
                            </div>
                            <div>
                                <dt>{t('patientHistory.bmi')}</dt>
                                <dd>{vitals.bmi !== undefined && vitals.bmi !== null && Number.isFinite(Number(vitals.bmi))
                                    ? Number(vitals.bmi).toFixed(1)
                                    : t('patientHistory.unavailable')}</dd>
                            </div>
                            <div>
                                <dt>{t('patientHistory.bloodPressure')}</dt>
                                <dd>{vitals.systolicBp && vitals.diastolicBp
                                    ? `${vitals.systolicBp}/${vitals.diastolicBp} mmHg`
                                    : t('patientHistory.unavailable')}</dd>
                            </div>
                        </dl>
                        <Link className="patient-history-link" to="/patient-info">
                            {t('patientHistory.updateHealthData')}
                        </Link>
                    </Section>

                    <div className="patient-history-predictions" data-no-page-swipe>
                        <Section title={t('patientHistory.predictions')}>
                            {historyErrors.map(({ type, error: historyError }) => (
                                <p className="patient-history-error" role="alert" key={type}>
                                    {t('patientHistory.diseaseLoadFailed', {
                                        disease: t(diseaseLabelKeys[type]),
                                        message: historyError,
                                    })}
                                </p>
                            ))}
                            {history.length === 0 ? (
                                <p className="patient-history-empty">{t('patientHistory.noPredictions')}</p>
                            ) : (
                                <div className="patient-history-table-wrap">
                                    <table className="patient-history-table">
                                        <thead>
                                            <tr>
                                                <th scope="col">{t('patientHistory.disease')}</th>
                                                <th scope="col">{t('patientHistory.date')}</th>
                                                <th scope="col">{t('patientHistory.score')}</th>
                                                <th scope="col">{t('patientHistory.category')}</th>
                                                <th scope="col">{t('patientHistory.modelVersion')}</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {history.map((prediction, index) => {
                                                const evaluatedAt = new Date(prediction.evaluatedAt)
                                                return (
                                                    <tr key={`${prediction.type}-${prediction.modelVersion}-${evaluatedAt.getTime()}-${index}`}>
                                                        <td>{t(diseaseLabelKeys[prediction.type])}</td>
                                                        <td>{Number.isFinite(evaluatedAt.getTime())
                                                            ? evaluatedAt.toLocaleString(dateLocale)
                                                            : t('patientHistory.unavailable')}</td>
                                                        <td>{formatScore(prediction, t)}</td>
                                                        <td>{formatCategory(prediction, t)}</td>
                                                        <td>{prediction.modelVersion || t('patientHistory.unavailable')}</td>
                                                    </tr>
                                                )
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </Section>
                    </div>
                </div>
            )}
        </div>
    )
}
