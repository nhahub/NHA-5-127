import math

import pytest

from production.lab_adapter import labs_to_cdc


def test_single_measurements_do_not_infer_brfs_highbp_or_highchol():
    result = labs_to_cdc([
        {"test": "Blood Pressure", "value": "140/90", "unit": "mmHg"},
        {"test": "Total Cholesterol", "value": 240, "unit": "mg/dL"},
    ])

    assert math.isnan(result["cdc_partial"]["HighBP"])
    assert math.isnan(result["cdc_partial"]["HighChol"])
    assert result["cdc_partial"]["CholCheck"] == 1.0
    assert any("cannot establish BRFSS HighBP" in warning for warning in result["warnings"])
    assert any("cannot establish BRFSS HighChol" in warning for warning in result["warnings"])


def test_explicit_survey_responses_can_populate_brfss_features():
    result = labs_to_cdc({"HighBP": 1, "HighChol": 0})

    assert result["filled"]["HighBP"] == 1.0
    assert result["filled"]["HighChol"] == 0.0


@pytest.mark.parametrize(
    ("weight", "unit", "expected_kg"),
    [(140, "lb", 140 / 2.20462), (140, "kg", 140)],
)
def test_weight_conversion_uses_declared_unit(weight, unit, expected_kg):
    result = labs_to_cdc({
        "Weight": {"value": weight, "unit": unit},
        "Height": {"value": 1.7, "unit": "m"},
    })

    assert result["cdc_partial"]["BMI"] == pytest.approx(expected_kg / (1.7**2))


def test_weight_name_can_declare_pounds():
    result = labs_to_cdc({
        "Weight lbs": 140,
        "Height": {"value": 1.7, "unit": "m"},
    })

    assert result["cdc_partial"]["BMI"] == pytest.approx((140 / 2.20462) / (1.7**2))
