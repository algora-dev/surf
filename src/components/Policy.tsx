import * as React from 'react';
import {school,type Locale,type Page} from '../lib/content';
import {policyCopy,type PolicyPage} from '../lib/policies';
type Props={locale:Locale;page:PolicyPage;href:(page:Page)=>string};
export default function Policy({locale,page,href}:Props){const t=policyCopy[locale][page];const other=page==='privacy'?'serviceInfo':'privacy';return <article className="page-content policy-content"><div className="wrap local-guide-reading"><h1>{t.title}</h1><p className="local-guide-lede">{t.intro}</p>{t.sections.map(s=><section key={s.title}><h2>{s.title}</h2>{s.body.map(p=><p key={p}>{p}</p>)}</section>)}<div className="policy-links"><a className="text-link" href={`mailto:${school.email}`}>{school.email}</a><a className="text-link" href={href(other)}>{policyCopy[locale][other].title} ↗</a></div></div></article>}
