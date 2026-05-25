export const CHROMATIC_NOTES = [
  "C",
  "C#",
  "D",
  "D#",
  "E",
  "F",
  "F#",
  "G",
  "G#",
  "A",
  "A#",
  "B",
];

export const SWARA_SEQUENCE = [
  { id: "sa-low", name: "Sa", label: "Tonic", cents: 0 },
  { id: "ri", name: "Ri", label: "Chatusruti", cents: 204 },
  { id: "ga", name: "Ga", label: "Antara", cents: 386 },
  { id: "ma", name: "Ma", label: "Suddha", cents: 498 },
  { id: "pa", name: "Pa", label: "Panchama", cents: 702 },
  { id: "da", name: "Da", label: "Chatusruti", cents: 884 },
  { id: "ni", name: "Ni", label: "Kakali", cents: 1088 },
  { id: "sa-high", name: "Sa", label: "Upper", cents: 1200 },
];

export const CARNATIC_SWARAS = [
  { id: "sa", display: "Sa", cents: 0 },
  { id: "ri1", display: "Ri1", cents: 112 },
  { id: "ri2", display: "Ri2", cents: 204 },
  { id: "ri3", display: "Ri3", cents: 316 },
  { id: "ga1", display: "Ga1", cents: 204 },
  { id: "ga2", display: "Ga2", cents: 316 },
  { id: "ga3", display: "Ga3", cents: 386 },
  { id: "ma1", display: "Ma1", cents: 498 },
  { id: "ma2", display: "Ma2", cents: 590 },
  { id: "pa", display: "Pa", cents: 702 },
  { id: "da1", display: "Da1", cents: 814 },
  { id: "da2", display: "Da2", cents: 884 },
  { id: "da3", display: "Da3", cents: 996 },
  { id: "ni1", display: "Ni1", cents: 884 },
  { id: "ni2", display: "Ni2", cents: 996 },
  { id: "ni3", display: "Ni3", cents: 1088 },
  { id: "sa-high", display: "Sa", cents: 1200 },
];

export function getMidiNumber(note) {
  const match = note.match(/^([A-G]#?)(-?\d+)$/);

  if (!match) {
    return null;
  }

  const noteIndex = CHROMATIC_NOTES.indexOf(match[1]);
  const octave = Number(match[2]);

  if (noteIndex < 0) {
    return null;
  }

  return (octave + 1) * 12 + noteIndex;
}

export function getFrequencyFromNote(note) {
  const midi = getMidiNumber(note);

  if (midi === null) {
    return 261.63;
  }

  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function getNoteFromFrequency(frequency) {
  if (!frequency) {
    return "--";
  }

  const noteNumber = 12 * Math.log2(frequency / 440) + 69;
  const rounded = Math.round(noteNumber);
  const noteIndex = ((rounded % 12) + 12) % 12;
  const octave = Math.floor(rounded / 12) - 1;

  return `${CHROMATIC_NOTES[noteIndex]}${octave}`;
}

export function getRecommendedShruti(lowestFrequency, highestFrequency) {
  if (!lowestFrequency || !highestFrequency) {
    return "C";
  }

  const comfortableSa = Math.sqrt(lowestFrequency * highestFrequency) / 1.5;

  return CHROMATIC_NOTES.reduce((best, note) => {
    const currentDistance = Math.abs(getFrequencyFromNote(`${note}4`) - comfortableSa);
    const bestDistance = Math.abs(getFrequencyFromNote(`${best}4`) - comfortableSa);
    return currentDistance < bestDistance ? note : best;
  }, "C");
}

export function getNearestSwara(frequency, shrutiFrequency) {
  const absoluteCents = 1200 * Math.log2(frequency / shrutiFrequency);
  const candidates = SWARA_SEQUENCE.map((swara) => ({
    ...swara,
    difference: absoluteCents - swara.cents,
  }));

  const nearest = candidates.reduce((best, candidate) =>
    Math.abs(candidate.difference) < Math.abs(best.difference) ? candidate : best
  );

  return {
    absoluteCents,
    cents: nearest.difference,
    id: nearest.id,
    swara: nearest.name,
  };
}

export function getNearestSwaraInOctave(frequency, shrutiFrequency) {
  const absoluteCents = 1200 * Math.log2(frequency / shrutiFrequency);
  const normalizedCents = ((absoluteCents % 1200) + 1200) % 1200;
  const candidates = SWARA_SEQUENCE.map((swara) => ({
    ...swara,
    difference: normalizedCents - swara.cents,
  }));

  const nearest = candidates.reduce((best, candidate) =>
    Math.abs(candidate.difference) < Math.abs(best.difference) ? candidate : best
  );

  return {
    absoluteCents,
    cents: nearest.difference,
    id: nearest.id,
    swara: nearest.name,
  };
}

export function getFrequencyFromCents(shrutiFrequency, cents) {
  return shrutiFrequency * Math.pow(2, cents / 1200);
}

export function getNearestCarnaticSwara(frequency, shrutiFrequency, swaras) {
  const absoluteCents = 1200 * Math.log2(frequency / shrutiFrequency);
  const normalizedCents = ((absoluteCents % 1200) + 1200) % 1200;
  const candidates = swaras.map((swara) => ({
    ...swara,
    difference: normalizedCents - swara.cents,
  }));

  const nearest = candidates.reduce((best, candidate) =>
    Math.abs(candidate.difference) < Math.abs(best.difference) ? candidate : best
  );

  return {
    cents: nearest.difference,
    display: nearest.display,
    id: nearest.id,
  };
}

export function getNearestCarnaticSwaraAbsolute(frequency, shrutiFrequency, swaras) {
  const absoluteCents = 1200 * Math.log2(frequency / shrutiFrequency);
  const candidates = swaras.map((swara) => ({
    ...swara,
    difference: absoluteCents - swara.cents,
  }));

  const nearest = candidates.reduce((best, candidate) =>
    Math.abs(candidate.difference) < Math.abs(best.difference) ? candidate : best
  );

  return {
    cents: nearest.difference,
    display: nearest.display,
    id: nearest.id,
  };
}
