// src/i18n/enums.js
// القيم المخزّنة في الباك إند إنجليزي (Female / Moderate / No ...).
// الدالة دي بتترجم القيم المعروفة بس، وأي قيمة تانية (نص حر أو قيمة جديدة) بترجع زي ما هي
// عشان ما نغيّرش بيانات المستخدم.

const ENUM_KEYS = {
  gender: {
    Female: 'options.female',
    Male: 'options.male',
  },
  activityLevel: {
    Low: 'editProfile.activityLow',
    Moderate: 'editProfile.activityModerate',
    High: 'editProfile.activityHigh',
  },
  yesNo: {
    Yes: 'common.yes',
    No: 'common.no',
  },
  medicalCondition: {
    None: 'common.none',
    Diabetes: 'editProfile.conditionDiabetes',
    'Heart Disease': 'editProfile.conditionHeartDisease',
    Hypertension: 'editProfile.conditionHypertension',
    Other: 'editProfile.conditionOther',
  },
}

export function enumLabel(group, value, t) {
  if (value === null || value === undefined) return value
  const key = ENUM_KEYS[group]?.[String(value).trim()]
  return key ? t(key) : value
}

export default enumLabel
