import React from "react";

function FeedbackCard({ feedback }) {
  return (
    <section className={`feedback-card ${feedback.tone}`}>
      <span>Feedback</span>
      <strong>{feedback.title}</strong>
      <p>{feedback.detail}</p>
    </section>
  );
}

export default FeedbackCard;
