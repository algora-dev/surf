import type {Locale,Page} from '../lib/content';
import {yogaCopy,yogaImage,yogaTeachers,yogaWhatsApp,yogaEmail} from '../lib/yoga';
export function YogaArrow(){return <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M6 18 18 6M6 6h12v12"/></svg>}
type Props={locale:Locale;asset:(path:string)=>string;href:(page:Page)=>string};
export default function Yoga({locale,asset,href}:Props){
 const t=yogaCopy[locale];
 return <div className="page-content yoga-page">
  <section className="yoga-hero" aria-labelledby="yoga-title"><div className="wrap yoga-hero-grid">
   <div className="yoga-hero-copy"><a className="yoga-breadcrumb" href={href('home')}>← {t.breadcrumb}</a><p className="eyebrow">{t.eyebrow}</p><h1 id="yoga-title">{t.title}</h1><p className="yoga-lede">{t.intro}</p><a className="button" href={yogaWhatsApp(locale)} target="_blank" rel="noopener noreferrer">{t.cta}<YogaArrow/></a></div>
   <img className="yoga-hero-photo" src={asset(yogaImage)} width="734" height="1100" alt={t.imageAlt} fetchPriority="high" decoding="async"/>
  </div></section>
  <section className="wrap yoga-teachers" aria-labelledby="yoga-teachers-title"><h2 id="yoga-teachers-title">{t.teachersTitle}</h2><div className="yoga-teacher-grid">{yogaTeachers.map(teacher=><figure className="yoga-teacher" key={teacher.name}><div className="yoga-teacher-photo"><img src={asset(teacher.image)} width={teacher.width} height={teacher.height} alt={t.teacherAlt(teacher.name)} loading="lazy" decoding="async"/></div><figcaption><h3>{teacher.name}</h3><span>{t.teacherRole}</span></figcaption></figure>)}</div></section>
  <section className="yoga-local" aria-labelledby="yoga-local-title"><div className="wrap yoga-local-grid"><div><h2 id="yoga-local-title">{t.localTitle}</h2><p>{t.localText}</p><a className="text-link" href={href('surfSpots')}>{t.coastLink} <YogaArrow/></a></div><div className="yoga-plan"><p>{t.planningText}</p><a className="button" href={yogaWhatsApp(locale)} target="_blank" rel="noopener noreferrer">{t.cta} <YogaArrow/></a></div></div></section>
  <section className="wrap yoga-faq" aria-labelledby="yoga-faq-title"><h2 id="yoga-faq-title">{t.faqTitle}</h2><div>{t.faqs.map(([question,answer])=><details key={question}><summary>{question}<span aria-hidden="true">+</span></summary><p>{answer}</p></details>)}</div></section>
  <section className="yoga-contact" aria-labelledby="yoga-contact-title"><div className="wrap"><h2 id="yoga-contact-title">{t.contactTitle}</h2><p>{t.contactText}</p><div className="yoga-contact-actions"><a className="button light" href={yogaWhatsApp(locale)} target="_blank" rel="noopener noreferrer">{t.whatsapp} <YogaArrow/></a><a className="yoga-email" href={yogaEmail(locale)}>{t.email} <YogaArrow/></a></div></div></section>
 </div>;
}
