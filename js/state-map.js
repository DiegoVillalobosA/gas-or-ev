import { DEFAULT_SCENARIO, validateScenario, parseStateRows, calculateCosts, resultsToCsv } from './cost-model.js';

const asset = name => new URL(name, import.meta.url).href;
const cash = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const whole = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
const smallStates = ['50', '33', '25', '44', '09', '34', '10', '24', '11'];
const labelOffsets = { '28': [-6, 0], '01': [6, 0] };
let instanceCount = 0;

export async function createStateMap(container, options = {}) {
  if (!(container instanceof Element)) throw new TypeError('Pass a container element to createStateMap.');
  const d3 = options.d3 ?? globalThis.d3;
  if (!d3?.geoAlbersUsa) throw new Error('Load D3 v7 before creating the map.');
  const id = `state-map-${++instanceCount}`;
  const root = document.createElement('section');
  root.className = 'state-cost-map';
  root.setAttribute('aria-label', 'State energy cost comparison');
  root.setAttribute('aria-busy', 'true');
  root.innerHTML = '<p class="sm-loading" role="status">Loading state prices and map boundaries...</p>';
  container.append(root);
  let rows, geography;
  try {
    const loaded = await Promise.all([d3.text(options.dataUrl ?? asset('data/state-prices.csv')), d3.json(options.geographyUrl ?? asset('data/us-states.geojson'))]);
    const [columns, ...records] = d3.csvParseRows(loaded[0]);
    rows = parseStateRows(records.map(record => Object.fromEntries(columns.map((column, index) => [column, record[index]]))));
    geography = loaded[1];
    if (geography?.type !== 'FeatureCollection' || !Array.isArray(geography.features)) throw new Error('Invalid state boundaries.');
    const ids = new Set(geography.features.map(feature => feature.id));
    if (rows.some(row => !ids.has(row.fips))) throw new Error('A state price could not be matched to its boundary.');
  } catch (error) {
    root.setAttribute('aria-busy', 'false');
    root.innerHTML = '<p class="sm-error" role="alert">The map could not load its data. Open this page through a local web server, then reload it.</p>';
    throw error;
  }
  let scenario = validateScenario({ ...DEFAULT_SCENARIO, ...options.scenario });
  let selected = rows.some(row => row.fips === options.selectedState) ? options.selectedState : rows.some(row => row.fips === '04') ? '04' : rows[0].fips;
  let results = [];
  let resultsById = new Map();
  let announcement;
  const cleanup = new AbortController();
  const listen = (element, type, handler) => element.addEventListener(type, handler, { signal: cleanup.signal });
  const q = selector => root.querySelector(selector);
  const color = d3.scaleLinear().range(['#d62728', '#f7f7f7', '#1f77b4']).interpolate(d3.interpolateLab);
  const captions = options.showCaptions !== false;
  const textColor = value => {
    const { r, g, b } = d3.rgb(color(value));
    const [red, green, blue] = [r, g, b].map(channel => { const s = channel / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; });
    const luminance = red * 0.2126 + green * 0.7152 + blue * 0.0722;
    return luminance > 0.179 ? '#000000' : '#ffffff';
  };
  const year = rows[0].year;
  root.innerHTML = `
    ${captions ? '<p class="sm-subtitle">Estimated annual energy savings at <span data-value="miles"></span> miles per year</p>' : ''}
    <div class="sm-picker"><label for="${id}-state">State:</label> <select id="${id}-state" class="sm-state-select" aria-label="Choose a state"></select></div>
    <div class="sm-map-frame"><svg class="sm-map" viewBox="0 0 900 530" role="group" aria-labelledby="${id}-map-title" aria-describedby="${id}-map-help"><title id="${id}-map-title">Annual EV energy savings by state</title></svg><div class="sm-tooltip" id="${id}-tooltip" role="tooltip" hidden></div></div>
    <div class="sm-legend"><span>EV savings per year</span><svg class="sm-legend-key" viewBox="0 0 360 40" role="img"><defs><linearGradient id="${id}-gradient"></linearGradient></defs><rect x="30" y="4" width="300" height="9" fill="url(#${id}-gradient)"/><g class="sm-legend-axis" transform="translate(0,13)"></g></svg></div>
    <p id="${id}-map-help" class="sm-visually-hidden">Hover to preview. Select a state using the map or menu. On the map, use arrow keys to move between states.</p>
    <p class="sm-takeaway"></p>
    ${captions ? `<p class="sm-source">Source: EIA <a href="https://www.eia.gov/electricity/annual/table.php?t=epa_02_10.html" target="_blank" rel="noopener">electricity</a> and <a href="https://www.eia.gov/state/seds/seds-data-complete.php" target="_blank" rel="noopener">gasoline</a>, ${year}. Assumes <span data-value="mpg"></span> MPG and <span data-value="ev-use"></span> kWh/100 miles, including charging losses. Energy costs only.</p>` : ''}
    <p class="sm-live sm-visually-hidden" role="status" aria-live="polite" aria-atomic="true"></p>`;

  const select = q('.sm-state-select');
  for (const row of rows) select.add(new Option(row.name, row.fips));
  const svg = d3.select(q('.sm-map'));
  const featureById = new Map(geography.features.map(feature => [feature.id, feature]));
  const stateById = new Map(rows.map(row => [row.fips, row]));
  const features = geography.features.filter(feature => stateById.has(feature.id));
  const projection = d3.geoAlbersUsa().fitExtent([[14, 18], [801, 506]], { type: 'FeatureCollection', features });
  const path = d3.geoPath(projection);
  const paths = svg.append('g').attr('class', 'sm-states').selectAll('path').data(features).join('path').attr('d', path).attr('data-state', feature => feature.id).attr('role', 'button').attr('aria-hidden', feature => smallStates.includes(feature.id) ? 'true' : null).attr('class', 'sm-state');
  svg.append('g').attr('class', 'sm-map-labels').attr('aria-hidden', 'true').selectAll('text').data(features.filter(feature => !smallStates.includes(feature.id))).join('text').attr('transform', feature => { const [x, y] = path.centroid(feature); const [dx, dy] = labelOffsets[feature.id] ?? [0, 0]; return `translate(${x + dx},${y + dy})`; }).attr('dy', '0.32em').text(feature => stateById.get(feature.id).abbr);
  const calls = svg.append('g').attr('class', 'sm-callouts');
  const callouts = calls.selectAll('g').data(smallStates.filter(fips => stateById.has(fips)).map(fips => featureById.get(fips))).join('g').attr('transform', (_, index) => `translate(827,${76 + index * 39})`).attr('role', 'button').attr('class', 'sm-state-callout').attr('data-state', feature => feature.id);
  callouts.append('rect').attr('width', 50).attr('height', 29);
  callouts.append('text').attr('x', 25).attr('y', 19).attr('text-anchor', 'middle').text(feature => stateById.get(feature.id).abbr);
  const outline = svg.append('path').attr('class', 'sm-selection-outline').attr('aria-hidden', 'true');
  const tooltip = q('.sm-tooltip');
  const legendScale = d3.scaleLinear().range([30, 330]);
  const legendAxis = d3.select(q('.sm-legend-axis'));
  const legendGradient = d3.select(q('.sm-legend-key linearGradient'));
  const setValue = (name, value) => { const element = q(`[data-value="${name}"]`); if (element) element.textContent = value; };

  function verdict(row) { return row.winner === 'tie' ? 'the same energy cost' : row.winner === 'ev' ? 'less with home charging' : 'less with gasoline'; }
  function hideTooltip() { tooltip.hidden = true; paths.attr('aria-describedby', null); callouts.attr('aria-describedby', null); }
  function showTooltip(event, feature) {
    if (event.pointerType === 'touch') return;
    const row = resultsById.get(feature.id);
    tooltip.replaceChildren();
    const title = document.createElement('strong'); title.textContent = row.name;
    const amount = document.createElement('span'); amount.className = 'sm-tooltip-amount'; amount.textContent = `${cash.format(Math.abs(row.annualSavings))} ${verdict(row)}`;
    const rates = document.createElement('span'); rates.textContent = `${cash.format(row.gasAnnual)} gas · ${cash.format(row.evAnnual)} charging / year`;
    tooltip.append(title, amount, rates);
    tooltip.hidden = false;
    const bounds = q('.sm-map-frame').getBoundingClientRect();
    const target = event.currentTarget.getBoundingClientRect();
    const x = event.clientX || target.left + target.width / 2;
    const y = event.clientY || target.top + target.height / 2;
    tooltip.style.left = Math.max(8, Math.min(x - bounds.left + 14, bounds.width - tooltip.offsetWidth - 8)) + 'px';
    tooltip.style.top = Math.max(8, Math.min(y - bounds.top - tooltip.offsetHeight - 14, bounds.height - tooltip.offsetHeight - 8)) + 'px';
    event.currentTarget.setAttribute('aria-describedby', `${id}-tooltip`);
  }
  function keyState(event, feature) {
    const index = rows.findIndex(row => row.fips === feature.id);
    let next;
    if (['ArrowRight', 'ArrowDown'].includes(event.key)) next = (index + 1) % rows.length;
    if (['ArrowLeft', 'ArrowUp'].includes(event.key)) next = (index - 1 + rows.length) % rows.length;
    if (event.key === 'Home') next = 0;
    if (event.key === 'End') next = rows.length - 1;
    if (next !== undefined) {
      event.preventDefault(); selectState(rows[next].fips);
      q(`${smallStates.includes(selected) ? '.sm-state-callout' : '.sm-state'}[data-state="${selected}"]`).focus();
    } else if (['Enter', ' '].includes(event.key)) { event.preventDefault(); selectState(feature.id); hideTooltip(); }
    else if (event.key === 'Escape') hideTooltip();
  }
  for (const targets of [paths, callouts]) targets.on('pointerenter.stateMap', showTooltip).on('pointermove.stateMap', showTooltip).on('pointerleave.stateMap', hideTooltip).on('focus.stateMap', showTooltip).on('blur.stateMap', hideTooltip).on('click.stateMap', (_, feature) => { selectState(feature.id); hideTooltip(); }).on('keydown.stateMap', keyState);

  function render() {
    results = rows.map(row => calculateCosts(row, scenario));
    resultsById = new Map(results.map(row => [row.fips, row]));
    const row = resultsById.get(selected);
    const place = row.fips === '11' ? 'the District of Columbia' : row.name;
    const low = Math.min(0, d3.min(results, result => result.annualSavings));
    const high = Math.max(0, d3.max(results, result => result.annualSavings));
    legendScale.domain(low === high ? [0, 1500] : [low, high]).nice(3);
    const [legendLow, legendHigh] = legendScale.domain();
    const reach = Math.max(-legendLow, legendHigh);
    color.domain([-reach, 0, reach]);
    const stops = [...new Set([...d3.range(11).map(step => legendLow + (legendHigh - legendLow) * step / 10), 0])].sort(d3.ascending);
    legendGradient.selectAll('stop').data(stops).join('stop').attr('offset', value => `${(value - legendLow) / (legendHigh - legendLow) * 100}%`).attr('stop-color', value => color(value));
    legendAxis.call(d3.axisBottom(legendScale).ticks(3).tickSize(4).tickFormat(value => cash.format(value))).attr('font-family', null);
    legendAxis.select('.domain').remove();
    q('.sm-legend-key').setAttribute('aria-label', 'Annual EV energy savings from ' + cash.format(legendLow) + ' to ' + cash.format(legendHigh) + '. Blue means home charging costs less, red means gasoline costs less, and near-white marks $0.');
    select.value = selected;
    paths.attr('fill', feature => color(resultsById.get(feature.id).annualSavings)).attr('aria-pressed', feature => String(feature.id === selected)).attr('tabindex', feature => feature.id === selected && !smallStates.includes(feature.id) ? 0 : -1).attr('aria-label', feature => { const value = resultsById.get(feature.id); return `${value.name}: ${cash.format(Math.abs(value.annualSavings))} ${verdict(value)} per year. Select state.`; });
    callouts.attr('aria-pressed', feature => String(feature.id === selected)).attr('tabindex', feature => feature.id === selected ? 0 : -1).attr('aria-label', feature => { const value = resultsById.get(feature.id); return `${value.name}: ${cash.format(Math.abs(value.annualSavings))} ${verdict(value)} per year. Select state.`; });
    callouts.select('rect').attr('fill', feature => color(resultsById.get(feature.id).annualSavings));
    callouts.select('text').attr('fill', feature => textColor(resultsById.get(feature.id).annualSavings));
    svg.selectAll('.sm-map-labels text').attr('fill', feature => textColor(resultsById.get(feature.id).annualSavings));
    outline.attr('d', path(featureById.get(selected)));
    setValue('miles', whole.format(scenario.annualMiles));
    setValue('mpg', scenario.gasMpg);
    setValue('ev-use', scenario.evKwhPer100Miles);
    q('.sm-takeaway').textContent = row.winner === 'tie'
      ? scenario.annualMiles === 0
        ? 'At 0 miles, gasoline and home charging both cost $0 per year in ' + place + '.'
        : 'In ' + place + ', gasoline and home charging have the same annual energy cost.'
      : 'In ' + place + ', ' + (row.winner === 'ev' ? 'home charging' : 'gasoline') + ' saves about ' + cash.format(Math.abs(row.annualSavings)) + ' per year compared with ' + (row.winner === 'ev' ? 'gasoline' : 'home charging') + '.';
    clearTimeout(announcement);
    announcement = setTimeout(() => { q('.sm-live').textContent = `${row.name}. ${cash.format(Math.abs(row.annualSavings))} ${verdict(row)} per year, at ${whole.format(scenario.annualMiles)} miles.`; }, 200);
  }
  function updateScenario(partial) { scenario = validateScenario({ ...scenario, ...partial }); hideTooltip(); render(); options.onScenarioChange?.({ ...scenario }); }
  function selectState(fips) { if (!stateById.has(fips)) throw new Error(`Unknown state FIPS: ${fips}`); selected = fips; hideTooltip(); render(); options.onStateChange?.({ ...resultsById.get(selected) }); }
  listen(select, 'change', () => selectState(select.value));
  render(); root.setAttribute('aria-busy', 'false');
  return {
    updateScenario,
    selectState,
    getState: () => ({ scenario: { ...scenario }, selectedState: selected, results: results.map(row => ({ ...row })) }),
    exportResults: () => resultsToCsv(results, scenario),
    destroy: () => { cleanup.abort(); clearTimeout(announcement); paths.on('.stateMap', null); callouts.on('.stateMap', null); root.remove(); }
  };
}
