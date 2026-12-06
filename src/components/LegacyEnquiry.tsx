'use client';
import Enquiry from './Enquiry';
import type {Locale} from '../lib/content';

// Compatibility entry point. The form shares the same draft/review/handoff as quick steps.
export default function LegacyEnquiry(props:{locale:Locale;index:number;close:()=>void}){
 return <Enquiry {...props} startInForm/>;
}
