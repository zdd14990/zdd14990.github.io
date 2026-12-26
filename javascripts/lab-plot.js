(function() {
  "use strict";

  var DEFAULT_EXPRESSION = "sin(x)";
  var FUNCTIONS = {
    sin: Math.sin,
    cos: Math.cos,
    tan: Math.tan,
    asin: Math.asin,
    acos: Math.acos,
    atan: Math.atan,
    sinh: Math.sinh,
    cosh: Math.cosh,
    tanh: Math.tanh,
    sqrt: Math.sqrt,
    abs: Math.abs,
    exp: Math.exp,
    log: Math.log,
    ln: Math.log,
    floor: Math.floor,
    ceil: Math.ceil,
    round: Math.round,
    sign: Math.sign
  };
  var CONSTANTS = {pi: Math.PI, e: Math.E};

  function tokenize(source) {
    if (!source.trim()) throw new Error("Enter an expression to draw.");
    if (source.length > 240) throw new Error("Keep the expression under 240 characters.");

    var tokens = [];
    var index = 0;
    while (index < source.length) {
      var rest = source.slice(index);
      var whitespace = rest.match(/^\s+/);
      if (whitespace) {
        index += whitespace[0].length;
        continue;
      }
      var number = rest.match(/^(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?/i);
      if (number) {
        tokens.push({type: "number", value: Number(number[0])});
        index += number[0].length;
        continue;
      }
      var name = rest.match(/^[A-Za-z]+/);
      if (name) {
        tokens.push({type: "name", value: name[0].toLowerCase()});
        index += name[0].length;
        continue;
      }
      var character = source.charAt(index);
      if ("+-*/^()".indexOf(character) >= 0) {
        tokens.push({type: character === "(" || character === ")" ? character : "operator", value: character});
        index += 1;
        continue;
      }
      throw new Error('Unexpected character "' + character + '" at position ' + (index + 1) + ".");
    }

    var expanded = [];
    tokens.forEach(function(token) {
      var previous = expanded[expanded.length - 1];
      var previousEndsValue = previous && (previous.type === "number" || previous.type === ")" || (previous.type === "name" && !FUNCTIONS[previous.value]));
      var tokenStartsValue = token.type === "number" || token.type === "name" || token.type === "(";
      if (previousEndsValue && tokenStartsValue) {
        expanded.push({type: "operator", value: "*"});
      }
      expanded.push(token);
    });
    expanded.push({type: "eof", value: ""});
    return expanded;
  }

  function parse(source) {
    var tokens = tokenize(source);
    var position = 0;

    function current() {
      return tokens[position];
    }

    function consume(type, value) {
      var token = current();
      if (token.type !== type || (value && token.value !== value)) {
        throw new Error(value ? 'Expected "' + value + '".' : "Unexpected expression.");
      }
      position += 1;
      return token;
    }

    function parsePrimary() {
      var token = current();
      if (token.type === "number") {
        position += 1;
        return {type: "number", value: token.value};
      }
      if (token.type === "name") {
        position += 1;
        if (FUNCTIONS[token.value]) {
          consume("(", "(");
          var argument = parseAdditive();
          consume(")", ")");
          return {type: "function", name: token.value, argument: argument};
        }
        if (token.value === "x") return {type: "variable"};
        if (Object.prototype.hasOwnProperty.call(CONSTANTS, token.value)) {
          return {type: "number", value: CONSTANTS[token.value]};
        }
        throw new Error('Unknown name "' + token.value + '".');
      }
      if (token.type === "(") {
        position += 1;
        var expression = parseAdditive();
        consume(")", ")");
        return expression;
      }
      throw new Error("Expected a number, x, function, or parenthesized expression.");
    }

    // Exponentiation binds tighter than unary minus on the base (-x^2 === -(x^2)),
    // while allowing unary signs in the exponent (2^-x^2 === 2^(-(x^2))).
    function parseUnary() {
      var token = current();
      if (token.type === "operator" && (token.value === "+" || token.value === "-")) {
        position += 1;
        return {type: "unary", operator: token.value, argument: parseUnary()};
      }
      return parsePower();
    }

    function parsePower() {
      var left = parsePrimary();
      if (current().type === "operator" && current().value === "^") {
        position += 1;
        return {type: "binary", operator: "^", left: left, right: parseUnary()};
      }
      return left;
    }

    function parseMultiplicative() {
      var node = parseUnary();
      while (current().type === "operator" && (current().value === "*" || current().value === "/")) {
        var operator = current().value;
        position += 1;
        node = {type: "binary", operator: operator, left: node, right: parseUnary()};
      }
      return node;
    }

    function parseAdditive() {
      var node = parseMultiplicative();
      while (current().type === "operator" && (current().value === "+" || current().value === "-")) {
        var operator = current().value;
        position += 1;
        node = {type: "binary", operator: operator, left: node, right: parseMultiplicative()};
      }
      return node;
    }

    var tree = parseAdditive();
    if (current().type !== "eof") throw new Error('Unexpected token "' + current().value + '".');
    return tree;
  }

  function evaluate(node, x) {
    if (node.type === "number") return node.value;
    if (node.type === "variable") return x;
    if (node.type === "function") return FUNCTIONS[node.name](evaluate(node.argument, x));
    if (node.type === "unary") {
      var unaryValue = evaluate(node.argument, x);
      return node.operator === "-" ? -unaryValue : unaryValue;
    }
    var left = evaluate(node.left, x);
    var right = evaluate(node.right, x);
    if (node.operator === "+") return left + right;
    if (node.operator === "-") return left - right;
    if (node.operator === "*") return left * right;
    if (node.operator === "/") return left / right;
    return Math.pow(left, right);
  }

  function niceStep(span) {
    var rough = span / 8;
    var power = Math.pow(10, Math.floor(Math.log10(rough || 1)));
    var fraction = rough / power;
    var nice = fraction < 1.5 ? 1 : fraction < 3.5 ? 2 : fraction < 7.5 ? 5 : 10;
    return nice * power;
  }

  function formatNumber(value) {
    if (!Number.isFinite(value)) return "—";
    if (Math.abs(value) < 1e-11) return "0";
    if (Math.abs(value) >= 1e5 || (Math.abs(value) > 0 && Math.abs(value) < 1e-4)) {
      return value.toExponential(3);
    }
    return String(Number(value.toPrecision(5)));
  }

  function sampleCurve(tree, xMin, xMax, count) {
    var samples = [];
    var step = (xMax - xMin) / count;
    for (var index = 0; index <= count; index += 1) {
      var x = index === count ? xMax : xMin + index * step;
      var y = evaluate(tree, x);
      samples.push({x: x, y: Number.isFinite(y) ? y : null});
    }
    return samples;
  }

  function isDiscontinuity(tree, p1, p2, ySpan) {
    if (p1.y === null || p2.y === null) return true;
    var y1 = p1.y;
    var y2 = p2.y;
    var jumpLimit = Math.max(40, ySpan * 1.65);

    if ((y1 > 0 && y2 < 0) || (y1 < 0 && y2 > 0)) {
      var smaller = Math.min(Math.abs(y1), Math.abs(y2));
      var larger = Math.max(Math.abs(y1), Math.abs(y2));
      if (smaller > Math.max(8, ySpan * 0.4) && larger > Math.max(20, ySpan * 0.9)) {
        var midY = evaluate(tree, (p1.x + p2.x) * 0.5);
        if (!Number.isFinite(midY) || Math.abs(midY) > Math.max(smaller * 1.25, ySpan * 0.5)) {
          return true;
        }
      }
    }

    if (Math.abs(y2 - y1) > jumpLimit) {
      var quarterX = p1.x + (p2.x - p1.x) * 0.25;
      var threeQuarterX = p1.x + (p2.x - p1.x) * 0.75;
      var qY = evaluate(tree, quarterX);
      var tqY = evaluate(tree, threeQuarterX);
      if (!Number.isFinite(qY) || !Number.isFinite(tqY)) return true;
      var monotonicSteep = (y2 > y1 && qY >= y1 - ySpan * 0.15 && tqY >= qY - ySpan * 0.15 && y2 >= tqY - ySpan * 0.15)
        || (y2 < y1 && qY <= y1 + ySpan * 0.15 && tqY <= qY + ySpan * 0.15 && y2 <= tqY + ySpan * 0.15);
      var blownUp = Math.max(Math.abs(qY), Math.abs(tqY)) > Math.max(Math.abs(y1), Math.abs(y2)) * 1.1;
      if (!monotonicSteep || blownUp) return true;
    }

    return false;
  }

  function computeSegmentsAndAsymptotes(tree, samples, xMin, xMax, width, ySpan) {
    var segments = [];
    var asymptotes = [];
    var current = [];
    var lastAsymptotePixel = -Infinity;
    var dx = (xMax - xMin) / Math.max(1, samples.length - 1);
    var tol = dx * 0.55;

    function recordAsymptote(xA, xB) {
      var rootX = null;
      var left = xA;
      var right = xB;
      var fLeft = evaluate(tree, left);
      var fRight = evaluate(tree, right);

      if (Number.isFinite(fLeft) && Number.isFinite(fRight) && ((fLeft > 0 && fRight < 0) || (fLeft < 0 && fRight > 0))) {
        for (var iter = 0; iter < 24; iter += 1) {
          var mid = (left + right) * 0.5;
          var fMid = evaluate(tree, mid);
          if (!Number.isFinite(fMid)) {
            rootX = mid;
            break;
          }
          if ((fLeft > 0 && fMid > 0) || (fLeft < 0 && fMid < 0)) {
            left = mid;
            fLeft = fMid;
          } else {
            right = mid;
            fRight = fMid;
          }
          rootX = (left + right) * 0.5;
        }
      } else {
        for (var step = 0; step < 18; step += 1) {
          var m1 = left + (right - left) / 3;
          var m2 = right - (right - left) / 3;
          var v1 = evaluate(tree, m1);
          var v2 = evaluate(tree, m2);
          var a1 = Number.isFinite(v1) ? Math.abs(v1) : Infinity;
          var a2 = Number.isFinite(v2) ? Math.abs(v2) : Infinity;
          if (!Number.isFinite(a1) && !Number.isFinite(a2)) break;
          if (a1 >= a2) right = m2;
          else left = m1;
          rootX = (left + right) * 0.5;
        }
      }

      if (rootX === null || !Number.isFinite(rootX) || rootX <= xMin || rootX >= xMax) return;
      var pixel = (rootX - xMin) / (xMax - xMin) * width;
      if (pixel - lastAsymptotePixel < 6) return;
      if (!asymptotes.some(function(existing) { return Math.abs(existing - rootX) < tol; })) {
        asymptotes.push(rootX);
        lastAsymptotePixel = pixel;
      }
    }

    for (var index = 0; index < samples.length; index += 1) {
      var point = samples[index];
      if (point.y === null) {
        if (current.length) {
          segments.push(current);
          current = [];
        }
        var prevSample = index > 0 ? samples[index - 1] : null;
        var nextSample = index + 1 < samples.length ? samples[index + 1] : null;
        if (prevSample && nextSample && prevSample.y !== null && nextSample.y !== null) {
          var largeNearPole = Math.max(Math.abs(prevSample.y), Math.abs(nextSample.y)) > Math.max(12, ySpan * 0.6);
          var oppositeNearPole = (prevSample.y > 0 && nextSample.y < 0) || (prevSample.y < 0 && nextSample.y > 0);
          if (oppositeNearPole || largeNearPole) {
            recordAsymptote(prevSample.x, nextSample.x);
          }
        }
        continue;
      }
      if (current.length > 0) {
        var previous = current[current.length - 1];
        if (isDiscontinuity(tree, previous, point, ySpan)) {
          recordAsymptote(previous.x, point.x);
          segments.push(current);
          current = [point];
          continue;
        }
      }
      current.push(point);
    }
    if (current.length) segments.push(current);

    return {segments: segments, asymptotes: asymptotes};
  }

  function buildSvgMarkup(width, height, source, xMin, xMax, yMin, yMax, xStep, yStep, segments, asymptotes, palette) {
    var xToPixel = function(value) { return (value - xMin) / (xMax - xMin) * width; };
    var yToPixel = function(value) { return height - (value - yMin) / (yMax - yMin) * height; };
    var lines = [];
    lines.push('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + width + " " + height + '" width="' + width + '" height="' + height + '">');
    lines.push('<rect width="' + width + '" height="' + height + '" fill="' + palette.panel + '"/>');

    lines.push('<g stroke="' + palette.line + '" stroke-width="1">');
    for (var xTick = Math.ceil(xMin / xStep) * xStep; xTick <= xMax; xTick += xStep) {
      var xp = xToPixel(xTick).toFixed(2);
      lines.push('<line x1="' + xp + '" y1="0" x2="' + xp + '" y2="' + height + '"/>');
    }
    for (var yTick = Math.ceil(yMin / yStep) * yStep; yTick <= yMax; yTick += yStep) {
      var yp = yToPixel(yTick).toFixed(2);
      lines.push('<line x1="0" y1="' + yp + '" x2="' + width + '" y2="' + yp + '"/>');
    }
    lines.push("</g>");

    lines.push('<g stroke="' + palette.muted + '" stroke-width="1.4">');
    if (xMin <= 0 && xMax >= 0) {
      var x0 = xToPixel(0).toFixed(2);
      lines.push('<line x1="' + x0 + '" y1="0" x2="' + x0 + '" y2="' + height + '"/>');
    }
    if (yMin <= 0 && yMax >= 0) {
      var y0 = yToPixel(0).toFixed(2);
      lines.push('<line x1="0" y1="' + y0 + '" x2="' + width + '" y2="' + y0 + '"/>');
    }
    lines.push("</g>");

    lines.push('<g fill="' + palette.muted + '" font-family="sans-serif" font-size="11">');
    for (var xt = Math.ceil(xMin / xStep) * xStep; xt <= xMax; xt += xStep) {
      if (Math.abs(xt) > xStep / 10) {
        lines.push('<text x="' + (xToPixel(xt) + 4).toFixed(2) + '" y="' + (yToPixel(0) - 5).toFixed(2) + '">' + formatNumber(xt) + "</text>");
      }
    }
    for (var yt = Math.ceil(yMin / yStep) * yStep; yt <= yMax; yt += yStep) {
      if (Math.abs(yt) > yStep / 10) {
        lines.push('<text x="' + (xToPixel(0) + 5).toFixed(2) + '" y="' + (yToPixel(yt) - 4).toFixed(2) + '">' + formatNumber(yt) + "</text>");
      }
    }
    lines.push("</g>");

    if (asymptotes.length) {
      lines.push('<g stroke="' + palette.muted + '" stroke-width="1" stroke-dasharray="5 5" opacity="0.55">');
      asymptotes.forEach(function(ax) {
        var axp = xToPixel(ax).toFixed(2);
        lines.push('<line x1="' + axp + '" y1="0" x2="' + axp + '" y2="' + height + '"/>');
      });
      lines.push("</g>");
    }

    lines.push('<g fill="none" stroke="' + palette.accent + '" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">');
    segments.forEach(function(segment) {
      if (segment.length < 2) return;
      var d = segment.map(function(point, idx) {
        return (idx === 0 ? "M" : "L") + xToPixel(point.x).toFixed(2) + " " + yToPixel(point.y).toFixed(2);
      }).join(" ");
      lines.push('<path d="' + d + '"/>');
    });
    lines.push("</g>");
    lines.push("</svg>");
    return lines.join("");
  }

  function init() {
    var root = document.getElementById("zdd-function-plotter");
    if (!root || root.dataset.zddReady === "1") return;
    root.dataset.zddReady = "1";

    var form = root.querySelector("[data-plot-form]");
    var controlRow = form && form.querySelector(".zdd-control-row");
    var input = root.querySelector("#zdd-plot-expression");
    var rangeInput = root.querySelector("#zdd-plot-range");
    var rangeOutput = root.querySelector("[data-plot-range-output]");
    var resetButton = root.querySelector("[data-plot-reset]");
    var canvas = root.querySelector("[data-plot-canvas]");
    var stage = canvas.parentElement;
    var status = root.querySelector("#zdd-plot-status");
    var summary = root.querySelector("[data-plot-summary]");
    var readout = root.querySelector(".zdd-plot-readout");
    var resizeTimer = 0;
    var urlTimer = 0;

    var view = {xMin: -10, xMax: 10, custom: false};
    var hover = null;
    var drag = null;
    var activePointers = {};
    var pinchStart = null;
    var lastPlot = null;
    var lastGoodTree = null;
    var lastGoodSource = "";

    function readPalette() {
      var styles = getComputedStyle(document.body);
      return {
        panel: styles.getPropertyValue("--zdd-playground-panel").trim() || "#f7fcff",
        line: styles.getPropertyValue("--zdd-playground-line").trim() || "rgba(94, 159, 199, .42)",
        muted: styles.getPropertyValue("--zdd-playground-muted").trim() || "#4a6a78",
        accent: styles.getPropertyValue("--zdd-playground-accent").trim() || "#2e7491"
      };
    }

    function setStatus(message, state) {
      status.textContent = message || "";
      status.dataset.state = state || "ready";
    }

    function rememberExpression(expression) {
      window.clearTimeout(urlTimer);
      urlTimer = window.setTimeout(function() {
        if (!window.history || !window.history.replaceState || expression.length > 800) return;
        try {
          var url = new URL(window.location.href);
          if (expression && expression !== DEFAULT_EXPRESSION) url.searchParams.set("expression", expression);
          else url.searchParams.delete("expression");
          window.history.replaceState(null, "", url.pathname + url.search + url.hash);
        } catch (error) {}
      }, 350);
    }

    function canvasSize() {
      var width = Math.max(280, Math.round(stage.clientWidth));
      var height = Math.max(260, Math.min(480, Math.round(width * 0.53)));
      var scale = Math.min(2, window.devicePixelRatio || 1);
      var targetWidth = Math.round(width * scale);
      var targetHeight = Math.round(height * scale);
      if (canvas.width !== targetWidth || canvas.height !== targetHeight) {
        canvas.width = targetWidth;
        canvas.height = targetHeight;
      }
      canvas.style.height = height + "px";
      var context = canvas.getContext("2d");
      context.setTransform(scale, 0, 0, scale, 0, 0);
      return {context: context, width: width, height: height, scale: scale};
    }

    function syncSliderFromSpan() {
      var halfSpan = Math.round((view.xMax - view.xMin) / 2);
      var min = Number(rangeInput.min) || 2;
      var max = Number(rangeInput.max) || 20;
      if (halfSpan >= min && halfSpan <= max) {
        rangeInput.value = String(halfSpan);
        rangeOutput.value = "±" + halfSpan;
      } else {
        rangeOutput.value = (view.xMax - view.xMin).toPrecision(3);
      }
    }

    function setSymmetricRange(halfSpan) {
      view.xMin = -halfSpan;
      view.xMax = halfSpan;
      view.custom = false;
      rangeInput.value = String(halfSpan);
      rangeOutput.value = "±" + halfSpan;
    }

    function drawGrid(context, width, height, xMin, xMax, yMin, yMax, xStep, yStep, palette) {
      var xToPixel = function(value) { return (value - xMin) / (xMax - xMin) * width; };
      var yToPixel = function(value) { return height - (value - yMin) / (yMax - yMin) * height; };

      context.clearRect(0, 0, width, height);
      context.fillStyle = palette.panel;
      context.fillRect(0, 0, width, height);

      context.lineWidth = 1;
      context.strokeStyle = palette.line;
      context.fillStyle = palette.muted;
      context.font = "11px sans-serif";

      for (var xTick = Math.ceil(xMin / xStep) * xStep; xTick <= xMax; xTick += xStep) {
        var xPixel = xToPixel(xTick);
        context.beginPath();
        context.moveTo(xPixel, 0);
        context.lineTo(xPixel, height);
        context.stroke();
        if (Math.abs(xTick) > xStep / 10) {
          var xLabelY = Math.max(14, Math.min(height - 6, yToPixel(0) - 5));
          context.fillText(formatNumber(xTick), xPixel + 4, xLabelY);
        }
      }
      for (var yTick = Math.ceil(yMin / yStep) * yStep; yTick <= yMax; yTick += yStep) {
        var yPixel = yToPixel(yTick);
        context.beginPath();
        context.moveTo(0, yPixel);
        context.lineTo(width, yPixel);
        context.stroke();
        if (Math.abs(yTick) > yStep / 10) {
          var yLabelX = Math.max(6, Math.min(width - 36, xToPixel(0) + 5));
          context.fillText(formatNumber(yTick), yLabelX, yPixel - 4);
        }
      }

      context.strokeStyle = palette.muted;
      context.lineWidth = 1.4;
      if (xMin <= 0 && xMax >= 0) {
        context.beginPath();
        context.moveTo(xToPixel(0), 0);
        context.lineTo(xToPixel(0), height);
        context.stroke();
      }
      if (yMin <= 0 && yMax >= 0) {
        context.beginPath();
        context.moveTo(0, yToPixel(0));
        context.lineTo(width, yToPixel(0));
        context.stroke();
      }
    }

    function renderPlot() {
      var source = input.value.trim();
      rememberExpression(source);

      try {
        var tree = parse(source);
        var size = canvasSize();
        var xMin = view.xMin;
        var xMax = view.xMax;
        var sampleCount = Math.max(480, Math.round(size.width * 1.6));
        var samples = sampleCurve(tree, xMin, xMax, sampleCount);
        var finite = samples.filter(function(point) { return point.y !== null && Math.abs(point.y) < 1e8; });
        if (!finite.length) throw new Error("The expression has no finite values in this range.");

        var values = finite.map(function(point) { return point.y; }).sort(function(a, b) { return a - b; });
        var low = values[Math.floor(values.length * 0.02)];
        var high = values[Math.floor(values.length * 0.98)];
        var yMin = Math.min(0, low);
        var yMax = Math.max(0, high);
        if (Math.abs(yMax - yMin) < 1e-9) {
          yMin -= 1;
          yMax += 1;
        } else {
          var padding = (yMax - yMin) * 0.1;
          yMin -= padding;
          yMax += padding;
        }

        var ySpan = yMax - yMin;
        var xStep = niceStep(xMax - xMin);
        var yStep = niceStep(ySpan);
        var analyzed = computeSegmentsAndAsymptotes(tree, samples, xMin, xMax, size.width, ySpan);
        var palette = readPalette();

        lastGoodTree = tree;
        lastGoodSource = source;
        lastPlot = {
          tree: tree,
          source: source,
          width: size.width,
          height: size.height,
          scale: size.scale,
          xMin: xMin,
          xMax: xMax,
          yMin: yMin,
          yMax: yMax,
          xStep: xStep,
          yStep: yStep,
          segments: analyzed.segments,
          asymptotes: analyzed.asymptotes,
          palette: palette
        };

        drawGrid(size.context, size.width, size.height, xMin, xMax, yMin, yMax, xStep, yStep, palette);

        var xToPixel = function(value) { return (value - xMin) / (xMax - xMin) * size.width; };
        var yToPixel = function(value) { return size.height - (value - yMin) / (yMax - yMin) * size.height; };

        if (analyzed.asymptotes.length) {
          size.context.save();
          size.context.strokeStyle = palette.muted;
          size.context.globalAlpha = 0.55;
          size.context.lineWidth = 1;
          size.context.setLineDash([5, 5]);
          analyzed.asymptotes.forEach(function(ax) {
            var px = xToPixel(ax);
            size.context.beginPath();
            size.context.moveTo(px, 0);
            size.context.lineTo(px, size.height);
            size.context.stroke();
          });
          size.context.restore();
        }

        size.context.strokeStyle = palette.accent;
        size.context.lineWidth = 2;
        size.context.lineJoin = "round";
        size.context.lineCap = "round";
        analyzed.segments.forEach(function(segment) {
          if (segment.length < 2) return;
          size.context.beginPath();
          var started = false;
          for (var i = 0; i < segment.length; i += 1) {
            var point = segment[i];
            if (point.y < yMin - ySpan * 2 || point.y > yMax + ySpan * 2) {
              started = false;
              continue;
            }
            var px = xToPixel(point.x);
            var py = yToPixel(point.y);
            if (!started) {
              size.context.moveTo(px, py);
              started = true;
            } else {
              size.context.lineTo(px, py);
            }
          }
          size.context.stroke();
        });

        drawCrosshair();
        syncSliderFromSpan();
        var rangeLabel = view.custom
          ? "[" + formatNumber(xMin) + ", " + formatNumber(xMax) + "]"
          : "[−" + formatNumber((xMax - xMin) / 2) + ", " + formatNumber((xMax - xMin) / 2) + "]";
        var asymptoteNote = analyzed.asymptotes.length
          ? " · " + analyzed.asymptotes.length + " discontinuit" + (analyzed.asymptotes.length === 1 ? "y" : "ies")
          : "";
        setStatus("Drawn successfully.", "ready");
        summary.textContent = "y = " + source + " on " + rangeLabel + asymptoteNote;
      } catch (error) {
        lastPlot = null;
        hover = null;
        var sizeOnError = canvasSize();
        sizeOnError.context.clearRect(0, 0, sizeOnError.width, sizeOnError.height);
        setStatus(error && error.message ? error.message : "Unable to parse this expression.", "error");
        summary.textContent = "The plot is unavailable until the expression is valid.";
      }
    }

    function drawCrosshair() {
      if (!lastPlot) return;
      var plot = lastPlot;
      var size = canvasSize();
      drawGrid(size.context, size.width, size.height, plot.xMin, plot.xMax, plot.yMin, plot.yMax, plot.xStep, plot.yStep, plot.palette);

      var xToPixel = function(value) { return (value - plot.xMin) / (plot.xMax - plot.xMin) * size.width; };
      var yToPixel = function(value) { return size.height - (value - plot.yMin) / (plot.yMax - plot.yMin) * size.height; };
      var ySpan = plot.yMax - plot.yMin;

      if (plot.asymptotes.length) {
        size.context.save();
        size.context.strokeStyle = plot.palette.muted;
        size.context.globalAlpha = 0.55;
        size.context.lineWidth = 1;
        size.context.setLineDash([5, 5]);
        plot.asymptotes.forEach(function(ax) {
          var px = xToPixel(ax);
          size.context.beginPath();
          size.context.moveTo(px, 0);
          size.context.lineTo(px, size.height);
          size.context.stroke();
        });
        size.context.restore();
      }

      size.context.strokeStyle = plot.palette.accent;
      size.context.lineWidth = 2;
      size.context.lineJoin = "round";
      size.context.lineCap = "round";
      plot.segments.forEach(function(segment) {
        if (segment.length < 2) return;
        size.context.beginPath();
        var started = false;
        for (var i = 0; i < segment.length; i += 1) {
          var point = segment[i];
          if (point.y < plot.yMin - ySpan * 2 || point.y > plot.yMax + ySpan * 2) {
            started = false;
            continue;
          }
          var px = xToPixel(point.x);
          var py = yToPixel(point.y);
          if (!started) {
            size.context.moveTo(px, py);
            started = true;
          } else {
            size.context.lineTo(px, py);
          }
        }
        size.context.stroke();
      });

      if (!hover || !plot.tree) return;
      var cx = xToPixel(hover.x);
      var yVal = evaluate(plot.tree, hover.x);
      var onCurve = Number.isFinite(yVal) && yVal >= plot.yMin && yVal <= plot.yMax;
      var cy = onCurve ? yToPixel(yVal) : hover.py;

      size.context.save();
      size.context.strokeStyle = plot.palette.muted;
      size.context.lineWidth = 1;
      size.context.setLineDash([4, 4]);
      size.context.beginPath();
      size.context.moveTo(cx, 0);
      size.context.lineTo(cx, size.height);
      if (onCurve) {
        size.context.moveTo(0, cy);
        size.context.lineTo(size.width, cy);
      }
      size.context.stroke();
      size.context.restore();

      if (onCurve) {
        size.context.save();
        size.context.fillStyle = plot.palette.accent;
        size.context.strokeStyle = plot.palette.panel;
        size.context.lineWidth = 2;
        size.context.beginPath();
        size.context.arc(cx, cy, 4.5, 0, Math.PI * 2);
        size.context.fill();
        size.context.stroke();
        size.context.restore();
      }

      var label = "x = " + formatNumber(hover.x) + (onCurve ? ", y = " + formatNumber(yVal) : ", y = undefined");
      size.context.save();
      size.context.font = "11px ui-monospace, SFMono-Regular, Consolas, monospace";
      var textWidth = size.context.measureText(label).width;
      var padX = 7;
      var boxW = textWidth + padX * 2;
      var boxH = 22;
      var boxX = cx + 10;
      if (boxX + boxW > size.width - 6) boxX = cx - boxW - 10;
      var boxY = onCurve ? (cy - boxH - 10 > 6 ? cy - boxH - 10 : cy + 10) : 10;
      if (boxY + boxH > size.height - 6) boxY = size.height - boxH - 6;

      size.context.fillStyle = plot.palette.panel;
      size.context.strokeStyle = plot.palette.line;
      size.context.lineWidth = 1;
      size.context.beginPath();
      size.context.rect(boxX, boxY, boxW, boxH);
      size.context.fill();
      size.context.stroke();

      size.context.fillStyle = plot.palette.muted;
      size.context.fillText(label, boxX + padX, boxY + 15);
      size.context.restore();
    }

    function zoomAt(factor, anchorX) {
      var xMin = view.xMin;
      var xMax = view.xMax;
      var span = xMax - xMin;
      var nextSpan = Math.max(0.2, Math.min(200, span * factor));
      var ratio = (anchorX - xMin) / span;
      view.xMin = anchorX - ratio * nextSpan;
      view.xMax = view.xMin + nextSpan;
      view.custom = Math.abs((view.xMin + view.xMax) * 0.5) > 1e-6;
      renderPlot();
    }

    function triggerDownload(blob, filename) {
      var url = URL.createObjectURL(blob);
      var link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(function() { URL.revokeObjectURL(url); }, 0);
    }

    function exportBaseName() {
      var slug = (lastPlot ? lastPlot.source : input.value.trim() || "plot")
        .replace(/[^A-Za-z0-9._-]+/g, "_")
        .replace(/^_+|_+$/g, "")
        .slice(0, 40) || "plot";
      return "zdd-plot-" + slug;
    }

    function exportPng() {
      if (!lastPlot) return;
      var previousHover = hover;
      hover = null;
      drawCrosshair();
      if (canvas.toBlob) {
        canvas.toBlob(function(blob) {
          if (blob) triggerDownload(blob, exportBaseName() + ".png");
        }, "image/png");
      } else {
        var dataUrl = canvas.toDataURL("image/png");
        var link = document.createElement("a");
        link.href = dataUrl;
        link.download = exportBaseName() + ".png";
        link.click();
      }
      hover = previousHover;
      if (hover) drawCrosshair();
    }

    function exportSvg() {
      if (!lastPlot) return;
      var markup = buildSvgMarkup(
        lastPlot.width,
        lastPlot.height,
        lastPlot.source,
        lastPlot.xMin,
        lastPlot.xMax,
        lastPlot.yMin,
        lastPlot.yMax,
        lastPlot.xStep,
        lastPlot.yStep,
        lastPlot.segments,
        lastPlot.asymptotes,
        lastPlot.palette
      );
      var blob = new Blob([markup], {type: "image/svg+xml;charset=utf-8"});
      triggerDownload(blob, exportBaseName() + ".svg");
    }

    if (controlRow && !root.querySelector("[data-plot-zoom-in]")) {
      var zoomOutBtn = document.createElement("button");
      zoomOutBtn.type = "button";
      zoomOutBtn.className = "zdd-lab-button";
      zoomOutBtn.setAttribute("data-plot-zoom-out", "");
      zoomOutBtn.textContent = "−";
      zoomOutBtn.title = "Zoom out";
      zoomOutBtn.setAttribute("aria-label", "Zoom out");

      var zoomInBtn = document.createElement("button");
      zoomInBtn.type = "button";
      zoomInBtn.className = "zdd-lab-button";
      zoomInBtn.setAttribute("data-plot-zoom-in", "");
      zoomInBtn.textContent = "+";
      zoomInBtn.title = "Zoom in";
      zoomInBtn.setAttribute("aria-label", "Zoom in");

      var svgBtn = document.createElement("button");
      svgBtn.type = "button";
      svgBtn.className = "zdd-lab-button";
      svgBtn.setAttribute("data-plot-export-svg", "");
      svgBtn.textContent = "SVG";
      svgBtn.title = "Export vector SVG";

      var pngBtn = document.createElement("button");
      pngBtn.type = "button";
      pngBtn.className = "zdd-lab-button";
      pngBtn.setAttribute("data-plot-export-png", "");
      pngBtn.textContent = "PNG";
      pngBtn.title = "Export PNG image";

      controlRow.appendChild(zoomOutBtn);
      controlRow.appendChild(zoomInBtn);
      controlRow.appendChild(svgBtn);
      controlRow.appendChild(pngBtn);

      zoomInBtn.addEventListener("click", function() {
        zoomAt(0.75, (view.xMin + view.xMax) * 0.5);
      });
      zoomOutBtn.addEventListener("click", function() {
        zoomAt(1 / 0.75, (view.xMin + view.xMax) * 0.5);
      });
      svgBtn.addEventListener("click", exportSvg);
      pngBtn.addEventListener("click", exportPng);
    }

    if (readout && !root.querySelector("[data-plot-coords]")) {
      var hint = readout.lastElementChild;
      if (hint && hint.tagName === "SPAN") {
        hint.textContent = "Drag to pan · Wheel to zoom · Hover for coordinates";
      }
      var coordSpan = document.createElement("span");
      coordSpan.setAttribute("data-plot-coords", "");
      coordSpan.textContent = "Hover canvas for (x, y)";
      readout.insertBefore(coordSpan, readout.firstChild);
    }

    var coordOutput = root.querySelector("[data-plot-coords]");

    function pointFromEvent(event) {
      var rect = canvas.getBoundingClientRect();
      var px = event.clientX - rect.left;
      var py = event.clientY - rect.top;
      var xMin = view.xMin;
      var xMax = view.xMax;
      var x = xMin + (px / Math.max(1, rect.width)) * (xMax - xMin);
      return {px: px, py: py, x: x};
    }

    canvas.style.cursor = "crosshair";
    canvas.style.touchAction = "none";

    canvas.addEventListener("pointerdown", function(event) {
      if (event.button !== 0 && event.pointerType === "mouse") return;
      activePointers[event.pointerId] = {x: event.clientX, y: event.clientY};
      if (canvas.setPointerCapture) {
        try { canvas.setPointerCapture(event.pointerId); } catch (error) {}
      }
      var ids = Object.keys(activePointers);
      if (ids.length === 2) {
        var a = activePointers[ids[0]];
        var b = activePointers[ids[1]];
        var dist = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        var midClientX = (a.x + b.x) * 0.5;
        var rect = canvas.getBoundingClientRect();
        var anchorX = view.xMin + ((midClientX - rect.left) / Math.max(1, rect.width)) * (view.xMax - view.xMin);
        pinchStart = {dist: dist, anchorX: anchorX, xMin: view.xMin, xMax: view.xMax};
        drag = null;
      } else if (ids.length === 1) {
        drag = {startX: event.clientX, xMin: view.xMin, xMax: view.xMax, moved: false};
        canvas.style.cursor = "grabbing";
      }
    });

    canvas.addEventListener("pointermove", function(event) {
      if (activePointers[event.pointerId]) {
        activePointers[event.pointerId] = {x: event.clientX, y: event.clientY};
      }
      var ids = Object.keys(activePointers);
      if (ids.length === 2 && pinchStart) {
        var a = activePointers[ids[0]];
        var b = activePointers[ids[1]];
        var dist = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        var scale = pinchStart.dist / dist;
        var origSpan = pinchStart.xMax - pinchStart.xMin;
        var nextSpan = Math.max(0.2, Math.min(200, origSpan * scale));
        var ratio = (pinchStart.anchorX - pinchStart.xMin) / origSpan;
        view.xMin = pinchStart.anchorX - ratio * nextSpan;
        view.xMax = view.xMin + nextSpan;
        view.custom = Math.abs((view.xMin + view.xMax) * 0.5) > 1e-6;
        renderPlot();
        return;
      }
      if (drag) {
        var dxPx = event.clientX - drag.startX;
        if (Math.abs(dxPx) > 3) drag.moved = true;
        if (drag.moved) {
          var rect = canvas.getBoundingClientRect();
          var span = drag.xMax - drag.xMin;
          var dx = -(dxPx / Math.max(1, rect.width)) * span;
          view.xMin = drag.xMin + dx;
          view.xMax = drag.xMax + dx;
          view.custom = true;
          renderPlot();
          return;
        }
      }
      if (!lastPlot) return;
      var pt = pointFromEvent(event);
      hover = pt;
      drawCrosshair();
      if (coordOutput) {
        var yVal = evaluate(lastPlot.tree, pt.x);
        coordOutput.textContent = "x = " + formatNumber(pt.x) + ", y = " + (Number.isFinite(yVal) ? formatNumber(yVal) : "undefined");
      }
    });

    function endPointer(event) {
      delete activePointers[event.pointerId];
      if (Object.keys(activePointers).length < 2) pinchStart = null;
      if (!Object.keys(activePointers).length) {
        drag = null;
        canvas.style.cursor = "crosshair";
      }
    }

    canvas.addEventListener("pointerup", endPointer);
    canvas.addEventListener("pointercancel", endPointer);
    canvas.addEventListener("pointerleave", function() {
      if (drag) return;
      hover = null;
      if (coordOutput) coordOutput.textContent = "Hover canvas for (x, y)";
      if (lastPlot) drawCrosshair();
    });

    canvas.addEventListener("wheel", function(event) {
      if (!lastPlot) return;
      event.preventDefault();
      var pt = pointFromEvent(event);
      var factor = event.deltaY > 0 ? 1.18 : 1 / 1.18;
      zoomAt(factor, pt.x);
    }, {passive: false});

    form.addEventListener("submit", function(event) {
      event.preventDefault();
      renderPlot();
    });

    rangeInput.addEventListener("input", function() {
      setSymmetricRange(Number(rangeInput.value) || 10);
      renderPlot();
    });

    resetButton.addEventListener("click", function() {
      input.value = DEFAULT_EXPRESSION;
      setSymmetricRange(10);
      renderPlot();
      input.focus();
    });

    root.querySelectorAll("[data-expression]").forEach(function(button) {
      button.addEventListener("click", function() {
        input.value = button.getAttribute("data-expression") || DEFAULT_EXPRESSION;
        setSymmetricRange(Number(rangeInput.value) || 10);
        renderPlot();
        input.focus();
      });
    });

    window.addEventListener("resize", function() {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(renderPlot, 100);
    });

    if (typeof MutationObserver === "function" && document.body) {
      var themeObserver = new MutationObserver(function() {
        renderPlot();
      });
      themeObserver.observe(document.body, {
        attributes: true,
        attributeFilter: ["data-md-color-scheme"]
      });
    }

    var expressionFromUrl = new URLSearchParams(window.location.search).get("expression");
    if (expressionFromUrl) input.value = expressionFromUrl;
    setSymmetricRange(Number(rangeInput.value) || 10);
    renderPlot();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
