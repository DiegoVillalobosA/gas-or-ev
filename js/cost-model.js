export const DEFAULT_SCENARIO = Object.freeze({ annualMiles: 15000, gasMpg: 30, evKwhPer100Miles: 30 });
export const INPUT_LIMITS = Object.freeze({ annualMiles: [0, 40000], gasMpg: [10, 80], evKwhPer100Miles: [10, 60] });

export function validateScenario(value) {
  const result = {};
  for (const [key, [min, max]] of Object.entries(INPUT_LIMITS)) {
    if (typeof value[key] !== 'number' || !Number.isFinite(value[key]) || value[key] < min || value[key] > max) throw new RangeError(`${key} must be a number from ${min} to ${max}.`);
    result[key] = value[key];
  }
  return result;
}

export function parseStateRows(rows) {
  if (!Array.isArray(rows) || !rows.length) throw new Error('No state price data found.');
  const seen = new Set();
  const years = new Set();
  const result = rows.map(row => {
    const state = {
      fips: String(row.state_fips ?? '').padStart(2, '0'),
      abbr: String(row.state_abbr ?? ''),
      name: String(row.state_name ?? ''),
      year: Number(row.year),
      electricityCents: Number(row.electricity_cents_per_kwh),
      gasolineDollars: Number(row.gasoline_dollars_per_gallon)
    };
    if (!/^\d{2}$/.test(state.fips) || !/^[A-Z]{2}$/.test(state.abbr) || !state.name || seen.has(state.fips)) throw new Error('Invalid or duplicate state identifier.');
    if (!Number.isInteger(state.year) || state.year < 2000 || state.year > 2100) throw new Error(`Invalid price year for ${state.name}.`);
    if (!Number.isFinite(state.electricityCents) || state.electricityCents <= 0 || state.electricityCents > 200) throw new Error(`Invalid electricity price for ${state.name}.`);
    if (!Number.isFinite(state.gasolineDollars) || state.gasolineDollars <= 0 || state.gasolineDollars > 30) throw new Error(`Invalid gasoline price for ${state.name}.`);
    seen.add(state.fips);
    years.add(state.year);
    return Object.freeze(state);
  });
  if (years.size !== 1) throw new Error('State prices must use one common year.');
  return result.sort((a, b) => a.name.localeCompare(b.name));
}

export function calculateCosts(state, scenario) {
  const { annualMiles, gasMpg, evKwhPer100Miles } = validateScenario(scenario);
  if (!Number.isFinite(state.gasolineDollars) || state.gasolineDollars <= 0 || !Number.isFinite(state.electricityCents) || state.electricityCents <= 0) throw new RangeError('State prices must be positive finite numbers.');
  const gasAnnual = annualMiles / gasMpg * state.gasolineDollars;
  const evAnnual = annualMiles / 100 * evKwhPer100Miles * state.electricityCents / 100;
  const annualSavings = gasAnnual - evAnnual;
  return {
    ...state,
    gasAnnual,
    evAnnual,
    annualSavings,
    gasPerMile: state.gasolineDollars / gasMpg,
    evPerMile: evKwhPer100Miles / 100 * state.electricityCents / 100,
    breakEvenElectricityCents: state.gasolineDollars * 10000 / (gasMpg * evKwhPer100Miles),
    winner: Math.abs(annualSavings) < 0.005 ? 'tie' : annualSavings > 0 ? 'ev' : 'gas'
  };
}

export function resultsToCsv(results, scenario) {
  validateScenario(scenario);
  const columns = ['state_fips', 'state_abbr', 'state_name', 'price_year', 'electricity_cents_per_kwh', 'gasoline_dollars_per_gallon', 'annual_miles', 'gas_mpg', 'ev_kwh_per_100_miles', 'gas_annual_dollars', 'home_charging_annual_dollars', 'ev_annual_savings_dollars'];
  const escape = value => `"${String(value).replaceAll('"', '""')}"`;
  const lines = results.map(row => [row.fips, row.abbr, row.name, row.year, row.electricityCents, row.gasolineDollars, scenario.annualMiles, scenario.gasMpg, scenario.evKwhPer100Miles, row.gasAnnual.toFixed(2), row.evAnnual.toFixed(2), row.annualSavings.toFixed(2)].map(escape).join(','));
  return [columns.join(','), ...lines].join('\r\n') + '\r\n';
}
