export function getAgeFromDateOfBirth(dateOfBirth) {
  if (typeof dateOfBirth !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth)) {
    return null
  }

  const birthDate = new Date(`${dateOfBirth}T00:00:00.000Z`)
  if (
    Number.isNaN(birthDate.getTime()) ||
    birthDate.toISOString().slice(0, 10) !== dateOfBirth
  ) {
    return null
  }

  const today = new Date()
  const hadBirthdayThisYear =
    today.getUTCMonth() > birthDate.getUTCMonth() ||
    (today.getUTCMonth() === birthDate.getUTCMonth() &&
      today.getUTCDate() >= birthDate.getUTCDate())

  return today.getUTCFullYear() - birthDate.getUTCFullYear() - Number(!hadBirthdayThisYear)
}
