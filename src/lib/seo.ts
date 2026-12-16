import {guided} from './surf-services';
import {coaching} from './coaching';
import {profileCopy} from './profile';
import {surfSpots} from './surf-spots';
import {policyCopy} from './policies';
import {yogaCopy,yogaImage} from './yoga';
import {copy,paths,type Locale,type Page} from './content';
import {publicationSettings} from './publication';
export const baseUrl=()=>publicationSettings().base;
export const indexable=()=>publicationSettings().indexable;
export const urlPath=(l:Locale,p:Page)=>`/${l}${paths[l][p]?'/'+paths[l][p]:''}`;
const titles={en:{home:'Surf School in Las Terrenas, Samaná',boards:'Surfboards for Sale in Las Terrenas | Milano',clothing:'Península Surf Clothing in Las Terrenas'},es:{home:'Escuela de surf en Las Terrenas, Samaná',boards:'Venta de tablas de surf en Las Terrenas | Milano',clothing:'Ropa de surf Península en Las Terrenas'},fr:{home:'École de surf à Las Terrenas, Samaná',boards:'Planches de surf à vendre à Las Terrenas | Milano',clothing:'Vêtements de surf Península à Las Terrenas'}};
const serviceMeta={en:{beginner:{title:'Beginner Surf Lessons in Las Terrenas',description:'Two-hour surf lessons around Playa Bonita and Cosón, Las Terrenas. Learn with Cristian Padilla; board, rash guard and instruction included.'},rental:{title:'Surfboard Rental & Hire in Las Terrenas',description:'Surfboard rental in Playa Bonita, Las Terrenas. Soft tops, hard tops, longboards and shortboards. Minimum 1 hour; hourly, half-day and full-day hire.'}},es:{beginner:{title:'Clases de surf para principiantes en Las Terrenas',description:'Clases de surf de dos horas en Playa Bonita y Cosón, Las Terrenas. Aprende con Cristian Padilla; tabla, licra e instructor incluidos.'},rental:{title:'Alquiler de tablas de surf en Las Terrenas',description:'Alquiler de tablas en Playa Bonita, Las Terrenas: soft tops, tablas rígidas, longboards y shortboards. Mínimo 1 hora, medio día o día completo.'}},fr:{beginner:{title:'Cours de surf débutant à Las Terrenas',description:'Cours de surf de deux heures à Playa Bonita et Cosón, Las Terrenas, avec Cristian Padilla. Planche, lycra et moniteur compris.'},rental:{title:'Location de planches de surf à Las Terrenas',description:'Location de planches à Playa Bonita, Las Terrenas : mousse, rigides, longboards et shortboards. Minimum 1 heure, demi-journée ou journée.'}}};
export function pageSeo(l:Locale,p:Page):{title:string;description:string}{
 if(p==='yoga')return {title:yogaCopy[l].seoTitle+' | Península',description:yogaCopy[l].description};
 if(p==='guided')return {title:guided[l].title+' | Península',description:guided[l].description};
 if(p==='coaching')return {title:coaching[l].title+' | Península',description:coaching[l].description};
 if(p==='profile')return {title:profileCopy[l].seoTitle+' | Península',description:profileCopy[l].description};
 if(p==='surfSpots')return {title:surfSpots[l].title+' | Península',description:surfSpots[l].description};
 if(p==='privacy'||p==='serviceInfo')return {title:policyCopy[l][p].title+' | Península',description:policyCopy[l][p].description};
 if(p==='rental'||p==='beginner')return {title:serviceMeta[l][p].title+' | Península',description:serviceMeta[l][p].description};
 const t=copy[l];return {title:titles[l][p]+' | Península',description:p==='home'?t.heroSub:p==='boards'?t.boardsIntro:t.clothingIntro};
}
export function pageSocialImage(locale:Locale,page:Page){return page==='yoga'?{url:yogaImage,alt:yogaCopy[locale].imageAlt}:page==='profile'?{url:'/media/cristian.webp',alt:profileCopy[locale].portraitAlt}:page==='beginner'?{url:'/media/instruction.webp',alt:copy[locale].alt[5]}:page==='coaching'?{url:'/media/coaching.webp',alt:copy[locale].alt[1]}:page==='guided'?{url:'/media/trips.webp',alt:copy[locale].alt[2]}:page==='rental'?{url:'/media/group.webp',alt:copy[locale].alt[4]}:page==='boards'?{url:'/media/boards-gallery/board-10.webp',alt:locale==='es'?'Ejemplos de tablas de surf':locale==='fr'?'Exemples de planches de surf':'Surfboard examples'}:{url:'/media/coast.webp',alt:copy[locale].alt[7]};}
