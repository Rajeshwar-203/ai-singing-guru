import React, { useEffect, useRef, useState } from "react";

import "./RecordingPanel.css";

function RecordingPanel() {
  const [recordingUrl, setRecordingUrl] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);

  const stopRecording = () => {
    if (mediaRecorderRef.current?.state === "recording") {
      mediaRecorderRef.current.stop();
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
    }

    setIsRecording(false);
  };

  const startRecording = async () => {
    if (recordingUrl) {
      URL.revokeObjectURL(recordingUrl);
      setRecordingUrl("");
    }

    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const mediaRecorder = new MediaRecorder(stream);

    chunksRef.current = [];
    streamRef.current = stream;
    mediaRecorderRef.current = mediaRecorder;

    mediaRecorder.addEventListener("dataavailable", (event) => {
      if (event.data.size > 0) {
        chunksRef.current.push(event.data);
      }
    });

    mediaRecorder.addEventListener("stop", () => {
      const blob = new Blob(chunksRef.current, { type: "audio/webm" });
      setRecordingUrl(URL.createObjectURL(blob));
    });

    mediaRecorder.start();
    setIsRecording(true);
  };

  useEffect(() => {
    return () => {
      stopRecording();
      if (recordingUrl) {
        URL.revokeObjectURL(recordingUrl);
      }
    };
  }, [recordingUrl]);

  return (
    <section className="recording-panel">
      <div>
        <span>Recording playback</span>
        <strong>Review your singing</strong>
        <p>Record a take, then replay it against the song or tala.</p>
      </div>

      <button type="button" onClick={isRecording ? stopRecording : startRecording}>
        {isRecording ? "Stop Recording" : "Record Take"}
      </button>

      {recordingUrl && <audio controls src={recordingUrl} />}
    </section>
  );
}

export default RecordingPanel;
