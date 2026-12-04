import '../stylesheets/Auth_Layout.css'

import { Outlet } from 'react-router-dom'
import Translate_Icon from '../../../assets/icons/Translate_Icon.svg'
import { useSettings } from '../../../context/SettingsContext'
import { useTranslation } from '../../../i18n'

export default function Auth_Layout() {
    const { language, setLanguage } = useSettings()
    const { t } = useTranslation()
    const nextLanguage = language === 'Arabic' ? 'English' : 'Arabic'

    return (
        <div className="auth-layout-container">
            <button
                type="button"
                className="auth-language-toggle"
                aria-label={t(
                    nextLanguage === 'English'
                        ? 'common.changeLanguageToEnglish'
                        : 'common.changeLanguageToArabic'
                )}
                title={t(
                    nextLanguage === 'English'
                        ? 'common.changeLanguageToEnglish'
                        : 'common.changeLanguageToArabic'
                )}
                onClick={() => setLanguage(nextLanguage)}
            >
                <img src={Translate_Icon} alt="" aria-hidden="true" />
            </button>

            <main className='main-content'>
                <Outlet />
            </main>
        </div>
    )
}
