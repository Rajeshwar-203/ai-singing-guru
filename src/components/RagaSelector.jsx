import React from "react";

function RagaSelector({ onSelect, ragas, selectedRagaId }) {
  return (
    <section className="raga-selector">
      {ragas.map((raga) => (
        <button
          className={raga.id === selectedRagaId ? "selected" : ""}
          key={raga.id}
          onClick={() => onSelect(raga.id)}
          type="button"
        >
          <span>{raga.name}</span>
          <small>{raga.melakarta}</small>
        </button>
      ))}
    </section>
  );
}

export default RagaSelector;
