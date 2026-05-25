import React from "react";

function PracticeScoreCard({
  activeSwara,
  isPracticing,
  onStart,
  onStop,
  score,
  userSwara,
}) {
  const accuracy =
    score.attempts > 0 ? Math.round((score.matches / score.attempts) * 100) : 0;

  return (
    <section className={`practice-score ${score.tone}`}>
      <span>Live comparison</span>
      <strong>{accuracy}%</strong>
      <p>{score.feedback}</p>

      <div className="score-grid">
        <div>
          <span>Song</span>
          <b>{activeSwara}</b>
        </div>
        <div>
          <span>You</span>
          <b>{userSwara}</b>
        </div>
      </div>

      {isPracticing ? (
        <button type="button" onClick={onStop}>
          Stop Practice
        </button>
      ) : (
        <button type="button" onClick={onStart}>
          Start Practice
        </button>
      )}
    </section>
  );
}

export default PracticeScoreCard;
