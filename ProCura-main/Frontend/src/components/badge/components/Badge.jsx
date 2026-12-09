import React from 'react'

import '../stylesheets/Badge.css'

import Green_tick_light_mode from '../../../assets/icons/Green_tick_light_mode.svg'
import Red_warning_light_mode from '../../../assets/icons/Red_warning_light_mode.svg'
import Green_tick_dark_mode from '../../../assets/icons/Green_tick_dark_mode.svg'
import Red_warning_dark_mode from '../../../assets/icons/Red_warning_dark_mode.svg'
export default function Badge({ state }) {
    return (
        <div className="badge-container">
            <img src={Green_tick_light_mode} alt='' className={`badge-symbol lightmode-badge ${state === 'positive' ? 'positive' : 'invisible'}`} />
            <img src={Red_warning_light_mode} alt='' className={`badge-symbol lightmode-badge ${state === 'negative' ? 'negative' : 'invisible'}`} />
            <img src={Green_tick_dark_mode} alt='' className={`badge-symbol darkmode-badge ${state === 'positive' ? 'positive' : 'invisible'}`} />
            <img src={Red_warning_dark_mode} alt='' className={`badge-symbol darkmode-badge ${state === 'negative' ? 'negative' : 'invisible'}`} />
        </div>
    )
}
