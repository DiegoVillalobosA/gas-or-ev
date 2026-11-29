import { createStateMap } from "./state-map.js";

createStateMap(document.querySelector("#location-map"), {
    dataUrl: "data/state-prices.csv",
    geographyUrl: "data/us-states.geojson"
}).catch(error => {
    console.error("State map failed to load:", error);
});
