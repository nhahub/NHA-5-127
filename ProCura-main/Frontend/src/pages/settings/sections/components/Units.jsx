import Section from "../../../../components/section/components/Section";
import { useSettings } from "../../../../context/SettingsContext";
import { useTranslation } from "../../../../i18n";
import "../stylesheets/Units.css";

function Units() {
    const { units, updateUnit } = useSettings();
    const { t, unitLabel } = useTranslation();
    const { unitSystem, heartRateUnit, bloodPressureUnit, bloodGlucoseUnit } = units;

    const isMetric = unitSystem === "Metric";
    const heightUnit = isMetric ? t('unit.cm') : t('unit.ftIn');
    const weightUnit = isMetric ? t('unit.kg') : t('unit.lbs');

    return (
    <Section title={t('settings.units')}>
        <div className="units-body">
            {/* Unit System Row */}
            <div className="units-system-header">
            <label htmlFor="units-system-select" className="units-label">
                {t('settings.unitSystem')}
            </label>

            <div className="units-system-control">
                <select
                id="units-system-select"
                className="units-select units-select-wide"
                value={unitSystem}
                onChange={(e) => updateUnit("unitSystem", e.target.value)}
                >
                <option value="Metric">{t('common.metric')}</option>
                <option value="Imperial">{t('common.imperial')}</option>
                </select>
            </div>
            </div>

            {/* Helper Description */}
            <p className="units-description">
            {t('settings.unitsDescription1')}
            <br />
            {t('settings.unitsDescription2')}
            <br />
            {t('settings.unitsDescription3')}
            </p>

            {/* Current System Units Summary */}
            <div className="units-current-summary">
            <span className="units-current-heading">{t('settings.currentUnits')}</span>
            <div className="units-current-values">
                <div className="units-current-item">
                <span className="units-current-key">{t('settings.heightUnit')}</span>{" "}
                <span className="units-current-val">{heightUnit}</span>
                </div>
                <div className="units-current-item">
                <span className="units-current-key">{t('settings.weightUnit')}</span>{" "}
                <span className="units-current-val">{weightUnit}</span>
                </div>
            </div>
            </div>

            {/* Vital Signs Units List */}
            <div className="units-vital-row">
                <label htmlFor="units-blood-pressure-select" className="units-label">
                {t('settings.bloodPressureUnit')}
                </label>
                <select
                id="units-blood-pressure-select"
                className="units-select units-select-compact"
                value={bloodPressureUnit}
                onChange={(e) => updateUnit("bloodPressureUnit", e.target.value)}
                >
                <option value="mmHg">{unitLabel('mmHg')}</option>
                <option value="kPa">{unitLabel('kPa')}</option>
                </select>
            </div>
            
            <div className="units-vitals-list">
            <div className="units-vital-row">
                <label htmlFor="units-heart-rate-select" className="units-label">
                {t('settings.heartRateUnit')}
                </label>
                <select
                id="units-heart-rate-select"
                className="units-select units-select-compact"
                value={heartRateUnit}
                onChange={(e) => updateUnit("heartRateUnit", e.target.value)}
                >
                <option value="bpm">{unitLabel('bpm')}</option>
                <option value="npm">npm</option>
                </select>
            </div>

            <div className="units-vital-row">
                <label htmlFor="units-blood-glucose-select" className="units-label">
                {t('settings.bloodGlucoseUnit')}
                </label>
                <select
                id="units-blood-glucose-select"
                className="units-select units-select-compact"
                value={bloodGlucoseUnit}
                onChange={(e) => updateUnit("bloodGlucoseUnit", e.target.value)}
                >
                <option value="mg/dL">{unitLabel('mg/dL')}</option>
                <option value="mmol/L">{unitLabel('mmol/L')}</option>
                </select>
            </div>
            </div>
        </div>
    </Section>
    );
}

export default Units;
