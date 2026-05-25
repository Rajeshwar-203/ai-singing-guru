import React from "react";

function GuidedLessons({ lessons, onSelect, selectedLessonId }) {
  return (
    <section className="guided-lessons">
      <span>Guided lessons</span>
      <div>
        {lessons.map((lesson) => (
          <button
            className={lesson.id === selectedLessonId ? "selected" : ""}
            key={lesson.id}
            onClick={() => onSelect(lesson)}
            type="button"
          >
            <strong>{lesson.title}</strong>
            <small>{lesson.description}</small>
          </button>
        ))}
      </div>
    </section>
  );
}

export default GuidedLessons;
