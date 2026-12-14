(function () {
  "use strict";

  const el = id => document.querySelector(".tree-vs-figure #" + id);

  function path(count, x, y) {
    let d = "";
    for (let i = 0; i <= count; i++) {
      const t = i / count;
      d += (i ? "L" : "M") + x(t).toFixed(3) + " " + y(t).toFixed(3);
    }
    return d;
  }

  function stepCurve() {
    const n = Number(el("nstep").value);
    const residual = s => Math.sqrt(n + s) - (1 - s) * Math.sqrt(n) - s * Math.sqrt(n + 1);
    const midpoint = residual(0.5);
    const c = -8 * midpoint;
    const correction = s => n === 0 ? residual(s) : c * 0.5 * s * (s - 1);
    const max = 1.13 * (n === 0 ? 0.25 : midpoint);
    const y = v => 208 - v / max * 178;
    // Sample more densely near s = 0 to resolve the first step's square root.
    const curve = f => path(600, t => 90 + 664 * t * t, t => y(f(t * t)));
    el("exact").setAttribute("d", curve(residual));
    el("interp").setAttribute("d", curve(correction));
    el("midmark").setAttribute("cy", y(midpoint));
    el("rmax").textContent = Number(max.toPrecision(3));
    el("rhalf").textContent = Number((max / 2).toPrecision(3));
    el("nout").textContent = `第 ${n + 1} 步　n = ${n}`;
    el("nstep").setAttribute("aria-valuetext", el("nout").textContent);
    el("timeout").textContent = n === 0
      ? "首步直接保留 √s − s，实线与虚线重合。"
      : `中点偏差 ${midpoint.toPrecision(5)}，乘以 −8 得曲率系数 ${c.toPrecision(5)}。`
        + `在 s = 0.25 处，两条曲线的差为 ${(residual(0.25) - correction(0.25)).toExponential(3)}。`;
  }

  function erfc(z) {
    const t = 1 / (1 + 0.5 * z);
    const poly = t * (1.00002368 + t * (0.37409196 + t * (0.09678418 +
      t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 +
      t * (1.48851587 + t * (-0.82215223 + t * 0.17087277))))))));
    return Math.min(1, t * Math.exp(-z * z - 1.26551223 + poly));
  }

  function layerProfile() {
    const h = 10 ** Number(el("lag").value);
    const sigma = Math.sqrt(4 * h);
    const cutoff = 6.8 * sigma;
    const max = 0.0025 * 2 ** Math.ceil(Math.log2(1.04 * cutoff / 0.0025));
    const x = t => 62 + 686 * t;
    const line = path(350, x, t => 184 - 160 * erfc(t * max / sigma));
    el("layerline").setAttribute("d", line);
    el("layerfill").setAttribute("d", line + "L748 184H62Z");
    el("layermark").setAttribute("d", `M${x(cutoff / max)} 24V184`);
    el("layeraxis").innerHTML = Array.from({ length: 5 }, (_, i) =>
      `<text x="${x(i / 4)}" y="207">${Number((max * i / 4).toPrecision(4))}</text>`
    ).join("");
    el("lagout").textContent = h.toExponential(2);
    el("lag").setAttribute("aria-valuetext", el("lagout").textContent);
    el("layerout").textContent = `σ = ${sigma.toPrecision(4)}，截断距离 = ${cutoff.toPrecision(4)}，`
      + `为板间距的 ${(100 * cutoff).toPrecision(3)}%。`;
  }

  function timeline() {
    let grid = "";
    for (let step = 1; step <= 12; step++) {
      const x = 110 + 52 * step;
      grid += `<text font-size="16" y="49" text-anchor="middle" x="${x}">${step}</text>`;
      const active = [true, step <= 2, (step - 1) % 4 === 0];
      active.forEach((on, row) => {
        const fill = on ? "var(--ed-ink)" : "var(--ed-rule)";
        grid += `<rect width="42" height="28" x="${x - 21}" y="${72 + 40 * row}" fill="${fill}"/>`;
      });
    }
    el("stepgrid").innerHTML = grid;
  }

  el("nstep").addEventListener("input", stepCurve);
  el("lag").addEventListener("input", layerProfile);
  stepCurve();
  layerProfile();
  timeline();
})();
