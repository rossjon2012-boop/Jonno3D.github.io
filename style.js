// Everything that puts pictures on the screen.

const DEGREES_TO_RADIANS = Math.PI / 180;
const PIXELS_PER_CM = 1.2;
const FLAME_COLOR = '#f59e0b';

const getElement = (id) => document.getElementById(id);
const sliderValue = (id) => Number(getElement(id).value);
const themeColor = (name) =>
  getComputedStyle(document.documentElement).getPropertyValue(name).trim();

function drawShape(pen, color, points) {
  pen.fillStyle = color;
  pen.beginPath();
  points.forEach(([x, y]) => pen.lineTo(x, y));
  pen.fill();
}

function drawLine(pen, color, width, points) {
  pen.strokeStyle = color;
  pen.lineWidth = width;
  pen.beginPath();
  points.forEach(([x, y]) => pen.lineTo(x, y));
  pen.stroke();
}

function drawText(pen, text, x, y, color = themeColor('--ink')) {
  pen.fillStyle = color;
  pen.font = '18px system-ui';
  pen.fillText(text, x, y);
}

// Cloud dashes that scroll, so the rocket looks like it is moving.
function drawSky(pen, left, width, height, scrollX, scrollY) {
  const loop = (number, size) => ((number % size) + size) % size;
  pen.save();
  pen.beginPath();
  pen.rect(left, 0, width, height);
  pen.clip(); // don't draw outside this box

  for (let column = -1; column < 6; column++) {
    for (let row = -1; row < 5; row++) {
      const stagger = row % 2 === 0 ? 0 : 70;
      const x = left + column * 140 + loop(-scrollX, 140) + stagger;
      const y = row * 120 + loop(scrollY, 120);
      drawLine(pen, themeColor('--line'), 3, [[x, y], [x + 28, y]]);
    }
  }
  pen.restore();
}

// rocket = { x, y, tilt (radians), massAt, pressureAt (cm from nose),
//            gimbal (degrees), showArrow, rollAngle (radians, optional) }
function drawRocket(pen, rocket) {
  // turns "cm from the nose" into pixels from the center of mass
  const fromNose = (cm) => (cm - rocket.massAt) * PIXELS_PER_CM;
  const tail = fromNose(100);
  const flameAngle = rocket.gimbal * DEGREES_TO_RADIANS * 6; // exaggerated
  const flameLength = 52 + Math.random() * 12; // flicker

  pen.save();
  pen.translate(rocket.x, rocket.y);
  pen.rotate(rocket.tilt);

  // flame
  drawShape(pen, FLAME_COLOR, [
    [-7, tail],
    [Math.sin(flameAngle) * flameLength, tail + Math.cos(flameAngle) * flameLength],
    [7, tail],
  ]);

  // body and fins
  drawShape(pen, themeColor('--ink'), [
    [0, fromNose(0)], [6, fromNose(14)], [6, fromNose(85)], [18, tail],
    [-18, tail], [-6, fromNose(85)], [-6, fromNose(14)],
  ]);

  // white stripe, only visible when it faces us
  if (rocket.rollAngle !== undefined && Math.cos(rocket.rollAngle) > 0) {
    const stripeX = Math.sin(rocket.rollAngle) * 5;
    drawLine(pen, '#fff', 3, [[stripeX, fromNose(20)], [stripeX, fromNose(78)]]);
  }

  // red dot: center of mass
  pen.fillStyle = themeColor('--a');
  pen.beginPath();
  pen.arc(0, 0, 6, 0, 2 * Math.PI);
  pen.fill();

  // blue ring: center of pressure
  pen.strokeStyle = themeColor('--b');
  pen.lineWidth = 4;
  pen.beginPath();
  pen.arc(0, fromNose(rocket.pressureAt), 9, 0, 2 * Math.PI);
  pen.stroke();

  // arrow: which way the thrust pushes the tail
  if (rocket.showArrow) {
    pen.translate(0, tail);
    pen.rotate(-flameAngle);
    drawLine(pen, FLAME_COLOR, 3, [[0, 0], [0, -36]]);
    drawLine(pen, FLAME_COLOR, 3, [[-7, -26], [0, -36], [7, -26]]);
  }
  pen.restore();
}
