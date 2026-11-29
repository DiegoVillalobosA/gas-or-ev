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
- EIA State Energy Data System: https://www.eia.gov/state/seds/seds-data-complete.php
- EIA electricity data: https://www.eia.gov/electricity/data.php

### State energy-cost map

The map below the bar chart compares yearly gasoline and home-charging costs in all 50 states and DC. It assumes 15,000 miles per year, 30 MPG, and 30 kWh per 100 miles. It counts energy costs only, not purchase price or depreciation.

- Electricity: Residential, Year 2024 column of EIA Electric Power Annual Table 2.10: https://www.eia.gov/electricity/annual/table.php?t=epa_02_10.html
- Gasoline: 2024 all-grade gasoline prices (`MGACD`) in EIA SEDS pr_all.csv: https://www.eia.gov/state/seds/sep_prices/total/csv/pr_all.csv
- State boundaries: us-atlas 3.0.1, from Census 2017 cartographic boundaries: https://github.com/topojson/us-atlas

SEDS reports gasoline in dollars per million Btu. `data/state-prices.csv` converts it to dollars per gallon with EIA's 2024 heat content of 5.050 million Btu per barrel and 42 gallons per barrel:

```text
gasoline $/gal = MGACD $/MMBtu × 5.050 ÷ 42
```

`data/price-audit.csv` shows this conversion for each state. `data/source-notes.json` records the source dates and file hashes.
