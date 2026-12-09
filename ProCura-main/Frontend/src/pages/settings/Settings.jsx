import React from 'react'
import Head_Title from '../../components/head_title/components/Head_Title'
import Settings_Page_Title_logo from '../../assets/icons/Settings_Page_Title_logo.svg'
import Preferences from './sections/components/Preferences'
import Units from './sections/components/Units'
import { useTranslation } from '../../i18n'
import './Settings.css'

export default function Settings() {
    const { t } = useTranslation()
    return (
        <div>
            <Head_Title
                title={t('settings.title')}
                pageTitle={true}
                subtitle={t('settings.subtitle')}
                logo={Settings_Page_Title_logo}
            />

            <form method='POST' className="settings-sections-wrapper">

                <Preferences />
                
                <Units />

            </form>
        </div>
    )
}
