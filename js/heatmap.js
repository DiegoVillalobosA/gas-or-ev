function drawHeatmap() {
    const margin = { top: 30, right: 120, bottom: 60, left: 110 };
    const width = 900 - margin.left - margin.right;
    const height = 360 - margin.top - margin.bottom;

    const categories = ["Medium Sedan", "Compact SUV", "Medium SUV", "Pickup Truck"];
    const milesList = d3.range(2500, 40001, 2500);

    const otherColor = { Gas: "#d62728", Hybrid: "#ff7f0e" };
    const otherName = { Gas: "gas version", Hybrid: "hybrid" };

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

    svg.append("text")
        .attr("x", width + 10)
        .attr("y", -10)
        .attr("font-size", 12)
        .attr("font-weight", "bold")
        .text("EV pays off at");

    const cells = svg.append("g");
    const labels = svg.append("g");
    const payoffLabels = svg.append("g");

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

    Promise.all([d3.csv("data/aaa_costs_2025.csv"), profileReady]).then(([data]) => {
        data.forEach(d => {
            d.fuel = +d.fuel;
            d.maintenance = +d.maintenance;
            d.depreciation = +d.depreciation;
            d.insurance = +d.insurance;
            d.registration_taxes = +d.registration_taxes;
            d.finance = +d.finance;
        });

        function costsFor(category, powertrain, miles) {
            const gasRow = data.find(d => d.category === category && d.powertrain === "Gas");
            const row = data.find(d => d.category === category && d.powertrain === powertrain);
            return personalCosts(row, gasRow, miles);
        }

        function savingsFor(category, other, miles) {
            return costsFor(category, other, miles).total - costsFor(category, "Electric", miles).total;
        }

        function breakEvenFor(category, other) {
            const start = savingsFor(category, other, 0);
            const perMile = (savingsFor(category, other, 10000) - start) / 10000;
            if (start >= 0) {
                return 0;
            }
            if (perMile <= 0) {
                return null;
            }
            return Math.round(-start / perMile / 100) * 100;
        }

        function payoffText(miles) {
            if (miles === null) {
                return "Never";
            }
            if (miles === 0) {
                return "Any miles";
            }
            return milesFormat(miles) + " mi";
        }

        function update() {
            const other = d3.select("#heatmap-compare").property("value");

            d3.select("#heatmap-other-swatch").style("background", otherColor[other]);
            d3.select("#heatmap-other-label").text(other === "Gas" ? "Gas car is cheaper" : "Hybrid is cheaper");

            const cellData = [];
            categories.forEach(category => {
                milesList.forEach(miles => {
                    cellData.push({ category: category, miles: miles, savings: savingsFor(category, other, miles) });
                });
            });

            const biggest = d3.max(cellData, d => Math.abs(d.savings));

            const color = d3.scaleLinear()
                .domain([-biggest, 0, biggest])
                .range([otherColor[other], "#f7f7f7", "#1f77b4"]);

            cells.selectAll("rect")
                .data(cellData)
                .join("rect")
                .attr("x", d => x(d.miles))
                .attr("y", d => y(d.category))
                .attr("width", x.bandwidth())
                .attr("height", y.bandwidth())
                .on("mouseover", function (event, d) {
                    d3.select(this).attr("stroke", "black");
                    let result = "The EV saves " + money(d.savings) + " a year";
                    if (d.savings < 0) {
                        result = "The EV costs " + money(-d.savings) + " more a year";
                    }
                    tooltip.style("opacity", 1)
                        .html(d.category + " vs " + otherName[other] + "<br>" + milesFormat(d.miles) + " miles a year<br><strong>" + result + "</strong>");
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

            labels.selectAll("text")
                .data(cellData)
                .join("text")
                .attr("x", d => x(d.miles) + x.bandwidth() / 2)
                .attr("y", d => y(d.category) + y.bandwidth() / 2 + 4)
                .attr("text-anchor", "middle")
                .attr("font-size", 10)
                .attr("pointer-events", "none")
                .text(d => (d.savings < 0 ? "-" : "+") + short(Math.abs(d.savings)));

            payoffLabels.selectAll("text")
                .data(categories)
                .join("text")
                .attr("x", width + 10)
                .attr("y", d => y(d) + y.bandwidth() / 2 + 4)
                .attr("font-size", 12)
                .text(d => payoffText(breakEvenFor(d, other)));

            showMiles();
        }

        function showMiles() {
            const other = d3.select("#heatmap-compare").property("value");
            const miles = +d3.select("#heatmap-miles").property("value");
            const category = d3.select("#heatmap-category").property("value");
            const column = Math.min(40000, Math.max(2500, Math.round(miles / 2500) * 2500));

            d3.select("#heatmap-miles-value").text(milesFormat(miles));

            youBox.transition()
                .duration(300)
                .attr("x", x(column))
                .attr("y", y(category));

            const savings = savingsFor(category, other, miles);
            const name = category.toLowerCase().replace("suv", "SUV");

            let result = "the EV saves " + money(savings) + " a year compared to the " + otherName[other] + ".";
            if (savings < 0) {
                result = "the EV costs " + money(-savings) + " more a year than the " + otherName[other] + ".";
            }

            const payoff = breakEvenFor(category, other);
            let payoffSentence = " It starts to pay off at about " + milesFormat(payoff) + " miles a year.";
            if (payoff === null) {
                payoffSentence = " It never pays off, no matter how much you drive.";
            }
            if (payoff === 0) {
                payoffSentence = " It comes out ahead at any mileage.";
            }

            d3.select("#heatmap-answer").text(
                "At " + milesFormat(miles) + " miles a year, for a " + name + ", " + result + payoffSentence
            );
        }

        function showClosing() {
            const options = ["Gas", "Hybrid", "Electric"].map(p => {
                return { powertrain: p, total: costsFor(profile.vehicle, p, profile.miles).total };
            });
            const cheapest = options.reduce((a, b) => a.total < b.total ? a : b);
            const ev = options.find(d => d.powertrain === "Electric");
            const gas = options.find(d => d.powertrain === "Gas");
            const names = { Gas: "the gas version", Hybrid: "the hybrid", Electric: "the EV" };
            const evDifference = ev.total - gas.total;

            d3.select("#closing-you").text(
                "For you (a " + profile.vehicle.toLowerCase().replace("suv", "SUV") + ", " + milesFormat(profile.miles) + " miles a year, " + getPrices().name + " prices), " +
                "the cheapest option is " + names[cheapest.powertrain] + " at about " + money(cheapest.total) + " a year. " +
                "The EV would cost " + money(Math.abs(evDifference)) + (evDifference > 0 ? " more" : " less") + " per year than the gas version."
            );
        }

        update();
        showClosing();

        d3.select("#heatmap-category").on("change", showMiles);
        d3.select("#heatmap-miles").on("input", showMiles);
        d3.select("#heatmap-compare").on("change", update);

        d3.select("#profile-form").on("input.heatmap", function () {
            readProfile();
            d3.select("#heatmap-category").property("value", profile.vehicle);
            d3.select("#heatmap-miles").property("value", profile.miles);
            update();
            showClosing();
        });
    });
}

drawHeatmap();
