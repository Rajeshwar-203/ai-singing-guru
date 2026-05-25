export const DEFAULT_FRAME_SIZE = 2048;
export const DEFAULT_MIN_PITCH = 65;
export const DEFAULT_MAX_PITCH = 1500;
export const DEFAULT_CLARITY_THRESHOLD = 0.9;

export function isUsablePitch(
  pitch,
  clarity,
  {
    clarityThreshold = DEFAULT_CLARITY_THRESHOLD,
    maxPitch = DEFAULT_MAX_PITCH,
    minPitch = DEFAULT_MIN_PITCH,
  } = {}
) {
  return clarity >= clarityThreshold && pitch >= minPitch && pitch <= maxPitch;
}

export function getRms(samples) {
  if (!samples.length) {
    return 0;
  }

  const total = samples.reduce((sum, value) => sum + value * value, 0);
  return Math.sqrt(total / samples.length);
}

export function smoothPitchHistory(history) {
  if (!history.length) {
    return null;
  }

  const sorted = [...history].sort((first, second) => first - second);
  const trimmed = sorted.length > 4 ? sorted.slice(1, sorted.length - 1) : sorted;
  const total = trimmed.reduce((sum, pitch) => sum + pitch, 0);

  return total / trimmed.length;
}

export function getStableValue(history, requiredCount) {
  if (history.length < requiredCount) {
    return "";
  }

  const counts = history.reduce((result, value) => {
    result[value] = (result[value] || 0) + 1;
    return result;
  }, {});

  const [value, count] = Object.entries(counts).sort(
    (first, second) => second[1] - first[1]
  )[0];

  return count >= requiredCount ? value : "";
}

export function smoothMelodyPoints(points, maxGapSeconds = 0.55) {
  if (points.length < 3) {
    return points;
  }

  return points.map((point, index) => {
    const previous = points[index - 1];
    const next = points[index + 1];

    if (!previous || !next) {
      return point;
    }

    const isIsolated =
      previous.swaraId === next.swaraId &&
      point.swaraId !== previous.swaraId &&
      point.time - previous.time < maxGapSeconds &&
      next.time - point.time < maxGapSeconds;

    return isIsolated
      ? {
          ...point,
          cents: (previous.cents + next.cents) / 2,
          frequency: (previous.frequency + next.frequency) / 2,
          swara: previous.swara,
          swaraId: previous.swaraId,
        }
      : point;
  });
}

export function groupMelodyPhrases(points, pauseSeconds = 1.15) {
  if (!points.length) {
    return [];
  }

  const phrases = [];
  let current = [points[0]];

  for (let index = 1; index < points.length; index += 1) {
    const point = points[index];
    const previous = points[index - 1];

    if (point.time - previous.time > pauseSeconds) {
      phrases.push(current);
      current = [point];
    } else {
      current.push(point);
    }
  }

  phrases.push(current);

  return phrases.map((phrase, index) => ({
    end: phrase[phrase.length - 1].time,
    index,
    start: phrase[0].time,
    swaras: phrase
      .filter((point, pointIndex) => pointIndex === 0 || point.swaraId !== phrase[pointIndex - 1].swaraId)
      .map((point) => point.swara),
  }));
}
