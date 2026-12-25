# World 155

Open index.html locally, or extract all files into a single game folder inside the published directory of your GitHub Pages Arcade. Keep flags/ intact. No installation or runtime network requests are required.

Drag to rotate, pinch or scroll to zoom. Double-tap to center and zoom on touchscreens. Zoom past 2.1× for small country dots. The curved arrow resets the view. The menu icon hides and restores controls. Fullscreen support depends on the browser.

Name the Country accepts common aliases and minor typos. Enter checks incomplete guesses. Locate unsolved selects a remaining country. Find the Country gives three guesses per country. The clock pauses during feedback. Wrong taps show great-circle distance in kilometers between representative points, not border or capital distances. Score counts countries solved. Accuracy counts correct submissions divided by total submitted guesses. Hints and skips have no penalty. Retry missed includes unanswered countries.

The source dataset is the 193 UN members plus Palestine and Vatican City. Territories, Taiwan and Kosovo are outside the roster. Region assignments are for this quiz. Boundaries and locations are generalized, especially for islands and disputed areas. Tuvalu uses an approximate marker and a small illustrative outline.

## Credits

Earth imagery from NASA Earth Observatory, Blue Marble Next Generation with Topography, August 2004, NASA Visible Earth, Reto Stöckli and the Blue Marble team. Displayed with custom shading.
https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-topography/

Map geometry from Natural Earth via world-atlas (50m). Country data adapted from mledoze/countries (world-countries), with adjusted representative points. The derived database in data.js is available under the Open Database License 1.0. Flags by lipis/flag-icons. D3 handles orthographic projection and spherical geometry. See bundled license files.

## Guided edition

Both modes use the largest 155 countries by area in the bundled data. Smaller countries remain visible. Change rosterSize in globe.js to adjust the count.

In Find the Country a gold arrow points from the missed tap toward the target after an incorrect guess. Drag to bring the target toward the center. Hint moves to the region, then a closer view, then the gold outline. After the third miss the timer pauses until you tap the circled country. This learning step earns no point. The question remains in Retry missed. Name the Country keeps its spelling and flag clues.

## Display
The satellite layer uses WebGL 2 when available, with a CPU canvas fallback. Menu rotation and dragging use the same display resolution as the stationary globe (up to 2× pixel ratio on WebGL). Very close zoom is limited by the detail of the original satellite image. The name and flag are above the globe in Find the Country.

## North-up controls and warm-up
Drag horizontally, vertically or diagonally to rotate around a fixed center. Tilt is limited to 35 degrees at normal zoom and up to 68 degrees when zoomed in. Find the Country starts with up to four familiar countries from your region, then orders the remaining shuffled questions by familiarity and area. Name the Country still allows free selection. A green reward shows the country and point for 0.8 seconds while the clock pauses. Guided finds show a separate gold message.
