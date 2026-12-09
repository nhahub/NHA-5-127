import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
  getPatientInputDiseaseType,
  removeDiseaseNameFromError,
} from './disease-predictions.js'

test('patient input routes resolve to the disease currently being entered', () => {
  assert.equal(getPatientInputDiseaseType('/patient-info/chronic-obstructive-pulmonary'), 'copd')
  assert.equal(getPatientInputDiseaseType('/patient-info/liver/'), 'liver')
  assert.equal(getPatientInputDiseaseType('/patient-info'), undefined)
})

test('prediction errors omit the disease label while keeping the reason', () => {
  assert.equal(
    removeDiseaseNameFromError('Missing copd model inputs: _AGE80, BMI', 'copd'),
    'Missing model inputs: _AGE80, BMI',
  )
})
