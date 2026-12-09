import React from 'react'

import '../../../../Dashboard.css'

import Section from '../../../../../../components/section/components/Section'
import Vital from '../../../../../../components/vital/components/Vital'
import Heart_Rate_icon from '../../../../../../assets/icons/Heart_Rate_icon.svg'
import Heart_Rate_Card_Curve from '../../../../../../assets/images/Heart_Rate_Card_Curve.svg'
import { useSettings } from '../../../../../../context/SettingsContext'
import { useTranslation } from '../../../../../../i18n'

export default function Heart_Rate({ vitals }) {
    const { units } = useSettings()
    const { t } = useTranslation()
    const heartRate = vitals?.heartRate
    const hasReading = Number.isFinite(heartRate)
    const isNormal = hasReading && heartRate >= 60 && heartRate <= 100

    return (
        <Section
        title={t('dashboard.heartRate')}
        logo={Heart_Rate_icon}
        positiveBadge={hasReading && isNormal}
        negativeBadge={hasReading && !isNormal}
        curve={Heart_Rate_Card_Curve}
        highlight={hasReading && isNormal ? 'positive' : hasReading && !isNormal ? 'negative' : undefined}
        >
            <Vital 
            value={hasReading ? heartRate : '—'}
            unit={units.heartRateUnit}
            normalMin={"60"}
            normalMax={"100"}
            />
        </Section>
    )
}
