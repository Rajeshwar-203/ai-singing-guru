import React from "react";

function renderScale(ids, swaraById) {
  return ids.map((id) => swaraById[id]?.display || id).join("  ");
}

function RagaScale({ arohana, avarohana, swaraById }) {
  return (
    <section className="raga-scale">
      <div>
        <span>Arohana</span>
        <strong>{renderScale(arohana, swaraById)}</strong>
      </div>
      <div>
        <span>Avarohana</span>
        <strong>{renderScale(avarohana, swaraById)}</strong>
      </div>
    </section>
  );
}

export default RagaScale;
