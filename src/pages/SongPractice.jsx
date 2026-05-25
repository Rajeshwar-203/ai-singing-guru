import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PitchDetector } from "pitchy";

import SongUploader from "../components/SongUploader";
import MelodyTimeline from "../components/MelodyTimeline";
import PracticeScoreCard from "../components/PracticeScoreCard";
import RecordingPanel from "../components/RecordingPanel";
import SongPhraseList from "../components/SongPhraseList";
import TalaMetronome from "../components/TalaMetronome";
import {
  CHROMATIC_NOTES,
  getFrequencyFromNote,
  getNearestSwaraInOctave,
} from "../utils/swara";
import {
  getRms,
  groupMelodyPhrases,
  isUsablePitch,
  smoothMelodyPoints,
} from "../utils/audio";
import { getProgress, recordSongPractice } from "../utils/progress";

import "./SongPractice.css";

const ANALYSIS_FRAME_SIZE = 2048;
const ANALYSIS_HOP_SIZE = 4096;
const MATCH_THRESHOLD_CENTS = 45;
const NOISE_GATE_RMS = 0.012;

function mixToMono(audioBuffer) {
  const sampleCount = audioBuffer.length;
  const channelCount = audioBuffer.numberOfChannels;
  const mono = new Float32Array(sampleCount);

  for (let channel = 0; channel < channelCount; channel += 1) {
    const channelData = audioBuffer.getChannelData(channel);
    for (let index = 0; index < sampleCount; index += 1) {
      mono[index] += channelData[index] / channelCount;
    }
  }

  return mono;
}

function createPitchFrame(samples, startIndex) {
  const frame = new Float32Array(ANALYSIS_FRAME_SIZE);
  const endIndex = Math.min(startIndex + ANALYSIS_FRAME_SIZE, samples.length);

  for (let index = startIndex; index < endIndex; index += 1) {
    frame[index - startIndex] = samples[index];
  }

  return frame;
}

function summarizeSegments(points) {
  if (points.length === 0) {
    return [];
  }

  const segments = [];
  let current = {
    swara: points[0].swara,
    swaraId: points[0].swaraId,
    start: points[0].time,
    end: points[0].time,
    frequencies: [points[0].frequency],
  };

  for (let index = 1; index < points.length; index += 1) {
    const point = points[index];

    if (point.swaraId === current.swaraId) {
      current.end = point.time;
      current.frequencies.push(point.frequency);
    } else {
      segments.push(current);
      current = {
        swara: point.swara,
        swaraId: point.swaraId,
        start: point.time,
        end: point.time,
        frequencies: [point.frequency],
      };
    }
  }

  segments.push(current);

  return segments.map((segment) => ({
    ...segment,
    averageFrequency:
      segment.frequencies.reduce((sum, value) => sum + value, 0) /
      segment.frequencies.length,
  }));
}

function SongPractice() {
  const [songUrl, setSongUrl] = useState("");
  const [songName, setSongName] = useState("");
  const [shruti, setShruti] = useState(
    () => getProgress().voice.recommendedShruti || "C"
  );
  const [analysisStatus, setAnalysisStatus] = useState("Upload an mp3 or wav file.");
  const [melodyPoints, setMelodyPoints] = useState([]);
  const [currentTime, setCurrentTime] = useState(0);
  const [isPracticing, setIsPracticing] = useState(false);
  const [userSwara, setUserSwara] = useState("");
  const [score, setScore] = useState({
    attempts: 0,
    matches: 0,
    feedback: "Play a song and start practice.",
    tone: "idle",
  });

  const audioRef = useRef(null);
  const activePointRef = useRef(null);
  const micContextRef = useRef(null);
  const micStreamRef = useRef(null);
  const animationRef = useRef(null);
  const scoreRef = useRef(score);

  const shrutiFrequency = getFrequencyFromNote(`${shruti}4`);

  const melodySegments = useMemo(
    () => summarizeSegments(melodyPoints),
    [melodyPoints]
  );
  const melodyPhrases = useMemo(
    () => groupMelodyPhrases(melodyPoints),
    [melodyPoints]
  );

  const activePoint = useMemo(() => {
    if (melodyPoints.length === 0) {
      return null;
    }

    return melodyPoints.reduce((closest, point) => {
      const currentDistance = Math.abs(point.time - currentTime);
      const closestDistance = Math.abs(closest.time - currentTime);
      return currentDistance < closestDistance ? point : closest;
    }, melodyPoints[0]);
  }, [currentTime, melodyPoints]);

  useEffect(() => {
    activePointRef.current = activePoint;
  }, [activePoint]);

  useEffect(() => {
    scoreRef.current = score;
  }, [score]);

  const analyzeSong = async (file) => {
    if (!file) {
      return;
    }

    if (songUrl) {
      URL.revokeObjectURL(songUrl);
    }

    setSongName(file.name);
    setSongUrl(URL.createObjectURL(file));
    setMelodyPoints([]);
    setCurrentTime(0);
    setAnalysisStatus("Analyzing melody...");
    setScore({
      attempts: 0,
      matches: 0,
      feedback: "Melody analysis is running.",
      tone: "idle",
    });

    try {
      const arrayBuffer = await file.arrayBuffer();
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      const audioContext = new AudioContextClass();
      const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
      const samples = mixToMono(audioBuffer);
      const detector = PitchDetector.forFloat32Array(ANALYSIS_FRAME_SIZE);
      const points = [];

      for (
        let startIndex = 0;
        startIndex + ANALYSIS_FRAME_SIZE < samples.length;
        startIndex += ANALYSIS_HOP_SIZE
      ) {
        const frame = createPitchFrame(samples, startIndex);
        const [pitch, clarity] = detector.findPitch(frame, audioBuffer.sampleRate);

        if (
          getRms(frame) > NOISE_GATE_RMS &&
          isUsablePitch(pitch, clarity, { minPitch: 70, maxPitch: 1400 })
        ) {
          const nearest = getNearestSwaraInOctave(pitch, shrutiFrequency);
          points.push({
            cents: nearest.cents,
            frequency: pitch,
            swara: nearest.swara,
            swaraId: nearest.id,
            time: startIndex / audioBuffer.sampleRate,
          });
        }
      }

      await audioContext.close();

      const smoothedPoints = smoothMelodyPoints(points);

      setMelodyPoints(smoothedPoints);
      setAnalysisStatus(
        smoothedPoints.length > 0
          ? `Detected ${smoothedPoints.length} melody points and ${groupMelodyPhrases(smoothedPoints).length} phrase groups.`
          : "No clear melody was detected. Try a cleaner vocal or instrumental clip."
      );
    } catch (error) {
      setAnalysisStatus("Could not analyze this file. Try a valid mp3 or wav.");
    }
  };

  const stopPractice = useCallback((saveSession = true) => {
    if (saveSession) {
      recordSongPractice({
        attempts: scoreRef.current.attempts,
        matches: scoreRef.current.matches,
        songName: songName || "Song practice",
      });
    }

    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
    }

    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((track) => track.stop());
    }

    if (micContextRef.current) {
      micContextRef.current.close();
    }

    animationRef.current = null;
    micStreamRef.current = null;
    micContextRef.current = null;
    setIsPracticing(false);
  }, [songName]);

  const startPractice = async () => {
    if (melodyPoints.length === 0) {
      setScore((current) => ({
        ...current,
        feedback: "Upload and analyze a song first.",
        tone: "idle",
      }));
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      const audioContext = new AudioContextClass();
      const source = audioContext.createMediaStreamSource(stream);
      const analyser = audioContext.createAnalyser();
      const detector = PitchDetector.forFloat32Array(ANALYSIS_FRAME_SIZE);
      const input = new Float32Array(detector.inputLength);

      analyser.fftSize = ANALYSIS_FRAME_SIZE;
      source.connect(analyser);
      micStreamRef.current = stream;
      micContextRef.current = audioContext;
      setIsPracticing(true);

      const detect = () => {
        analyser.getFloatTimeDomainData(input);
        const [pitch, clarity] = detector.findPitch(input, audioContext.sampleRate);

        if (
          isUsablePitch(pitch, clarity, { minPitch: 70, maxPitch: 1400 }) &&
          activePointRef.current
        ) {
          const nearest = getNearestSwaraInOctave(pitch, shrutiFrequency);
          const comparisonPoint = activePointRef.current;
          const isMatch =
            nearest.id === comparisonPoint.swaraId &&
            Math.abs(nearest.cents - comparisonPoint.cents) <= MATCH_THRESHOLD_CENTS;

          setUserSwara(nearest.swara);
          setScore((current) => {
            const attempts = current.attempts + 1;
            const matches = current.matches + (isMatch ? 1 : 0);
            const accuracy = Math.round((matches / attempts) * 100);

            return {
              attempts,
              matches,
              feedback: isMatch
                ? `Matched ${comparisonPoint.swara}. Accuracy ${accuracy}%.`
                : `Aim for ${comparisonPoint.swara}; you sang ${nearest.swara}. Accuracy ${accuracy}%.`,
              tone: isMatch ? "perfect" : "adjust",
            };
          });
        }

        animationRef.current = requestAnimationFrame(detect);
      };

      detect();
    } catch (error) {
      setScore((current) => ({
        ...current,
        feedback: "Microphone access is needed for singing comparison.",
        tone: "idle",
      }));
      setIsPracticing(false);
    }
  };

  useEffect(() => {
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }

      if (micStreamRef.current) {
        micStreamRef.current.getTracks().forEach((track) => track.stop());
      }

      if (micContextRef.current) {
        micContextRef.current.close();
      }
    };
  }, []);

  useEffect(() => {
    setMelodyPoints([]);
    setAnalysisStatus(songName ? "Shruti changed. Re-upload or analyze again." : "Upload an mp3 or wav file.");
  }, [shruti, songName]);

  return (
    <main className="song-page">
      <section className="song-hero">
        <div>
          <p className="eyebrow">Song Practice</p>
          <h1>Learn melody as swaras</h1>
          <p className="hero-copy">
            Upload a practice track, extract the melodic pitch path, and compare
            your singing against the song timeline.
          </p>
        </div>

        <label className="shruti-control">
          Shruti
          <select value={shruti} onChange={(event) => setShruti(event.target.value)}>
            {CHROMATIC_NOTES.map((note) => (
              <option key={note} value={note}>
                {note}
              </option>
            ))}
          </select>
        </label>
      </section>

      <section className="song-layout">
        <div className="song-main-panel">
          <SongUploader onFileSelected={analyzeSong} status={analysisStatus} />

          {songUrl && (
            <div className="audio-panel">
              <div>
                <span>Loaded track</span>
                <strong>{songName}</strong>
              </div>

              <audio
                controls
                onTimeUpdate={(event) => setCurrentTime(event.currentTarget.currentTime)}
                ref={audioRef}
                src={songUrl}
              />
            </div>
          )}

          <MelodyTimeline
            activeTime={currentTime}
            duration={audioRef.current?.duration || 0}
            points={melodyPoints}
            segments={melodySegments}
          />
        </div>

        <aside className="song-side-panel">
          <TalaMetronome />

          <RecordingPanel />

          <SongPhraseList phrases={melodyPhrases} />

          <PracticeScoreCard
            activeSwara={activePoint?.swara || "--"}
            isPracticing={isPracticing}
            onStart={startPractice}
            onStop={stopPractice}
            score={score}
            userSwara={userSwara || "--"}
          />
        </aside>
      </section>
    </main>
  );
}

export default SongPractice;
