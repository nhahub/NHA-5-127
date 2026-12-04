import React from 'react'
import Section from '../../../../../../components/section/components/Section'
import Vital from '../../../../../../components/vital/components/Vital'

export default function Cardiovascular_Prediction() {

    // If the score is safe, the text should be green and display a message under it
    // ~~~~~~~~~~~~~~~ medium to close to risky, ~~~~~~~~~~~~~~~~ yellow
    // ~~~~~~~~~~~~~~~ risky, ~~~~~~~~~~~~~~~~~ red

    return (
        <Section
        title={'Cardiovascular Prediction'}
        >
            <div className="cardiovascular-container">

                <Vital
                    value={'score'}
                    warning={'safe'} // safe || moderate || danger
                />

            </div>
        </Section>
    )
}