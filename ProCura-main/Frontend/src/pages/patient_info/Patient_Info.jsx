import React, { useState } from 'react'

import './Patient_Info.css'
import Disease_Navbar from '../../components/disease_navbar/components/Disease_Navbar'
import Section from '../../components/section/components/Section'
import Button from '../../components/button/components/Button'
import { Outlet, useNavigate } from 'react-router-dom'
import { apiRequest } from '../../lib/api'
import { useSettings } from '../../context/SettingsContext'
import { useTranslation } from '../../i18n'
import { convertMeasurement, unitForSystem } from '../../utils/measurements'

export default function Patient_Info({ onSave }) {
    const { units } = useSettings()
    const { t } = useTranslation()
    const navigate = useNavigate()
    const [formValues, setFormValues] = useState({})
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState('')

    const handleInputChange = (event) => {
        const { name, value } = event.target
        setFormValues((currentValues) => ({
        ...currentValues,
        [name]: value,
        }))
    }

    const handleSubmit = async (event) => {
        event.preventDefault()
        setError('')

        const form = event.currentTarget
        const invalidNumericInput = Array.from(
            form.querySelectorAll('input[type="number"]')
        ).some((input) =>
            input.validity.badInput ||
            (input.value !== '' && !input.validity.valid)
        )
        if (invalidNumericInput) {
            setError(t('patientInfo.invalidNumericInput'))
            return
        }

        const systolicValue = formValues['blood-pressure-systolic'] ?? ''
        const diastolicValue = formValues['blood-pressure-diastolic'] ?? ''
        if (Boolean(systolicValue) !== Boolean(diastolicValue)) {
            setError(t('patientInfo.bothBloodPressureValuesRequired'))
            return
        }

        if (systolicValue && diastolicValue) {
            const systolic = convertMeasurement(
                systolicValue,
                'bloodPressure',
                units.bloodPressureUnit,
                'mmHg'
            )
            const diastolic = convertMeasurement(
                diastolicValue,
                'bloodPressure',
                units.bloodPressureUnit,
                'mmHg'
            )

            if (
                !Number.isFinite(systolic) ||
                !Number.isFinite(diastolic) ||
                systolic < 40 ||
                systolic > 300 ||
                diastolic < 20 ||
                diastolic > 200
            ) {
                setError(t('patientInfo.invalidBloodPressureRange'))
                return
            }
            if (systolic <= diastolic) {
                setError(t('patientInfo.systolicMustExceedDiastolic'))
                return
            }
        }

        setSaving(true)
        const token = localStorage.getItem('authToken')
        try {
            const { user } = await apiRequest('/auth/me', { token })
            const labValues = {}
            Object.entries(formValues).forEach(([key, value]) => {
                if (key.includes(':') && value !== '') {
                    let numericValue = Number(value)
                    if (Number.isFinite(numericValue)) {
                        if (key.endsWith(':height')) {
                            numericValue = convertMeasurement(numericValue, 'height', unitForSystem('height', units.unitSystem), 'cm')
                        } else if (key.endsWith(':weight')) {
                            numericValue = convertMeasurement(numericValue, 'weight', unitForSystem('weight', units.unitSystem), 'kg')
                        } else if (key.endsWith(':ap_hi') || key.endsWith(':ap_lo')) {
                            numericValue = convertMeasurement(numericValue, 'bloodPressure', units.bloodPressureUnit, 'mmHg')
                        }
                    }
                    labValues[key] = Number.isNaN(numericValue) ? value : numericValue
                }
            })

            const systolic = convertMeasurement(formValues['blood-pressure-systolic'], 'bloodPressure', units.bloodPressureUnit, 'mmHg')
            const diastolic = convertMeasurement(formValues['blood-pressure-diastolic'], 'bloodPressure', units.bloodPressureUnit, 'mmHg')
            const heartRate = Number(formValues['heart-rate-bpm'])
            const bloodGlucose = convertMeasurement(formValues['blood-glucose-mmg/dl'], 'bloodGlucose', units.bloodGlucoseUnit, 'mg/dL')
            const profile = user.profile ?? {}
            const dob = profile.dateOfBirth ? new Date(profile.dateOfBirth) : null
            const payload = {
                demographics: {
                    name: user.name,
                    ...(dob ? { dateOfBirth: dob.toISOString() } : {}),
                    sex: String(profile.gender ?? '').toLowerCase() === 'male'
                        ? 'male'
                        : String(profile.gender ?? '').toLowerCase() === 'female' ? 'female' : 'unknown',
                },
                vitals: {
                    ...(Number.isFinite(systolic) && systolic > 0 ? { systolicBp: systolic } : {}),
                    ...(Number.isFinite(diastolic) && diastolic > 0 ? { diastolicBp: diastolic } : {}),
                    ...(Number.isFinite(heartRate) && heartRate > 0 ? { heartRate } : {}),
                    ...(Number.isFinite(bloodGlucose) && bloodGlucose > 0 ? { bloodGlucose } : {}),
                    ...(profile.heightCm && profile.weightKg
                        ? { bmi: Number((profile.weightKg / ((profile.heightCm / 100) ** 2)).toFixed(1)) }
                        : {}),
                },
                clinical: {
                    diabetes: profile.medicalCondition === 'Diabetes',
                    hypertension: profile.medicalCondition === 'Hypertension',
                    smokingStatus: profile.smokingStatus === 'Yes' ? 'current' : 'never',
                    labValues,
                },
            }

            const cachedId = localStorage.getItem('procuraPatientId')
            const { patients } = await apiRequest('/patients', { token })
            const existingPatient = patients.find((patient) =>
                (patient._id ?? patient.id) === cachedId
            ) ?? patients[0]
            const candidateId = existingPatient?._id ?? existingPatient?.id
            const existingId = typeof candidateId === 'string' && /^[a-f\d]{24}$/i.test(candidateId)
                ? candidateId
                : null
            if (!existingId) {
                localStorage.removeItem('procuraPatientId')
            }
            const result = existingId
                ? await apiRequest(`/patients/${existingId}`, { method: 'PUT', token, body: JSON.stringify(payload) })
                : await apiRequest('/patients', { method: 'POST', token, body: JSON.stringify(payload) })
            const patientId = result.patient?._id ?? result.patient?.id
            if (typeof patientId !== 'string' || !/^[a-f\d]{24}$/i.test(patientId)) {
                throw new Error('Patient was saved, but the API did not return a valid patient ID.')
            }
            localStorage.setItem('procuraPatientId', patientId)
            onSave?.(formValues)

            try {
                const predictionResult = await apiRequest(`/patients/${patientId}/evaluate`, {
                    method: 'POST',
                    token,
                    body: JSON.stringify({
                        type: ['general', 'cardiovascular', 'heart', 'copd', 'diabetes', 'liver'],
                    }),
                })
                if (predictionResult.errors?.length) {
                    const unavailableTypes = predictionResult.errors
                        .map(({ type }) => type)
                        .join(', ')
                    setError(`Patient data was saved, but predictions are unavailable for: ${unavailableTypes}.`)
                }
            } catch (predictionError) {
                setError(`Patient data was saved, but prediction refresh failed: ${predictionError.message}`)
            }
        } catch (requestError) {
            setError(requestError.message)
            setSaving(false)
            return
        }
        setSaving(false)
        navigate('/patient-info/cardiovascular')
    }

  return (
    <div className='patient-info-container'>
        <Disease_Navbar
        routeStart={'/patient-info'}
        />

        <form className="patient-info-form" method='POST' noValidate onSubmit={handleSubmit}>
            <div className="patient-info-grid">
                <div className="patient-info-top-row">
                    <div className="patient-info-dynamic-cell">
                        <Outlet context={{formValues, handleInputChange}} />
                    </div>

                   
                </div>

                <div className="patient-info-save-row">
                    <Section
                    title={'Save the new data:'}
                    subtitle={'The new data will contribute to the predictions and your health tracking.'}
                    >
                        <div className="patient-info-save-content">
                            
                            <Button
                            type="submit"
                            buttonContent={saving ? 'Saving...' : 'Save Data'}
                            disabled={saving}
                            />
                            {error && <p className="patient-info-error" role='alert'>{error}</p>}
                            
                        </div>
                    </Section>
                </div>
            </div>
        </form>
    </div>
  )
}
