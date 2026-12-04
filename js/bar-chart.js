function drawBarChart() {
    const margin = { top: 30, right: 230, bottom: 50, left: 80 };
    const width = 800 - margin.left - margin.right;
    const height = 450 - margin.top - margin.bottom;

    const keys = ["depreciation", "fuel", "maintenance", "insurance", "registration_taxes", "finance"];
    const categories = ["Medium Sedan", "Compact SUV", "Medium SUV", "Pickup Truck"];

    const labels = {
        depreciation: "Depreciation",
        fuel: "Fuel",
        maintenance: "Maintenance",
        insurance: "Insurance",
        registration_taxes: "Registration and taxes",
        finance: "Loan interest"
    };

    const svg = d3.select("#bar-chart")
        .append("svg")
        .attr("width", width + margin.left + margin.right)
        .attr("height", height + margin.top + margin.bottom)
        .append("g")
        .attr("transform", "translate(" + margin.left + "," + margin.top + ")");

    const x = d3.scaleBand()
        .domain(["Gas", "Hybrid", "Electric"])
        .range([0, width])
        .padding(0.35);

    const y = d3.scaleLinear()
        .range([height, 0]);

    const color = d3.scaleOrdinal()
        .domain(keys)
        .range(["#7b5ea7", "#59a14f", "#edc948", "#76b7b2", "#9c755f", "#bab0ac"]);

    const powertrainColor = {
        Gas: "#d62728",
        Hybrid: "#ff7f0e",
        Electric: "#1f77b4"
    };

    const tooltip = d3.select("#bar-tooltip");
    const money = d3.format("$,.0f");

    svg.append("g")
        .attr("transform", "translate(0," + height + ")")
        .call(d3.axisBottom(x).tickFormat(d => d === "Electric" ? "EV" : d))
        .selectAll("text")
        .attr("fill", d => powertrainColor[d])
        .style("font-weight", "bold");

    const yAxis = svg.append("g");

    svg.append("text")
        .attr("transform", "rotate(-90)")
        .attr("x", -height / 2)
        .attr("y", -60)
        .attr("text-anchor", "middle")
        .text("Cost per year");

    const legendKeys = keys.slice().reverse();

    svg.selectAll(".bar-legend-box")
        .data(legendKeys)
        .join("rect")
        .attr("class", "bar-legend-box")
        .attr("x", width + 30)
        .attr("y", (d, i) => i * 24)
        .attr("width", 16)
        .attr("height", 16)
        .attr("fill", d => color(d))
        .on("mouseover", function (event, d) {
            highlight(d);
        })
        .on("mouseout", function () {
            highlight(null);
        });

    svg.selectAll(".bar-legend-label")
        .data(legendKeys)
        .join("text")
        .attr("class", "bar-legend-label")
        .attr("x", width + 54)
        .attr("y", (d, i) => i * 24 + 13)
        .text(d => labels[d])
        .on("mouseover", function (event, d) {
            highlight(d);
        })
        .on("mouseout", function () {
            highlight(null);
        });

    function highlight(key) {
        svg.selectAll(".bar-layer")
            .attr("opacity", d => key === null || d.key === key ? 1 : 0.2);
    }

    d3.select("#bar-category")
        .selectAll("option")
        .data(categories)
        .join("option")
        .attr("value", d => d)
        .text(d => d);

    Promise.all([d3.csv("data/aaa_costs_2025.csv"), profileReady]).then(([data]) => {
        data.forEach(d => {
            keys.forEach(k => {
                d[k] = +d[k];
            });
        });

        function costsFor(category) {
            const gasRow = data.find(d => d.category === category && d.powertrain === "Gas");
            return data.filter(d => d.category === category).map(d => {
                const costs = personalCosts(d, gasRow, profile.miles);
                costs.powertrain = d.powertrain;
                return costs;
            });
        }

        update("Medium Sedan");

        d3.select("#bar-category").on("change", function () {
            update(this.value);
        });

        d3.select("#profile-form").on("input.bar", function () {
            readProfile();
            d3.select("#bar-category").property("value", profile.vehicle);
            update(profile.vehicle);
        });

        function update(category) {
            const biggest = d3.max(categories, c => d3.max(costsFor(c), d => d.total));
            y.domain([0, biggest]).nice();
            yAxis.transition().duration(700).call(d3.axisLeft(y).tickFormat(d3.format("$,")));

            const rows = costsFor(category);
            const stacked = d3.stack().keys(keys)(rows);

            svg.selectAll(".bar-layer")
                .data(stacked)
                .join("g")
                .attr("class", "bar-layer")
                .attr("fill", d => color(d.key))
                .selectAll("rect")
                .data(d => d.map(p => {
                    p.key = d.key;
                    return p;
                }))
                .join("rect")
                .attr("x", d => x(d.data.powertrain))
                .attr("width", x.bandwidth())
                .on("mouseover", function (event, d) {
                    d3.select(this).attr("stroke", "#333").attr("stroke-width", 2);
                    tooltip.style("opacity", 1)
                        .html("<strong>" + (d.data.powertrain === "Electric" ? "EV" : d.data.powertrain) + "</strong><br>" + labels[d.key] + ": " + money(d.data[d.key]));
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
                .duration(700)
                .attr("y", d => y(d[1]))
                .attr("height", d => y(d[0]) - y(d[1]));

            svg.selectAll(".bar-total")
                .data(rows)
                .join("text")
                .attr("class", "bar-total")
                .attr("x", d => x(d.powertrain) + x.bandwidth() / 2)
                .attr("text-anchor", "middle")
                .text(d => money(d.total))
                .transition()
                .duration(700)
                .attr("y", d => y(d.total) - 8);

            const ev = rows.find(d => d.powertrain === "Electric");
            const gas = rows.find(d => d.powertrain === "Gas");
            const fuelSaved = gas.fuel - ev.fuel;
            const extraDepreciation = ev.depreciation - gas.depreciation;
            const difference = ev.total - gas.total;
            const moreOrLess = difference > 0 ? "more" : "less";
            const cheapest = rows.reduce((a, b) => a.total < b.total ? a : b);

            const names = { Gas: "gas version", Hybrid: "hybrid", Electric: "EV" };

            const prices = getPrices();

            d3.select("#bar-annotation").text(
                "For a " + category.toLowerCase().replace("suv", "SUV") + " driven " + d3.format(",")(profile.miles) + " miles a year with " + prices.name + " prices, the EV saves " + money(fuelSaved) + " a year on fuel " +
                "but loses " + money(extraDepreciation) + " more in value than the gas version. " +
                "All together it costs " + money(Math.abs(difference)) + " " + moreOrLess + " per year. " +
                "The cheapest one here is the " + names[cheapest.powertrain] + "."
            );
        }
    });
}

drawBarChart();
