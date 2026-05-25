import React from "react";
import { NavLink } from "react-router-dom";

import "./AppShell.css";

const navItems = [
  { label: "Dashboard", path: "/" },
  { label: "Swara", path: "/swara" },
  { label: "Raga", path: "/raga" },
  { label: "Song", path: "/song" },
  { label: "Profile", path: "/profile" },
];

function AppShell({ children }) {
  return (
    <div className="app-shell">
      <header className="app-nav">
        <NavLink className="brand-link" to="/">
          <span>AI Singing Guru</span>
        </NavLink>

        <nav aria-label="Primary navigation">
          {navItems.map((item) => (
            <NavLink
              className={({ isActive }) => (isActive ? "active" : "")}
              end={item.path === "/"}
              key={item.path}
              to={item.path}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </header>

      {children}
    </div>
  );
}

export default AppShell;
