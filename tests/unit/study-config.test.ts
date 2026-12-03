import { describe, expect, it } from "vitest";
import {
  formatWindow,
  LetterSchema,
  parseStudyFile,
  QuestionnaireSchema,
  STUDY_FILE_FORMAT,
  StudyPeriodSchema,
} from "@/lib/study/config";

const file = (groups: unknown[], extra: Record<string, unknown> = {}) =>
  JSON.stringify({ format: STUDY_FILE_FORMAT, version: 1, groups, ...extra });

describe("Zeitfenster", () => {
  const win = (opensOn: number, closesOn: number, opensHour = 0, closesHour = 24) => ({ opensOn, closesOn, opensHour, closesHour });

  it("kürzt Wochentage ab", () => {
    expect(formatWindow(win(1, 3))).toBe("Mo–Mi");
    expect(formatWindow(win(5, 5))).toBe("Fr");
    expect(formatWindow(win(1, 7))).toBe("jeden Tag");
  });

  it("nennt Uhrzeiten, wenn es nicht der ganze Tag ist", () => {
    expect(formatWindow(win(5, 5, 13))).toBe("Fr 13–24 Uhr");
    expect(formatWindow(win(5, 5, 13, 18))).toBe("Fr 13–18 Uhr");
    expect(formatWindow(win(1, 3, 13, 18))).toBe("Mo 13 Uhr – Mi 18 Uhr");
    expect(formatWindow(win(1, 7, 8))).toBe("Mo 8 Uhr – So 24 Uhr");
  });

  it("muss am selben oder einem späteren Tag enden", () => {
    const base = { name: "Check-Out", intro: "" };
    expect(QuestionnaireSchema.safeParse({ ...base, opensOn: "5", closesOn: "7" }).success).toBe(true);
    expect(QuestionnaireSchema.safeParse({ ...base, opensOn: "5", closesOn: "1" }).success).toBe(false);
    expect(QuestionnaireSchema.safeParse({ ...base, opensOn: "0", closesOn: "1" }).success).toBe(false);
  });

  it("muss am selben Tag nach der Anfangsstunde enden", () => {
    const base = { name: "Check-Out", intro: "", opensOn: "5", closesOn: "5" };
    expect(QuestionnaireSchema.parse(base)).toMatchObject({ opensHour: 0, closesHour: 24 });
    expect(QuestionnaireSchema.safeParse({ ...base, opensHour: "13", closesHour: "18" }).success).toBe(true);
    expect(QuestionnaireSchema.safeParse({ ...base, opensHour: "13", closesHour: "13" }).success).toBe(false);
    expect(QuestionnaireSchema.safeParse({ ...base, closesOn: "6", opensHour: "13", closesHour: "8" }).success).toBe(true);
    expect(QuestionnaireSchema.safeParse({ ...base, opensHour: "24" }).success).toBe(false);
    expect(QuestionnaireSchema.safeParse({ ...base, closesHour: "0" }).success).toBe(false);
  });
});

describe("Gruppen und Studienzeitraum", () => {
  it("erlaubt genau einen Buchstaben und macht ihn groß", () => {
    expect(LetterSchema.parse(" a ")).toBe("A");
    expect(LetterSchema.safeParse("AB").success).toBe(false);
    expect(LetterSchema.safeParse("1").success).toBe(false);
  });

  it("verlangt ein Ende nach dem Start", () => {
    expect(StudyPeriodSchema.safeParse({ start: "2026-10-19", end: "2027-01-31" }).success).toBe(true);
    expect(StudyPeriodSchema.safeParse({ start: "2026-10-19", end: "2026-10-01" }).success).toBe(false);
  });
});

describe("Importdatei", () => {
  it("liest eine gültige Datei und ergänzt Standardwerte", () => {
    const result = parseStudyFile(
      file([
        {
          letter: "a",
          questionnaires: [
            {
              name: "Check-In",
              opensOn: 1,
              closesOn: 3,
              items: [{ type: "smiley", text: "Wie startest du in die Woche?" }],
            },
          ],
        },
      ]),
    );
    expect("data" in result && result.data.groups[0]).toMatchObject({
      letter: "A",
      label: "",
      questionnaires: [{ intro: "", items: [{ required: true, minLabel: "", maxLabel: "" }] }],
    });
  });

  it("meldet kaputtes JSON und falsche Formate verständlich", () => {
    expect(parseStudyFile("{")).toEqual({ error: "Die Datei ist kein gültiges JSON." });
    expect(parseStudyFile(JSON.stringify({ format: "anders", version: 1, groups: [] }))).toHaveProperty("error");
    const unknownType = parseStudyFile(
      file([{ letter: "A", questionnaires: [{ name: "X", opensOn: 1, closesOn: 1, items: [{ type: "video", text: "?" }] }] }]),
    );
    expect("error" in unknownType && unknownType.error).toContain("groups.0.questionnaires.0.items.0.type");
  });

  it("lehnt doppelte Buchstaben ab", () => {
    const result = parseStudyFile(file([{ letter: "A", questionnaires: [] }, { letter: "a", questionnaires: [] }]));
    expect(result).toHaveProperty("error");
  });
});
