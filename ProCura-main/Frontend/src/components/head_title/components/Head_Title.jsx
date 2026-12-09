import React from 'react'

import '../stylesheets/Head_Title.css'

export default function Head_Title({title, pageTitle, subtitle, logo}) {
    return (
        <div className="container">
            {logo && <img src={logo} className={pageTitle ? 'page-title-logo' : 'title-logo'} />}

            <div className="title-subtitle-container">
                <p className={pageTitle ? 'page-title-content' : 'title-content'}>
                    {title}
                </p>

                {subtitle && (
                    <p className={pageTitle ? 'page-subtitle-content' : 'subtitle-content'}>
                        {subtitle}
                    </p>
                )}
            </div>
        </div>
    )
}
