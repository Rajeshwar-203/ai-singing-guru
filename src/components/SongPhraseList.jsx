import React from "react";

function SongPhraseList({ phrases }) {
  return (
    <section className="song-phrases">
      <span>Detected phrases</span>
      {phrases.length > 0 ? (
        <div>
          {phrases.slice(0, 6).map((phrase) => (
            <p key={`${phrase.index}-${phrase.start}`}>
              <b>
                {phrase.start.toFixed(1)}s - {phrase.end.toFixed(1)}s
              </b>
              <strong>{phrase.swaras.join(" ")}</strong>
            </p>
          ))}
        </div>
      ) : (
        <p className="empty-phrases">Upload a clear melody to find phrase groups.</p>
      )}
    </section>
  );
}

export default SongPhraseList;
