"use client";
export const dynamic = "force-dynamic";

import { useState } from "react";

// ============================================================
// CALCULADORA DE BB (simple: blind + fichas -> BBs)
// ============================================================
function CalculadoraBB() {
  const [bbChips, setBbChips] = useState(1000);
  const [stackChips, setStackChips] = useState(25000);
  const bbs = bbChips > 0 ? stackChips / bbChips : 0;

  return (
    <div className="card">
      <h2>Calculadora de BB</h2>
      <p style={{ color: "var(--slate)", marginBottom: "1rem" }}>
        Pon el tamaño del Big Blind y tus fichas, y te dice cuántos BBs tienes.
      </p>
      <label>Tamaño del Big Blind (fichas)</label>
      <input type="number" value={bbChips} onChange={(e) => setBbChips(Number(e.target.value) || 0)} />
      <label>Tus fichas (stack)</label>
      <input type="number" value={stackChips} onChange={(e) => setStackChips(Number(e.target.value) || 0)} />
      <div className="stat-block" style={{ marginTop: "1rem" }}>
        <span className="stat-label">Tienes</span>
        <span className="stat-value">{bbs.toFixed(1)} BBs</span>
      </div>
    </div>
  );
}

// ============================================================
// ALGORITMO ICM (recursivo, con memoización por bitmask)
// ============================================================
function icmEquity(stacks, payouts) {
  const n = stacks.length;
  const fullPayouts = [...payouts];
  while (fullPayouts.length < n) fullPayouts.push(0);
  const memo = new Map();

  function solve(mask) {
    if (memo.has(mask)) return memo.get(mask);
    const remaining = [];
    for (let i = 0; i < n; i++) if (mask & (1 << i)) remaining.push(i);
    const removidos = n - remaining.length;

    if (remaining.length === 1) {
      const eq = { [remaining[0]]: fullPayouts[removidos] || 0 };
      memo.set(mask, eq);
      return eq;
    }

    const total = remaining.reduce((s, i) => s + stacks[i], 0);
    const result = {};
    remaining.forEach((i) => (result[i] = 0));

    for (const i of remaining) {
      const p = total > 0 ? stacks[i] / total : 0;
      result[i] += p * (fullPayouts[removidos] || 0);
      const subMask = mask & ~(1 << i);
      const subEquity = solve(subMask);
      for (const j of remaining) {
        if (j === i) continue;
        result[j] += p * (subEquity[j] || 0);
      }
    }
    memo.set(mask, result);
    return result;
  }

  return solve((1 << n) - 1);
}

// ============================================================
// CALCULADORA ICM (simple: listas separadas por coma)
// ============================================================
function CalculadoraICM() {
  const [stacksText, setStacksText] = useState("10000,6000,4000");
  const [premiosText, setPremiosText] = useState("50,30,20");
  const [resultado, setResultado] = useState(null);
  const [error, setError] = useState("");

  function calcular() {
    setError("");
    const stacks = stacksText.split(",").map((s) => Number(s.trim())).filter((n) => !isNaN(n) && n > 0);
    const premios = premiosText.split(",").map((s) => Number(s.trim())).filter((n) => !isNaN(n));

    if (stacks.length < 2) {
      setError("Ingresa al menos 2 stacks.");
      return;
    }
    if (premios.length > stacks.length) {
      setError("No puede haber más lugares pagados que jugadores.");
      return;
    }

    const eq = icmEquity(stacks, premios);
    const totalChips = stacks.reduce((a, b) => a + b, 0);
    const totalPremios = premios.reduce((a, b) => a + b, 0);

    const filas = stacks.map((s, i) => ({
      jugador: `Jugador ${i + 1}`,
      stack: s,
      pctChips: (s / totalChips) * 100,
      equity: eq[i] || 0,
      pctPremio: totalPremios > 0 ? ((eq[i] || 0) / totalPremios) * 100 : 0,
    }));
    setResultado(filas);
  }

  return (
    <div className="card">
      <h2>Calculadora ICM</h2>
      <p style={{ color: "var(--slate)", marginBottom: "1rem" }}>
        Convierte fichas en valor real ($) según los premios. Escribe los stacks en orden
        de jugador y los premios de 1er a último lugar pagado.
      </p>
      <label>Stacks (separados por coma)</label>
      <input value={stacksText} onChange={(e) => setStacksText(e.target.value)} />
      <label>Premios en $ (separados por coma, 1er lugar primero)</label>
      <input value={premiosText} onChange={(e) => setPremiosText(e.target.value)} />
      <button type="button" onClick={calcular}>Calcular</button>
      {error && <p style={{ color: "var(--crimson)", marginTop: "1rem" }}>{error}</p>}
      {resultado && (
        <table style={{ marginTop: "1.5rem" }}>
          <thead>
            <tr><th>Jugador</th><th>Stack</th><th>% fichas</th><th>Equity ($)</th><th>% del pozo</th></tr>
          </thead>
          <tbody>
            {resultado.map((r, i) => (
              <tr key={i}>
                <td>{r.jugador}</td>
                <td>{r.stack}</td>
                <td>{r.pctChips.toFixed(1)}%</td>
                <td className="pos">${r.equity.toFixed(2)}</td>
                <td>{r.pctPremio.toFixed(1)}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

// ============================================================
// MOTOR DE EQUITY (evaluador de manos + simulación Monte Carlo)
// ============================================================
function rankValue(ch) {
  const map = { T: 10, J: 11, Q: 12, K: 13, A: 14 };
  return map[ch] || Number(ch);
}

function evaluate5(cards) {
  const ranksSorted = [...cards].map((c) => c.rank).sort((a, b) => b - a);
  const suits = cards.map((c) => c.suit);
  const isFlush = suits.every((s) => s === suits[0]);

  const counts = {};
  ranksSorted.forEach((r) => (counts[r] = (counts[r] || 0) + 1));
  const groups = Object.entries(counts)
    .map(([r, c]) => ({ rank: Number(r), count: c }))
    .sort((a, b) => b.count - a.count || b.rank - a.rank);

  const uniqueDesc = [...new Set(ranksSorted)];
  let straightHigh = null;
  if (uniqueDesc.length === 5) {
    if (uniqueDesc[0] - uniqueDesc[4] === 4) straightHigh = uniqueDesc[0];
    else if (JSON.stringify(uniqueDesc) === JSON.stringify([14, 5, 4, 3, 2])) straightHigh = 5;
  }
  const isStraight = straightHigh !== null;

  if (isStraight && isFlush) return [8, straightHigh];
  if (groups[0].count === 4) return [7, groups[0].rank, groups[1].rank];
  if (groups[0].count === 3 && groups[1] && groups[1].count === 2) return [6, groups[0].rank, groups[1].rank];
  if (isFlush) return [5, ...ranksSorted];
  if (isStraight) return [4, straightHigh];
  if (groups[0].count === 3) {
    const kickers = groups.slice(1).map((g) => g.rank).sort((a, b) => b - a);
    return [3, groups[0].rank, ...kickers];
  }
  if (groups[0].count === 2 && groups[1] && groups[1].count === 2) {
    const pairRanks = [groups[0].rank, groups[1].rank].sort((a, b) => b - a);
    return [2, ...pairRanks, groups[2].rank];
  }
  if (groups[0].count === 2) {
    const kickers = groups.slice(1).map((g) => g.rank).sort((a, b) => b - a);
    return [1, groups[0].rank, ...kickers];
  }
  return [0, ...ranksSorted];
}

function compareHands(a, b) {
  const len = Math.max(a.length, b.length);
  for (let i = 0; i < len; i++) {
    const av = a[i] ?? 0, bv = b[i] ?? 0;
    if (av !== bv) return av - bv;
  }
  return 0;
}

function best5of7(cards7) {
  const combos = [];
  function comb(start, chosen) {
    if (chosen.length === 5) { combos.push(chosen.slice()); return; }
    for (let i = start; i < 7; i++) { chosen.push(i); comb(i + 1, chosen); chosen.pop(); }
  }
  comb(0, []);
  let best = null;
  for (const combo of combos) {
    const score = evaluate5(combo.map((i) => cards7[i]));
    if (!best || compareHands(score, best) > 0) best = score;
  }
  return best;
}

function cardKey(c) { return c.rank + "_" + c.suit; }

function combosForPair(rank) {
  const combos = [];
  for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) combos.push([{ rank, suit: i }, { rank, suit: j }]);
  return combos;
}
function combosSuited(high, low) {
  return [0, 1, 2, 3].map((s) => [{ rank: high, suit: s }, { rank: low, suit: s }]);
}
function combosOffsuit(high, low) {
  const combos = [];
  for (let s1 = 0; s1 < 4; s1++) for (let s2 = 0; s2 < 4; s2++) if (s1 !== s2) combos.push([{ rank: high, suit: s1 }, { rank: low, suit: s2 }]);
  return combos;
}
function expandSimpleToken(r1, r2, suffix) {
  if (r1 === r2) return combosForPair(r1);
  const high = Math.max(r1, r2), low = Math.min(r1, r2);
  if (suffix === "s") return combosSuited(high, low);
  if (suffix === "o") return combosOffsuit(high, low);
  return [...combosSuited(high, low), ...combosOffsuit(high, low)];
}
function parseToken(tokenRaw) {
  const token = tokenRaw.trim().toUpperCase();
  const m = token.match(/^([2-9TJQKA])([2-9TJQKA])(S|O)?(\+)?$/);
  if (!m) return [];
  const r1 = rankValue(m[1]), r2 = rankValue(m[2]);
  const suffix = m[3] ? m[3].toLowerCase() : null;
  const plus = !!m[4];
  if (!plus) return expandSimpleToken(r1, r2, suffix);
  if (r1 === r2) {
    let combos = [];
    for (let r = r1; r <= 14; r++) combos = combos.concat(combosForPair(r));
    return combos;
  }
  const high = Math.max(r1, r2), lowStart = Math.min(r1, r2);
  let combos = [];
  for (let low = lowStart; low < high; low++) combos = combos.concat(expandSimpleToken(high, low, suffix));
  return combos;
}
function expandRange(rangeString) {
  const tokens = rangeString.split(",").map((t) => t.trim()).filter(Boolean);
  const seen = new Set();
  const result = [];
  for (const tok of tokens) {
    for (const combo of parseToken(tok)) {
      const key = combo.map(cardKey).sort().join("|");
      if (!seen.has(key)) { seen.add(key); result.push(combo); }
    }
  }
  return result;
}
function filterConflicts(combos, heroCards) {
  const heroKeys = new Set(heroCards.map(cardKey));
  return combos.filter((combo) => !combo.some((c) => heroKeys.has(cardKey(c))));
}

function simulateEquity(heroCards, villainCombos, trials = 2500) {
  const fullDeck = [];
  for (let r = 2; r <= 14; r++) for (let s = 0; s < 4; s++) fullDeck.push({ rank: r, suit: s });
  const heroKeys = new Set(heroCards.map(cardKey));

  let wins = 0, ties = 0, losses = 0;
  for (let t = 0; t < trials; t++) {
    const villain = villainCombos[Math.floor(Math.random() * villainCombos.length)];
    const used = new Set([...heroKeys, ...villain.map(cardKey)]);
    const remaining = fullDeck.filter((c) => !used.has(cardKey(c)));
    for (let i = remaining.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [remaining[i], remaining[j]] = [remaining[j], remaining[i]];
    }
    const board = remaining.slice(0, 5);
    const heroScore = best5of7([...heroCards, ...board]);
    const villainScore = best5of7([...villain, ...board]);
    const cmp = compareHands(heroScore, villainScore);
    if (cmp > 0) wins++; else if (cmp === 0) ties++; else losses++;
  }
  return { wins, ties, losses, trials };
}

const RANKS = ["2", "3", "4", "5", "6", "7", "8", "9", "T", "J", "Q", "K", "A"];
const SUITS = [{ v: 0, label: "♠" }, { v: 1, label: "♥" }, { v: 2, label: "♦" }, { v: 3, label: "♣" }];

const RANGOS_POSICION = {
  UTG: "66+,ATs+,AJo+,KQs",
  MP: "44+,A8s+,KTs+,QTs+,JTs,A9o+,KQo",
  CO: "22+,A2s+,K8s+,Q9s+,J9s+,T8s+,98s,A7o+,KTo+,QTo+",
  BTN: "22+,A2s+,K2s+,Q5s+,J7s+,T7s+,97s+,87s,76s,A2o+,K8o+,Q9o+,JTo",
  SB: "22+,A2s+,K5s+,Q8s+,J8s+,T8s+,98s,A5o+,K9o+,QTo+",
  BB: "33+,A4s+,K8s+,Q9s+,J9s+,T8s+,98s,A8o+,KTo+,QTo+",
};

function CalculadoraEquity() {
  const [r1, setR1] = useState("A");
  const [s1, setS1] = useState(0);
  const [r2, setR2] = useState("K");
  const [s2, setS2] = useState(1);
  const [villainRange, setVillainRange] = useState("");
  const [posicion, setPosicion] = useState("");
  const [resultado, setResultado] = useState(null);
  const [error, setError] = useState("");
  const [calculando, setCalculando] = useState(false);

  function cargarPreset(pos) {
    setPosicion(pos);
    setVillainRange(RANGOS_POSICION[pos]);
  }

  function calcular() {
    setError("");
    setResultado(null);

    const heroCards = [{ rank: rankValue(r1), suit: s1 }, { rank: rankValue(r2), suit: s2 }];
    if (heroCards[0].rank === heroCards[1].rank && heroCards[0].suit === heroCards[1].suit) {
      setError("Las dos cartas de tu mano no pueden ser iguales.");
      return;
    }
    if (!villainRange.trim()) {
      setError("Escribe o carga un rango para el villano.");
      return;
    }

    const combosRaw = expandRange(villainRange);
    const combos = filterConflicts(combosRaw, heroCards);
    if (combos.length === 0) {
      setError("El rango no tiene combos válidos (probablemente chocan con tu mano).");
      return;
    }

    setCalculando(true);
    setTimeout(() => {
      const sim = simulateEquity(heroCards, combos);
      const pctWin = ((sim.wins + sim.ties / 2) / sim.trials) * 100;
      setResultado({ ...sim, pctWin, combosCount: combos.length });
      setCalculando(false);
    }, 10);
  }

  return (
    <div className="card">
      <h2>Calculadora de Equity</h2>
      <p style={{ color: "var(--slate)", marginBottom: "0.5rem" }}>
        Tu mano contra un rango de villano. Simulación estadística (no exacta), ±1-2% de margen.
      </p>
      <p style={{ color: "var(--slate)", fontSize: "0.85rem", marginBottom: "1rem" }}>
        Los rangos por posición son aproximados/ilustrativos, no son charts GTO exactos.
      </p>

      <label>Tu mano</label>
      <div style={{ display: "flex", gap: "0.5rem", marginBottom: "1rem" }}>
        <select value={r1} onChange={(e) => setR1(e.target.value)} style={{ marginBottom: 0 }}>
          {RANKS.map((r) => <option key={r} value={r}>{r}</option>)}
        </select>
        <select value={s1} onChange={(e) => setS1(Number(e.target.value))} style={{ marginBottom: 0 }}>
          {SUITS.map((s) => <option key={s.v} value={s.v}>{s.label}</option>)}
        </select>
        <select value={r2} onChange={(e) => setR2(e.target.value)} style={{ marginBottom: 0 }}>
          {RANKS.map((r) => <option key={r} value={r}>{r}</option>)}
        </select>
        <select value={s2} onChange={(e) => setS2(Number(e.target.value))} style={{ marginBottom: 0 }}>
          {SUITS.map((s) => <option key={s.v} value={s.v}>{s.label}</option>)}
        </select>
      </div>

      <label>Posición del villano (carga un rango aproximado)</label>
      <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap", marginBottom: "1rem" }}>
        {Object.keys(RANGOS_POSICION).map((pos) => (
          <button
            key={pos}
            type="button"
            onClick={() => cargarPreset(pos)}
            style={{
              background: posicion === pos ? "var(--gold)" : "transparent",
              color: posicion === pos ? "var(--ink)" : "var(--cream)",
              border: "1px solid var(--line)",
              padding: "0.4rem 0.8rem",
            }}
          >
            {pos}
          </button>
        ))}
      </div>

      <label>Rango del villano (editable)</label>
      <textarea
        rows={2}
        value={villainRange}
        onChange={(e) => setVillainRange(e.target.value)}
        placeholder="Ej: AA,KK,QQ,AKs,AKo  (o usa los botones de arriba)"
      />

      <button type="button" onClick={calcular} disabled={calculando}>
        {calculando ? "Calculando..." : "Calcular equity"}
      </button>

      {error && <p style={{ color: "var(--crimson)", marginTop: "1rem" }}>{error}</p>}

      {resultado && (
        <div className="stat-row" style={{ marginTop: "1.5rem" }}>
          <div className="stat-block">
            <span className="stat-label">Tu equity</span>
            <span className={`stat-value ${resultado.pctWin >= 50 ? "pos" : "neg"}`}>{resultado.pctWin.toFixed(1)}%</span>
          </div>
          <div className="stat-block">
            <span className="stat-label">Ganas / Empatas / Pierdes</span>
            <span className="stat-value" style={{ fontSize: "1rem" }}>
              {((resultado.wins / resultado.trials) * 100).toFixed(1)}% / {((resultado.ties / resultado.trials) * 100).toFixed(1)}% / {((resultado.losses / resultado.trials) * 100).toFixed(1)}%
            </span>
          </div>
          <div className="stat-block">
            <span className="stat-label">Combos en el rango</span>
            <span className="stat-value" style={{ fontSize: "1rem" }}>{resultado.combosCount}</span>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ToolsPage() {
  return (
    <div>
      <h1 style={{ marginBottom: "1.5rem" }}>Herramientas</h1>
      <CalculadoraBB />
      <CalculadoraICM />
      <CalculadoraEquity />
    </div>
  );
}
