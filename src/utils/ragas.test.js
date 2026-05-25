import { GUIDED_LESSONS, RAGAS } from "./ragas";

test("includes expanded raga catalog and guided lessons", () => {
  expect(Object.keys(RAGAS)).toEqual(
    expect.arrayContaining([
      "mohanam",
      "kalyani",
      "shankarabharanam",
      "mayamalavagowla",
      "hamsadhwani",
      "hindolam",
      "kharaharapriya",
    ])
  );
  expect(GUIDED_LESSONS.length).toBeGreaterThan(0);
});
