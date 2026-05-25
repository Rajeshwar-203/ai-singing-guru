import React from "react";

function ProgressMetric({ label, value }) {
  return (
    <div className="progress-metric">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

export default ProgressMetric;
