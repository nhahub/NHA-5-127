// src/i18n/index.js
// أدوات الترجمة: دالة t، والاتجاه، وتنسيق الوحدات، وهوك useTranslation.
// اللغة بتتقرأ من SettingsContext (English / Arabic) وبتتخزن في localStorage زي ما هي.

import { useMemo } from 'react'

import { useSettings } from '../context/SettingsContext'
import { translations, LANGUAGES } from './translations'
import { convertMeasurement, formatNumber } from '../utils/measurements'

const DEFAULT_LANGUAGE = 'English'

export function languageCode(language) {
  return LANGUAGES[language] ?? LANGUAGES[DEFAULT_LANGUAGE]
}

export function isRtl(language) {
  return languageCode(language) === 'ar'
}

export function translate(language, key, vars) {
  const code = languageCode(language)
  const template = translations[code]?.[key] ?? translations.en[key] ?? key
  if (!vars) return template
  return template.replace(/\{(\w+)\}/g, (match, name) =>
    vars[name] === undefined || vars[name] === null ? match : String(vars[name])
  )
}

export function createTranslator(language) {
  return (key, vars) => translate(language, key, vars)
}

const UNIT_KEYS = {
  cm: 'unit.cm',
  kg: 'unit.kg',
  lbs: 'unit.lbs',
  ft: 'unit.ft',
  in: 'unit.in',
  'ft / in': 'unit.ftIn',
  bpm: 'unit.bpm',
  mmHg: 'unit.mmHg',
  kPa: 'unit.kPa',
  'mg/dL': 'unit.mgdl',
  'mmol/L': 'unit.mmolL',
}

export function unitLabel(unit, t) {
  const key = UNIT_KEYS[unit]
  return key ? t(key) : unit
}

export function formatHeight(heightCm, unitSystem, t) {
  if (heightCm === '' || heightCm === ' ' || heightCm === null || heightCm === undefined) {
    return heightCm
  }
  if (!Number.isFinite(Number(heightCm))) return heightCm
  if (unitSystem !== 'Imperial') return `${formatNumber(heightCm)} ${t('unit.cm')}`

  const totalInches = Math.round(convertMeasurement(heightCm, 'height', 'cm', 'in'))
  const feet = Math.floor(totalInches / 12)
  const inches = totalInches % 12
  return `${feet} ${t('unit.ft')} ${inches} ${t('unit.in')}`
}

export function formatWeight(weightKg, unitSystem, t) {
  if (weightKg === '' || weightKg === ' ' || weightKg === null || weightKg === undefined) {
    return weightKg
  }
  if (!Number.isFinite(Number(weightKg))) return weightKg

  const isImperial = unitSystem === 'Imperial'
  const value = isImperial
    ? convertMeasurement(weightKg, 'weight', 'kg', 'lbs')
    : Number(weightKg)
  return `${formatNumber(value)} ${t(isImperial ? 'unit.lbs' : 'unit.kg')}`
}

export function useTranslation() {
  const { language } = useSettings()

  return useMemo(() => {
    const t = createTranslator(language)
    const rtl = isRtl(language)
    return {
      language,
      code: languageCode(language),
      isRtl: rtl,
      dir: rtl ? 'rtl' : 'ltr',
      t,
      unitLabel: (unit) => unitLabel(unit, t),
      formatHeight: (value, unitSystem) => formatHeight(value, unitSystem, t),
      formatWeight: (value, unitSystem) => formatWeight(value, unitSystem, t),
    }
  }, [language])
}

export default useTranslation
