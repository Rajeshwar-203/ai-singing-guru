import React, { useMemo, useState } from "react";

import ProgressList from "../components/ProgressList";
import ProgressMetric from "../components/ProgressMetric";
import VoiceRangeCalibrator from "../components/VoiceRangeCalibrator";
import { getProgress, resetProgress, saveVoiceRange } from "../utils/progress";

import "./Profile.css";

function getTopEntries(values) {
  return Object.entries(values).sort((first, second) => second[1] - first[1]);
}

function Profile() {
  const [progress, setProgress] = useState(() => getProgress());

  const songAccuracy = useMemo(() => {
    if (!progress.song.attempts) {
      return 0;
    }

    return Math.round((progress.song.matches / progress.song.attempts) * 100);
  }, [progress.song.attempts, progress.song.matches]);

  const handleReset = () => {
    resetProgress();
    setProgress(getProgress());
  };

  const handleSaveVoiceRange = (range) => {
    setProgress(saveVoiceRange(range));
  };

  return (
    <main className="profile-page">
      <section className="profile-hero">
        <div>
          <p className="eyebrow">Practice Profile</p>
          <h1>Your progress</h1>
          <p className="hero-copy">
            Track what you practice locally on this device as your singing coach
            gets smarter.
          </p>
        </div>

        <button type="button" onClick={handleReset}>
          Reset Progress
        </button>
      </section>

      <section className="profile-grid">
        <ProgressMetric label="Practice streak" value={`${progress.streak.days} days`} />
        <ProgressMetric label="Swaras completed" value={progress.swara.correct} />
        <ProgressMetric label="Raga swaras" value={progress.raga.correct} />
        <ProgressMetric label="Song accuracy" value={`${songAccuracy}%`} />
      </section>

      <VoiceRangeCalibrator
        onSave={handleSaveVoiceRange}
        voice={progress.voice}
      />

      <section className="profile-panels">
        <ProgressList
          emptyLabel="Complete swara drills to see your strongest swaras."
          items={getTopEntries(progress.swara.practiced)}
          title="Swara practice"
        />

        <ProgressList
          emptyLabel="Practice raga phrases to build your raga history."
          items={getTopEntries(progress.raga.practiced)}
          title="Raga practice"
        />

        <section className="progress-list">
          <span>Song practice</span>
          <div>
            <p>
              <b>Sessions</b>
              <strong>{progress.song.sessions}</strong>
            </p>
            <p>
              <b>Matched notes</b>
              <strong>{progress.song.matches}</strong>
            </p>
            <p>
              <b>Total attempts</b>
              <strong>{progress.song.attempts}</strong>
            </p>
          </div>
        </section>

        <section className="progress-list">
          <span>Recent sessions</span>
          {(progress.song.recentSessions || []).length > 0 ? (
            <div>
              {progress.song.recentSessions.map((session) => (
                <p key={`${session.at}-${session.songName}`}>
                  <b>{session.songName}</b>
                  <strong>{session.accuracy}%</strong>
                </p>
              ))}
            </div>
          ) : (
            <p className="empty-progress">Stop a song practice session to save history.</p>
          )}
        </section>
      </section>
    </main>
  );
}

export default Profile;
