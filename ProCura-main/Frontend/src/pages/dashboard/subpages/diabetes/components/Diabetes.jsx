import React from 'react'

import '../../../Dashboard.css'
import Disease_Prediction_Dashboard from '../../../../../components/disease_prediction_dashboard/components/Disease_Prediction_Dashboard'
import { useTranslation } from '../../../../../i18n'

export default function Diabetes() {
    const { t } = useTranslation()

    return (
        <div className='dashboard-grid disease-prediction-grid'>
            <Disease_Prediction_Dashboard
                diseaseType="diabetes"
                title={t('dashboard.diabetes')}
            />
        </div>
    )
}
