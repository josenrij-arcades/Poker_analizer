"use client";
export const dynamic = "force-dynamic";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "../../lib/supabaseClient";
import { RANGOS_POSICION, isHandInRange } from "../../lib/mttParser";

const RANKS = ["A", "K", "Q", "J", "T", "9", "8", "7", "6", "5", "4", "3", "2"];
const SUITS = ["s", "h", "d", "c"];
const SUIT_SYMBOL = { s: "♠", h: "♥", d: "♦", c: "♣" };
const SUIT_COLOR = { s: "#0a0a0b", h: "#ef4444", d: "#2563eb", c: "#16a34a" };
const POSICIONES = ["UTG", "MP", "CO", "BTN", "SB"];
const MANOS_POR_SESION = 20;

function generarCombos() {
  const combos = [];

  for (let i = 0; i < RANKS.length; i++) {
    for (let j = i; j < RANKS.length; j++) {
      if (i === j) {
        combos.push({ high: RANKS[i], low: RANKS[j], suited: false, pair: true });
      } else {
        combos.push({ high: RANKS[i], low: RANKS[j], suited: true, pair: false });
        combos.push({ high: RANKS[i], low: RANKS[j], suited: false, pair: false });
      }
    }
  }

  return combos;
}

function comboEnRango(combo, rango) {
  const s1 = "s";
  const s2 = combo.suited ? "s" : "h";
  return isHandInRange(combo.high, s1, combo.low, s2, rango);
}

function calcularBorderline(posicion, combos) {
  const orden = ["UTG", "MP", "CO", "BTN"];
  const rangoActual = RANGOS_POSICION[posicion];
  const idx = orden.indexOf(posicion);

  const masTight = idx > 0 ? RANGOS_POSICION[orden[idx - 1]] : null;
  const masLoose = idx >= 0 && idx < orden.length - 1 ? RANGOS_POSICION[orden[idx + 1]] : null;

  return combos.filter((c) => {
    const enActual = comboEnRango(c, rangoActual);

    if (masTight && enActual && !comboEnRango(c, masTight)) return true;
    if (masLoose && !enActual && comboEnRango(c, masLoose)) return true;

    if (posicion === "SB") {
      const enBTN = comboEnRango(c, RANGOS_POSICION.BTN);
      if (enActual !== enBTN) return true;
    }

    return false;
  });
}

function categoriaDeMano(combo) {
  if (combo.pair) {
    const v = RANKS.indexOf(combo.high);
    if (v <= 4) return "Par alto/medio";
    return "Par bajo";
  }

  const gap = RANKS.indexOf(combo.low) - RANKS.indexOf(combo.high);
  const esBroadway = RANKS.indexOf(combo.low) <= 4;

  if (combo.high === "A") return combo.suited ? "As suited" : "As offsuit";
  if (esBroadway) return combo.suited ? "Broadway suited" : "Broadway offsuit";
  if (combo.suited && gap === 1) return "Conector suited";
  if (combo.suited && gap === 2) return "Gapper suited";
  if (combo.suited) return "Suited";
  return "Offsuit";
}

function porcentajeApertura(rango, combos) {
  let total = 0;
  let dentro = 0;

  for (const c of combos) {
    const peso = c.pair ? 6 : c.suited ? 4 : 12;
    total += peso;
    if (comboEnRango(c, rango)) dentro += peso;
  }

  return (dentro / total) * 100;
}

function repartirMano(combos, borderlinePorPosicion) {
  const posicion = POSICIONES[Math.floor(Math.random() * POSICIONES.length)];
  const usarBorderline = Math.random() < 0.7;
  const pool =
    usarBorderline && borderlinePorPosicion[posicion]?.length > 0
      ? borderlinePorPosicion[posicion]
      : combos;

  const combo = pool[Math.floor(Math.random() * pool.length)];

  const suit1 = SUITS[Math.floor(Math.random() * 4)];
  let suit2;

  if (combo.suited) {
    suit2 = suit1;
  } else {
    do {
      suit2 = SUITS[Math.floor(Math.random() * 4)];
    } while (suit2 === suit1 && !combo.pair);

    if (combo.pair && suit2 === suit1) {
      suit2 = SUITS[(SUITS.indexOf(suit1) + 1) % 4];
    }
  }

  return { combo, posicion, suit1, suit2 };
}

function notacionCombo(combo) {
  if (combo.pair) return `${combo.high}${combo.low}`;
  return `${combo.high}${combo.low}${combo.suited ? "s" : "o"}`;
}

function Carta({ rank, suit }) {
  return (
    <div className="trainer-card" style={{ color: SUIT_COLOR[suit] }}>
      <div>
        <div>{rank}</div>
        <div>{SUIT_SYMBOL[suit]}</div>
      </div>
    </div>
  );
}

function MiniGrid({ posicion, manoActual }) {
  const rango = RANGOS_POSICION[posicion];

  return (
    <div>
      <div className="trainer-mini-grid">
        {RANKS.map((rowRank, i) =>
          RANKS.map((colRank, j) => {
            let label;
            let suited;

            if (i === j) {
              label = `${rowRank}${colRank}`;
              suited = false;
            } else if (i < j) {
              label = `${rowRank}${colRank}s`;
              suited = true;
            } else {
              label = `${colRank}${rowRank}o`;
              suited = false;
            }

            const high = i <= j ? rowRank : colRank;
            const low = i <= j ? colRank : rowRank;
            const enRango = isHandInRange(high, "s", low, suited ? "s" : "h", rango);

            const esActual =
              manoActual &&
              high === manoActual.combo.high &&
              low === manoActual.combo.low &&
              suited === manoActual.combo.suited &&
              (i === j) === manoActual.combo.pair;

            return (
              <div
                key={`${i}-${j}`}
                className="trainer-cell"
                style={{
                  background: esActual
                    ? "var(--warning)"
                    : enRango
                    ? "rgba(79,140,255,.9)"
                    : "rgba(7,11,18,.75)",
                  color: esActual || enRango ? "#020617" : "var(--muted-2)",
                  fontWeight: esActual ? 900 : 600,
                  outline: esActual ? "2px solid #facc15" : "none",
                }}
              >
                {label}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

function TrainerHero({ onStart }) {
  return (
    <section className="card hero-card trainer-hero">
      <div className="hero-content">
        <span className="eyebrow">EVLab Trainer</span>
        <h1>Entrena aperturas preflop.</h1>
        <p className="hero-subtitle">
          Practica spots cercanos al borde del rango. Decide rápido si abres o foldeas y recibe feedback inmediato.
        </p>
        <div className="hero-actions">
          <button type="button" onClick={onStart}>
            Iniciar sesión de {MANOS_POR_SESION} manos
          </button>
          <a href="/rangos" className="btn btn-secondary">
            Revisar rangos
          </a>
        </div>
      </div>
    </section>
  );
}

export default function TrainerPage() {
  const [user, setUser] = useState(null);
  const [enSesion, setEnSesion] = useState(false);
  const [manoActual, setManoActual] = useState(null);
  const [numeroMano, setNumeroMano] = useState(0);
  const [feedback, setFeedback] = useState(null);
  const [resultados, setResultados] = useState([]);
  const [racha, setRacha] = useState(0);
  const [mejorRacha, setMejorRacha] = useState(0);
  const [sesionTerminada, setSesionTerminada] = useState(false);
  const [sesionesGuardadas, setSesionesGuardadas] = useState([]);
  const [mensajeGuardado, setMensajeGuardado] = useState("");

  const combos = useMemo(() => generarCombos(), []);

  const borderlinePorPosicion = useMemo(() => {
    const map = {};
    for (const p of POSICIONES) map[p] = calcularBorderline(p, combos);
    return map;
  }, [combos]);

  const porcentajes = useMemo(() => {
    const map = {};
    for (const p of POSICIONES) map[p] = porcentajeApertura(RANGOS_POSICION[p], combos);
    return map;
  }, [combos]);

  useEffect(() => {
    init();
  }, []);

  async function init() {
    const { data: authData } = await supabase.auth.getUser();

    if (!authData?.user) {
      window.location.href = "/login";
      return;
    }

    setUser(authData.user);
    cargarSesiones();
  }

  async function cargarSesiones() {
    const { data } = await supabase
      .from("gto_sessions")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(10);

    setSesionesGuardadas(data || []);
  }

  function iniciarSesion() {
    setEnSesion(true);
    setSesionTerminada(false);
    setResultados([]);
    setNumeroMano(1);
    setFeedback(null);
    setRacha(0);
    setMejorRacha(0);
    setMensajeGuardado("");
    setManoActual(repartirMano(combos, borderlinePorPosicion));
  }

  function responder(decision) {
    if (feedback || !manoActual) return;

    const { combo, posicion } = manoActual;
    const rango = RANGOS_POSICION[posicion];
    const estaEnRango = comboEnRango(combo, rango);
    const respuestaCorrecta = estaEnRango ? "abrir" : "fold";
    const acierto = decision === respuestaCorrecta;
    const notacion = notacionCombo(combo);

    const registro = {
      mano: notacion,
      posicion,
      decision,
      correcta: respuestaCorrecta,
      acierto,
      categoria: categoriaDeMano(combo),
    };

    setResultados((prev) => [...prev, registro]);

    const nuevaRacha = acierto ? racha + 1 : 0;
    setRacha(nuevaRacha);
    setMejorRacha((prev) => Math.max(prev, nuevaRacha));

    setFeedback({
      acierto,
      correcta: respuestaCorrecta,
      notacion,
      categoria: categoriaDeMano(combo),
      pctApertura: porcentajes[posicion],
      explicacion: estaEnRango
        ? `${notacion} sí pertenece al rango de apertura de ${posicion}.`
        : `${notacion} no pertenece al rango de apertura de ${posicion}.`,
      tip: estaEnRango
        ? `Desde ${posicion} se abre aproximadamente el ${porcentajes[posicion].toFixed(0)}% de manos.`
        : `Desde ${posicion} conviene foldear esta mano para evitar spots dominados.`,
    });
  }

  function siguienteMano() {
    if (numeroMano >= MANOS_POR_SESION) {
      setSesionTerminada(true);
      setEnSesion(false);
      guardarSesion();
      return;
    }

    setNumeroMano((prev) => prev + 1);
    setFeedback(null);
    setManoActual(repartirMano(combos, borderlinePorPosicion));
  }

  async function guardarSesion() {
    const aciertos = resultados.filter((r) => r.acierto).length;
    const byPosition = {};

    for (const r of resultados) {
      if (!byPosition[r.posicion]) byPosition[r.posicion] = { total: 0, aciertos: 0 };
      byPosition[r.posicion].total++;
      if (r.acierto) byPosition[r.posicion].aciertos++;
    }

    const errores = resultados.filter((r) => !r.acierto).slice(0, 10);

    const { error } = await supabase.from("gto_sessions").insert({
      user_id: user.id,
      hands_played: resultados.length,
      correct_count: aciertos,
      accuracy_pct: resultados.length ? (aciertos / resultados.length) * 100 : 0,
      by_position: byPosition,
      errores_ejemplos: errores,
    });

    if (!error) {
      setMensajeGuardado("Sesión guardada.");
      cargarSesiones();
    }
  }

  const aciertos = resultados.filter((r) => r.acierto).length;
  const precision = resultados.length ? (aciertos / resultados.length) * 100 : 0;
  const progreso = enSesion ? (numeroMano / MANOS_POR_SESION) * 100 : 0;
  const errores = resultados.filter((r) => !r.acierto);

  const erroresPorCategoria = {};
  for (const r of errores) {
    erroresPorCategoria[r.categoria] = (erroresPorCategoria[r.categoria] || 0) + 1;
  }

  const categoriaProblema = Object.entries(erroresPorCategoria).sort((a, b) => b[1] - a[1])[0];

  return (
    <div>
      <TrainerHero onStart={iniciarSesion} />

      {enSesion && manoActual && (
        <div className="trainer-layout">
          <section className="card trainer-session-card">
            <div className="trainer-topbar">
              <span className="trainer-pill">Mano {numeroMano}/{MANOS_POR_SESION}</span>
              <span className="trainer-pill">Aciertos {aciertos}</span>
              <span className="trainer-pill">Racha {racha} {racha >= 5 ? "🔥" : ""}</span>
            </div>

            <div className="trainer-progress">
              <div className="trainer-progress-fill" style={{ width: `${progreso}%` }} />
            </div>

            <span className="eyebrow">Spot actual</span>
            <h2>{notacionCombo(manoActual.combo)} en {manoActual.posicion}</h2>
            <p className="muted">Todos foldean hasta ti. ¿Abres o foldeas?</p>

            <div className="trainer-cards">
              <Carta rank={manoActual.combo.high} suit={manoActual.suit1} />
              <Carta rank={manoActual.combo.low} suit={manoActual.suit2} />
            </div>

            {!feedback && (
              <div className="trainer-actions">
                <button type="button" className="trainer-action-open" onClick={() => responder("abrir")}>
                  Abrir
                </button>
                <button type="button" className="trainer-action-fold" onClick={() => responder("fold")}>
                  Fold
                </button>
              </div>
            )}

            {feedback && (
              <div className={`trainer-feedback ${feedback.acierto ? "ok" : "bad"}`}>
                <h3>{feedback.acierto ? "✅ Correcto" : "❌ Incorrecto"}</h3>
                <p className="muted">{feedback.explicacion}</p>
                <p className="muted">{feedback.tip}</p>
                <button type="button" onClick={siguienteMano}>
                  {numeroMano >= MANOS_POR_SESION ? "Ver resultados →" : "Siguiente mano →"}
                </button>
              </div>
            )}
          </section>

          <aside className="card">
            <h2>Rango de {manoActual.posicion}</h2>
            <p className="muted">
              Tu mano está marcada en amarillo. Azul = abrir, oscuro = fold.
            </p>
            <MiniGrid posicion={manoActual.posicion} manoActual={manoActual} />

            <div className="trainer-tip" style={{ marginTop: "1rem" }}>
              <span className="stat-label">Consejo rápido</span>
              <p className="muted" style={{ marginBottom: 0 }}>
                El objetivo no es memorizar perfecto, sino reconocer patrones: broadways, ases suited, pares y conectores suited cambian mucho por posición.
              </p>
            </div>
          </aside>
        </div>
      )}

      {sesionTerminada && (
        <section className="card">
          <span className="eyebrow">Sesión terminada</span>
          <h2>Resultados del entrenamiento</h2>

          <div className="trainer-summary-grid">
            <div className="trainer-summary-box">
              <span className="stat-label">Precisión</span>
              <div className={`stat-value ${precision >= 70 ? "pos" : "neg"}`}>
                {precision.toFixed(0)}%
              </div>
            </div>

            <div className="trainer-summary-box">
              <span className="stat-label">Aciertos</span>
              <div className="stat-value">{aciertos}/{resultados.length}</div>
            </div>

            <div className="trainer-summary-box">
              <span className="stat-label">Mejor racha</span>
              <div className="stat-value">{mejorRacha}</div>
            </div>

            <div className="trainer-summary-box">
              <span className="stat-label">Errores</span>
              <div className="stat-value neg">{errores.length}</div>
            </div>
          </div>

          {categoriaProblema && (
            <div className="trainer-tip" style={{ marginTop: "1rem" }}>
              <span className="stat-label">Punto débil de hoy</span>
              <p className="muted" style={{ marginBottom: 0 }}>
                Tu categoría con más errores fue <strong>{categoriaProblema[0]}</strong>. Repasa esas manos antes de tu próxima sesión.
              </p>
            </div>
          )}

          {errores.length > 0 && (
            <div style={{ marginTop: "1.25rem", overflowX: "auto" }}>
              <h3>Manos donde fallaste</h3>
              <table>
                <thead>
                  <tr>
                    <th>Mano</th>
                    <th>Posición</th>
                    <th>Categoría</th>
                    <th>Tu decisión</th>
                    <th>Correcta</th>
                  </tr>
                </thead>
                <tbody>
                  {errores.map((r, i) => (
                    <tr key={i}>
                      <td>{r.mano}</td>
                      <td>{r.posicion}</td>
                      <td>{r.categoria}</td>
                      <td className="neg">{r.decision}</td>
                      <td className="pos">{r.correcta}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {mensajeGuardado && <p className="muted">{mensajeGuardado}</p>}

          <div className="hero-actions" style={{ marginTop: "1rem" }}>
            <button type="button" onClick={iniciarSesion}>Nueva sesión</button>
            <a href="/rangos" className="btn btn-secondary">Revisar rangos</a>
          </div>
        </section>
      )}

      <section className="card">
        <h2>Historial de sesiones</h2>
        <table>
          <thead>
            <tr>
              <th>Fecha</th>
              <th>Manos</th>
              <th>Precisión</th>
            </tr>
          </thead>
          <tbody>
            {sesionesGuardadas.map((s) => (
              <tr key={s.id}>
                <td>{new Date(s.created_at).toLocaleDateString("es-MX", { day: "2-digit", month: "2-digit", year: "numeric" })}</td>
                <td>{s.hands_played}</td>
                <td className={s.accuracy_pct >= 70 ? "pos" : "neg"}>
                  {s.accuracy_pct?.toFixed(0)}%
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {sesionesGuardadas.length === 0 && (
          <p className="muted">Aún no has completado sesiones de práctica.</p>
        )}
      </section>
    </div>
  );
}
