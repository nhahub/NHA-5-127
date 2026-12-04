import React from 'react'
import Section from '../../../../../../components/section/components/Section'
import Vital from '../../../../../../components/vital/components/Vital'

export default function Chronic_Obstructive_Pulmonary_Prediction_Prediction() {

    // If the score is safe, the text should be green and display a message under it
    // ~~~~~~~~~~~~~~~ medium to close to risky, ~~~~~~~~~~~~~~~~ yellow
    // ~~~~~~~~~~~~~~~ risky, ~~~~~~~~~~~~~~~~~ red

    return (
        <Section
        title={'chronic_obstructive_pulmonary Prediction'}
        >
            <div className="chronic_obstructive_pulmonary_prediction-container">

                <Vital
                    value={'score'}
                    warning={'safe'} // safe || moderate || danger
                />

            </div>
        </Section>
    )
}
