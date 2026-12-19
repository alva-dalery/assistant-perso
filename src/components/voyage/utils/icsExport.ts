export interface CalendarEventItem {
  uid: string;
  title: string;
  description: string;
  startDate: string; // YYYYMMDD or YYYYMMDDTHHMMSS
  endDate: string;
  allDay?: boolean;
  location?: string;
}

export const TRIP_CALENDAR_EVENTS: CalendarEventItem[] = [
  {
    uid: 'th-2026-tdac@voyage',
    title: 'Remplir le TDAC (Thailand Digital Arrival Card)',
    description:
      'Obligatoire et gratuit sur https://tdac.immigration.go.th (fenêtre de 72h avant l’arrivée le 9 déc.). Vol EY404, hôtel: 477/9-10 Rama IV Rd, Rongmuang, Pathumwan, Bangkok 10330.',
    startDate: '20261206T090000',
    endDate: '20261206T100000',
  },
  {
    uid: 'th-2026-checkin-etihad@voyage',
    title: 'Enregistrement en ligne Etihad (PNR X4V6BS)',
    description:
      'Ouverture du check-in en ligne à 08h45 (heure de Paris) pour EY036 et choix du siège gratuit.',
    startDate: '20261207T084500',
    endDate: '20261207T091500',
  },
  {
    uid: 'th-2026-flight-cdg@voyage',
    title: 'Vol Etihad EY036 : Paris CDG T1 → Abou Dhabi',
    description: 'PNR X4V6BS | Billet 607-9409212460.',
    startDate: '20261208T144500',
    endDate: '20261208T214000',
    location: 'Aéroport Paris-Charles de Gaulle Terminal 1',
  },
  {
    uid: 'th-2026-arrival-bkk@voyage',
    title: 'Arrivée Bangkok (EY404) & Check-in Happy Station Bangkok',
    description: 'Atterrissage 11h50 BKK. Check-in dès 14h00 (Agoda #728618583, caution 500 THB).',
    startDate: '20261209',
    endDate: '20261210',
    allDay: true,
    location: '477/9-10 Rama IV Rd, Rongmuang, Pathumwan, Bangkok 10330',
  },
  {
    uid: 'th-2026-checkout-bkk@voyage',
    title: 'Check-out Happy Station Bangkok (avant 12h00)',
    description: 'Fin de la réservation à Bangkok (caution 500 THB remboursée).',
    startDate: '20261213',
    endDate: '20261214',
    allDay: true,
  },
  {
    uid: 'th-2026-visa-ext-window@voyage',
    title: 'Fenêtre idéale pour extension de visa (+30 jours, 1 900 THB)',
    description:
      'Aller au bureau d’immigration (ex: IT Square Laksi à Bangkok) 7 à 14 jours avant le 7 janv. 2027 avec passeport, 2 photos, photocopies, TM.30 et 1 900 THB en espèces.',
    startDate: '20261224',
    endDate: '20261225',
    allDay: true,
  },
];

function escapeIcs(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
}

export function downloadTripCalendarIcs(): void {
  const nowStamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Voyage Thailande 2026//Carnet de Voyage//FR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
  ];

  for (const ev of TRIP_CALENDAR_EVENTS) {
    lines.push('BEGIN:VEVENT');
    lines.push(`UID:${ev.uid}`);
    lines.push(`DTSTAMP:${nowStamp}`);
    if (ev.allDay) {
      lines.push(`DTSTART;VALUE=DATE:${ev.startDate}`);
      lines.push(`DTEND;VALUE=DATE:${ev.endDate}`);
    } else {
      lines.push(`DTSTART:${ev.startDate}`);
      lines.push(`DTEND:${ev.endDate}`);
    }
    lines.push(`SUMMARY:${escapeIcs(ev.title)}`);
    lines.push(`DESCRIPTION:${escapeIcs(ev.description)}`);
    if (ev.location) {
      lines.push(`LOCATION:${escapeIcs(ev.location)}`);
    }
    lines.push('END:VEVENT');
  }

  lines.push('END:VCALENDAR');
  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'thailande-2026-rappels.ics';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
