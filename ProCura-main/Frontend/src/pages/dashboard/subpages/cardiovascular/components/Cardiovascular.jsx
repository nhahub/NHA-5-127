import React from 'react'

import '../../../Dashboard.css'
import Disease_Prediction_Dashboard from '../../../../../components/disease_prediction_dashboard/components/Disease_Prediction_Dashboard'
import { useTranslation } from '../../../../../i18n'

export default function Cardiovascular() {
    const { t } = useTranslation()

    return (
        <div className='dashboard-grid disease-prediction-grid'>
            <Disease_Prediction_Dashboard
                diseaseType="cardiovascular"
                title={t('dashboard.cardiovascular')}
            />
        </div>
    )
}
