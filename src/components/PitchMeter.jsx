import React from "react";

function PitchMeter({ cents }) {
  const clampedCents = Math.max(-100, Math.min(100, Number(cents) || 0));
  const markerPosition = ((clampedCents + 100) / 200) * 100;

  return (
    <section className="pitch-meter" aria-label="Pitch meter">
      <div className="meter-header">
        <span>Pitch Meter</span>
        <strong>{Math.round(clampedCents)} cents</strong>
      </div>

      <div className="meter-track">
        <span className="meter-zone low" />
        <span className="meter-zone center" />
        <span className="meter-zone high" />
        <span
          className="meter-marker"
          style={{ left: `${markerPosition}%` }}
        />
      </div>

      <div className="meter-labels">
        <span>Low</span>
        <span>Perfect</span>
        <span>High</span>
      </div>
    </section>
  );
}

export default PitchMeter;
