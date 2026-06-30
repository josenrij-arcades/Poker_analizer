"use client";

function getScoreMeta(score) {
  if (score >= 9) return { label: "Excelente", emoji: "🟢", className: "score-excellent" };
  if (score >= 8) return { label: "Muy sólido", emoji: "🔵", className: "score-solid" };
  if (score >= 6) return { label: "Correcto", emoji: "🟡", className: "score-ok" };
  if (score >= 4) return { label: "Mejorable", emoji: "🟠", className: "score-warning" };
  return { label: "Requiere trabajo", emoji: "🔴", className: "score-danger" };
}

function scoreAvg(gto) {
  const scores = [
    gto?.preflop?.score,
    gto?.flop?.score,
    gto?.turn?.score,
    gto?.river?.score,
  ].filter((n) => typeof n === "number");

  if (!scores.length) return null;
  return scores.reduce((a, b) => a + b, 0) / scores.length;
}

function pickBestStreet(gto) {
  const streets = [
    ["Preflop", gto?.preflop],
    ["Flop", gto?.flop],
    ["Turn", gto?.turn],
    ["River", gto?.river],
  ].filter(([, v]) => typeof v?.score === "number");

  if (!streets.length) return null;
  return streets.sort((a, b) => b[1].score - a[1].score)[0];
}

function pickWorstStreet(gto) {
  const streets = [
    ["Preflop", gto?.preflop],
    ["Flop", gto?.flop],
    ["Turn", gto?.turn],
    ["River", gto?.river],
  ].filter(([, v]) => typeof v?.score === "number");

  if (!streets.length) return null;
  return streets.sort((a, b) => a[1].score - b[1].score)[0];
}

function StreetAnalysis({ name, data }) {
  if (!data) return null;

  const score = typeof data.score === "number" ? data.score : null;
  const meta = score !== null ? getScoreMeta(score) : null;

  return (
    <div className="street-card">
      <div>
        <span className="stat-label">{name}</span>
        <h3>{meta ? `${meta.emoji} ${meta.label}` : "Sin score"}</h3>
      </div>

      <div className="street-score">
        {score !== null ? `${score}/10` : "—"}
      </div>

      {data.comment && <p className="muted">{data.comment}</p>}
    </div>
  );
}

export default function CoachResult({ gto }) {
  if (!gto) return null;

  const avg = scoreAvg(gto);
  const meta = avg !== null ? getScoreMeta(avg) : null;
  const best = pickBestStreet(gto);
  const worst = pickWorstStreet(gto);
  const scorePercent = avg !== null ? Math.min(Math.max(avg * 10, 0), 100) : 0;

  return (
    <section className="coach-result">
      <div className="coach-score-card">
        <span className="eyebrow">Resultado EVCoach</span>
        <h2>Coach Score</h2>

        <div className="coach-score-number">
          {avg !== null ? avg.toFixed(1) : "—"}
        </div>

        <div className="coach-score-label">
          {meta ? `${meta.emoji} ${meta.label}` : "Análisis generado"}
        </div>

        <div className="score-bar">
          <div className="score-bar-fill" style={{ width: `${scorePercent}%` }} />
        </div>

        {gto.overall_comment && (
          <p className="coach-summary">
            🧠 {gto.overall_comment}
          </p>
        )}
      </div>

      <div className="grid grid-2">
        {best && (
          <div className="highlight-card">
            <span className="stat-label">🏆 Lo mejor de tu mano</span>
            <h3>{best[0]}</h3>
            <p className="muted">{best[1]?.comment || "Fue la calle mejor evaluada por EVCoach."}</p>
          </div>
        )}

        {worst && (
          <div className="highlight-card warning">
            <span className="stat-label">⚠ Punto crítico</span>
            <h3>{worst[0]}</h3>
            <p className="muted">{worst[1]?.comment || "Aquí está la principal oportunidad de mejora."}</p>
          </div>
        )}
      </div>

      {gto.recommended_lesson_slug && gto.recommended_lesson_title && (
        <div className="study-card">
          <span className="stat-label">📚 Qué estudiar ahora</span>
          <h3>{gto.recommended_lesson_title}</h3>
          <p className="muted">EVCoach detectó que este concepto puede ayudarte a corregir spots similares.</p>
          <a href={`/teoria?slug=${gto.recommended_lesson_slug}`} className="btn btn-secondary">
            Ver lección →
          </a>
        </div>
      )}

      <div className="card">
        <div className="section-head" style={{ marginTop: 0 }}>
          <div>
            <h2>Análisis completo</h2>
            <p>Detalle calle por calle.</p>
          </div>
        </div>

        <div className="street-list">
          <StreetAnalysis name="Preflop" data={gto.preflop} />
          <StreetAnalysis name="Flop" data={gto.flop} />
          <StreetAnalysis name="Turn" data={gto.turn} />
          <StreetAnalysis name="River" data={gto.river} />
        </div>
      </div>
    </section>
  );
}
