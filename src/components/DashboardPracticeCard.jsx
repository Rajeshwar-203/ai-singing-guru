import React from "react";
import { Link } from "react-router-dom";

function DashboardPracticeCard({ module }) {
  return (
    <article className="dashboard-practice-card">
      <div>
        <span>{module.title}</span>
        <p>{module.description}</p>
      </div>

      <Link to={module.path}>{module.label}</Link>
    </article>
  );
}

export default DashboardPracticeCard;
