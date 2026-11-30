export async function createScatterplot(container, { dataUrl = 'data/aaa_costs_2025.csv' } = {}) {
  const powertrains = ['Gas', 'Hybrid', 'Electric'];
  const names = { Gas: 'Gas', Hybrid: 'Hybrid', Electric: 'EV' };
  const colors = { Gas: '#d62728', Hybrid: '#ff7f0e', Electric: '#1f77b4' };
  const shapes = { Gas: d3.symbolCircle, Hybrid: d3.symbolTriangle, Electric: d3.symbolDiamond };
  const money = value => d3.format(Number.isInteger(value) ? '$,.0f' : '$,.2f')(value);
  const data = await d3.csv(dataUrl, row => ({
    category: row.category,
    powertrain: row.powertrain,
    fuel: +row.fuel,
    maintenance: +row.maintenance,
    operating: +row.fuel + +row.maintenance,
    depreciation: +row.depreciation
  }));
  const categories = [...new Set(data.map(row => row.category))];
  const selected = new Set(powertrains);
  const root = d3.select(container).append('div').attr('class', 'scatter-plot');
  const controls = root.append('div').attr('class', 'scatter-controls');
  const legend = controls.append('div').attr('class', 'scatter-legend')
    .attr('role', 'group').attr('aria-label', 'Show or hide powertrains');
  const picker = controls.append('label').attr('class', 'scatter-picker').text('Vehicle class');
  const select = picker.append('select').attr('id', 'scatter-category');
  select.selectAll('option').data(['All classes', ...categories]).join('option').text(value => value);
  const meta = root.append('div').attr('class', 'scatter-meta');
  meta.append('span').text('15,000 miles/year · Hover or Tab for cost details');
  const count = meta.append('span').attr('role', 'status').attr('aria-live', 'polite');
  const frame = root.append('div').attr('class', 'scatter-frame');
  const svg = frame.append('svg').attr('class', 'scatter-svg').attr('role', 'group')
    .attr('aria-labelledby', 'scatter-title scatter-description');
  svg.append('title').attr('id', 'scatter-title').text('Annual operating cost and depreciation');
  svg.append('desc').attr('id', 'scatter-description')
    .text('Category averages at 15,000 miles a year. Gas uses red circles, Hybrid orange triangles, EV blue diamonds. Lower costs are toward the bottom left. Axes stay fixed when filtering.');
  const background = svg.append('rect').attr('fill', 'white');
  const grid = svg.append('g').attr('class', 'scatter-grid').attr('aria-hidden', 'true');
  const xAxis = svg.append('g').attr('class', 'scatter-axis').attr('aria-hidden', 'true');
  const yAxis = svg.append('g').attr('class', 'scatter-axis').attr('aria-hidden', 'true');
  const xTitle = svg.append('text').attr('class', 'scatter-axis-title')
    .attr('text-anchor', 'middle').text('Annual operating cost ($)');
  const yTitle = svg.append('text').attr('class', 'scatter-axis-title').text('Annual depreciation ($)');
  const pointsLayer = svg.append('g');
  const empty = svg.append('text').attr('class', 'scatter-empty').attr('text-anchor', 'middle')
    .text('Select a powertrain to show points.');
  const takeaway = root.append('p').attr('class', 'scatter-takeaway').attr('aria-live', 'polite');
  const source = root.append('p').attr('class', 'scatter-source');
  source.append('span').text('Operating cost = fuel + maintenance. Source: ');
  source.append('a').attr('href', 'https://newsroom.aaa.com/wp-content/uploads/2025/09/AAA-Brochure-Your-Driving-Cost-9.2025.pdf#page=3')
    .attr('target', '_blank').attr('rel', 'noopener noreferrer').text('AAA, Your Driving Costs 2025, p. 3');
  source.append('span').text('. Selected-model category averages; USD per year.');
  const tooltip = d3.select(document.body).append('div').attr('class', 'scatter-tooltip')
    .attr('id', 'scatter-tooltip').attr('role', 'tooltip').attr('hidden', true);
  let visible = [];
  let points;
  let active = null;
  let x;
  let y;

  const buttons = legend.selectAll('button').data(powertrains).join('button')
    .attr('class', 'scatter-toggle').attr('type', 'button').attr('aria-pressed', 'true')
    .on('click', function (event, powertrain) {
      if (selected.has(powertrain)) selected.delete(powertrain);
      else selected.add(powertrain);
      d3.select(this).attr('aria-pressed', String(selected.has(powertrain)));
      render();
    });
  buttons.append('svg').attr('width', 20).attr('height', 20).attr('aria-hidden', 'true')
    .append('path').attr('transform', 'translate(10,10)')
    .attr('d', powertrain => d3.symbol().type(shapes[powertrain]).size(100)())
    .attr('fill', powertrain => powertrain === 'Gas' ? 'none' : colors[powertrain])
    .attr('stroke', powertrain => colors[powertrain]).attr('stroke-width', 1.8);
  buttons.append('span').text(powertrain => names[powertrain]);

  function hideTooltip() {
    active = null;
    tooltip.attr('hidden', true);
    if (points) points.classed('scatter-active', false).attr('aria-describedby', null);
  }

  function placeTooltip(clientX, clientY) {
    const bounds = tooltip.node().getBoundingClientRect();
    const left = Math.max(12, Math.min(clientX + 18, innerWidth - bounds.width - 12));
    const top = clientY + bounds.height + 18 > innerHeight
      ? Math.max(12, clientY - bounds.height - 18) : clientY + 18;
    tooltip.style('left', `${left}px`).style('top', `${top}px`);
  }

  function showTooltip(row, clientX, clientY) {
    if (active !== row) {
      active = row;
      tooltip.selectAll('*').remove();
      tooltip.append('strong').text(`${row.category} · ${names[row.powertrain]}`);
      tooltip.append('span').attr('class', 'scatter-tooltip-unit').text('Annual costs at 15,000 miles');
      const details = tooltip.append('dl');
      for (const [label, value] of [
        ['Fuel / charging', row.fuel], ['Maintenance', row.maintenance],
        ['Operating cost', row.operating], ['Depreciation', row.depreciation]
      ]) {
        details.append('dt').text(label);
        details.append('dd').text(money(value));
      }
      points.classed('scatter-active', point => point === row)
        .attr('aria-describedby', point => point === row ? 'scatter-tooltip' : null);
    }
    tooltip.attr('hidden', null);
    placeTooltip(clientX, clientY);
  }

  function focusPoint(event, row) {
    const bounds = event.currentTarget.querySelector('.scatter-mark').getBoundingClientRect();
    showTooltip(row, bounds.left + bounds.width / 2, bounds.top + bounds.height / 2);
  }

  function onScroll() {
    const focused = document.activeElement;
    if (active && focused.classList.contains('scatter-point') && root.node().contains(focused)) {
      focusPoint({ currentTarget: focused }, d3.select(focused).datum());
    } else hideTooltip();
  }

  function compare() {
    if (!visible.length) return 'No groups shown. Turn on a powertrain above to restore the chart.';
    if (!selected.has('Gas') || !selected.has('Electric')) {
      return 'Show Gas and EV together to compare operating cost and depreciation.';
    }
    const pairs = categories.map(category => ({
      category,
      gas: visible.find(row => row.category === category && row.powertrain === 'Gas'),
      electric: visible.find(row => row.category === category && row.powertrain === 'Electric')
    })).filter(pair => pair.gas && pair.electric);
    if (select.property('value') !== 'All classes') {
      const { category, gas, electric } = pairs[0];
      const running = electric.operating - gas.operating;
      const depreciation = electric.depreciation - gas.depreciation;
      const operatingText = running === 0 ? 'the same to run' : `${money(Math.abs(running))} ${running < 0 ? 'less' : 'more'} to run`;
      const depreciationText = depreciation === 0 ? 'has the same depreciation as Gas' : `depreciates ${money(Math.abs(depreciation))} ${depreciation < 0 ? 'less' : 'more'} than Gas`;
      return `${category}: the EV costs ${operatingText} per year and ${depreciationText} per year.`;
    }
    const lowerRunning = pairs.filter(pair => pair.electric.operating < pair.gas.operating).length;
    const higherDepreciation = pairs.filter(pair => pair.electric.depreciation > pair.gas.depreciation).length;
    if (lowerRunning === pairs.length && higherDepreciation === pairs.length) {
      return `In all ${pairs.length} classes shown, the EV costs less to run but depreciates more than Gas. Other ownership costs also matter.`;
    }
    return `The EV has lower operating costs in ${lowerRunning} of ${pairs.length} classes shown and higher depreciation in ${higherDepreciation} of ${pairs.length}. Other ownership costs also matter.`;
  }

  function labelPosition(row) {
    if (row.powertrain === 'Gas' && row.category === 'Medium Sedan') return { dx: 17, dy: 24, anchor: 'start' };
    if (row.powertrain === 'Gas' && row.category === 'Compact SUV') return { dx: 17, dy: -17, anchor: 'start' };
    if (row.powertrain === 'Hybrid' && row.category === 'Pickup Truck') return { dx: 0, dy: -19, anchor: 'middle' };
    if (row.powertrain === 'Gas' && row.category === 'Pickup Truck') return { dx: -14, dy: 22, anchor: 'end' };
    return { dx: 14, dy: 4, anchor: 'start' };
  }

  function render() {
    hideTooltip();
    const width = frame.node().clientWidth;
    if (!width) return;
    const height = 458;
    const margin = { top: 36, right: 26, bottom: 60, left: 78 };
    // Keep the same domains when filters change so point positions stay comparable.
    x = d3.scaleLinear().domain([1800, 4700]).range([margin.left, width - margin.right]);
    y = d3.scaleLinear().domain([3000, 9000]).range([height - margin.bottom, margin.top]);
    visible = data.filter(row => selected.has(row.powertrain) &&
      (select.property('value') === 'All classes' || row.category === select.property('value')));
    svg.attr('width', width).attr('height', height).attr('viewBox', `0 0 ${width} ${height}`);
    background.attr('width', width).attr('height', height);
    grid.attr('transform', `translate(${margin.left},0)`)
      .call(d3.axisLeft(y).tickValues(d3.range(3000, 9001, 1000)).tickSize(-(width - margin.left - margin.right)).tickFormat(''));
    xAxis.attr('transform', `translate(0,${height - margin.bottom})`)
      .call(d3.axisBottom(x).tickValues(width < 650 ? [2000, 3000, 4000] : d3.range(2000, 4501, 500))
        .tickFormat(d3.format('$,.0f')).tickPadding(10).tickSizeOuter(0));
    yAxis.attr('transform', `translate(${margin.left},0)`)
      .call(d3.axisLeft(y).tickValues(d3.range(3000, 9001, 1000)).tickFormat(d3.format('$,.0f')).tickSize(0).tickPadding(12));
    xTitle.attr('x', (margin.left + width - margin.right) / 2).attr('y', height - 9);
    yTitle.attr('x', margin.left).attr('y', 15);
    count.text(`${visible.length} of ${data.length} groups`);
    empty.attr('x', (margin.left + width - margin.right) / 2).attr('y', height / 2)
      .attr('display', visible.length ? 'none' : null);
    takeaway.text(compare());

    points = pointsLayer.selectAll('.scatter-point')
      .data(visible, row => `${row.category}-${row.powertrain}`)
      .join(enter => {
        const point = enter.append('g').attr('class', 'scatter-point');
        point.append('line').attr('class', 'scatter-leader');
        point.append('path').attr('class', 'scatter-mark');
        point.append('text').attr('class', 'scatter-point-label');
        return point;
      })
      .attr('transform', row => `translate(${x(row.operating)},${y(row.depreciation)})`)
      .attr('tabindex', 0).attr('role', 'img')
      .attr('aria-label', row => `${row.category}, ${names[row.powertrain]}. Annual fuel ${money(row.fuel)}, maintenance ${money(row.maintenance)}, operating cost ${money(row.operating)}, depreciation ${money(row.depreciation)}.`)
      .on('focus', focusPoint).on('blur', hideTooltip)
      .on('keydown', (event, row) => {
        if (event.key === 'Escape') hideTooltip();
        if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); focusPoint(event, row); }
      });
    points.select('.scatter-mark')
      .attr('d', row => d3.symbol().type(shapes[row.powertrain]).size(110)())
      .attr('fill', row => row.powertrain === 'Gas' ? 'none' : colors[row.powertrain])
      .attr('stroke', row => colors[row.powertrain]);
    points.select('.scatter-point-label')
      .attr('x', row => labelPosition(row).dx).attr('y', row => labelPosition(row).dy)
      .attr('text-anchor', row => labelPosition(row).anchor).text(row => row.category);
    points.select('.scatter-leader')
      .attr('display', row => row.powertrain === 'Gas' && ['Medium Sedan', 'Compact SUV'].includes(row.category) ? null : 'none')
      .attr('x2', 13).attr('y2', row => labelPosition(row).dy - 4);
  }

  // Find the nearest true position so the two close Gas points can both be hovered.
  svg.on('pointermove', event => {
    const [mouseX, mouseY] = d3.pointer(event, svg.node());
    let nearest;
    let distance = 20;
    for (const row of visible) {
      const current = Math.hypot(x(row.operating) - mouseX, y(row.depreciation) - mouseY);
      if (current < distance) { nearest = row; distance = current; }
    }
    if (nearest) showTooltip(nearest, event.clientX, event.clientY);
    else hideTooltip();
  }).on('pointerleave', hideTooltip);
  select.on('change', render);
  const resize = new ResizeObserver(render);
  resize.observe(frame.node());
  window.addEventListener('scroll', onScroll, true);
  render();

  return {
    destroy() {
      resize.disconnect();
      window.removeEventListener('scroll', onScroll, true);
      tooltip.remove();
      root.remove();
    }
  };
}
