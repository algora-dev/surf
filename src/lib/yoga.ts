import type {Locale} from './content';

type LocalizedText=Record<Locale,string>;
export type YogaTeacher={id:string;name:string;bio:LocalizedText;styles:LocalizedText;classFormats:LocalizedText;locations:LocalizedText;teachingLanguages:string[];duration:LocalizedText;equipment:LocalizedText;contactUrl:string;image:{src:string;alt:LocalizedText}};
export type YogaPageContent={title:LocalizedText;introduction:LocalizedText;teachers:[YogaTeacher,YogaTeacher];bookingNote:LocalizedText};
// Deliberately absent from Page/paths, navigation, metadata and sitemap.
// Enable only after both real teachers approve their complete content and images.
// No fabricated bios, classes, timetables, health claims or placeholder public route.
export const yogaPublication:{status:'awaiting_teacher_information';content:null}|{status:'ready';content:YogaPageContent}={status:'awaiting_teacher_information',content:null};
