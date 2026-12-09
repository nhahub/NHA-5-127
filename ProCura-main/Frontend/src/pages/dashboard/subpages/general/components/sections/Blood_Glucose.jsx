import React from 'react'

import '../../../../Dashboard.css'

import Section from '../../../../../../components/section/components/Section'
import Vital from '../../../../../../components/vital/components/Vital'

import Blood_Glucose_icon from '../../../../../../assets/icons/Blood_Glucose_icon.svg'
import Blood_Glucose_Card_Curve from '../../../../../../assets/images/Blood_Glucose_Card_Curve.svg'
import { useSettings } from '../../../../../../context/SettingsContext'
import { useTranslation } from '../../../../../../i18n'
import { convertMeasurement, formatNumber } from '../../../../../../utils/measurements'

export default function Blood_Glucose({ vitals }) {
    const { units } = useSettings()
    const { t } = useTranslation()
    const glucose = (value) => formatNumber(convertMeasurement(value, 'bloodGlucose', 'mg/dL', units.bloodGlucoseUnit))
    const bloodGlucose = vitals?.bloodGlucose
    const hasReading = Number.isFinite(bloodGlucose)
    const isNormal = hasReading && bloodGlucose >= 80 && bloodGlucose <= 140

    return (
        
        <Section
        title={t('dashboard.bloodGlucose')}
        logo={Blood_Glucose_icon}
        positiveBadge={hasReading && isNormal}
        negativeBadge={hasReading && !isNormal}
        curve={Blood_Glucose_Card_Curve}
        highlight={hasReading && isNormal ? 'positive' : hasReading && !isNormal ? 'negative' : undefined}
        >
            <Vital 
            unit={units.bloodGlucoseUnit}
            value={hasReading ? glucose(bloodGlucose) : '—'}
            normalMin={glucose(80)}
            normalMax={glucose(140)}
            />
        </Section>

    )
}
