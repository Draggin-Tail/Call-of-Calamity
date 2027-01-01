// The other lands' first-visit scenes and the border gates (data/first_scenes_lands.js, first_scenes_gates.js): the runner is tfirst_scenes_human_ui.js. ONLY=<place,...> or ONLY=gates; SHOTS=<folder>.
require('playwright'); // named here so run.js starts serve.js for it
process.env.SET='lands';require('./tfirst_scenes_human_ui.js');
