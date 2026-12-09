import React from 'react'

import './Profile.css';
import Head_Title from '../../components/head_title/components/Head_Title'
import Profile_Page_Title_logo from '../../assets/icons/Profile_Page_Title_logo.svg'
import Profile_Card from './sections/components/Profile_Card'
import Personal_info from './sections/components/Personal_info'
import HealthLifeStyle from './sections/components/HealthLifeStyle'
import { useTranslation } from '../../i18n'

export default function Profile() {
    const { t } = useTranslation()

    return (
        <div>
            <Head_Title 
            title={t('profile.title')}
            pageTitle={true}
            subtitle={t('profile.subtitle')}
            logo={Profile_Page_Title_logo}
            />
            <div className="profile-grid">
                <div className="profile-grid-card">
                    <Profile_Card/>
                </div>
                <div className="profile-grid-personal">
                    <Personal_info/>
                </div>
                <div className="profile-grid-health">
                    <HealthLifeStyle/>
                </div>
            </div>

        </div>
    )
}
