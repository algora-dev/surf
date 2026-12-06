import type {Locale} from './content';

// Owner-confirmed rules from Cristian's completed questionnaire and the approved
// service policies. Public pages and approved assistant answers share this copy.
// Prices, actual stock, ocean conditions and bookings still require Cristian.
type BusinessFacts = {
  lessonDuration: string;
  lesson: string;
  lessonInclusions: string;
  lessonPrice: string;
  location: string;
  swimming: string;
  children: string;
  bring: string;
  languages: string;
  season: string;
  weatherCancellation: string;
  advanceNotice: string;
  rental: string;
  rentalShort: string;
  rentalMinimum: string;
  purchase: string;
  customBoards: string;
  repairs: string;
};

export const businessFacts = {
  en: {
    lessonDuration: '2 hours',
    lesson: 'A normal surf lesson lasts 2 hours, unless you arrange a different duration directly with Cristian.',
    lessonInclusions: 'Lessons include a surfboard, rash guard and instructor.',
    lessonPrice: 'A standard lesson lasts 2 hours. Cristian confirms the quote for your group, private or shared format, and location. Different durations can be arranged directly with him.',
    location: 'Península is based around Playa Bonita and Cosón in Las Terrenas. Cristian chooses a suitable spot across the Samaná Peninsula for your level, group and the ocean conditions. Rental pickup is normally in Playa Bonita.',
    swimming: 'You need to be able to swim to take a surf lesson.',
    children: 'Children can take lessons from age 5 if they can swim. Cristian checks that the conditions and lesson are suitable for them.',
    bring: 'Bring sunscreen, a towel and plenty of water.',
    languages: 'Lessons are taught in English and Spanish. The website and enquiry assistant also support French; French-speaking instruction is not confirmed.',
    season: 'October to March is normally the most consistent period for surfing around Las Terrenas. Cristian describes a broader October-to-late-May season at Playa Bonita and Cosón. Beginner sessions can be possible at other times when conditions suit, but June, July and August can be flat. Check the forecast with Cristian.',
    weatherCancellation: 'If the school cancels a lesson because the sea conditions are unsuitable, it can be rescheduled. If rescheduling is not possible, the lesson is refunded in full. Ask Cristian about other cancellation situations.',
    advanceNotice: 'Contact Cristian about a week ahead when possible, so he can check the forecast and help choose a day. This is a recommendation, not a minimum booking notice.',
    rental: 'Cristian has a wide range of new, high-quality boards for all levels: soft tops, hard tops, longboards and shortboards. Rentals start at 1 hour, with hourly, half-day, full-day and longer-term options. Normal pickup is in Playa Bonita. Contact Cristian for availability, pricing and longer rentals.',
    rentalShort: 'Minimum rental: 1 hour. Rent by the hour, half day, full day or discuss longer rentals with Cristian. Normal pickup is in Playa Bonita.',
    rentalMinimum: 'The minimum board rental is 1 hour. Choose 1 hour or longer; your other enquiry details are kept.',
    purchase: 'Cristian sells a variety of surfboards and brands, specialising in Milano surfboards, which he distributes in the Dominican Republic. Ask him what is currently in stock or discuss having a board made to suit you. Cristian confirms prices, specifications and lead times.',
    customBoards: 'For a custom board, discuss your requirements with Cristian so he can work with the shaper. Custom orders normally require a 50% deposit and take about one month. Cristian confirms the quote and delivery estimate before you order. These are custom-board terms; ask Cristian about payment terms for lessons or rentals.',
    repairs: 'Cristian also offers surfboard repairs. Tell him about the damage so he can discuss the options, timing and price.'
  },
  es: {
    lessonDuration: '2 horas',
    lesson: 'Una clase de surf normalmente dura 2 horas, salvo que acuerdes otra duración directamente con Cristian.',
    lessonInclusions: 'Las clases incluyen tabla de surf, licra e instructor.',
    lessonPrice: 'Una clase normal dura 2 horas. Cristian confirma el precio según el grupo, el formato privado o compartido y el lugar. Puedes acordar otra duración directamente con él.',
    location: 'Península tiene su base en Playa Bonita y Cosón, en Las Terrenas. Cristian elige un lugar adecuado en la península de Samaná según el nivel, el grupo y las condiciones del mar. La recogida de tablas de alquiler suele ser en Playa Bonita.',
    swimming: 'Es necesario saber nadar para tomar una clase de surf.',
    children: 'Los niños pueden tomar clases a partir de los 5 años si saben nadar. Cristian comprueba que las condiciones y la clase sean adecuadas para ellos.',
    bring: 'Trae protector solar, una toalla y suficiente agua.',
    languages: 'Las clases se imparten en español e inglés. La web y el asistente también funcionan en francés; no se han confirmado clases impartidas en francés.',
    season: 'De octubre a marzo suele haber más constancia de olas en Las Terrenas. Cristian describe una temporada más amplia, de octubre a finales de mayo, en Playa Bonita y Cosón. Puede haber clases para principiantes en otros meses si el mar lo permite, pero junio, julio y agosto pueden tener días sin olas. Consulta el pronóstico con Cristian.',
    weatherCancellation: 'Si la escuela cancela una clase porque el mar no está en condiciones adecuadas, se puede cambiar de fecha. Si no es posible reprogramarla, se devuelve el importe completo de la clase. Consulta con Cristian otras situaciones de cancelación.',
    advanceNotice: 'Si puedes, contacta con Cristian aproximadamente una semana antes para revisar el pronóstico y elegir el día. Es una recomendación, no un plazo mínimo para reservar.',
    rental: 'Cristian tiene una amplia variedad de tablas nuevas de alta calidad para todos los niveles: soft tops, tablas rígidas, longboards y shortboards. El alquiler mínimo es de 1 hora; puedes alquilar por hora, medio día, día completo o por más tiempo. La recogida habitual es en Playa Bonita. Consulta con Cristian la disponibilidad, el precio y los alquileres largos.',
    rentalShort: 'Alquiler mínimo: 1 hora. Alquila por hora, medio día, día completo o acuerda un alquiler más largo con Cristian. La recogida habitual es en Playa Bonita.',
    rentalMinimum: 'El alquiler mínimo de una tabla es de 1 hora. Elige 1 hora o más; conservamos los demás datos de tu consulta.',
    purchase: 'Cristian vende tablas de surf de varios tipos y marcas, con especialidad en tablas Milano, que distribuye en República Dominicana. Consulta qué tiene disponible o habla con él para encargar una tabla a medida. Cristian confirma precios, características y plazos.',
    customBoards: 'Para una tabla a medida, habla con Cristian sobre lo que buscas para que pueda coordinar con el shaper. Los encargos normalmente requieren un depósito del 50% y tardan aproximadamente un mes. Cristian confirma el precio y el plazo estimado antes del pedido. Estas condiciones son para tablas a medida; consulta con Cristian las condiciones de pago de clases y alquileres.',
    repairs: 'Cristian también ofrece reparación de tablas de surf. Cuéntale qué daño tiene la tabla para consultar las opciones, el plazo y el precio.'
  },
  fr: {
    lessonDuration: '2 heures',
    lesson: 'Un cours de surf dure normalement 2 heures, sauf autre durée convenue directement avec Cristian.',
    lessonInclusions: 'Les cours comprennent une planche de surf, un lycra et un moniteur.',
    lessonPrice: 'Un cours normal dure 2 heures. Cristian confirme le tarif selon le groupe, la formule privée ou collective et le lieu. Une autre durée peut être convenue directement avec lui.',
    location: 'Península est basée autour de Playa Bonita et Cosón, à Las Terrenas. Cristian choisit un spot adapté dans la péninsule de Samaná selon votre niveau, le groupe et les conditions de mer. Le retrait des planches de location se fait normalement à Playa Bonita.',
    swimming: 'Il faut savoir nager pour prendre un cours de surf.',
    children: 'Les enfants peuvent prendre des cours à partir de 5 ans s’ils savent nager. Cristian vérifie que les conditions et le cours leur conviennent.',
    bring: 'Apportez de la crème solaire, une serviette et suffisamment d’eau.',
    languages: 'Les cours sont dispensés en anglais et en espagnol. Le site et l’assistant fonctionnent aussi en français ; des cours dispensés en français ne sont pas confirmés.',
    season: 'D’octobre à mars, les vagues sont généralement les plus régulières autour de Las Terrenas. Cristian décrit une saison plus large, d’octobre à fin mai, à Playa Bonita et Cosón. Des cours débutants restent possibles à d’autres périodes si les conditions conviennent, mais juin, juillet et août peuvent être sans vagues. Vérifiez les prévisions avec Cristian.',
    weatherCancellation: 'Si l’école annule un cours parce que les conditions de mer ne conviennent pas, le cours peut être reporté. Si aucun report n’est possible, il est intégralement remboursé. Demandez à Cristian pour les autres situations d’annulation.',
    advanceNotice: 'Contactez Cristian environ une semaine à l’avance si possible, pour vérifier les prévisions et choisir un jour. C’est une recommandation, pas un délai minimum de réservation.',
    rental: 'Cristian propose un large choix de planches neuves de qualité pour tous les niveaux : planches en mousse, planches rigides, longboards et shortboards. La location commence à 1 heure, à l’heure, à la demi-journée, à la journée ou pour une période plus longue. Le retrait se fait normalement à Playa Bonita. Contactez Cristian pour les disponibilités, tarifs et locations longue durée.',
    rentalShort: 'Location minimum : 1 heure. Location à l’heure, à la demi-journée, à la journée ou plus longtemps sur accord avec Cristian. Retrait habituel à Playa Bonita.',
    rentalMinimum: 'La location minimum d’une planche est de 1 heure. Choisissez 1 heure ou plus ; les autres informations de votre demande sont conservées.',
    purchase: 'Cristian vend des planches de surf de différents types et marques, avec une spécialisation dans les planches Milano, qu’il distribue en République dominicaine. Demandez-lui ce qui est en stock ou discutez de la fabrication d’une planche sur mesure. Cristian confirme les prix, caractéristiques et délais.',
    customBoards: 'Pour une planche sur mesure, discutez de vos besoins avec Cristian afin qu’il puisse travailler avec le shaper. Les commandes demandent normalement un acompte de 50% et environ un mois de fabrication/livraison. Cristian confirme le devis et le délai estimé avant la commande. Ces conditions concernent les planches sur mesure ; demandez à Cristian les modalités de paiement des cours et des locations.',
    repairs: 'Cristian propose aussi la réparation de planches de surf. Décrivez les dégâts pour discuter des solutions, du délai et du prix.'
  }
} as const satisfies Record<Locale, BusinessFacts>;
