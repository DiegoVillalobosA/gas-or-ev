function drawHeatmap() {
    const margin = { top: 20, right: 30, bottom: 60, left: 90 };
    const width = 800 - margin.left - margin.right;
    const height = 450 - margin.top - margin.bottom;

    const categories = ["Medium Sedan", "Compact SUV", "Medium SUV", "Pickup Truck"];
    const milesList = d3.range(2500, 30001, 2500);
    const depreciationList = d3.range(0, 4001, 400);

    const svg = d3.select("#heatmap-chart")
        .append("svg")
        .attr("width", width + margin.left + margin.right)
        .attr("height", height + margin.top + margin.bottom)
        .append("g")
        .attr("transform", "translate(" + margin.left + "," + margin.top + ")");

    svg.append("clipPath")
        .attr("id", "heatmap-clip")
        .append("rect")
        .attr("width", width)
        .attr("height", height);

    const x = d3.scaleLinear()
        .domain([1250, 31250])
        .range([0, width]);

    const y = d3.scaleLinear()
        .domain([-200, 4200])
        .range([height, 0]);

    const cellWidth = x(2500) - x(0);
    const cellHeight = y(0) - y(400);

    svg.append("g")
        .attr("transform", "translate(0," + height + ")")
        .call(d3.axisBottom(x).tickValues(d3.range(5000, 30001, 5000)).tickFormat(d3.format(",")));

    svg.append("g")
        .call(d3.axisLeft(y).tickValues(d3.range(0, 4001, 800)).tickFormat(d3.format("$,")));

    svg.append("text")
        .attr("x", width / 2)
        .attr("y", height + 45)
        .attr("text-anchor", "middle")
        .text("Miles driven per year");

    svg.append("text")
        .attr("transform", "rotate(-90)")
        .attr("x", -height / 2)
        .attr("y", -65)
        .attr("text-anchor", "middle")
        .text("Extra value the EV loses per year");

    const cells = svg.append("g");

    const breakEvenLine = svg.append("path")
        .attr("clip-path", "url(#heatmap-clip)")
        .attr("fill", "none")
        .attr("stroke", "black")
        .attr("stroke-width", 2)
        .attr("stroke-dasharray", "6,4");

    const breakEvenLabel = svg.append("text")
        .attr("font-size", 13)
        .attr("font-weight", "bold")
        .attr("text-anchor", "end")
        .text("Break-even");

    const milesBox = svg.append("rect")
        .attr("y", 0)
        .attr("width", cellWidth)
        .attr("height", height)
        .attr("fill", "none")
        .attr("stroke", "black")
        .attr("stroke-width", 3);

    const aaaDot = svg.append("circle")
        .attr("r", 7)
        .attr("fill", "none")
        .attr("stroke", "black")
        .attr("stroke-width", 2);

    const aaaLabel = svg.append("text")
        .attr("font-size", 13)
        .attr("font-weight", "bold")
        .attr("text-anchor", "end")
        .text("AAA average");

    const tooltip = d3.select("#heatmap-tooltip");
    const money = d3.format("$,.0f");
    const milesFormat = d3.format(",");

    d3.select("#heatmap-category")
        .selectAll("option")
        .data(categories)
        .join("option")
        .attr("value", d => d)
        .text(d => d);

    d3.csv("data/aaa_costs_2025.csv").then(data => {
        data.forEach(d => {
            d.fuel = +d.fuel;
            d.maintenance = +d.maintenance;
            d.depreciation = +d.depreciation;
            d.insurance = +d.insurance;
            d.registration_taxes = +d.registration_taxes;
            d.finance = +d.finance;
        });

        let savedPerMile = 0;
        let extraFixedCost = 0;
        let extraDepreciation = 0;

        function showMiles() {
            const miles = +d3.select("#heatmap-miles").property("value");
            const category = d3.select("#heatmap-category").property("value");
            const column = Math.max(2500, Math.round(miles / 2500) * 2500);

            d3.select("#heatmap-miles-value").text(milesFormat(miles));

            milesBox.transition()
                .duration(300)
                .attr("x", x(column - 1250));

            const savings = savedPerMile * miles - extraFixedCost - extraDepreciation;
            let result = "the EV saves " + money(savings) + " a year compared to the gas version.";
            if (savings < 0) {
                result = "the EV costs " + money(-savings) + " more a year than the gas version.";
            }

            d3.select("#heatmap-answer").text(
                "With AAA's numbers, at " + milesFormat(miles) + " miles a year, for a " + category.toLowerCase().replace("suv", "SUV") + ", " + result
            );
        }

        function update(category) {
            const gas = data.find(d => d.category === category && d.powertrain === "Gas");
            const ev = data.find(d => d.category === category && d.powertrain === "Electric");

            savedPerMile = (gas.fuel + gas.maintenance - ev.fuel - ev.maintenance) / 15000;
            extraFixedCost = (ev.insurance + ev.registration_taxes + ev.finance) - (gas.insurance + gas.registration_taxes + gas.finance);
            extraDepreciation = ev.depreciation - gas.depreciation;

            const cellData = [];
            milesList.forEach(miles => {
                depreciationList.forEach(dep => {
                    cellData.push({
                        miles: miles,
                        dep: dep,
                        savings: savedPerMile * miles - extraFixedCost - dep
                    });
                });
            });

            const biggest = d3.max(cellData, d => Math.abs(d.savings));

            const color = d3.scaleLinear()
                .domain([-biggest, 0, biggest])
                .range(["#d62728", "#f7f7f7", "#1f77b4"]);

            cells.selectAll("rect")
                .data(cellData)
                .join("rect")
                .attr("x", d => x(d.miles - 1250) + 1)
                .attr("y", d => y(d.dep + 200) + 1)
                .attr("width", cellWidth - 2)
                .attr("height", cellHeight - 2)
                .on("mouseover", function (event, d) {
                    d3.select(this).attr("stroke", "black");
                    let result = "The EV saves " + money(d.savings) + " a year";
                    if (d.savings < 0) {
                        result = "The EV costs " + money(-d.savings) + " more a year";
                    }
                    tooltip.style("opacity", 1)
                        .html(milesFormat(d.miles) + " miles a year<br>EV loses " + money(d.dep) + " more value per year<br><strong>" + result + "</strong>");
                })
                .on("mousemove", function (event) {
                    tooltip.style("left", (event.pageX + 12) + "px")
                        .style("top", (event.pageY - 20) + "px");
                })
                .on("mouseout", function () {
                    d3.select(this).attr("stroke", null);
                    tooltip.style("opacity", 0);
                })
                .transition()
                .duration(500)
                .attr("fill", d => color(d.savings));

            const lineData = [-200, 4200].map(dep => {
                return { dep: dep, miles: (dep + extraFixedCost) / savedPerMile };
            });

            const line = d3.line()
                .x(d => x(d.miles))
                .y(d => y(d.dep));

            breakEvenLine.datum(lineData).attr("d", line);

            breakEvenLabel
                .attr("x", x(28000) - 6)
                .attr("y", y(savedPerMile * 28000 - extraFixedCost) - 10);

            aaaDot
                .attr("cx", x(15000))
                .attr("cy", y(extraDepreciation));

            aaaLabel
                .attr("x", x(15000) - 12)
                .attr("y", y(extraDepreciation) + 4);

            showMiles();
        }

        update(categories[0]);

        d3.select("#heatmap-category").on("change", function () {
            update(this.value);
        });

        d3.select("#heatmap-miles").on("input", showMiles);
    });
}

drawHeatmap();
