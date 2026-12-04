function drawEnergyLineChart() {
    const container = document.getElementById("line-chart");
    if (!container) return;
    container.innerHTML = `
        <label for="line-mileage">Annual driving distance:</label>
          <select id="line-mileage">
            <option value="6000">6,000 miles</option>
            <option value="12000">12,000 miles</option>
            <option value="15000" selected>15,000 miles</option>
            <option value="20000">20,000 miles</option>
          </select>

          <svg id="line-svg" style="display:block;width:100%;height:auto;margin-top:20px" viewBox="0 0 900 480"></svg>

          <p id="line-takeaway"></p>

          <p class="source">Data: EIA 2024 prices. U.S. average is $3.304 per gallon and 16.48 cents per kWh, or your state's prices if you picked one at the top.</p>
    `;

    const svg = d3.select("#line-svg");
    const money = d3.format("$,.0f");

    const width = 900;
    const height = 480;
    const margin = { top: 50, right: 35, bottom: 65, left: 90 };

    let gasPrice = 3.304;
    let electricityPrice = 16.48 / 100;
    let priceName = "U.S. average";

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
        .text("Total energy cost");

      const vehicles = [
        { key: "gas", name: "Gas", color: "#d62728" },
        { key: "electric", name: "EV", color: "#1f77b4" }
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
            `Gas: ${money(d.gas)}\n` +
            `EV: ${money(d.electric)}\n` +
            `EV saves: ${money(d.gas - d.electric)}`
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
        `At ${miles.toLocaleString()} miles a year with ${priceName} prices, the EV saves ${money(savings)} on energy over five years.`;
    }

    document.getElementById("line-mileage")
      .addEventListener("change", drawChart);

    d3.select("#profile-form").on("input.line", function () {
      readProfile();
      const prices = getPrices();
      gasPrice = prices.gas;
      electricityPrice = prices.electricity / 100;
      priceName = prices.name;

      const select = d3.select("#line-mileage");
      select.select(".line-yours").remove();
      if (select.select(`option[value="${profile.miles}"]`).empty()) {
        select.append("option")
          .attr("class", "line-yours")
          .attr("value", profile.miles)
          .text(`${profile.miles.toLocaleString()} miles (yours)`);
      }
      select.property("value", profile.miles);
      drawChart();
    });

    drawChart();
  
}

drawEnergyLineChart();
