// Sim 2: a computer (PID) tilts the motor to keep the rocket upright.

const BEST_MASS_CM = 60;
const BEST_PRESSURE_CM = 69;
const GIMBAL_LIMIT = 9;        // degrees
const SERVO_TOP_SPEED = 300;   // degrees per second
const SERVO_DELAY = 0.03;      // seconds
const THRUST_STRENGTH = 100;
const AIR_STRENGTH = 6;
const CROOKED_MOTOR = 0.5;     // degrees

let east, north;        // one set of numbers for each direction
let rollAngle, pidTime;
let tiltHistory;

const newAxis = (name, color, tilt) =>
  ({ name, color, tilt, spin: 0, tiltSum: 0, servo: 0, thrust: 0 });

function resetPid() {
  east = newAxis('East', '--a', 8);
  north = newAxis('North', '--b', 0);
  rollAngle = 0;
  pidTime = 0;
  tiltHistory = [];
}

const limit = (number, max) => Math.max(-max, Math.min(max, number));

function rotate(x, y, angle) {
  return [
    x * Math.cos(angle) - y * Math.sin(angle),
    x * Math.sin(angle) + y * Math.cos(angle),
  ];
}

// How far should the motor tilt to fix this direction?
function pidCorrection(axis, step) {
  axis.tiltSum = limit(axis.tiltSum + axis.tilt * step, 10);
  const p = sliderValue('pSlider') * axis.tilt;    // how tilted now
  const i = sliderValue('iSlider') * axis.tiltSum; // how tilted over time
  const d = sliderValue('dSlider') * axis.spin;    // how fast it's turning
  return -(p + i + d);
}

function moveServo(axis, target, step) {
  const wanted = limit(target, GIMBAL_LIMIT);
  const speed = limit((wanted - axis.servo) / SERVO_DELAY, SERVO_TOP_SPEED);
  axis.servo += speed * step;
}

function turnRocket(axis, step) {
  const push = THRUST_STRENGTH * (axis.thrust + CROOKED_MOTOR);
  const air = -AIR_STRENGTH * axis.tilt;
  axis.spin += (push + air) * step;
  axis.tilt += axis.spin * step;
  axis.tilt = ((((axis.tilt + 180) % 360) + 360) % 360) - 180; // wrap around
}

function updatePid(step) {
  pidTime += step;
  rollAngle += sliderValue('rollSlider') * DEGREES_TO_RADIANS * step;

  // 1. decide the correction, in ground directions
  let eastCommand = pidCorrection(east, step);
  let northCommand = pidCorrection(north, step);

  // 2. the servos roll with the rocket, so rotate the command to match
  if (getElement('rollFix').checked) {
    [eastCommand, northCommand] = rotate(eastCommand, northCommand, -rollAngle);
  }

  // 3. move the servos
  moveServo(east, eastCommand, step);
  moveServo(north, northCommand, step);

  // 4. where is the thrust really pointing now?
  [east.thrust, north.thrust] = rotate(east.servo, north.servo, rollAngle);

  // 5. the rocket responds
  turnRocket(east, step);
  turnRocket(north, step);
}

function drawPidRockets() {
  const pen = getElement('rocketCanvas').getContext('2d');
  pen.clearRect(0, 0, 700, 300);

  [east, north].forEach((axis, index) => {
    const left = index * 350;
    drawSky(pen, left, 350, 300, 0, pidTime * 240);
    drawRocket(pen, {
      x: left + 175, y: 140, tilt: axis.tilt * DEGREES_TO_RADIANS,
      massAt: BEST_MASS_CM, pressureAt: BEST_PRESSURE_CM,
      gimbal: axis.thrust, showArrow: true,
      rollAngle: rollAngle + (index * Math.PI) / 2,
    });
    drawText(pen, `${axis.name} tilt ${axis.tilt.toFixed(1)}°`, left + 12, 26, themeColor(axis.color));
    drawText(pen, `Gimbal ${axis.thrust.toFixed(1)}°`, left + 12, 290, themeColor(axis.color));
  });
}

function drawGraph() {
  const pen = getElement('graphCanvas').getContext('2d');
  const toY = (degrees) => 160 - degrees * 10;
  pen.clearRect(0, 0, 700, 320);

  for (let degrees = -15; degrees <= 15; degrees += 5) {
    const width = degrees === 0 ? 3 : 1;
    drawLine(pen, themeColor('--line'), width, [[0, toY(degrees)], [700, toY(degrees)]]);
  }

  [east, north].forEach((axis, index) => {
    const points = tiltHistory.map((tilts, x) => [x, toY(tilts[index])]);
    drawLine(pen, themeColor(axis.color), 3, points);
  });

  const lastSecond = tiltHistory.slice(-100).map(([e, n]) => Math.hypot(e, n));
  getElement('worstTilt').textContent =
    `Worst tilt in the last second: ${Math.max(...lastSecond).toFixed(1)}°`;
}
