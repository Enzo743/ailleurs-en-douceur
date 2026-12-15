import 'server-only';
import type { calendar_v3 } from 'googleapis';
import { google } from 'googleapis';

// Type pour les tokens OAuth2 stockés en session ou base de données
interface GoogleTokens {
  access_token: string;
  refresh_token: string;
  expiry_date: number;
}

// Configuration de l'OAuth2 Client
const getOAuth2Client = () => {
  return new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI
  );
};

// Configuration pour Service Account (alternative pour production)
const getServiceAccountAuth = () => {
  if (!process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL || !process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY) {
    return null;
  }

  return new google.auth.JWT({
    email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
    key: process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY.replace(/\\n/g, '\n'),
    scopes: ['https://www.googleapis.com/auth/calendar'],
    subject: process.env.GOOGLE_SERVICE_ACCOUNT_SUBJECT
  });
};

/**
 * Récupère un client authentifié Google Calendar
 * Priorité : Service Account > OAuth2 avec tokens stockés
 */
const getCalendarClient = async (tokens?: GoogleTokens) => {  // Essayer Service Account d'abord (meilleur pour server-side)
  const serviceAuth = getServiceAccountAuth();
  if (serviceAuth) {
    return google.calendar({ version: 'v3', auth: serviceAuth });
  }

  // Sinon, utiliser OAuth2
  const oauth2Client = getOAuth2Client();
  
  if (tokens) {
    oauth2Client.setCredentials(tokens);
  }
  
  return google.calendar({ version: 'v3', auth: oauth2Client });
};

/**
 * Convertit une valeur date/heure pour l'API Google Calendar.
 *
 * - `Date` (instant absolu) -> ISO 8601 avec offset (ex: "...Z")
 * - string "wall time" sans offset ("YYYY-MM-DDTHH:MM[:SS]") -> renvoyée telle quelle
 *   (les secondes sont ajoutées si absentes). Combinée à `timeZone: 'Europe/Paris'`,
 *   Google calcule lui-même l'offset CET (hiver) ou CEST (été) selon la date :
 *   l'événement tombe à l'heure locale choisie, indépendamment du fuseau du serveur.
 * - string avec offset explicite (Z ou ±HH:MM) -> renvoyée telle quelle.
 */
const toGoogleDateTime = (value: Date | string): string => {
  if (value instanceof Date) return value.toISOString();
  const str = value.trim();
  const hasOffset = /[zZ]$|[+-]\d{2}:?\d{2}$/.test(str);
  if (!hasOffset && str.length === 16) return `${str}:00`;
  return str;
};

/**
 * Crée un événement Google Calendar avec Google Meet
 */
export interface CreateMeetEventParams {
  summary: string;
  description?: string;
  startDateTime: Date | string;
  endDateTime: Date | string;
  attendeeEmail: string;
  attendeeName?: string;
  createMeetLink?: boolean; // Par défaut true
}

export interface MeetEventResult {
  eventId: string;
  meetLink: string;
  htmlLink: string;
  calendarEvent: calendar_v3.Schema$Event;
}

export const createMeetEvent = async (
  params: CreateMeetEventParams,
  tokens?: GoogleTokens
): Promise<MeetEventResult> => {
  const calendar = await getCalendarClient(tokens);
  const calendarId = process.env.GOOGLE_CALENDAR_ID || 'primary';

  const startDateTime = toGoogleDateTime(params.startDateTime);
  const endDateTime = toGoogleDateTime(params.endDateTime);

  const attendees = [
    { email: params.attendeeEmail, displayName: params.attendeeName },
  ];

  // Construire l'objet eventRequest en fonction de la préférence
  const eventRequest: calendar_v3.Schema$Event = {
    summary: params.summary,
    description: params.description || '',
    start: { dateTime: startDateTime, timeZone: 'Europe/Paris' },
    end: { dateTime: endDateTime, timeZone: 'Europe/Paris' },
    attendees: attendees.map(a => ({ email: a.email, displayName: a.displayName })),
    reminders: {
      useDefault: true,
    },
  };

  // Ajouter conferenceData uniquement si on veut un lien Meet
  const shouldCreateMeetLink = params.createMeetLink !== false; // true par défaut
  if (shouldCreateMeetLink) {
    eventRequest.conferenceData = {
      createRequest: {
        conferenceSolutionKey: { type: 'hangoutsMeet' },
        requestId: `meet-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`,
      },
    };
  }

  try {
    const response = await calendar.events.insert({
      calendarId,
      requestBody: eventRequest,
      conferenceDataVersion: shouldCreateMeetLink ? 1 : undefined,
    });

    const event = response.data;

    // Si on a demandé un lien Meet mais qu'il n'est pas créé, on lance une erreur
    if (shouldCreateMeetLink && !event.hangoutLink) {
      throw new Error('No Meet link created');
    }

    return {
      eventId: event.id!,
      meetLink: event.hangoutLink || '',
      htmlLink: event.htmlLink || '',
      calendarEvent: event,
    };
  } catch (error) {
    console.error('Error creating Google Calendar event:', error);
    throw new Error(`Failed to create Google Calendar event: ${(error as Error).message}`);
  }
};

/**
 * Crée un événement Google Calendar SANS Google Meet
 */
export interface CreateCalendarEventParams {
  summary: string;
  description?: string;
  startDateTime: Date | string;
  endDateTime: Date | string;
  attendeeEmail: string;
  attendeeName?: string;
}

export interface CalendarEventResult {
  eventId: string;
  meetLink: string;
  htmlLink: string;
  calendarEvent: calendar_v3.Schema$Event;
}

export const createCalendarEvent = async (
  params: CreateCalendarEventParams,
  tokens?: GoogleTokens
): Promise<CalendarEventResult> => {
  const calendar = await getCalendarClient(tokens);
  const calendarId = process.env.GOOGLE_CALENDAR_ID || 'primary';

  const startDateTime = toGoogleDateTime(params.startDateTime);
  const endDateTime = toGoogleDateTime(params.endDateTime);

  const attendees = [
    { email: params.attendeeEmail, displayName: params.attendeeName },
  ];

  // Créer un événement SANS conferenceData pour éviter le lien Meet
  const eventRequest = {
    summary: params.summary,
    description: params.description || '',
    start: { dateTime: startDateTime, timeZone: 'Europe/Paris' },
    end: { dateTime: endDateTime, timeZone: 'Europe/Paris' },
    attendees: attendees.map(a => ({ email: a.email, displayName: a.displayName })),
    reminders: {
      useDefault: true,
    },
  };

  try {
    const response = await calendar.events.insert({
      calendarId,
      requestBody: eventRequest,
      conferenceDataVersion: 0, // Désactiver explicitement la création de lien Meet
    });

    const event = response.data;

    return {
      eventId: event.id!,
      meetLink: '', // Pas de lien Meet
      htmlLink: event.htmlLink || '',
      calendarEvent: event,
    };
  } catch (error) {
    console.error('Error creating Google Calendar event:', error);
    throw new Error(`Failed to create Google Calendar event: ${(error as Error).message}`);
  }
};

/**
 * Annule un événement Google Calendar
 */
export const cancelCalendarEvent = async (eventId: string, tokens?: GoogleTokens): Promise<void> => {
  const calendar = await getCalendarClient(tokens);
  const calendarId = process.env.GOOGLE_CALENDAR_ID || 'primary';

  try {
    await calendar.events.delete({
      calendarId,
      eventId,
    });
  } catch (error) {
    console.error('Error canceling Google Calendar event:', error);
    throw new Error(`Failed to cancel Google Calendar event: ${(error as Error).message}`);
  }
};


