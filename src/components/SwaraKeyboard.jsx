import React from "react";

function SwaraKeyboard({ detectedSwaraId, onSelect, swaras, targetSwaraId }) {
  return (
    <section className="swara-keyboard" aria-label="Swara keyboard">
      {swaras.map((swara, index) => {
        const isTarget = swara.id === targetSwaraId;
        const isDetected = swara.id === detectedSwaraId;

        return (
          <button
            aria-pressed={isTarget}
            className={[
              "swara-card",
              isTarget ? "is-target" : "",
              isDetected ? "is-detected" : "",
            ]
              .filter(Boolean)
              .join(" ")}
            key={`${swara.name}-${index}`}
            onClick={() => onSelect(index)}
            type="button"
          >
            <span>{swara.name}</span>
            <small>{swara.label}</small>
          </button>
        );
      })}
    </section>
  );
}

export default SwaraKeyboard;
