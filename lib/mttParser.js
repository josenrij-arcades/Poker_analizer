// ============================================================
// Parser de hand history de GGPoker (formato texto, sin IA)
// ============================================================

function rankValue(ch) {
  const map = { T: 10, J: 11, Q: 12, K: 13, A: 14 };
  return map[ch] || Number(ch);
}

export const RANGOS_POSICION = {
  UTG: "66+,ATs+,AJo+,KQs",
  MP: "44+,A8s+,KTs+,QTs+,JTs,A9o+,KQo",
  CO: "22+,A2s+,K8s+,Q9s+,J9s+,T8s+,98s,A7o+,KTo+,QTo+",
  BTN: "22+,A2s+,K2s+,Q5s+,J7s+,T7s+,97s+,87s,76s,A2o+,K8o+,Q9o+,JTo",
  SB: "22+,A2s+,K5s+,Q8s+,J8s+,T8s+,98s,A5o+,K9o+,QTo+",
  BB: "33+,A4s+,K8s+,Q9s+,J9s+,T8s+,98s,A8o+,KTo+,QTo+",
};

function bucketPosition(label) {
  if (label === "UTG") return "UTG";
  if (label.startsWith("UTG+")) return "MP";
  if (label === "HJ") return "CO";
  if (label === "CO") return "CO";
  if (label === "BTN" || label === "BTN/SB") return "BTN";
  if (label === "SB") return "SB";
  if (label === "BB") return "BB";
  return "MP";
}

export function isHandInRange(rank1Char, suit1Char, rank2Char, suit2Char, rangeString) {
  const r1 = rankValue(rank1Char);
  const r2 = rankValue(rank2Char);
  const suited = suit1Char === suit2Char;
  const handHigh = Math.max(r1, r2);
  const handLow = Math.min(r1, r2);
  const isPairHand = r1 === r2;

  const tokens = rangeString.split(",").map((t) => t.trim().toUpperCase());
  for (const token of tokens) {
    const m = token.match(/^([2-9TJQKA])([2-9TJQKA])(S|O)?(\+)?$/);
    if (!m) continue;
    const tr1 = rankValue(m[1]);
    const tr2 = rankValue(m[2]);
    const suffix = m[3] ? m[3].toLowerCase() : null;
    const plus = !!m[4];

    if (tr1 === tr2) {
      if (!isPairHand) continue;
      if (plus ? handHigh >= tr1 : handHigh === tr1) return true;
      continue;
    }

    if (isPairHand) continue;
    const tokenHigh = Math.max(tr1, tr2);
    const tokenLow = Math.min(tr1, tr2);
    if (suffix === "s" && !suited) continue;
    if (suffix === "o" && suited) continue;
    if (handHigh !== tokenHigh) continue;
    if (plus ? handLow >= tokenLow : handLow === tokenLow) return true;
  }
  return false;
}

function getPositionLabels(n) {
  if (n === 2) return ["BTN/SB", "BB"];
  if (n < 2) return ["BTN/SB"];
  const labels = new Array(n);
  labels[0] = "BTN";
  labels[1] = "SB";
  labels[2] = "BB";
  const lateLabels = [];
  if (n >= 4) lateLabels.unshift("CO");
  if (n >= 5) lateLabels.unshift("HJ");
  const numEarly = n - 3 - lateLabels.length;
  for (let i = 0; i < numEarly; i++) {
    labels[3 + i] = i === 0 ? "UTG" : `UTG+${i}`;
  }
  for (let i = 0; i < lateLabels.length; i++) {
    labels[n - lateLabels.length + i] = lateLabels[i];
  }
  return labels;
}

function firstIndexAfter(idx, candidates) {
  const valid = candidates.filter((i) => i !== -1 && i > idx);
  return valid.length ? Math.min(...valid) : Infinity;
}

function parseTimestamp(dateStr) {
  try {
    const [datePart, timePart] = dateStr.trim().split(" ");
    const [y, mo, d] = datePart.split("/").map(Number);
    const [h, mi, s] = timePart.split(":").map(Number);
    return new Date(y, mo - 1, d, h, mi, s).getTime();
  } catch (e) {
    return 0;
  }
}

function parseHand(handText) {
  const lines = handText.split("\n").map((l) => l.trim()).filter(Boolean);
  if (lines.length === 0) return null;

  const header1 = lines[0].match(
    /^Poker Hand #(\S+): Tournament #(\d+), (.+?) Hold'em No Limit - Level\d+\(([\d,]+)\/([\d,]+)(?:\((\d+)\))?\) - (.+)$/
  );
  if (!header1) return null;

  const header2 = lines[1]?.match(/Seat #(\d+) is the button/);
  if (!header2) return null;
  const buttonSeat = Number(header2[1]);

  const seats = [];
  for (let i = 2; i < lines.length; i++) {
    const m = lines[i].match(/^Seat (\d+): (.+?) \(([\d,]+) in chips\)$/);
    if (!m) break;
    seats.push({ seat: Number(m[1]), name: m[2] });
  }
  if (seats.length === 0) return null;
  seats.sort((a, b) => a.seat - b.seat);

  const heroIndex = seats.findIndex((s) => s.name === "Hero");
  if (heroIndex === -1) return null;

  const n = seats.length;
  const positionLabels = getPositionLabels(n);
  const buttonIdx = seats.findIndex((s) => s.seat === buttonSeat);
  if (buttonIdx === -1) return null;

  const heroOffset = (heroIndex - buttonIdx + n) % n;
  const heroPosition = positionLabels[heroOffset];

  const heroDealtLine = lines.find((l) => l.startsWith("Dealt to Hero"));
  const cardsMatch = heroDealtLine?.match(/\[(.+?)\]/);
  if (!cardsMatch) return null;
  const heroCardsRaw = cardsMatch[1];
  const [card1, card2] = heroCardsRaw.split(" ");

  const idxHole = lines.findIndex((l) => l === "*** HOLE CARDS ***");
  const idxFlop = lines.findIndex((l) => l.startsWith("*** FLOP ***"));
  const idxTurn = lines.findIndex((l) => l.startsWith("*** TURN ***"));
  const idxShowdown = lines.findIndex((l) => l === "*** SHOWDOWN ***");
  const idxSummary = lines.findIndex((l) => l === "*** SUMMARY ***");
  if (idxHole === -1) return null;

  const preflopEndIdx = firstIndexAfter(idxHole, [idxFlop, idxShowdown, idxSummary]);
  const preflopLines = lines.slice(idxHole + 1, preflopEndIdx === Infinity ? lines.length : preflopEndIdx);

  let flopLines = [];
  if (idxFlop !== -1) {
    const flopEndIdx = firstIndexAfter(idxFlop, [idxTurn, idxShowdown, idxSummary]);
    flopLines = lines.slice(idxFlop + 1, flopEndIdx === Infinity ? lines.length : flopEndIdx);
  }

  let raiseCount = 0;
  let lastAggressor = null;
  let heroVpip = false;
  let heroPfr = false;
  let heroOpened = false;
  let hero3bet = false;
  let heroFoldedPreflop = false;
  let heroActedPreflop = false;
  let heroFacedPriorRaise = false;

  for (const line of preflopLines) {
    const m = line.match(/^(\S.*?): (folds|checks|calls ([\d,]+)(?: and is all-in)?|raises ([\d,]+) to ([\d,]+)(?: and is all-in)?|bets ([\d,]+)(?: and is all-in)?)$/);
    if (!m) continue;
    const player = m[1];
    const actionWord = m[2];

    if (player === "Hero" && !heroActedPreflop) {
      heroFacedPriorRaise = raiseCount >= 1;
      heroActedPreflop = true;
    }

    if (actionWord.startsWith("raises")) {
      raiseCount++;
      lastAggressor = player;
      if (player === "Hero") {
        heroPfr = true;
        heroVpip = true;
        if (raiseCount === 1) heroOpened = true;
        if (raiseCount === 2) hero3bet = true;
      }
    } else if (actionWord.startsWith("calls")) {
      if (player === "Hero") heroVpip = true;
    } else if (actionWord === "folds") {
      if (player === "Hero") heroFoldedPreflop = true;
    }
  }

  const heroCbetOpportunity = lastAggressor === "Hero" && flopLines.some((l) => l.startsWith("Hero:"));
  let heroCbet = false;
  if (heroCbetOpportunity) {
    const heroFlopLine = flopLines.find((l) => l.startsWith("Hero:"));
    if (heroFlopLine && /bets/.test(heroFlopLine)) heroCbet = true;
  }

  let heroOpenInRange = null;
  const heroPositionBucket = bucketPosition(heroPosition);
  if (heroOpened) {
    const rango = RANGOS_POSICION[heroPositionBucket];
    if (rango) {
      heroOpenInRange = isHandInRange(card1[0], card1[1], card2[0], card2[1], rango);
    }
  }

  const heroAllIn = lines.some((l) => /^Hero:.*all-in/.test(l));
  const heroSummaryLine = lines.find((l) => /^Seat \d+: Hero\b/.test(l));
  let heroWonHand = null;
  if (heroSummaryLine) {
    if (/\bwon\b/.test(heroSummaryLine)) heroWonHand = true;
    else if (/\blost\b/.test(heroSummaryLine)) heroWonHand = false;
  }

  return {
    handId: header1[1],
    tournamentName: header1[3],
    timestamp: parseTimestamp(header1[7]),
    heroPosition,
    heroPositionBucket,
    heroCardsDisplay: `${card1}${card2}`,
    heroVpip,
    heroPfr,
    heroOpened,
    hero3bet,
    heroFacedPriorRaise,
    heroFoldedPreflop,
    heroCbetOpportunity,
    heroCbet,
    heroOpenInRange,
    heroAllIn,
    heroWonHand,
    heroSummaryLine,
  };
}

export function parseHandsFromText(text) {
  const blocks = text.split(/\n(?=Poker Hand #)/);
  const resultados = [];
  for (const block of blocks) {
    try {
      const r = parseHand(block);
      if (r) resultados.push(r);
    } catch (e) {
      // mano malformada, se omite
    }
  }
  return resultados;
}

export function aggregateMttStats(allHands) {
  const total = allHands.length;
  if (total === 0) return null;

  const vpipCount = allHands.filter((h) => h.heroVpip).length;
  const pfrCount = allHands.filter((h) => h.heroPfr).length;
  const threeBetOpportunities = allHands.filter((h) => h.heroFacedPriorRaise).length;
  const threeBetCount = allHands.filter((h) => h.hero3bet).length;
  const cbetOpportunities = allHands.filter((h) => h.heroCbetOpportunity).length;
  const cbetCount = allHands.filter((h) => h.heroCbet).length;

  const opens = allHands.filter((h) => h.heroOpened);
  const opensInRange = opens.filter((h) => h.heroOpenInRange === true).length;
  const opensOutOfRange = opens.filter((h) => h.heroOpenInRange === false).length;

  const byPosition = {};
  for (const h of opens) {
    const b = h.heroPositionBucket;
    if (!byPosition[b]) byPosition[b] = { total: 0, inRange: 0, outOfRange: 0 };
    byPosition[b].total++;
    if (h.heroOpenInRange) byPosition[b].inRange++;
    else if (h.heroOpenInRange === false) byPosition[b].outOfRange++;
  }

  const sampleOutOfRangeOpens = opens
    .filter((h) => h.heroOpenInRange === false)
    .slice(0, 8)
    .map((h) => ({ position: h.heroPosition, cards: h.heroCardsDisplay }));

  const sorted = [...allHands].sort((a, b) => b.timestamp - a.timestamp);
  const ultimaMano = sorted[0];
  const bustDetectado = !!(ultimaMano && ultimaMano.heroAllIn && ultimaMano.heroWonHand === false);
  const probableBust = bustDetectado
    ? {
        posicion: ultimaMano.heroPosition,
        cartas: ultimaMano.heroCardsDisplay,
        resumen: ultimaMano.heroSummaryLine,
      }
    : null;

  return {
    tournamentName: allHands[0]?.tournamentName || "Torneo",
    totalHands: total,
    vpipPct: (vpipCount / total) * 100,
    pfrPct: (pfrCount / total) * 100,
    threeBetPct: threeBetOpportunities ? (threeBetCount / threeBetOpportunities) * 100 : null,
    threeBetOpportunities,
    cbetPct: cbetOpportunities ? (cbetCount / cbetOpportunities) * 100 : null,
    cbetOpportunities,
    totalOpens: opens.length,
    opensInRangeCount: opensInRange,
    opensInRangePct: opens.length ? (opensInRange / opens.length) * 100 : null,
    opensOutOfRangeCount: opensOutOfRange,
    byPosition,
    sampleOutOfRangeOpens,
    bustDetectado,
    probableBust,
  };
}
