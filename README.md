# Gas or EV? What's cheaper for me?

CSE 478 final project - Fall 2026

Ashur Baroutta, Diego Villalobos, Sai Aishwarya Reddy Devarapalli, Bren Huber, Vansh Jain

## How to run

Open the folder in VS Code and run index.html with Live Server

## Who did what

- Ashur Baroutta: proposal, design sheets, WIP report and the poster
- Diego Villalobos: repo and page, the "about you" form, stacked bar chart and heatmap
- Sai Aishwarya Reddy Devarapalli: five-year fuel line chart
- Bren Huber: state map
- Vansh Jain: scatterplot

## Data

- AAA Your Driving Costs 2025: https://newsroom.aaa.com/wp-content/uploads/2025/09/AAA-Brochure-Your-Driving-Cost-9.2025.pdf
- EIA residential electricity prices 2024 (Electric Power Annual, Table 2.10): https://www.eia.gov/electricity/annual/table.php?t=epa_02_10.html
- EIA gasoline prices 2024 (SEDS): https://www.eia.gov/state/seds/sep_prices/total/csv/pr_all.csv
- EIA U.S. average gas price 2024: https://www.eia.gov/dnav/pet/pet_pri_gnd_a_epmr_pte_dpgal_a.htm
- EIA U.S. average electricity price 2024 (Table 2.4): https://www.eia.gov/electricity/Annual/table.php?t=epa_02_04.html
- State boundaries (us-atlas): https://github.com/topojson/us-atlas

The map uses 15,000 miles per year, 30 MPG and 30 kWh per 100 miles. SEDS gives gas prices in $ per million Btu, so we converted them to $ per gallon (x 5.050 / 42)

The "about you" form at the top changes the charts. Fuel and maintenance are scaled by your miles (AAA uses 15,000) and by your state's prices compared to the ones AAA used ($3.151 per gallon, 16.7 cents per kWh). With no loan the loan interest is set to 0, and if you type your insurance it's used for the gas car and the hybrid and EV are scaled like AAA's numbers
