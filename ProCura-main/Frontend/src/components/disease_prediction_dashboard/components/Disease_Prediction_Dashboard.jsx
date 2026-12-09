import React, { useEffect, useState } from 'react'

import Section from '../../section/components/Section'
import Graph from '../../graph/components/Graph'
import Vital from '../../vital/components/Vital'
import { apiRequest, getAuthToken } from '../../../lib/api'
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
    const isLiverScore = diseaseType === 'liver'
    const isCopdRelativeScore = diseaseType === 'copd'
    const isCardioModelScore = diseaseType === 'cardiovascular' || diseaseType === 'heart'
    const isDiabetesModel = diseaseType === 'diabetes'
    const resolvedTrendTitle = trendTitle ?? (
        isLiverScore
            ? t('dashboard.liverScoreTrend')
            : isCopdRelativeScore
                ? t('dashboard.copdRelativeTrend')
                : isCardioModelScore
                    ? t('dashboard.cardioModelScoreTrend', { title })
                    : t('dashboard.riskTrend', { title })
    )
    const resolvedPredictionTitle = predictionTitle ?? (
        isLiverScore
            ? t('dashboard.liverScoreTitle')
            : isCopdRelativeScore
                ? t('dashboard.copdRelativeTitle')
                : isCardioModelScore
                    ? t('dashboard.cardioModelScoreTitle', { title })
                    : t('dashboard.predictionScore', { title })
    )

    useEffect(() => {
        let isMounted = true

        async function loadPredictionHistory() {
            setLoading(true)
            setError('')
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
                const patient = patients.find((item) =>
                    (item._id ?? item.id) === savedPatientId
                ) ?? patients[0]
                let assessments = patient?.riskAssessments ?? []
                const patientId = patient?._id ?? patient?.id
                if (patientId) {
                    const { predictions } = await apiRequest(
                        `/patients/${patientId}/predictions/${diseaseType}`,
                        { token },
                    )
                    if (Array.isArray(predictions) && predictions.length > 0) {
                        assessments = predictions
                    }
                }
                const predictionHistory = assessments
                    .filter((assessment) => assessment.type === diseaseType)
                    .map((assessment) => {
                        const score = Number(assessment.score)
                        const relativeToAverage = Number(assessment.relativeToAverage)
                        const evaluatedAt = new Date(assessment.evaluatedAt)
                        const displayScore = isCopdRelativeScore
                            ? relativeToAverage
                            : score * 100
                        if (
                            !Number.isFinite(displayScore) ||
                            displayScore < 0 ||
                            (!isCopdRelativeScore && (score < 0 || score > 1)) ||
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
                            score: Number(displayScore.toFixed(1)),
                            category: assessment.category,
                            modelVersion: assessment.modelVersion,
                            imputedFeatures: Array.isArray(assessment.imputedFeatures)
                                ? assessment.imputedFeatures
                                : [],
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
        }, [diseaseType, dateLocale, isCopdRelativeScore, t])

    const latestPrediction = history.at(-1)
    const valueFormatter = (value) => {
        const formattedValue = Number(value).toFixed(1)
        if (isLiverScore) return t('dashboard.liverRelativeValue', { value: formattedValue })
        if (isCopdRelativeScore) return t('dashboard.copdRelativeValue', { value: formattedValue })
        if (isCardioModelScore) return t('dashboard.cardioModelScoreValue', { value: formattedValue })
        return `${formattedValue}%`
    }
    const scoreNote = isLiverScore
        ? t('dashboard.liverScoreNote')
        : isCopdRelativeScore
            ? t('dashboard.copdRelativeNote')
            : isCardioModelScore
                ? t('dashboard.cardioModelScoreNote')
                : isDiabetesModel
                    ? t('dashboard.diabetesTargetNote')
                    : diseaseType === 'general'
                        ? t('dashboard.generalRuleNote')
                        : null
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
                        yDomain={isCopdRelativeScore ? [0, 'auto'] : [0, 100]}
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
                            warning={isLiverScore
                                ? undefined
                                : riskWarnings[String(latestPrediction.category).toLowerCase()]}
                        />
                        <p className="disease-prediction-category">
                            {isLiverScore
                                ? t('dashboard.modelTier', { category: categoryLabel })
                                : isCopdRelativeScore
                                    ? t('dashboard.screeningCategory', { category: categoryLabel })
                                    : isCardioModelScore
                                        ? t('dashboard.modelTier', { category: categoryLabel })
                                        : t('dashboard.categoryRisk', { category: categoryLabel })}
                        </p>
                        {scoreNote && <p className="disease-prediction-note">{scoreNote}</p>}
                        {isCopdRelativeScore && latestPrediction.imputedFeatures.length > 0 && (
                            <p className="disease-prediction-note">
                                {t('dashboard.copdImputedFields', {
                                    fields: latestPrediction.imputedFeatures.join(', '),
                                })}
                            </p>
                        )}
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
