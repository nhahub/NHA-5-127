import '../stylesheets/Auth_Layout.css'

import { Outlet } from 'react-router-dom'
import Translate_Icon from '../../../assets/icons/Translate_Icon.svg'
import Icon_sun from '../../../assets/icons/Icon_sun.svg'
import { useSettings } from '../../../context/SettingsContext'
import { useTranslation } from '../../../i18n'

export default function Auth_Layout() {
    const { language, setLanguage, theme, setTheme } = useSettings()
    const { t } = useTranslation()
    const nextLanguage = language === 'Arabic' ? 'English' : 'Arabic'
    const nextTheme = theme.toLowerCase() === 'dark' ? 'Light' : 'Dark'
    const nextThemeLabel = nextTheme === 'Dark' ? 'common.dark' : 'common.light'

    return (
        <div className="auth-layout-container">
            <button
                type="button"
                className="auth-theme-toggle"
                aria-label={t('common.changeThemeTo', { theme: t(nextThemeLabel) })}
                title={t('common.changeThemeTo', { theme: t(nextThemeLabel) })}
                onClick={() => setTheme(nextTheme)}
            >
                <img src={Icon_sun} alt="" aria-hidden="true" />
            </button>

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
