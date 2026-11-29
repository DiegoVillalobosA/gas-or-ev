export const DEFAULT_SCENARIO = Object.freeze({ annualMiles: 15000, gasMpg: 30, evKwhPer100Miles: 30 });

export function parseStateRows(rows) {
  if (!rows.length) throw new Error('No state price data found.');
  const seen = new Set();
  const result = rows.map(row => {
    const state = {
      fips: String(row.state_fips ?? '').padStart(2, '0'),
      abbr: String(row.state_abbr ?? ''),
      name: String(row.state_name ?? ''),
      electricityCents: Number(row.electricity_cents_per_kwh),
      gasolineDollars: Number(row.gasoline_dollars_per_gallon)
    };
    if (!/^\d{2}$/.test(state.fips) || !/^[A-Z]{2}$/.test(state.abbr) || !state.name || seen.has(state.fips)) throw new Error('Invalid or duplicate state identifier.');
    if (!Number.isFinite(state.electricityCents) || state.electricityCents <= 0 || state.electricityCents > 200) throw new Error(`Invalid electricity price for ${state.name}.`);
    if (!Number.isFinite(state.gasolineDollars) || state.gasolineDollars <= 0 || state.gasolineDollars > 30) throw new Error(`Invalid gasoline price for ${state.name}.`);
    seen.add(state.fips);
    return Object.freeze(state);
  });
  return result.sort((a, b) => a.name.localeCompare(b.name));
}

export function calculateCosts(state, scenario) {
  const { annualMiles, gasMpg, evKwhPer100Miles } = scenario;
  const gasAnnual = annualMiles / gasMpg * state.gasolineDollars;
  const evAnnual = annualMiles / 100 * evKwhPer100Miles * state.electricityCents / 100;
  const annualSavings = gasAnnual - evAnnual;
  return {
    ...state,
    gasAnnual,
    evAnnual,
    annualSavings,
    winner: Math.abs(annualSavings) < 0.005 ? 'tie' : annualSavings > 0 ? 'ev' : 'gas'
  };
}
