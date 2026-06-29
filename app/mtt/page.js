"use client";
export const dynamic = "force-dynamic";

import { useEffect, useRef, useState } from "react";
import { supabase } from "../../lib/supabaseClient";
import { parseHandsFromText, aggregateMttStats } from "../../lib/mttParser";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, CartesianGrid,
} from "recharts";

const GOLD = "#e8e8ea";
const CRIMSON = "#f87171";
const CREAM = "#f2f2f3";
const SLATE = "#8e8e93";
const FELT = "#151517";

function leerArchivoComoTexto(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsText(file);
  });
}

function GraficasYStats({ resultado }) {
  const barData = [
    { name: "VPIP", tu: Math.round(resultado.vpipPct || 0), ref: 23 },
    { name: "PFR", tu: Math.round(resultado.pfrPct || 0), ref: 18 },
    { name: "3-Bet", tu: resultado.threeBetPct != null ? Math.round(resultado.threeBetPct) : 0, ref: 8 },
    { name: "C-Bet", tu: resultado.cbetPct != null ? Math.round(resultado.cbetPct) : 0, ref: 65 },
  ];

  const pieData = [
    { name: "En rango", value: resultado.opensInRangeCount || 0 },
    { name: "Fuera de rango", value: resultado.opensOutOfRangeCount || 0 },
  ];

  const posData = Object.entries(resultado.byPosition || {}).map(([pos, v]) => ({
    name: pos,
    enRango: v.inRange,
    fueraDeRango: v.outOfRange,
  }));

  const tooltipStyle = { background: FELT, border: "1px solid rgba(242,237,228,0.12)", color: CREAM };

  return (
    <>
      <div className="card">
        <h2>Estadísticas — {resultado.tournamentName}</h2>
        <p style={{ color: "var(--slate)", marginBottom: "1rem" }}>{resultado.totalHands} manos analizadas</p>
        <div className="stat-row" style={{ marginBottom: "1.5rem" }}>
          <div className="stat-block">
            <span className="stat-label">VPIP</span>
            <span className="stat-value">{resultado.vpipPct?.toFixed(1)}%</span>
          </div>
          <div className="stat-block">
            <span className="stat-label">PFR</span>
            <span className="stat-value">{resultado.pfrPct?.toFixed(1)}%</span>
          </div>
          <div className="stat-block">
            <span className="stat-label">3-Bet</span>
            <span className="stat-value">{resultado.threeBetPct != null ? `${resultado.threeBetPct.toFixed(1)}%` : "—"}</span>
          </div>
          <div className="stat-block">
            <span className="stat-label">C-Bet</span>
            <span className="stat-value">{resultado.cbetPct != null ? `${resultado.cbetPct.toFixed(1)}%` : "—"}</span>
          </div>
        </div>
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={barData}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(242,237,228,0.08)" />
            <XAxis dataKey="name" stroke={SLATE} fontSize={12} />
            <YAxis stroke={SLATE} fontSize={12} unit="%" />
            <Tooltip contentStyle={tooltipStyle} />
            <Legend wrapperStyle={{ fontSize: 12, color: CREAM }} />
            <Bar dataKey="tu" name="Tú" fill={GOLD} radius={[4, 4, 0, 0]} />
            <Bar dataKey="ref" name="Referencia sana" fill={SLATE} radius={[4, 4, 0, 0]} opacity={0.5} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {resultado.totalOpens > 0 && (
        <div className="card">
          <h2>Aperturas: dentro vs fuera de rango</h2>
          <ResponsiveContainer width="100%" height={240}>
            <PieChart>
              <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={50} outerRadius={80} paddingAngle={2}>
                <Cell fill={GOLD} />
                <Cell fill={CRIMSON} />
              </Pie>
              <Tooltip contentStyle={tooltipStyle} />
              <Legend wrapperStyle={{ fontSize: 12, color: CREAM }} />
            </PieChart>
          </ResponsiveContainer>

          {posData.length > 0 && (
            <>
              <h3 style={{ fontSize: "1rem", marginTop: "1.5rem" }}>Por posición</h3>
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={posData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(242,237,228,0.08)" />
                  <XAxis dataKey="name" stroke={SLATE} fontSize={12} />
                  <YAxis stroke={SLATE} fontSize={12} allowDecimals={false} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: 12, color: CREAM }} />
                  <Bar dataKey="enRango" name="En rango" stackId="a" fill={GOLD} />
                  <Bar dataKey="fueraDeRango" name="Fuera de rango" stackId="a" fill={CRIMSON} />
                </BarChart>
              </ResponsiveContainer>
            </>
          )}
        </div>
      )}

      {resultado.bustDetectado && resultado.probableBust && (
        <div className="card" style={{ borderColor: "var(--crimson)" }}>
          <h2>Última mano del torneo</h2>
          <p style={{ color: "var(--slate)", marginBottom: "0.5rem" }}>
            No tenemos tu lugar final oficial (no viene en el hand history), pero esta fue tu
            última mano registrada y perdiste un all-in — probablemente tu eliminación.
          </p>
          <p>
            <strong>{resultado.probableBust.posicion}</strong> con <strong>{resultado.probableBust.cartas}</strong>
          </p>
          <p style={{ color: "var(--slate)", fontSize: "0.9rem" }}>{resultado.probableBust.resumen}</p>
        </div>
      )}
    </>
  );
}

export default function MttPage() {
  const [user, setUser] = useState(null);
  const [procesando, setProcesando] = useState(false);
  const [progreso, setProgreso] = useState(0);
  const [cargaLista, setCargaLista] = useState(false);
  const [resultado, setResultado] = useState(null);
  const [consejo, setConsejo] = useState(null);
  const [generandoConsejo, setGenerandoConsejo] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const [nombreTorneo, setNombreTorneo] = useState("");
  const [buyin, setBuyin] = useState("");
  const [mensajeGuardado, setMensajeGuardado] = useState("");
  const [sesionesGuardadas, setSesionesGuardadas] = useState([]);
  const [sesionSeleccionada, setSesionSeleccionada] = useState(null);
  const fileInputRef = useRef(null);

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
      .from("mtt_sessions")
      .select("*")
      .order("created_at", { ascending: false });
    setSesionesGuardadas(data || []);
  }

  async function handleArchivos(e) {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setErrorMsg("");
    setCargaLista(false);
    setResultado(null);
    setConsejo(null);
    setSesionSeleccionada(null);
    setProcesando(true);
    setProgreso(0);

    let acumulado = [];
    for (let i = 0; i < files.length; i++) {
      try {
        const texto = await leerArchivoComoTexto(files[i]);
        const manos = parseHandsFromText(texto);
        acumulado = acumulado.concat(manos);
      } catch (err) {
        // archivo ilegible, se omite
      }
      setProgreso(Math.round(((i + 1) / files.length) * 100));
      await new Promise((r) => setTimeout(r, 0));
    }

    const agregados = aggregateMttStats(acumulado);
    setProcesando(false);

    if (!agregados) {
      setErrorMsg("No se pudo extraer ninguna mano válida de los archivos subidos.");
      return;
    }

    setResultado(agregados);
    setNombreTorneo(agregados.tournamentName || "");
    setCargaLista(true);
    generarConsejo(agregados);
  }

  async function generarConsejo(stats) {
    setGenerandoConsejo(true);
    try {
      const { data: authData } = await (await import("../../lib/supabaseClient")).supabase.auth.getUser();
      const limitRes = await fetch("/api/check-limit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: authData?.user?.id, tipo: "mtt" }),
      });
      const limitData = await limitRes.json();
      if (!limitData.permitido) {
        setGenerandoConsejo(false);
        return;
      }

      const res = await fetch("/api/mtt-advice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(stats),
      });
      const data = await res.json();
      if (!data.error) setConsejo(data);
    } catch (err) {
      // silencioso, el consejo es un extra
    }
    setGenerandoConsejo(false);
  }

  async function guardarSesion() {
    if (!resultado) return;
    setMensajeGuardado("");

    const { error } = await supabase.from("mtt_sessions").insert({
      user_id: user.id,
      tournament_name: nombreTorneo,
      buyin_label: buyin,
      hands_count: resultado.totalHands,
      vpip_pct: resultado.vpipPct,
      pfr_pct: resultado.pfrPct,
      three_bet_pct: resultado.threeBetPct,
      three_bet_opportunities: resultado.threeBetOpportunities,
      cbet_pct: resultado.cbetPct,
      cbet_opportunities: resultado.cbetOpportunities,
      total_opens: resultado.totalOpens,
      opens_in_range_pct: resultado.opensInRangePct,
      opens_out_of_range_count: resultado.opensOutOfRangeCount,
      by_position: resultado.byPosition,
      ai_advice: consejo?.advice || null,
      ai_lesson_slug: consejo?.recommended_lesson_slug || null,
    });

    if (error) {
      setMensajeGuardado(`Error: ${error.message}`);
      return;
    }
    setMensajeGuardado("Resultados del torneo guardados.");
    setResultado(null);
    setConsejo(null);
    setCargaLista(false);
    setSesionSeleccionada(null);
    setNombreTorneo("");
    setBuyin("");
    if (fileInputRef.current) fileInputRef.current.value = "";
    cargarSesiones();
  }

  function abrirSesionGuardada(s) {
    if (sesionSeleccionada?.id === s.id) {
      setSesionSeleccionada(null);
      return;
    }
    const totalOpens = s.total_opens || 0;
    const outOfRange = s.opens_out_of_range_count || 0;
    const resultadoReconstruido = {
      tournamentName: s.tournament_name,
      totalHands: s.hands_count,
      vpipPct: s.vpip_pct,
      pfrPct: s.pfr_pct,
      threeBetPct: s.three_bet_pct,
      threeBetOpportunities: s.three_bet_opportunities,
      cbetPct: s.cbet_pct,
      cbetOpportunities: s.cbet_opportunities,
      totalOpens,
      opensInRangeCount: totalOpens - outOfRange,
      opensInRangePct: s.opens_in_range_pct,
      opensOutOfRangeCount: outOfRange,
      byPosition: s.by_position || {},
      bustDetectado: false,
      probableBust: null,
    };
    setSesionSeleccionada({
      id: s.id,
      resultado: resultadoReconstruido,
      consejo: s.ai_advice
        ? { advice: s.ai_advice, recommended_lesson_slug: s.ai_lesson_slug }
        : null,
    });
  }

  return (
    <div>
      <div className="card">
        <h2>Analizador de Torneo (MTT)</h2>
        <p style={{ color: "var(--slate)", marginBottom: "1rem" }}>
          Sube uno o varios archivos .txt de hand history exportados de PokerCraft.
          Se analiza tu VPIP, PFR, 3-bet, C-bet y tus aperturas dentro/fuera de rango,
          calculado con código exacto sobre el texto (no es una estimación de IA).
        </p>
        <input ref={fileInputRef} type="file" accept=".txt" multiple onChange={handleArchivos} disabled={procesando} />

        {procesando && (
          <div style={{ marginTop: "1rem" }}>
            <div style={{ background: "var(--felt-dark)", borderRadius: "6px", height: "10px", overflow: "hidden" }}>
              <div style={{ background: "var(--gold)", height: "100%", width: `${progreso}%`, transition: "width 0.2s ease" }} />
            </div>
            <p style={{ color: "var(--slate)", fontSize: "0.85rem", marginTop: "0.5rem" }}>
              Procesando manos... {progreso}%
            </p>
          </div>
        )}

        {cargaLista && !procesando && (
          <p style={{ color: "var(--gold)", fontWeight: 600, marginTop: "1rem" }}>Carga lista ✓</p>
        )}

        {errorMsg && <p style={{ color: "var(--crimson)", marginTop: "1rem" }}>{errorMsg}</p>}
      </div>

      {resultado && (
        <>
          <GraficasYStats resultado={resultado} />

          <div className="card">
            <h2>Consejo del coach</h2>
            {generandoConsejo && <p style={{ color: "var(--slate)" }}>Generando análisis...</p>}
            {consejo && (
              <>
                {consejo.leak_principal && <p style={{ fontWeight: 600, marginBottom: "0.5rem" }}>{consejo.leak_principal}</p>}
                <p style={{ color: "var(--slate)" }}>{consejo.advice}</p>
                {consejo.recommended_lesson_slug && consejo.recommended_lesson_title && (
                  <a href={`/teoria?slug=${consejo.recommended_lesson_slug}`}>
                    <button type="button" style={{ marginTop: "1rem" }}>
                      Ver lección: {consejo.recommended_lesson_title} →
                    </button>
                  </a>
                )}
              </>
            )}
          </div>

          <div className="card">
            <h2>Guardar este torneo</h2>
            <p style={{ color: "var(--slate)", marginBottom: "1rem" }}>
              Solo se guarda el resumen de estadísticas, no las manos individuales.
            </p>
            <label>Nombre del torneo</label>
            <input value={nombreTorneo} onChange={(e) => setNombreTorneo(e.target.value)} />
            <label>Buy-in (opcional)</label>
            <input value={buyin} onChange={(e) => setBuyin(e.target.value)} placeholder="ej. $1.08" />
            <button type="button" onClick={guardarSesion}>Guardar resultados de este torneo</button>
            {mensajeGuardado && <p style={{ marginTop: "1rem" }}>{mensajeGuardado}</p>}
          </div>
        </>
      )}

      <div className="card">
        <h2>Torneos guardados</h2>
        <table>
          <thead>
            <tr><th>Fecha</th><th>Torneo</th><th>Manos</th><th>VPIP</th><th>PFR</th><th></th></tr>
          </thead>
          <tbody>
            {sesionesGuardadas.map((s) => (
              <tr key={s.id} style={{ cursor: "pointer" }} onClick={() => abrirSesionGuardada(s)}>
                <td>{new Date(s.created_at).toLocaleDateString()}</td>
                <td>{s.tournament_name}</td>
                <td>{s.hands_count}</td>
                <td>{s.vpip_pct?.toFixed(1)}%</td>
                <td>{s.pfr_pct?.toFixed(1)}%</td>
                <td>{sesionSeleccionada?.id === s.id ? "▲" : "▼"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {sesionesGuardadas.length === 0 && <p style={{ color: "var(--slate)" }}>Aún no has guardado torneos.</p>}
      </div>

      {sesionSeleccionada && (
        <>
          <GraficasYStats resultado={sesionSeleccionada.resultado} />
          {sesionSeleccionada.consejo && (
            <div className="card">
              <h2>Consejo guardado</h2>
              <p style={{ color: "var(--slate)" }}>{sesionSeleccionada.consejo.advice}</p>
              {sesionSeleccionada.consejo.recommended_lesson_slug && (
                <a href={`/teoria?slug=${sesionSeleccionada.consejo.recommended_lesson_slug}`}>
                  <button type="button" style={{ marginTop: "1rem" }}>Ver lección recomendada →</button>
                </a>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
