const POUNDS_PER_KILOGRAM = 2.2046226218
const MILLIMETERS_OF_MERCURY_PER_KILOPASCAL = 7.500616827
const MG_DL_PER_MMOL_L = 18.0182

const UNIT_FACTORS = {
  height: { cm: 1, in: 2.54 },
  weight: { kg: 1, lbs: 1 / POUNDS_PER_KILOGRAM },
  bloodPressure: { mmHg: 1, kPa: MILLIMETERS_OF_MERCURY_PER_KILOPASCAL },
  bloodGlucose: { "mg/dL": 1, "mmol/L": MG_DL_PER_MMOL_L },
}

export function convertMeasurement(value, measurement, fromUnit, toUnit) {
  const numericValue = Number(value)
  if (!Number.isFinite(numericValue)) return numericValue
  if (fromUnit === toUnit) return numericValue

  const factors = UNIT_FACTORS[measurement]
  if (!factors || !(fromUnit in factors) || !(toUnit in factors)) {
    throw new RangeError(`Unsupported ${measurement} conversion: ${fromUnit} to ${toUnit}`)
  }

  return numericValue * factors[fromUnit] / factors[toUnit]
}

export function formatNumber(value, maximumFractionDigits = 1) {
  if (!Number.isFinite(Number(value))) return value
  return Number(Number(value).toFixed(maximumFractionDigits)).toString()
}

export function formatHeight(heightCm, unitSystem) {
  if (heightCm === "" || heightCm === " ") return heightCm
  if (!Number.isFinite(Number(heightCm))) return heightCm
  if (unitSystem !== "Imperial") return `${formatNumber(heightCm)} cm`

  const totalInches = Math.round(convertMeasurement(heightCm, "height", "cm", "in"))
  const feet = Math.floor(totalInches / 12)
  const inches = totalInches % 12
  return `${feet} ft ${inches} in`
}

export function formatWeight(weightKg, unitSystem) {
  if (weightKg === "" || weightKg === " ") return weightKg
  if (!Number.isFinite(Number(weightKg))) return weightKg
  const unit = unitSystem === "Imperial" ? "lbs" : "kg"
  const value = unitSystem === "Imperial"
    ? convertMeasurement(weightKg, "weight", "kg", "lbs")
    : Number(weightKg)
  return `${formatNumber(value)} ${unit}`
}

export function unitForSystem(measurement, unitSystem) {
  const isImperial = unitSystem === "Imperial"
  const units = {
    height: isImperial ? "in" : "cm",
    weight: isImperial ? "lbs" : "kg",
  }
  return units[measurement]
}
