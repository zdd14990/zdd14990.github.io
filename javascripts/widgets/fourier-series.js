var DEFAULT_TERMS = 7;

var WAVES = {
  square: {
    label: "Square wave",
    title: "Fourier series partial sums",
    targetLabel: "Square wave",
    yMin: -1.5,
    yMax: 1.5,
    yTicks: [-1, 0, 1],
    target: function(x) {
      var sine = Math.sin(x);
      if (Math.abs(sine) < 1e-9) return 0;
      return sine > 0 ? 1 : -1;
    },
    partialSum: function(x, terms) {
      var sum = 0;
      for (var index = 0; index < terms; index += 1) {
        var harmonic = index * 2 + 1;
        sum += Math.sin(harmonic * x) / harmonic;
      }
      return 4 / Math.PI * sum;
    },
    statusNote: function(terms) {
      return "first " + terms + " odd harmonic" + (terms === 1 ? "" : "s");
    }
  },
  triangle: {
    label: "Triangle wave",
    title: "Triangle wave partial sums",
    targetLabel: "Triangle wave",
    yMin: -1.5,
    yMax: 1.5,
    yTicks: [-1, 0, 1],
    target: function(x) {
      var t = ((x / Math.PI) % 2 + 2) % 2;
      if (t < 0.5) return 2 * t;
      if (t < 1.5) return 2 - 2 * t;
      return 2 * t - 4;
    },
    partialSum: function(x, terms) {
      var sum = 0;
      for (var index = 0; index < terms; index += 1) {
        var harmonic = index * 2 + 1;
        var sign = index % 2 === 0 ? 1 : -1;
        sum += sign * Math.sin(harmonic * x) / (harmonic * harmonic);
      }
      return 8 / (Math.PI * Math.PI) * sum;
    },
    statusNote: function(terms) {
      return "first " + terms + " odd harmonic" + (terms === 1 ? "" : "s") + " (1/k² decay)";
    }
  },
  sawtooth: {
    label: "Sawtooth wave",
    title: "Sawtooth wave partial sums",
    targetLabel: "Sawtooth wave",
    yMin: -1.5,
    yMax: 1.5,
    yTicks: [-1, 0, 1],
    target: function(x) {
      if (Math.abs(Math.abs(x) - Math.PI) < 1e-9) return 0;
      return x / Math.PI;
    },
    partialSum: function(x, terms) {
      var sum = 0;
      for (var harmonic = 1; harmonic <= terms; harmonic += 1) {
        var sign = harmonic % 2 === 1 ? 1 : -1;
        sum += sign * Math.sin(harmonic * x) / harmonic;
      }
      return 2 / Math.PI * sum;
    },
    statusNote: function(terms) {
      return "first " + terms + " harmonic" + (terms === 1 ? "" : "s") + " (all integers)";
    }
  }
};

function squareWave(x) {
  return WAVES.square.target(x);
}

function partialSum(x, terms) {
  return WAVES.square.partialSum(x, terms);
}

function resizeCanvas(canvas, cache) {
  var width = Math.max(280, Math.round(canvas.parentElement.clientWidth));
  var height = Math.max(250, Math.min(440, Math.round(width * 0.49)));
  var scale = Math.min(2, window.devicePixelRatio || 1);
  if (!cache || cache.width !== width || cache.height !== height || cache.scale !== scale) {
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    canvas.style.height = height + "px";
    if (cache) {
      cache.width = width;
      cache.height = height;
      cache.scale = scale;
    }
  }
  var context = canvas.getContext("2d");
  context.setTransform(scale, 0, 0, scale, 0, 0);
  return {context: context, width: width, height: height, scale: scale};
}

function draw(canvas, terms, waveKey, cache) {
  var wave = WAVES[waveKey] || WAVES.square;
  var size = resizeCanvas(canvas, cache);
  var styles = getComputedStyle(document.body);
  var line = styles.getPropertyValue("--zdd-playground-line").trim() || "rgba(94, 159, 199, .42)";
  var muted = styles.getPropertyValue("--zdd-playground-muted").trim() || "#4a6a78";
  var accent = styles.getPropertyValue("--zdd-playground-accent").trim() || "#2e7491";
  var target = "#b56b6b";
  var xMin = -Math.PI;
  var xMax = Math.PI;
  var yMin = wave.yMin;
  var yMax = wave.yMax;
  var xToPixel = function(value) { return (value - xMin) / (xMax - xMin) * size.width; };
  var yToPixel = function(value) { return size.height - (value - yMin) / (yMax - yMin) * size.height; };

  size.context.clearRect(0, 0, size.width, size.height);
  size.context.strokeStyle = line;
  size.context.lineWidth = 1;
  wave.yTicks.forEach(function(value) {
    size.context.beginPath();
    size.context.moveTo(0, yToPixel(value));
    size.context.lineTo(size.width, yToPixel(value));
    size.context.stroke();
  });
  [-Math.PI, -Math.PI / 2, 0, Math.PI / 2, Math.PI].forEach(function(value) {
    size.context.beginPath();
    size.context.moveTo(xToPixel(value), 0);
    size.context.lineTo(xToPixel(value), size.height);
    size.context.stroke();
  });

  size.context.fillStyle = muted;
  size.context.font = "11px sans-serif";
  size.context.fillText("−π", 5, yToPixel(0) - 6);
  size.context.fillText("0", xToPixel(0) + 5, yToPixel(0) - 6);
  size.context.fillText("π", size.width - 15, yToPixel(0) - 6);

  size.context.strokeStyle = target;
  size.context.lineWidth = 1.5;
  size.context.setLineDash([6, 5]);
  size.context.beginPath();
  var prevTargetY = null;
  for (var targetIndex = 0; targetIndex <= size.width; targetIndex += 2) {
    var targetX = xMin + targetIndex / size.width * (xMax - xMin);
    var targetY = wave.target(targetX);
    var jumped = prevTargetY !== null && Math.abs(targetY - prevTargetY) > 0.9;
    if (prevTargetY === null || jumped) {
      size.context.moveTo(targetIndex, yToPixel(targetY));
    } else {
      size.context.lineTo(targetIndex, yToPixel(targetY));
    }
    prevTargetY = targetY;
  }
  size.context.stroke();

  size.context.setLineDash([]);
  size.context.strokeStyle = accent;
  size.context.lineWidth = 2.2;
  size.context.lineJoin = "round";
  size.context.beginPath();
  for (var index = 0; index <= size.width; index += 1) {
    var x = xMin + index / size.width * (xMax - xMin);
    var y = wave.partialSum(x, terms);
    if (index === 0) size.context.moveTo(index, yToPixel(y));
    else size.context.lineTo(index, yToPixel(y));
  }
  size.context.stroke();
  canvas.setAttribute("aria-label", wave.label + " and Fourier partial sum using " + terms + " terms.");
}

export function mount(root, ui) {
  var frame = ui.createFrame(root, {
    title: "Square wave partial sums",
    description: "The dashed line is the target; the solid line is the Fourier partial sum.",
    controlsLabel: "Fourier series controls"
  });
  var row = ui.createControlRow(frame.controls);
  var slider = ui.createSlider(row, {
    label: "Number of terms",
    min: 1,
    max: 50,
    step: 1,
    value: DEFAULT_TERMS
  });

  var waveSelectWrap = document.createElement("label");
  waveSelectWrap.className = "zdd-interactive-control-label";
  waveSelectWrap.style.display = "inline-flex";
  waveSelectWrap.style.alignItems = "center";
  waveSelectWrap.style.gap = "0.4rem";
  var waveSelectLabel = document.createElement("span");
  waveSelectLabel.textContent = "Wave";
  var waveSelect = document.createElement("select");
  waveSelect.setAttribute("aria-label", "Waveform");
  waveSelect.style.font = "inherit";
  waveSelect.style.color = "var(--zdd-playground-ink, inherit)";
  waveSelect.style.background = "var(--zdd-playground-panel, transparent)";
  waveSelect.style.border = "1px solid var(--zdd-playground-line, currentColor)";
  waveSelect.style.borderRadius = "0.25rem";
  waveSelect.style.padding = "0.28rem 0.5rem";
  Object.keys(WAVES).forEach(function(key) {
    var option = document.createElement("option");
    option.value = key;
    option.textContent = WAVES[key].label;
    waveSelect.appendChild(option);
  });
  waveSelectWrap.appendChild(waveSelectLabel);
  waveSelectWrap.appendChild(waveSelect);
  row.appendChild(waveSelectWrap);

  var autoButton = document.createElement("button");
  autoButton.type = "button";
  autoButton.className = "zdd-interactive-reset";
  autoButton.textContent = "Auto demo";
  autoButton.setAttribute("aria-pressed", "false");
  row.appendChild(autoButton);

  ui.createResetButton(row, function() {
    stopAuto();
    slider.input.value = String(DEFAULT_TERMS);
    waveSelect.value = "square";
    update();
    slider.input.focus();
  });

  var legend = document.createElement("div");
  legend.className = "zdd-interactive-legend";
  var targetLegend = document.createElement("span");
  targetLegend.className = "is-target";
  targetLegend.textContent = "Square wave";
  var sumLegend = document.createElement("span");
  sumLegend.className = "is-sum";
  sumLegend.textContent = "Partial sum";
  legend.appendChild(targetLegend);
  legend.appendChild(sumLegend);
  frame.visualization.appendChild(legend);
  var canvas = ui.createCanvas(frame.visualization, {
    label: "Square wave and Fourier partial sum.",
    width: 900,
    height: 440
  });

  var sizeCache = {width: 0, height: 0, scale: 0};
  var autoTimer = 0;
  var autoDirection = 1;

  function stopAuto() {
    if (autoTimer) {
      window.clearInterval(autoTimer);
      autoTimer = 0;
    }
    autoButton.textContent = "Auto demo";
    autoButton.setAttribute("aria-pressed", "false");
  }

  function startAuto() {
    stopAuto();
    var current = Number(slider.input.value) || DEFAULT_TERMS;
    if (current >= 50) autoDirection = -1;
    else if (current <= 1) autoDirection = 1;
    autoTimer = window.setInterval(function() {
      var next = (Number(slider.input.value) || DEFAULT_TERMS) + autoDirection;
      if (next >= 50) {
        next = 50;
        autoDirection = -1;
      } else if (next <= 1) {
        next = 1;
        autoDirection = 1;
      }
      slider.input.value = String(next);
      update();
    }, 220);
    autoButton.textContent = "Pause demo";
    autoButton.setAttribute("aria-pressed", "true");
  }

  function update() {
    var terms = Number(slider.input.value) || DEFAULT_TERMS;
    var waveKey = waveSelect.value || "square";
    var wave = WAVES[waveKey] || WAVES.square;
    slider.output.value = String(terms);
    targetLegend.textContent = wave.label;
    draw(canvas, terms, waveKey, sizeCache);
    ui.setStatus(frame, wave.label + " · N = " + terms + " (" + wave.statusNote(terms) + ").");
  }

  slider.input.addEventListener("input", function() {
    stopAuto();
    update();
  });
  waveSelect.addEventListener("change", update);
  autoButton.addEventListener("click", function() {
    if (autoTimer) stopAuto();
    else startAuto();
  });

  if (typeof MutationObserver === "function" && document.body) {
    var themeObserver = new MutationObserver(function() {
      draw(canvas, Number(slider.input.value) || DEFAULT_TERMS, waveSelect.value || "square", sizeCache);
    });
    themeObserver.observe(document.body, {
      attributes: true,
      attributeFilter: ["data-md-color-scheme"]
    });
  }

  if (window.ResizeObserver) {
    var observer = new ResizeObserver(update);
    observer.observe(frame.visualization);
  } else {
    window.addEventListener("resize", update);
  }
  window.addEventListener("pagehide", stopAuto);
  update();
}
