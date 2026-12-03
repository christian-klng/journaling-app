import { describe, expect, it } from "vitest";
import {
  addDays,
  berlinDate,
  berlinNow,
  buildSlots,
  formatEnd,
  formatRange,
  formatStart,
  isoWeekday,
  mondayOf,
  weekNumber,
} from "@/lib/study/schedule";

const allDay = { opensHour: 0, closesHour: 24 };
const checkIn = { id: "in", opensOn: 1, closesOn: 3, ...allDay };
const checkOut = { id: "out", opensOn: 5, closesOn: 7, ...allDay };

describe("Kalendertage", () => {
  it("nimmt das Datum in deutscher Zeit", () => {
    // 23:30 UTC ist in Berlin schon der nächste Tag
    expect(berlinDate(new Date("2026-10-18T23:30:00Z"))).toBe("2026-10-19");
    expect(berlinDate(new Date("2026-10-18T21:30:00Z"))).toBe("2026-10-18");
  });

  it("nimmt die Uhrzeit in deutscher Zeit, auch über die Zeitumstellung", () => {
    // Sommerzeit: UTC+2
    expect(berlinNow(new Date("2026-10-23T11:05:00Z"))).toBe("2026-10-23T13:05");
    // Winterzeit: UTC+1
    expect(berlinNow(new Date("2026-10-30T12:05:00Z"))).toBe("2026-10-30T13:05");
    expect(berlinNow(new Date("2026-10-18T22:30:00Z"))).toBe("2026-10-19T00:30");
  });

  it("rechnet über die Zeitumstellung hinweg ohne Versatz", () => {
    // In der Nacht zum 25.10.2026 endet die Sommerzeit
    expect(addDays("2026-10-24", 1)).toBe("2026-10-25");
    expect(addDays("2026-10-19", 7)).toBe("2026-10-26");
    expect(mondayOf("2026-10-25")).toBe("2026-10-19");
  });

  it("kennt Wochentage und Wochennummern", () => {
    expect(isoWeekday("2026-10-19")).toBe(1);
    expect(isoWeekday("2026-10-25")).toBe(7);
    expect(weekNumber("2026-10-19", "2026-10-21")).toBe(1);
    expect(weekNumber("2026-11-02", "2026-10-21")).toBe(3);
  });

  it("formatiert Zeitfenster", () => {
    const slot = (from: string, to: string, start = "00", end = "24") => ({
      from,
      to,
      start: `${from}T${start}:00`,
      end: `${to}T${end}:00`,
    });
    expect(formatRange(slot("2026-10-19", "2026-10-21"))).toBe("Mo 19.10.–Mi 21.10.");
    expect(formatRange(slot("2026-10-23", "2026-10-23"))).toBe("Fr 23.10.");
    expect(formatRange(slot("2026-10-23", "2026-10-23", "13", "18"))).toBe("Fr 23.10., 13–18 Uhr");
    expect(formatRange(slot("2026-10-19", "2026-10-21", "13"))).toBe("Mo 19.10., 13 Uhr – Mi 21.10.");
    expect(formatStart(slot("2026-10-23", "2026-10-23", "13"))).toBe("Fr 23.10., 13 Uhr");
    expect(formatStart(slot("2026-10-23", "2026-10-23"))).toBe("Fr 23.10.");
    expect(formatEnd(slot("2026-10-23", "2026-10-23", "00", "18"))).toBe("Fr 23.10., 18 Uhr");
    expect(formatEnd(slot("2026-10-23", "2026-10-23"))).toBe("Fr 23.10.");
  });
});

describe("Termine", () => {
  const base = { studyStart: "2026-10-19", studyEnd: "2026-12-20", questionnaires: [checkIn, checkOut] };

  it("gibt vor dem Start nichts aus", () => {
    expect(buildSlots({ ...base, now: "2026-10-12T12:00" })).toEqual([]);
  });

  it("unterscheidet offen, kommend und vorbei", () => {
    // Dienstag der zweiten Woche
    const slots = buildSlots({ ...base, now: "2026-10-27T12:00" });
    expect(slots.map((s) => `${s.weekNumber}:${s.questionnaire.id}:${s.state}`)).toEqual([
      "1:in:past",
      "1:out:past",
      "2:in:open",
      "2:out:upcoming",
    ]);
    expect(slots[2]).toMatchObject({ from: "2026-10-26", to: "2026-10-28", start: "2026-10-26T00:00", end: "2026-10-28T24:00" });
  });

  it("zählt den letzten Tag des Zeitfensters noch mit", () => {
    const [slot] = buildSlots({ ...base, now: "2026-10-21T23:59", questionnaires: [checkIn] });
    expect(slot.state).toBe("open");
  });

  it("lässt Zeitfenster vor dem Start und nach dem Ende weg", () => {
    // Start an einem Donnerstag: der Check-In der ersten Woche ist schon vorbei
    const slots = buildSlots({ ...base, studyStart: "2026-10-22", now: "2026-10-23T12:00" });
    expect(slots.map((s) => s.questionnaire.id)).toEqual(["out"]);

    // Ende an einem Mittwoch: der letzte Check-Out fällt weg
    const end = buildSlots({ ...base, studyEnd: "2026-10-28", now: "2026-11-30T12:00" });
    expect(end.map((s) => `${s.weekNumber}:${s.questionnaire.id}`)).toEqual(["1:in", "1:out", "2:in"]);
    expect(end.every((s) => s.state === "past")).toBe(true);
  });

  it("öffnet und schließt zur vollen Stunde", () => {
    // Freitag 23.10. von 13 bis 18 Uhr
    const friday = { id: "fr", opensOn: 5, closesOn: 5, opensHour: 13, closesHour: 18 };
    const state = (now: string) => buildSlots({ ...base, now, questionnaires: [friday] }).at(-1)?.state;
    expect(state("2026-10-23T12:59")).toBe("upcoming");
    expect(state("2026-10-23T13:00")).toBe("open");
    expect(state("2026-10-23T17:59")).toBe("open");
    expect(state("2026-10-23T18:00")).toBe("past");
  });

  it("gilt bis 24 Uhr bis zum Ende des letzten Tages", () => {
    const fromOne = { id: "x", opensOn: 1, closesOn: 3, opensHour: 13, closesHour: 24 };
    const state = (now: string) => buildSlots({ ...base, now, questionnaires: [fromOne] }).at(-1)?.state;
    expect(state("2026-10-26T12:00")).toBe("upcoming");
    expect(state("2026-10-28T23:59")).toBe("open");
    expect(state("2026-10-29T00:00")).toBe("past");
  });
});
