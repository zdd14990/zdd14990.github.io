---
title: Fourier Series Visualizer
description: Explore how Fourier partial sums approximate a square wave.
zdd_assets:
  - interactive-widgets
hide:
  - navigation
  - toc
---

<nav class="zdd-lab-crumb" aria-label="Breadcrumb"><a href="../">Lab</a><span class="zdd-lab-crumb-sep" aria-hidden="true">/</span><span aria-current="page">Fourier Series Visualizer</span></nav>

# Fourier Series Visualizer

A square wave is discontinuous, but a sum of smooth sine waves can approach it. Increase the number of odd harmonics to see the partial sum sharpen—and the Gibbs overshoot remain near each jump.

<div data-zdd-widget="fourier-series"></div>

This page also exercises the reusable article-widget layer. In any Markdown page, the visualizer is mounted from the same short marker:

```html
<div data-zdd-widget="fourier-series"></div>
```
