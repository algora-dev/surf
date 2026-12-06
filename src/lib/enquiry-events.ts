import type {Locale} from './content';

export const enquiryEvents = ['cta_clicked','opened','step','review','saved','whatsapp_open','email_accepted','direct_contact','help_open','submit_error'] as const;
export const enquirySteps = ['service','date','party','rental-date','rental-boards','purchase-kind','purchase-details','details','review','help','form'] as const;
export type EnquiryEvent = typeof enquiryEvents[number];
export type EnquiryStep = typeof enquirySteps[number];
export type EnquiryEventAttributes = {service:number;locale:Locale;channel?:'whatsapp'|'email';step?:EnquiryStep};

// Integration hooks only: no collector, cookies, identifiers or customer text.
export function trackEnquiry(event:EnquiryEvent, attributes:EnquiryEventAttributes) {
  if(typeof window==='undefined'||!enquiryEvents.includes(event)||!Number.isInteger(attributes.service)||attributes.service<0||attributes.service>6||!['en','es','fr'].includes(attributes.locale))return;
  const detail:Record<string,string|number>={event,service:attributes.service,locale:attributes.locale};
  if(attributes.channel==='whatsapp'||attributes.channel==='email')detail.channel=attributes.channel;
  if(attributes.step&&enquirySteps.includes(attributes.step))detail.step=attributes.step;
  window.dispatchEvent(new CustomEvent('peninsula:enquiry',{detail}));
}
