import { useRef, useState } from "react";

export default function TitleCard({
  title,
  onSave,
  onSkip,
  disabled = false,
}) {
  const startX = useRef(null);
  const [offset, setOffset] = useState(0);

  const swipeEnabled = Boolean(onSave && onSkip);

  function handlePointerDown(event) {
    if (!swipeEnabled || disabled) return;
    if (!event.isPrimary || event.button !== 0) return;

    startX.current = event.clientX;
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function handlePointerMove(event) {
    if (startX.current === null) return;

    setOffset(event.clientX - startX.current);
  }

  function resetDrag() {
    startX.current = null;
    setOffset(0);
  }

  function handlePointerUp(event) {
    if (startX.current === null) return;

    const distance = event.clientX - startX.current;
    resetDrag();

    if (disabled) return;

    if (distance > 100) {
      onSave();
    } else if (distance < -100) {
      onSkip();
    }
  }

  return (
    <div className="card-wrapper">
      <article
        className={`title-card ${
          swipeEnabled ? "swipe-card" : ""
        }`}
        style={{
          transform: `translateX(${offset}px) rotate(${
            offset / 25
          }deg)`,
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={resetDrag}
        onLostPointerCapture={resetDrag}
      >
        <div className="poster-placeholder" aria-hidden="true">
          {title.title.slice(0, 1)}
        </div>

        <div className="card-content">
          <p className="eyebrow">
            {title.media_type} · {title.release_year}
          </p>

          <h2>{title.title}</h2>

          <p>{title.description}</p>

          <p className="muted">
            {title.genres.join(" · ")}
          </p>
        </div>
      </article>

      {swipeEnabled && (
  <div className="actions">
    <button
      type="button"
      className="secondary"
      onClick={onSkip}
      disabled={disabled}
    >
      ← Skip
    </button>

    <button
      type="button"
      onClick={onSave}
      disabled={disabled}
    >
      Save →
    </button>
  </div>
)}
    </div>
  );
}