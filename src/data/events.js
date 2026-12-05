export const conference = {
  edition: 'Edizione 2027',
  dateLabel: '17 – 19 marzo 2027',
  startDate: '2027-03-17T09:00:00',
  endDate: '2027-03-19T18:00:00',
  venue: 'Campus scolastico · Via delle Idee 1',
  hashtag: '#InnovationWeek2027',
};

export const days = [
  { id: 'day1', short: 'Mer', label: 'Mercoledì 17', full: 'Mercoledì 17 marzo' },
  { id: 'day2', short: 'Gio', label: 'Giovedì 18', full: 'Giovedì 18 marzo' },
  { id: 'day3', short: 'Ven', label: 'Venerdì 19', full: 'Venerdì 19 marzo' },
];

export const events = [
  {
    id: 'keynote-apertura',
    day: 'day1',
    start: '09:00',
    end: '10:00',
    title: 'Keynote: il futuro è già qui',
    speaker: 'Sofia Rinaldi',
    room: 'Aula Magna',
    category: 'Keynote',
    featured: true,
    description:
      'Un viaggio tra intelligenza artificiale, realtà aumentata e nuovi modi di imparare. La giornata si apre con uno sguardo concreto alle tecnologie che cambieranno il prossimo decennio.',
  },
  {
    id: 'lab-react-native',
    day: 'day1',
    start: '10:30',
    end: '12:00',
    title: 'Laboratorio: prototipi con React Native',
    speaker: 'Marco Bellini',
    room: 'Lab 2',
    category: 'Laboratorio',
    featured: true,
    description:
      'Da zero a un prototipo funzionante: componenti, stato e layout. Un solo progetto per Android, iPhone e web, esattamente come questa app.',
  },
  {
    id: 'design-ovunque',
    day: 'day1',
    start: '14:00',
    end: '15:30',
    title: 'Design che funziona ovunque',
    speaker: 'Elena Conti',
    room: 'Aula 4',
    category: 'Talk',
    featured: false,
    description:
      'Spaziature, tipografia e accessibilità: le regole pratiche per un’interfaccia leggibile su uno schermo da 5 pollici e su un monitor da 27.',
  },
  {
    id: 'ai-etica',
    day: 'day2',
    start: '09:30',
    end: '11:00',
    title: 'Intelligenza artificiale, etica e prodotti',
    speaker: 'Davide Ferri',
    room: 'Aula Magna',
    category: 'Talk',
    featured: true,
    description:
      'Cosa significa progettare un prodotto con l’IA senza perdere di vista le persone? Casi reali, dilemmi e domande da portarsi a casa.',
  },
  {
    id: 'startup-48h',
    day: 'day2',
    start: '11:30',
    end: '13:00',
    title: 'Startup in 48 ore',
    speaker: 'Chiara Moretti',
    room: 'Sala Riunioni',
    category: 'Workshop',
    featured: false,
    description:
      'Dal problema all’idea, dall’idea al pitch. Un workshop pratico per trasformare un’intuizione in una proposta che si capisce in trenta secondi.',
  },
  {
    id: 'demo-day',
    day: 'day2',
    start: '15:00',
    end: '16:30',
    title: 'Demo day: i progetti degli studenti',
    speaker: 'Studenti',
    room: 'Atrio',
    category: 'Showcase',
    featured: true,
    description:
      'Le idee nate durante l’anno salgono sul palco. Presentazioni brevi, prototipi veri e domande dal pubblico. Il momento più atteso della settimana.',
  },
  {
    id: 'accessibilita',
    day: 'day3',
    start: '09:00',
    end: '10:30',
    title: 'Accessibilità: progettare per tutti',
    speaker: 'Luca Greco',
    room: 'Aula 3',
    category: 'Workshop',
    featured: false,
    description:
      'Contrasti, etichette, navigazione da tastiera e test con persone reali. L’accessibilità non è un extra: è parte del prodotto.',
  },
  {
    id: 'dal-prototipo',
    day: 'day3',
    start: '11:00',
    end: '12:30',
    title: 'Dal prototipo al rilascio',
    speaker: 'Anna Villa',
    room: 'Lab 1',
    category: 'Laboratorio',
    featured: false,
    description:
      'Build, firma, store e aggiornamenti. Cosa serve davvero per mettere in mano alle persone l’app che hai costruito.',
  },
  {
    id: 'premiazione',
    day: 'day3',
    start: '14:30',
    end: '16:00',
    title: 'Chiusura e premiazione',
    speaker: 'Staff',
    room: 'Aula Magna',
    category: 'Keynote',
    featured: false,
    description:
      'Un bilancio dei tre giorni, i ringraziamenti e i premi ai progetti più interessanti. Poi tutti a casa, con qualche idea in più.',
  },
];

export const featuredEvents = events.filter((event) => event.featured);

export function getDayById(dayId) {
  return days.find((day) => day.id === dayId) ?? days[0];
}

export function getEventById(eventId) {
  return events.find((event) => event.id === eventId);
}
