import type {ReactNode} from 'react';
import Script from 'next/script';
import {notFound} from 'next/navigation';
import {locales,type Locale} from '../../lib/content';
import '../../styles/brand.css';
import '../../styles/globals.css';
import '../../styles/local-guide.css';
import '../../styles/yoga.css';
import '../../styles/enquiry-fast.css';
import '../../styles/enquiry-launch.css';
export function generateStaticParams(){return locales.map(locale=>({locale}));}
const claritySnippet=`if(/(^|\\.)peninsulasurfschool\\.com$/.test(location.hostname)){(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window, document, "clarity", "script", "zovjfee0ci");}`;
export default async function LocaleLayout({children,params}:{children:ReactNode;params:Promise<{locale:string}>}){const {locale}=await params;if(!locales.includes(locale as Locale))notFound();return <html lang={locale}><body>{children}<Script id="ms-clarity" strategy="afterInteractive" dangerouslySetInnerHTML={{__html:claritySnippet}}/></body></html>;}
