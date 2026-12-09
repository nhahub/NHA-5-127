import React from 'react'
import { useNavigate } from 'react-router-dom'

import '../stylesheets/Get_Started.css'

import Button from '../../../../components/button/components/Button'
import { useTranslation } from '../../../../i18n'

import Arrow_Right from '../../../../assets/icons/Arrow_Right.svg'
import Get_started_image from "../../../../assets/images/Get_started_image.png"

import Procura_Banner from "../../../../assets/logos/Procura_Banner.svg"

export default function Get_Started() {

    const navigate = useNavigate();
    const { t } = useTranslation();

    const scrollToSection = (id) => {
        document.getElementById(id)?.scrollIntoView({
            behavior: 'smooth',
            block: 'start',
        })
    }

    return (

        <div className="landing-hero-wrapper">

            {/* Navbar */}
            <nav className='navbar-section'>
                <div className="landing-navbar">
                    <div className="banner-container">
                        <img
                            src={Procura_Banner}
                            alt="ProCura"
                            className="banner"
                            onClick={() => navigate('/get-started')}
                        />
                    </div>

                        <div className="buttons-container">
                                <Button
                                    buttonContent={t('landing.about')}
                                    actionOnClick={() => scrollToSection('about')}
                                />

                                <Button
                                    buttonContent={t('landing.features')}
                                    actionOnClick={() => scrollToSection('features')}
                                />
                        </div>
                        
                </div>
            </nav>
            
            {/* Hero Section */}
            <div className="get-started-container">

                <div className="get-started-title-subtitle-button-contianer">

                    <div className="get-started-title-subtitle-container">
                        <p className="title">{t('landing.heroTitle1')}</p>
                        <p className="title highlighted">{t('landing.heroTitle2')}</p>

                        <p className="subtitle">
                            {t('landing.heroSubtitle')}
                        </p>
                    </div>

                    <div className="buttons-container">
                        <button
                            className="get-started-btn"
                            onClick={() => navigate('/sign-up')}
                        >
                            <span>{t('landing.getStarted')}</span>
                            <img src={Arrow_Right} alt="arrow" />
                        </button>

                        <button
                            className="sign-in-btn"
                            onClick={() => navigate('/sign-in')}
                        >
                            {t('auth.signIn')}
                        </button>
                    </div>

                </div>

                <div className="get-started-photo">
                    <img
                        src={Get_started_image}
                        alt={t('landing.aboutImageAlt')}
                    />
                </div>

            </div>
        </div>

    )
}
