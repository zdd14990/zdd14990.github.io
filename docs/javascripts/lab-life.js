(function() {
  "use strict";

  var COLUMNS = 40;
  var ROWS = 24;

  function indexOfCell(column, row) {
    return row * COLUMNS + column;
  }

  function boardFromCoords(coords, offsetCol, offsetRow) {
    var board = new Uint8Array(COLUMNS * ROWS);
    var dx = offsetCol || 0;
    var dy = offsetRow || 0;
    coords.forEach(function(cell) {
      var c = cell[0] + dx;
      var r = cell[1] + dy;
      if (c >= 0 && c < COLUMNS && r >= 0 && r < ROWS) {
        board[indexOfCell(c, r)] = 1;
      }
    });
    return board;
  }

  function centeredOffset(width, height) {
    return [Math.floor((COLUMNS - width) / 2), Math.floor((ROWS - height) / 2)];
  }

  function initialBoard() {
    var board = new Uint8Array(COLUMNS * ROWS);
    var patterns = [
      [[6, 7], [7, 8], [8, 6], [8, 7], [8, 8]],
      [[24, 10], [25, 10], [26, 10], [26, 9], [25, 8]]
    ];
    patterns.forEach(function(pattern) {
      pattern.forEach(function(cell) {
        board[indexOfCell(cell[0], cell[1])] = 1;
      });
    });
    return board;
  }

  var PRESETS = {
    glider: {
      label: "Glider",
      build: function() {
        var offset = centeredOffset(3, 3);
        return boardFromCoords([[1, 0], [2, 1], [0, 2], [1, 2], [2, 2]], offset[0], offset[1]);
      }
    },
    pulsar: {
      label: "Pulsar",
      build: function() {
        var coords = [];
        [0, 5, 7, 12].forEach(function(r) {
          [2, 3, 4, 8, 9, 10].forEach(function(c) { coords.push([c, r]); });
        });
        [0, 5, 7, 12].forEach(function(c) {
          [2, 3, 4, 8, 9, 10].forEach(function(r) { coords.push([c, r]); });
        });
        var offset = centeredOffset(13, 13);
        return boardFromCoords(coords, offset[0], offset[1]);
      }
    },
    "gosper-gun": {
      label: "Gosper Gun",
      build: function() {
        var coords = [
          [24, 0],
          [22, 1], [24, 1],
          [12, 2], [13, 2], [20, 2], [21, 2], [34, 2], [35, 2],
          [11, 3], [15, 3], [20, 3], [21, 3], [34, 3], [35, 3],
          [0, 4], [1, 4], [10, 4], [16, 4], [20, 4], [21, 4],
          [0, 5], [1, 5], [10, 5], [14, 5], [16, 5], [17, 5], [22, 5], [24, 5],
          [10, 6], [16, 6], [24, 6],
          [11, 7], [15, 7],
          [12, 8], [13, 8]
        ];
        return boardFromCoords(coords, 2, 2);
      }
    },
    "r-pentomino": {
      label: "R-Pentomino",
      build: function() {
        var offset = centeredOffset(3, 3);
        return boardFromCoords([[1, 0], [2, 0], [0, 1], [1, 1], [1, 2]], offset[0], offset[1]);
      }
    },
    lwss: {
      label: "LWSS",
      build: function() {
        var offset = centeredOffset(5, 4);
        return boardFromCoords([[1, 0], [4, 0], [0, 1], [0, 2], [4, 2], [0, 3], [1, 3], [2, 3], [3, 3]], offset[0], offset[1]);
      }
    }
  };

  function rasterLine(c0, r0, c1, r1, visit) {
    var dc = Math.abs(c1 - c0);
    var dr = Math.abs(r1 - r0);
    var sc = c0 < c1 ? 1 : -1;
    var sr = r0 < r1 ? 1 : -1;
    var err = dc - dr;
    var c = c0;
    var r = r0;
    while (true) {
      visit(c, r);
      if (c === c1 && r === r1) break;
      var e2 = err * 2;
      if (e2 > -dr) {
        err -= dr;
        c += sc;
      }
      if (e2 < dc) {
        err += dc;
        r += sr;
      }
    }
  }

  function init() {
    var root = document.getElementById("zdd-game-of-life");
    if (!root || root.dataset.zddReady === "1") return;
    root.dataset.zddReady = "1";

    var canvas = root.querySelector("[data-life-canvas]");
    var stage = canvas.parentElement;
    var toggleButton = root.querySelector("[data-life-toggle]");
    var stepButton = root.querySelector("[data-life-step]");
    var clearButton = root.querySelector("[data-life-clear]");
    var randomButton = root.querySelector("[data-life-random]");
    var resetButton = root.querySelector("[data-life-reset]");
    var speedInput = root.querySelector("#zdd-life-speed");
    var speedOutput = root.querySelector("[data-life-speed-output]");
    var generationOutput = root.querySelector("[data-life-generation]");
    var populationOutput = root.querySelector("[data-life-population]");
    var board = initialBoard();
    var generation = 0;
    var timer = 0;
    var cursor = {column: 6, row: 7};
    var metrics = {width: 0, height: 0, scale: 0};
    var drawGesture = null;

    if (!root.querySelector("[data-life-presets]")) {
      var presetBar = document.createElement("div");
      presetBar.className = "zdd-lab-examples";
      presetBar.setAttribute("data-life-presets", "");
      presetBar.setAttribute("aria-label", "Classic patterns");
      Object.keys(PRESETS).forEach(function(key) {
        var button = document.createElement("button");
        button.type = "button";
        button.className = "zdd-lab-example";
        button.setAttribute("data-life-preset", key);
        button.textContent = PRESETS[key].label;
        presetBar.appendChild(button);
      });
      var controlRow = root.querySelector(".zdd-control-row");
      if (controlRow && controlRow.nextSibling) root.insertBefore(presetBar, controlRow.nextSibling);
      else if (controlRow) root.appendChild(presetBar);
    }

    function population() {
      return board.reduce(function(total, cell) { return total + cell; }, 0);
    }

    function updateReadout() {
      generationOutput.textContent = "Generation " + generation;
      populationOutput.textContent = "Population " + population();
      speedOutput.value = speedInput.value + " fps";
    }

    function ensureCanvasSize(force) {
      var width = Math.max(288, Math.round(stage.clientWidth));
      var height = Math.round(width * ROWS / COLUMNS);
      var scale = Math.min(2, window.devicePixelRatio || 1);
      if (force || width !== metrics.width || height !== metrics.height || scale !== metrics.scale) {
        canvas.width = Math.round(width * scale);
        canvas.height = Math.round(height * scale);
        canvas.style.height = height + "px";
        metrics = {width: width, height: height, scale: scale};
      }
      var context = canvas.getContext("2d");
      context.setTransform(scale, 0, 0, scale, 0, 0);
      return {context: context, width: width, height: height};
    }

    function draw() {
      var size = ensureCanvasSize(false);
      var styles = getComputedStyle(document.body);
      var panel = styles.getPropertyValue("--zdd-playground-panel").trim() || "#f7fcff";
      var line = styles.getPropertyValue("--zdd-playground-line").trim() || "rgba(94, 159, 199, .42)";
      var accent = styles.getPropertyValue("--zdd-playground-accent").trim() || "#2e7491";
      var columnWidth = size.width / COLUMNS;
      var rowHeight = size.height / ROWS;

      size.context.fillStyle = panel;
      size.context.fillRect(0, 0, size.width, size.height);
      size.context.strokeStyle = line;
      size.context.lineWidth = 0.65;
      for (var column = 1; column < COLUMNS; column += 1) {
        var x = Math.round(column * columnWidth) + 0.5;
        size.context.beginPath();
        size.context.moveTo(x, 0);
        size.context.lineTo(x, size.height);
        size.context.stroke();
      }
      for (var row = 1; row < ROWS; row += 1) {
        var y = Math.round(row * rowHeight) + 0.5;
        size.context.beginPath();
        size.context.moveTo(0, y);
        size.context.lineTo(size.width, y);
        size.context.stroke();
      }

      size.context.fillStyle = accent;
      board.forEach(function(cell, cellIndex) {
        if (!cell) return;
        var cellColumn = cellIndex % COLUMNS;
        var cellRow = Math.floor(cellIndex / COLUMNS);
        size.context.fillRect(
          cellColumn * columnWidth + 1,
          cellRow * rowHeight + 1,
          Math.max(1, columnWidth - 1.5),
          Math.max(1, rowHeight - 1.5)
        );
      });

      if (document.activeElement === canvas) {
        size.context.strokeStyle = accent;
        size.context.lineWidth = 2;
        size.context.strokeRect(
          cursor.column * columnWidth + 1,
          cursor.row * rowHeight + 1,
          Math.max(2, columnWidth - 2),
          Math.max(2, rowHeight - 2)
        );
      }
      updateReadout();
    }

    function nextBoard() {
      var next = new Uint8Array(board.length);
      for (var row = 0; row < ROWS; row += 1) {
        for (var column = 0; column < COLUMNS; column += 1) {
          var neighbors = 0;
          for (var rowOffset = -1; rowOffset <= 1; rowOffset += 1) {
            for (var columnOffset = -1; columnOffset <= 1; columnOffset += 1) {
              if (rowOffset === 0 && columnOffset === 0) continue;
              var neighborRow = row + rowOffset;
              var neighborColumn = column + columnOffset;
              if (neighborRow < 0 || neighborRow >= ROWS || neighborColumn < 0 || neighborColumn >= COLUMNS) continue;
              neighbors += board[indexOfCell(neighborColumn, neighborRow)];
            }
          }
          var alive = board[indexOfCell(column, row)] === 1;
          next[indexOfCell(column, row)] = neighbors === 3 || (alive && neighbors === 2) ? 1 : 0;
        }
      }
      board = next;
      generation += 1;
      draw();
    }

    function stop() {
      if (timer) window.clearInterval(timer);
      timer = 0;
      toggleButton.textContent = "Start";
      toggleButton.setAttribute("aria-pressed", "false");
    }

    function start() {
      stop();
      var framesPerSecond = Number(speedInput.value) || 5;
      timer = window.setInterval(nextBoard, Math.round(1000 / framesPerSecond));
      toggleButton.textContent = "Pause";
      toggleButton.setAttribute("aria-pressed", "true");
    }

    function toggleCell(column, row) {
      if (column < 0 || column >= COLUMNS || row < 0 || row >= ROWS) return;
      var cellIndex = indexOfCell(column, row);
      board[cellIndex] = board[cellIndex] ? 0 : 1;
      draw();
    }

    function setCell(column, row, value) {
      if (column < 0 || column >= COLUMNS || row < 0 || row >= ROWS) return;
      var cellIndex = indexOfCell(column, row);
      if (board[cellIndex] !== value) {
        board[cellIndex] = value;
      }
    }

    function cellFromPointer(event) {
      var bounds = canvas.getBoundingClientRect();
      var column = Math.max(0, Math.min(COLUMNS - 1, Math.floor((event.clientX - bounds.left) / Math.max(1, bounds.width) * COLUMNS)));
      var row = Math.max(0, Math.min(ROWS - 1, Math.floor((event.clientY - bounds.top) / Math.max(1, bounds.height) * ROWS)));
      return {column: column, row: row};
    }

    toggleButton.addEventListener("click", function() {
      if (timer) stop();
      else start();
    });
    stepButton.addEventListener("click", function() {
      stop();
      nextBoard();
    });
    clearButton.addEventListener("click", function() {
      stop();
      board = new Uint8Array(COLUMNS * ROWS);
      generation = 0;
      draw();
    });
    randomButton.addEventListener("click", function() {
      stop();
      board = new Uint8Array(COLUMNS * ROWS);
      board.forEach(function(_, cellIndex) {
        board[cellIndex] = Math.random() < 0.23 ? 1 : 0;
      });
      generation = 0;
      draw();
    });
    resetButton.addEventListener("click", function() {
      stop();
      board = initialBoard();
      generation = 0;
      draw();
    });
    speedInput.addEventListener("input", function() {
      updateReadout();
      if (timer) start();
    });

    root.querySelectorAll("[data-life-preset]").forEach(function(button) {
      button.addEventListener("click", function() {
        var key = button.getAttribute("data-life-preset");
        var preset = PRESETS[key];
        if (!preset) return;
        stop();
        board = preset.build();
        generation = 0;
        draw();
      });
    });

    canvas.style.touchAction = "none";

    canvas.addEventListener("pointerdown", function(event) {
      if (event.button !== 0 && event.pointerType === "mouse") return;
      event.preventDefault();
      var cell = cellFromPointer(event);
      cursor.column = cell.column;
      cursor.row = cell.row;
      var nextValue = board[indexOfCell(cell.column, cell.row)] ? 0 : 1;
      drawGesture = {pointerId: event.pointerId, column: cell.column, row: cell.row, value: nextValue};
      if (canvas.setPointerCapture) {
        try { canvas.setPointerCapture(event.pointerId); } catch (error) {}
      }
      setCell(cell.column, cell.row, nextValue);
      canvas.focus({preventScroll: true});
      draw();
    });

    canvas.addEventListener("pointermove", function(event) {
      if (!drawGesture || event.pointerId !== drawGesture.pointerId) return;
      event.preventDefault();
      var cell = cellFromPointer(event);
      if (cell.column === drawGesture.column && cell.row === drawGesture.row) return;
      rasterLine(drawGesture.column, drawGesture.row, cell.column, cell.row, function(c, r) {
        setCell(c, r, drawGesture.value);
      });
      drawGesture.column = cell.column;
      drawGesture.row = cell.row;
      cursor.column = cell.column;
      cursor.row = cell.row;
      draw();
    });

    function endDrawGesture(event) {
      if (!drawGesture || event.pointerId !== drawGesture.pointerId) return;
      drawGesture = null;
    }

    canvas.addEventListener("pointerup", endDrawGesture);
    canvas.addEventListener("pointercancel", endDrawGesture);

    canvas.addEventListener("keydown", function(event) {
      if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", " ", "Enter"].indexOf(event.key) < 0) return;
      event.preventDefault();
      if (event.key === "ArrowLeft") cursor.column = Math.max(0, cursor.column - 1);
      else if (event.key === "ArrowRight") cursor.column = Math.min(COLUMNS - 1, cursor.column + 1);
      else if (event.key === "ArrowUp") cursor.row = Math.max(0, cursor.row - 1);
      else if (event.key === "ArrowDown") cursor.row = Math.min(ROWS - 1, cursor.row + 1);
      else toggleCell(cursor.column, cursor.row);
      draw();
    });
    canvas.addEventListener("focus", draw);
    canvas.addEventListener("blur", draw);
    window.addEventListener("resize", draw);

    if (typeof MutationObserver === "function" && document.body) {
      var themeObserver = new MutationObserver(function() {
        draw();
      });
      themeObserver.observe(document.body, {
        attributes: true,
        attributeFilter: ["data-md-color-scheme"]
      });
    }

    window.addEventListener("pagehide", stop);
    window.addEventListener("pageshow", function(event) {
      if (event.persisted) {
        stop();
      }
      ensureCanvasSize(false);
      draw();
    });

    ensureCanvasSize(true);
    draw();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
