import React from "react";

import {
  BrowserRouter,
  Routes,
  Route,
} from "react-router-dom";

import AppShell from "./components/AppShell";
import Dashboard from "./pages/Dashboard";
import SwaraPractice from "./pages/SwaraPractice";
import RagaPractice from "./pages/RagaPractice";
import SongPractice from "./pages/SongPractice";
import Profile from "./pages/Profile";

function App() {
  return (
    <BrowserRouter>
      <AppShell>
        <Routes>
          <Route
            path="/"
            element={<Dashboard />}
          />

          <Route
            path="/swara"
            element={<SwaraPractice />}
          />

          <Route
            path="/raga"
            element={<RagaPractice />}
          />

          <Route
            path="/song"
            element={<SongPractice />}
          />

          <Route
            path="/profile"
            element={<Profile />}
          />
        </Routes>
      </AppShell>
    </BrowserRouter>
  );
}

export default App;
