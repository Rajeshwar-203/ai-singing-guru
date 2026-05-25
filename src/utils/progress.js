const STORAGE_KEY = "singingCoachProgress";

const defaultProgress = {
  swara: {
    correct: 0,
    practiced: {},
  },
  raga: {
    correct: 0,
    practiced: {},
  },
  song: {
    attempts: 0,
    matches: 0,
    recentSessions: [],
    sessions: 0,
  },
  streak: {
    lastPracticeDate: "",
    days: 0,
  },
  voice: {
    calibratedAt: "",
    highestFrequency: null,
    lowestFrequency: null,
    recommendedShruti: "",
  },
};

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

function mergeProgress(progress) {
  return {
    ...defaultProgress,
    ...progress,
    swara: {
      ...defaultProgress.swara,
      ...progress?.swara,
      practiced: {
        ...defaultProgress.swara.practiced,
        ...progress?.swara?.practiced,
      },
    },
    raga: {
      ...defaultProgress.raga,
      ...progress?.raga,
      practiced: {
        ...defaultProgress.raga.practiced,
        ...progress?.raga?.practiced,
      },
    },
    song: {
      ...defaultProgress.song,
      ...progress?.song,
    },
    streak: {
      ...defaultProgress.streak,
      ...progress?.streak,
    },
    voice: {
      ...defaultProgress.voice,
      ...progress?.voice,
    },
  };
}

function updateStreak(progress) {
  const today = todayKey();

  if (progress.streak.lastPracticeDate === today) {
    return progress;
  }

  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayKey = yesterday.toISOString().slice(0, 10);

  return {
    ...progress,
    streak: {
      lastPracticeDate: today,
      days:
        progress.streak.lastPracticeDate === yesterdayKey
          ? progress.streak.days + 1
          : 1,
    },
  };
}

export function getProgress() {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return mergeProgress(saved ? JSON.parse(saved) : defaultProgress);
  } catch (error) {
    return defaultProgress;
  }
}

export function saveProgress(progress) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
}

export function recordSwaraPractice(swaraName) {
  const progress = updateStreak(getProgress());

  progress.swara.correct += 1;
  progress.swara.practiced[swaraName] =
    (progress.swara.practiced[swaraName] || 0) + 1;

  saveProgress(progress);
}

export function recordRagaPractice(ragaName) {
  const progress = updateStreak(getProgress());

  progress.raga.correct += 1;
  progress.raga.practiced[ragaName] =
    (progress.raga.practiced[ragaName] || 0) + 1;

  saveProgress(progress);
}

export function recordSongPractice({ attempts, matches, songName = "Song practice" }) {
  if (!attempts) {
    return;
  }

  const progress = updateStreak(getProgress());
  const accuracy = Math.round((matches / attempts) * 100);

  progress.song.sessions += 1;
  progress.song.attempts += attempts;
  progress.song.matches += matches;
  progress.song.recentSessions = [
    {
      accuracy,
      attempts,
      at: new Date().toISOString(),
      matches,
      songName,
    },
    ...(progress.song.recentSessions || []),
  ].slice(0, 8);

  saveProgress(progress);
}

export function saveVoiceRange({ highestFrequency, lowestFrequency, recommendedShruti }) {
  const progress = getProgress();

  progress.voice = {
    calibratedAt: new Date().toISOString(),
    highestFrequency,
    lowestFrequency,
    recommendedShruti,
  };

  saveProgress(progress);
  return progress;
}

export function resetProgress() {
  saveProgress(defaultProgress);
}
