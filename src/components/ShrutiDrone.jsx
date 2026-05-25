import React, { useCallback, useEffect, useRef, useState } from "react";

import "./ShrutiDrone.css";

function createDroneVoice(context, frequency, destination, gainValue) {
  const oscillator = context.createOscillator();
  const gain = context.createGain();

  oscillator.type = "sine";
  oscillator.frequency.setValueAtTime(frequency, context.currentTime);
  gain.gain.setValueAtTime(0.0001, context.currentTime);
  gain.gain.exponentialRampToValueAtTime(gainValue, context.currentTime + 0.12);
  oscillator.connect(gain);
  gain.connect(destination);
  oscillator.start();

  return { gain, oscillator };
}

function ShrutiDrone({ shrutiFrequency }) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.16);
  const contextRef = useRef(null);
  const masterGainRef = useRef(null);
  const volumeRef = useRef(volume);
  const voicesRef = useRef([]);

  const stopCurrentDrone = useCallback(() => {
    const context = contextRef.current;

    if (!context) {
      return;
    }

    const voices = voicesRef.current;

    voicesRef.current.forEach(({ gain, oscillator }) => {
      gain.gain.cancelScheduledValues(context.currentTime);
      gain.gain.setValueAtTime(Math.max(gain.gain.value, 0.0001), context.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.12);
      oscillator.stop(context.currentTime + 0.14);
    });

    contextRef.current = null;
    masterGainRef.current = null;
    voicesRef.current = [];

    window.setTimeout(() => {
      voices.forEach(({ oscillator }) => oscillator.disconnect());
      context.close();
    }, 180);
  }, []);

  const startDrone = useCallback(() => {
    stopCurrentDrone();

    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    const context = new AudioContextClass();
    const masterGain = context.createGain();
    const delay = context.createDelay();
    const feedback = context.createGain();

    masterGain.gain.setValueAtTime(volumeRef.current, context.currentTime);
    delay.delayTime.setValueAtTime(0.035, context.currentTime);
    feedback.gain.setValueAtTime(0.18, context.currentTime);

    masterGain.connect(context.destination);
    masterGain.connect(delay);
    delay.connect(feedback);
    feedback.connect(delay);
    delay.connect(context.destination);

    voicesRef.current = [
      createDroneVoice(context, shrutiFrequency, masterGain, 0.8),
      createDroneVoice(context, shrutiFrequency * 1.5, masterGain, 0.42),
      createDroneVoice(context, shrutiFrequency * 2, masterGain, 0.28),
    ];
    contextRef.current = context;
    masterGainRef.current = masterGain;
  }, [shrutiFrequency, stopCurrentDrone]);

  useEffect(() => {
    volumeRef.current = volume;

    if (masterGainRef.current && contextRef.current) {
      masterGainRef.current.gain.setTargetAtTime(
        volume,
        contextRef.current.currentTime,
        0.04
      );
    }
  }, [volume]);

  useEffect(() => {
    if (isPlaying) {
      startDrone();
    } else {
      stopCurrentDrone();
    }

    return stopCurrentDrone;
  }, [isPlaying, shrutiFrequency, startDrone, stopCurrentDrone]);

  return (
    <section className="shruti-drone">
      <div>
        <span>Shruti drone</span>
        <strong>Sa Pa Sa</strong>
      </div>

      <button type="button" onClick={() => setIsPlaying((current) => !current)}>
        {isPlaying ? "Stop Drone" : "Start Drone"}
      </button>

      <label>
        Volume
        <input
          max="0.35"
          min="0.04"
          onChange={(event) => setVolume(Number(event.target.value))}
          step="0.01"
          type="range"
          value={volume}
        />
      </label>
    </section>
  );
}

export default ShrutiDrone;
