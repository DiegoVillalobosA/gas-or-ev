function drawEnergyLineChart() {
    const container = document.getElementById("line-chart");
    if (!container) return;
    container.innerHTML = `
        <p class="subtitle">
            Estimated cumulative energy costs using 2024 U.S. average prices
          </p>

          <label for="line-mileage">Annual driving distance:</label>
          <select id="line-mileage">
            <option value="6000">6,000 miles</option>
            <option value="12000">12,000 miles</option>
            <option value="15000" selected>15,000 miles</option>
            <option value="20000">20,000 miles</option>
          </select>

          <svg id="line-svg" style="display:block;width:100%;height:auto;margin-top:20px" viewBox="0 0 900 480"
               role="img"
               aria-label="Gasoline and electric vehicle energy costs over five years">
          </svg>

          <p id="line-takeaway"></p>

          <p class="source">
            Source: EIA’s 2024 U.S. average
            <a href="https://www.eia.gov/dnav/pet/pet_pri_gnd_a_epmr_pte_dpgal_a.htm">gasoline prices</a>
            ($3.304/gallon) and
            <a href="https://www.eia.gov/electricity/Annual/table.php?t=epa_02_04.html">residential electricity prices</a>
            (16.48¢/kWh). The estimates assume 30 MPG for a gas car and
            30 kWh per 100 miles for an EV, including charging losses.
            Prices, efficiency, and annual mileage are held constant over five years.
            Only fuel and home-charging costs are included.
          </p>
    `;

    const svg = d3.select("#line-svg");
    const money = d3.format("$,.0f");

    const width = 900;
    const height = 480;
    const margin = { top: 50, right: 35, bottom: 65, left: 90 };

    const gasPrice = 3.304;
    const electricityPrice = 16.48 / 100;

    const mpg = 30;
    const kwhPer100Miles = 30;

    function drawChart() {
      svg.selectAll("*").remove();

      const miles = Number(document.getElementById("line-mileage").value);
      const yearlyGas = (miles / mpg) * gasPrice;
      const yearlyElectric =
        (miles / 100) * kwhPer100Miles * electricityPrice;

      const data = [];

      for (let year = 0; year <= 5; year++) {
        data.push({
          year: year,
          gas: yearlyGas * year,
          electric: yearlyElectric * year
        });
      }

      const x = d3.scaleLinear()
        .domain([0, 5])
        .range([margin.left, width - margin.right]);

      const y = d3.scaleLinear()
        .domain([0, Math.max(yearlyGas, yearlyElectric) * 5])
        .nice()
        .range([height - margin.bottom, margin.top]);

      svg.append("g")
        .attr("transform", `translate(${margin.left}, 0)`)
        .call(
          d3.axisLeft(y)
            .ticks(6)
            .tickSize(-(width - margin.left - margin.right))
            .tickFormat("")
        )
        .call(g => g.select(".domain").remove())
        .call(g => g.selectAll("line").attr("stroke", "#eee"));

      svg.append("g")
        .attr("transform", `translate(0, ${height - margin.bottom})`)
        .call(d3.axisBottom(x).ticks(5).tickFormat(d3.format("d")));

      svg.append("g")
        .attr("transform", `translate(${margin.left}, 0)`)
        .call(d3.axisLeft(y).ticks(6).tickFormat(money));

      svg.selectAll(".tick text")
        .attr("font-size", 13);

      svg.append("text")
        .attr("x", (margin.left + width - margin.right) / 2)
        .attr("y", height - 15)
        .attr("text-anchor", "middle")
        .text("Years of ownership");

      svg.append("text")
        .attr("transform", "rotate(-90)")
        .attr("x", -(margin.top + height - margin.bottom) / 2)
        .attr("y", 20)
        .attr("text-anchor", "middle")
        .text("Cumulative energy cost (USD)");

      const vehicles = [
        { key: "gas", name: "Gasoline", color: "#d62728" },
        { key: "electric", name: "Electric", color: "#1f77b4"  }
      ];

      vehicles.forEach((vehicle, index) => {
        const line = d3.line()
          .x(d => x(d.year))
          .y(d => y(d[vehicle.key]));

        svg.append("path")
          .datum(data)
          .attr("d", line)
          .attr("fill", "none")
          .attr("stroke", vehicle.color)
          .attr("stroke-width", 3);

        const points = svg.append("g")
          .selectAll("circle")
          .data(data)
          .join("circle")
          .attr("cx", d => x(d.year))
          .attr("cy", d => y(d[vehicle.key]))
          .attr("r", 5)
          .attr("fill", vehicle.color);

        points.append("title")
          .text(d =>
            `Year ${d.year}\n` +
            `Gasoline: ${money(d.gas)}\n` +
            `Electric: ${money(d.electric)}\n` +
            `EV energy savings: ${money(d.gas - d.electric)}`
          );

        const legendX = margin.left + index * 150;

        svg.append("line")
          .attr("x1", legendX)
          .attr("x2", legendX + 25)
          .attr("y1", 20)
          .attr("y2", 20)
          .attr("stroke", vehicle.color)
          .attr("stroke-width", 3);

        svg.append("text")
          .attr("x", legendX + 33)
          .attr("y", 25)
          .attr("font-size", 14)
          .text(vehicle.name);
      });

      const savings = (yearlyGas - yearlyElectric) * 5;

      document.getElementById("line-takeaway").textContent =
        `At ${miles.toLocaleString()} miles per year, home charging saves ` +
        `about ${money(savings)} in energy costs over five years ` +
        `compared with gasoline under these assumptions.`;
    }

    document.getElementById("line-mileage")
      .addEventListener("change", drawChart);

    drawChart();
  
}

drawEnergyLineChart();
