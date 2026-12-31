import { initializeApp } from 'firebase-admin/app';
import { FieldValue, Timestamp, getFirestore } from 'firebase-admin/firestore';
import { setGlobalOptions } from 'firebase-functions';
import * as logger from 'firebase-functions/logger';
import { defineString } from 'firebase-functions/params';
import { HttpsError, onCall } from 'firebase-functions/https';
import { auth as googleAuth, calendar as calendarApi } from '@googleapis/calendar';
import { RULES, openSlots, parseBooking } from './slots.js';

initializeApp();
const db = getFirestore();
const LOCAL = process.env.FUNCTIONS_EMULATOR === 'true';

/** The calendar Kelsey shares with this project's service account. */
const CALENDAR_ID = defineString('CALENDAR_ID', { default: '' });
const MAX_UPCOMING_PER_EMAIL = 2;
const MAX_UPCOMING_TOTAL = 25;

setGlobalOptions({ region: 'us-west2', maxInstances: 5 });
const options = {
  enforceAppCheck: !LOCAL,
  cors: [/^https:\/\/(www\.)?kelseysinclaire\.com$/, /^https:\/\/kelsey-portfolio-667eb\.(web\.app|firebaseapp\.com)$/, /^http:\/\/localhost:\d+$/],
};

function getCalendar() {
  const calendarId = CALENDAR_ID.value();
  if (!calendarId) {
    if (LOCAL) return null;
    // Never offer times we cannot check.
    logger.error('CALENDAR_ID is not set');
    throw new HttpsError('failed-precondition', 'Scheduling is not set up yet.');
  }
  const auth = new googleAuth.GoogleAuth({ scopes: ['https://www.googleapis.com/auth/calendar'] });
  return { api: calendarApi({ version: 'v3', auth }), calendarId };
}

async function calendarBusy(cal, now) {
  if (!cal) return [];
  const { data } = await cal.api.freebusy.query({
    requestBody: {
      timeMin: now.toISOString(),
      timeMax: new Date(now.getTime() + (RULES.daysAhead + 2) * 86_400_000).toISOString(),
      items: [{ id: cal.calendarId }],
    },
  });
  const result = data.calendars?.[cal.calendarId];
  if (!result || result.errors?.length) throw new Error(`freebusy: ${JSON.stringify(result?.errors ?? 'no result')}`);
  return result.busy ?? [];
}

const upcoming = (now) => db.collection('bookings').where('start', '>', Timestamp.fromDate(now));
const asBusy = (snap) => snap.docs.map((d) => ({ start: d.get('start').toDate(), end: d.get('end').toDate() }));

export const availability = onCall(options, async () => {
  const now = new Date();
  try {
    const [busy, booked] = await Promise.all([calendarBusy(getCalendar(), now), upcoming(now).get()]);
    return { slots: openSlots(now, [...busy, ...asBusy(booked)]), minutes: RULES.minutes };
  } catch (err) {
    if (err instanceof HttpsError) throw err;
    logger.error('availability failed', err);
    throw new HttpsError('unavailable', 'Could not read the calendar.');
  }
});

export const book = onCall(options, async (request) => {
  const wanted = parseBooking(request.data);
  if (wanted.problem) throw new HttpsError('invalid-argument', wanted.problem);

  const now = new Date();
  const cal = getCalendar();
  let busy;
  try {
    busy = await calendarBusy(cal, now);
  } catch (err) {
    logger.error('calendar read failed', err);
    throw new HttpsError('unavailable', 'Could not read the calendar.');
  }

  const start = new Date(wanted.start);
  const end = new Date(start.getTime() + RULES.minutes * 60_000);
  const ref = db.collection('bookings').doc(String(start.getTime()));

  // Hold the time first. Reading inside the transaction stops two visitors taking the same one.
  await db.runTransaction(async (tx) => {
    const booked = await tx.get(upcoming(now));
    if (booked.docs.filter((d) => d.get('email') === wanted.email).length >= MAX_UPCOMING_PER_EMAIL) {
      throw new HttpsError('resource-exhausted', 'That email already has two meetings booked. Email Kelsey to change one.');
    }
    if (booked.size >= MAX_UPCOMING_TOTAL) {
      throw new HttpsError('resource-exhausted', 'Kelsey’s calendar is full right now. Email her instead.');
    }
    if (!openSlots(now, [...busy, ...asBusy(booked)]).includes(wanted.start)) {
      throw new HttpsError('already-exists', 'That time was just taken. Choose another.');
    }
    tx.create(ref, {
      start: Timestamp.fromDate(start), end: Timestamp.fromDate(end),
      name: wanted.name, email: wanted.email, topic: wanted.topic,
      status: 'held', createdAt: FieldValue.serverTimestamp(),
    });
  });

  try {
    if (cal) {
      const { data } = await cal.api.events.insert({
        calendarId: cal.calendarId,
        requestBody: {
          summary: `${wanted.name} (booked on kelseysinclaire.com)`,
          description: `Email: ${wanted.email}\n\nWhat they want to talk about:\n${wanted.topic || 'Not given'}\n\nSend them a call link before the meeting.`,
          start: { dateTime: start.toISOString(), timeZone: RULES.timeZone },
          end: { dateTime: end.toISOString(), timeZone: RULES.timeZone },
          reminders: { useDefault: false, overrides: [{ method: 'email', minutes: 720 }, { method: 'popup', minutes: 15 }] },
        },
      });
      await ref.update({ status: 'confirmed', eventId: data.id });
    } else {
      await ref.update({ status: 'confirmed' });
    }
  } catch (err) {
    logger.error('calendar write failed', err);
    await ref.delete();
    throw new HttpsError('unavailable', 'The meeting could not be added to the calendar.');
  }
  return { start: start.toISOString(), end: end.toISOString() };
});
