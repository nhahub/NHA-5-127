import React from 'react'

import "../stylesheets/Section.css"

import Head_Title from '../../head_title/components/Head_Title'
import Badge from '../../badge/components/Badge'

export default function Section({title, subtitle, logo, positiveBadge, negativeBadge, curve, highlight, children}) {
    return (
        <div className={`section-body ${(highlight === 'positive' || highlight === 'negative') ? `${highlight}-highlight` : ''}`}>
            <div className="section-content">
                {(title || subtitle || logo) && <Head_Title className='title' 
                title={title}
                subtitle={subtitle}
                logo={logo}
                />}

                {(positiveBadge && (
                    <div className="badge">
                        <Badge state="positive" />
                    </div>
                ))
                ||
                (negativeBadge && (
                    <div className="badge">
                        <Badge state="negative" />
                    </div>
                ))}

                <div className="children">

                    {children}
                
                </div>
            </div>

            {curve && <img src={curve} className="curve" />}
        </div>
    )
}
