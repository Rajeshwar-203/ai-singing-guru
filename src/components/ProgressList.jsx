import React from "react";

function ProgressList({ emptyLabel, items, title }) {
  return (
    <section className="progress-list">
      <span>{title}</span>
      {items.length > 0 ? (
        <div>
          {items.map(([name, count]) => (
            <p key={name}>
              <b>{name}</b>
              <strong>{count}</strong>
            </p>
          ))}
        </div>
      ) : (
        <p className="empty-progress">{emptyLabel}</p>
      )}
    </section>
  );
}

export default ProgressList;
