import {
  getFrequencyFromNote,
  getNearestSwaraInOctave,
  getNoteFromFrequency,
  getRecommendedShruti,
} from "./swara";

test("converts note names and frequencies", () => {
  expect(Math.round(getFrequencyFromNote("A4"))).toBe(440);
  expect(getNoteFromFrequency(440)).toBe("A4");
});

test("maps a shruti-relative pitch to swara", () => {
  const sa = getFrequencyFromNote("C4");
  const pa = sa * Math.pow(2, 702 / 1200);

  expect(getNearestSwaraInOctave(pa, sa).swara).toBe("Pa");
});

test("recommends a shruti from a vocal range", () => {
  expect(getRecommendedShruti(130, 520)).toBeTruthy();
});
