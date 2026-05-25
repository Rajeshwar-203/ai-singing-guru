import React from "react";

function PhrasePracticeCard({
  cents,
  detectedSwara,
  feedback,
  isListening,
  onStart,
  onStop,
  phrase,
  phraseIndex,
  stepIndex,
  swaraById,
  targetSwara,
}) {
  return (
    <section className={`phrase-card ${feedback.tone}`}>
      <div className="phrase-header">
        <div>
          <span>Phrase {phraseIndex + 1}</span>
          <strong>Target: {targetSwara}</strong>
        </div>

        {isListening ? (
          <button type="button" onClick={onStop}>
            Stop
          </button>
        ) : (
          <button type="button" onClick={onStart}>
            Start
          </button>
        )}
      </div>

      <div className="phrase-swaras">
        {phrase.map((id, index) => (
          <button
            className={index === stepIndex ? "active" : ""}
            key={`${id}-${index}`}
            type="button"
          >
            {swaraById[id]?.display || id}
          </button>
        ))}
      </div>

      <div className="phrase-feedback">
        <div>
          <span>Your swara</span>
          <strong>{detectedSwara}</strong>
        </div>
        <div>
          <span>Pitch offset</span>
          <strong>{Math.round(cents)} cents</strong>
        </div>
      </div>

      <div className="raga-feedback">
        <span>{feedback.title}</span>
        <p>{feedback.detail}</p>
      </div>
    </section>
  );
}

export default PhrasePracticeCard;
