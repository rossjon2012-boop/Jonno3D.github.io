// Connects the buttons and keeps both sims running.

const TIME_STEP = 0.002; // seconds of physics per step

function showSliderNumbers() {
  document.querySelectorAll('input[type=range]').forEach((slider) => {
    slider.nextElementSibling.value = slider.value;
  });
}

function onSliderChange() {
  showSliderNumbers();
  showVerdict();
}

const randomSign = () => (Math.random() < 0.5 ? -1 : 1);

['massSlider', 'pressureSlider', 'windSlider', 'pSlider', 'iSlider', 'dSlider', 'rollSlider']
  .forEach((id) => { getElement(id).oninput = onSliderChange; });

getElement('relaunch').onclick = launch;
getElement('resetPid').onclick = resetPid;

getElement('knockStability').onclick = () => { flight.spin += randomSign() * 5; };

getElement('knockPid').onclick = () => {
  east.spin += randomSign() * (80 + Math.random() * 60);
  north.spin += randomSign() * (80 + Math.random() * 60);
};

getElement('resetStable').onclick = () => {
  getElement('massSlider').value = BEST_MASS_CM;
  getElement('pressureSlider').value = BEST_PRESSURE_CM;
  onSliderChange();
  launch();
};

// preset buttons hold "P,I,D"
document.querySelectorAll('[data-p]').forEach((button) => {
  button.onclick = () => {
    const [p, i, d] = button.dataset.p.split(',');
    getElement('pSlider').value = p;
    getElement('iSlider').value = i;
    getElement('dSlider').value = d;
    showSliderNumbers();
  };
});

let lastFrameTime;
let stepCount = 0;

function animate(now) {
  let timeToSimulate = Math.min((now - (lastFrameTime ?? now)) / 1000, 0.05);
  lastFrameTime = now;

  while (timeToSimulate > 0) {
    updateStability(TIME_STEP);
    updatePid(TIME_STEP);
    stepCount++;
    if (stepCount % 5 === 0) tiltHistory.push([east.tilt, north.tilt]);
    if (tiltHistory.length > 700) tiltHistory.shift(); // keep 7 seconds
    timeToSimulate -= TIME_STEP;
  }

  drawStability();
  drawPidRockets();
  drawGraph();
  requestAnimationFrame(animate);
}

onSliderChange();
launch();
resetPid();
requestAnimationFrame(animate);
