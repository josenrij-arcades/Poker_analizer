"use client";
export const dynamic = "force-dynamic";

import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import { calcResultadoTotal, calcManosJugadas, calcBB100 } from "../lib/stats";

export default function HomePage() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [hands7d, setHands7d] = useState([]);
  const [tip, setTip] = useState(null);

  useEffect(() => {
    cargarTodo();
  }, []);

  async function cargarTodo() {
    const { data: authData } = await supabase.auth.getUser();
    const u = authData?.user || null;
    setUser(u);
    if (!u) return;

    const { data: profileData } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", u.id)
      .single();
    if (!profileData || !profileData.username) {
      window.location.href = "/onboarding";
      return;
    }
    setProfile(profileData);

    const sieteDiasAtras = new Date();
    sieteDiasAtras.setDate(sieteDiasAtras.getDate() - 7);

    const { data: handsData } = await supabase
      .from("hands")
      .select("*")
      .gte("created_at", sieteDiasAtras.toISOString());
    setHands7d(handsData || []);

    const { data: articles } = await supabase.from("theory_articles").select("*");
    if (articles && articles.length > 0) {
      setTip(articles[Math.floor(Math.random() * articles.length)]);
    }
  }

  async function cerrarSesion() {
    await supabase.auth.signOut();
    window.location.href = "/login";
  }

  if (!user) {
    return (
      <div className="card hero-card">
        <div className="hero-content">
          <span className="eyebrow">EVLab · Poker Study Lab</span>
          <h1>Tu coach personal de póker.</h1>
          <p className="hero-subtitle">
            Analiza manos, estudia rangos, revisa torneos y convierte cada spot en una lección clara.
          </p>
          <div className="hero-actions">
            <a href="/login" className="btn btn-primary">Entrar a EVLab →</a>
          </div>
        </div>
      </div>
    );
  }

  const resultado7d = calcResultadoTotal(hands7d);
  const manos7d = calcManosJugadas(hands7d);
  const bb100_7d = calcBB100(hands7d);

  const bankroll = profile?.bankroll || 0;
  const objetivo = profile?.bankroll_objetivo || 0;
  const progreso = objetivo > 0 ? Math.min((bankroll / objetivo) * 100, 100) : null;

  const displayName = profile?.username || user.email;
  const playerMeta = [
    profile?.format_principal,
    profile?.tipo_jugador,
    profile?.stakes_played?.length ? profile.stakes_played.join(", ") : null,
  ].filter(Boolean).join(" · ");

  return (
    <div>
      <section className="card hero-card">
        <div className="hero-content">
          <span className="eyebrow">EVLab Coach</span>
          <h1>Hola, {displayName} 👋</h1>
          <p className="hero-subtitle">
            {playerMeta || "Tu laboratorio de estudio está listo."}
            <br />
            ¿Qué quieres mejorar hoy?
          </p>

          <div className="hero-actions">
            <a href="/hands" className="btn btn-primary">🧠 Analizar mano</a>
            <a href="/rangos" className="btn btn-secondary">📚 Revisar rangos</a>
            <a href="/mtt" className="btn btn-secondary">🏆 Analizar MTT</a>
            <button onClick={cerrarSesion} className="btn btn-ghost">Salir</button>
          </div>
        </div>
      </section>

      <div className="section-head">
        <div>
          <h2>Tu progreso reciente</h2>
          <p>Resumen de los últimos 7 días.</p>
        </div>
      </div>

      <section className="grid grid-3">
        <div className="metric-card">
          <span className="stat-label">Manos analizadas</span>
          <div className="stat-value">{manos7d}</div>
          <p className="muted">Esta semana</p>
        </div>

        <div className="metric-card">
          <span className="stat-label">Resultado BB</span>
          <div className={`stat-value ${resultado7d >= 0 ? "pos" : "neg"}`}>
            {resultado7d >= 0 ? "+" : ""}{resultado7d.toFixed(2)}
          </div>
          <p className="muted">Suma de manos cargadas</p>
        </div>

        <div className="metric-card">
          <span className="stat-label">BB/100</span>
          <div className={`stat-value ${bb100_7d >= 0 ? "pos" : "neg"}`}>
            {bb100_7d >= 0 ? "+" : ""}{bb100_7d.toFixed(2)}
          </div>
          <p className="muted">Rendimiento estimado</p>
        </div>
      </section>

      <div className="section-head">
        <div>
          <h2>Acciones rápidas</h2>
          <p>Entra directo a lo que más valor genera.</p>
        </div>
      </div>

      <section className="grid grid-4">
        <a href="/hands" className="action-card">
          <div className="action-icon">🧠</div>
          <h3>Quick Hand Review</h3>
          <p>Sube una captura y recibe análisis calle por calle.</p>
        </a>

        <a href="/rangos" className="action-card">
          <div className="action-icon">📚</div>
          <h3>Rangos</h3>
          <p>Consulta aperturas por posición antes o después de jugar.</p>
        </a>

        <a href="/mtt" className="action-card">
          <div className="action-icon">🏆</div>
          <h3>MTT Analyzer</h3>
          <p>Revisa estadísticas, leaks y consejos de torneo.</p>
        </a>

        <a href="/tools" className="action-card">
          <div className="action-icon">🧮</div>
          <h3>Calculadoras</h3>
          <p>BB, ICM, equity y herramientas de estudio.</p>
        </a>
      </section>

      {manos7d === 0 && (
        <section className="card" style={{ marginTop: "1.25rem" }}>
          <span className="stat-label">Siguiente mejor acción</span>
          <h2 style={{ marginTop: ".5rem" }}>Carga tu primera mano de la semana</h2>
          <p className="muted">
            EVLab empieza a generar más valor cuando acumulas spots reales. Sube una mano difícil y úsala como punto de partida.
          </p>
          <a href="/hands" className="btn btn-primary">Analizar primera mano →</a>
        </section>
      )}

      {objetivo > 0 && (
        <section className="card" style={{ marginTop: "1.25rem" }}>
          <div className="section-head" style={{ marginTop: 0 }}>
            <div>
              <h2>Bankroll</h2>
              <p>Seguimiento contra tu objetivo.</p>
            </div>
          </div>

          <div className="stat-row" style={{ marginBottom: "1rem" }}>
            <div className="stat-block">
              <span className="stat-label">Actual</span>
              <span className="stat-value">{profile.moneda || "USD"} {bankroll}</span>
            </div>
            <div className="stat-block">
              <span className="stat-label">Objetivo</span>
              <span className="stat-value">{profile.moneda || "USD"} {objetivo}</span>
            </div>
          </div>

          <div className="progress-wrap">
            <div className="progress-bar" style={{ width: `${progreso}%` }} />
          </div>

          <p className="muted">
            {progreso?.toFixed(0)}% de tu objetivo
          </p>
        </section>
      )}

      {tip && (
        <section className="card">
          <span className="stat-label">Concepto para estudiar hoy</span>
          <h2 style={{ marginTop: ".5rem" }}>{tip.title}</h2>
          <p className="muted">{tip.content}</p>
        </section>
      )}
    </div>
  );
}
