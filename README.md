# Gas or EV? What's cheaper for me?

CSE 478 final project - Fall 2026

Ashur Baroutta, Diego Villalobos, Sai Aishwarya Reddy Devarapalli, Bren Huber, Vansh Jain

## How to run

Open the folder in VS Code and run index.html with Live Server

## Adding your chart

- Put your js file in the js folder and your csv files in the data folder
- Put your code inside a function and start your ids with your chart name (like map-chart) so it doesn't clash with the other charts
- DON'T CHANGE index.html!! Only I (Diego) will touch it, I'll put all the charts in there :)

## Data

- AAA Your Driving Costs 2025: https://newsroom.aaa.com/wp-content/uploads/2025/09/AAA-Brochure-Your-Driving-Cost-9.2025.pdf
- EIA residential electricity prices 2024 (Electric Power Annual, Table 2.10): https://www.eia.gov/electricity/annual/table.php?t=epa_02_10.html
- EIA gasoline prices 2024 (SEDS): https://www.eia.gov/state/seds/sep_prices/total/csv/pr_all.csv
- State boundaries (us-atlas): https://github.com/topojson/us-atlas

The map uses 15,000 miles per year, 30 MPG and 30 kWh per 100 miles. SEDS gives gas prices in $ per million Btu, so we converted them to $ per gallon (x 5.050 / 42)
