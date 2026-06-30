"use client";
export const dynamic = "force-dynamic";

import { useState } from "react";

function parseNumber(value) {
  const cleaned = String(value || "").replace(/,/g, "").trim();
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : 0;
}

function formatNumber(n) {
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 }).format(n);
}

function ToolHeader({ title, description }) {
  return (
    <div style={{ marginBottom: "1.25rem" }}>
      <span className="eyebrow">EVLab Tools</span>
      <h2>{title}</h2>
      <p className="muted" style={{ marginBottom: 0 }}>{description}</p>
    </div>
  );
}

/* ===================== BB ===================== */

function CalculadoraBB() {
  const [bbChips, setBbChips] = useState("800");
  const [stackChips, setStackChips] = useState("49334");

  const bb = parseNumber(bbChips);
  const stack = parseNumber(stackChips);
  const bbs = bb > 0 ? stack / bb : 0;

  let lectura = "Ingresa tus datos para calcular tu stack.";
  if (bbs > 0 && bbs < 12) lectura = "Stack corto: juega más directo y evita spots marginales.";
  else if (bbs < 25) lectura = "Stack medio/corto: cuidado con pagar de más preflop.";
  else if (bbs < 45) lectura = "Stack medio: tienes espacio, pero cada error pesa.";
  else if (bbs >= 45) lectura = "Stack cómodo: puedes jugar más postflop y presionar.";

  return (
    <div className="card">
      <ToolHeader
        title="Calculadora de BB"
        description="Convierte tus fichas en big blinds para tomar mejores decisiones de torneo."
      />

      <label>Big Blind actual</label>
      <input inputMode="numeric" value={bbChips} onChange={(e) => setBbChips(e.target.value)} placeholder="Ej: 800" />

      <label>Tu stack en fichas</label>
      <input inputMode="numeric" value={stackChips} onChange={(e) => setStackChips(e.target.value)} placeholder="Ej: 49334" />

      <div className="metric-card" style={{ marginTop: "1rem" }}>
        <span className="stat-label">Tu stack</span>
        <div className="stat-value">{bb > 0 ? bbs.toFixed(1) : "—"} BBs</div>
        <p className="muted" style={{ marginBottom: 0 }}>{lectura}</p>
      </div>
    </div>
  );
}

/* ===================== ICM ===================== */

function icmEquity(stacks, payouts) {
  const n = stacks.length;
  const fullPayouts = [...payouts];
  while (fullPayouts.length < n) fullPayouts.push(0);
  const memo = new Map();

  function solve(mask) {
    if (memo.has(mask)) return memo.get(mask);

    const remaining = [];
    for (let i = 0; i < n; i++) if (mask & (1 << i)) remaining.push(i);

    const eliminated = n - remaining.length;

    if (remaining.length === 1) {
      const eq = { [remaining[0]]: fullPayouts[eliminated] || 0 };
      memo.set(mask, eq);
      return eq;
    }

    const total = remaining.reduce((s, i) => s + stacks[i], 0);
    const result = {};
    remaining.forEach((i) => (result[i] = 0));

    for (const i of remaining) {
      const p = total > 0 ? stacks[i] / total : 0;
      result[i] += p * (fullPayouts[eliminated] || 0);

      const subMask = mask & ~(1 << i);
      const subEquity = solve(subMask);

      for (const j of remaining) {
        if (j !== i) result[j] += p * (subEquity[j] || 0);
      }
    }

    memo.set(mask, result);
    return result;
  }

  return solve((1 << n) - 1);
}

function CalculadoraICM() {
  const [stacks, setStacks] = useState(["10000", "6000", "4000"]);
  const [payouts, setPayouts] = useState(["50", "30", "20"]);
  const [resultado, setResultado] = useState(null);
  const [error, setError] = useState("");

  function updateArray(setter, index, value) {
    setter((prev) => prev.map((x, i) => (i === index ? value : x)));
  }

  function agregarJugador() {
    if (stacks.length >= 9) return;
    setStacks([...stacks, ""]);
    setPayouts([...payouts, ""]);
  }

  function quitarJugador() {
    if (stacks.length <= 2) return;
    setStacks(stacks.slice(0, -1));
    setPayouts(payouts.slice(0, -1));
  }

  function preset(type) {
    if (type === "hu") {
      setStacks(["10000", "8000"]);
      setPayouts(["70", "30"]);
    }
    if (type === "3left") {
      setStacks(["10000", "6000", "4000"]);
      setPayouts(["50", "30", "20"]);
    }
    if (type === "ft") {
      setStacks(["50000", "42000", "35000", "28000", "22000", "16000", "12000", "9000", "6000"]);
      setPayouts(["100", "75", "55", "40", "30", "22", "16", "12", "9"]);
    }
    setResultado(null);
    setError("");
  }

  function calcular() {
    setError("");
    setResultado(null);

    const parsedStacks = stacks.map(parseNumber).filter((n) => n > 0);
    const parsedPayouts = payouts.map(parseNumber).filter((n) => n >= 0);

    if (parsedStacks.length < 2) {
      setError("Ingresa al menos 2 jugadores con stack válido.");
      return;
    }

    if (parsedPayouts.length === 0) {
      setError("Ingresa al menos un premio.");
      return;
    }

    if (parsedPayouts.length > parsedStacks.length) {
      setError("No puede haber más premios que jugadores.");
      return;
    }

    const eq = icmEquity(parsedStacks, parsedPayouts);
    const totalChips = parsedStacks.reduce((a, b) => a + b, 0);
    const totalPayouts = parsedPayouts.reduce((a, b) => a + b, 0);

    const rows = parsedStacks.map((s, i) => ({
      jugador: `Jugador ${i + 1}`,
      stack: s,
      pctChips: (s / totalChips) * 100,
      equity: eq[i] || 0,
      pctPrize: totalPayouts > 0 ? ((eq[i] || 0) / totalPayouts) * 100 : 0,
    }));

    setResultado(rows);
  }

  return (
    <div className="card">
      <ToolHeader
        title="Calculadora ICM"
        description="Estima cuánto vale tu stack en dinero real según la estructura de premios."
      />

      <div className="hero-actions" style={{ marginBottom: "1rem" }}>
        <button type="button" className="btn btn-secondary" onClick={() => preset("hu")}>HU</button>
        <button type="button" className="btn btn-secondary" onClick={() => preset("3left")}>3 left</button>
        <button type="button" className="btn btn-secondary" onClick={() => preset("ft")}>Final table</button>
      </div>

      <div className="grid grid-3">
        {stacks.map((stack, i) => (
          <div key={i} className="metric-card">
            <label>Jugador {i + 1} stack</label>
            <input inputMode="numeric" value={stack} onChange={(e) => updateArray(setStacks, i, e.target.value)} placeholder="Fichas" />
            <label>Premio lugar {i + 1}</label>
            <input inputMode="decimal" value={payouts[i] || ""} onChange={(e) => updateArray(setPayouts, i, e.target.value)} placeholder="$" />
          </div>
        ))}
      </div>

      <div className="hero-actions" style={{ marginTop: "1rem" }}>
        <button type="button" className="btn btn-secondary" onClick={agregarJugador}>+ Jugador</button>
        <button type="button" className="btn btn-ghost" onClick={quitarJugador}>- Jugador</button>
        <button type="button" onClick={calcular}>Calcular ICM</button>
      </div>

      {error && <p style={{ color: "var(--danger)", marginTop: "1rem" }}>{error}</p>}

      {resultado && (
        <div style={{ marginTop: "1.5rem", overflowX: "auto" }}>
          <table>
            <thead>
              <tr>
                <th>Jugador</th>
                <th>Stack</th>
                <th>% fichas</th>
                <th>Equity $</th>
                <th>% premios</th>
              </tr>
            </thead>
            <tbody>
              {resultado.map((r, i) => (
                <tr key={i}>
                  <td>{r.jugador}</td>
                  <td>{formatNumber(r.stack)}</td>
                  <td>{r.pctChips.toFixed(1)}%</td>
                  <td className="pos">${r.equity.toFixed(2)}</td>
                  <td>{r.pctPrize.toFixed(1)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/* ===================== EQUITY ENGINE ===================== */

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
    const av = a[i] ?? 0;
    const bv = b[i] ?? 0;
    if (av !== bv) return av - bv;
  }
  return 0;
}

function best5of7(cards7) {
  const combos = [];

  function comb(start, chosen) {
    if (chosen.length === 5) {
      combos.push(chosen.slice());
      return;
    }

    for (let i = start; i < 7; i++) {
      chosen.push(i);
      comb(i + 1, chosen);
      chosen.pop();
    }
  }

  comb(0, []);

  let best = null;

  for (const combo of combos) {
    const score = evaluate5(combo.map((i) => cards7[i]));
    if (!best || compareHands(score, best) > 0) best = score;
  }

  return best;
}

function cardKey(c) {
  return c.rank + "_" + c.suit;
}

function combosForPair(rank) {
  const combos = [];
  for (let i = 0; i < 4; i++) {
    for (let j = i + 1; j < 4; j++) {
      combos.push([{ rank, suit: i }, { rank, suit: j }]);
    }
  }
  return combos;
}

function combosSuited(high, low) {
  return [0, 1, 2, 3].map((s) => [{ rank: high, suit: s }, { rank: low, suit: s }]);
}

function combosOffsuit(high, low) {
  const combos = [];
  for (let s1 = 0; s1 < 4; s1++) {
    for (let s2 = 0; s2 < 4; s2++) {
      if (s1 !== s2) combos.push([{ rank: high, suit: s1 }, { rank: low, suit: s2 }]);
    }
  }
  return combos;
}

function expandSimpleToken(r1, r2, suffix) {
  if (r1 === r2) return combosForPair(r1);

  const high = Math.max(r1, r2);
  const low = Math.min(r1, r2);

  if (suffix === "s") return combosSuited(high, low);
  if (suffix === "o") return combosOffsuit(high, low);

  return [...combosSuited(high, low), ...combosOffsuit(high, low)];
}

function parseToken(tokenRaw) {
  const token = tokenRaw.trim().toUpperCase();
  const m = token.match(/^([2-9TJQKA])([2-9TJQKA])(S|O)?(\+)?$/);

  if (!m) return [];

  const r1 = rankValue(m[1]);
  const r2 = rankValue(m[2]);
  const suffix = m[3] ? m[3].toLowerCase() : null;
  const plus = !!m[4];

  if (!plus) return expandSimpleToken(r1, r2, suffix);

  if (r1 === r2) {
    let combos = [];
    for (let r = r1; r <= 14; r++) combos = combos.concat(combosForPair(r));
    return combos;
  }

  const high = Math.max(r1, r2);
  const lowStart = Math.min(r1, r2);
  let combos = [];

  for (let low = lowStart; low < high; low++) {
    combos = combos.concat(expandSimpleToken(high, low, suffix));
  }

  return combos;
}

function expandRange(rangeString) {
  const tokens = rangeString.split(",").map((t) => t.trim()).filter(Boolean);
  const seen = new Set();
  const result = [];

  for (const tok of tokens) {
    for (const combo of parseToken(tok)) {
      const key = combo.map(cardKey).sort().join("|");
      if (!seen.has(key)) {
        seen.add(key);
        result.push(combo);
      }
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

  for (let r = 2; r <= 14; r++) {
    for (let s = 0; s < 4; s++) {
      fullDeck.push({ rank: r, suit: s });
    }
  }

  const heroKeys = new Set(heroCards.map(cardKey));

  let wins = 0;
  let ties = 0;
  let losses = 0;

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

    if (cmp > 0) wins++;
    else if (cmp === 0) ties++;
    else losses++;
  }

  return { wins, ties, losses, trials };
}

const RANKS = ["A", "K", "Q", "J", "T", "9", "8", "7", "6", "5", "4", "3", "2"];
const SUITS = [
  { v: 0, label: "♠" },
  { v: 1, label: "♥" },
  { v: 2, label: "♦" },
  { v: 3, label: "♣" },
];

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
  const [villainRange, setVillainRange] = useState(RANGOS_POSICION.BTN);
  const [posicion, setPosicion] = useState("BTN");
  const [resultado, setResultado] = useState(null);
  const [error, setError] = useState("");
  const [calculando, setCalculando] = useState(false);

  function cargarPreset(pos) {
    setPosicion(pos);
    setVillainRange(RANGOS_POSICION[pos]);
    setResultado(null);
    setError("");
  }

  function calcular() {
    setError("");
    setResultado(null);

    const heroCards = [
      { rank: rankValue(r1), suit: s1 },
      { rank: rankValue(r2), suit: s2 },
    ];

    if (heroCards[0].rank === heroCards[1].rank && heroCards[0].suit === heroCards[1].suit) {
      setError("Las dos cartas no pueden ser exactamente iguales.");
      return;
    }

    if (!villainRange.trim()) {
      setError("Carga un preset o escribe un rango para el villano.");
      return;
    }

    const combosRaw = expandRange(villainRange);
    const combos = filterConflicts(combosRaw, heroCards);

    if (combos.length === 0) {
      setError("El rango no tiene combos válidos. Revisa la mano o el rango.");
      return;
    }

    setCalculando(true);

    setTimeout(() => {
      const sim = simulateEquity(heroCards, combos);
      const pctWin = ((sim.wins + sim.ties / 2) / sim.trials) * 100;

      setResultado({
        ...sim,
        pctWin,
        combosCount: combos.length,
      });

      setCalculando(false);
    }, 10);
  }

  let lectura = "";
  if (resultado) {
    if (resultado.pctWin >= 60) lectura = "Vas muy por delante de este rango.";
    else if (resultado.pctWin >= 50) lectura = "Vas ligeramente por delante.";
    else if (resultado.pctWin >= 40) lectura = "Spot cercano. Necesitas buenas pot odds o fold equity.";
    else lectura = "Vas por detrás. Cuidado con pagar sin odds claras.";
  }

  return (
    <div className="card">
      <ToolHeader
        title="Calculadora de Equity"
        description="Compara tu mano contra un rango preflop aproximado y estima qué tanto equity tienes."
      />

      <label>Tu mano</label>
      <div className="grid grid-4" style={{ marginBottom: "1rem" }}>
        <select value={r1} onChange={(e) => setR1(e.target.value)}>
          {RANKS.map((r) => <option key={r} value={r}>{r}</option>)}
        </select>
        <select value={s1} onChange={(e) => setS1(Number(e.target.value))}>
          {SUITS.map((s) => <option key={s.v} value={s.v}>{s.label}</option>)}
        </select>
        <select value={r2} onChange={(e) => setR2(e.target.value)}>
          {RANKS.map((r) => <option key={r} value={r}>{r}</option>)}
        </select>
        <select value={s2} onChange={(e) => setS2(Number(e.target.value))}>
          {SUITS.map((s) => <option key={s.v} value={s.v}>{s.label}</option>)}
        </select>
      </div>

      <label>Rango del villano</label>
      <div className="hero-actions" style={{ marginBottom: "1rem" }}>
        {Object.keys(RANGOS_POSICION).map((pos) => (
          <button
            key={pos}
            type="button"
            className={posicion === pos ? "btn btn-primary" : "btn btn-secondary"}
            onClick={() => cargarPreset(pos)}
          >
            vs {pos}
          </button>
        ))}
      </div>

      <textarea
        rows={2}
        value={villainRange}
        onChange={(e) => {
          setVillainRange(e.target.value);
          setResultado(null);
        }}
        placeholder="Ej: 66+,ATs+,AJo+,KQs"
      />

      <button type="button" onClick={calcular} disabled={calculando}>
        {calculando ? "Calculando..." : "Calcular equity"}
      </button>

      {error && <p style={{ color: "var(--danger)", marginTop: "1rem" }}>{error}</p>}

      {resultado && (
        <div className="metric-card" style={{ marginTop: "1.25rem" }}>
          <span className="stat-label">Tu equity estimada</span>
          <div className={`stat-value ${resultado.pctWin >= 50 ? "pos" : "neg"}`}>
            {resultado.pctWin.toFixed(1)}%
          </div>
          <p className="muted">{lectura}</p>

          <div className="stat-row" style={{ marginTop: "1rem" }}>
            <div className="stat-block">
              <span className="stat-label">Ganas</span>
              <span>{((resultado.wins / resultado.trials) * 100).toFixed(1)}%</span>
            </div>
            <div className="stat-block">
              <span className="stat-label">Empatas</span>
              <span>{((resultado.ties / resultado.trials) * 100).toFixed(1)}%</span>
            </div>
            <div className="stat-block">
              <span className="stat-label">Pierdes</span>
              <span>{((resultado.losses / resultado.trials) * 100).toFixed(1)}%</span>
            </div>
            <div className="stat-block">
              <span className="stat-label">Combos</span>
              <span>{resultado.combosCount}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ===================== PAGE ===================== */

export default function ToolsPage() {
  return (
    <div>
      <section className="card hero-card" style={{ minHeight: "auto" }}>
        <div className="hero-content">
          <span className="eyebrow">EVLab Tools</span>
          <h1>Herramientas de estudio</h1>
          <p className="hero-subtitle">
            Calcula tu stack en BBs, revisa ICM y estima equity contra rangos preflop.
          </p>
        </div>
      </section>

      <CalculadoraBB />
      <CalculadoraICM />
      <CalculadoraEquity />
    </div>
  );
}
