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
      <div className="card">
        <p style={{ color: "var(--slate)", textTransform: "uppercase", letterSpacing: "0.05em", fontSize: "0.8rem", marginBottom: "0.5rem" }}>
          Tu mesa, tus números
        </p>
        <h1 style={{ fontSize: "2.2rem", marginBottom: "0.5rem" }}>Poker Tracker</h1>
        <p style={{ color: "var(--slate)", marginBottom: "1.5rem" }}>
          Carga tus manos, lleva tu ROI y BB/100, y registra los leaks antes de que te cuesten buy-ins.
        </p>
        <a href="/login"><button>Entrar a mi mesa →</button></a>
      </div>
    );
  }

  const resultado7d = calcResultadoTotal(hands7d);
  const manos7d = calcManosJugadas(hands7d);
  const bb100_7d = calcBB100(hands7d);

  const bankroll = profile?.bankroll || 0;
  const objetivo = profile?.bankroll_objetivo || 0;
  const progreso = objetivo > 0 ? Math.min((bankroll / objetivo) * 100, 100) : null;

  return (
    <div>
      <div className="card">
        <h1 style={{ fontSize: "1.8rem", marginBottom: "0.25rem" }}>
          Hola, {profile?.username || user.email}
        </h1>
        <p style={{ color: "var(--slate)" }}>
          {profile?.format_principal || "Sin formato definido"}
          {profile?.tipo_jugador ? ` · ${profile.tipo_jugador}` : ""}
          {profile?.stakes_played?.length ? ` · ${profile.stakes_played.join(", ")}` : ""}
        </p>
        <button onClick={cerrarSesion} style={{ background: "transparent", color: "var(--cream)", border: "1px solid var(--line)", marginTop: "1rem" }}>
          Cerrar sesión
        </button>
      </div>

      {objetivo > 0 && (
        <div className="card">
          <h2>Bankroll</h2>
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
          <div style={{ background: "var(--felt-dark)", borderRadius: "6px", height: "10px", overflow: "hidden" }}>
            <div style={{ background: "var(--gold)", height: "100%", width: `${progreso}%`, transition: "width 0.3s ease" }} />
          </div>
          <p style={{ color: "var(--slate)", fontSize: "0.85rem", marginTop: "0.5rem" }}>
            {progreso?.toFixed(0)}% de tu objetivo
          </p>
        </div>
      )}

      <div className="card">
        <h2>Últimos 7 días</h2>
        <div className="stat-row">
          <div className="stat-block">
            <span className="stat-label">Manos</span>
            <span className="stat-value">{manos7d}</span>
          </div>
          <div className="stat-block">
            <span className="stat-label">Resultado (BB)</span>
            <span className={`stat-value ${resultado7d >= 0 ? "pos" : "neg"}`}>
              {resultado7d >= 0 ? "+" : ""}{resultado7d.toFixed(2)}
            </span>
          </div>
          <div className="stat-block">
            <span className="stat-label">BB/100</span>
            <span className={`stat-value ${bb100_7d >= 0 ? "pos" : "neg"}`}>
              {bb100_7d >= 0 ? "+" : ""}{bb100_7d.toFixed(2)}
            </span>
          </div>
        </div>
        {manos7d === 0 && (
          <p style={{ color: "var(--slate)", marginTop: "1rem" }}>
            No has cargado manos esta semana. <a href="/hands">Carga una aquí →</a>
          </p>
        )}
      </div>

      {tip && (
        <div className="card">
          <span className="stat-label">Tip del día</span>
          <h3 style={{ marginTop: "0.5rem" }}>{tip.title}</h3>
          <p style={{ color: "var(--slate)" }}>{tip.content}</p>
        </div>
      )}
    </div>
  );
}
