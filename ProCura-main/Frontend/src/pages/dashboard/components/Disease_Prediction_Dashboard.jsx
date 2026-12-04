import React, { useEffect, useState } from 'react'

import Section from '../../../components/section/components/Section'
import Graph from '../../../components/graph/components/Graph'
import Vital from '../../../components/vital/components/Vital'
import { apiRequest } from '../../../lib/api'
import { useTranslation } from '../../../i18n'

const riskWarnings = {
    low: 'safe',
    moderate: 'moderate',
    high: 'danger',
}

const riskLabelKeys = {
    low: 'dashboard.riskLow',
    moderate: 'dashboard.riskModerate',
    high: 'dashboard.riskHigh',
}

export default function Disease_Prediction_Dashboard({
    diseaseType,
    title,
    trendTitle,
    predictionTitle,
}) {
    const { t, isRtl } = useTranslation()
    const [history, setHistory] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    const dateLocale = isRtl ? 'ar-EG-u-nu-latn' : undefined
    const resolvedTrendTitle = trendTitle ?? t('dashboard.riskTrend', { title })
    const resolvedPredictionTitle = predictionTitle ?? t('dashboard.predictionScore', { title })

    useEffect(() => {
        let isMounted = true

        async function loadPredictionHistory() {
            setLoading(true)
            setError('')
            const token = localStorage.getItem('authToken') ?? sessionStorage.getItem('authToken')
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
                const patient = patients.find((item) =>
                    (item._id ?? item.id) === savedPatientId
                ) ?? patients[0]
                const assessments = patient?.riskAssessments ?? []
                const predictionHistory = assessments
                    .filter((assessment) => assessment.type === diseaseType)
                    .map((assessment) => {
                        const score = Number(assessment.score)
                        const evaluatedAt = new Date(assessment.evaluatedAt)
                        if (
                            !Number.isFinite(score) ||
                            score < 0 ||
                            score > 1 ||
                            !Number.isFinite(evaluatedAt.getTime())
                        ) {
                            return null
                        }

                        return {
                            date: evaluatedAt.toLocaleString(dateLocale, {
                                month: 'short',
                                day: 'numeric',
                                hour: 'numeric',
                                minute: '2-digit',
                            }),
                            timestamp: evaluatedAt.getTime(),
                            score: Number((score * 100).toFixed(1)),
                            category: assessment.category,
                            modelVersion: assessment.modelVersion,
                        }
                    })
                    .filter(Boolean)
                    .sort((a, b) => a.timestamp - b.timestamp)

                if (isMounted) setHistory(predictionHistory)
            } catch (requestError) {
                if (isMounted) setError(requestError.message)
            } finally {
                if (isMounted) setLoading(false)
            }
        }

        loadPredictionHistory()
        return () => {
            isMounted = false
        }
    }, [diseaseType, dateLocale, t])

    const latestPrediction = history.at(-1)
    const valueFormatter = (value) => `${Number(value).toFixed(1)}%`
    const emptyMessage = loading
        ? t('dashboard.loadingHistory')
        : error || t('dashboard.noPrediction')

    const categoryKey = latestPrediction
        ? riskLabelKeys[String(latestPrediction.category).toLowerCase()]
        : undefined
    const categoryLabel = latestPrediction
        ? (categoryKey ? t(categoryKey) : latestPrediction.category)
        : ''

    return (
        <>
            <Section title={resolvedTrendTitle}>
                {history.length > 0 ? (
                    <Graph
                        data={history}
                        xKey="date"
                        yKey1="score"
                        color1="#3478C9"
                        yDomain={[0, 100]}
                        valueFormatter={valueFormatter}
                        showLegend={false}
                    />
                ) : (
                    <p className="disease-prediction-empty" role={error ? 'alert' : undefined}>
                        {emptyMessage}
                    </p>
                )}
            </Section>
            <Section title={resolvedPredictionTitle}>
                {latestPrediction ? (
                    <div className="disease-prediction-score">
                        <Vital
                            value={valueFormatter(latestPrediction.score)}
                            warning={riskWarnings[String(latestPrediction.category).toLowerCase()]}
                        />
                        <p className="disease-prediction-category">
                            {t('dashboard.categoryRisk', { category: categoryLabel })}
                        </p>
                    </div>
                ) : (
                    <p className="disease-prediction-empty" role={error ? 'alert' : undefined}>
                        {emptyMessage}
                    </p>
                )}
            </Section>
        </>
    )
}
