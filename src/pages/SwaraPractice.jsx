import React, { useCallback, useEffect, useRef, useState } from "react";
import { PitchDetector } from "pitchy";

import FeedbackCard from "../components/FeedbackCard";
import PitchMeter from "../components/PitchMeter";
import ShrutiDrone from "../components/ShrutiDrone";
import SwaraKeyboard from "../components/SwaraKeyboard";
import {
  CHROMATIC_NOTES,
  SWARA_SEQUENCE,
  getFrequencyFromNote,
  getNearestSwara,
} from "../utils/swara";
import { getStableValue, isUsablePitch, smoothPitchHistory } from "../utils/audio";
import { getProgress, recordSwaraPractice } from "../utils/progress";

import "./SwaraPractice.css";

const CLARITY_THRESHOLD = 0.92;
const MIN_PITCH = 60;
const MAX_PITCH = 1500;
const PITCH_HISTORY_SIZE = 7;
const SWARA_HISTORY_SIZE = 9;
const REQUIRED_STABLE_SWARAS = 6;
const CORRECT_CENTS_THRESHOLD = 22;
const AUTO_ADVANCE_HOLD_MS = 1000;

function SwaraPractice() {
  const [frequency, setFrequency] = useState(null);
  const [detectedSwaraId, setDetectedSwaraId] = useState("");
  const [targetIndex, setTargetIndex] = useState(0);
  const [shruti, setShruti] = useState(
    () => getProgress().voice.recommendedShruti || "C"
  );
  const [cents, setCents] = useState(0);
  const [feedback, setFeedback] = useState({
    tone: "idle",
    title: "Start singing",
    detail: "Allow microphone access and sing the highlighted target swara.",
  });
  const [isListening, setIsListening] = useState(false);
  const [autoPractice, setAutoPractice] = useState(true);
  const [micError, setMicError] = useState("");

  const animationRef = useRef(null);
  const audioContextRef = useRef(null);
  const streamRef = useRef(null);
  const pitchHistoryRef = useRef([]);
  const swaraHistoryRef = useRef([]);
  const correctSinceRef = useRef(null);
  const targetIndexRef = useRef(targetIndex);

  const targetSwara = SWARA_SEQUENCE[targetIndex];
  const shrutiFrequency = getFrequencyFromNote(`${shruti}4`);

  useEffect(() => {
    targetIndexRef.current = targetIndex;
    correctSinceRef.current = null;
  }, [targetIndex]);

  const moveToNextSwara = useCallback(() => {
    setTargetIndex((current) => (current + 1) % SWARA_SEQUENCE.length);
  }, []);

  const updatePracticeState = useCallback(
    (pitch) => {
      const nearest = getNearestSwara(pitch, shrutiFrequency);

      swaraHistoryRef.current.push(nearest.id);
      if (swaraHistoryRef.current.length > SWARA_HISTORY_SIZE) {
        swaraHistoryRef.current.shift();
      }

      const stableSwaraId = getStableValue(
        swaraHistoryRef.current,
        REQUIRED_STABLE_SWARAS
      );
      const stableSwara = SWARA_SEQUENCE.find(
        (swara) => swara.id === stableSwaraId
      );

      if (!stableSwara) {
        setFrequency(pitch);
        setCents(nearest.cents);
        setFeedback({
          tone: "idle",
          title: "Finding your swara",
          detail: "Hold the note steadily for a moment.",
        });
        return;
      }

      const currentTarget = SWARA_SEQUENCE[targetIndexRef.current];
      const targetCents = currentTarget.cents;
      const centsFromTarget = nearest.absoluteCents - targetCents;
      const isCorrect =
        stableSwara.id === currentTarget.id &&
        Math.abs(centsFromTarget) <= CORRECT_CENTS_THRESHOLD;

      setFrequency(pitch);
      setDetectedSwaraId(stableSwara.id);
      setCents(centsFromTarget);

      if (isCorrect) {
        setFeedback({
          tone: "perfect",
          title: "Perfect",
          detail: `${stableSwara.name} is centered. Keep it steady.`,
        });

        if (!correctSinceRef.current) {
          correctSinceRef.current = performance.now();
        }

        const heldFor = performance.now() - correctSinceRef.current;
        if (autoPractice && heldFor > AUTO_ADVANCE_HOLD_MS) {
          recordSwaraPractice(stableSwara.name);
          correctSinceRef.current = null;
          moveToNextSwara();
        }

        return;
      }

      correctSinceRef.current = null;

      if (centsFromTarget < 0) {
        setFeedback({
          tone: "low",
          title: "Sing higher",
          detail: `${stableSwara.name} is ${Math.abs(
            Math.round(centsFromTarget)
          )} cents below ${currentTarget.name}.`,
        });
      } else {
        setFeedback({
          tone: "high",
          title: "Sing lower",
          detail: `${stableSwara.name} is ${Math.abs(
            Math.round(centsFromTarget)
          )} cents above ${currentTarget.name}.`,
        });
      }
    },
    [autoPractice, moveToNextSwara, shrutiFrequency]
  );

  const startPitchDetection = useCallback(async () => {
    try {
      setMicError("");

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      const audioContext = new AudioContextClass();
      const source = audioContext.createMediaStreamSource(stream);
      const analyser = audioContext.createAnalyser();

      analyser.fftSize = 2048;
      source.connect(analyser);

      const detector = PitchDetector.forFloat32Array(analyser.fftSize);
      const input = new Float32Array(detector.inputLength);

      audioContextRef.current = audioContext;
      streamRef.current = stream;
      setIsListening(true);

      const detectPitch = () => {
        analyser.getFloatTimeDomainData(input);
        const [pitch, clarity] = detector.findPitch(
          input,
          audioContext.sampleRate
        );

        if (
          isUsablePitch(pitch, clarity, {
            clarityThreshold: CLARITY_THRESHOLD,
            maxPitch: MAX_PITCH,
            minPitch: MIN_PITCH,
          })
        ) {
          pitchHistoryRef.current.push(pitch);
          if (pitchHistoryRef.current.length > PITCH_HISTORY_SIZE) {
            pitchHistoryRef.current.shift();
          }

          const smoothedPitch = smoothPitchHistory(pitchHistoryRef.current);
          if (smoothedPitch) {
            updatePracticeState(smoothedPitch);
          }
        }

        animationRef.current = requestAnimationFrame(detectPitch);
      };

      detectPitch();
    } catch (error) {
      setMicError("Microphone access is needed for real-time pitch practice.");
      setIsListening(false);
    }
  }, [updatePracticeState]);

  useEffect(() => {
    startPitchDetection();

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }

      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }

      if (audioContextRef.current) {
        audioContextRef.current.close();
      }
    };
  }, [startPitchDetection]);

  const playReferenceTone = () => {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    const context = new AudioContextClass();
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const frequencyToPlay =
      shrutiFrequency * Math.pow(2, targetSwara.cents / 1200);

    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(frequencyToPlay, context.currentTime);
    gain.gain.setValueAtTime(0.0001, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.22, context.currentTime + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 1.15);

    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + 1.2);
  };

  const handleShrutiChange = (event) => {
    setShruti(event.target.value);
    pitchHistoryRef.current = [];
    swaraHistoryRef.current = [];
    correctSinceRef.current = null;
    setDetectedSwaraId("");
    setCents(0);
  };

  return (
    <main className="swara-page">
      <section className="swara-hero" aria-labelledby="swara-title">
        <div>
          <p className="eyebrow">Carnatic shruti practice</p>
          <h1 id="swara-title">Swara Practice</h1>
          <p className="hero-copy">
            Sing each swara against your selected Sa. The detector smooths the
            microphone pitch before judging the stable note.
          </p>
        </div>

        <div className="hero-controls">
          <label>
            Shruti
            <select value={shruti} onChange={handleShrutiChange}>
              {CHROMATIC_NOTES.map((note) => (
                <option key={note} value={note}>
                  {note}
                </option>
              ))}
            </select>
          </label>

          <button className="ghost-button" type="button" onClick={playReferenceTone}>
            Reference Tone
          </button>
        </div>
      </section>

      {micError && (
        <div className="mic-alert">
          <span>{micError}</span>
          <button type="button" onClick={startPitchDetection}>
            Try Again
          </button>
        </div>
      )}

      <section className="practice-layout">
        <div className="practice-panel">
          <ShrutiDrone shrutiFrequency={shrutiFrequency} />

          <SwaraKeyboard
            swaras={SWARA_SEQUENCE}
            detectedSwaraId={detectedSwaraId}
            targetSwaraId={targetSwara.id}
            onSelect={(index) => setTargetIndex(index)}
          />

          <div className="practice-controls">
            <label className="toggle-row">
              <input
                checked={autoPractice}
                onChange={(event) => setAutoPractice(event.target.checked)}
                type="checkbox"
              />
              Auto move after correct singing
            </label>

            <button className="text-button" type="button" onClick={moveToNextSwara}>
              Next swara
            </button>
          </div>
        </div>

        <aside className="coach-panel">
          <div className="readout-grid">
            <div>
              <span>Target</span>
              <strong>{targetSwara.name}</strong>
            </div>
            <div>
              <span>Your swara</span>
              <strong>
                {SWARA_SEQUENCE.find((swara) => swara.id === detectedSwaraId)
                  ?.name || "--"}
              </strong>
            </div>
            <div>
              <span>Frequency</span>
              <strong>{frequency ? `${frequency.toFixed(1)} Hz` : "--"}</strong>
            </div>
            <div>
              <span>Status</span>
              <strong>{isListening ? "Listening" : "Waiting"}</strong>
            </div>
          </div>

          <PitchMeter cents={cents} />
          <FeedbackCard feedback={feedback} />
        </aside>
      </section>
    </main>
  );
}

export default SwaraPractice;
