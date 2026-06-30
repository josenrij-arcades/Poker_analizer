"use client";

import { useState } from "react";
import { supabase } from "../../lib/supabaseClient";

function getCoachScore(gto) {
  const scores = [
    gto?.preflop?.score,
    gto?.flop?.score,
    gto?.turn?.score,
    gto?.river?.score,
  ].filter((n) => typeof n === "number");

  if (!scores.length) return null;
  return Number((scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1));
}

export default function FeedbackCard({ user, gto }) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  if (!user || !gto || sent) {
    return sent ? (
      <div className="feedback-card success">
        <h3>❤️ Gracias por tu feedback</h3>
        <p className="muted">Tu opinión ayuda a mejorar EVLab.</p>
      </div>
    ) : null;
  }

  async function enviarFeedback() {
    setError("");

    if (!rating) {
      setError("Selecciona una calificación.");
      return;
    }

    setSending(true);

    const { error } = await supabase.from("analysis_feedback").insert({
      user_id: user.id,
      rating,
      comment: comment.trim() || null,
      coach_score: getCoachScore(gto),
      analysis_type: "hand",
      version: "v0.3.0",
    });

    setSending(false);

    if (error) {
      setError(error.message);
      return;
    }

    setSent(true);
  }

  return (
    <div className="feedback-card">
      <span className="stat-label">Feedback Beta</span>
      <h3>¿Qué tan útil fue este análisis?</h3>

      <div className="star-row">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            className={rating >= n ? "star active" : "star"}
            onClick={() => setRating(n)}
            aria-label={`${n} estrellas`}
          >
            ★
          </button>
        ))}
      </div>

      <textarea
        rows={3}
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder="Comentario opcional: ¿qué te gustó o qué mejorarías?"
      />

      <button type="button" onClick={enviarFeedback} disabled={sending}>
        {sending ? "Enviando..." : "Enviar feedback"}
      </button>

      {error && <p style={{ color: "var(--danger)", marginTop: ".75rem" }}>{error}</p>}
    </div>
  );
}
