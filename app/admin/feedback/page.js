"use client";
export const dynamic = "force-dynamic";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "../../../lib/supabaseClient";

const ADMIN_EMAIL = "admin@gmail.com";

export default function AdminFeedbackPage() {
  const [feedback, setFeedback] = useState([]);
  const [profilesMap, setProfilesMap] = useState({});
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    cargarFeedback();
  }, []);

  async function cargarFeedback() {
    setLoading(true);
    setError("");

    const { data: authData } = await supabase.auth.getUser();
    const currentUser = authData?.user || null;

    if (!currentUser) {
      window.location.href = "/login";
      return;
    }

    if (currentUser.email !== ADMIN_EMAIL) {
      setError("No tienes permisos para ver esta página.");
      setLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from("analysis_feedback")
      .select("id,rating,comment,coach_score,analysis_type,version,created_at,user_id")
      .order("created_at", { ascending: false });

    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }

    const rows = data || [];
    setFeedback(rows);

    const userIds = [...new Set(rows.map((f) => f.user_id).filter(Boolean))];

    if (userIds.length > 0) {
      const { data: profiles } = await supabase
        .from("profiles")
        .select("id,username")
        .in("id", userIds);

      const map = {};
      (profiles || []).forEach((p) => {
        map[p.id] = p.username || p.id.slice(0, 8);
      });

      setProfilesMap(map);
    }

    setLoading(false);
  }

  const filteredFeedback = useMemo(() => {
    const now = new Date();
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(now.getDate() - 7);

    return feedback.filter((f) => {
      if (filter === "comments") return Boolean(f.comment?.trim());
      if (filter === "last7") return new Date(f.created_at) >= sevenDaysAgo;
      return true;
    });
  }, [feedback, filter]);

  const total = filteredFeedback.length;

  const avgRating = total
    ? filteredFeedback.reduce((sum, f) => sum + Number(f.rating || 0), 0) / total
    : 0;

  const feedbackWithCoachScore = filteredFeedback.filter(
    (f) => f.coach_score !== null && f.coach_score !== undefined
  );

  const avgCoachScore = feedbackWithCoachScore.length
    ? feedbackWithCoachScore.reduce((sum, f) => sum + Number(f.coach_score || 0), 0) /
      feedbackWithCoachScore.length
    : 0;

  const stars = [5, 4, 3, 2, 1].map((n) => ({
    rating: n,
    count: filteredFeedback.filter((f) => Number(f.rating) === n).length,
  }));

  if (loading) {
    return (
      <div className="card">
        <h2>Cargando feedback...</h2>
      </div>
    );
  }

  if (error) {
    return (
      <div className="card">
        <h2>Admin Feedback</h2>
        <p style={{ color: "var(--danger)" }}>{error}</p>
      </div>
    );
  }

  return (
    <div>
      <section className="card admin-compact-hero">
        <span className="eyebrow">EVLab Admin</span>
        <h1>Feedback de EVCoach</h1>
        <p className="hero-subtitle">
          Revisa qué tan útiles están siendo los análisis para los beta testers.
        </p>
      </section>

      <section className="grid grid-3">
        <div className="metric-card">
          <span className="stat-label">💬 Feedback recibido</span>
          <div className="stat-value">{total}</div>
        </div>

        <div className="metric-card">
          <span className="stat-label">⭐ Rating promedio</span>
          <div className="stat-value">{avgRating ? avgRating.toFixed(1) : "—"}</div>
        </div>

        <div className="metric-card">
          <span className="stat-label">🧠 Coach Score promedio</span>
          <div className="stat-value">{avgCoachScore ? avgCoachScore.toFixed(1) : "—"}</div>
          <div className="score-mini-track">
            <div className="score-mini-fill" style={{ width: `${Math.min(avgCoachScore * 10, 100)}%` }} />
          </div>
        </div>
      </section>

      <section className="card" style={{ marginTop: "1.25rem" }}>
        <div className="admin-filter-row">
          <button className={filter === "all" ? "btn btn-primary" : "btn btn-secondary"} onClick={() => setFilter("all")}>
            Todos
          </button>
          <button className={filter === "comments" ? "btn btn-primary" : "btn btn-secondary"} onClick={() => setFilter("comments")}>
            Con comentario
          </button>
          <button className={filter === "last7" ? "btn btn-primary" : "btn btn-secondary"} onClick={() => setFilter("last7")}>
            Últimos 7 días
          </button>
        </div>
      </section>

      <section className="card">
        <h2>Distribución</h2>
        <div className="feedback-bars">
          {stars.map((s) => {
            const pct = total ? (s.count / total) * 100 : 0;
            return (
              <div key={s.rating} className="feedback-bar-row">
                <span>{s.rating} ⭐</span>
                <div className="feedback-bar-track">
                  <div className="feedback-bar-fill" style={{ width: `${pct}%` }} />
                </div>
                <strong>{s.count}</strong>
              </div>
            );
          })}
        </div>
      </section>

      <section className="card">
        <h2>Comentarios recientes</h2>

        {filteredFeedback.length === 0 && (
          <p className="muted">No hay feedback para este filtro.</p>
        )}

        <div className="admin-feedback-list">
          {filteredFeedback.map((f) => (
            <div key={f.id} className="admin-feedback-item">
              <div className="admin-feedback-top">
                <strong>{"⭐".repeat(Number(f.rating || 0))}</strong>
                <span className="muted">{new Date(f.created_at).toLocaleString()}</span>
              </div>

              <p>{f.comment || <span className="muted">Sin comentario.</span>}</p>

              <div className="admin-feedback-meta">
                <span>{profilesMap[f.user_id] || f.user_id?.slice(0, 8) || "Usuario"}</span>
                <span>Coach Score: {f.coach_score ?? "—"}</span>
                <span>{f.version || "sin versión"}</span>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
