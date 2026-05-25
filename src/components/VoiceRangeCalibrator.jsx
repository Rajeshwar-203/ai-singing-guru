import React, { useEffect, useMemo, useRef, useState } from "react";
import { PitchDetector } from "pitchy";

import {
  getNoteFromFrequency,
  getRecommendedShruti,
} from "../utils/swara";

import "./VoiceRangeCalibrator.css";

const CLARITY_THRESHOLD = 0.92;
const FRAME_SIZE = 2048;
const MIN_PITCH = 65;
const MAX_PITCH = 1200;

function formatFrequency(frequency) {
  return frequency ? `${frequency.toFixed(1)} Hz` : "--";
}

function VoiceRangeCalibrator({ onSave, voice }) {
  const [highestFrequency, setHighestFrequency] = useState(voice.highestFrequency);
  const [isListening, setIsListening] = useState(false);
  const [lowestFrequency, setLowestFrequency] = useState(voice.lowestFrequency);
  const [status, setStatus] = useState("Sing your lowest and highest comfortable notes.");

  const animationRef = useRef(null);
  const contextRef = useRef(null);
  const streamRef = useRef(null);

  const recommendedShruti = useMemo(
    () => getRecommendedShruti(lowestFrequency, highestFrequency),
    [highestFrequency, lowestFrequency]
  );

  const stopCalibration = () => {
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
    }

    if (contextRef.current) {
      contextRef.current.close();
    }

    animationRef.current = null;
    streamRef.current = null;
    contextRef.current = null;
    setIsListening(false);
  };

  const startCalibration = async () => {
    try {
      setLowestFrequency(null);
      setHighestFrequency(null);
      setStatus("Listening. Glide from low to high without strain.");

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      const context = new AudioContextClass();
      const source = context.createMediaStreamSource(stream);
      const analyser = context.createAnalyser();
      const detector = PitchDetector.forFloat32Array(FRAME_SIZE);
      const input = new Float32Array(detector.inputLength);

      analyser.fftSize = FRAME_SIZE;
      source.connect(analyser);
      streamRef.current = stream;
      contextRef.current = context;
      setIsListening(true);

      const detect = () => {
        analyser.getFloatTimeDomainData(input);
        const [pitch, clarity] = detector.findPitch(input, context.sampleRate);

        if (clarity > CLARITY_THRESHOLD && pitch > MIN_PITCH && pitch < MAX_PITCH) {
          setLowestFrequency((current) => (current ? Math.min(current, pitch) : pitch));
          setHighestFrequency((current) => (current ? Math.max(current, pitch) : pitch));
        }

        animationRef.current = requestAnimationFrame(detect);
      };

      detect();
    } catch (error) {
      setStatus("Microphone access is needed to calibrate your vocal range.");
      setIsListening(false);
    }
  };

  const saveRange = () => {
    if (!lowestFrequency || !highestFrequency) {
      setStatus("Capture a low and high note before saving.");
      return;
    }

    onSave({
      highestFrequency,
      lowestFrequency,
      recommendedShruti,
    });
    setStatus("Saved your vocal range and recommended shruti.");
  };

  useEffect(() => stopCalibration, []);

  return (
    <section className="voice-calibrator">
      <div className="voice-calibrator-header">
        <div>
          <span>Voice calibration</span>
          <strong>Find your comfortable range</strong>
          <p>{status}</p>
        </div>

        <button type="button" onClick={isListening ? stopCalibration : startCalibration}>
          {isListening ? "Stop" : "Start"}
        </button>
      </div>

      <div className="voice-range-grid">
        <div>
          <span>Lowest</span>
          <strong>{getNoteFromFrequency(lowestFrequency)}</strong>
          <p>{formatFrequency(lowestFrequency)}</p>
        </div>
        <div>
          <span>Highest</span>
          <strong>{getNoteFromFrequency(highestFrequency)}</strong>
          <p>{formatFrequency(highestFrequency)}</p>
        </div>
        <div>
          <span>Suggested shruti</span>
          <strong>{recommendedShruti}</strong>
          <p>Use this as a starting Sa.</p>
        </div>
      </div>

      <button className="save-range-button" type="button" onClick={saveRange}>
        Save Range
      </button>
    </section>
  );
}

export default VoiceRangeCalibrator;
