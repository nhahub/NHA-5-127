
import React from 'react'
import Section from '../../../components/section/components/Section';
import { useOutletContext } from 'react-router-dom';
import General_Health_Input from '../sections/General_Health_Input';
import './Liver_Input.css';

export default function Liver_Input() {
    const { formValues, handleInputChange } = useOutletContext()

    return (
        <div className="liver-input-page">

            <Section title="Liver ">
                <div className="input-fields-container">

                    <div className="input-container">
                        <div className="label-input">
                            <label htmlFor="liver-total-bilirubin" className="input-label">
                                Total Bilirubin:
                            </label>
                            <input
                                type="number"
                                min="0.05"
                                max="100"
                                step="0.01"
                                id="liver-total-bilirubin"
                                name="liver:total_bilirubin"
                                placeholder="Enter Total Bilirubin"
                                className="input-field"
                                value={formValues['liver:total_bilirubin'] ?? ''}
                                onChange={handleInputChange}
                            />
                        </div>
                      <p className="description">
    Waste from red blood cell breakdown; high levels suggest the liver isn't clearing it well.
    Normal: <span className="normal-range">0.1 to 1.2 mg/dL</span>
</p>
                    </div>

                    <div className="input-container">
                        <div className="label-input">
                            <label htmlFor="liver-direct-bilirubin" className="input-label">
                                Direct Bilirubin:
                            </label>
                            <input
                                type="number"
                                min="0"
                                max="50"
                                step="0.01"
                                id="liver-direct-bilirubin"
                                name="liver:direct_bilirubin"
                                placeholder="Enter Direct Bilirubin"
                                className="input-field"
                                value={formValues['liver:direct_bilirubin'] ?? ''}
                                onChange={handleInputChange}
                            />
                        </div>
                      <p className="description">
    The part of bilirubin the liver has processed; a rise points to bile flow problems.
    Normal: <span className="normal-range">0 to 0.3 mg/dL</span>
</p>
                    </div>

                    <div className="input-container">
                        <div className="label-input">
                            <label htmlFor="liver-alkaline-phosphotase" className="input-label">
                                Alkaline Phosphatase (ALP):
                            </label>
                            <input
                                type="number"
                                min="10"
                                max="5000"
                                step="1"
                                id="liver-alkaline-phosphotase"
                                name="liver:alkaline_phosphotase"
                                placeholder="Enter Alkaline Phosphotase"
                                className="input-field"
                                value={formValues['liver:alkaline_phosphotase'] ?? ''}
                                onChange={handleInputChange}
                            />
                        </div>
                      <p className="description">
    An enzyme in the liver and bile ducts; high levels may signal bile duct blockage or liver injury.
    Normal: <span className="normal-range">44 to 147 IU/L</span>
</p>
                    </div>

                    <div className="input-container">
                        <div className="label-input">
                            <label htmlFor="liver-alamine-aminotransferase" className="input-label">
                                ALT (Liver Enzyme):
                            </label>
                            <input
                                type="number"
                                min="1"
                                max="5000"
                                step="1"
                                id="liver-alamine-aminotransferase"
                                name="liver:alamine_aminotransferase"
                                placeholder="Enter ALT Level"
                                className="input-field"
                                value={formValues['liver:alamine_aminotransferase'] ?? ''}
                                onChange={handleInputChange}
                            />
                        </div>
                      <p className="description">
    An enzyme found mainly in the liver that leaks into the blood when liver cells are damaged.
    Normal: <span className="normal-range">7 to 56 IU/L</span>
</p>
                    </div>

                    <div className="input-container">
                        <div className="label-input">
                            <label htmlFor="liver-aspartate-aminotransferase" className="input-label">
                                AST (SGOT):
                            </label>
                            <input
                                type="number"
                                min="1"
                                max="10000"
                                step="1"
                                id="liver-aspartate-aminotransferase"
                                name="liver:aspartate_aminotransferase"
                                placeholder="Enter AST Level"
                                className="input-field"
                                value={formValues['liver:aspartate_aminotransferase'] ?? ''}
                                onChange={handleInputChange}
                            />
                        </div>
                      <p className="description">
    An enzyme in the liver, heart, and muscles; high levels along with ALT suggest liver damage.
    Normal: <span className="normal-range">10 to 40 IU/L</span>
</p>
                    </div>

                    <div className="input-container">
                        <div className="label-input">
                            <label htmlFor="liver-total-proteins" className="input-label">
                                Total Proteins:
                            </label>
                            <input
                                type="number"
                                min="1"
                                max="20"
                                step="0.1"
                                id="liver-total-proteins"
                                name="liver:total_proteins"
                                placeholder="Enter Total Proteins"
                                className="input-field"
                                value={formValues['liver:total_proteins'] ?? ''}
                                onChange={handleInputChange}
                            />
                        </div>
                      <p className="description">
    Total albumin and globulin in the blood; low levels may mean the liver isn't making enough protein.
    Normal: <span className="normal-range">6.0 to 8.3 g/dL</span>
</p>
                    </div>

                    <div className="input-container">
                        <div className="label-input">
                            <label htmlFor="liver-albumin" className="input-label">
                                Albumin:
                            </label>
                            <input
                                type="number"
                                min="0.5"
                                max="12"
                                step="0.1"
                                id="liver-albumin"
                                name="liver:albumin"
                                placeholder="Enter Albumin Level"
                                className="input-field"
                                value={formValues['liver:albumin'] ?? ''}
                                onChange={handleInputChange}
                            />
                        </div>
                    <p className="description">
    The main protein made by the liver; low levels indicate reduced liver function.
    Normal: <span className="normal-range">3.5 to 5.0 g/dL</span>
</p>
                    </div>

                    <div className="input-container">
                        <div className="label-input">
                            <label htmlFor="liver-albumin-and-globulin-ratio" className="input-label">
                                Albumin and Globulin Ratio:
                            </label>
                            <input
                                type="number"
                                min="0.1"
                                max="10"
                                step="0.01"
                                id="liver-albumin-and-globulin-ratio"
                                name="liver:albumin_and_globulin_ratio"
                                placeholder="Enter Albumin and Globulin Ratio"
                                className="input-field"
                                value={formValues['liver:albumin_and_globulin_ratio'] ?? ''}
                                onChange={handleInputChange}
                            />
                        </div>
                      <p className="description">
    Compares albumin to globulin; a low ratio can indicate liver or immune problems.
    Normal: <span className="normal-range">1.1 to 2.5</span>
</p>
                    </div>

                </div>
            </Section>

            <General_Health_Input
                formValues={formValues}
                onInputChange={handleInputChange}
                className="liver-general-health"
            />
        </div>
    )
}