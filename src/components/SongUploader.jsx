import React from "react";

function SongUploader({ onFileSelected, status }) {
  return (
    <section className="song-uploader">
      <div>
        <span>Upload song</span>
        <strong>mp3 or wav</strong>
        <p>{status}</p>
      </div>

      <label className="upload-button">
        Choose File
        <input
          accept="audio/mpeg,audio/wav,audio/x-wav"
          onChange={(event) => onFileSelected(event.target.files?.[0])}
          type="file"
        />
      </label>
    </section>
  );
}

export default SongUploader;
