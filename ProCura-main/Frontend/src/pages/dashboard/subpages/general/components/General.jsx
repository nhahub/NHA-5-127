import React, { useEffect, useState } from 'react'

import '../../../Dashboard.css'

import Blood_Pressure from './sections/Blood_Pressure'
import Heart_Rate from './sections/Heart_Rate'
import Blood_Glucose from './sections/Blood_Glucose'
import Disease_Prediction_Dashboard from '../../../../../components/disease_prediction_dashboard/components/Disease_Prediction_Dashboard'
import { useTranslation } from '../../../../../i18n'
import { apiRequest, getAuthToken } from '../../../../../lib/api'

export default function General() {
    const { t } = useTranslation()
    const [vitals, setVitals] = useState(null)
    const [error, setError] = useState('')

    useEffect(() => {
        let isMounted = true

        async function loadLatestVitals() {
            const token = getAuthToken()
            if (!token) {
                if (isMounted) setError(t('dashboard.signInRequired'))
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

                if (isMounted) setVitals(patient?.vitals ?? null)
            } catch (requestError) {
                if (isMounted) setError(requestError.message)
            }
        }

        loadLatestVitals()
        return () => {
            isMounted = false
        }
    }, [t])

    return (
        <div className='dashboard-grid general-dashboard-grid'>
            <Blood_Pressure vitals={vitals} error={error} />
            <Heart_Rate vitals={vitals} />
            <Blood_Glucose vitals={vitals} />
            <Disease_Prediction_Dashboard
                diseaseType="general"
                title={t('dashboard.generalHealth')}
                trendTitle={t('dashboard.generalHealthTrends')}
                predictionTitle={t('dashboard.generalHealthPrediction')}
            />
        </div>
    )
}
