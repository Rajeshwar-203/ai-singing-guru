import React from "react";

function MelodyTimeline({ activeTime, duration, points, segments }) {
  const safeDuration = duration || points[points.length - 1]?.time || 1;
  const cursorLeft = Math.min(100, Math.max(0, (activeTime / safeDuration) * 100));

  return (
    <section className="melody-timeline">
      <div className="timeline-header">
        <div>
          <span>Melody timeline</span>
          <strong>{points.length} detected points</strong>
        </div>
        <small>{activeTime.toFixed(1)}s</small>
      </div>

      <div className="timeline-track">
        {segments.map((segment, index) => {
          const left = (segment.start / safeDuration) * 100;
          const width = Math.max(1.5, ((segment.end - segment.start) / safeDuration) * 100);

          return (
            <span
              className={`timeline-segment swara-${segment.swaraId}`}
              key={`${segment.swaraId}-${segment.start}-${index}`}
              style={{ left: `${left}%`, width: `${width}%` }}
              title={`${segment.swara} ${segment.start.toFixed(1)}s`}
            >
              {width > 5 ? segment.swara : ""}
            </span>
          );
        })}
        <span className="timeline-cursor" style={{ left: `${cursorLeft}%` }} />
      </div>

      {points.length === 0 && (
        <p className="empty-timeline">The extracted swara path will appear here.</p>
      )}
    </section>
  );
}

export default MelodyTimeline;
