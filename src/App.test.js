import { GUIDED_LESSONS, RAGAS } from "./utils/ragas";

test("project has practice content for the main app areas", () => {
  expect(Object.values(RAGAS).length).toBeGreaterThanOrEqual(7);
  expect(GUIDED_LESSONS.map((lesson) => lesson.title)).toEqual(
    expect.arrayContaining(["Hold Sa", "Sa Pa Sa", "Sarali Varisai 1"])
  );
});
