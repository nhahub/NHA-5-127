const patientInputDiseaseTypes = {
  cardiovascular: 'cardiovascular',
  'chronic-obstructive-pulmonary': 'copd',
  diabetes: 'diabetes',
  heart: 'heart',
  liver: 'liver',
}

export function getPatientInputDiseaseType(pathname) {
  const routeSegment = pathname.replace(/\/+$/, '').split('/').pop()
  return patientInputDiseaseTypes[routeSegment]
}

export function removeDiseaseNameFromError(message, diseaseType) {
  const sanitizedMessage = message
    .replace(new RegExp(`\\b${diseaseType === 'copd' ? 'COPD' : diseaseType}\\b`, 'gi'), '')
    .replace(/\s{2,}/g, ' ')
    .trim()

  return sanitizedMessage
    ? `${sanitizedMessage[0].toUpperCase()}${sanitizedMessage.slice(1)}`
    : message
}
