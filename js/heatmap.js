function drawHeatmap() {
    const margin = { top: 20, right: 20, bottom: 60, left: 110 };
    const width = 820 - margin.left - margin.right;
    const height = 360 - margin.top - margin.bottom;

    const categories = ["Medium Sedan", "Compact SUV", "Medium SUV", "Pickup Truck"];
    const milesList = d3.range(2500, 40001, 2500);

    const svg = d3.select("#heatmap-chart")
        .append("svg")
        .attr("width", width + margin.left + margin.right)
        .attr("height", height + margin.top + margin.bottom)
        .append("g")
        .attr("transform", "translate(" + margin.left + "," + margin.top + ")");

    const x = d3.scaleBand()
        .domain(milesList)
        .range([0, width])
        .padding(0.05);

    const y = d3.scaleBand()
        .domain(categories)
        .range([0, height])
        .padding(0.05);

    svg.append("g")
        .attr("transform", "translate(0," + height + ")")
        .call(d3.axisBottom(x).tickValues(d3.range(5000, 40001, 5000)).tickFormat(d3.format(",")));

    svg.append("g")
        .call(d3.axisLeft(y));

    svg.append("text")
        .attr("x", width / 2)
        .attr("y", height + 45)
        .attr("text-anchor", "middle")
        .text("Miles driven per year");

    const cells = svg.append("g");
    const labels = svg.append("g");

    const youBox = svg.append("rect")
        .attr("width", x.bandwidth())
        .attr("height", y.bandwidth())
        .attr("fill", "none")
        .attr("stroke", "black")
        .attr("stroke-width", 3);

    const tooltip = d3.select("#heatmap-tooltip");
    const money = d3.format("$,.0f");
    const short = d3.format("$.2s");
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

        const vehicles = {};
        categories.forEach(category => {
            const gas = data.find(d => d.category === category && d.powertrain === "Gas");
            const ev = data.find(d => d.category === category && d.powertrain === "Electric");
            vehicles[category] = {
                savedPerMile: (gas.fuel + gas.maintenance - ev.fuel - ev.maintenance) / 15000,
                extraCost: (ev.insurance + ev.registration_taxes + ev.finance + ev.depreciation) - (gas.insurance + gas.registration_taxes + gas.finance + gas.depreciation)
            };
        });

        function savingsFor(category, miles) {
            return vehicles[category].savedPerMile * miles - vehicles[category].extraCost;
        }

        const cellData = [];
        categories.forEach(category => {
            milesList.forEach(miles => {
                cellData.push({ category: category, miles: miles, savings: savingsFor(category, miles) });
            });
        });

        const biggest = d3.max(cellData, d => Math.abs(d.savings));

        const color = d3.scaleLinear()
            .domain([-biggest, 0, biggest])
            .range(["#d62728", "#f7f7f7", "#1f77b4"]);

        cells.selectAll("rect")
            .data(cellData)
            .join("rect")
            .attr("x", d => x(d.miles))
            .attr("y", d => y(d.category))
            .attr("width", x.bandwidth())
            .attr("height", y.bandwidth())
            .attr("fill", d => color(d.savings))
            .on("mouseover", function (event, d) {
                d3.select(this).attr("stroke", "black");
                let result = "The EV saves " + money(d.savings) + " a year";
                if (d.savings < 0) {
                    result = "The EV costs " + money(-d.savings) + " more a year";
                }
                tooltip.style("opacity", 1)
                    .html(d.category + "<br>" + milesFormat(d.miles) + " miles a year<br><strong>" + result + "</strong>");
            })
            .on("mousemove", function (event) {
                tooltip.style("left", (event.pageX + 12) + "px")
                    .style("top", (event.pageY - 20) + "px");
            })
            .on("mouseout", function () {
                d3.select(this).attr("stroke", null);
                tooltip.style("opacity", 0);
            });

        labels.selectAll("text")
            .data(cellData)
            .join("text")
            .attr("x", d => x(d.miles) + x.bandwidth() / 2)
            .attr("y", d => y(d.category) + y.bandwidth() / 2 + 4)
            .attr("text-anchor", "middle")
            .attr("font-size", 10)
            .attr("pointer-events", "none")
            .text(d => (d.savings < 0 ? "-" : "+") + short(Math.abs(d.savings)));

        function showMiles() {
            const miles = +d3.select("#heatmap-miles").property("value");
            const category = d3.select("#heatmap-category").property("value");
            const column = Math.max(2500, Math.round(miles / 2500) * 2500);

            d3.select("#heatmap-miles-value").text(milesFormat(miles));

            youBox.transition()
                .duration(300)
                .attr("x", x(column))
                .attr("y", y(category));

            const savings = savingsFor(category, miles);
            const breakEven = Math.round(vehicles[category].extraCost / vehicles[category].savedPerMile / 100) * 100;
            const name = category.toLowerCase().replace("suv", "SUV");

            let result = "the EV saves " + money(savings) + " a year compared to the gas version.";
            if (savings < 0) {
                result = "the EV costs " + money(-savings) + " more a year than the gas version.";
            }

            d3.select("#heatmap-answer").text(
                "At " + milesFormat(miles) + " miles a year, for a " + name + ", " + result +
                " It starts to pay off at about " + milesFormat(breakEven) + " miles a year."
            );
        }

        showMiles();

        d3.select("#heatmap-category").on("change", showMiles);
        d3.select("#heatmap-miles").on("input", showMiles);
    });
}

drawHeatmap();
