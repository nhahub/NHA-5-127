import React from 'react'

import '../stylesheets/Vital.css'
import { useTranslation } from '../../../i18n'

export default function Vital({value, unit, normalMin, normalMax, warning}) {
    const { t } = useTranslation()

    return (
    <div className='vital-content'>

        <div className="vital-value">
            <p 
            className={`value ${warning}`}
            >
                {value}
            </p>
            {unit && <p className="unit">
                    {unit}
                </p>}
        </div>

        {normalMin && normalMax &&
            <div className="normal-range">
            <p className="">
                {t('vital.normalRange')}
            </p>
            <p className="">
                {normalMin} - {normalMax} {unit}
            </p>
        </div>
        }
        {normalMin && !normalMax &&
            <div className="normal-range">
            <p className="">
                {t('vital.normalMinimum')}
            </p>
            <p className="">
                {normalMin} {unit}
            </p>
        </div>
        }
        {!normalMin && normalMax &&
            <div className="normal-range">
            <p className="">
                {t('vital.normalMaximum')}
            </p>
            <p className="">
                {normalMax} {unit}
            </p>
        </div>
        }

    </div>
    )
}
