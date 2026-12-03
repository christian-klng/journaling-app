// Zeitplan der Abfragen. Alle Daten sind Kalendertage in deutscher Zeit als "YYYY-MM-DD",
// Zeitpunkte deutsche Uhrzeit als "YYYY-MM-DDTHH:MM". Beide lassen sich als Text vergleichen.
// Gerechnet wird in UTC, damit Sommer- und Winterzeit keine Tage verschieben.

const TIME_ZONE = "Europe/Berlin";

const toUtc = (date: string) => {
  const [y, m, d] = date.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
};
const fromUtc = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const DAY = 24 * 60 * 60 * 1000;

/** Heutiges Datum in deutscher Zeit. */
export function berlinDate(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

/** Jetzt in deutscher Zeit als "YYYY-MM-DDTHH:MM". */
export function berlinNow(now = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: TIME_ZONE,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(now)
      .map((p) => [p.type, p.value]),
  );
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
}

/** Zeitpunkt zu einer vollen Stunde, 24 ist das Ende des Tages und liegt nach 23:59. */
const moment = (date: string, hour: number) => `${date}T${String(hour).padStart(2, "0")}:00`;

export const addDays = (date: string, days: number) => fromUtc(toUtc(date) + days * DAY);

/** ISO-Wochentag, 1 = Montag … 7 = Sonntag. */
export const isoWeekday = (date: string) => ((new Date(toUtc(date)).getUTCDay() + 6) % 7) + 1;

export const mondayOf = (date: string) => addDays(date, 1 - isoWeekday(date));

/** Woche 1 ist die Woche, in die der Studienstart fällt. */
export const weekNumber = (weekStart: string, studyStart: string) =>
  Math.round((toUtc(weekStart) - toUtc(mondayOf(studyStart))) / (7 * DAY)) + 1;

export type SlotState = "upcoming" | "open" | "past";

export type Slot<Q> = {
  questionnaire: Q;
  weekStart: string;
  weekNumber: number;
  /** Erster und letzter Tag des Zeitfensters */
  from: string;
  to: string;
  /** Beginn und Ende (ausschließlich) als deutsche Uhrzeit, z. B. "2026-10-23T13:00" */
  start: string;
  end: string;
  state: SlotState;
};

type Schedulable = { opensOn: number; closesOn: number; opensHour: number; closesHour: number };

/**
 * Alle Termine einer Gruppe im Studienzeitraum bis einschließlich der aktuellen Woche, dazu die
 * Termine der aktuellen Woche, die erst noch kommen. Zeitfenster, die ganz vor dem Start oder
 * nach dem Ende liegen, zählen nicht.
 */
export function buildSlots<Q extends Schedulable>(input: {
  studyStart: string;
  studyEnd: string;
  /** Deutsche Uhrzeit, siehe berlinNow */
  now: string;
  questionnaires: Q[];
}): Slot<Q>[] {
  const { studyStart, studyEnd, now, questionnaires } = input;
  const today = now.slice(0, 10);
  const slots: Slot<Q>[] = [];
  const lastWeek = mondayOf(today < studyEnd ? today : studyEnd);

  for (let week = mondayOf(studyStart); week <= lastWeek; week = addDays(week, 7)) {
    for (const questionnaire of questionnaires) {
      const from = addDays(week, questionnaire.opensOn - 1);
      const to = addDays(week, questionnaire.closesOn - 1);
      if (to < studyStart || from > studyEnd) continue;
      const start = moment(from, questionnaire.opensHour);
      const end = moment(to, questionnaire.closesHour);
      slots.push({
        questionnaire,
        weekStart: week,
        weekNumber: weekNumber(week, studyStart),
        from,
        to,
        start,
        end,
        state: now < start ? "upcoming" : now >= end ? "past" : "open",
      });
    }
  }
  return slots;
}

/** Findet den Termin zu einer Abfrage und Woche, z. B. beim Start aus einem Link. */
export function findSlot<S extends Slot<Schedulable & { id: string }>>(
  slots: S[],
  questionnaireId: string,
  weekStart: string,
): S | null {
  return slots.find((s) => s.questionnaire.id === questionnaireId && s.weekStart === weekStart) ?? null;
}

const WEEKDAYS_SHORT = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];

/** "Mo 19.10." */
export function formatDay(date: string) {
  const [, month, day] = date.split("-");
  return `${WEEKDAYS_SHORT[isoWeekday(date) - 1]} ${day}.${month}.`;
}

const hourOf = (moment: string) => Number(moment.slice(11, 13));

/** Beginn eines Zeitfensters: "Fr 23.10." oder "Fr 23.10., 13 Uhr". */
export function formatStart(slot: Pick<Slot<unknown>, "from" | "start">) {
  const hour = hourOf(slot.start);
  return hour === 0 ? formatDay(slot.from) : `${formatDay(slot.from)}, ${hour} Uhr`;
}

/** Ende eines Zeitfensters: "Fr 23.10." (bis Tagesende) oder "Fr 23.10., 18 Uhr". */
export function formatEnd(slot: Pick<Slot<unknown>, "to" | "end">) {
  const hour = hourOf(slot.end);
  return hour === 24 ? formatDay(slot.to) : `${formatDay(slot.to)}, ${hour} Uhr`;
}

/** "Mo 19.10.–Mi 21.10.", "Fr 23.10., 13–18 Uhr" oder "Mo 19.10., 13 Uhr – Mi 21.10., 18 Uhr". */
export function formatRange(slot: Pick<Slot<unknown>, "from" | "to" | "start" | "end">) {
  const [opens, closes] = [hourOf(slot.start), hourOf(slot.end)];
  if (opens === 0 && closes === 24) {
    return slot.from === slot.to ? formatDay(slot.from) : `${formatDay(slot.from)}–${formatDay(slot.to)}`;
  }
  if (slot.from === slot.to) return `${formatDay(slot.from)}, ${opens}–${closes} Uhr`;
  return `${formatStart(slot)} – ${formatEnd(slot)}`;
}
