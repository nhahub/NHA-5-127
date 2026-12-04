import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import './styles/rtl.css'
import { BrowserRouter } from 'react-router-dom'
import { SettingsProvider } from './context/SettingsContext.jsx'

createRoot(document.getElementById('root')).render(
    <BrowserRouter>
        <StrictMode>
            <SettingsProvider>
                <App />
            </SettingsProvider>
        </StrictMode>
    </BrowserRouter>
)
