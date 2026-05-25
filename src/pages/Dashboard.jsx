import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";

import DashboardPracticeCard from "../components/DashboardPracticeCard";
import ProgressMetric from "../components/ProgressMetric";
import { getProgress } from "../utils/progress";

import "./Dashboard.css";

const practiceModules = [
  {
    description: "Train Sa Ri Ga Ma Pa Da Ni Sa with shruti-aware feedback.",
    label: "Start swaras",
    path: "/swara",
    title: "Swara Practice",
  },
  {
    description: "Practice Mohanam and Kalyani phrases one swara at a time.",
    label: "Open ragas",
    path: "/raga",
    title: "Raga Practice",
  },
  {
    description: "Upload a song, extract swaras, and compare your singing.",
    label: "Practice song",
    path: "/song",
    title: "Song Practice",
  },
];

function Dashboard() {
  const [progress] = useState(() => getProgress());

  const songAccuracy = useMemo(() => {
    if (!progress.song.attempts) {
      return 0;
    }

    return Math.round((progress.song.matches / progress.song.attempts) * 100);
  }, [progress.song.attempts, progress.song.matches]);

  const totalPractice =
    progress.swara.correct + progress.raga.correct + progress.song.matches;

  return (
    <main className="dashboard-page">
      <section className="dashboard-hero">
        <div>
          <p className="eyebrow">AI Indian Classical Singing Coach</p>
          <h1>Practice with shruti, swara, and raga awareness</h1>
          <p className="hero-copy">
            Choose a focused practice mode, sing into the microphone, and build
            steady pitch control across swaras, ragas, and songs.
          </p>
        </div>

        <Link className="profile-link" to="/profile">
          View Profile
        </Link>
      </section>

      <section className="dashboard-metrics">
        <ProgressMetric label="Practice streak" value={`${progress.streak.days} days`} />
        <ProgressMetric label="Total wins" value={totalPractice} />
        <ProgressMetric label="Raga swaras" value={progress.raga.correct} />
        <ProgressMetric label="Song accuracy" value={`${songAccuracy}%`} />
      </section>

      <section className="practice-modules" aria-label="Practice modules">
        {practiceModules.map((module) => (
          <DashboardPracticeCard key={module.path} module={module} />
        ))}
      </section>
    </main>
  );
}

export default Dashboard;
