import React from 'react'

import './stylesheets/General_Health_Prediction.css'

import Section from '../../../../../../components/section/components/Section'
// import Head_Title from '../../../../../../components/head_title/components/Head_Title'
// import Badge from '../../../../../../components/badge/components/Badge'
import Vital from '../../../../../../components/vital/components/Vital'

export default function General_Health_Prediction() {

    // If the score is safe, the text should be green and display a message under it
    // ~~~~~~~~~~~~~~~ medium to close to risky, ~~~~~~~~~~~~~~~~ yellow
    // ~~~~~~~~~~~~~~~ risky, ~~~~~~~~~~~~~~~~~ red



    return (
        
        <Section
        title={'General Health Prediction'}
        // subtitle={'Your health at a glance.'}
        // negativeBadgeContent="Attention"
        >
            
            <div className="general-health-container">

                <Vital 
                value={'score'}
                warning={'safe'} // safe || moderate || danger
                />






                {/* <div className="general-health-items">
                    <div className="item-name">
                        <Head_Title 
                        title={'Blood Pressure'}
                        />
                    </div>
                    <div className="">
                        <Badge 
                        badgeContent={'Normal'}
                        state={'positive'}
                        />
                    </div>
                </div>
                <div className="general-health-items">
                    <div className="item-name">
                        <Head_Title 
                        title={'Heart Rate'}
                        />
                    </div>
                    <div className="">
                        <Badge 
                        badgeContent={'Abnormal'}
                        state={'negative'}
                        />
                    </div>
                </div>
                <div className="general-health-items">
                    <div className="item-name">
                        <Head_Title 
                        title={'Blood Glucose'}
                        />
                    </div>
                    <div className="">
                        <Badge 
                        badgeContent={'Normal'}
                        state={'positive'}
                        />
                    </div>
                </div> */}
            </div>

        </Section>

    )
}
