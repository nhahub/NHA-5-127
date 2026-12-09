import React, { useRef } from 'react'

import "../stylesheets/Layout.css"

import { Outlet, useLocation, useNavigate } from 'react-router-dom'

import Navbar from '../../navbar/components/Navbar'
import Button from '../../button/components/Button'
import { useTranslation } from '../../../i18n'
import { clearAuth } from '../../../lib/api'
import Sign_Out from '../../../assets/icons/log-out.svg'

const MAIN_PAGE_ROUTES = [
    '/dashboard',
    '/patient-info',
    '/patient-history',
    '/settings',
    '/profile',
]

function getMainPageRoute(pathname) {
    return MAIN_PAGE_ROUTES.find((route) =>
        pathname === route || pathname.startsWith(`${route}/`)
    )
}

function isMobileLayout() {
    return window.matchMedia(
        '(max-width: 768px), (min-width: 769px) and (max-width: 1024px) and (orientation: portrait)'
    ).matches
}

function hasHorizontalScrollContainer(target, deltaX) {
    if (!(target instanceof Element)) return false

    let element = target
    while (element) {
        if (element.scrollWidth > element.clientWidth) {
            const style = window.getComputedStyle(element)
            if (style.overflowX === 'auto' || style.overflowX === 'scroll') {
                const canScrollLeft = element.scrollLeft > 0
                const canScrollRight =
                    element.scrollLeft + element.clientWidth < element.scrollWidth
                if ((deltaX > 0 && canScrollLeft) || (deltaX < 0 && canScrollRight)) {
                    return true
                }
            }
        }
        element = element.parentElement
    }

    return false
}

export default function Layout() {
    const navigate = useNavigate()
    const location = useLocation()
    const { t, isRtl } = useTranslation()
    const touchStart = useRef(null)
    const currentRoute = getMainPageRoute(location.pathname)
    const pageTransition = location.state?.pageTransition
    const pageTransitionRtl = location.state?.pageTransitionRtl

    const handleTouchStart = (event) => {
        if (!isMobileLayout() || event.touches.length !== 1) {
            touchStart.current = null
            return
        }

        const target = event.target
        if (target instanceof Element && target.closest(
            'a, button, input, select, textarea, .disease-navbar-container, [data-no-page-swipe]'
        )) {
            touchStart.current = null
            return
        }

        touchStart.current = {
            x: event.touches[0].clientX,
            y: event.touches[0].clientY,
            route: currentRoute,
        }
    }

    const handleTouchEnd = (event) => {
        const start = touchStart.current
        touchStart.current = null
        if (!start || !isMobileLayout() || event.changedTouches.length !== 1) return

        const deltaX = event.changedTouches[0].clientX - start.x
        const deltaY = event.changedTouches[0].clientY - start.y
        if (Math.abs(deltaX) < 70 || Math.abs(deltaX) < Math.abs(deltaY) * 1.25) return
        if (
            event.target instanceof Element &&
            event.target.closest('[data-no-page-swipe]')
        ) return
        if (hasHorizontalScrollContainer(event.target, deltaX)) return

        const currentIndex = MAIN_PAGE_ROUTES.indexOf(start.route)
        const isNextSwipe = isRtl ? deltaX > 0 : deltaX < 0
        const nextIndex = currentIndex + (isNextSwipe ? 1 : -1)
        const destination = nextIndex === 1
            ? '/patient-info/cardiovascular'
            : MAIN_PAGE_ROUTES[nextIndex]
        if (!destination) return

        navigate(destination, {
            state: {
                pageTransition: isNextSwipe ? 'next' : 'previous',
                pageTransitionRtl: isRtl,
            },
        })
    }

    return (
        <div className='layout-container'>
            
            <div className="navbar">
                <Navbar />
            </div>

            <main
                className='main-content'
                onTouchStart={handleTouchStart}
                onTouchEnd={handleTouchEnd}
                onTouchCancel={() => { touchStart.current = null }}
            >
                <div
                    key={currentRoute}
                    className={[
                        'main-page',
                        pageTransition && `main-page-${pageTransition}`,
                        pageTransition && pageTransitionRtl && 'main-page-rtl',
                    ].filter(Boolean).join(' ')}
                >
                    <Outlet />
                </div>
            </main>
            
            <div className='signout'>
                <Button 
                buttonContent={t('common.signOut')}
                logoLeft={Sign_Out}
                actionOnClick={() => {
                    clearAuth()
                    navigate("/", { replace: true })
                }}
                />
            </div>
        </div>
    )
}
