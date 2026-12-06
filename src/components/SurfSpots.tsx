import * as React from 'react';
import type {Locale,Page} from '../lib/content';
import {surfSpots} from '../lib/surf-spots';
type Props={locale:Locale;href:(page:Page)=>string;chat:(label:string,index:number)=>React.ReactNode};
export default function SurfSpots({locale,href,chat}:Props){const t=surfSpots[locale];return <article className="local-guide page-content">
 <header className="local-guide-hero"><div className="wrap local-guide-reading"><p className="eyebrow">Las Terrenas · Samaná · {locale==='es'?'República Dominicana':locale==='fr'?'République dominicaine':'Dominican Republic'}</p><h1>{t.title}</h1><p className="local-guide-lede">{t.intro}</p><a className="text-link" href={href('profile')}>{t.author} ↗</a><nav className="local-guide-jumps" aria-label={locale==='es'?'Playas':locale==='fr'?'Plages':'Beaches'}>{t.spots.map(s=><a key={s.id} href={`#${s.id}`}>{s.name}</a>)}</nav></div></header>
 <section className="wrap local-guide-spots" aria-label={t.title}>{t.spots.map(s=><article className="local-guide-spot" id={s.id} key={s.id}><h2>{s.name}</h2><p>{s.summary}</p><dl><div><dt>{t.levelLabel}</dt><dd>{s.level}</dd></div><div><dt>{t.seabedLabel}</dt><dd>{s.seabed}</dd></div></dl><p className="local-guide-tip"><strong>{t.tipLabel}</strong> {s.tip}</p></article>)}</section>
 <section className="local-guide-season"><div className="wrap local-guide-reading"><h2>{t.seasonTitle}</h2><p>{t.season}</p><p>{t.conditions}</p>{chat(t.cta,0)}</div></section>
 <section className="wrap local-guide-town local-guide-reading"><h2>{t.townTitle}</h2><p>{t.town}</p><div className="local-guide-services"><a href={href('beginner')}>{t.lessonLink} ↗</a><a href={href('rental')}>{t.rentalLink} ↗</a><a href={href('coaching')}>{t.coachingLink} ↗</a><a href={href('guided')}>{t.tripLink} ↗</a></div></section>
 </article>}
