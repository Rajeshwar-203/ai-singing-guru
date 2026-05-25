import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PitchDetector } from "pitchy";

import GuidedLessons from "../components/GuidedLessons";
import PhrasePracticeCard from "../components/PhrasePracticeCard";
import RagaScale from "../components/RagaScale";
import RagaSelector from "../components/RagaSelector";
import ShrutiDrone from "../components/ShrutiDrone";
import TalaMetronome from "../components/TalaMetronome";
import {
  CARNATIC_SWARAS,
  CHROMATIC_NOTES,
  getFrequencyFromCents,
  getFrequencyFromNote,
  getNearestCarnaticSwaraAbsolute,
} from "../utils/swara";
import { DEFAULT_FRAME_SIZE, getStableValue, isUsablePitch } from "../utils/audio";
import { getProgress, recordRagaPractice } from "../utils/progress";
import { GUIDED_LESSONS, RAGAS } from "../utils/ragas";

import "./RagaPractice.css";

const CORRECT_CENTS_THRESHOLD = 45;
const STABLE_HISTORY_SIZE = 8;
const REQUIRED_STABLE_COUNT = 5;

const swaraById = CARNATIC_SWARAS.reduce((result, swara) => {
  result[swara.id] = swara;
  return result;
}, {});

function RagaPractice() {
  const [selectedRagaId, setSelectedRagaId] = useState("mohanam");
  const [selectedLesson, setSelectedLesson] = useState(null);
  const [shruti, setShruti] = useState(
    () => getProgress().voice.recommendedShruti || "C"
  );
  const [phraseIndex, setPhraseIndex] = useState(0);
  const [stepIndex, setStepIndex] = useState(0);
  const [detectedSwaraId, setDetectedSwaraId] = useState("");
  const [cents, setCents] = useState(0);
  const [isListening, setIsListening] = useState(false);
  const [feedback, setFeedback] = useState({
    tone: "idle",
    title: "Start the phrase",
    detail: "Sing the highlighted swara slowly and hold it steady.",
  });

  const audioContextRef = useRef(null);
  const streamRef = useRef(null);
  const animationRef = useRef(null);
  const historyRef = useRef([]);
  const advancePendingRef = useRef(false);
  const phraseIndexRef = useRef(phraseIndex);
  const stepIndexRef = useRef(stepIndex);
  const selectedRagaRef = useRef(selectedRagaId);

  const selectedRaga = RAGAS[selectedRagaId];
  const activePhrases = selectedLesson?.phrases || selectedRaga.phrases;
  const currentPhrase = activePhrases[phraseIndex];
  const targetSwaraId = currentPhrase[stepIndex];
  const shrutiFrequency = getFrequencyFromNote(`${shruti}4`);
  const allowedSwaras = useMemo(() => {
    const ids = new Set([
      ...selectedRaga.arohana,
      ...selectedRaga.avarohana,
    ]);
    return CARNATIC_SWARAS.filter((swara) => ids.has(swara.id));
  }, [selectedRaga]);

  useEffect(() => {
    phraseIndexRef.current = phraseIndex;
    stepIndexRef.current = stepIndex;
    selectedRagaRef.current = selectedRagaId;
  }, [phraseIndex, selectedRagaId, stepIndex]);

  const resetPractice = useCallback(() => {
    historyRef.current = [];
    advancePendingRef.current = false;
    setPhraseIndex(0);
    setStepIndex(0);
    setDetectedSwaraId("");
    setCents(0);
    setFeedback({
      tone: "idle",
      title: "Start the phrase",
      detail: "Sing the highlighted swara slowly and hold it steady.",
    });
  }, []);

  const moveToNextStep = useCallback(() => {
    const phrase = activePhrases[phraseIndexRef.current];
    advancePendingRef.current = false;

    if (stepIndexRef.current < phrase.length - 1) {
      setStepIndex((current) => current + 1);
      return;
    }

    setStepIndex(0);
    setPhraseIndex((current) => (current + 1) % activePhrases.length);
  }, [activePhrases]);

  const updateDetectedSwara = useCallback(
    (pitch) => {
      const activeRaga = RAGAS[selectedRagaRef.current];
      if (advancePendingRef.current) {
        return;
      }

      const phrase = activePhrases[phraseIndexRef.current];
      const targetId = phrase[stepIndexRef.current];
      const target = swaraById[targetId];
      const activeAllowedIds = new Set([
        ...activeRaga.arohana,
        ...activeRaga.avarohana,
      ]);
      const nearest = getNearestCarnaticSwaraAbsolute(
        pitch,
        shrutiFrequency,
        CARNATIC_SWARAS
      );

      historyRef.current.push(nearest.id);
      if (historyRef.current.length > STABLE_HISTORY_SIZE) {
        historyRef.current.shift();
      }

      const stableId = getStableValue(historyRef.current, REQUIRED_STABLE_COUNT);
      if (!stableId) {
        setFeedback({
          tone: "idle",
          title: "Listening",
          detail: "Hold the note a little longer.",
        });
        return;
      }

      const stableSwara = swaraById[stableId];
      const centsFromTarget = nearest.cents + (stableSwara.cents - target.cents);
      const isCorrect =
        stableId === targetId && Math.abs(centsFromTarget) <= CORRECT_CENTS_THRESHOLD;

      setDetectedSwaraId(stableId);
      setCents(centsFromTarget);

      if (isCorrect) {
        advancePendingRef.current = true;
        recordRagaPractice(activeRaga.name);
        setFeedback({
          tone: "perfect",
          title: "Good raga swara",
          detail: `${stableSwara.display} fits ${activeRaga.name}. Move to the next swara.`,
        });
        historyRef.current = [];
        window.setTimeout(moveToNextStep, 350);
        return;
      }

      if (!activeAllowedIds.has(stableId)) {
        setFeedback({
          tone: "wrong",
          title: "Outside the raga",
          detail: `${stableSwara.display} is not in ${activeRaga.name}. Aim for ${target.display}.`,
        });
        return;
      }

      setFeedback({
        tone: "adjust",
        title: stableSwara.cents < target.cents ? "Sing higher" : "Sing lower",
        detail: `You sang ${stableSwara.display}. The phrase needs ${target.display}.`,
      });
    },
    [activePhrases, moveToNextStep, shrutiFrequency]
  );

  const startListening = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      const audioContext = new AudioContextClass();
      const source = audioContext.createMediaStreamSource(stream);
      const analyser = audioContext.createAnalyser();
      const detector = PitchDetector.forFloat32Array(DEFAULT_FRAME_SIZE);
      const input = new Float32Array(detector.inputLength);

      analyser.fftSize = DEFAULT_FRAME_SIZE;
      source.connect(analyser);
      streamRef.current = stream;
      audioContextRef.current = audioContext;
      setIsListening(true);

      const detect = () => {
        analyser.getFloatTimeDomainData(input);
        const [pitch, clarity] = detector.findPitch(input, audioContext.sampleRate);

        if (isUsablePitch(pitch, clarity, { clarityThreshold: 0.92, minPitch: 70, maxPitch: 1400 })) {
          updateDetectedSwara(pitch);
        }

        animationRef.current = requestAnimationFrame(detect);
      };

      detect();
    } catch (error) {
      setFeedback({
        tone: "wrong",
        title: "Microphone needed",
        detail: "Allow microphone access to practice raga phrases.",
      });
    }
  }, [updateDetectedSwara]);

  const stopListening = useCallback(() => {
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
    }

    if (audioContextRef.current) {
      audioContextRef.current.close();
    }

    animationRef.current = null;
    streamRef.current = null;
    audioContextRef.current = null;
    setIsListening(false);
  }, []);

  useEffect(() => stopListening, [stopListening]);

  const playTarget = () => {
    const target = swaraById[targetSwaraId];
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    const context = new AudioContextClass();
    const oscillator = context.createOscillator();
    const gain = context.createGain();

    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(
      getFrequencyFromCents(shrutiFrequency, target.cents),
      context.currentTime
    );
    gain.gain.setValueAtTime(0.0001, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.22, context.currentTime + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 1.05);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + 1.1);
  };

  const handleRagaChange = (ragaId) => {
    setSelectedRagaId(ragaId);
    setSelectedLesson(null);
    resetPractice();
  };

  const handleLessonSelect = (lesson) => {
    setSelectedRagaId(lesson.ragaId);
    setSelectedLesson(lesson);
    resetPractice();
  };

  const handleShrutiChange = (event) => {
    setShruti(event.target.value);
    resetPractice();
  };

  return (
    <main className="raga-page">
      <section className="raga-hero">
        <div>
          <p className="eyebrow">Carnatic Raga Practice</p>
          <h1>Raga phrases</h1>
          <p className="hero-copy">
            Practice arohana, avarohana, and short sancharas one swara at a time.
          </p>
        </div>

        <div className="raga-controls">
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

          <button type="button" onClick={playTarget}>
            Reference
          </button>
        </div>
      </section>

      <section className="raga-layout">
        <div className="raga-main-panel">
          <ShrutiDrone shrutiFrequency={shrutiFrequency} />

          <TalaMetronome />

          <GuidedLessons
            lessons={GUIDED_LESSONS}
            onSelect={handleLessonSelect}
            selectedLessonId={selectedLesson?.id}
          />

          <RagaSelector
            onSelect={handleRagaChange}
            ragas={Object.values(RAGAS)}
            selectedRagaId={selectedRagaId}
          />

          <RagaScale
            arohana={selectedRaga.arohana}
            avarohana={selectedRaga.avarohana}
            swaraById={swaraById}
          />

          <PhrasePracticeCard
            cents={cents}
            detectedSwara={swaraById[detectedSwaraId]?.display || "--"}
            feedback={feedback}
            isListening={isListening}
            onStart={startListening}
            onStop={stopListening}
            phrase={currentPhrase}
            phraseIndex={phraseIndex}
            stepIndex={stepIndex}
            swaraById={swaraById}
            targetSwara={swaraById[targetSwaraId].display}
          />
        </div>

        <aside className="raga-side-panel">
          <div className="raga-info-card">
            <span>Selected raga</span>
            <strong>{selectedRaga.name}</strong>
            <p>{selectedRaga.melakarta}</p>
          </div>

          <div className="raga-info-card">
            <span>Allowed swaras</span>
            <div className="allowed-swaras">
              {allowedSwaras.map((swara) => (
                <b key={swara.id}>{swara.display}</b>
              ))}
            </div>
          </div>
        </aside>
      </section>
    </main>
  );
}

export default RagaPractice;
