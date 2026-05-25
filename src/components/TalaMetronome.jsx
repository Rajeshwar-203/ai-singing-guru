import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";

import "./TalaMetronome.css";

const TALAS = {
  adi: {
    beats: ["Sam", "2", "3", "4", "5", "6", "7", "8"],
    name: "Adi Tala",
  },
  rupaka: {
    beats: ["Sam", "2", "3"],
    name: "Rupaka Tala",
  },
  misraChapu: {
    beats: ["Sam", "2", "3", "4", "5", "6", "7"],
    name: "Misra Chapu",
  },
};

function playClick(context, destination, isSam) {
  const oscillator = context.createOscillator();
  const gain = context.createGain();

  oscillator.type = "triangle";
  oscillator.frequency.setValueAtTime(isSam ? 1180 : 760, context.currentTime);
  gain.gain.setValueAtTime(0.0001, context.currentTime);
  gain.gain.exponentialRampToValueAtTime(isSam ? 0.42 : 0.24, context.currentTime + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.09);
  oscillator.connect(gain);
  gain.connect(destination);
  oscillator.start();
  oscillator.stop(context.currentTime + 0.1);
}

function TalaMetronome() {
  const [bpm, setBpm] = useState(72);
  const [currentBeat, setCurrentBeat] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [talaId, setTalaId] = useState("adi");

  const contextRef = useRef(null);
  const intervalRef = useRef(null);
  const beatRef = useRef(0);
  const bpmRef = useRef(bpm);
  const talaRef = useRef(TALAS[talaId]);

  const tala = TALAS[talaId];

  const cycleLabel = useMemo(
    () => `${tala.beats.length} beat cycle at ${bpm} BPM`,
    [bpm, tala.beats.length]
  );

  useEffect(() => {
    bpmRef.current = bpm;
  }, [bpm]);

  useEffect(() => {
    talaRef.current = tala;
    beatRef.current = 0;
    setCurrentBeat(0);
  }, [tala]);

  const stop = useCallback(() => {
    if (intervalRef.current) {
      window.clearInterval(intervalRef.current);
    }

    if (contextRef.current) {
      contextRef.current.close();
    }

    intervalRef.current = null;
    contextRef.current = null;
    beatRef.current = 0;
    setCurrentBeat(0);
    setIsPlaying(false);
  }, []);

  const start = useCallback(() => {
    stop();

    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    const context = new AudioContextClass();

    contextRef.current = context;

    const tick = () => {
      const activeTala = talaRef.current;
      const beat = beatRef.current;

      setCurrentBeat(beat);
      playClick(context, context.destination, beat === 0);
      beatRef.current = (beat + 1) % activeTala.beats.length;
    };

    tick();
    intervalRef.current = window.setInterval(() => {
      tick();
    }, 60000 / bpmRef.current);

    setIsPlaying(true);
  }, [stop]);

  useEffect(() => {
    if (isPlaying) {
      start();
    }

    return stop;
  }, [bpm, isPlaying, start, stop, talaId]);

  return (
    <section className="tala-metronome">
      <div className="tala-header">
        <div>
          <span>Tala metronome</span>
          <strong>{tala.name}</strong>
          <p>{cycleLabel}</p>
        </div>

        <button type="button" onClick={isPlaying ? stop : start}>
          {isPlaying ? "Stop Tala" : "Start Tala"}
        </button>
      </div>

      <div className="tala-controls">
        <label>
          Tala
          <select value={talaId} onChange={(event) => setTalaId(event.target.value)}>
            {Object.entries(TALAS).map(([id, item]) => (
              <option key={id} value={id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>

        <label>
          Tempo
          <input
            max="160"
            min="40"
            onChange={(event) => setBpm(Number(event.target.value))}
            step="1"
            type="range"
            value={bpm}
          />
        </label>
      </div>

      <div className="tala-beats" aria-label={`${tala.name} beats`}>
        {tala.beats.map((beat, index) => (
          <span
            className={[
              index === currentBeat ? "active" : "",
              index === 0 ? "sam" : "",
            ]
              .filter(Boolean)
              .join(" ")}
            key={`${talaId}-${beat}-${index}`}
          >
            {beat}
          </span>
        ))}
      </div>
    </section>
  );
}

export default TalaMetronome;
