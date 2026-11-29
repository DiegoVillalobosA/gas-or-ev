# Gas or EV? What's cheaper for me?

CSE 478 final project, Fall 2026 (section 77800)

Team: Ashur Baroutta, Diego Villalobos, Sai Aishwarya Reddy Devarapalli, Bren Huber, Vansh Jain

A data story about whether an electric car actually saves you money compared to a gas car, depending on how much you drive and where you live

## How to run

1. Clone or download the repo
2. Open the folder in VS Code
3. Right click `index.html` and pick "Open with Live Server"

Opening `index.html` with a double click won't work because the browser blocks the CSV files

## Folder structure

- `index.html` is the whole story, one section per chart
- `css/style.css` has the styles
- `js/` has one file per chart
- `data/` has the CSV files

## Adding a chart

- Put your code in its own file inside `js/`, for example `js/map.js`
- Wrap your code in a function and call it at the end, so your variables don't clash with the other charts
- Start your ids and classes with the name of your chart (`map-chart`, `map-tooltip`...)
- Add a `<section>` for your chart in `index.html` and a `<script>` tag at the bottom
- Put your CSV files in `data/`
- D3 is already loaded once in `index.html`, don't add it again

## Data sources

- AAA, Your Driving Costs 2025: https://newsroom.aaa.com/wp-content/uploads/2025/09/AAA-Brochure-Your-Driving-Cost-9.2025.pdf
- U.S. EIA, State Energy Data System: https://www.eia.gov/state/seds/seds-data-complete.php
- U.S. EIA, electricity data: https://www.eia.gov/electricity/data.php
