"use client";
export const dynamic = "force-dynamic";

import { useState } from "react";
import { RANGOS_POSICION, isHandInRange } from "../../lib/mttParser";

const RANKS = ["A", "K", "Q", "J", "T", "9", "8", "7", "6", "5", "4", "3", "2"];
const POSICIONES = ["UTG", "MP", "CO", "BTN", "SB", "BB"];

function celdaInfo(rowRank, colRank, rangeString) {
  let label, suited;
  if (rowRank === colRank) {
    label = `${rowRank}${colRank}`;
    suited = false;
  } else if (RANKS.indexOf(rowRank) < RANKS.indexOf(colRank)) {
    label = `${rowRank}${colRank}s`;
    suited = true;
  } else {
    label = `${colRank}${rowRank}o`;
    suited = false;
  }
  const enRango = isHandInRange(rowRank, suited ? "x" : "x", colRank, suited ? "x" : "y", rangeString);
  return { label, enRango };
}

export default function RangosPage() {
  const [posicion, setPosicion] = useState("BTN");
  const rango = RANGOS_POSICION[posicion];

  return (
    <div>
      <div className="card">
        <h2>Rangos de apertura por posición</h2>
        <p style={{ color: "var(--slate)", marginBottom: "1rem" }}>
          Rangos aproximados/ilustrativos para abrir (subir primero) desde cada posición.
          No son charts GTO exactos — son una guía general para practicar el concepto.
        </p>
        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", marginBottom: "1.5rem" }}>
          {POSICIONES.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPosicion(p)}
              style={{
                background: posicion === p ? "var(--gold)" : "transparent",
                color: posicion === p ? "var(--ink)" : "var(--cream)",
                border: "1px solid var(--line)",
              }}
            >
              {p}
            </button>
          ))}
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(13, 1fr)",
            gap: "2px",
            maxWidth: "100%",
            overflowX: "auto",
          }}
        >
          {RANKS.map((rowRank) =>
            RANKS.map((colRank) => {
              const { label, enRango } = celdaInfo(rowRank, colRank, rango);
              return (
                <div
                  key={`${rowRank}-${colRank}`}
                  style={{
                    aspectRatio: "1",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "0.6rem",
                    fontFamily: "'IBM Plex Mono', monospace",
                    borderRadius: "3px",
                    background: enRango ? "var(--gold)" : "var(--felt-dark)",
                    color: enRango ? "var(--ink)" : "var(--slate)",
                    border: "1px solid var(--line)",
                  }}
                >
                  {label}
                </div>
              );
            })
          )}
        </div>

        <p style={{ color: "var(--slate)", fontSize: "0.85rem", marginTop: "1rem" }}>
          Diagonal = pares · arriba de la diagonal = suited · abajo = offsuit
        </p>
      </div>
    </div>
  );
}
