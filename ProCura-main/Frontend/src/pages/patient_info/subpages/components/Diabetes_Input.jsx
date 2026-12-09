
import React from 'react'
import { useOutletContext } from 'react-router-dom'
import Section from '../../../../components/section/components/Section'
import '../stylesheets/Diabetes_Input.css'
import { useTranslation } from '../../../../i18n'

export default function Diabetes_Input() {
    const { formValues, handleInputChange } = useOutletContext()
    const { t } = useTranslation()

    return (
        <div className="diabetes-input-page">

            <div className="diabetes-sections-grid">

               
                <Section title={t('dashboard.diabetes')}>
                    <div className="input-fields-container">

                       
                        <div className="input-container">
                            <div className="label-input">
                                <label htmlFor="diabetes-highbp" className="input-label">{t('patientInfo.highBloodPressure')}:</label>
                                <select id="diabetes-highbp" name="diabetes:HighBP" className="input-field" value={formValues['diabetes:HighBP'] ?? ''} onChange={handleInputChange}>
                                    <option value="">{t('options.selectOption')}</option>
                                    <option value="0">{t('common.no')}</option>
                                    <option value="1">{t('common.yes')}</option>
                                </select>
                            </div>
                          <p className="description">
    {t('patientInfo.highBloodPressureDesc')}
</p>
                        </div>

                       
                        <div className="input-container">
                            <div className="label-input">
                                <label htmlFor="diabetes-highchol" className="input-label">{t('patientInfo.highCholesterol')}:</label>
                                <select id="diabetes-highchol" name="diabetes:HighChol" className="input-field" value={formValues['diabetes:HighChol'] ?? ''} onChange={handleInputChange}>
                                    <option value="">{t('options.selectOption')}</option>
                                    <option value="0">{t('common.no')}</option>
                                    <option value="1">{t('common.yes')}</option>
                                </select>
                            </div>
                 <p className="description">
    {t('patientInfo.highCholesterolDesc')}
</p>
                        </div>

                       
                        <div className="input-container">
                            <div className="label-input">
                                <label htmlFor="diabetes-cholcheck" className="input-label">{t('patientInfo.cholesterolCheck')}:</label>
                                <select id="diabetes-cholcheck" name="diabetes:CholCheck" className="input-field" value={formValues['diabetes:CholCheck'] ?? ''} onChange={handleInputChange}>
                                    <option value="">{t('options.selectOption')}</option>
                                    <option value="0">{t('common.no')}</option>
                                    <option value="1">{t('common.yes')}</option>
                                </select>
                            </div>
                            <p className="description">
    {t('patientInfo.cholesterolCheckDesc')}
</p>
                        </div>

                       
                    

                       
                        <div className="input-container">
                            <div className="label-input">
                                <label htmlFor="diabetes-stroke" className="input-label">{t('patientInfo.strokeHistory')}:</label>
                                <select id="diabetes-stroke" name="diabetes:Stroke" className="input-field" value={formValues['diabetes:Stroke'] ?? ''} onChange={handleInputChange}>
                                    <option value="">{t('options.selectOption')}</option>
                                    <option value="0">{t('common.no')}</option>
                                    <option value="1">{t('common.yes')}</option>
                                </select>
                            </div>
                            <p className="description">
    {t('patientInfo.strokeHistoryDesc')}
</p>
                        </div>

                       
                        <div className="input-container">
                            <div className="label-input">
                                <label htmlFor="diabetes-heartdisease" className="input-label">{t('patientInfo.heartDiseaseHistory')}:</label>
                                <select id="diabetes-heartdisease" name="diabetes:HeartDiseaseorAttack" className="input-field" value={formValues['diabetes:HeartDiseaseorAttack'] ?? ''} onChange={handleInputChange}>
                                    <option value="">{t('options.selectOption')}</option>
                                    <option value="0">{t('common.no')}</option>
                                    <option value="1">{t('common.yes')}</option>
                                </select>
                            </div>
                           <p className="description">
    {t('patientInfo.heartDiseaseHistoryDesc')}
</p>
                        </div>

                    </div>
                </Section>

                
                <Section title={t('patientInfo.lifestyleAndHabits')}>
                    <div className="input-fields-container">

                        
                        <div className="input-container">
                            <div className="label-input">
                                <label htmlFor="diabetes-physactivity" className="input-label">{t('patientInfo.physicalActivity')}:</label>
                                <select id="diabetes-physactivity" name="diabetes:PhysActivity" className="input-field" value={formValues['diabetes:PhysActivity'] ?? ''} onChange={handleInputChange}>
                                    <option value="">{t('options.selectOption')}</option>
                                    <option value="0">{t('common.no')}</option>
                                    <option value="1">{t('common.yes')}</option>
                                </select>
                            </div>
                           <p className="description">
    {t('patientInfo.physicalActivityDiabetesDesc')}
    <br />
    <span className="normal-range">
        {t('patientInfo.physicalActivityRecommendation')}
    </span>
</p>
                        </div>

                       
                        <div className="input-container">
                            <div className="label-input">
                                <label htmlFor="diabetes-fruits" className="input-label">{t('patientInfo.fruitConsumption')}:</label>
                                <select id="diabetes-fruits" name="diabetes:Fruits" className="input-field" value={formValues['diabetes:Fruits'] ?? ''} onChange={handleInputChange}>
                                    <option value="">{t('options.selectOption')}</option>
                                    <option value="0">{t('common.no')}</option>
                                    <option value="1">{t('common.yes')}</option>
                                </select>
                            </div>
                            <p className="description">
    {t('patientInfo.fruitConsumptionDesc')}
</p>
                        </div>

                       
                        <div className="input-container">
                            <div className="label-input">
                                <label htmlFor="diabetes-veggies" className="input-label">{t('patientInfo.vegetableConsumption')}:</label>
                                <select id="diabetes-veggies" name="diabetes:Veggies" className="input-field" value={formValues['diabetes:Veggies'] ?? ''} onChange={handleInputChange}>
                                    <option value="">{t('options.selectOption')}</option>
                                    <option value="0">{t('common.no')}</option>
                                    <option value="1">{t('common.yes')}</option>
                                </select>
                            </div>
                            <p className="description">{t('patientInfo.vegetableConsumptionDesc')}</p>
                        </div>

                       
                        <div className="input-container">
                            <div className="label-input">
                                <label htmlFor="diabetes-alcohol" className="input-label">{t('patientInfo.heavyAlcoholConsumption')}:</label>
                                <select id="diabetes-alcohol" name="diabetes:HvyAlcoholConsump" className="input-field" value={formValues['diabetes:HvyAlcoholConsump'] ?? ''} onChange={handleInputChange}>
                                    <option value="">{t('options.selectOption')}</option>
                                    <option value="0">{t('common.no')}</option>
                                    <option value="1">{t('common.yes')}</option>
                                </select>
                            </div>
                           <p className="description">
    {t('patientInfo.heavyAlcoholConsumptionDesc')}
</p>
                        </div>

                       
                        <div className="input-container">
                            <div className="label-input">
                                <label htmlFor="diabetes-healthcare" className="input-label">{t('patientInfo.healthcareCoverage')}:</label>
                                <select id="diabetes-healthcare" name="diabetes:AnyHealthcare" className="input-field" value={formValues['diabetes:AnyHealthcare'] ?? ''} onChange={handleInputChange}>
                                    <option value="">{t('options.selectOption')}</option>
                                    <option value="0">{t('common.no')}</option>
                                    <option value="1">{t('common.yes')}</option>
                                </select>
                            </div>
                          <p className="description">
    {t('patientInfo.healthcareCoverageDesc')}
</p>
                        </div>

                       
                        <div className="input-container">
                            <div className="label-input">
                                <label htmlFor="diabetes-nodocbcost" className="input-label">{t('patientInfo.careDelayedByCost')}:</label>
                                <select id="diabetes-nodocbcost" name="diabetes:NoDocbcCost" className="input-field" value={formValues['diabetes:NoDocbcCost'] ?? ''} onChange={handleInputChange}>
                                    <option value="">{t('options.selectOption')}</option>
                                    <option value="0">{t('common.no')}</option>
                                    <option value="1">{t('common.yes')}</option>
                                </select>
                            </div>
                           <p className="description">
    {t('patientInfo.careDelayedByCostDesc')}
</p>
                        </div>

                    </div>
                </Section>

               
                <Section title={t('patientInfo.healthAssessment')}>
                    <div className="input-fields-container">

                        <div className="input-container">
                            <div className="label-input">
                                <label htmlFor="diabetes-smoker" className="input-label">{t('patientInfo.smoked100Cigarettes')}:</label>
                                <select id="diabetes-smoker" name="diabetes:Smoker" className="input-field" value={formValues['diabetes:Smoker'] ?? ''} onChange={handleInputChange}>
                                    <option value="">{t('options.selectOption')}</option>
                                    <option value="0">{t('common.no')}</option>
                                    <option value="1">{t('common.yes')}</option>
                                </select>
                            </div>
                            <p className="description">{t('patientInfo.smoked100CigarettesDesc')}</p>
                        </div>

                        <div className="input-container">
                            <div className="label-input">
                                <label htmlFor="diabetes-genhlth" className="input-label">{t('dashboard.generalHealth')}:</label>
                                <select id="diabetes-genhlth" name="diabetes:GenHlth" className="input-field" value={formValues['diabetes:GenHlth'] ?? ''} onChange={handleInputChange}>
                                    <option value="">{t('options.selectGeneralHealth')}</option>
                                    <option value="1">{t('patientInfo.excellent')}</option>
                                    <option value="2">{t('patientInfo.veryGood')}</option>
                                    <option value="3">{t('patientInfo.good')}</option>
                                    <option value="4">{t('patientInfo.fair')}</option>
                                    <option value="5">{t('patientInfo.poor')}</option>
                                </select>
                            </div>
                            <p className="description">{t('patientInfo.generalHealthSelfReportDesc')}</p>
                        </div>

                        <div className="input-container">
                            <div className="label-input">
                                <label htmlFor="diabetes-bmi" className="input-label">{t('patientHistory.bmi')}:</label>
                                <input type="number" min="12" max="98" step="0.1" id="diabetes-bmi" name="diabetes:BMI" placeholder={t('patientInfo.bmiPlaceholder')} className="input-field" value={formValues['diabetes:BMI'] ?? ''} onChange={handleInputChange} />
                            </div>
                            <p className="description">
    {t('patientInfo.bmiMeasurementDesc')}
    <br />
    <span className="normal-range">
        {t('patientInfo.normalBmiRange')}
    </span>
</p>
                        </div>

                       
                  

                       
                        <div className="input-container">
                            <div className="label-input">
                                <label htmlFor="diabetes-menthlth" className="input-label">{t('patientInfo.poorMentalHealthDays')}:</label>
                                <input type="number" min="0" max="30" step="1" id="diabetes-menthlth" name="diabetes:MentHlth" placeholder={t('patientInfo.daysRangePlaceholder')} className="input-field" value={formValues['diabetes:MentHlth'] ?? ''} onChange={handleInputChange} />
                            </div>
<p className="description">
    {t('patientInfo.poorMentalHealthDaysDesc')}
</p>                        </div>

                      
                        <div className="input-container">
                            <div className="label-input">
                                <label htmlFor="diabetes-physhlth" className="input-label">{t('patientInfo.poorPhysicalHealthDays')}:</label>
                                <input type="number" min="0" max="30" step="1" id="diabetes-physhlth" name="diabetes:PhysHlth" placeholder={t('patientInfo.daysRangePlaceholder')} className="input-field" value={formValues['diabetes:PhysHlth'] ?? ''} onChange={handleInputChange} />
                            </div>
                           <p className="description">
    {t('patientInfo.poorPhysicalHealthDaysDesc')}
</p>
                        </div>

                        
                        <div className="input-container">
                            <div className="label-input">
                                <label htmlFor="diabetes-diffwalk" className="input-label">{t('patientInfo.difficultyWalking')}:</label>
                                <select id="diabetes-diffwalk" name="diabetes:DiffWalk" className="input-field" value={formValues['diabetes:DiffWalk'] ?? ''} onChange={handleInputChange}>
                                    <option value="">{t('options.selectOption')}</option>
                                    <option value="0">{t('common.no')}</option>
                                    <option value="1">{t('common.yes')}</option>
                                </select>
                            </div>
<p className="description">
    {t('patientInfo.difficultyWalkingDesc')}
</p>                        </div>

                    </div>
                </Section>

               
                <Section title={t('profile.personalInformation')}>
                    <div className="input-fields-container">

                        {/* Sex */}
                       
                      
                        <div className="input-container">
                            <div className="label-input">
                                <label htmlFor="diabetes-age" className="input-label">{t('patientInfo.ageCategory')}:</label>
                                <select id="diabetes-age" name="diabetes:Age" className="input-field" value={formValues['diabetes:Age'] ?? ''} onChange={handleInputChange}>
                                    <option value="">{t('options.selectAgeCategory')}</option>
                                    <option value="1">18–24</option>
                                    <option value="2">25–29</option>
                                    <option value="3">30–34</option>
                                    <option value="4">35–39</option>
                                    <option value="5">40–44</option>
                                    <option value="6">45–49</option>
                                    <option value="7">50–54</option>
                                    <option value="8">55–59</option>
                                    <option value="9">60–64</option>
                                    <option value="10">65–69</option>
                                    <option value="11">70–74</option>
                                    <option value="12">75–79</option>
                                    <option value="13">{t('patientInfo.eightyOrOlder')}</option>
                                </select>
                            </div>
<p className="description">
    {t('patientInfo.ageCategoryDesc')}
</p>                        </div>

                       
                        <div className="input-container">
                            <div className="label-input">
                                <label htmlFor="diabetes-education" className="input-label">{t('patientInfo.educationLevel')}:</label>
                                <select id="diabetes-education" name="diabetes:Education" className="input-field" value={formValues['diabetes:Education'] ?? ''} onChange={handleInputChange}>
                                    <option value="">{t('options.selectEducationLevel')}</option>
                                    <option value="1">{t('patientInfo.education1')}</option>
                                    <option value="2">{t('patientInfo.education2')}</option>
                                    <option value="3">{t('patientInfo.education3')}</option>
                                    <option value="4">{t('patientInfo.education4')}</option>
                                    <option value="5">{t('patientInfo.education5')}</option>
                                    <option value="6">{t('patientInfo.education6')}</option>
                                </select>
                            </div>
<p className="description">
    {t('patientInfo.educationLevelDesc')}
</p>                        </div>

                        
                        <div className="input-container">
                            <div className="label-input">
                                <label htmlFor="diabetes-income" className="input-label">{t('patientInfo.incomeCategory')}:</label>
                                <select id="diabetes-income" name="diabetes:Income" className="input-field" value={formValues['diabetes:Income'] ?? ''} onChange={handleInputChange}>
                                    <option value="">{t('options.selectIncomeCategory')}</option>
                                    <option value="1">{t('patientInfo.income1')}</option>
                                    <option value="2">{t('patientInfo.income2')}</option>
                                    <option value="3">{t('patientInfo.income3')}</option>
                                    <option value="4">{t('patientInfo.income4')}</option>
                                    <option value="5">{t('patientInfo.income5')}</option>
                                    <option value="6">{t('patientInfo.income6')}</option>
                                    <option value="7">{t('patientInfo.income7')}</option>
                                    <option value="8">{t('patientInfo.income8')}</option>
                                </select>
                            </div>
<p className="description">
    {t('patientInfo.incomeCategoryDesc')}
</p>                        </div>

                    </div>
                </Section>

                     </div>

        </div>
    )
}
