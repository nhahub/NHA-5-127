import React from 'react'

import '../../../../Dashboard.css'

import Section from '../../../../../../components/section/components/Section'
import Vital from '../../../../../../components/vital/components/Vital'

import Blood_Pressure_icon from '../../../../../../assets/icons/Blood_Pressure_icon.svg'
import Blood_Pressure_Card_Curve from '../../../../../../assets/images/Blood_Pressure_Card_Curve.svg'
import { useSettings } from '../../../../../../context/SettingsContext'
import { useTranslation } from '../../../../../../i18n'
import { convertMeasurement, formatNumber } from '../../../../../../utils/measurements'

export default function Blood_Pressure({ vitals, error }) {
    const { units } = useSettings()
    const { t } = useTranslation()
    const systolic = vitals?.systolicBp
    const diastolic = vitals?.diastolicBp
    const hasSystolic = Number.isFinite(systolic)
    const hasDiastolic = Number.isFinite(diastolic)
    const pressure = (reading) => formatNumber(
        convertMeasurement(reading, 'bloodPressure', 'mmHg', units.bloodPressureUnit)
    )
    const value = hasSystolic || hasDiastolic
        ? `${hasSystolic ? pressure(systolic) : '—'}/${hasDiastolic ? pressure(diastolic) : '—'}`
        : '—'
    const hasCompleteReading = hasSystolic && hasDiastolic
    const isNormal = hasCompleteReading
        && systolic >= 90 && systolic <= 120
        && diastolic >= 60 && diastolic <= 80

    return (
        
        <Section
        title={t('dashboard.bloodPressure')}
        logo={Blood_Pressure_icon}
        positiveBadge={hasCompleteReading && isNormal}
        negativeBadge={hasCompleteReading && !isNormal}
        curve={Blood_Pressure_Card_Curve}
        highlight={hasCompleteReading && isNormal ? 'positive' : hasCompleteReading && !isNormal ? 'negative' : undefined}
        >
            <Vital 
            value={value}
            unit={units.bloodPressureUnit}
            normalMin={`${pressure(90)}/${pressure(60)}`}
            normalMax={`${pressure(120)}/${pressure(80)}`}
            />
            {error && <p className="dashboard-vitals-error" role="alert">{error}</p>}
        </Section>

    )
}
