import React, { useState } from 'react'

import '../../../../Dashboard.css'

import Section from '../../../../../../components/section/components/Section'
import Graph from '../../../../../../components/graph/components/Graph'

export default function Health_Trends() {

    const [bloodPressure, setBloodPressure] = useState([
        
        // data objects go here

    ]);

    const [heartRate, setHeartRate] = useState([
        
        // data objects go here

    ]);

    const [bloodGlucose, setBloodGlucose] = useState([
        
        // data objects go here

    ]);

    const addDataPoint = () => {
        const newBloodPressure = `Blood Pressure ${bloodPressure.length + 1}`;
        setBloodPressure([...bloodPressure]);
    };

    return (
        
        <Section
        title="General Health Trends"
        >
            <Graph 

                data={bloodPressure}
                xKey="month"

                yKey1="Blood Pressure"
                color2={'red'}
                
                yKey2="Heart Rate"
                color1={'green'}
                
                yKey3="Blood Glucose"
                color3={'blue'}

            />
        </Section>

    )
}
