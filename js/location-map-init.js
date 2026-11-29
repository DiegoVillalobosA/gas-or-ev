import { createStateMap } from "./state-map.js";

createStateMap(document.querySelector("#location-map"), {
    dataUrl: "data/state-prices.csv",
    geographyUrl: "data/us-states.geojson",
    d3: window.d3,
    showCaptions: false
}).catch(error => {
    console.error("State map failed to load:", error);
});
