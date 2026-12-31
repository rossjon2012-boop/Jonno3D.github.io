// Sim 1: no computer. Only mass, pressure and wind decide what happens.

const ROCKET_WIDTH_CM = 6;
const flight = {}; // where the rocket is right now

// Positive = pressure is behind mass = stable.
function stabilityMargin() {
  return (sliderValue('pressureSlider') - sliderValue('massSlider')) / ROCKET_WIDTH_CM;
}

function showVerdict() {
  const margin = stabilityMargin();
  let verdict = 'Overstable: turns hard into the wind.';
  if (margin <= 2.5) verdict = 'Stable.';
  if (margin < 1) verdict = 'Marginal.';
  if (margin <= 0) verdict = 'Unstable: expect a tumble.';
  getElement('verdict').textContent =
    `Stability margin: ${margin.toFixed(1)} calibers. ${verdict}`;
}

function launch() {
  Object.assign(flight, { x: 0, height: 0, tilt: 0.01, spin: 0, time: 0 });
}

function updateStability(step) {
  const speed = Math.min(15 + 30 * flight.time, 80); // m/s
  const wind = sliderValue('windSlider');
  const angleToAirflow = flight.tilt + Math.atan(wind / speed);

  // air pushing on the pressure point turns the rocket; damping slows the spin
  const airTwist = -0.022 * speed * speed * stabilityMargin() * Math.sin(angleToAirflow);
  const damping = -0.054 * speed * flight.spin;

  flight.spin += (airTwist + damping) * step;
  flight.tilt += flight.spin * step;
  flight.x += speed * Math.sin(flight.tilt) * step;
  flight.height += speed * Math.cos(flight.tilt) * step;
  flight.time += step;
}

function drawStability() {
  const pen = getElement('stabilityCanvas').getContext('2d');
  pen.clearRect(0, 0, 700, 420);
  drawSky(pen, 0, 700, 420, flight.x * 4, flight.height * 4);
  drawRocket(pen, {
    x: 350, y: 210, tilt: flight.tilt, gimbal: 0, showArrow: false,
    massAt: sliderValue('massSlider'),
    pressureAt: sliderValue('pressureSlider'),
  });
  drawText(pen, `Height ${Math.round(flight.height)} m   Time ${flight.time.toFixed(1)} s   Wind →`, 12, 26);
}
