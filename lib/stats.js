export function calcResultadoTotal(hands) {
  return hands.reduce((sum, h) => sum + (Number(h.result) || 0), 0);
}

export function calcManosJugadas(hands) {
  return hands.length;
}

export function calcBB100(hands) {
  const manos = calcManosJugadas(hands);
  if (manos === 0) return 0;
  const resultado = calcResultadoTotal(hands);
  return (resultado / manos) * 100;
}

export function calcROI(hands, buyinPromedio) {
  if (!buyinPromedio || hands.length === 0) return 0;
  const resultado = calcResultadoTotal(hands);
  const totalInvertido = buyinPromedio * hands.length;
  return (resultado / totalInvertido) * 100;
}

export function agruparPorStake(hands) {
  const grupos = {};
  for (const h of hands) {
    const key = h.stake || "Sin stake";
    if (!grupos[key]) grupos[key] = [];
    grupos[key].push(h);
  }
  return grupos;
}
