import {school, type Locale} from './content';

// Owner-supplied names and photographs; Cristian confirms class details.
// Do not infer teaching styles, qualifications, venues, prices or schedules.
export const yogaImage='/media/yoga/yoga-las-terrenas.webp';
export const yogaHomeImage='/media/yoga/yoga-home.webp';
export const yogaTeachers=[
 {name:'Arantzi',image:'/media/yoga/arantzi.webp',width:619,height:1100},
 {name:'Ondina',image:'/media/yoga/ondina.webp',width:733,height:1100},
] as const;
type YogaCopy={
 seoTitle:string;description:string;title:string;eyebrow:string;intro:string;
 homeTitle:string;homeText:string;homeCta:string;imageAlt:string;cta:string;
 teachersTitle:string;teacherRole:string;teacherAlt:(name:string)=>string;
 localTitle:string;localText:string;planningText:string;coastLink:string;
 faqTitle:string;faqs:[string,string][];contactTitle:string;contactText:string;
 whatsapp:string;email:string;message:string;breadcrumb:string;
};
export const yogaCopy:Record<Locale,YogaCopy>={
 en:{
  seoTitle:'Yoga in Las Terrenas, Samaná',
  description:'Explore yoga in Las Terrenas on the Samaná Peninsula. Meet Arantzi and Ondina, and ask Cristian about yoga classes, availability and prices.',
  title:'Yoga in Las Terrenas, Samaná',eyebrow:'Move, breathe, unwind',
  intro:'Make space for yoga during your stay on the Samaná Peninsula in the Dominican Republic. Meet our local teachers and ask Cristian about yoga classes for your dates and experience.',
  homeTitle:'Yoga in Las Terrenas',
  homeText:'Make time to move, breathe and unwind during your stay on the Samaná Peninsula. Explore local yoga options and plan a session around your visit.',
  homeCta:'Explore yoga in Las Terrenas',imageAlt:'A yoga teacher in pink seated on a mat facing students lying down',cta:'Ask Cristian about yoga',
  teachersTitle:'Meet your yoga teachers',teacherRole:'Yoga teacher',teacherAlt:name=>`Yoga session with ${name}`,
  localTitle:'Yoga during your stay in Samaná',
  localText:'Las Terrenas is a coastal town on the Samaná Peninsula, with Playa Bonita and Cosón nearby. Make room for yoga alongside beach days, time in town or a surf session.',
  planningText:'Tell Cristian your dates, where you’re staying, how many people would like to join and whether you’re new to yoga. He’ll confirm the available options, location and price before you book.',
  coastLink:'Explore surf spots in Las Terrenas and Samaná',faqTitle:'Planning your yoga class',
  faqs:[
   ['Can I join if I’m new to yoga?','Let Cristian know it’s your first class. He can check which sessions and teacher are suitable before you book.'],
   ['Can I book a private or group yoga class?','Tell Cristian whether you’d prefer an individual session or would like to practise with others. He’ll confirm what is available for your dates and group size.'],
   ['Where do the yoga classes take place?','Send Cristian the area where you’re staying in or around Las Terrenas. He’ll confirm the class location and meeting details with you.'],
   ['What are the class times and prices?','Ask Cristian for the current schedule, price and what’s included. Availability is confirmed directly, so you can plan a session around your stay.'],
  ],
  contactTitle:'Make time for a yoga session.',contactText:'A quick message to Cristian is all you need to get started.',
  whatsapp:'Enquire on WhatsApp',email:'Enquire by email',breadcrumb:'Home',
  message:'Hi Cristian, I’m interested in yoga in Las Terrenas.\nDates: \nNumber of people: \nWhere I’m staying: \nYoga experience: ',
 },
 es:{
  seoTitle:'Yoga en Las Terrenas, Samaná',
  description:'Descubre yoga en Las Terrenas, en la península de Samaná. Conoce a Arantzi y Ondina y consulta con Cristian las clases, disponibilidad y precios.',
  title:'Yoga en Las Terrenas, Samaná',eyebrow:'Muévete, respira, desconecta',
  intro:'Dedica un momento al yoga durante tu estancia en la península de Samaná, República Dominicana. Conoce a nuestras profesoras y consulta con Cristian las clases para tus fechas y experiencia.',
  homeTitle:'Yoga en Las Terrenas',
  homeText:'Muévete, respira y desconecta durante tu estancia en la península de Samaná. Descubre las opciones de yoga y organiza una sesión durante tu visita.',
  homeCta:'Descubre el yoga en Las Terrenas',imageAlt:'Una profesora de yoga de rosa sentada en una estera frente a alumnos tumbados',cta:'Consulta con Cristian sobre yoga',
  teachersTitle:'Conoce a tus profesoras de yoga',teacherRole:'Profesora de yoga',teacherAlt:name=>`Sesión de yoga con ${name}`,
  localTitle:'Yoga durante tu estancia en Samaná',
  localText:'Las Terrenas es un pueblo costero de la península de Samaná, cerca de Playa Bonita y Cosón. Combina el yoga con días de playa, paseos por el pueblo o una sesión de surf.',
  planningText:'Dile a Cristian tus fechas, dónde te alojas, cuántas personas quieren participar y si es tu primera clase de yoga. Él te confirmará las opciones disponibles, el lugar y el precio antes de reservar.',
  coastLink:'Descubre los spots de surf en Las Terrenas y Samaná',faqTitle:'Prepara tu clase de yoga',
  faqs:[
   ['¿Puedo participar si nunca he practicado yoga?','Dile a Cristian que es tu primera clase. Él puede consultar qué sesiones y profesora son adecuadas antes de que reserves.'],
   ['¿Puedo reservar una clase privada o en grupo?','Cuéntale a Cristian si prefieres una sesión individual o practicar con otras personas. Él te confirmará las opciones para tus fechas y el tamaño de tu grupo.'],
   ['¿Dónde se realizan las clases de yoga?','Dile a Cristian en qué zona de Las Terrenas o sus alrededores te alojas. Él te confirmará el lugar de la clase y el punto de encuentro.'],
   ['¿Cuáles son los horarios y los precios?','Consulta con Cristian los horarios actuales, el precio y lo que incluye la clase. La disponibilidad se confirma directamente para que puedas organizar tu estancia.'],
  ],
  contactTitle:'Haz espacio para una sesión de yoga.',contactText:'Un mensaje a Cristian es suficiente para empezar.',
  whatsapp:'Consulta por WhatsApp',email:'Consulta por correo',breadcrumb:'Inicio',
  message:'Hola Cristian, me interesa el yoga en Las Terrenas.\nFechas: \nNúmero de personas: \nDónde me alojo: \nExperiencia en yoga: ',
 },
 fr:{
  seoTitle:'Yoga à Las Terrenas, Samaná',
  description:'Découvrez le yoga à Las Terrenas, sur la péninsule de Samaná. Rencontrez Arantzi et Ondina et contactez Cristian pour les cours, disponibilités et tarifs.',
  title:'Yoga à Las Terrenas, Samaná',eyebrow:'Bouger, respirer, se détendre',
  intro:'Accordez-vous un moment de yoga pendant votre séjour sur la péninsule de Samaná, en République dominicaine. Découvrez nos professeures et contactez Cristian pour les cours adaptés à vos dates et à votre expérience.',
  homeTitle:'Yoga à Las Terrenas',
  homeText:'Prenez le temps de bouger, de respirer et de vous détendre sur la péninsule de Samaná. Découvrez les possibilités de yoga et prévoyez une séance pendant votre séjour.',
  homeCta:'Découvrir le yoga à Las Terrenas',imageAlt:'Une professeure de yoga en rose assise sur un tapis face à des élèves allongés',cta:'Parler de yoga avec Cristian',
  teachersTitle:'Rencontrez vos professeures de yoga',teacherRole:'Professeure de yoga',teacherAlt:name=>`Séance de yoga avec ${name}`,
  localTitle:'Le yoga pendant votre séjour à Samaná',
  localText:'Las Terrenas est une ville côtière de la péninsule de Samaná, près de Playa Bonita et de Cosón. Faites une place au yoga entre vos journées à la plage, vos balades en ville et vos sessions de surf.',
  planningText:'Indiquez à Cristian vos dates, votre lieu de séjour, le nombre de participants et votre expérience du yoga. Il confirmera les options disponibles, le lieu et le tarif avant votre réservation.',
  coastLink:'Découvrir les spots de surf de Las Terrenas et Samaná',faqTitle:'Préparer votre cours de yoga',
  faqs:[
   ['Puis-je participer si je débute en yoga ?','Précisez à Cristian qu’il s’agit de votre premier cours. Il pourra vérifier les séances et la professeure qui vous conviennent avant votre réservation.'],
   ['Puis-je réserver un cours privé ou en groupe ?','Indiquez à Cristian si vous préférez une séance individuelle ou pratiquer avec d’autres personnes. Il confirmera les possibilités pour vos dates et votre groupe.'],
   ['Où ont lieu les cours de yoga ?','Précisez à Cristian dans quel quartier de Las Terrenas ou des environs vous séjournez. Il confirmera le lieu du cours et les détails du rendez-vous.'],
   ['Quels sont les horaires et les tarifs ?','Demandez à Cristian les horaires actuels, le tarif et ce qui est inclus. Les disponibilités sont confirmées directement pour organiser une séance pendant votre séjour.'],
  ],
  contactTitle:'Prenez le temps d’une séance de yoga.',contactText:'Un simple message à Cristian suffit pour commencer.',
  whatsapp:'Contacter sur WhatsApp',email:'Contacter par email',breadcrumb:'Accueil',
  message:'Bonjour Cristian, je m’intéresse au yoga à Las Terrenas.\nDates : \nNombre de personnes : \nLieu de séjour : \nExpérience du yoga : ',
 },
};
export const yogaWhatsApp=(locale:Locale)=>`https://wa.me/${school.phone}?text=${encodeURIComponent(yogaCopy[locale].message)}`;
export const yogaEmail=(locale:Locale)=>`mailto:${school.email}?subject=${encodeURIComponent(yogaCopy[locale].title)}&body=${encodeURIComponent(yogaCopy[locale].message)}`;
