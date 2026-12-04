const profile = {
    state: "US",
    vehicle: "Medium Sedan",
    miles: 15000,
    loan: true,
    insurance: 0
};

const vehicleTypes = ["Medium Sedan", "Compact SUV", "Medium SUV", "Pickup Truck"];

const aaaGasPrice = 3.151;
const aaaElectricityPrice = 16.7;
const usGasPrice = 3.304;
const usElectricityPrice = 16.48;

let statePrices = [];

const profileReady = d3.csv("data/state-prices.csv").then(data => {
    statePrices = data.map(d => {
        return {
            abbr: d.state_abbr,
            name: d.state_name,
            fips: d.state_fips,
            gas: +d.gasoline_dollars_per_gallon,
            electricity: +d.electricity_cents_per_kwh
        };
    });

    statePrices.sort((a, b) => a.name < b.name ? -1 : 1);

    d3.select("#profile-state")
        .selectAll("option")
        .data([{ abbr: "US", name: "U.S. average" }].concat(statePrices))
        .join("option")
        .attr("value", d => d.abbr)
        .text(d => d.name);

    d3.select("#profile-vehicle")
        .selectAll("option")
        .data(vehicleTypes)
        .join("option")
        .attr("value", d => d)
        .text(d => d);
});

function readProfile() {
    profile.state = d3.select("#profile-state").property("value");
    profile.vehicle = d3.select("#profile-vehicle").property("value");
    profile.miles = +d3.select("#profile-miles").property("value");
    profile.loan = d3.select("#profile-loan").property("value") === "yes";
    profile.insurance = +d3.select("#profile-insurance").property("value");

    d3.select("#profile-miles-value").text(d3.format(",")(profile.miles));
}

function getPrices() {
    const state = statePrices.find(d => d.abbr === profile.state);
    if (state) {
        return { name: state.name, fips: state.fips, gas: state.gas, electricity: state.electricity };
    }
    return { name: "U.S. average", fips: null, gas: usGasPrice, electricity: usElectricityPrice };
}

function personalCosts(row, gasRow, miles) {
    const state = statePrices.find(d => d.abbr === profile.state);

    let fuelRatio = 1;
    if (state && row.powertrain === "Electric") {
        fuelRatio = state.electricity / aaaElectricityPrice;
    }
    if (state && row.powertrain !== "Electric") {
        fuelRatio = state.gas / aaaGasPrice;
    }

    const costs = {
        depreciation: row.depreciation,
        fuel: row.fuel * miles / 15000 * fuelRatio,
        maintenance: row.maintenance * miles / 15000,
        insurance: row.insurance,
        registration_taxes: row.registration_taxes,
        finance: profile.loan ? row.finance : 0
    };

    if (profile.insurance > 0) {
        costs.insurance = profile.insurance * 12 * row.insurance / gasRow.insurance;
    }

    costs.total = costs.depreciation + costs.fuel + costs.maintenance + costs.insurance + costs.registration_taxes + costs.finance;
    return costs;
}

d3.select("#profile-form").on("input.profile", function () {
    readProfile();

    const prices = getPrices();
    if (prices.fips) {
        const mapSelect = document.querySelector(".sm-state-select");
        if (mapSelect) {
            mapSelect.value = prices.fips;
            mapSelect.dispatchEvent(new Event("change"));
        }
    }
});

d3.select("#profile-form").on("submit", function (event) {
    event.preventDefault();
});
