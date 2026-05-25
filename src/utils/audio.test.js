import {
  getStableValue,
  groupMelodyPhrases,
  isUsablePitch,
  smoothMelodyPoints,
  smoothPitchHistory,
} from "./audio";

test("filters and smooths pitch data", () => {
  expect(isUsablePitch(220, 0.95)).toBe(true);
  expect(isUsablePitch(220, 0.2)).toBe(false);
  expect(Math.round(smoothPitchHistory([100, 101, 102, 500, 103]))).toBe(102);
});

test("finds stable values", () => {
  expect(getStableValue(["sa", "ri", "sa", "sa"], 3)).toBe("sa");
});

test("smooths isolated melody jumps and groups phrases", () => {
  const points = [
    { swaraId: "sa", swara: "Sa", time: 0, frequency: 100, cents: 0 },
    { swaraId: "ri", swara: "Ri", time: 0.2, frequency: 110, cents: 20 },
    { swaraId: "sa", swara: "Sa", time: 0.4, frequency: 100, cents: 0 },
    { swaraId: "pa", swara: "Pa", time: 2, frequency: 150, cents: 700 },
  ];

  expect(smoothMelodyPoints(points)[1].swaraId).toBe("sa");
  expect(groupMelodyPhrases(points)).toHaveLength(2);
});
