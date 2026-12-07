---
title: "通道受迫与半线性热传导方程的裁剪镜像快速高斯变换及近壁修正"
title_en: "Target-Clipped Method-of-Images Fast Gauss Transform and Near-Wall Boundary-Layer Correction for Forced and Semilinear Channel Heat Equations"
date: 2026-12-06
render_macros: false
description: "无需椭圆/FMM 求解的通道受迫与半线性热方程高阶时间推进：分析固壁偶次法向导数跳变引起的降阶机理，给出基于重复积分互补误差函数的一维闭式近壁短时修正与时间半离散误差证明，并在 Fisher–KPP 方程上恢复完整四阶精度。"
standfirst_zh: "基于单次裁剪镜像 FGT 与左端线性合并构造无椭圆求解的通道热方程高阶推进格式；剖析奇反射下固壁偶次法向导数跳变导致的时间求积降阶，利用重复积分互补误差函数导出一维闭式近壁短时修正，在不增加任何二维 FGT 调用的前提下恢复完整设计阶。"
standfirst_en: "Elliptic-solver-free high-order time integration for forced and semilinear 2D channel heat equations via target-clipped MOI-FGT: analyzing order reduction from even wall-normal derivative jumps under odd reflection and restoring full design order via closed-form 1D half-space ierfc deficit corrections with zero extra 2D FGT calls."
category_en: "Applied Mathematics"
bilingual: true
zdd_assets:
  - bilingual
hide:
  - navigation
categories:
  - 应用数学
  - Rayleigh–Bénard
tags:
  - fgt
  - method-of-images
  - heat-equation
  - order-reduction
  - boundary-layer
  - exponential-integrator
---
# 通道受迫与半线性热传导方程的裁剪镜像快速高斯变换算法及近壁边界层修正

<!-- zdd-lang:zh -->

## 1. 问题描述、已有方法对比与通道镜像热半群 {#zh-sec-1}

### 1.1 控制方程与已有方法对比 {#zh-sec-1-1}

考虑二维平行平板通道 $D := [0,1)\times[0,1]$ 上的受迫或半线性热传导初边值问题，水平方向 $x$ 为 $1$-周期边界，上下固壁 $z=0,1$ 为零温（齐次 Dirichlet）边界：

$$
\begin{cases}
\partial_t u(x,z,t) = d\,\Delta u(x,z,t) + f, & (x,z)\in D,\; t\in(0,T], \\[4pt]
u(x+1,z,t) = u(x,z,t), & z\in[0,1],\; t\in[0,T], \\[4pt]
u(x,0,t) = u(x,1,t) = 0, & x\in[0,1),\; t\in[0,T], \\[4pt]
u(x,z,0) = u_0(x,z), & (x,z)\in D.
\end{cases}
$$

其中扩散系数 $d > 0$ 为常数，$\Delta = \partial_{xx} + \partial_{zz}$。源项 $f$ 可以是给定的光滑函数 $f(x,z,t)$，也可以是依赖未知解的非线性项 $f = \mathcal{N}(u, x, z, t)$，例如反应项 $\gamma u(1-u) + g(x,z,t)$。不可压 Rayleigh–Bénard 对流中的温度输运项 $-\boldsymbol{u}\cdot\nabla\theta$ 是后续目标应用，当前代码与实验尚未涉及。

在自适应网格上作抛物型方程的高阶时间推进，常见快速算法主要有三类：

1. **隐式时间离散配合椭圆/修正 Helmholtz 求解**：先用向后差分（BDF）或隐式 Runge–Kutta 把时间导数离散成 $(I - \alpha d\Delta)u_{n+1} = \text{rhs}$，再用自适应快速多极子方法（FMM）或单位分解体积分求解椭圆边值问题，代表工作有 Askham 与 Cerfon [1] 的自适应 FMM Poisson 求解器，以及 Fryklund、Kropinski 与 Tornberg [2] 的复杂域受迫热方程隐显 Runge–Kutta（IMEX-RK）方法。这类路线不直接调热核，每步都要解全局椭圆方程或边界积分方程。
2. **自由空间体积热势 FGT 加边界势修正**：按 Duhamel 公式把单步推进写成高斯热核卷积，用快速高斯变换（FGT）[3, 4] 或盒式自适应树版本（BoxFGT）[5, 6] 在体积网格上显式推进（Greengard 与 Strain [7]、Greengard 与 Lin [8]、Wang 等 [9]）。在有界域上，通常要把单步解拆成自由空间体积热势与齐次边值修正，或先解辅助椭圆方程消掉源项的边界迹。
3. **指数积分器与 Lawson 型积分因子方法**：Cox 与 Matthews [10] 与 Hochbruck 与 Ostermann [11, 12] 发展了指数时间差分及指数多步/Runge–Kutta 方法。Hochbruck–Ostermann 意义下的指数 Adams 方法对源项 $f$ 作时间插值，再用 $\varphi$ 函数精确积分；Lawson 型（积分因子）方法则对半群作用后的整个被积函数作多项式插值。当源项在边界不满足相容条件 $f(\cdot,t)\in\mathcal{D}(A^k)$ 时，两类格式都会降阶。Einkemmer 与 Ostermann [13, 14] 分析了扩散–反应分裂在 Dirichlet 与斜边界条件下的降阶原因，Alonso-Mallo、Cano 与 Reguera [15] 给出了线性初边值问题中 Lawson 方法消除降阶的修正方式，核心做法都是减去消去边界不相容的修正项以恢复设计阶。

本文表 2.1 的多步格式属于 Lawson 型：它在等距历史时刻上对半群作用后的被积函数 $W(s)=H(s)f(t_{n+1}-s)$ 作 Lagrange 插值并积分，而不是先插值 $f$ 再用 $\varphi$ 函数积分（文中沿用代码名 `EAM` 表示这类半群被积函数的 Adams 求积，与 [12] 的指数 Adams 方法不同）。下文第 3 节讨论的降阶，正是 $W(s)$ 在近壁薄层内对 $s$ 失去高阶光滑性所致。本文的近壁修正沿用 [13–15] 减除边界奇异主部的思路，但直接借助半空间 $i^n\operatorname{erfc}$ 闭式核在热核积分内完成：全程不解任何椭圆方程，二维热传播直接复用主时间步已有的 MOI-FGT 调用，修正本身只做一维壁面切片计算。

在平行平板通道内，镜像法（MOI）配合目标裁剪自适应算子 `moi_adaptive:adaptive_heat(..., MOI_CLIP)`，可以把通道热半群 $H(s) := e^{-dsA}$ 化为超胞 $[0,2)^2$ 上的**单次 BoxFGT 调用**。不过一旦源项在固壁上的函数值或偶次法向导数非零，奇反射延拓就会在壁面处产生偶次导数跳变，使高阶时间求积降阶。针对这一问题，本文在不增加任何椭圆/FMM 求解和二维 FGT 调用的前提下给出了一维闭式近壁短时修正，证明了光滑显式源下的时间半离散误差界，并在 Fisher–KPP 反应扩散方程上测试了半线性推进格式（含空间导数的非线性项留待后续工作）。

!!! definition "定义 1.1（带混合边界的负 Laplace 算子 $A$）"
    在 $L^2(D)$ 上定义正定自伴算子 $A := -\Delta_D$，定义域为

    $$
    \mathcal{D}(A) := \Big\{ w \in H^2_{\text{loc}}(\mathbb{R}\times[0,1]) \;\Big|\; w(x+1,z) = w(x,z)\ \text{a.e.},\; w(\cdot,0) = w(\cdot,1) = 0 \Big\}.
    $$

    其标准正交特征基与特征值为

    $$
    \phi_{m_x, m_z}(x,z) = \sqrt{2}\,e^{2\pi i m_x x}\sin(m_z\pi z), \qquad \lambda_{m_x, m_z} = (4m_x^2 + m_z^2)\pi^2 \ge \pi^2 > 0 \qquad (m_x\in\mathbb{Z},\; m_z\in\mathbb{Z}_{\ge 1}).
    $$

    一般光滑源项 $f(\cdot, t) \in C^\infty(\bar D)$ 不要求属于 $\mathcal{D}(A^k)$，允许固壁处 $f\big\rvert_{z=0,1} \neq 0$ 或偶次法向导数 $\partial_z^{2k}f\big\rvert_{z=0,1} \neq 0$。

### 1.2 镜像奇延拓与通道热半群核张量分解 {#zh-sec-1-2}

!!! definition "定义 1.2（奇周期延拓算子 $\mathcal{E}_{\text{odd}}$ 与热半群 $H(s)$）"
    对任意 $\sigma \in L^2(D)$，定义全平面奇周期延拓 $\mathcal{E}_{\text{odd}} : L^2(D) \to L^2_{\text{loc}}(\mathbb{R}^2)$：先在 $\eta \in [-1,1]$ 上取 $(\mathcal{E}_{\text{odd}}\sigma)(y,\eta) := \operatorname{sgn}(\eta)\sigma(y,\lvert\eta\rvert)$（$\eta=0$ 处取 $0$），再沿 $y$ 按周期 $1$、沿 $\eta$ 按周期 $2$ 延拓至 $\mathbb{R}^2$（对应超胞 $\tilde D = [0,2)^2$ 四个象限的周期复制与奇反射）。记一维自由空间高斯核与周期 $L$ 热核分别为

    $$
    G_\delta(\xi) := \frac{1}{\sqrt{\pi\delta}}\,e^{-\xi^2/\delta}, \qquad \Theta_L(\xi;\delta) := \sum_{m\in\mathbb{Z}} G_\delta(\xi - mL).
    $$

    对任意 $s > 0$，通道热半群 $H(s) = e^{-dsA}$ 在物理域 $(x,z)\in D$ 上的积分表示为

    $$
    \big(H(s)\sigma\big)(x,z) = \iint_{\mathbb{R}^2} G_{4ds}(x-y)\,G_{4ds}(z-\eta)\,\big(\mathcal{E}_{\text{odd}}\sigma\big)(y,\eta)\,dy\,d\eta = \iint_D \Theta_1(x-y; 4ds)\,\tilde{G}^D_s(z,\eta)\,\sigma(y,\eta)\,dy\,d\eta,
    $$

    其中纵向零 Dirichlet 奇反射热核为

    $$
    \tilde{G}^D_s(z,\eta) := \Theta_2(z-\eta; 4ds) - \Theta_2(z+\eta; 4ds) = \sum_{n\in\mathbb{Z}} \Big[ G_{4ds}(z - \eta - 2n) - G_{4ds}(z + \eta - 2n) \Big].
    $$

    利用二维高斯核的可分离性，$H(s)$ 具有横纵张量积分解与收缩性：

    $$
    H(s) = H_x^{\text{per}}(s) \otimes H_z^D(s), \qquad
    \big\lVert H(s)\big\rVert_{L^2(D)\to L^2(D)} = e^{-d\pi^2 s} < 1, \qquad
    \big\lVert H(s)\big\rVert_{L^\infty(D)\to L^\infty(D)} \le 1.
    $$

    对任意 $s > 0$ 及有界、内部连续且有边界迹的输入 $\sigma$，因 $\tilde{G}^D_s(0,\eta) = \tilde{G}^D_s(1,\eta) \equiv 0$，恒有 $(H(s)\sigma)\big\rvert_{z=0,1} = 0$。但在短时极限 $s \to 0^+$ 下，若 $\sigma\big\rvert_{z=0,1} \neq 0$，$(H(s)\sigma)(x,z)$ 在开区间 $z\in(0,1)$ 内逐点收敛到 $\sigma(x,z)$，而在边界 $z\in\{0,1\}$ 上恒为 $0$——即 $s\to 0^+$ 极限与取固壁边界迹不可交换。

## 2. 时间求积格式、左端合并与相容源误差界 {#zh-sec-2}

### 2.1 单步 Duhamel 公式、两类时间求积与左端合并 {#zh-sec-2-1}

设等距时间网格为 $0 = t_0 < t_1 < \dots < t_{N_T} = T$，步长 $h := \Delta t = t_{n+1} - t_n > 0$。由半群复合律 $H(s_1 + s_2) = H(s_1)H(s_2)$，$[0, t_n]$ 上的源项历史已包含在当前树场 $u(\cdot, t_n)$ 中（动态网格粗化会引入受容差控制的投影误差）。引入距步末的滞后时间变量 $s := t_{n+1} - \tau \in [0, h]$，单步精确推进写为

$$
u(x,z,t_{n+1}) = \big(H(h)u(\cdot, t_n)\big)(x,z) + \int_0^h W_n(x,z,s)\,ds, \qquad
W_n(x,z,s) := \begin{cases}
\big(H(s)f(\cdot, t_{n+1}-s)\big)(x,z), & s > 0, \\[4pt]
f(x,z,t_{n+1}), & s = 0,
\end{cases}
$$

其中右端点 $s = 0$（$\tau = t_{n+1}$）直接取内点极限 $f(\cdot, t_{n+1})$，不调用 FGT。求解器实现了两类共 7 种线性时间求积格式（表 2.1）：

1. **步内单步自启动求积**：在 $s\in[0,h]$ 内取 Gauss–Legendre 或 Gauss–Lobatto 节点，包含二阶梯形（`METH_TRAP`）、二阶中点（`METH_GL1`）、四阶 Simpson（`METH_SIMPSON`）、四阶 2 点 Gauss（`METH_GL2`）与六阶 3 点 Gauss（`METH_GL3`）。
2. **多步 Lawson 型（积分因子）Adams 求积（代号 `EAM`）**：对被积函数 $W_n(s)=H(s)f(\cdot,t_{n+1}-s)$ 在等距历史时刻 $\tau = t_{n+1-i}$（滞后 $s_i = ih$）上的取值作 Lagrange 插值并在 $[0,h]$ 上积分（插值对象是半群作用后的被积函数，而非 [12] 指数 Adams 方法中的源项 $f$）。相应的隐式与显式预测权重系数为

    $$
    \begin{aligned}
    b^{\text{AM3}} &= \left(\frac{5}{12},\; \frac{8}{12},\; -\frac{1}{12}\right), &
    b^{\text{AM4}} &= \left(\frac{9}{24},\; \frac{19}{24},\; -\frac{5}{24},\; \frac{1}{24}\right), \\[4pt]
    b^{\text{AB2}} &= \left(\frac{3}{2},\; -\frac{1}{2}\right), &
    b^{\text{AB4}} &= \left(\frac{55}{24},\; -\frac{59}{24},\; \frac{37}{24},\; -\frac{9}{24}\right),
    \end{aligned}
    $$

    线性模式下 `EAM3`/`EAM4` 的前 $1\sim 2$ 步用六阶 `GL-3` 启动。

凡是包含左端点 $s_1 = h$（权重 $w_{\text{left}}$）的格式，其左端源传播项 $w_{\text{left}}H(h)f(\cdot, t_n)$ 与齐次初值项 $H(h)u_n$ 具有相同的核宽 $\delta = 4dh$。利用算子 $H(h)$ 的线性性，可先在公共细分树上相加，再合并为单次 FGT 调用：

$$
\boxed{
H(h)u_n + w_{\text{left}}\,H(h)f(\cdot, t_n) = H(h)\big(u_n + w_{\text{left}}\,f(\cdot, t_n)\big).
}
$$

即使 $f(\cdot, t_n)\big\rvert_{z=0,1} \neq 0$，上式在通道内仍逐点成立，每步固定省去 1 次二维 FGT。此外，多步 `EAM` 在动态网格上不要求各历史步共用同一棵四叉树：每个历史时刻独立保存各自的自适应采样树 $(T_{n+1-i}^{(f)}, f(\cdot, t_{n+1-i}))$，推进时分别调用 `adaptive_heat(..., s=ih, MOI_CLIP)`，最后在最小 2:1 平衡并集树上做同次多项式延拓求和并按容差粗化。

**表 2.1** 七种线性时间推进格式的设计阶数、滞后求积节点与左端合并后的每步二维 FGT 调用数。

|时间推进格式|代号|设计阶 $p$|代数精度 $d_{\text{alg}}$|需调 FGT 的正滞后节点 $s_m > 0$|右端 $s=0$ 权重 $w_{\text{right}}$|合并后每步 FGT 数|
|---|---|:---:|:---:|---|---|:---:|
|二阶梯形 / EAM2|`METH_TRAP`|2|1|$h$|$\frac{1}{2}h$|1|
|二阶中点 Gauss|`METH_GL1`|2|1|$h$（齐次项），$\frac{1}{2}h$|$0$|2|
|三阶 Lawson 型 Adams|`METH_EAM3`|3|2|$h,\; 2h$|$\frac{5}{12}h$|2|
|四阶 Simpson|`METH_SIMPSON`|4|3|$h,\; \frac{1}{2}h$|$\frac{1}{6}h$|2|
|四阶 2 点 Gauss|`METH_GL2`|4|3|$h$（齐次项），$\frac{1\pm 1/\sqrt{3}}{2}h$|$0$|3|
|四阶 Lawson 型 Adams|`METH_EAM4`|4|3|$h,\; 2h,\; 3h$|$\frac{9}{24}h$|3|
|六阶 3 点 Gauss|`METH_GL3`|6|5|$h$（齐次项），$\frac{1\pm\sqrt{3/5}}{2}h,\; \frac{1}{2}h$|$0$|4|

!!! definition "定义 2.1（离散求积算子 $Q_h$ 与求积亏量泛函 $\mathcal{D}_Q$）"
    设求积规则 $\{s_m, w_m\}_{m=1}^{N_q}$ 满足 $\sum_{m=1}^{N_q} w_m = h$ 及 $d_{\text{alg}}$ 阶多项式精确性 $\sum_{m=1}^{N_q} w_m s_m^r = \frac{h^{r+1}}{r+1}$（$0 \le r \le d_{\text{alg}}$）。定义离散求积算子与求积亏量泛函：

    $$
    Q_h[\phi] := \sum_{m=1}^{N_q} w_m \phi(s_m), \qquad
    \mathcal{D}_Q[\phi] := \int_0^h \phi(s)\,ds - Q_h[\phi] = \int_0^h \phi(s)\,ds - \sum_{m=1}^{N_q} w_m \phi(s_m).
    $$

    记未加近壁修正的单步推进解为 $u_{n+1}^{\text{raw}} := H(h)u_n + Q_h[W_n]$，其单步时间截断误差即为 $E_n^{\text{raw}}(x,z) = \mathcal{D}_Q[W_n(x,z,\cdot)]$。

### 2.2 相容源误差界与半线性推进策略 {#zh-sec-2-2}

!!! theorem "命题 2.1（多项式型 Duhamel 被积函数的粗步长代数精确性）"
    设 $A\phi = \lambda\phi$（$\lambda > 0$），$Q_{m+1}(t)$ 为任意 $m+1$ 次多项式，$P_m = Q'_{m+1}$。对精确解 $u_{\text{ex}} = e^{-d\lambda t}Q_{m+1}(t)\phi$ 与源项 $f = e^{-d\lambda t}P_m(t)\phi$，任意代数精度 $d_{\text{alg}} \ge m$ 的求积格式在任意步长 $h > 0$ 下时间截断误差恒为零。

???+ proof "证明"

    直接求导可得 $(\partial_t + dA)u_{\text{ex}} = e^{-d\lambda t}P_m(t)\phi = f$。

    又因 $\phi$ 为 $A$ 的特征函数，有 $H(s)\phi = e^{-d\lambda s}\phi$，从而单步被积函数化为

    $$
    W_n(s) = H(s)f(t_{n+1}-s) = e^{-d\lambda t_{n+1}}P_m(t_{n+1}-s)\phi.
    $$

    上式关于滞后变量 $s$ 恰好是 $m$ 次多项式。当求积代数精度 $d_{\text{alg}} \ge m$ 时，恒有 $\mathcal{D}_Q[W_n] \equiv 0$。

!!! theorem "命题 2.2（全局时间离散与 FGT 容差扰动累积界）"
    设启动步之后（$n \ge n_{\text{start}}$）每步时间求积误差满足 $\lVert\tau_n\rVert_{L^2}\le C_p M_p h^{p+1}$（及相应 $L^\infty$ 界），单步 FGT 与粗化扰动满足 $\lVert\eta_n\rVert \le C_{\text{op}}B_{\max}\varepsilon_{\text{FGT}}$，则 $N \ge n_{\text{start}}$ 步全局误差满足

    $$
    \begin{aligned}
    \lVert u_N - u(t_N)\rVert_{L^2(D)} &\le e^{-d\pi^2(t_N-t_{n_{\text{start}}})}\lVert e_{n_{\text{start}}}\rVert_{L^2} + \frac{1+d\pi^2 h}{d\pi^2}C_p M_p h^p + \frac{C_{\text{op}}B_{\max}}{1-e^{-d\pi^2 h}}\varepsilon_{\text{FGT}}, \\[4pt]
    \lVert u_N - u(t_N)\rVert_{L^\infty(D)} &\le \lVert e_{n_{\text{start}}}\rVert_{L^\infty} + T C_{p,\infty}M_{p,\infty} h^p + \frac{T}{h}C_{\text{op},\infty}B_{\max,\infty}\varepsilon_{\text{FGT}}.
    \end{aligned}
    $$

???+ proof "证明"

    记第 $n$ 步全局误差为 $e_n := u_n - u(t_n)$，单步推进满足误差递推

    $$
    e_{n+1} = H(h)e_n + \tau_n + \eta_n \qquad (n \ge n_{\text{start}}).
    $$

    在 $L^2(D)$ 范数下，利用谱衰减范数 $\lVert H(h)\rVert_{L^2\to L^2} = e^{-d\pi^2 h} < 1$ 逐层展开并对几何级数求和，结合 $\frac{h}{1 - e^{-d\pi^2 h}} \le \frac{1 + d\pi^2 h}{d\pi^2}$，即得第一式。

    在 $L^\infty(D)$ 范数下，利用极值原理收缩性 $\lVert H(h)\rVert_{L^\infty\to L^\infty} \le 1$ 累加至多 $N_T = T/h$ 步，即得第二式。

!!! theorem "命题 2.3（半线性推进的四类组件与每步 FGT 调用计数）"
    考虑半线性方程 $\partial_t u = d\Delta u + \mathcal{N}(u, x, z, t)$，设 $\mathcal{N}$ 对 $u$ 局部 Lipschitz（常数 $L_f$）。以下调用数均按无容量重试计；收敛阶结论要求精确解对应的源项具备外推所需的时间正则性，修正后的求积余项满足相应 Peano 界，且启动步、空间离散与壁迹近似均达到对应阶数：

    1. **逐点隐式 `AM-s`（`SEMI_IMPLICIT_PT`，适用代数反应源 $\gamma u(1-u)+g$）**：右端点 $s_0=0$ 在各叶盒节点上解耦为独立的标量二次方程，左端点 $s_1=h$ 合并计算 $H(h)(u_n + h b_1^{\text{AM}}f_n)$，平稳步每步只需 **$s - 1$ 次 FGT**（`AM2` 为 1 次，`AM4` 为 3 次）。
    2. **经典预测–校正 `AB-s–AM-s`（`SEMI_PC_AB_AM`）**：预测步分别计算 $W_0 = H(h)u_n$（1 次）与历史源传播 $W_i = H(ih)f_{n+1-i}$（$i=1,\dots,s$，共 $s$ 次），共调用 **$s + 1$ 次 FGT**（`AB2–AM2` 为 3 次，`AB4–AM4` 为 5 次）；校正步通过树上线性组合直接复用预测步算出的 $W_0, W_1,\dots,W_{s-1}$，**不增加额外 FGT 调用**。
    3. **同权右端外推预测–校正 `EAM-s-PEC`（`SEMI_PC_EAM`）**：平稳步先用 **$s - 1$ 次 MOI-FGT**（`EAM4-PEC` 为 3 次）合成历史半群和，右端点用历史源线性外推（四阶取三点外推 $3f_n-3f_{n-1}+f_{n-2}$；二阶在有两层时取 $2f_n-f_{n-1}$，仅一层时取 $f_n$），再做一次 $\mathrm{PECE}$ 显式预测–前向校正（每步 2 次非线性求值、0 次额外 FGT、0 次求逆），在上述正则与启动假设下具有 $O(h^{s+1})$ 局部截断误差与 $O(h^s)$ 全局精度。该格式的出发点是处理右端点不能逐点代数求解的非线性项；但当前代码与实验仅实现了代数反应源 Fisher–KPP，在该问题上其调用数与精度同逐点隐式 `AM4` 相当（表 6.10），梯度型非线性项尚待实现与验证。
    4. **半线性自启动器（`step_semi_rich_simpson`）**：在启动步 $[t_k, t_k+h]$ 上，先分别以 1 步 $h/2$ 和 2 步 $h/4$ 运行 `AM2`（子步取 $M=2$），按对称 Richardson 公式外推中点值：

        $$
        u_{k+1/2}^{\text{Rich}} = \frac{4u^{(h/4)} - u^{(h/2)}}{3},
        $$

        再将中点预测值代入 Simpson 步完成启动，单步共调用 5 次 FGT、0 次椭圆求解。需注意，中点达到四阶精度要求粗细子步的主误差在空间上一致相消，一般光滑源在固壁处未必满足：例如取零初值、$\gamma=0$、$g(t)=t^2$，本壁修正后的梯形子步（步长 $a$）仍有时间积分误差 $a^3/6$，代入上式后中点壁面误差主项为 $-h^3/288 \neq 0$。若启动步带有 $O(h^3)$ 局部误差，经收缩半群传播（$\lVert H\rVert_{L_\infty\to L_\infty}\le 1$）后会保留在终态中，使全局 $L_\infty$ 观测阶可能受限于 3 阶（表 6.10 中 `AM4` 与 `AB4–AM4` 在 $16\to 32$ 步观测阶跌至 `3.42` 与 `2.94` 可能与此相关；归档未单独记录启动步误差）。后续可对显式源改用 `GL-3` 单步启动，或进一步加密启动子步。

## 3. 固壁偶次导数不相容降阶机理与近壁短时修正理论 {#zh-sec-3}

### 3.1 三类光滑源项上的降阶现象与边界层自相似标度 {#zh-sec-3-1}

固定 $d = 0.2,\; T = 0.1,\; u_0 \equiv 0,\; \varepsilon_{\text{FGT}} = 10^{-12}$，在内部解析光滑度相同、仅固壁边界行为不同的三类源项上测试未加近壁修正时的全部 7 种格式：

- **Case 1**：$f_1(x,z,t) = \cos(20t+0.4)\cos(2\pi x)\sin(2\pi z)$，在 $z=0,1$ 处函数值及所有偶次法向导数均为零；
- **Case 2**：$f_2(x,z,t) = \cos(20t+0.4)\,z(1-z)$，满足 $f_2\big\rvert_{z=0,1} = 0$，但二阶法向导数 $\partial_{zz}f_2\big\rvert_{z=0,1} = -2\cos(20t+0.4) \neq 0$；
- **Case 3**：$f_3(x,z,t) = \cos(20t+0.4)$，固壁处源项本身非零。

**误差与壁温残差的采样约定**：全文数值表中的 $\lVert e\rVert_{L_\infty}$（正文亦称“采样最大误差”）与 $\lVert e\rVert_{L_2}$ 均在 $n_x\times n_z$ 均匀网格的单元中心点集

$$
\mathcal{G}_{n_x,n_z} = \left\{\left(\frac{i - 1/2}{n_x},\; \frac{j - 1/2}{n_z}\right) : 1 \le i \le n_x,\; 1 \le j \le n_z\right\}
$$

上统计最大值与均方根，不含固壁 $z=0,1$ 上的点（最近采样点距壁 $1/(2n_z)$）；固壁误差单独作为“壁温残差”（贴壁叶盒多项式在 $z=0,1$ 处迹的最大绝对值）列出。因此内点采样最大误差可以小于壁温残差，例如表 3.1 中 Case 3 梯形格式 64 步的采样最大误差为 `5.26e-04`，而壁温残差为 `5.76e-04`。第 1–3 节的理论推导则使用连续空间范数。

表 3.1 与图 3.1 给出了未修正直接求积的收敛表现：Case 1 上 7 种格式均达到各自设计的 2、3、4、6 阶收敛率；换为抛物剖面源 Case 2 后，四阶与六阶格式的采样最大误差收敛阶全部退化至 `2.02` 左右，$L_2$ 阶退化至 `2.26`（三阶 `EAM3` 因 $\omega = 20$ 的内部时间误差项 $(\omega\Delta t)^3$ 在 $N_T = 64$ 时掩盖了近壁项，表观阶仍为 `2.98`，继续加密至 $N_T = 128, 256, 512$ 后最细区间即跌至 `2.04` 与 `2.64`，见表 6.2）。在壁值非零的 Case 3 上，所有格式的采样最大误差阶进一步降至 `1.00–1.07`，且含右端点 $s=0$ 的闭型格式在固壁上留下 $\lvert w_{\text{right}}\rvert\lvert f(T)\rvert_w = O(\Delta t)$ 的非零温度残差。

**表 3.1** 未作近壁修正时七种时间推进格式在三类光滑源项（Case 1–Case 3，$d=0.2,\; T=0.1$）上的误差、实测收敛阶与固壁温度残差。

|时间推进格式|步数 $N_T$|Case 1 ($\sin 2\pi z$) $\lVert e\rVert_{L_\infty}$ (阶)|Case 2 ($z(1-z)$) $\lVert e\rVert_{L_\infty}$ (阶)|Case 2 ($z(1-z)$) $\lVert e\rVert_{L_2}$ (阶)|Case 3 ($f\rvert_w\neq 0$) $\lVert e\rVert_{L_\infty}$ (阶)|Case 3 壁温残差|
|---|---:|---:|---:|---:|---:|---:|
|梯形 / EAM2 (2 阶)|64|`5.40e-06` (2.00)|`4.87e-07` (2.00)|`3.76e-07` (2.00)|`5.26e-04` (1.04)|`5.76e-04`|
|中点 GL-1 (2 阶)|64|`2.70e-06` (2.00)|`2.44e-07` (2.00)|`1.88e-07` (2.00)|`8.47e-05` (1.01)|`1.93e-14`|
|多步 EAM3 (3 阶)|64|`3.76e-08` (3.00)|`2.31e-08` (2.98)|`1.68e-08` (2.95)|`4.33e-04` (1.04)|`4.80e-04`|
|Simpson (4 阶)|64|`2.02e-11` (4.00)|`2.98e-09` (2.02)|`3.99e-10` (2.26)|`1.62e-04` (1.07)|`1.92e-04`|
|Gauss GL-2 (4 阶)|64|`1.35e-11` (4.00)|`1.49e-09` (2.03)|`2.14e-10` (2.26)|`2.77e-05` (1.00)|`4.25e-13`|
|多步 EAM4 (4 阶)|64|`1.48e-09` (3.94)|`1.66e-08` (2.02)|`2.78e-09` (2.30)|`3.86e-04` (1.05)|`4.32e-04`|
|Gauss GL-3 (6 阶)|8|`1.57e-11` (6.02)|`2.34e-08` (2.03)|`4.76e-09` (2.29)|`1.12e-04` (1.01)|`1.28e-12`|

![图 3.1：三类光滑源项在未修正 MOI-FGT 求积下的收敛阶对比、近壁边界层逐点误差分布与自相似标度重合曲线。](../../../assets/moi-fgt-forced/figures/fig_wall_corr_discovery.png)

图 3.1(b) 绘出 Case 2 在 $x=0.25$ 处从下壁到 $z=0.20$ 的误差分布：远离固壁的内部区域（$0.16\le z\le 0.20$）上，未修正 `GL-3` 在 8、16、32、64 步的最大误差迅速降至 `1.29e-10`、`1.68e-12`、`1.96e-14`、`4.95e-15`，误差集中在厚约 $O(\sqrt{d\Delta t})$ 的近壁薄层内。图 3.1(c) 将未修正 Simpson 在四个步长下的近壁误差除以 $\Delta t^2$，并对归一化壁距 $z/\sqrt{4d\Delta t}$ 作图，四条曲线基本重合，印证了近壁误差幅值正比于 $\Delta t^2$、层厚正比于 $\sqrt{d\Delta t}$ 的自相似标度。

“源项壁值为零、但偶次法向导数非零”在非线性方程中普遍存在：当场量本身满足零温壁且壁面二阶导数为零时，二次反应源与无滑移等温壁 Rayleigh–Bénard 对流输运项在壁面处的二阶法向导数分别为

$$
\partial_{zz}\big[\gamma u(1-u)\big]\Big\rvert_w = -2\gamma\big(u_z\rvert_w\big)^2, \qquad \partial_{zz}(-u\theta_x - w\theta_z)\Big\rvert_w = -(2u_z\theta_{xz} + w_{zz}\theta_z)\Big\rvert_w,
$$

只要壁面热通量 $u_z\rvert_w$（或速度与温度梯度耦合项）非零，二阶法向导数就不为零，直接时间求积同样会降为二阶。

### 3.2 奇延拓下的奇偶项差异与未修正误差阶 {#zh-sec-3-2}

#### 3.2.1 一维半空间低阶模型：降阶是如何发生的 {#zh-sec-3-2-1}

在进入一般阶公式之前，先在半空间 $\eta \ge 0$ 上直接算出前三个幂函数 $p_0(\eta)=1$、$p_1(\eta)=\eta$、$p_2(\eta)=\frac{1}{2}\eta^2$ 经奇反射延拓 $\tilde p_j(\eta) := \operatorname{sgn}(\eta)\frac{\lvert\eta\rvert^j}{j!}$ 后与一维高斯核 $G_{4ds}(z-\eta)$（$z \ge 0,\; s > 0$）的卷积，即可看清表 3.1 中三种收敛率背后的解析根源：

- **零次项 $p_0(\eta) = 1$（对应 Case 3 壁值非零）**：奇延拓 $\tilde p_0(\eta) = \operatorname{sgn}(\eta) = 1 - 2\,\mathbf{1}_{(-\infty,0)}(\eta)$ 在壁面 $\eta = 0$ 发生幅值为 $2$ 的阶跃。直接积分得

    $$
    \big(H_z^D(s)p_0\big)(z) = \int_{-\infty}^\infty G_{4ds}(z-\eta)\,\operatorname{sgn}(\eta)\,d\eta = 1 - \operatorname{erfc}\!\left(\frac{z}{\sqrt{4ds}}\right) = \operatorname{erf}\!\left(\frac{z}{\sqrt{4ds}}\right).
    $$

    对任意固定内点 $z > 0$，当 $s \to 0^+$ 时上式指数趋近于常数 $1$；但在厚度 $z \sim \sqrt{4ds}$ 的近壁层内，对滞后时间 $s$ 求一阶导数给出

    $$
    \partial_s\big(H_z^D(s)p_0\big)(z) = -\frac{1}{\sqrt{\pi}\,s}\,\frac{z}{\sqrt{4ds}}\,\exp\!\left(-\frac{z^2}{4ds}\right) = \Theta(s^{-1}) \qquad \big(z \sim \sqrt{4ds}\big).
    $$

    一阶时间导数在 $s \to 0^+$ 发散，导致 $[0,h]$ 上的任何固定节点求积在近壁薄层 $z \lesssim \sqrt{4dh}$ 内都会留下 $\Theta(h)$ 的求积亏量。

- **一次项 $p_1(\eta) = \eta$（对应 Case 1 奇次模态）**：负半轴上 $-\lvert\eta\rvert = \eta$，奇延拓在全实轴上恰好拼成无穷光滑的线性函数 $\tilde p_1(\eta) \equiv \eta \in C^\infty(\mathbb{R})$，跨壁面没有任何导数跳变。高斯卷积结果为

    $$
    \big(H_z^D(s)p_1\big)(z) = \int_{-\infty}^\infty G_{4ds}(z-\eta)\,\eta\,d\eta = z,
    $$

    关于 $s$ 是零次多项式，一切满足基本相容性的求积规则对其时间积分都精确无误。

- **二次项 $p_2(\eta) = \frac{1}{2}\eta^2$（对应 Case 2 壁值为零但二阶导数非零）**：奇延拓为 $\tilde p_2(\eta) = \frac{1}{2}\eta\lvert\eta\rvert = \frac{1}{2}\eta^2 - \mathbf{1}_{(-\infty,0)}(\eta)\eta^2$。它在 $\eta=0$ 处函数值与一阶导数连续，但二阶导数 $\tilde p_2''(\eta) = \operatorname{sgn}(\eta)$ 发生阶跃。分部积分算出其热卷积与一阶时间导数：

    $$
    \big(H_z^D(s)p_2\big)(z) = \Big(\frac{1}{2}z^2 + ds\Big)\operatorname{erf}\!\left(\frac{z}{\sqrt{4ds}}\right) + z\sqrt{\frac{ds}{\pi}}\,\exp\!\left(-\frac{z^2}{4ds}\right), \qquad \partial_s\big(H_z^D(s)p_2\big)(z) = d\,\operatorname{erf}\!\left(\frac{z}{\sqrt{4ds}}\right).
    $$

    可以看到，此时一阶时间导数在全域有界，但再对 $s$ 求一次导就回到零次项的情形，$\partial_s^2(H_z^D(s)p_2)$ 在 $z \sim \sqrt{4ds}$ 内按 $\Theta(s^{-1})$ 发散。因此，单步积分误差被限制在 $O(h^2)$，所有四阶与六阶格式都会在 Case 2 上退化为二阶。

把上述规律推广到任意奇次幂 $j = 2k+1$ 与偶次幂 $j = 2k$，就得到下面的引理。

#### 3.2.2 一般奇偶次幂卷积分解与全局降阶上界 {#zh-sec-3-2-2}

!!! theorem "引理 3.1（奇反射延拓下奇偶次幂项的光滑性差异）"
    设 $\varphi \in C^{2M+2}([0,1])$ 在下壁 $\eta = 0^+$ 展开为 $\varphi(\eta) = \sum_{j=0}^{2M+1} \frac{\varphi^{(j)}(0)}{j!}\eta^j + R_{2M+2}(\eta)$。记单项式 $p_j(\eta) := \frac{\eta^j}{j!}$（$\eta \ge 0$）经奇反射延拓至全实轴的函数为 $\tilde p_j(\eta) := \operatorname{sgn}(\eta)\frac{\lvert\eta\rvert^j}{j!}$，它与一维高斯核 $G_{4ds}(z-\eta)$ 在 $z \ge 0,\; s > 0$ 上的卷积分为两类：

    1. **奇次项（$j = 2k+1,\; k \ge 0$）**：在全实轴上 $\tilde p_{2k+1}(\eta) \equiv \frac{\eta^{2k+1}}{(2k+1)!} \in C^\infty(\mathbb{R})$，其高斯卷积关于滞后时间 $s$ 是精确的 $k$ 次多项式：

        $$
        \int_{-\infty}^\infty G_{4ds}(z-\eta)\,\tilde p_{2k+1}(\eta)\,d\eta = \sum_{r=0}^{k} \frac{(ds)^r}{r!}\,\frac{z^{2k+1-2r}}{(2k+1-2r)!};
        $$

    2. **偶次项（$j = 2k,\; k \ge 0$）**：$\tilde p_{2k}(\eta) = \frac{\eta^{2k}}{(2k)!} - 2\,\mathbf{1}_{(-\infty,0)}(\eta)\frac{\eta^{2k}}{(2k)!}$ 的第 $2k$ 阶导数跨 $\eta = 0$ 发生跳变，其高斯卷积拆成关于 $s$ 的 $k$ 次多项式与非解析的近壁边界层积分：

    $$
    \int_{-\infty}^\infty G_{4ds}(z-\eta)\,\tilde p_{2k}(\eta)\,d\eta = \sum_{r=0}^{k} \frac{(ds)^r}{r!}\,\frac{z^{2k-2r}}{(2k-2r)!} - \frac{2}{\sqrt{4\pi ds}\,(2k)!}\int_0^\infty (\zeta')^{2k}\exp\!\left(-\frac{(z+\zeta')^2}{4ds}\right)d\zeta'.
    $$

???+ proof "证明"

    - **奇次项 (1)**：当 $j = 2k+1$ 时，$\eta < 0$ 处有 $-\lvert\eta\rvert^{2k+1} = \eta^{2k+1}$，延拓函数在整个实轴上就是光滑单项式 $\frac{\eta^{2k+1}}{(2k+1)!}$。作换元 $\eta = z + \sqrt{4ds}\,v$ 并展开二项式，奇次幂积分归零，偶次幂代入高斯矩 $\pi^{-1/2}\int_{-\infty}^\infty v^{2r}e^{-v^2}dv = \frac{(2r)!}{4^r r!}$ 即得 (1)。
    - **偶次项 (2)**：当 $j = 2k$ 时，将 $\tilde p_{2k}(\eta)$ 写成全实轴偶次单项式 $\frac{\eta^{2k}}{(2k)!}$ 减去负半轴上的两倍项。前者的全实轴卷积给出关于 $s$ 的 $k$ 次多项式；后者在 $(-\infty,0)$ 上令 $\eta = -\zeta'$，即得 (2) 中的近壁边界层积分。将该边界层项在 $z \in [0,\infty)$ 上积分可得量级 $O(d^{k+1/2}s^{k+1/2})$，其第 $k+1$ 阶时间导数在 $s\to 0^+$ 时发散。

从单步局部亏量走向 $N_T = T/h$ 步终态全局误差时，有两个初看容易困惑的现象值得先说明清楚：

- **为什么单步误差是 $O(h^{k_0+1})$，累加 $N_T = T/h$ 步后全局误差没有掉到 $O(h^{k_0})$，而是保持 $O(h^{k_0+1})$？**
    把全时程解写成 $u(\cdot,T) = \int_0^T H(s)f(\cdot,T-s)\,ds = \sum_{m=0}^{N_T-1}\int_{mh}^{(m+1)h} W(s)\,ds$。只有紧挨终态的最后几步（$m=0,1,2,\dots$，滞后时间 $s\sim mh$ 很小）保留着尖锐的近壁奇异层；更早的历史步（$m \ge 1$）已经过热半群 $H(mh)$ 较长时间的扩散平滑，其 $p$ 阶时间导数按 $(mh)^{k_0-p}$ 迅速衰减，单步求积误差随之缩减为 $O(h^{p+1}(mh)^{k_0-p}) = O(h^{k_0+1}m^{-(p-k_0)})$。只要设计阶 $p \ge k_0 + 2$，级数 $\sum_{m=1}^{N_T-1} m^{-(p-k_0)}$ 对 $N_T$ 一致收敛，历史步不会累积出 $N_T = T/h$ 的放大因子。

- **为什么 $L_2(D)$ 收敛阶比 $L_\infty(D)$ 高出 $1/4$ 阶（如表 3.1 中 Case 2 的 `2.26` 对比 `2.02`）？**
    主导误差集中在厚度 $\delta_{\text{BL}} = \sqrt{4dh} = O(h^{1/2})$ 的近壁薄层内，幅值为 $O(h^{k_0+1})$。计算空间 $L_2(D)$ 范数时，对薄层积分再开方会额外乘上层厚的平方根 $\sqrt{\delta_{\text{BL}}} = O(h^{1/4})$，因此呈现 $O(h^{k_0+5/4})$ 收敛率。

下面的定理给出这一降阶上界的严格表述。

!!! theorem "定理 3.1（未修正直接求积的误差阶上界）"
    设光滑水平周期源项 $f \in C^\infty(\bar D \times [0,T])$，记后向热算子 $L_- := \partial_\tau - d\Delta$。设整数 $k_0 \in \{0, 1, \dots, p-2\}$ 为固壁处首个违背热相容条件的阶数，即对所有 $0 \le j < k_0$ 在 $[0,1)\times[0,T]$ 上恒有 $(L_-^j f)\big\rvert_{z=0,1} \equiv 0$，而在终态至少一侧固壁 $z_w \in \{0,1\}$ 上 $(L_-^{k_0} f)(\cdot, z_w, T) \not\equiv 0$。考虑固定缩放求积规则 $s_m=h\sigma_m\ge 0$、$w_m=h b_m$（$\sigma_m, b_m$ 与 $h$ 无关）。若采用设计阶 $p \ge k_0 + 2$（代数精度 $d_{\text{alg}} \ge p - 1$）的求积格式且不作近壁修正，在精确空间传播、启动误差满足同阶界的条件下，终态时间误差满足：

    $$
    \big\lVert u(\cdot, T) - u_{N_T}^{\text{raw}} \big\rVert_{L_\infty(D)} = O\!\big(h^{k_0 + 1}\big), \qquad
    \big\lVert u(\cdot, T) - u_{N_T}^{\text{raw}} \big\rVert_{L_2(D)} = O\!\big(h^{k_0 + 5/4}\big).
    $$

    记零滞后节点的净权重为 $w_{\text{right}}=\sum_{m:s_m=0}w_m$（空和取 $0$）。因正滞后传播在固壁上的迹恒为零，未修正解的固壁迹等于 $w_{\text{right}} f(\cdot,z_w,T)$：当 $k_0=0$ 且 $w_{\text{right}}\neq 0$ 时，固壁残差为 $\lvert w_{\text{right}}\rvert\max_w\lVert f(\cdot,z_w,T)\rVert_\infty=\Theta(h)$；当 $w_{\text{right}}=0$ 时固壁迹虽为零，近壁内点仍存在 $O(h)$ 边界层误差。

???+ proof "证明"

    不妨设 $u_0 \equiv 0$，且下壁终态 $\psi_{k_0}(\cdot, T) := (L_-^{k_0}f)(\cdot, 0, T) \not\equiv 0$。记全时程被积函数 $W(x,z,s) := (H(s)f(\cdot, T-s))(x,z)$，将 $N_T$ 步推进总误差写为各步子区间 $I_m = [mh, (m+1)h]$（$m = 0, \dots, N_T - 1$）上的求积误差之和 $\sum_{m=0}^{N_T-1} E^{(m)}$。

    首先化简壁面相容条件。切向算子 $(\partial_\tau - d\partial_{xx})$ 与固壁限制 $z=0$ 可交换，对 $j$ 归纳即知 $(L_-^j f)\big\rvert_{z=0} \equiv 0$（$0 \le j < k_0$）等价于 $\partial_z^{2j}f(x,0,\tau) \equiv 0$（$0 \le j < k_0$），且首个非零阶迹化为纯法向偶次导数：

    $$
    \psi_{k_0}(x, \tau) = (-d)^{k_0}\,\partial_z^{2k_0}f(x, 0, \tau).
    $$

    代入引理 3.1(2)，$W(x,z,s)$ 在下壁附近的主奇异项为

    $$
    W_{\text{sing},k_0}(x,z,s) = -(-1)^{k_0}\psi_{k_0}(x,T)\,(4s)^{k_0}\,\mathcal{F}_{k_0}\!\left(\frac{z}{\sqrt{4ds}}\right), \qquad \mathcal{F}_{k_0}(\xi) := \frac{2}{\sqrt{\pi}(2k_0)!}\int_0^\infty u^{2k_0}e^{-(\xi+u)^2}du.
    $$

    其次估计末步区间 $m = 0$。作自相似换元 $s = h\sigma$、$w_r = h b_r$、$\hat z = z/\sqrt{4dh}$（零滞后节点 $\sigma_r = 0$ 处边界层核按定义取 $0$），主奇异项的单步求积亏量为

    $$
    E_{\text{sing}}^{(0)}(x, z) = -(-1)^{k_0}\,4^{k_0}\,\psi_{k_0}(x, T)\,h^{k_0 + 1}\,\Phi_{k_0}(\hat z), \qquad
    \Phi_{k_0}(\hat z) := \int_0^1 \sigma^{k_0}\mathcal{F}_{k_0}\!\left(\frac{\hat z}{\sqrt{\sigma}}\right)d\sigma - \sum_{r=1}^{N_q} b_r\sigma_r^{k_0}\mathcal{F}_{k_0}\!\left(\frac{\hat z}{\sqrt{\sigma_r}}\right).
    $$

    因 $\Phi_{k_0}(\hat z)$ 在 $[0,\infty)$ 上一致有界且平方可积（纵向积分测度再给出 $h^{1/4}$），末步贡献在 $L_\infty(D)$ 与 $L_2(D)$ 上分别为 $O(h^{k_0+1})$ 与 $O(h^{k_0+5/4})$。上壁贡献同理，只需把壁距换为 $1-z$。

    最后估计历史区间 $m \ge 1$。记两壁距离 $r_0=z,\; r_1=1-z$，取控制奇异导数的速降包络 $\widetilde\Psi^{(w)}$，有

    $$
    \big\lvert\partial_s^p W(x,z,s)\big\rvert \le C\,s^{k_0-p}\sum_{w=0}^1\Big\lvert\widetilde\Psi^{(w)}\!\Big(\frac{r_w}{\sqrt{4ds}}\Big)\Big\rvert + C_{\text{reg}}.
    $$

    在积分区间与滞后节点的凸包 $[mh, mh+S]$（$S=\max(h,\max_r s_r)=O(h)$，如 `EAM4` 为 $(m+3)h$）上应用 $p$ 阶 Peano 余项估计；因 $m\ge 1$ 时凸包内恒有 $s\asymp mh$，逐段积分得

    $$
    \big\lVert E^{(m)}\big\rVert_{L_\infty(D)} \le C_p\,h^{k_0+1}\,m^{-(p-k_0)}, \qquad
    \big\lVert E^{(m)}\big\rVert_{L_2(D)} \le C'_p\,h^{k_0+5/4}\,m^{-(p-k_0-1/4)} \qquad (m \ge 1).
    $$

    当 $p \ge k_0 + 2$ 时，右侧关于 $m$ 的级数对 $N_T$ 一致收敛，与末步 $m=0$ 相加即得定理上界（若要进一步给出同阶下界，还需排除历史步主项与末步恰巧相消的特殊源项）。

!!! remark "注 3.1（临界违约阶 $k_0 = p - 1$ 的空间尺度分离与保阶条件）"
    当首个违约阶恰好位于 $k_0 = p - 1$（例如四阶格式 $p=4$ 满足 $c_0 = c_2 = c_4 = 0$ 而 $c_6 \neq 0$）时，若先对空间取上确界再对历史步求和，会得到 $\sum_{m=1}^{N_T-1} m^{-1} = O(\ln(T/h))$ 的表面对数发散；但交换“对历史步求和”与“对空间位置取上确界”的顺序，主项并不产生对数损失。

    具体而言，对 $k+q=p-1$ 的临界项，自相似结构给出 $\partial_s^p\big[s^q \mathcal{J}_k(z, s)\big] = s^{-1}\Psi_{k,q}(z/\sqrt{4ds})$，其中 $\Psi_{k,q}(u)$ 在 $u\to\infty$ 高斯速降。对主项 $(k_0, q) = (p-1, 0)$，由下文命题 3.1(2) 的梯子关系连续求导得

    $$
    \partial_s^p \mathcal{J}_{p-1}(z, s) = \partial_s \mathcal{J}_0(z, s) = \frac{1}{\sqrt{\pi}\,s}\,\frac{z}{\sqrt{4ds}}\,\exp\!\left(-\frac{z^2}{4ds}\right), \qquad \Psi_{p-1,0}(u) = \frac{1}{\sqrt{\pi}}\,u e^{-u^2} = O(u) \quad (u\to 0^+).
    $$

    对任意固定内点 $z > 0$ 先沿 $m = 1, \dots, N_T - 1$ 求和，作代换 $u = z/\sqrt{4ds}$（$ds/s = -2\,du/u$）后再关于 $z>0$ 取上确界：

    $$
    \sup_{z>0}\sum_{m=1}^{N_T-1} h^{p+1}\big\lvert\partial_s^p \mathcal{J}_{p-1}(z, s_m)\big\rvert \;\lesssim\; 2\,h^p \int_0^\infty \big\lvert\Psi_{p-1,0}(u)\big\rvert\,\frac{du}{u} = O(h^p),
    $$

    右侧积分收敛，不含 $\ln(T/h)$ 因子；$L_2(D)$ 端则由 $\sum_{m=1}^{N_T-1} h^{p+1/4}m^{-3/4} = O(h^p)$ 直接给出满阶。对于 $q \ge 1$ 的其余 $k+q=p-1$ 临界项，$\Psi_{k,q}(u) = O(u)$（$u\to 0^+$）的逐项验证本文尚未展开；在该论证补全的前提下，临界阶 $k_0 = p - 1$ 在 $L_\infty(D)$ 与 $L_2(D)$ 下均保持 $O(h^p)$ 收敛。第 4.5 节据此设置离散树场的导数提取阶上限。

### 3.3 半空间边界层核、奇异主部减除与闭式时间矩 {#zh-sec-3-3}

#### 3.3.1 修正思路：奇异主部减除与零额外 FGT 调用 {#zh-sec-3-3-1}

既然求积降阶完全来自被积函数 $W_n(x,z,s) = (H(s)f(\cdot,t_{n+1}-s))(x,z)$ 在近壁薄层内的非光滑部分，恢复高阶精度的直接办法就是**奇异主部减除（Singularity Subtraction）**。假设我们能用固壁附近的局部信息显式写出包含前 $p-1$ 阶偶次法向导数跳变的奇异主部 $W_{n,\text{sing}}(s)$，使差值 $W_n(s) - W_{n,\text{sing}}(s)$ 对时间 $s$ 恢复到 $p$ 阶可微（弱导数有界），则单步 Duhamel 积分可恒等改写并离散为

$$
\begin{aligned}
\int_0^h W_n(s)\,ds &= \int_0^h \big(W_n(s) - W_{n,\text{sing}}(s)\big)\,ds + \int_0^h W_{n,\text{sing}}(s)\,ds \\
&\approx Q_h\big[W_n - W_{n,\text{sing}}\big] + \int_0^h W_{n,\text{sing}}(s)\,ds = \underbrace{Q_h[W_n]}_{\text{已有二维 MOI-FGT 求积}} + \underbrace{\left(\int_0^h W_{n,\text{sing}}(s)\,ds - Q_h[W_{n,\text{sing}}]\right)}_{=\,\mathcal{D}_Q[W_{n,\text{sing}}] \,=:\, \delta u_n^{\text{BL}}}.
\end{aligned}
$$

这一变形在计算上有三个关键优势：

1. **二维传播零改动**：第一项 $Q_h[W_n]$ 就是原本未修正的二维裁剪 MOI-FGT 求积，主求解流程不需要改任何一行内核代码，也不增加任何二维 FGT 调用；
2. **节点误差抵消与解析积分补回**：修正项 $\delta u_n^{\text{BL}} = \mathcal{D}_Q[W_{n,\text{sing}}]$ 中的 $-Q_h[W_{n,\text{sing}}]$ 减去求积节点上的奇异核采样误差，$+\int_0^h W_{n,\text{sing}}(s)\,ds$ 则把精确的近壁短时积分补回来；
3. **快速空间衰减**：$W_{n,\text{sing}}$ 只在厚度 $O(\sqrt{dh})$ 的近壁带内非零，远离固壁指数趋零，只需对近壁叶盒做一维壁面切片与查表运算。

要让上式真正可算且不引入数值时间积分，我们需要解决两件事：一是把引理 3.1(2) 中的半空间积分写成标准特殊函数，二是求出它与 $s^q$ 乘积在 $[0,h]$ 上的**闭式解析原函数**。这正是下面引入重复积分互补误差函数的原因。

#### 3.3.2 半空间边界层核 $\mathcal{J}_k(\zeta,s)$ 与时间导数递推 {#zh-sec-3-3-2}

!!! definition "定义 3.2（重复积分互补误差函数）"
    [16] 对整数 $n \ge -1$ 及 $\xi \ge 0$，递归定义：

    $$
    i^{-1}\operatorname{erfc}(\xi) := \frac{2}{\sqrt{\pi}}e^{-\xi^2}, \qquad
    i^0\operatorname{erfc}(\xi) := \operatorname{erfc}(\xi), \qquad
    i^n\operatorname{erfc}(\xi) := \int_\xi^\infty i^{n-1}\operatorname{erfc}(t)\,dt \quad (n \ge 1).
    $$

!!! theorem "引理 3.2（$i^n\operatorname{erfc}$ 的积分表示与三项递推）"
    [16, 17] 对任意 $\xi \ge 0$ 与 $n \ge 0$，成立：

    $$
    i^n\operatorname{erfc}(\xi) = \frac{2}{\sqrt{\pi}\,n!}\int_0^\infty u^n e^{-(\xi + u)^2}\,du, \qquad
    \frac{d}{d\xi}i^n\operatorname{erfc}(\xi) = -i^{n-1}\operatorname{erfc}(\xi),
    $$

    以及原点取值与三项递推关系：

    $$
    i^{2k}\operatorname{erfc}(0) = \frac{1}{4^k k!}, \qquad
    i^{n-2}\operatorname{erfc}(\xi) = 2\xi\,i^{n-1}\operatorname{erfc}(\xi) + 2n\,i^n\operatorname{erfc}(\xi) \quad (n \ge 1).\ \blacksquare
    $$

    借助偶次阶 $i^{2k}\operatorname{erfc}$，引理 3.1(2) 的近壁积分不仅能写成紧凑闭式，而且相邻阶核之间恰好构成“对时间求导降一阶、对时间积分升一阶”的精确原函数链：

!!! theorem "命题 3.1（半空间边界层核 $\mathcal{J}_k(\zeta,s)$ 与时间导数递推恒等式）"
    设壁距 $\zeta \ge 0$，滞后时间 $s \ge 0$：

    1. **边界层核表示**：引理 3.1(2) 中的近壁边界层积分等于 $d^k \mathcal{J}_k(\zeta, s)$，其中

        $$
        \mathcal{J}_k(\zeta, s) := \begin{cases}
        (4s)^k\,i^{2k}\operatorname{erfc}\!\left(\dfrac{\zeta}{\sqrt{4ds}}\right), & s > 0, \\[8pt]
        0, & s = 0 \quad (\forall\,\zeta \ge 0),
        \end{cases} \qquad \mathcal{J}_k(0, s) = \frac{s^k}{k!} \quad (s > 0);
        $$

    2. **时间导数梯子关系**：对任意整数 $m \ge 0$、$\zeta \ge 0$ 及 $s > 0$，

        $$
        \partial_s \mathcal{J}_{m+1}(\zeta, s) = \mathcal{J}_m(\zeta, s), \qquad \lim_{s\to 0^+}\sup_{\zeta\ge 0}\big\lvert\mathcal{J}_{m+1}(\zeta,s)\big\rvert = 0;
        $$

    3. **双壁配对核**：定义

        $$
        \widetilde{\mathcal{J}}_k^{(0)}(z, s) := \mathcal{J}_k(z, s) - \mathcal{J}_k(2 - z, s), \qquad
        \widetilde{\mathcal{J}}_k^{(1)}(z, s) := \mathcal{J}_k(1 - z, s) - \mathcal{J}_k(1 + z, s),
        $$

        则对侧固壁处恒有 $\widetilde{\mathcal{J}}_k^{(0)}(1, s) = \widetilde{\mathcal{J}}_k^{(1)}(0, s) \equiv 0$，更远周期镜像的截断余项不超过 $O(\frac{s^k}{k!}e^{-1/(ds)})$。

???+ proof "证明"

    - **性质 (1)**：在引理 3.1(2) 的积分中令 $\zeta' = \sqrt{4ds}\,u$，对照引理 3.2 的积分定义即得；再代入 $i^{2k}\operatorname{erfc}(0) = \frac{1}{4^k k!}$ 得壁面值 $\mathcal{J}_k(0,s) = \frac{s^k}{k!}$。
    - **性质 (2)**：记自相似变量 $\xi = \zeta/\sqrt{4ds}$，有 $\partial_s\xi = -\frac{\xi}{2s}$。对 $\mathcal{J}_{m+1}(\zeta,s)$ 关于 $s$ 求导，并代入引理 3.2 的三项递推（取 $n = 2m+2$）：

        $$
        \partial_s\mathcal{J}_{m+1}(\zeta, s) = (4s)^m\Big[2\xi\,i^{2m+1}\operatorname{erfc}(\xi) + 2(2m+2)\,i^{2m+2}\operatorname{erfc}(\xi)\Big] = (4s)^m i^{2m}\operatorname{erfc}(\xi) = \mathcal{J}_m(\zeta, s).
        $$

    - **性质 (3)**：将 $z=1$ 代入 $\widetilde{\mathcal{J}}_k^{(0)}$、将 $z=0$ 代入 $\widetilde{\mathcal{J}}_k^{(1)}$，两项自变量相等故精确相消；距离 $\ge 2$ 的更高阶镜像在 $\xi \ge 1/\sqrt{ds}$ 处受 $e^{-\xi^2}$ 控制，余项不超过 $O(\frac{s^k}{k!}e^{-1/(ds)})$。

#### 3.3.3 二维通道中的横纵解耦与高阶修正主定理 {#zh-sec-3-3-3}

接下来把一维半空间核放回二维时变通道。设源项 $f(y,\eta,\tau)$ 在下壁 $\eta=0$ 与上壁 $\eta=1$ 处的第 $2k$ 阶法向导数迹为

$$
c_{2k}^{(0)}(x,\tau) := \partial_z^{2k}f(x,0,\tau), \qquad c_{2k}^{(1)}(x,\tau) := \partial_z^{2k}f(x,1,\tau).
$$

由第 1.2 节的横纵张量积分解 $H(s) = H_x^{\text{per}}(s)\otimes H_z^D(s) = e^{sd\partial_{xx}}\otimes H_z^D(s)$，当源项在壁面附近沿法向作偶次与奇次幂展开时，纵向算子 $H_z^D(s)$ 作用在偶次单项式上产生奇异核 $-d^k\widetilde{\mathcal{J}}_k^{(w)}(z,s)$（负号来自奇反射镜像源相减），而横向一维周期热半群 $e^{sd\partial_{xx}}$ 只作用在对应的壁面迹 $c_{2k}^{(w)}(\cdot, t_{n+1}-s)$ 上，生成平滑的横向演化壁迹：

$$
\gamma_k^{(w)}(x, s) := \Big(e^{sd\partial_{xx}}c_{2k}^{(w)}(\cdot,\, t_{n+1}-s)\Big)(x).
$$

要构造 $p$ 阶修正（令 $M = p - 1$），因外层已乘有 $s^k$ 量级的边界层核 $\widetilde{\mathcal{J}}_k^{(w)}(z,s)$，只需把光滑函数 $\gamma_k^{(w)}(x,s)$ 在滞后原点 $s = 0$（即步末时刻 $\tau = t_{n+1}$）展开到 $s^{M-k}$ 阶。将时间向后 Taylor 展开与横向热算子幂级数同时写出：

$$
c_{2k}^{(w)}(x, t_{n+1}-s) = \sum_{j=0}^{M-k} a_{k,j}^{(w)}(x)\,s^j + O(s^{M-k+1}), \qquad e^{sd\partial_{xx}} = \sum_{r=0}^{M-k} \frac{(sd)^r}{r!}\,\partial_{xx}^r + O(s^{M-k+1}),
$$

其中 $a_{k,j}^{(w)}(x) := \frac{(-1)^j}{j!}\partial_\tau^j c_{2k}^{(w)}(x, t_{n+1})$。按 $s$ 的同次幂 $q = r + j$ 合并乘积，即得 $\gamma_k^{(w)}(x,s) = \sum_{q=0}^{M-k}\alpha_{k,q}^{(w)}(x)\,s^q + R_{\gamma,k,M-k}(x,s)$，其中时空耦合壁系数为

$$
\alpha_{k,q}^{(w)}(x) := \frac{1}{q!}\Big[\big(d\partial_{xx} - \partial_\tau\big)^q c_{2k}^{(w)}\Big](x, t_{n+1}) = \sum_{r=0}^{q} \frac{d^r}{r!}\,\partial_{xx}^r a_{k,\,q-r}^{(w)}(x), \qquad
a_{k,j}^{(w)}(x) := \frac{(-1)^j}{j!}\,\partial_\tau^j c_{2k}^{(w)}(x, t_{n+1}).
$$

!!! theorem "定理 3.2（叠加近壁修正后的收敛阶恢复）"
    对设计阶 $p \ge 2$（代数精度 $d_{\text{alg}} \ge p - 1$）的单步或多步求积格式，取 $M = p - 1$，在未修正推进解 $u_{n+1}^{\text{raw}}$ 上叠加近壁短时亏量修正项：

    $$
    \boxed{
    u_{n+1}(x,z) = u_{n+1}^{\text{raw}}(x,z) + \delta u_n^{\text{BL}}(x,z), \qquad
    \delta u_n^{\text{BL}}(x,z) := -\sum_{w\in\{0,1\}}\sum_{k=0}^{p-1} d^k \sum_{q=0}^{p-1-k} \alpha_{k,q}^{(w)}(x)\,\mathcal{D}_Q\!\Big[s^q \widetilde{\mathcal{J}}_k^{(w)}(z, \cdot)\Big].
    }
    $$

    在保留完整边界层核、壁导数精确且启动步达到同阶精度的时间半离散分析下，若 $f \in C^{2p+2}(\bar D \times [0,T])$，则修正后的单步局部时间误差满足 $\big\lVert u(\cdot, t_{n+1}) - \big(H(h)u(\cdot,t_n) + Q_h[W_n] + \delta u_n^{\text{BL}}\big)\big\rVert_{L_\infty(D)} = O(h^{p+1})$；当空间网格与 FGT 容差充分解析近壁层时，$N_T = T/h$ 步全局误差在 $L_\infty(D)$ 与 $L_2(D)$ 范数下均恢复为 $O(h^p)$。

???+ proof "证明"

    取 $S=\max(h,\max_m s_m)=O(h)$（平稳 `AM-p` 为 $(p-1)h$，`AB-p` 预测为 $ph$），使 $[0,S]$ 同时覆盖积分区间 $[0,h]$ 与全部滞后节点。记被减去的奇异主部为

    $$
    W_{n,\text{sing}}^{(p-1)}(x,z,s) := -\sum_{w\in\{0,1\}}\sum_{k=0}^{p-1} d^k \sum_{q=0}^{p-1-k}\alpha_{k,q}^{(w)}(x)\,s^q\widetilde{\mathcal{J}}_k^{(w)}(z,s).
    $$

    由求积亏量泛函 $\mathcal{D}_Q$ 的线性性，修正后的单步时间误差拆为

    $$
    E_n^{\text{corr}} = \mathcal{D}_Q[W_n] - \mathcal{D}_Q\big[W_{n,\text{sing}}^{(p-1)}\big] = \mathcal{D}_Q\Big[W_{n,\text{reg}}^{(p-1)} - \sum_{w,k} d^k R_{\gamma,k,p-1-k}\widetilde{\mathcal{J}}_k^{(w)}\Big] + O\!\big(h e^{-1/(dS)}\big).
    $$

    消去 $\le 2p-2$ 阶的全部固壁偶次导数跳变后，剩余部分 $W_{n,\text{reg}}^{(p-1)}$ 中首个可能非零的偶次阶提升至 $k_0' = p$，对应边界层核 $\mathcal{J}_p(\zeta, s)$。连续应用命题 3.1(2) 的求导递推关系 $p$ 次，对一切 $s > 0$ 有

    $$
    \partial_s^p \mathcal{J}_p(\zeta, s) = \mathcal{J}_0(\zeta, s) = \operatorname{erfc}\!\left(\frac{\zeta}{\sqrt{4ds}}\right) \in [0, 1].
    $$

    这里有一处函数空间上的细节需要注意：对任意固定内点 $\zeta > 0$，当 $s\to 0^+$ 时 $\operatorname{erfc}(\zeta/\sqrt{4ds}) \to 0$，但在任意小的 $s > 0$ 下只要贴近壁面 $\zeta \to 0^+$ 就有 $\operatorname{erfc}(\zeta/\sqrt{4ds}) \to 1$，因此 $\sup_{\zeta>0}\operatorname{erfc}(\zeta/\sqrt{4ds}) = 1 \not\to 0$。这说明映射 $s \mapsto W_{n,\text{reg}}^{(p-1)}(\cdot, s)$ 在空间一致范数下在 $s=0$ 处并不连续，不属于经典的 $C^p([0,S]; L_\infty(D))$，不能直接套用抽象赋范空间上的连续导数求积余项定理。

    不过，若**先固定每个空间点 $(x,z) \in D$** 看标量函数 $s \mapsto W_{n,\text{reg}}^{(p-1)}(x,z,s)$，它的前 $p-1$ 阶时间导数在 $[0,S]$ 上绝对连续，第 $p$ 阶弱导数在 $(0,S)\times D$ 上受同一常数一致控制（即属于 Sobolev–Bochner 空间 $W^{p,\infty}((0,S); L_\infty(D))$）。对固定 $(x,z)$ 先用代数精度 $d_{\text{alg}} \ge p - 1$ 的一维有界弱导数 Peano 核余项公式，再对 $(x,z)\in D$ 取上确界，即可避开 $s=0$ 处的一致连续性障碍：

    $$
    \big\lVert \mathcal{D}_Q\big[W_{n,\text{reg}}^{(p-1)}\big] \big\rVert_{L_\infty(D)} \le C_p\,h^{p+1}\,\big\lVert \partial_s^p W_{n,\text{reg}}^{(p-1)} \big\rVert_{L^\infty((0,S)\times D)} = O(h^{p+1}).
    $$

    另一方面，壁迹 Taylor 余项在 $[0,S]$ 上满足 $\lvert R_{\gamma,k,p-1-k}(x,s)\widetilde{\mathcal{J}}_k^{(w)}(z,s)\rvert \le C s^{p-k}\cdot \frac{s^k}{k!} = O(h^p)$，经求积算子作用后同样不超过 $O(h^{p+1})$。最后利用收缩性 $\lVert H(h)\rVert_{L_\infty\to L_\infty} \le 1$ 累加 $N_T = T/h$ 步，即得全局 $O(h^p)$ 误差界。

!!! remark "注 3.2（截断上限取 $k\le p-1$ 与 $k\le p-2$ 的权衡）"
    定理 3.2 的求和取至 $k=p-1$；而注 3.1 指出 $k_0=p-1$ 的临界违约项至少在主项意义下不造成降阶，若其余临界项的可积性也成立，只求和至 $k\le p-2$ 已足以恢复 $p$ 阶。两者在数值微分条件数上差别显著：以六阶 `GL-3`（$p=6$）为例，取 $k\le 5$ 需要提取十阶法向导数 $c_{10}$，11 点 Lobatto 端点微分条件数达 $\kappa_{10,10}=1.86\times 10^9$ 且乘有 $(2/H)^{10}$；若改取 $k\le 4$ 则最高只需 $c_8$（$\kappa_{10,8}=8.77\times 10^8$，窗口因子 $(2/H)^8$）。离散树场 `pfield` 路径已对 $p=4$ 采用 $k\le 2$（第 4.5.1 节）；显式源路径若也统一改为 $k\le p-2$，可明显减轻高阶导数病态放大（当前代码未改，表 6.4 中 `GL-3` 的局部误差停滞是否源于此处有待验证）。

#### 3.3.4 闭式时间矩、壁面残差抵消与二阶/四阶具体展开式 {#zh-sec-3-3-4}

利用命题 3.1(2) 的原函数关系 $\mathcal{J}_m = \partial_s\mathcal{J}_{m+1}$，定理 3.2 中出现的全部时间积分都能通过有限步分部积分化为代数闭式，而且在固壁上自动消除闭型求积的右端点残差：

!!! theorem "定理 3.3（时间矩的闭式分部积分与本壁端点残差相消）"
    记时间矩为 $\mu_{k,q}(\zeta,h) := \int_0^h s^q\mathcal{J}_k(\zeta,s)\,ds$：

    1. **有限项闭式表达**：对任意整数 $k, q \ge 0$ 及 $\zeta \ge 0,\; h > 0$，无需数值时间积分，恒有

        $$
        \mu_{k,q}(\zeta, h) = \sum_{r=0}^{q} (-1)^r \frac{q!}{(q-r)!}\,h^{q-r}(4h)^{k+1+r}\,i^{2(k+1+r)}\operatorname{erfc}\!\left(\frac{\zeta}{\sqrt{4dh}}\right);
        $$

    2. **本壁端点残差代数相消**：当 $d_{\text{alg}} \ge p - 1$ 时，在壁面 $\zeta = 0$ 处有 $\mathcal{D}_Q[\mathcal{J}_0(0,\cdot)] = w_{\text{right}}$，而对一切 $1 \le k + q \le d_{\text{alg}}$ 恒有 $\mathcal{D}_Q[s^q\mathcal{J}_k(0,\cdot)] = 0$。因此，本壁半空间修正项在壁面处恰好给出

        $$
        \delta u_{n,\mathrm{self}}^{\text{BL}}(x, z_w) = -w_{\text{right}}\,f(x, z_w, t_{n+1}),
        $$

        与未修正解中零滞后项产生的 $+w_{\text{right}}f(x, z_w, t_{n+1})$ 精确抵消（采用双壁配对核时，壁面还会附带一项来自距离 $2$ 处镜像核的指数小量亏量）。

???+ proof "证明"

    - **性质 (1)**：由命题 3.1(2) 知 $\mathcal{J}_m(\zeta,s) = \partial_s\mathcal{J}_{m+1}(\zeta,s)$ 且 $\mathcal{J}_{m+1}(\zeta, 0^+) = 0$。当 $q=0$ 时直接积分得 $\mu_{k,0}(\zeta,h) = \mathcal{J}_{k+1}(\zeta,h)$；当 $q \ge 1$ 时分部积分给出递推

        $$
        \mu_{k,q}(\zeta,h) = h^q\mathcal{J}_{k+1}(\zeta,h) - q\,\mu_{k+1,\,q-1}(\zeta,h),
        $$

        展开 $q$ 步并代入 $\mathcal{J}_{k+1+r}$ 的定义式即得闭式和。

    - **性质 (2)**：在壁面 $\zeta = 0$ 处，当 $(k,q)=(0,0)$ 时，$s>0$ 处 $\mathcal{J}_0(0,s)=1$ 而 $s=0$ 处按定义为 $0$，故

        $$
        \mathcal{D}_Q\big[\mathcal{J}_0(0,\cdot)\big] = \int_0^h 1\,ds - \sum_{s_m > 0} w_m = h - (h - w_{\text{right}}) = w_{\text{right}}.
        $$

        当 $1 \le k+q \le d_{\text{alg}}$ 时，光滑多项式 $\frac{s^{k+q}}{k!}$ 在 $s=0$ 处本就为零，因此在全部求积节点 $s_m \ge 0$ 上都与 $s_m^q\mathcal{J}_k(0,s_m)$ 完全一致；由求积公式的 $d_{\text{alg}}$ 阶多项式精确性知其亏量恒为零。只剩 $(k,q)=(0,0)$ 项给出 $-w_{\text{right}}f(x,z_w,t_{n+1})$。

**具体展开实例（二阶梯形与四阶 Simpson）**：为直观看出定理 3.2 与定理 3.3 中各项的分工，以下壁 $w=0$ 的本壁半空间核（记 $\xi_h := z/\sqrt{4dh}$）为例写出低阶具体形式：

- **二阶梯形格式（$p=2,\; M=1$，$s_1=h, w_1=\frac{h}{2}$，$s_2=0, w_2=\frac{h}{2}$）**：指标集 $0 \le k + q \le 1$ 总共只有 $(0,0), (0,1), (1,0)$ 三项。代入定理 3.3(1) 得单侧修正项：

    $$
    \begin{aligned}
    \delta u_{n,\text{self}}^{\text{BL,trap}}(x,z) &= -f(x,0,t_{n+1})\,h\Big[4\,i^2\operatorname{erfc}(\xi_h) - \tfrac{1}{2}\operatorname{erfc}(\xi_h)\Big] \\
    &\quad - \big(d\partial_{xx}f - \partial_t f\big)(x,0,t_{n+1})\,h^2\Big[4\,i^2\operatorname{erfc}(\xi_h) - 16\,i^4\operatorname{erfc}(\xi_h) - \tfrac{1}{2}\operatorname{erfc}(\xi_h)\Big] \\
    &\quad - d\,\partial_{zz}f(x,0,t_{n+1})\,h^2\Big[16\,i^4\operatorname{erfc}(\xi_h) - 2\,i^2\operatorname{erfc}(\xi_h)\Big].
    \end{aligned}
    $$

    在壁面 $\xi_h = 0$ 处，利用 $i^0\operatorname{erfc}(0)=1,\; i^2\operatorname{erfc}(0)=\frac{1}{4},\; i^4\operatorname{erfc}(0)=\frac{1}{32}$ 口算即可验证：第一项方括号等于 $1 - \frac{1}{2} = +\frac{1}{2}$，恰好给出 $-\frac{h}{2}f(x,0,t_{n+1})$ 抵消梯形法右端点壁温残差；后两项方括号在 $\xi_h=0$ 处均精确等于 $0$。若源项满足 $f\rvert_w = 0$（如 Case 2），前两项自动归零，只剩第三行 $O(h^2)$ 的法向曲率修正项——这也解释了为何未修正二阶梯形在 Case 2 上已具二阶收敛率，但加上第三项后仍能把近壁误差常数进一步压低（见表 6.2 与表 6.10）。

- **四阶 Simpson 格式（$p=4,\; M=3$）**：指标集 $0 \le k + q \le 3$ 共含 $10$ 项（法向阶 $k=0,1,2,3$，最高用到 $i^8\operatorname{erfc}$）。当源项壁值为零但偶次导数非零（Case 2 或齐次 Dirichlet 下的 Fisher–KPP 反应源，$c_0 \equiv 0$）时，$k=0$ 的 $4$ 项自动为零，剩余 $k=1$ 的三项 $(1,0),(1,1),(1,2)$、$k=2$ 的两项 $(2,0),(2,1)$ 与 $k=3$ 的一项 $(3,0)$ 依次消去 $O(h^2)$、$O(h^3)$ 与临界 $O(h^4)$ 边界层亏量（离散树场下依据注 3.1 截断至 $k\le 2$ 共保留 $5$ 项），将全局收敛率从二阶恢复至完整的四阶。

## 4. 自适应四叉树与半线性耦合的数值实现 {#zh-sec-4}

### 4.1 重复积分互补误差函数的分段稳定计算 {#zh-sec-4-1}

六阶格式 `METH_GL3`（$M=5$）需要计算阶数至 $n_{\max} = 2(M+1) = 12$ 的 $i^n\operatorname{erfc}(\xi)$。直接按引理 3.2 做正向三项递推，在 $\xi \gtrsim 1$ 时会因异号相减迅速损失有效数字（见图 5.1(a)）[17, 18]。`forced_wall_bl:ierfc_vec` 按自变量区间分三段采用全正项算法：

1. **$0 \le \xi \le 1.25$**：$n=0$ 直接调用 `erfc`；$n \ge 1$ 将积分区间拆为 $[0, 1.4], [1.4, 3.2], [3.2, 5.6], [5.6, 9.2]$ 四段，用 `real128` 预计算的复合 16 点（共 64 点）Gauss–Legendre 求积计算引理 3.2 的正被积函数积分，并用高低位拆分求 $e^{-x^2}$ 以减小乘法舍入误差。
2. **$1.25 < \xi \le 6.8$**：取起始阶 $N_{\text{top}} = n_{\max} + \max(135, \lceil 320/\xi^2\rceil)$，执行全正系数的 Miller 逆向三项递推 [17, 18]：

    $$
    g_{m-2} = 2\xi\,g_{m-1} + 2m\,g_m \qquad (m = N_{\text{top}}, N_{\text{top}}-1, \dots, 1),
    $$

    中途以 $2^{\pm 256}$ 重标度防止指数溢出，最后用解析值 $i^{-1}\operatorname{erfc}(\xi)$ 归一化。

3. **$\xi > 6.8$**：直接置零（此时 $\operatorname{erfc}(6.8)$ 已小于 $7\times 10^{-22}$）。多步 `EAM-p` 的最大滞后为 $s_{\max} = (p-1)h$，近壁修正只作用于距上下固壁不超过

    $$
    Z_{\text{BL}} := 6.8\sqrt{4d\max(h, s_{\max})}
    $$

    的近壁带内的叶盒，并通过 64 槽位缓存表在同一树层、同一行号（同 `level`、`irow`）的叶盒之间复用求积亏量张量。

**核尾与幅值截断的误差说明**：定理 3.2 假设保留完整边界层核与全部 $k\le p-1$ 壁项，而实际代码还包含两处截断：一是 $\xi > 6.8$ 的核尾截断（例如常数源、梯形法在 $z=7\sqrt{4dh}$ 处省略的单步修正量约为 $2.01\times 10^{-23}h$，远低于双精度机器精度）；二是算法 4.2 Step 3 按相邻阶幅值比删去高阶项的策略。后者存在一个需要注意的缺陷：若源项满足 $c_0 = c_2 = 0$ 而 $c_4 \neq 0$（如 $f = z^4(1-z)^4$），低阶比较基准接近零时，默认规则可能把首个非零的 $c_4$ 项误判为发散项删去（修复方向见第 7.2 节）。

### 4.2 步内壁面时间采样与时间导数插值 {#zh-sec-4-2}

计算合成系数 $\alpha_{k,q}^{(w)}(x)$ 需要步末时刻的各阶时间导数 $a_{k,j}^{(w)}(x)$（$0 \le j \le p-1$），至少要有 $p$ 个互异时刻的一维壁切片。若只复用主 FGT 求积节点对应的时刻，开区间格式（如 `GL-2`、`GL-3`）在首步或独立单步调用时只有 $N_s = d_s + 1 < p$ 个时刻可用，时间导数阶数不足。

!!! theorem "命题 4.1（壁面时间采样点数不足引起的降阶）"
    设 $f\big\rvert_{z=0,1} \neq 0$ 且 $\partial_t^{d_s+1}f\big\rvert_{z=0,1} \neq 0$。若 $p$ 阶格式（$p \ge 4,\; d_{\text{alg}} \ge p - 1$）在单步 $[t_n, t_{n+1}]$ 内仅用 $N_s = d_s + 1 < p$ 个固定缩放节点插值壁面时间导数，则壁值时间插值余项为 $O(h^{d_s+1})$，乘以有界零阶壁核并积分一步后，会产生 $O(h^{d_s+2})$ 的局部修正误差；若仅首步欠采样，该误差经 $H(T-h)$ 传播至终态（实测影响见表 6.5 与图 6.4）。

为此，线性单步格式以及多步格式的单步启动阶段，统一在 $[t_n, t_{n+1}]$ 内取 $M + 1 = p$ 个第一类 Chebyshev–Lobatto 时刻提取一维壁面切片（算法 4.1，无需任何二维 FGT 调用）：

$$
\tau_r = t_n + \frac{1 + \cos(\pi r / M)}{2}\,h \qquad (r = 0, 1, \dots, M),
$$

其中整数步端点 $r=0$（$t_{n+1}$）与 $r=M$（$t_n$）通过壁切片缓存 $\mathcal{H}_{\text{wall}}$ 跨步复用；线性 `EAM3`、`EAM4` 进入平稳步后则直接取当前步末与前 $p-1$ 个整数步时刻（如 $t_{n+1}, t_n, t_{n-1}, t_{n-2}$）的缓存切片。

**极小步长下的时间戳匹配注意事项**：`bl_compute_alpha` 用切片的实际时间戳做缩放 Newton 均差，要求各切片时间戳互异。当前缓存匹配容差写为 $|S.\tau - \tau_r| \le 10^{-13}\max(1,|\tau_r|)$，未随步长 $h$ 缩放；当步长极小（如 $t_n=0,\; h=10^{-14}$）时，步初与步末均落入同一匹配容差内，若先存入步末切片，步初就会误复用同一时间戳导致均差分母为零（修复方向见第 7.2 节）。

---

**Algorithm 4.1** 步内 Chebyshev–Lobatto 壁面导数时间采样算法

---

&emsp;**procedure** $\mathrm{BUILD\_LOBATTO\_STEP\_SLICES}(f_{\text{st}},\, t_n,\, h,\, d,\, M,\, L_{\text{hint}},\, \mathcal{H}_{\text{wall}})$  
&emsp;&emsp;$\triangleright$ **Input**: 源函数 $f_{\text{st}}(x,z,t)$，步起点 $t_n$，步长 $h$，阶指标 $M = p - 1$，壁切片缓存 $\mathcal{H}_{\text{wall}}$  
&emsp;&emsp;$\triangleright$ **Output**: 步内 $M+1$ 个时刻的壁面导数切片 $\{S_r\}_{r=0}^M$（二维 FGT 调用数 $= 0$）  
&emsp;&emsp;$\triangleright$ **Step 1** 在步内 Chebyshev–Lobatto 节点上采集或复用一维壁切片  
&emsp;&emsp;**for** $r = 0, 1, \dots, M$ **do**  
&emsp;&emsp;&emsp;$\theta_r \leftarrow \frac{1}{2}\big(1 + \cos(\pi r / M)\big),\quad \tau_r \leftarrow t_n + \theta_r h$  
&emsp;&emsp;&emsp;**if** $r \in \{0, M\}$ **and** $\mathcal{H}_{\text{wall}}$ 中存在切片 $S$ 满足 $|S.\tau-\tau_r|\le 10^{-13}\max(1,|\tau_r|)$ 且分辨率与阶数达标 **then**  
&emsp;&emsp;&emsp;&emsp;$S_r \leftarrow S$（保留原时间戳 $S.\tau$）  
&emsp;&emsp;&emsp;**else**  
&emsp;&emsp;&emsp;&emsp;$S_r \leftarrow \mathrm{BL\_EXTRACT\_SLICE\_FUN}(f_{\text{st}},\, \tau_r,\, d,\, h,\, M,\, L_{\text{hint}})$  
&emsp;&emsp;&emsp;&emsp;**if** $\mathcal{H}_{\text{wall}}$ 存在 **and** $r \in \{0, M\}$ **then** 将端点切片 $S_r$ 存入 $\mathcal{H}_{\text{wall}}$ **end if**  
&emsp;&emsp;&emsp;**end if**  
&emsp;&emsp;**end for**  
&emsp;&emsp;$\triangleright$ **Step 2** 构造步末时刻的各阶时间导数  
&emsp;&emsp;在各切片时间戳互异时，对 $\{S_0, S_1, \dots, S_M\}$ 作缩放 Newton 均差，输出步末导数 $a_{k,j}^{(w)}(x)$  
&emsp;**end procedure**

---

### 4.3 近壁法向导数的差分窗口选取与粗步长截断 {#zh-sec-4-3}

!!! theorem "命题 4.2（Chebyshev–Lobatto 端点数值微分的窗口误差平衡与粗步长高阶项发散）"
    [19] 在近壁单侧区间 $[0, H]$ 上取 $N+1$ 个 Chebyshev–Lobatto 节点（实现取 $N = 10$），用伪谱微分矩阵计算第 $2k$ 阶法向导数 $\hat c_{2k}(H) = (2/H)^{2k}\sum_{j=0}^N D_N^{(2k)}(1, \xi_j)\tilde f(z_j)$（设函数值含相对误差 $\epsilon_{\text{eval}}$）：

    1. **截断误差与舍入误差的窗口平衡**：端点导数误差满足上界

        $$
        \big\lvert \hat c_{2k}(H) - f^{(2k)}(0) \big\rvert \;\le\; \left(\frac{2}{H}\right)^{2k}\left[ \sum_{m=N+1}^{\infty} \lvert a_m(H)\rvert\,\big\lvert T_m^{(2k)}(1) - (D_N^{(2k)}T_m)(1)\big\rvert \;+\; \kappa_{N,2k}\,\epsilon_{\text{eval}}\,\lVert f\rVert_{L^\infty[0,H]} \right],
        $$

        其中 $T_N^{(2k)}(1) = \prod_{r=0}^{2k-1}\frac{N^2 - r^2}{2r+1}$，矩阵行绝对值和条件数在 $N=10$ 时依次为

        $$
        \kappa_{10,2}=3.30\times 10^3,\quad \kappa_{10,4}=8.24\times 10^5,\quad \kappa_{10,6}=5.24\times 10^7,\quad \kappa_{10,8}=8.77\times 10^8,\quad \kappa_{10,10}=1.86\times 10^9.
        $$

        若谱截断项在候选窗口尺度上按 $A(H/\ell_z)^{N+1}$（$A>0$）衰减、函数幅值近似为 $F$，平衡方括号内两项给出最优窗口尺度 $H_{\text{bal}} \asymp \ell_z(\kappa_{N,2k}\epsilon_{\text{eval}} F / A)^{1/(N+1)}$（对次数 $\le N$ 的多项式谱截断项为零，不适用该渐近式；算法 4.2 在二进候选窗口序列 $H_p = 0.25\cdot 2^{-p}$ 上按实测谱尾 $\tau_p$ 与舍入项之和逐阶选取最优窗口）。

    2. **粗步长下短时渐近级数的发散截断**：以中心在壁面的窄高斯源 $e^{-\eta^2/\sigma^2}$ 为例，记无量纲步长比 $a := dh/\sigma^2$。当扩散长度超过源项特征宽度（$4dh > \sigma^2$，即 $4a > 1$）时，短时展开第 $k$ 阶壁项的幅值尺度与相邻阶比值为

        $$
        \mathcal{M}_k = a^k\,\frac{(2k)!}{k!\,(k+1)!}, \qquad \frac{\mathcal{M}_{k+1}}{\mathcal{M}_k} = \frac{2a(2k+1)}{k+2},
        $$

        高阶项随 $k$ 最终递增发散。因此粗步长下不能保留全部高阶项，需在相邻阶幅值开始增长时截断后续项（算法 4.2 Step 3）。

---

**Algorithm 4.2** 一维自适应横向加密与逐阶最优窗口壁导数提取算法

---

&emsp;**procedure** $\mathrm{ADAPTIVE\_WALL\_SLICE\_AND\_ALPHA}(f_{\text{st}},\, \{\tau_r\}_{r=0}^M,\, t_{n+1},\, d,\, h,\, L_{\max},\, M)$  
&emsp;&emsp;$\triangleright$ **Input**: 显式源函数或离散树场 `pfield` $f_{\text{st}}$，采样时刻 $\{\tau_r\}_{r=0}^M$，步末 $t_{n+1}$，参数 $(d, h, L_{\max}, M)$  
&emsp;&emsp;$\triangleright$ **Output**: 公共最细一维网格上的合成壁系数 $\alpha_{k,q}^{(w)}(x)$（$0 \le k + q \le M$）  
&emsp;&emsp;$\triangleright$ **Step 1** 一维横向分辨率检测  
&emsp;&emsp;**if** 输入为离散树场 `pfield` **then**  
&emsp;&emsp;&emsp;置 $M \leftarrow \min(M, 2)$；取近壁叶盒最深层 $L_x \in [4, 10]$（含显式外源 $g$ 时与下文探测层取较大者）  
&emsp;&emsp;**else if** 指定均匀网格 **then** 置 $L_x \leftarrow \min(14, \max(4, L_{\text{unif}}))$  
&emsp;&emsp;**else**  
&emsp;&emsp;&emsp;置初值 $L_x \leftarrow \max(4, L_{\text{hint}})$  
&emsp;&emsp;&emsp;**while** $L_x < L_{\max}$ **do**  
&emsp;&emsp;&emsp;&emsp;在四条近壁水平线上计算 8 点 Chebyshev 谱尾（$L_x \le 7$ 时另加 3 个盒内子探针）  
&emsp;&emsp;&emsp;&emsp;**if** 谱尾 $\le 10^{-11}\times\text{采样幅值}$ **then** **break** **else** $L_x \leftarrow L_x + 1$ **end if**  
&emsp;&emsp;&emsp;**end while**  
&emsp;&emsp;**end if**  
&emsp;&emsp;$\triangleright$ **Step 2** 提取法向偶次壁导数 $c_{2k}^{(w)}(x_i)$  
&emsp;&emsp;对每个横向节点 $x_i$ 与上下壁 $w \in \{0, 1\}$，采样零阶壁值 $c_0^{(w)}(x_i) \leftarrow f_{\text{st}}(x_i, z_w, \tau_r)$  
&emsp;&emsp;**if** 输入为离散树场 `pfield` **then**  
&emsp;&emsp;&emsp;直接采用第 4.5.1 节的平滑单窗口 $H_{\text{pf}}$ 与 11 点 Lobatto 微分矩阵计算 $c_{2k}^{(w)}(x_i)$（$1 \le k \le M$）  
&emsp;&emsp;**else**  
&emsp;&emsp;&emsp;沿二进窗口序列 $H_p = 0.25 \cdot 2^{-p}$ 采样 11 点 Lobatto 节点，记录幅值 $F_p$ 与谱尾 $\tau_p$  
&emsp;&emsp;&emsp;当达到候选上限、$H_p \le 3\times 10^{-4}$，或同时满足 $H_p \le H_{\text{BL}}$（取 $\max(1.6\sqrt{4d\max(h,10^{-12})},\, 2\times 10^{-3})$）且 $\tau_p \le 10^{-13}F_p$ 时停止缩窗  
&emsp;&emsp;&emsp;**for** $k = 1, \dots, M$ **do**  
&emsp;&emsp;&emsp;&emsp;筛选满足 $F_p \ge 0.05\max_q F_q$ 且 $\tau_p \le 10^{-3}F_p$ 的候选窗口（若为空则取最细窗口）  
&emsp;&emsp;&emsp;&emsp;$p_k^* \leftarrow \arg\min_p (2/H_p)^{2k}\big[0.05\,T_{10}^{(2k)}(1)\max(0, \tau_p - 16\epsilon_{\text{mach}}F_p) + \kappa_{10,2k}\epsilon_{\text{mach}}F_p\big]$  
&emsp;&emsp;&emsp;&emsp;$c_{2k}^{(w)}(x_i) \leftarrow (2/H_{p_k^*})^{2k}\,D_{10}^{(2k)}(1,:)\cdot \boldsymbol{f}_{p_k^*}$  
&emsp;&emsp;&emsp;**end for**  
&emsp;&emsp;**end if**  
&emsp;&emsp;$\triangleright$ **Step 3** 横向重采样、粗步长渐近截断与合成 $\alpha_{k,q}^{(w)}(x)$  
&emsp;&emsp;将各时刻切片统一延拓至最细层 $L_x^* = \max_r L_x(\tau_r)$，由时间均差算出 $a_{k,j}^{(w)}(x)$  
&emsp;&emsp;记各阶经验幅值尺度 $\widehat{\mathcal{M}}_k := \frac{(dh)^k}{(k+1)!}\lVert a_{k,0}^{(w)}\rVert_\infty$；若 $\lVert a_{0,0}^{(w)}\rVert_\infty > 10^{-12}$，置 $m_0 \leftarrow \lVert a_{0,0}^{(w)}\rVert_\infty$、$k_{\text{start}} \leftarrow 1$，否则置 $m_0 \leftarrow \max(\tfrac{1}{2}dh\lVert a_{1,0}^{(w)}\rVert_\infty,\, 10^{-30})$、$k_{\text{start}} \leftarrow 2$，并赋初值 $m_{\text{prev}} \leftarrow m_0$  
&emsp;&emsp;**for** $k = k_{\text{start}}, \dots, M$ **do**  
&emsp;&emsp;&emsp;**if** $\widehat{\mathcal{M}}_k > 1.25\,m_{\text{prev}}$ **then** 置一切 $k' \ge k$ 的高阶壁项为零并 **break** **end if**  
&emsp;&emsp;&emsp;**if** $\widehat{\mathcal{M}}_k > 10^{-14}m_0$ **then** $m_{\text{prev}} \leftarrow \max(\widehat{\mathcal{M}}_k,\, 0.05\,m_{\text{prev}})$ **end if**  
&emsp;&emsp;**end for**  
&emsp;&emsp;显式源在峰值与高阶谱尾较大单元处探测横向窗口，含离散树场切片且 $k\ge 1$ 时按扩散长度在 $[0.03, 0.18]$ 内取半宽  
&emsp;&emsp;对每组 $(k, j)$ 置初值 $\psi_0 \leftarrow a_{k,j}^{(w)}$，在局部窗口上用 11 点 Lobatto 二阶微分矩阵按 $\psi_{r+1} \leftarrow d\,\partial_{xx}\psi_r$ 递推  
&emsp;&emsp;若单阶增量满足 $\frac{dh}{r+1}\lVert\partial_{xx}\psi_r\rVert_\infty > 4\lVert\psi_r\rVert_\infty$，停止继续提取更高阶横向导数  
&emsp;&emsp;按 $\alpha_{k,q}^{(w)} = \sum_{r=0}^q \frac{1}{r!}\psi_{r}\big\rvert_{j=q-r}$ 累加输出  
&emsp;**end procedure**

---

### 4.4 近壁合成场的网格细分判据与容量溢出重算 {#zh-sec-4-4}

!!! theorem "命题 4.3（同叶盒相加相消与单侧细分的误差对比）"
    设未修正场与修正项之和满足 $u_{\text{raw}} + \delta = u_{\text{smooth}} + R$，其中光滑真解部分为 $u_{\text{smooth}}$，时间余项满足 $\lVert R\rVert_\infty = O(h^{p+1})$。若在同一叶盒 $B$ 的节点上直接相加，插值场为 $I_B(u_{\text{raw}} + \delta) = I_B u_{\text{smooth}} + I_B R$，非解析边界层主部在节点上先行抵消；反之，若将未修正叶盒 $I_B u_{\text{raw}}$ 二进延拓至更细的子盒 $C$，却在子盒节点上重新精确计算 $\delta$（单侧加密），则会额外引入误差项 $(I_C - I_B)\delta$，由反三角不等式知子盒上的合成误差满足下界：

    $$
    \big\lVert \big(I_B u_{\text{raw}} + I_C\delta\big) - u_{\text{smooth}} \big\rVert_{L^\infty(C)} \;\ge\; \big\lVert (I_C - I_B)\delta \big\rVert_{L^\infty(C)} - \big\lVert (I - I_B)u_{\text{smooth}} \big\rVert_{L^\infty(C)} - \big\lVert I_B R \big\rVert_{L^\infty(C)}.
    $$

    当 $\delta$ 本身含陡峭边界层（如 $O(h)$ 量级的零阶壁修正）而 $B$ 已能解析光滑总场 $u_{\text{smooth}}$ 时，单侧细分反而会把误差放大到 $\lVert (I_C - I_B)\delta\rVert_\infty$ 量级（实测对比见表 6.9）。

因此，记特征边界层厚度为 $\delta_{\text{char}} := \sqrt{4dS}$（$S=\max(h,\max_m s_m)$），并记边长 $w_B$ 的叶盒 $B$ 上任意 $8\times 8$ 节点场 $V$（对应 Chebyshev 系数矩阵 $c = V_{\text{v2c}}\,V\,V_{\text{v2c}}^\top$）的尾系数指标为 $\tau_V(B) := w_B\big(\max_{i\in\{7,8\},\,1\le j\le 8}\lvert c_{i,j}\rvert + \max_{1\le i\le 8,\,j\in\{7,8\}}\lvert c_{i,j}\rvert\big)$。`bl_apply_to_field` 在自适应网格（`uniform_lev == 0` 且 `tol_tree > 0`）上先算出近壁叶盒的 $\delta u_B^{\text{BL}}$；当叶盒宽度满足 $w_B \le 4\delta_{\text{char}}$ 时，分别记 $V = u_{\text{raw}}|_B + \delta u_B^{\text{BL}}$ 与 $V = \delta u_B^{\text{BL}}$ 的尾指标为 $\tau_{\text{sum}}(B)$ 和 $\tau_{\delta u}(B)$，先检查**同盒合成场**的谱尾判据：

$$
\tau_{\text{sum}}(B) \le \max\!\big(\varepsilon_{\text{tree}} R,\; 0.25\,\tau_{\delta u}(B)\big), \qquad
R = \max\!\left(\lVert u_{\text{raw}}\rVert_{2,\text{quad}},\; \Big(\sum_B \lvert B\rvert \frac{1}{64}\sum_{i=1}^{64}\lvert\delta u_{B,i}\rvert^2\Big)^{1/2},\; 10^{-14}\right).
$$

满足上式时直接保留父盒，不再作子盒细分探测，从而保留同节点上的边界层相消。

**容量不足自动扩容重算**：底层包装器 `apply_moi_fgt` 首次调用算子时采用保守增层 `nadd = max(0, min(cfg%extra_levels, cfg%max_lev - nlp))`，且在未达 `max_lev` 时置 `clamp_level = .false.`。若单步局部加密跨度超出 `nadd` 导致内核返回 `ADAPTIVE_CAPACITY`（`status = 2`），且当前最深层 `nlp < cfg%max_lev`，包装器会将该次失败调用计入总调用数与 FGT 耗时，随后放开增层至 `extra_levels = cfg%max_lev - nlp`（并按 `cfg%clamp_at_max_lev`，默认 `.true.`）自动重算一次。

---

**Algorithm 4.3** 结合近壁短时误差修正的裁剪 MOI-FGT 单步推进算法

---

&emsp;**procedure** $\mathrm{FORCED\_HEAT\_STEP\_WALL\_CORR}(T_n,\, u_n,\, f_{\text{st}},\, t_n,\, h,\, d,\, \{s_m, w_m\}_{m=1}^{N_q},\, p,\, \varepsilon_{\text{FGT}},\, \varepsilon_{\text{tree}},\, L_{\max},\, \mathcal{H}_{\text{wall}})$  
&emsp;&emsp;$\triangleright$ **Input**: 2:1 平衡物理树场 $(T_n, u_n)$，源函数 $f_{\text{st}}$，步长 $h=\Delta t$，求积节点 $\{s_m, w_m\}$，设计阶 $p$（置 $M \leftarrow p - 1$）  
&emsp;&emsp;$\triangleright$ **Output**: 下一时刻平衡树场 $(T_{n+1}, u_{n+1})$（Poisson/FMM 调用 $= 0$，额外二维 FGT 调用 $= 0$）  
&emsp;&emsp;$\triangleright$ **Step 1** 左端合并与二维裁剪 MOI-FGT 求积  
&emsp;&emsp;**if** 求积节点含左端点 $s_1 = h$ **then**  
&emsp;&emsp;&emsp;合并调用 1 次 `apply_moi_fgt` 计算 $H(h)\big(u_n + w_{\text{left}} f_{\text{st}}(\cdot, t_n)\big)$  
&emsp;&emsp;**else**  
&emsp;&emsp;&emsp;单独调用 1 次 `apply_moi_fgt` 计算齐次项 $H(h)u_n$  
&emsp;&emsp;**end if**  
&emsp;&emsp;**for** 其余正滞后节点 $s_m > 0$ **do**  
&emsp;&emsp;&emsp;调用 `apply_moi_fgt`（若遇 `ADAPTIVE_CAPACITY` 自动扩容重算）求得 $w_m H(s_m)f_{\text{st}}(\cdot, t_{n+1}-s_m)$  
&emsp;&emsp;**end for**  
&emsp;&emsp;在公共 2:1 平衡并集树上累加全部传播项与右端点项 $w_{\text{right}} f_{\text{st}}(\cdot, t_{n+1})$，得 $(T_{\text{raw}}, u_{\text{raw}})$  
&emsp;&emsp;$\triangleright$ **Step 2** 提取一维壁面切片并合成系数 $\alpha_{k,q}^{(w)}(x)$  
&emsp;&emsp;**if** 单步格式或启动步 **then** 调用算法 4.1 获取步内 $p$ 个 Lobatto 时刻壁切片  
&emsp;&emsp;**else** 从 $\mathcal{H}_{\text{wall}}$ 读取 $t_{n+1}, t_n, \dots, t_{n+2-p}$ 共 $p$ 个整数时刻壁切片 **end if**  
&emsp;&emsp;调用算法 4.2 计算 $\alpha_{k,q}^{(w)}(x)$（$0 \le k + q \le M$）  
&emsp;&emsp;$\triangleright$ **Step 3** 保相消近壁修正叠加与树粗化  
&emsp;&emsp;在近壁带 $\operatorname{dist}(z,\{0,1\}) \le 6.8\,\delta_{\text{char}}$ 内的叶盒上计算修正值 $\delta u_B^{\text{BL}}$  
&emsp;&emsp;**if** 自适应模式（`uniform_lev == 0` 且 $\varepsilon_{\text{tree}} > 0$）**then**  
&emsp;&emsp;&emsp;对满足 $w_B \le 4\delta_{\text{char}}$ 且 $\tau_{\text{sum}}(B) \le \max(\varepsilon_{\text{tree}}R,\, 0.25\,\tau_{\delta u}(B))$ 的叶盒保留不分裂  
&emsp;&emsp;&emsp;对其余超容差近壁叶盒做四叉细分与跨缝 2:1 平衡延拓，并在新叶盒上重算 $\delta u^{\text{BL}}$  
&emsp;&emsp;**end if**  
&emsp;&emsp;同节点相加 $u \leftarrow u_{\text{raw}} + \delta u^{\text{BL}}$；若开启 `coarsen_step` 且 $\varepsilon_{\text{tree}} > 0$，调用 `field_coarsen` 输出 $(T_{n+1}, u_{n+1})$  
&emsp;**end procedure**

---

### 4.5 离散树场壁导数、二次反应项抗混叠与外推格式 `EAM4-PEC` {#zh-sec-4-5}

当非线性源项只以分片双七次 Chebyshev 四叉树场 `pfield` 的形式给出（$f_n = \mathcal{N}(u_n, t_n)$）时，求解器采用以下三项数值处理：

#### 4.5.1 离散树场光滑差分窗口与 $k \le 2$ 截断 {#zh-sec-4-5-1}

离散分片多项式跨叶盒边界存在高阶导数微小跳变，若逐点切换二进差分窗口会在横向剖面上产生折角。代码对 `pfield` 源统一采用随扩散厚度平滑变化的窗口宽度：

$$
H_{\text{pf}} = \min\!\Big(0.25,\; \max\!\big(0.055,\; 2.4\sqrt{4d\max(h, 10^{-12})}\big)\Big).
$$

在未触及上界 $0.25$ 时，$(\sqrt{4dh}/H_{\text{pf}})^{2k} \le 2.4^{-2k} < 1$。与此同时，在最小窗口 $H_{\text{pf}} = 0.055$ 处，提取六阶法向导数（$k=3$）对盒间跳变的放大倍数为 $(2/H_{\text{pf}})^6\kappa_{10,6} \approx 1.21\times 10^{17}$，比四阶导数（$k=2$）恶化约 $8.4\times 10^4$ 倍。依据**注 3.1**，四阶格式（$p=4$）的临界阶 $k_0' = 3$ 主项不造成降阶，因此实现将离散 `pfield` 的法向导数提取阶上限固定为 $k \le 2$（只提取 $c_0, c_2, c_4$）。该设置专为 $K=8$ 叶盒上的 $p \le 4$ 格式设计；更高阶格式需要更高阶光滑表示或专门的壁导数重构。

#### 4.5.2 四子盒过采样抗混叠与逐点隐式二次方程求根 {#zh-sec-4-5-2}

在 8 点第一类 Chebyshev 零点上，四次模态 $u = T_4(\xi)$ 的平方满足恒等式

$$
T_4^2(\xi) = \frac{1}{2} + \frac{1}{2}T_8(\xi),
$$

而 $T_8(\xi)$ 在全部 8 个零点上恰好为零，直接在原节点上逐点求平方会把 $T_4^2(\xi)$ 误认作常数 $\frac{1}{2}$。为此，`eval_aligned_reaction` 在自适应网格未达最大层且树容差为正时，先将候选叶盒延拓至 **4 个 $8\times 8$ 子盒（共 256 个子盒节点）** 上计算二次反应项并检查子盒插值残差：一维 14 次多项式 $q - I_8[q] \in \mathbb{P}_{14}$ 不可能在 16 个互异子盒零点上全为零，故精确算术下不会漏检二次混叠模态。

对于逐点隐式策略 `SEMI_IMPLICIT_PT`（反应源 $\gamma u(1-u)+g$），每个节点上的右端点隐式关系化为标量二次方程（记 $\alpha = h b_0^{\text{AM}}$）：

$$
\Phi(u) := \alpha\gamma u^2 + (1-\alpha\gamma)u = c_{\text{rhs}}.
$$

当 $\lvert\alpha\gamma\rvert \le 10^{-30}$ 时直接取 $u = c_{\text{rhs}}$；否则在判别式为正时选取满足 $\Phi'(u_+) > 0$（即 $\alpha\gamma\to 0$ 时连续退化回显式解）的物理分支，并用无异号相减的分段 Citardauq 公式求根。

#### 4.5.3 三点外推预测–校正格式 `EAM4-PEC` {#zh-sec-4-5-3}

对于含空间导数的非线性项（如对流项 $-\boldsymbol{u}\cdot\nabla\theta$），右端点不再能逐节点代数解耦。经典预测–校正格式 `AB4–AM4` 每步需调用 **5 次 FGT**，比线性 `EAM4` 的 3 次多出 2 次：一是显式 `EAB4` 多一项滞后 $H(4h)f_{n-3}$，二是左端点 $s_1=h$ 处 $b_1^{\text{AB}} \neq b_1^{\text{AM}}$，预测步必须把 $H(h)u_n$ 与 $H(h)f_n$ 拆成两次调用以便校正步重新赋权。

为把平稳步调用数降回 3 次，本文构造了**同权三点外推 $\mathrm{PECE}$ 格式 `EAM4-PEC`**（`SEMI_PC_EAM`，算法 4.4；前 2 步由第 2.2 节的 Richardson–Simpson 启动器启动）。如第 1.1 与 2.2 节所述，当前代码和实验仅在 Fisher–KPP 反应源上实现并测试了该格式，梯度型对流源尚待后续扩展。在平稳步中，算法先读取前 3 层历史源 $\{f_n, f_{n-1}, f_{n-2}\}$ 与对应壁切片 $\{S_n, S_{n-1}, S_{n-2}\}$，用 **3 次 `MOI_CLIP` 调用**合成预测与校正共用的历史传播和：

$$
S_{\text{hist}} = H(h)\!\left(u_n + \frac{19}{24}h f_n\right) - \frac{5}{24}h\,H(2h)f_{n-1} + \frac{1}{24}h\,H(3h)f_{n-2}.
$$

随后分两步更新右端点（**0 次额外 FGT**）：

- **预测步（$\mathrm{P}$）**：用三点外推构造右端源与壁切片

    $$
    f_{n+1}^{(0)} = 3f_n - 3f_{n-1} + f_{n-2}, \qquad S_{n+1}^{(0)} = 3S_n - 3S_{n-1} + S_{n-2}
    $$

    （若有给定外源 $g$，零阶壁迹直接取 $g\rvert_w$），合成近壁修正 $\delta u^{\text{BL},(0)}$ 后得预测解 $u_{n+1}^{(0)} = S_{\text{hist}} + \frac{9}{24}h f_{n+1}^{(0)} + \delta u^{\text{BL},(0)}$（外推误差 $e_f^{(0)} = O(h^3)$ 乘以 $\frac{9}{24}h$ 后对预测态的贡献为 $O(h^4)$）。

- **校正与更新步（$\mathrm{ECE}$）**：计算 $f_{n+1}^{(1)} = \mathcal{N}(u_{n+1}^{(0)}, t_{n+1})$ 并从 `pfield` 提取更新壁切片 $S_{n+1}^{(1)}$（$k\le 2$），复用同一个 $S_{\text{hist}}$ 组装校正解 $u_{n+1} = S_{\text{hist}} + \frac{9}{24}h f_{n+1}^{(1)} + \delta u^{\text{BL},(1)}$（按配置粗化；右端反应项扰动不超过 $\frac{9}{24}h L_f\lVert e_u^{(0)}\rVert$），最后求值 $f_{n+1} = \mathcal{N}(u_{n+1}, t_{n+1})$ 与 $S_{n+1}$ 推入历史队列。

整步只需 **2 次非线性项求值与 3 次 MOI-FGT 调用**；无容量重试时，$N_T \ge 2$ 步全时程总调用数为 $2\times 5 + 3(N_T - 2) = 3N_T + 4$（$N_T=128$ 时共 `388` 次）。

---

**Algorithm 4.4** Fisher–KPP 反应源的无 Newton 三点外推 $\mathrm{PECE}$ 四阶多步算法（`EAM4-PEC`）

---

&emsp;**procedure** $\mathrm{STEP\_SEMILINEAR\_EAM4\_PEC}(u_n,\, \{f_n, f_{n-1}, f_{n-2}\},\, \{S_n, S_{n-1}, S_{n-2}\},\, \mathcal{N},\, t_n,\, h,\, d,\, \varepsilon_{\text{FGT}},\, \varepsilon_{\text{tree}})$  
&emsp;&emsp;$\triangleright$ **Input**: 当前树场 $u_n$，前 3 层历史源 $\{f_n, f_{n-1}, f_{n-2}\}$ 与壁切片 $\{S_n, S_{n-1}, S_{n-2}\}$（截断 $k \le 2$）  
&emsp;&emsp;$\triangleright$ **Output**: 下一时刻四阶树场 $u_{n+1}$、新源场 $f_{n+1}$ 与新壁切片 $S_{n+1}$（无容量重试时 MOI-FGT $= 3$，Newton/FMM $= 0$）  
&emsp;&emsp;$\triangleright$ **Step 1** 计算预测与校正共享的历史半群和（3 次裁剪 MOI-FGT）  
&emsp;&emsp;$W_1 \leftarrow H(h)\big(u_n + \frac{19}{24}h f_n\big),\quad W_2 \leftarrow H(2h)f_{n-1},\quad W_3 \leftarrow H(3h)f_{n-2}$  
&emsp;&emsp;在公共平衡并集树上合成 $S_{\text{hist}} \leftarrow W_1 - \frac{5}{24}h W_2 + \frac{1}{24}h W_3$  
&emsp;&emsp;$\triangleright$ **Step 2** 三点外推预测步（$\mathrm{P}$，0 次额外 FGT）  
&emsp;&emsp;$f_{n+1}^{(0)} \leftarrow 3f_n - 3f_{n-1} + f_{n-2},\quad S_{n+1}^{(0)} \leftarrow 3S_n - 3S_{n-1} + S_{n-2}$（若有显式外源 $g$，置零阶壁值 $c_0 \leftarrow g\rvert_w$）  
&emsp;&emsp;由 $\{S_{n-2}, S_{n-1}, S_n, S_{n+1}^{(0)}\}$ 计算近壁修正 $\delta u^{\text{BL},(0)}$  
&emsp;&emsp;$u_{n+1}^{(0)} \leftarrow S_{\text{hist}} + \frac{9}{24}h f_{n+1}^{(0)} + \delta u^{\text{BL},(0)}$  
&emsp;&emsp;$\triangleright$ **Step 3** 显式校正与历史队列更新（$\mathrm{ECE}$，0 次额外 FGT）  
&emsp;&emsp;计算预测源 $f_{n+1}^{(1)} \leftarrow \mathcal{N}(u_{n+1}^{(0)}, t_{n+1})$（自适应候选叶用 4 子盒 256 点检查二次混叠残差）  
&emsp;&emsp;从离散树场提取更新壁切片 $S_{n+1}^{(1)}$（$k \le 2$），生成校正近壁修正 $\delta u^{\text{BL},(1)}$  
&emsp;&emsp;$u_{n+1} \leftarrow S_{\text{hist}} + \frac{9}{24}h f_{n+1}^{(1)} + \delta u^{\text{BL},(1)}$；若开启 `coarsen_step` 且 $\varepsilon_{\text{tree}} > 0$，执行 `field_coarsen`  
&emsp;&emsp;求值终态源 $f_{n+1} \leftarrow \mathcal{N}(u_{n+1}, t_{n+1})$ 并提取壁切片 $S_{n+1}$，推入历史滑动窗口  
&emsp;**end procedure**

---

## 5. 数值实验 I：单元测试、相容源收敛、移动热斑与单胞耗时基准 {#zh-sec-5}

全部实验在单线程环境（`OMP_NUM_THREADS = 1`，MSYS2 UCRT64 `gfortran 16.1.0`）下运行。编译产出的 `libmoi_forced.a`、`forced_check.exe` 与 `forced_driver.exe` 经 `nm` 符号扫描确认，含 `fmm`、`poisson` 或 `laplace_fmm` 的椭圆求解符号数均为 **`0`**。全篇时间收敛曲线统一采用标准对数坐标（左侧细步长、右侧粗步长）。

### 5.1 运行时检查、特殊函数与多项式精确性测试 {#zh-sec-5-1}

开启数组越界等全量运行时检查（`-O0 -g -fcheck=all`）运行 `forced_check.exe selftest`，依次检验四倍精度 `real128` 特殊函数 `ierfc_vec(0..14, xi)` 与闭式矩 $\mu_{k,q}$ 互验、$L=18$ 深层四叉树壁导数精度（综合指标取绝对误差和相对误差的最大值）、三项针对性回归断言、多树线性组合，以及粗步长 $N_T=4$ 下多项式型 Duhamel 被积函数的代数精确性：

```text
IERFC_QUAD128_OK max_abs= 3.331E-16 max_rel= 1.223E-15
MOMENT_MU_QUAD128_OK max_err= 6.939E-18
DEEP_L18_DERIV_OK rel_err= 1.402E-08
AUDIT_TIMESLICE_OK ord_gl2= 4.749 ord_gl3= 6.288
AUDIT_SPATIAL_OK hiwave_c4_rel= 7.687E-09 spot_lev_x=9 spot_c2_rel= 1.947E-12
AUDIT_SEMILINEAR_OK bub_alias_err= 1.335E-10 pos_branch_u= 0.188549
TREE_ALGEBRA_OK err= 3.747E-16 coarsened_leaves=4
ROBUST_GUARDS_OK twin_leaves=145 spike_err= 3.242E-07
POLY_EXACT TRAP(deg1) steady_calls=1 err_inf= 7.103E-14 wall= 6.028E-17
POLY_EXACT GL1(deg1) steady_calls=2 err_inf= 7.105E-14 wall= 4.628E-17
POLY_EXACT EAM3(deg2) steady_calls=2 err_inf= 6.897E-14 wall= 4.488E-17
POLY_EXACT SIMP(deg3) steady_calls=2 err_inf= 6.853E-14 wall= 4.885E-17
POLY_EXACT EAM4(deg3) steady_calls=3 err_inf= 6.853E-14 wall= 5.226E-17
POLY_EXACT GL3(deg5) steady_calls=4 err_inf= 6.847E-14 wall= 4.186E-17
SELFTEST_PASS
```

![图 5.1：重复积分互补误差函数正向递推与分段无相消算法的相对误差对比（左）及归一化近壁短时求积亏量核剖面（右）。](../../../assets/moi-fgt-forced/figures/fig_wall_corr_special_fn.png)

图 5.1(a) 显示，在 $[0, 5.5]$ 的 111 个等距采样点上，直接正向三项递推的最大相对误差在 10 阶约为 `1.04e-3`，在 14 阶升至约 `2.00`；分段无相消算法在 $[0, 6]$ 的 121 个等距采样点、0 至 14 阶上的最大绝对误差为 `3.331e-16`，参考值大于 `1e-25` 时的最大相对误差为 `1.223e-15`。闭式矩 $\mu_{k,q}$ 与四倍精度数值积分的最大偏差为 `6.939e-18`。

当被积函数在时间上为严格 $m$ 次多项式且满足壁面相容条件时，上述六组格式在粗步长 $N_T = 4$ 下的采样最大误差介于 `6.847e-14` 与 `7.105e-14` 之间，与命题 2.1 一致。

### 5.2 多模态相容源时间收敛与四档容差扫描 {#zh-sec-5-2}

取 $d=0.2,\;T=0.2,\;\varepsilon_{\text{FGT}}=10^{-12}$，构造含奇次竖直模态 $\sin(\pi z),\,\sin(3\pi z)$（满足无穷阶壁面相容条件）的精确解：

$$
u_{\text{ex}}(x,z,t) = \cos(15t+0.3)\big[\sin(2\pi x)+0.5\cos(4\pi x)\big]\sin(\pi z) + 0.4\sin(25t)\cos(2\pi x)\sin(3\pi z).
$$

**表 5.1** 多模态相容振荡源（`P1_modal`，$d=0.2,\;T=0.2,\;\varepsilon_{\text{FGT}}=10^{-12}$）下七种格式的收敛阶与边界残差。

|时间格式|步数 $N_T$|$\Delta t$|每步 FGT（总调用）|步末物理叶|$\lVert e\rVert_{L_\infty}$|观测阶|$\lVert e\rVert_{L_2}$|观测阶|壁温 / 周期缝残差|总耗时|
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
|梯形 / EAM2（2 阶）|4|`0.05`|1 (4)|1039|`1.199e-01`|—|`4.536e-02`|—|`2.32e-15` / `1.35e-14`|0.45s|
||8|`0.025`|1 (8)|1024|`2.988e-02`|2.00|`1.139e-02`|1.99|`2.48e-15` / `3.22e-15`|0.88s|
||16|`0.0125`|1 (16)|1024|`7.458e-03`|2.00|`2.848e-03`|2.00|`2.43e-15` / `3.00e-15`|2.51s|
||32|`0.00625`|1 (32)|1024|`1.864e-03`|2.00|`7.120e-04`|2.00|`3.72e-15` / `2.89e-15`|5.20s|
||64|`0.003125`|1 (64)|1024|`4.659e-04`|2.00|`1.780e-04`|2.00|`3.10e-15` / `3.11e-15`|17.86s|
|中点 GL-1（2 阶）|4|`0.05`|2 (8)|1024|`6.015e-02`|—|`2.264e-02`|—|`2.66e-15` / `7.99e-15`|0.57s|
||8|`0.025`|2 (16)|1024|`1.496e-02`|2.01|`5.691e-03`|1.99|`2.43e-15` / `3.11e-15`|1.80s|
||16|`0.0125`|2 (32)|1024|`3.731e-03`|2.00|`1.424e-03`|2.00|`2.94e-15` / `2.89e-15`|4.86s|
||32|`0.00625`|2 (64)|1024|`9.319e-04`|2.00|`3.560e-04`|2.00|`3.30e-15` / `2.89e-15`|13.11s|
|EAM3（3 阶）|4|`0.05`|2 (10)|1216|`6.529e-02`|—|`2.649e-02`|—|`2.13e-15` / `2.60e-14`|1.02s|
||8|`0.025`|2 (18)|1024|`1.055e-02`|2.63|`4.295e-03`|2.62|`2.61e-15` / `3.55e-15`|1.81s|
||16|`0.0125`|2 (34)|1024|`1.481e-03`|2.83|`6.164e-04`|2.80|`2.54e-15` / `3.11e-15`|4.58s|
||32|`0.00625`|2 (66)|1024|`1.953e-04`|2.92|`8.268e-05`|2.90|`3.38e-15` / `3.22e-15`|11.63s|
||64|`0.003125`|2 (130)|1024|`2.503e-05`|2.96|`1.071e-05`|2.95|`3.06e-15` / `3.22e-15`|28.40s|
|Simpson Lobatto-3（4 阶）|4|`0.05`|2 (8)|1024|`1.775e-03`|—|`7.301e-04`|—|`2.40e-15` / `1.24e-14`|0.94s|
||8|`0.025`|2 (16)|1024|`1.177e-04`|3.91|`4.639e-05`|3.98|`2.58e-15` / `3.77e-15`|2.19s|
||16|`0.0125`|2 (32)|1024|`7.464e-06`|3.98|`2.912e-06`|3.99|`2.82e-15` / `3.22e-15`|5.80s|
||32|`0.00625`|2 (64)|1024|`4.682e-07`|3.99|`1.822e-07`|4.00|`3.47e-15` / `3.00e-15`|15.06s|
||64|`0.003125`|2 (128)|1024|`2.929e-08`|4.00|`1.139e-08`|4.00|`3.06e-15` / `3.11e-15`|30.83s|
|Gauss GL-2（4 阶）|4|`0.05`|3 (12)|1024|`1.177e-03`|—|`4.862e-04`|—|`8.75e-15` / `5.77e-15`|1.12s|
||8|`0.025`|3 (24)|1024|`7.836e-05`|3.91|`3.092e-05`|3.98|`3.05e-15` / `2.55e-15`|2.89s|
||16|`0.0125`|3 (48)|1024|`4.975e-06`|3.98|`1.941e-06`|3.99|`6.34e-15` / `2.11e-15`|6.87s|
||32|`0.00625`|3 (96)|1024|`3.121e-07`|3.99|`1.215e-07`|4.00|`2.99e-15` / `2.89e-15`|19.55s|
|EAM4（4 阶）|4|`0.05`|3 (14)|1438|`4.462e-02`|—|`1.918e-02`|—|`2.19e-15` / `8.57e-14`|1.71s|
||8|`0.025`|3 (26)|1066|`4.184e-03`|3.41|`2.064e-03`|3.22|`2.37e-15` / `5.33e-15`|2.66s|
||16|`0.0125`|3 (50)|1024|`3.884e-04`|3.43|`1.692e-04`|3.61|`2.50e-15` / `3.55e-15`|6.38s|
||32|`0.00625`|3 (98)|1024|`2.947e-05`|3.72|`1.210e-05`|3.81|`3.56e-15` / `3.11e-15`|16.77s|
||64|`0.003125`|3 (194)|1024|`2.026e-06`|3.86|`8.091e-07`|3.90|`3.20e-15` / `3.11e-15`|35.97s|
|Gauss GL-3（6 阶）|4|`0.05`|4 (16)|1054|`8.201e-06`|—|`3.809e-06`|—|`2.55e-15` / `1.57e-14`|1.95s|
||8|`0.025`|4 (32)|1024|`1.478e-07`|5.79|`6.563e-08`|5.86|`5.74e-15` / `4.88e-15`|4.42s|
||16|`0.0125`|4 (64)|1024|`2.388e-09`|5.95|`1.051e-09`|5.96|`4.10e-15` / `3.00e-15`|12.09s|
||32|`0.00625`|4 (128)|1024|`3.750e-11`|5.99|`1.653e-11`|5.99|`3.13e-15` / `2.66e-15`|28.00s|

![图 5.2：多模态相容源时间收敛阶、Case 1 的四档 FGT 与树容差扫描与工作精度图。](../../../assets/moi-fgt-forced/figures/fig_time_convergence.png)

表 5.1 显示，各格式随时间加密均趋近各自设计阶：最细区间上 `EAM4` 的 $L_\infty$ 与 $L_2$ 观测阶分别为 `3.86` 和 `3.90`，`SIMPSON` 在 $N_T=64$ 达 `2.929e-08`，`GL3` 在 $N_T=32$ 达 `3.750e-11`。左端点合并使 `TRAP` 每步 FGT 调用从 `2` 次减为 **`1` 次**，终点误差差值仅 `2.22e-16`。

图 5.2(b) 另取 Case 1（$T=0.1$），同步设置树容差 `max(1e-13, 0.1 × eps_fgt)`。在四档 FGT 容差下，`GL-3` 取 64 步的采样最大误差依次为 `4.20e-08`、`3.73e-10`、`1.66e-12`、`1.08e-14`。同一容差下误差随步数略有累积，例如 `eps_fgt = 1e-4` 时 `SIMPSON` 的误差从 16 步的 `3.04e-8` 增至 128 步的 `1.64e-7`。

### 5.3 跨周期接缝移动热斑自适应演化与相容半线性验证 {#zh-sec-5-3}

考察两类空间局域化移动热斑算例，均开启近壁修正（`wall_bl_corr = .true.`），取 $\varepsilon_{\text{FGT}} = 10^{-12}$，$\varepsilon_{\text{tree}} = 10^{-13}$，$d=0.02,\; T=0.40$，热斑中心轨迹、宽度与周期镜像平方距离为

$$
\begin{aligned}
&x_c(t) = 0.80 + t, \qquad z_c(t) = 0.50 + 0.14\sin(4\pi t), \qquad \sigma = 0.065, \\[4pt]
&\tilde r_m^2 := \big(\operatorname{mod}(x,1) - \operatorname{mod}(x_c(t),1) - m\big)^2 + \big(z - z_c(t)\big)^2.
\end{aligned}
$$

1. **零初值移动高斯外源驱动**（表 5.2）：从 $u_0 \equiv 0$ 出发，取外源（$\tilde r_m^2 < 42\sigma^2$ 截断）

    $$
    f(x,z,t) = 10(1+0.3\cos 10t)\sin^2(\pi z)\sum_{m=-1}^1 \exp\!\big(-\tilde r_m^2/\sigma^2\big),
    $$

    其中 $\sin^2(\pi z)$ 使固壁处函数值为零，但截断高斯覆盖固壁时二阶法向导数非零；独立参考解由 $192\times 192$ Fourier–Sine 谱配 64 段 8 点 Gauss 积分给出（谱自收敛残差 `2.82e-16`）。

2. **跨 $x=0\equiv 1$ 周期接缝的制造解算例**（表 5.3、图 5.3）：取精确解与纵向包络（`tests/forced_driver.f90:134` 注释写 $m=-2..2$，实际循环为 $m=-1..1$）

    $$
    u_{\text{ex}}(x,z,t) = (1+0.3\cos 12t)\,W(z)\sum_{m=-1}^1 \exp\!\big(-\tilde r_m^2/\sigma^2\big), \qquad W(z) = 256z^4(1-z)^4,
    $$

    包络在 $z=0,1$ 处满足 $c_0=c_2=0$ 而四阶导数非零，制造源取 $f = \partial_t u_{\text{ex}} - d\Delta u_{\text{ex}}$，在 $161\times 161$ 单元中心网格上统计误差。

**表 5.2** 零初值、移动高斯外源驱动的局域热斑（对比独立 Fourier–Sine 谱参考解）的动态自适应时间收敛阶。

|时间格式|步数 $N_T$|$\Delta t$|每步 FGT（总调用）|步末物理叶|$\lVert e\rVert_{L_\infty}$|观测阶|$\lVert e\rVert_{L_2}$|观测阶|壁温 / 周期缝残差|总耗时|
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
|梯形 / EAM2（2 阶）|8|`0.05`|1 (8)|844|`3.893e-02`|—|`2.808e-03`|—|`4.74e-11` / `6.12e-12`|1.26s|
||16|`0.025`|1 (16)|784|`1.026e-02`|1.92|`7.149e-04`|1.97|`4.38e-11` / `8.70e-12`|1.83s|
||32|`0.0125`|1 (32)|796|`2.598e-03`|1.98|`1.792e-04`|2.00|`4.34e-11` / `8.58e-12`|5.10s|
||64|`0.00625`|1 (64)|790|`6.514e-04`|2.00|`4.481e-05`|2.00|`4.35e-11` / `7.73e-11`|8.52s|
|EAM3（3 阶）|8|`0.05`|2 (18)|826|`2.060e-02`|—|`1.620e-03`|—|`3.90e-11` / `6.07e-12`|2.18s|
||16|`0.025`|2 (34)|790|`3.846e-03`|2.42|`2.845e-04`|2.51|`4.40e-11` / `8.90e-12`|4.11s|
||32|`0.0125`|2 (66)|793|`6.005e-04`|2.68|`4.301e-05`|2.73|`4.36e-11` / `8.57e-12`|8.61s|
||64|`0.00625`|2 (130)|796|`8.473e-05`|2.83|`5.953e-06`|2.85|`4.29e-11` / `7.73e-11`|17.25s|
|Simpson（4 阶）|8|`0.05`|2 (16)|793|`1.034e-03`|—|`8.086e-05`|—|`4.26e-11` / `7.46e-12`|2.11s|
||16|`0.025`|2 (32)|796|`7.996e-05`|3.69|`5.900e-06`|3.78|`4.34e-11` / `8.68e-12`|4.19s|
||32|`0.0125`|2 (64)|796|`5.228e-06`|3.93|`3.793e-07`|3.96|`4.33e-11` / `8.57e-12`|9.51s|
||64|`0.00625`|2 (128)|796|`3.291e-07`|3.99|`2.383e-08`|3.99|`4.29e-11` / `7.73e-11`|18.59s|
|Gauss GL-2（4 阶）|8|`0.05`|3 (24)|787|`6.815e-04`|—|`5.355e-05`|—|`4.40e-11` / `7.88e-11`|3.24s|
||16|`0.025`|3 (48)|781|`5.319e-05`|3.68|`3.927e-06`|3.77|`4.34e-11` / `8.69e-12`|5.22s|
||32|`0.0125`|3 (96)|754|`3.484e-06`|3.93|`2.528e-07`|3.96|`4.33e-11` / `7.73e-11`|15.12s|
||64|`0.00625`|3 (192)|727|`2.194e-07`|3.99|`1.589e-08`|3.99|`4.29e-11` / `7.73e-11`|22.45s|

**表 5.3** 跨 $x=0\equiv 1$ 周期接缝移动热斑（$d=0.02,\; T=0.40$）在动态自适应四叉树上的收敛表现。

|时间格式|步数 $N_T$|$\Delta t$|每步 FGT（总调用）|步末物理叶|$\lVert e\rVert_{L_\infty}$|观测阶|$\lVert e\rVert_{L_2}$|观测阶|壁温 / 周期缝残差|总耗时|
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
|梯形 / EAM2（2 阶）|8|`0.05`|1 (8)|1225|`2.148e-01`|—|`1.520e-02`|—|`3.47e-11` / `1.38e-11`|1.94s|
||16|`0.025`|1 (16)|898|`5.897e-02`|1.86|`4.021e-03`|1.92|`2.41e-11` / `1.58e-11`|2.60s|
||32|`0.0125`|1 (32)|841|`1.515e-02`|1.96|`1.015e-03`|1.99|`1.27e-11` / `1.94e-11`|6.75s|
||64|`0.00625`|1 (64)|802|`3.814e-03`|1.99|`2.541e-04`|2.00|`2.01e-11` / `1.86e-11`|10.11s|
|EAM3（3 阶）|8|`0.05`|2 (18)|1519|`1.320e-01`|—|`1.020e-02`|—|`6.24e-12` / `1.20e-11`|3.66s|
||16|`0.025`|2 (34)|1021|`2.648e-02`|2.32|`2.046e-03`|2.32|`1.30e-11` / `1.19e-11`|6.41s|
||32|`0.0125`|2 (66)|922|`4.393e-03`|2.59|`3.328e-04`|2.62|`3.20e-12` / `1.16e-11`|12.36s|
||64|`0.00625`|2 (130)|817|`6.444e-04`|2.77|`4.789e-05`|2.80|`1.92e-11` / `1.28e-11`|22.40s|
|Simpson（4 阶）|8|`0.05`|2 (16)|1243|`1.076e-02`|—|`7.822e-04`|—|`1.19e-11` / `1.13e-11`|3.31s|
||16|`0.025`|2 (32)|967|`9.196e-04`|3.55|`6.313e-05`|3.63|`7.12e-13` / `1.49e-11`|5.83s|
||32|`0.0125`|2 (64)|850|`6.283e-05`|3.87|`4.165e-06`|3.92|`3.05e-12` / `1.33e-11`|12.71s|
||64|`0.00625`|2 (128)|805|`4.004e-06`|3.97|`2.631e-07`|3.98|`2.60e-12` / `1.29e-11`|23.34s|
|EAM4（4 阶）|8|`0.05`|3 (26)|1633|`9.680e-02`|—|`8.017e-03`|—|`6.95e-12` / `1.36e-11`|5.71s|
||16|`0.025`|3 (50)|1210|`1.804e-02`|2.42|`1.333e-03`|2.59|`8.19e-12` / `1.14e-11`|10.33s|
||32|`0.0125`|3 (98)|982|`2.191e-03`|3.04|`1.535e-04`|3.12|`3.07e-12` / `1.31e-11`|20.04s|
||64|`0.00625`|3 (194)|904|`1.996e-04`|3.46|`1.362e-05`|3.49|`9.71e-12` / `1.31e-11`|33.07s|

![图 5.3：跨周期接缝移动热源在动态 2:1 平衡四叉树上的网格自动加密与尾迹粗化演化。](../../../assets/moi-fgt-forced/figures/fig_moving_spot_adaptive.png)

自适应网格在 $N_T=64$ 时仅用 **`805` 片物理叶**（占均匀 L6 树 $4096$ 叶的 `19.7%`；图 5.3 右图为 $N_T=32$ 时的 `850` 叶快照）追踪热斑平稳穿越周期接缝，$x=0.80$ 处的初始加密区在热斑离开后自动粗化回 L3 叶盒。

表 5.3 中，`EAM4` 在 $N_T=64$（$\Delta t=0.00625$）处的观测阶仅为 `3.46`（$L_\infty$）/ `3.49`（$L_2$），误差 `1.996e-04` 约为同步数 `SIMPSON`（`4.004e-06`）的 `50` 倍。原因在于热斑移速 $v_x=1$、宽度 $\sigma=0.065$，多步 `EAM4` 的历史插值窗口跨越 $3\Delta t = 0.01875 \approx 0.29\sigma$（$N_T=8$ 时达 $3\Delta t \approx 2.3\sigma$），对快速平移窄源的时间多项式逼近明显粗于单步 $[0,\Delta t]$ 内部求积；同时包络 $W(z)=256z^4(1-z)^4$ 满足 $c_0=c_2=0,\;c_4\neq 0$，还可能触发第 4.1 节所述的按相邻幅值比截断。归档未包含更细步数以确认其渐近四阶表现。

表 5.4 进一步检验相容制造源下半线性 `AM2`/`AM4`（平稳每步 $s-1 = 1, 3$ 次 FGT）与 `AB2–AM2`/`AB4–AM4`（预测步 $s+1 = 3, 5$ 次、校正步 0 次额外 FGT）的自启动收敛阶：

**表 5.4** 相容制造源下半线性反应扩散四种耦合策略的收敛阶与每步 FGT 调用验证。

|半线性推进策略|步数 $N_T$|$\Delta t$|平稳步 FGT（总调用）|步末物理叶|$\lVert e\rVert_{L_\infty}$|观测阶|壁温残差|单步耗时 (ms)|
|---|---:|---:|---:|---:|---:|---:|---:|---:|
|半线性 AM2（逐点隐式求根）|8|`0.025`|1 (8)|1024|`3.243e-02`|—|`2.70e-15`|174.2|
||16|`0.0125`|1 (16)|1024|`8.113e-03`|2.00|`2.40e-15`|221.2|
||32|`0.00625`|1 (32)|1024|`2.029e-03`|2.00|`3.34e-15`|206.7|
||64|`0.003125`|1 (64)|1024|`5.072e-04`|2.00|`2.95e-15`|267.9|
||128|`0.001563`|1 (128)|1024|`1.268e-04`|2.00|`2.10e-15`|196.9|
|半线性 AB2–AM2（预测–校正）|8|`0.025`|3 (22)|1024|`2.621e-02`|—|`4.73e-15`|258.3|
||16|`0.0125`|3 (46)|1024|`7.148e-03`|1.87|`2.75e-15`|418.7|
||32|`0.00625`|3 (94)|1024|`1.892e-03`|1.92|`3.44e-15`|407.0|
||64|`0.003125`|3 (190)|1024|`4.888e-04`|1.95|`3.40e-15`|704.1|
||128|`0.001563`|3 (382)|1024|`1.244e-04`|1.97|`2.13e-15`|600.1|
|半线性 AM4（逐点隐式求根）|8|`0.025`|3 (28)|15574|`4.432e-03`|—|`1.43e-14`|3382.5|
||16|`0.0125`|3 (52)|11452|`4.173e-04`|3.41|`8.30e-15`|4300.9|
||32|`0.00625`|3 (100)|1024|`3.197e-05`|3.71|`3.32e-15`|626.7|
||64|`0.003125`|3 (196)|1024|`2.210e-06`|3.85|`2.95e-15`|565.0|
||128|`0.001563`|3 (388)|1024|`1.452e-07`|3.93|`2.12e-15`|592.5|
|半线性 AB4–AM4（预测–校正）|8|`0.025`|5 (40)|16384|`3.997e-03`|—|`1.43e-14`|4210.7|
||16|`0.0125`|5 (80)|12697|`3.288e-04`|3.60|`8.02e-15`|7062.8|
||32|`0.00625`|5 (160)|1024|`2.763e-05`|3.57|`3.43e-15`|850.8|
||64|`0.003125`|5 (320)|1024|`2.041e-06`|3.76|`3.41e-15`|1066.5|
||128|`0.001563`|5 (640)|1024|`1.393e-07`|3.87|`2.06e-15`|1061.0|

注 1（逐点隐式求根）：表 5.4 中 `AM2` 与 `AM4` 进入第 4.5.2 节的二次分支后，先用 Citardauq 公式选取物理分支作为初值并检查残差；若未达容差，最多执行 12 次阻尼 Newton 修正（归档未记录逐节点迭代次数）。

注 2（粗步长耗时来源）：两种四阶格式在 $N_T=8,16$ 时单步耗时达 `3.38–7.06 s`，到 $N_T=32$ 降至 `626.7 / 850.8 ms`。这一跃变并非源于根盒 Fourier 与平面波分支切换：本例 $d=T=0.2$，$N_T=8$（$\Delta t=0.025$）与 $N_T=16$（$\Delta t=0.0125$）下全部正滞后 $s=i\Delta t$ 对应的核宽 $\delta = 4ds \ge 0.010$ 均高于切换阈值 $\delta_c \approx 0.00905$，全部调用均走根盒 Fourier 分支，且同步长的 `AM2` 单步仅耗 `174.2–221.2 ms`。`data/current.json` 显示，直接原因是粗步长下自适应网格大幅膨胀：`AM4` 在 $N_T=8,16$ 步末叶数达 `15574` 与 `11452`（FGT 耗时 `2760.4 / 3701.4 ms`），`AB4–AM4` 达 `16384`（L7 满树）与 `12697`（FGT 耗时 `3879.2 / 6626.4 ms`）；加密至 $N_T\ge 32$ 后叶数回落至 `1024`（FGT 耗时 `384.1–889.4 ms`）。粗步长下究竟由 Richardson–Simpson 启动子步、预测外推过冲还是二次抗混叠探测触发了网格膨胀，归档未记录子步统计，需后续分项计时确认。

### 5.4 完整受迫时间步相对单胞双周期 FGT 的墙钟倍数基准 {#zh-sec-5-4}

以同网格 $1\times 1$ 单胞双周期 `UNIT_PERIODIC` 为 `1.00×` 基准（L5 多级平面波区中位数 `86.72 ms`，L4 纯近场区 `8.99 ms`），轮换配对计时结果列于表 5.5 与图 5.4：

**表 5.5** 完整受迫时间步相对 $1\times 1$ 单胞双周期 FGT 的墙钟时间倍数与非 FGT 开销占比。

|完整时间步格式与配置|时间阶|每步 FGT calls|L5 平面波区：单步 ms（单胞倍数）|L4 近场加密区：单步 ms（单胞倍数）|二维移动斑自适应树：单步 ms（非 FGT 占比）|
|---|:---:|---:|---:|---:|---:|
|无源单步对照 `H(dt)u_n`（`MOI_CLIP`）|—|1|222.66（**2.58×**）|19.51（**2.20×**）|210.06（非 FGT `0.0%`）|
|**梯形 / EAM2（左端合并，`MOI_CLIP`）**|$O(\Delta t^2)$|1|222.27（**2.76×**）|21.70（**2.43×**）|245.07（非 FGT `16.5%`）|
|梯形 / EAM2（未合并分离调用，`MOI_CLIP`）|$O(\Delta t^2)$|2|426.83（**5.14×**）|40.44（**4.59×**）|372.29（非 FGT `11.2%`）|
|梯形 / EAM2（左端合并，未裁剪 `MOI_FULL`）|$O(\Delta t^2)$|1|327.06（**3.97×**）|30.19（**3.41×**）|301.65（非 FGT `12.6%`）|
|中点 GL-1（开区间，`MOI_CLIP`）|$O(\Delta t^2)$|2|351.18（**4.30×**）|40.59（**4.57×**）|309.73（非 FGT `12.5%`）|
|**EAM3（左端合并，`MOI_CLIP`）**|$O(\Delta t^3)$|2|357.93（**4.41×**）|48.41（**5.40×**）|392.98（非 FGT `13.1%`）|
|**Simpson Lobatto-3（左端合并，`MOI_CLIP`）**|$O(\Delta t^4)$|2|351.23（**4.44×**）|45.09（**5.12×**）|401.01（非 FGT `21.5%`）|
|Simpson Lobatto-3（未裁剪 `MOI_FULL`）|$O(\Delta t^4)$|2|541.31（**6.20×**）|60.18（**6.76×**）|510.15（非 FGT `15.7%`）|
|Gauss GL-2（开区间，`MOI_CLIP`）|$O(\Delta t^4)$|3|682.84（**8.39×**）|62.59（**7.19×**）|458.24（非 FGT `17.4%`）|
|**EAM4（左端合并，`MOI_CLIP`）**|$O(\Delta t^4)$|3|607.51（**7.14×**）|74.31（**8.43×**）|519.93（非 FGT `11.8%`）|

注 1（配对比值与中位数）：表 5.5 中“单胞倍数”取同批次内与各自交替运行计时的 $1\times 1$ 单胞双周期 FGT 耗时配对比值之中位数，单步毫秒数则单独取中位数。由于轮换计时期间单胞基准自身存在批内漂移，若直接用单步中位数除以全局单胞基准中位数（L5 为 `86.72 ms`），会与表中配对倍数相差最高约 8%：例如 L5 合并梯形步 `222.27 ms` 直接折算为 `2.56×`，表面低于无源对照 `222.66 ms`，而同批配对倍数为 `2.76×`（高于无源对照的 `2.58×`）。归档未单独保存各变体对应的单胞基准中位数及极值区间。

注 2（表 5.5 与表 6.11 的参数差异）：两表虽同为 1024 叶均匀 L5 网格，但测试参数不同。表 5.5（`bench_step`）取 $d=0.2,\; \Delta t=2.5\times 10^{-4}$（$\delta=2.0\times 10^{-4}$）、$\varepsilon_{\text{FGT}}=10^{-12}$；表 6.11（`bench_wall_corr`）取 $d=0.15,\; \Delta t=2.5\times 10^{-3}$（$\delta=1.5\times 10^{-3}$）、$\varepsilon_{\text{FGT}}=10^{-10}$。更宽的热核与更宽松的容差所需平面波阶数和活跃层数更少，因此表 6.11 中梯形步 FGT 耗时为 `123.17 ms` 而非 `222.27 ms`。

![图 5.4：完整受迫时间步相对单胞 FGT 的墙钟倍数（左）与移动斑自适应树单步分项耗时分解（右）。](../../../assets/moi-fgt-forced/figures/fig_step_cost_multiples.png)

单步总耗时取决于 FGT 调用次数、核宽与树操作开销：1 次调用的二阶梯形完整步为 **`2.43×–2.76×`** 单胞时间（左端合并省去 `47.9%`，`MOI_CLIP` 较 `MOI_FULL` 再省 `32.0%`）；2 次调用的四阶 `SIMPSON` 为 **`4.44×–5.12×`** 单胞时间；3 次调用的四阶 `EAM4` 在 L5 上为 **`7.14×`** 单胞时间。

## 6. 数值实验 II：非相容源阶数恢复、分项检验与 Fisher–KPP 演化 {#zh-sec-6}

### 6.1 相容源与非相容源全格式对比（Case 1–Case 3） {#zh-sec-6-1}

沿用第 3.1 节参数（$d = 0.2,\; T = 0.1,\; u_0 \equiv 0,\; \omega = 20,\; \phi_0 = 0.4,\; \varepsilon_{\text{FGT}} = 10^{-12}$），对比关闭与开启近壁短时修正时全部 7 种格式在 Case 1、Case 2、Case 3 上的收敛表现（表 6.1–表 6.3，图 6.1–图 6.2）。

**表 6.1** Case 1 相容源（$f_1 = \cos(20t+0.4)\cos(2\pi x)\sin(2\pi z)$）开启近壁修正前后的一致性检验。

|时间格式|步数 $N_T$|每步(总) FGT|未修正 $\lVert e\rVert_{L_\infty}$ (阶)|开启修正 $\lVert e\rVert_{L_\infty}$ (阶)|前后绝对差值|壁温残差|
|---|---:|---:|---:|---:|---:|---:|
|TRAP (2 阶)|16|1 (16)|`8.643e-05` (2.00)|`8.643e-05` (2.00)|`4.34e-18`|`3.19e-16`|
||64|1 (64)|`5.401e-06` (2.00)|`5.401e-06` (2.00)|`4.34e-18`|`3.21e-16`|
||128|1 (128)|`1.350e-06` (2.00)|`1.350e-06` (2.00)|`6.07e-18`|`3.22e-16`|
|EAM3 (3 阶)|16|2 (34)|`2.397e-06` (2.98)|`2.397e-06` (2.98)|`3.47e-18`|`3.13e-16`|
||32|2 (66)|`3.006e-07` (3.00)|`3.006e-07` (3.00)|`0.00e+00`|`3.06e-16`|
||64|2 (130)|`3.758e-08` (3.00)|`3.758e-08` (3.00)|`0.00e+00`|`3.21e-16`|
|SIMPSON (4 阶)|8|2 (16)|`8.255e-08` (—)|`8.255e-08` (—)|`8.67e-19`|`3.14e-16`|
||16|2 (32)|`5.175e-09` (4.00)|`5.175e-09` (4.00)|`2.60e-18`|`3.07e-16`|
||32|2 (64)|`3.237e-10` (4.00)|`3.237e-10` (4.00)|`7.81e-18`|`3.11e-16`|
||64|2 (128)|`2.024e-11` (4.00)|`2.024e-11` (4.00)|`7.81e-18`|`3.22e-16`|
|GL-2 (4 阶)|8|3 (24)|`5.502e-08` (—)|`5.502e-08` (—)|`8.67e-19`|`2.80e-16`|
||16|3 (48)|`3.449e-09` (4.00)|`3.449e-09` (4.00)|`8.67e-19`|`3.12e-16`|
||32|3 (96)|`2.158e-10` (4.00)|`2.158e-10` (4.00)|`2.60e-18`|`3.53e-16`|
||64|3 (192)|`1.348e-11` (4.00)|`1.348e-11` (4.00)|`2.60e-18`|`3.19e-16`|
|GL-3 (6 阶)|4|4 (16)|`1.016e-09` (—)|`1.016e-09` (—)|`2.60e-18`|`9.11e-17`|
||8|4 (32)|`1.567e-11` (6.02)|`1.567e-11` (6.02)|`0.00e+00`|`3.26e-16`|
||16|4 (64)|`2.440e-13` (6.01)|`2.440e-13` (6.01)|`0.00e+00`|`2.65e-16`|

**表 6.2** Case 2 抛物剖面源（$f_2 = \cos(20t+0.4)z(1-z)$，$f_2\rvert_w=0,\; \partial_{zz}f_2\rvert_w \neq 0$）开启近壁修正前后的收敛阶对比。

|时间格式|步数 $N_T$|每步(总) FGT|修正前 $\lVert e\rVert_{L_\infty}$ (阶)|**修正后 $\lVert e\rVert_{L_\infty}$ (阶)**|修正前 $\lVert e\rVert_{L_2}$ (阶)|**修正后 $\lVert e\rVert_{L_2}$ (阶)**|修正后壁温残差|
|---|---:|---:|---:|---:|---:|---:|---:|
|TRAP (2 阶)|16|1 (16)|`7.80e-06` (2.00)|`7.82e-06` (**2.00**)|`6.02e-06` (2.00)|`6.02e-06` (**2.00**)|`1.70e-16`|
||64|1 (64)|`4.87e-07` (2.00)|`4.89e-07` (**2.00**)|`3.76e-07` (2.00)|`3.77e-07` (**2.00**)|`1.01e-15`|
||128|1 (128)|`1.22e-07` (2.00)|`1.22e-07` (**2.00**)|`9.40e-08` (2.00)|`9.42e-08` (**2.00**)|`2.03e-15`|
|GL-1 (2 阶)|8|2 (16)|`1.56e-05` (—)|`1.57e-05` (—)|`1.21e-05` (—)|`1.20e-05` (—)|`3.40e-16`|
||32|2 (64)|`9.74e-07` (2.00)|`9.77e-07` (**2.00**)|`7.52e-07` (2.00)|`7.53e-07` (**2.00**)|`1.90e-15`|
||64|2 (128)|`2.44e-07` (2.00)|`2.44e-07` (**2.00**)|`1.88e-07` (2.00)|`1.88e-07` (**2.00**)|`1.19e-14`|
|EAM3 (3 阶)|32|2 (66)|`1.83e-07` (2.97)|`1.83e-07` (**2.97**)|`1.30e-07` (2.96)|`1.33e-07` (**2.97**)|`3.22e-17`|
||64|2 (130)|`2.31e-08` (2.98)|`2.31e-08` (**2.99**)|`1.68e-08` (2.95)|`1.67e-08` (**2.99**)|`4.14e-17`|
||128|2 (258)|`5.83e-09` (1.99)|`2.90e-09` (**2.99**)|`2.23e-09` (2.91)|`2.10e-09` (**2.99**)|`1.16e-13`|
||256|2 (514)|`1.46e-09` (2.00)|`3.64e-10` (**3.00**)|`3.19e-10` (2.81)|`2.63e-10` (**3.00**)|`5.68e-17`|
||512|2 (1026)|`3.56e-10` (2.04)|`4.55e-11` (**3.00**)|`5.13e-11` (2.64)|`3.29e-11` (**3.00**)|`3.44e-17`|
|SIMPSON (4 阶)|8|2 (16)|`1.99e-07` (—)|`1.26e-08` (—)|`4.60e-08` (—)|`9.89e-09` (—)|`4.24e-17`|
||16|2 (32)|`4.89e-08` (2.02)|`7.89e-10` (**4.00**)|`9.23e-09` (2.32)|`6.22e-10` (**3.99**)|`3.81e-17`|
||32|2 (64)|`1.21e-08` (2.02)|`4.93e-11` (**4.00**)|`1.91e-09` (2.27)|`3.90e-11` (**3.99**)|`4.10e-17`|
||64|2 (128)|`2.98e-09` (2.02)|`3.09e-12` (**4.00**)|`3.99e-10` (2.26)|`2.45e-12` (**4.00**)|`4.80e-17`|
||128|2 (256)|`7.30e-10` (2.03)|`1.94e-13` (3.99†)|`8.37e-11` (2.25)|`1.52e-13` (4.01†)|`3.77e-17`|
|GL-2 (4 阶)|8|3 (24)|`1.01e-07` (—)|`8.43e-09` (—)|`2.52e-08` (—)|`6.60e-09` (—)|`7.08e-18`|
||16|3 (48)|`2.46e-08` (2.03)|`5.26e-10` (**4.00**)|`4.99e-09` (2.34)|`4.15e-10` (**3.99**)|`3.37e-17`|
||32|3 (96)|`6.09e-09` (2.02)|`3.29e-11` (**4.00**)|`1.03e-09` (2.28)|`2.60e-11` (**3.99**)|`6.32e-15`|
||64|3 (192)|`1.49e-09` (2.03)|`2.05e-12` (**4.00**)|`2.14e-10` (2.26)|`1.63e-12` (**4.00**)|`2.75e-14`|
|EAM4 (4 阶)|16|3 (50)|`2.72e-07` (1.98)|`5.26e-08` (**3.76**)|`7.79e-08` (3.07)|`4.13e-08` (**3.74**)|`4.09e-17`|
||32|3 (98)|`6.73e-08` (2.02)|`3.53e-09` (**3.90**)|`1.37e-08` (2.50)|`2.78e-09` (**3.89**)|`4.77e-17`|
||64|3 (194)|`1.66e-08` (2.02)|`2.27e-10` (**3.95**)|`2.78e-09` (2.30)|`1.80e-10` (**3.95**)|`4.73e-17`|
||128|3 (386)|`4.11e-09` (2.02)|`1.44e-11` (**3.98**)|`5.78e-10` (2.27)|`1.14e-11` (**3.98**)|`3.75e-17`|
|GL-3 (6 阶)|4|4 (16)|`9.56e-08` (—)|`9.81e-11` (—)|`2.32e-08` (—)|`7.52e-11` (—)|`6.99e-16`|
||8|4 (32)|`2.34e-08` (2.03)|`1.53e-12` (**6.01**)|`4.76e-09` (2.29)|`1.20e-12` (**5.97**)|`4.60e-17`|
||16|4 (64)|`5.77e-09` (2.02)|`3.94e-14` (5.27†)|`9.86e-10` (2.27)|`2.05e-14` (5.87†)|`5.96e-15`|
||32|4 (128)|`1.42e-09` (2.02)|`4.76e-15` (3.05†)|`2.06e-10` (2.26)|`1.61e-15` (3.67†)|`3.90e-17`|

**表 6.3** Case 3 非零固壁源（$f_3 = \cos(20t+0.4)$，$f_3\rvert_w \neq 0$）开启近壁修正前后的收敛阶与固壁温度残差对比。

|时间格式|步数 $N_T$|每步(总) FGT|修正前 $\lVert e\rVert_{L_\infty}$ (阶)|**修正后 $\lVert e\rVert_{L_\infty}$ (阶)**|**修正后 $\lVert e\rVert_{L_2}$ (阶)**|修正前壁温残差|**修正后壁温残差**|
|---|---:|---:|---:|---:|---:|---:|---:|
|TRAP (2 阶)|8|1 (8)|`4.47e-03` (—)|`7.27e-05` (—)|`5.00e-05` (—)|`4.61e-03`|`8.82e-16`|
||32|1 (32)|`1.08e-03` (1.03)|`4.54e-06` (**2.00**)|`3.12e-06` (**2.00**)|`1.15e-03`|`9.94e-15`|
||64|1 (64)|`5.26e-04` (1.04)|`1.13e-06` (**2.00**)|`7.79e-07` (**2.00**)|`5.76e-04`|`2.62e-14`|
||128|1 (128)|`2.53e-04` (1.06)|`2.84e-07` (**2.00**)|`1.95e-07` (**2.00**)|`2.88e-04`|`1.50e-16`|
|GL-1 (2 阶)|8|2 (16)|`7.14e-04` (—)|`3.64e-05` (—)|`2.50e-05` (—)|`2.90e-12`|`2.18e-14`|
||32|2 (64)|`1.71e-04` (1.02)|`2.27e-06` (**2.00**)|`1.56e-06` (**2.00**)|`1.72e-15`|`3.65e-16`|
||64|2 (128)|`8.47e-05` (1.01)|`5.67e-07` (**2.00**)|`3.90e-07` (**2.00**)|`1.93e-14`|`1.16e-13`|
|EAM3 (3 阶)|16|2 (34)|`1.82e-03` (1.02)|`6.46e-06` (**2.93**)|`5.45e-06` (**2.94**)|`1.92e-03`|`4.21e-16`|
||32|2 (66)|`8.92e-04` (1.03)|`8.25e-07` (**2.97**)|`6.93e-07` (**2.97**)|`9.60e-04`|`6.00e-14`|
||64|2 (130)|`4.33e-04` (1.04)|`1.04e-07` (**2.99**)|`8.74e-08` (**2.99**)|`4.80e-04`|`8.18e-16`|
||128|2 (258)|`2.07e-04` (1.06)|`1.31e-08` (**2.99**)|`1.10e-08` (**2.99**)|`2.40e-04`|`1.20e-15`|
|SIMPSON (4 阶)|8|2 (16)|`1.45e-03` (—)|`1.90e-08` (—)|`1.30e-08` (—)|`1.54e-03`|`1.92e-12`|
||16|2 (32)|`7.06e-04` (1.04)|`1.18e-09` (**4.00**)|`8.12e-10` (**4.00**)|`7.68e-04`|`2.45e-15`|
||32|2 (64)|`3.41e-04` (1.05)|`7.39e-11` (**4.00**)|`5.07e-11` (**4.00**)|`3.84e-04`|`2.38e-15`|
||64|2 (128)|`1.62e-04` (1.07)|`4.70e-12` (**3.98**)|`3.19e-12` (**3.99**)|`1.92e-04`|`2.69e-17`|
|GL-2 (4 阶)|8|3 (24)|`2.24e-04` (—)|`1.26e-08` (—)|`8.68e-09` (—)|`9.66e-16`|`2.83e-14`|
||16|3 (48)|`1.11e-04` (1.01)|`7.89e-10` (**4.00**)|`5.41e-10` (**4.00**)|`8.36e-15`|`2.45e-15`|
||32|3 (96)|`5.54e-05` (1.00)|`4.93e-11` (**4.00**)|`3.38e-11` (**4.00**)|`4.06e-14`|`2.41e-15`|
||64|3 (192)|`2.77e-05` (1.00)|`3.10e-12` (**3.99**)|`2.09e-12` (**4.01**)|`4.25e-13`|`1.16e-13`|
|EAM4 (4 阶)|16|3 (50)|`1.64e-03` (1.02)|`7.01e-08` (**3.55**)|`4.94e-08` (**3.59**)|`1.73e-03`|`2.68e-15`|
||32|3 (98)|`7.99e-04` (1.03)|`5.00e-09` (**3.81**)|`3.48e-09` (**3.83**)|`8.64e-04`|`1.50e-13`|
||64|3 (194)|`3.86e-04` (1.05)|`3.32e-10` (**3.91**)|`2.29e-10` (**3.92**)|`4.32e-04`|`2.38e-15`|
||128|3 (386)|`1.84e-04` (1.07)|`2.14e-11` (**3.95**)|`1.47e-11` (**3.96**)|`2.16e-04`|`2.40e-15`|
|GL-3 (6 阶)|4|4 (16)|`2.27e-04` (—)|`1.09e-10` (—)|`7.52e-11` (—)|`4.49e-15`|`2.14e-15`|
||8|4 (32)|`1.12e-04` (1.01)|`1.74e-12` (**5.97**)|`1.20e-12` (**5.97**)|`1.28e-12`|`1.28e-12`|
||16|4 (64)|`5.61e-05` (1.00)|`1.24e-13` (3.81†)|`3.43e-14` (5.13†)|`6.78e-14`|`7.91e-17`|
||32|4 (128)|`2.80e-05` (1.00)|`4.92e-13` (-1.99†)|`6.08e-14` (-0.83†)|`3.56e-13`|`2.32e-15`|

注：表 6.2 与表 6.3 中标 `†` 的观测阶对应采样最大误差已进入 $\le 2\times 10^{-13}$ 的 FGT 容差（$\varepsilon_{\text{FGT}}=10^{-12}$）与双精度舍入平台区，不再反映时间截断误差的渐近收敛率。

![图 6.1：Case 2 与 Case 3 的收敛曲线（Case 2 的 TRAP 和 GL-1 仅绘修正后结果，修正前数据见表 6.2），含各格式的 $L_\infty(D)$ 收敛阶及固壁温度残差对比。](../../../assets/moi-fgt-forced/figures/fig_wall_corr_compat_conv.png)

![图 6.2：终态时刻 $T=0.1$ 近壁区域 $z\in[0,0.15]$ 逐点绝对误差空间分布对比（左：Case 2；右：Case 3）。](../../../assets/moi-fgt-forced/figures/fig_wall_corr_bl_profiles.png)

三组算例的主要结果如下：

- **Case 1（表 6.1）**：解析源在上下固壁处的偶次法向导数恒为零。按相同格式与步数配对，开启修正前后的终态采样最大误差绝对差在表 6.1 所列 17 组中为 `0–7.81e-18`，在全部 34 组归档配对中为 `0–3.99e-17`（最大值出现在 `EAM3` 的 8 步算例），验证修正项对相容源不引入额外偏差。
- **Case 2（表 6.2）**：未修正 `EAM3` 从粗步长的 `2.98` 阶退化至 $N_T=512$ 的 `2.04` 阶（$L_\infty$），开启修正后 512 步观测阶恢复为 `3.00`（误差 `4.55e-11`）；三种四阶格式在最细区间的观测阶为 `3.98–4.00`；六阶 `GL-3` 在 $4\to 8$ 步测得 `6.01` 阶（`1.53e-12`），在 $N_T=16,32$ 处误差降至 `3.94e-14` 与 `4.76e-15`，进入容差/舍入平台区（表观阶 `5.27†`、`3.05†`）。
- **Case 3（表 6.3、图 6.2(b)）**：$p\le 4$ 格式在最细区间恢复至 `2.00`、`2.99`、`3.95–4.00` 阶，闭型格式的固壁温度残差由 $10^{-3}\text{–}10^{-4}$ 降至 $10^{-17}\text{–}10^{-12}$；`GL-3` 在 $4\to 8$ 步为 `5.97` 阶（`1.74e-12`），在 $N_T=16,32$ 处进入 $10^{-13}$ 平台区（误差 `1.24e-13` 与 `4.92e-13`，表观阶 `3.81†`、`−1.99†`）。

### 6.2 二维上下壁非对称行波源动态自适应测试 {#zh-sec-6-2}

在动态自适应四叉树（`uniform_lev = 0`）上测试二维变系数行波源（$d=0.15,\; T=0.24$）：

$$
f_{\text{asym}}(x,z,t) = \cos(15t+0.3)\big[1 + 0.6\cos 2\pi(x-t)\big]z(1-z)e^{0.8z}.
$$

独立参考解由 $64\times 80$ Fourier–Chebyshev 谱配 160 段 8 点 Gauss 积分给出（固定 64 个水平节点、加密纵向与时间后的中线最大差为 `1.21e-15`）。该剖面的上壁与下壁四阶法向导数幅值比约为 $3.84:1$，同时激发水平扩散耦合项 $d\partial_{xx}c_{2k}^{(w)}$（表 6.4，图 6.3）：

**表 6.4** 二维上下壁非对称行波源在动态自适应四叉树上的误差与收敛阶对比（$d=0.15,\; T=0.24$）。

|时间格式|步数 $N_T$|每步(总) FGT|步末叶数|修正前 $\lVert e\rVert_{L_\infty}$ (阶)|**修正后 $\lVert e\rVert_{L_\infty}$ (阶)**|**修正后 $\lVert e\rVert_{L_2}$ (阶)**|修正后壁温残差|
|---|---:|---:|---:|---:|---:|---:|---:|
|TRAP (2 阶)|8|1 (8)|343|`4.35e-04` (—)|`4.36e-04` (—)|`2.48e-04` (—)|`2.70e-14`|
||32|1 (32)|412|`2.71e-05` (2.00)|`2.71e-05` (**2.00**)|`1.54e-05` (**2.00**)|`1.30e-13`|
||64|1 (64)|418|`6.78e-06` (2.00)|`6.77e-06` (**2.00**)|`3.85e-06` (**2.00**)|`2.61e-13`|
|GL-1 (2 阶)|8|2 (16)|496|`2.18e-04` (—)|`2.18e-04` (—)|`1.24e-04` (—)|`1.14e-13`|
||32|2 (64)|436|`1.36e-05` (2.00)|`1.35e-05` (**2.00**)|`7.70e-06` (**2.00**)|`8.69e-14`|
||64|2 (128)|406|`3.39e-06` (2.00)|`3.38e-06` (**2.00**)|`1.92e-06` (**2.00**)|`2.72e-13`|
|EAM3 (3 阶)|16|2 (34)|382|`2.91e-05` (3.00)|`2.99e-05` (**3.00**)|`1.52e-05` (**2.99**)|`6.30e-14`|
||32|2 (66)|388|`3.63e-06` (3.00)|`3.72e-06` (**3.00**)|`1.90e-06` (**3.00**)|`2.82e-13`|
||64|2 (130)|388|`5.78e-07` (2.65)|`4.64e-07` (**3.00**)|`2.38e-07` (**3.00**)|`9.90e-13`|
|SIMPSON (4 阶)|8|2 (16)|442|`4.78e-06` (—)|`5.58e-07` (—)|`2.38e-07` (—)|`7.98e-14`|
||16|2 (32)|418|`1.26e-06` (1.93)|`3.42e-08` (**4.03**)|`1.47e-08` (**4.01**)|`1.96e-13`|
||32|2 (64)|406|`3.20e-07` (1.97)|`2.12e-09` (**4.01**)|`9.19e-10` (**4.00**)|`1.59e-13`|
||64|2 (128)|394|`7.94e-08` (2.01)|`1.32e-10` (**4.00**)|`5.74e-11` (**4.00**)|`4.15e-12`|
|GL-2 (4 阶)|8|3 (24)|430|`2.26e-06` (—)|`3.72e-07` (—)|`1.59e-07` (—)|`7.50e-13`|
||16|3 (48)|412|`6.13e-07` (1.88)|`2.28e-08` (**4.03**)|`9.83e-09` (**4.01**)|`6.07e-14`|
||32|3 (96)|427|`1.59e-07` (1.95)|`1.42e-09` (**4.01**)|`6.13e-10` (**4.00**)|`2.44e-13`|
||64|3 (192)|415|`4.01e-08` (1.98)|`8.82e-11` (**4.00**)|`3.83e-11` (**4.00**)|`4.55e-13`|
|EAM4 (4 阶)|16|3 (50)|373|`6.17e-06` (2.87)|`2.82e-06` (**4.08**)|`1.19e-06` (**4.06**)|`6.96e-14`|
||32|3 (98)|409|`1.66e-06` (1.89)|`1.68e-07` (**4.06**)|`7.19e-08` (**4.04**)|`3.14e-13`|
||64|3 (194)|403|`4.27e-07` (1.96)|`1.03e-08` (**4.03**)|`4.42e-09` (**4.02**)|`1.09e-12`|
|GL-3 (6 阶)|4|4 (16)|2764|`2.23e-06` (—)|`1.97e-08` (—)|`8.47e-09` (—)|`5.10e-13`|
||8|4 (32)|433|`5.92e-07` (1.91)|`2.92e-10` (**6.08**)|`1.32e-10` (**6.00**)|`5.43e-14`|
||16|4 (64)|433|`1.52e-07` (1.96)|`4.09e-11` (**2.83**)|`2.20e-12` (**5.91**)|`1.30e-13`|

![图 6.3：二维非对称行波源在动态自适应四叉树上的收敛阶、终态网格与全通道纵向逐点误差剖面。](../../../assets/moi-fgt-forced/figures/fig_wall_corr_asym2d_adapt.png)

表 6.4 中，$p\le 4$ 格式随步数加密均收敛至各自设计阶，`SIMPSON`、`GL-2`、`EAM4` 在最细区间均为 `4.00–4.03` 阶。

六阶 `GL-3` 的采样最大误差在 $4\to 8$ 步呈 `6.08` 阶（`2.92e-10`），随后在 $8\to 16$ 步放缓至 `2.83` 阶（误差 `4.09e-11`，继续加密至 $N_T=32$ 仍停留在 `4.10e-11`），而同区间离散 $L_2$ 误差仍保持 `5.91` 阶（`2.20e-12`，$N_T=32$ 进一步降至 `7.09e-13`）。由于 `4.09e-11` 高出 FGT/树容差平台（$10^{-13}$）两个以上数量级且呈空间局域分布，这里存在尚未定位的局部误差源，待排查因素包括高阶壁导数 $c_8, c_{10}$ 的病态放大（注 3.2）、横向 $\partial_{xx}$ 分片窗口微分误差，以及近壁合成树容差 `tol_tree`。

### 6.3 步内时间采样、窗口自适应、二次项抗混叠与合成谱尾判据检验 {#zh-sec-6-3}

#### 6.3.1 弱热阻尼下的步内 Lobatto 时间采样检验（命题 4.1） {#zh-sec-6-3-1}

取小扩散率 $d = 0.01,\; T = 0.16$（基模衰减因子 $e^{-d\pi^2 T} = 0.984$）与非零壁源 $f = \cos(20t + 0.4)$，对比仅用主 FGT 节点时刻与采用算法 4.1 步内 $p$ 点 Chebyshev–Lobatto 采样时的单步及多步收敛阶（表 6.5，图 6.4）：

**表 6.5** 弱热阻尼（$d=0.01,\; T=0.16$）非零壁源下步内 Chebyshev–Lobatto 时间采样补齐前后的局部与全局收敛阶对比。

|求积格式|未补齐采样单步误差 ($\Delta t{=}0.02$, 阶)|**Lobatto 采样单步误差 ($\Delta t{=}0.02$, 阶)**|无历史串联旧全局误差 (阶)|**Lobatto 采样全局误差 (阶)**|四步终态误差（旧 / 新采样策略，$h=0.04$，$T=0.16$）|
|---|---:|---:|---:|---:|---:|
|`SIMPSON` ($p=4$)|`6.42e-07` (4.41)|`1.46e-07` (**4.75**)|`1.84e-09` (3.65)|`1.61e-09` (**4.00**)|`7.47e-06` → `6.65e-06`|
|`GL2` ($p=4$)|`8.23e-07` (4.35)|`9.77e-08` (**4.75**)|`2.33e-09` (3.74)|`1.07e-09` (**4.00**)|`6.89e-06` → `4.45e-06`|
|`GL3` ($p=6$)|`1.62e-08` (4.74)|`3.43e-11` (**6.72**)|`5.97e-10` (5.02)|`1.71e-12` (**5.78**)|`2.70e-08` → `6.11e-09`|

![图 6.4：弱阻尼下的局部和全局收敛。子图 (a) 展示前三档单步步长；归档中 GL-3 从 0.02 到 0.01 的误差由 3.43e-11 降至 6.77e-13，该区间观测阶为 5.66。](../../../assets/moi-fgt-forced/figures/fig_audit_timeslice.png)

补齐步内 Lobatto 采样后，独立单步 `GL-3` 在 $\Delta t=0.02$ 处的误差由 `1.62e-08` 降至 `3.43e-11`。在无历史缓存串联实验中，步长从 `0.02` 减至 `0.01` 时 `GL-3` 的观测阶由 `5.02` 升至 **5.78**（再从 `0.01` 减至 `0.005` 时接近平台，观测阶为 `2.74`）；`SIMPSON` 与 `GL-2` 的全局阶由 `3.65 / 3.74` 恢复至 **4.00 / 4.00**。

#### 6.3.2 高波数源与近壁窄斑的窗口自适应检验（命题 4.2） {#zh-sec-6-3-2}

先在一维导数直接互验中检验算法 4.2：对高波数源 $f = \cos(15t+0.3)\cos(8\pi x)\cos(6\pi z)$（$d=0.15,\; \Delta t=0.04$），新版横向层数为 `lev_x = 8`，逐阶最优窗口将纯空间导数 $c_2$ 的相对误差由 `1.08e-04` 降至 **`3.73e-12`**、$c_4$ 的相对误差由 `1.09e-02` 降至 **`8.86e-09`**（含时间插值误差的时空耦合系数 $\alpha_{0,1}$ 相对误差由 `3.57e-04` 降至 `1.75e-04`）。对近壁窄高斯斑探针（$\sigma = 0.008,\; d = 0.05,\; \Delta t = 0.02$）

$$
f(x,z,t) = \cos(12t+0.2)\exp\!\left(-\frac{(x-0.37)^2+z^2}{\sigma^2}\right),
$$

一维横向网格自动加密至 `lev_x = 9`，$c_0$ 插值相对误差由 `9.53e-05` 降至 **`1.59e-11`**，法向曲率 $c_2$ 相对误差由欠采样时的 `0.171` 降至 **`4.58e-11`**。

再考察二维全时程 PDE 演化：高波数源（$d=0.15,\; T=0.16$，表 6.6）测得近 4 阶与近 6 阶收敛。对于紧贴下壁的二维窄高斯斑（$\sigma = 0.009,\; d = 0.05,\; T = 0.08$，对比 $384\times 176$ Fourier–Chebyshev 谱参考解，中线参考解加密差 `5.77e-15`，四阶 `SIMPSON` 推进，表 6.7），进入渐近区 $4d\Delta t < \sigma^2$ 需步数 $N_T > 4dT/\sigma^2 \approx 198$；表中所测 $N_T = 4\text{–}32$（$\sqrt{4d\Delta t} \in [2.5\sigma, 7.0\sigma]$）全部处于前渐近区（$4d\Delta t > \sigma^2$），因此该组数据只检验粗步长截断对过冲误差的抑制，尚不能验证渐近四阶收敛率（需补充 $N_T = 256, 512$ 测试）。新版（自适应窗口+粗步长截断）相对旧版（固定窗口、无截断）同时改进了横向网格、采样探针、法向窗口与高阶项截断，合计将粗步长误差降低 `2.5–44.1` 倍，$16\to 32$ 步的表观阶升至 `2.18`，固壁残差从 4 步的 `1.43e-12` 降至 32 步的 `1.81e-13`（图 6.5）：

**表 6.6** 高波数非相容源 $f = \cos(15t+0.3)\cos(8\pi x)\cos(6\pi z)$（$d=0.15,\; T=0.16$）在动态自适应网格上的收敛阶检验。

|时间格式 (高波数源)|步数 $N_T$|$\Delta t$|总 FGT 调用|步末物理叶|$\lVert e\rVert_{L_\infty}$|$L_\infty$ 阶|$\lVert e\rVert_{L_2}$|$L_2$ 阶|壁温残差|
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
|SIMPSON ($p=4$)|4|`0.04`|8|16327|`2.638e-03`|—|`1.034e-03`|—|`2.94e-15`|
||8|`0.02`|16|11710|`1.697e-04`|**3.96**|`7.540e-05`|**3.78**|`3.12e-15`|
||16|`0.01`|32|8518|`1.112e-05`|**3.93**|`5.063e-06`|**3.90**|`1.13e-14`|
||32|`0.005`|64|8230|`7.141e-07`|**3.96**|`3.253e-07`|**3.96**|`3.44e-16`|
|GL-3 ($p=6$)|4|`0.04`|16|16384|`1.314e-04`|—|`5.098e-05`|—|`3.10e-14`|
||8|`0.02`|32|13396|`2.176e-06`|**5.92**|`9.553e-07`|**5.74**|`1.18e-15`|
||16|`0.01`|64|9385|`3.552e-08`|**5.94**|`1.614e-08`|**5.89**|`7.71e-15`|
||32|`0.005`|128|9352|`6.600e-10`|**5.75**|`2.716e-10`|**5.89**|`4.17e-15`|

注：表 6.6 中 $N_T=4$ 时 `GL-3` 步末物理叶数为 `16384 = 128^2`（恰好为 L7 均匀满树），`SIMPSON` 为 `16327`（接近 L7 满树），表明粗步长下很可能触及最大树层上限 `max_lev = 7` 并触发顶层钳制（`clamp_at_max_lev = .true.`）；钳制模式下细化被截停且不返回告警码，空间误差不再受容差控制。归档（`data/audit_verification.json`）未记录每步的 `status`、钳制触发次数或容量重试次数，粗步长数据是否受空间层上限影响需复核。

**表 6.7** 紧贴下壁二维窄高斯斑（$\sigma = 0.009,\; d=0.05,\; T=0.08$，四阶 `SIMPSON`）在旧版（固定窗口）与新版（自适应窗口+粗步长截断）下的前渐近区对比。

|推进格式|步数 $N_T$|$\Delta t$|总 FGT 调用|旧版：固定窗口 $\lVert e\rVert_{L_\infty}$ (阶)|**新版：自适应窗口+截断 $\lVert e\rVert_{L_\infty}$ (阶)**|旧版壁残差|**新版壁残差**|步末物理叶 (旧 → 新)|
|---|---:|---:|---:|---:|---:|---:|---:|---:|
|SIMPSON ($p=4$)|4|`0.02`|8|`7.110e-03` (—)|`1.612e-04` (—)|`5.61e-08`|`1.43e-12`|1609 → 1612|
||8|`0.01`|16|`2.476e-03` (1.52)|`8.797e-05` (**0.87**)|`2.80e-08`|`7.17e-13`|1435 → 1288|
||16|`0.005`|32|`1.317e-04` (4.23)|`5.173e-05` (**0.77**)|`1.40e-08`|`3.58e-13`|1585 → 1117|
||32|`0.0025`|64|`1.033e-04` (0.35)|`1.145e-05` (**2.18**)|`7.01e-09`|`1.81e-13`|1246 → 1051|

![图 6.5：高波数导数提取相对误差、高波数非相容源收敛曲线与近壁窄高斯斑固壁残差对比。](../../../assets/moi-fgt-forced/figures/fig_audit_spatial_scale.png)

#### 6.3.3 半线性非零壁源收敛、二次项抗混叠与物理分支检验 {#zh-sec-6-3-3}

在含固壁非零外源（$g\rvert_w \neq 0,\; d=0.05,\; T=0.16$）的半线性推进中，`AM4` 与 `AB4–AM4` 均收敛至近四阶（表 6.8；因初始 `extra_levels = 1` 偏紧触发第 4.4 节 `ADAPTIVE_CAPACITY` 自动扩容重算，$N_T=64$ 时 `AM4` 总调用数为 `225 = 196 + 29`，`AB4–AM4` 为 `321 = 320 + 1`；后续若按 $\sqrt{4ds}$ 与当前最细叶宽 $2^{-L_{\text{in}}}$ 预估所需 `extra_levels`，可省去首轮容量不足的重算开销）。

图 6.6(a) 的一维子盒探针可检出父盒 8 点零点上漏检的二次混叠模态；图 6.6(b) 比较同一反应泡算例在初始最低树层取 2 和 5 时的单步演化（推进至 $t=0.02$，在 $65\times 65$ 采样网点上取两终态的最大绝对差），旧版差值为 `7.22e-03`，启用四子盒抗混叠后降至 `1.34e-10`。图 6.6(c) 的标量二次方程 $1.2u^2 - 0.2u = 0.0025$ 有两根（约 `-0.01168` 与 `+0.17835`）；对应的二维 PDE 单步实验在 $t=0.10$ 处测得中心值 $u(0.5,0.5)$，旧版误入非物理分支得 `-0.02207`，新版选取 $\Phi'(u_+)>0$ 分支后恢复为 `+0.18855`。

**表 6.8** 含固壁非零外源（$g\rvert_w \neq 0,\; d=0.05,\; T=0.16$）的半线性反应扩散四阶推进验证。

|半线性非相容推进格式|步数 $N_T$|$\Delta t$|总 FGT 调用|$\lVert e\rVert_{L_\infty}$|观测阶|$\lVert e\rVert_{L_2}$|壁温残差|
|---|---:|---:|---:|---:|---:|---:|---:|
|半线性 AM4 ($g\rvert_w\neq 0$)|8|`0.02`|28|`3.303e-04`|—|`1.696e-04`|`1.84e-15`|
||16|`0.01`|52|`2.292e-05`|**3.85**|`1.182e-05`|`1.37e-13`|
||32|`0.005`|100|`1.490e-06`|**3.94**|`7.690e-07`|`3.83e-15`|
||64|`0.0025`|225|`9.470e-08`|**3.98**|`4.891e-08`|`1.74e-11`|
|半线性 AB4–AM4 ($g\rvert_w\neq 0$)|8|`0.02`|40|`2.153e-04`|—|`1.141e-04`|`2.13e-12`|
||16|`0.01`|80|`1.975e-05`|**3.45**|`1.026e-05`|`9.60e-12`|
||32|`0.005`|160|`1.401e-06`|**3.82**|`7.247e-07`|`8.05e-13`|
||64|`0.0025`|321|`9.210e-08`|**3.93**|`4.761e-08`|`7.80e-12`|

![图 6.6：$T_8$ 零点二次混叠盲区、非零壁源半线性收敛与反应泡终态网格差，以及标量隐式方程的两个根。](../../../assets/moi-fgt-forced/figures/fig_audit_semilinear_alias.png)

#### 6.3.4 同叶盒合成谱尾判据检验（命题 4.3） {#zh-sec-6-3-4}

在 $d=0.01,\; f=\cos(20t+0.4)$ 的 `GL-3` 单步测试中（表 6.9），当最大层上限 `max_lev = 7, 8` 高于 FGT 自然收敛层（`max_lev = 6`）时，若仅看单侧修正项谱尾做细分，$\Delta t=0.02$ 的误差反升至 `1.164e-08` 与 `1.140e-08`；改用第 4.4 节的同叶盒合成谱尾判据后，在 `max_lev = 7` 下误差保持为 `3.368e-11`（单步观测阶 `+6.74`，物理叶数 `3136`）：

**表 6.9** 六阶 `GL-3` 在不同最大树层上限下采用单侧细分与同叶盒合成谱尾判据时的误差及叶盒数对比。

|最大层深上限配置|`GL-3` $\Delta t = 0.04$ 误差|`GL-3` $\Delta t = 0.02$ 误差|单步观测阶|步末物理叶数 ($\Delta t{=}0.02$)|每步 FGT 数|
|---|---:|---:|---:|---:|---:|
|`max_lev = 6`（FGT 自然收敛层）|`3.607e-09`|`4.157e-11`|+6.44|1216|4|
|`max_lev = 7`（单侧细分，未判合成谱尾）|`4.821e-09`|`1.164e-08`|-1.27|3136|4|
|`max_lev = 8`（单侧细分，未判合成谱尾）|`4.819e-09`|`1.140e-08`|-1.24|6976|4|
|`max_lev = 7`（采用合成谱尾判据）|`3.607e-09`|`3.368e-11`|**+6.74**|3136|4|

### 6.4 无外源二维半线性 Fisher–KPP 自由演化与近壁修正耗时分解 {#zh-sec-6-4}

考察无外源（$g \equiv 0$）的二维半线性 Fisher–KPP 方程（$d=0.10,\; \gamma=2.0,\; T=0.20$）：

$$
\partial_t u = d\Delta u + \gamma u(1-u), \qquad u_0(x,z) = \sin(\pi z)\big[0.8 + 0.4\cos(2\pi x)\big].
$$

独立参考解由 $4096$ 步精确线性因子 RK4 谱方法给出（中线参考解加密差 `1.87e-13`）。测试涵盖逐点隐式 `AM2`/`AM4`、经典预测–校正 `AB4–AM4`（平稳每步 5 次 FGT）以及第 4.5.3 节的三点外推格式 `EAM4-PEC`（平稳每步 3 次 FGT，0 次 Newton 求逆；在本算例的代数反应源上调用数与逐点隐式 `AM4` 相同），均直接从离散树场 `pfield` 提取近壁导数（表 6.10，表 6.11，图 6.7）：

**表 6.10** 无外源二维半线性 Fisher–KPP 方程（$g\equiv 0$，离散树场提取壁导数）在四类推进格式下的收敛阶与 FGT 调用数对比。

|推进格式|步数 $N_T$|平稳步(总) FGT|步末叶数|修正前 $\lVert e\rVert_{L_\infty}$ (阶)|**修正后 $\lVert e\rVert_{L_\infty}$ (阶)**|修正前 $\lVert e\rVert_{L_2}$ (阶)|**修正后 $\lVert e\rVert_{L_2}$ (阶)**|壁温残差|
|---|---:|---:|---:|---:|---:|---:|---:|---:|
|AM2 点隐式 (2 阶)|8|1 (8)|292|`1.89e-04` (—)|`1.06e-04` (—)|`7.92e-05` (—)|`6.21e-05` (—)|`7.07e-13`|
||32|1 (32)|352|`1.26e-05` (1.97)|`6.65e-06` (**2.00**)|`5.08e-06` (1.98)|`3.88e-06` (**2.00**)|`1.73e-14`|
||64|1 (64)|388|`3.17e-06` (1.99)|`1.66e-06` (**2.00**)|`1.28e-06` (1.99)|`9.71e-07` (**2.00**)|`3.84e-14`|
||128|1 (128)|352|`7.96e-07` (1.99)|`4.16e-07` (**2.00**)|`3.22e-07` (1.99)|`2.43e-07` (**2.00**)|`7.85e-14`|
|AM4 点隐式 (4 阶)|8|3 (28)|9352|`5.79e-05` (—)|`2.01e-06` (—)|`1.23e-05` (—)|`1.14e-06` (—)|`1.59e-14`|
||16|3 (52)|3445|`1.39e-05` (2.06)|`1.17e-07` (**4.11**)|`2.45e-06` (2.33)|`6.92e-08` (**4.04**)|`6.00e-14`|
||32|3 (100)|916|`3.37e-06` (2.04)|`1.09e-08` (**3.42**)|`4.99e-07` (2.29)|`5.73e-09` (**3.59**)|`5.88e-14`|
||64|3 (196)|292|`8.33e-07` (2.02)|`7.34e-10` (**3.89**)|`1.03e-07` (2.27)|`3.86e-10` (**3.89**)|`1.62e-12`|
||128|3 (388)|544|`2.08e-07` (2.00)|`4.66e-11` (**3.98**)|`2.15e-08` (2.27)|`2.48e-11` (**3.96**)|`6.63e-12`|
|EAM4-PEC 外推 (4 阶)|8|3 (28)|1126|`5.80e-05` (—)|`1.83e-06` (—)|`1.23e-05` (—)|`9.62e-07` (—)|`9.38e-14`|
||16|3 (52)|256|`1.39e-05` (2.06)|`1.10e-07` (**4.05**)|`2.45e-06` (2.33)|`5.37e-08` (**4.16**)|`2.02e-14`|
||32|3 (100)|880|`3.37e-06` (2.04)|`8.43e-09` (**3.71**)|`4.99e-07` (2.29)|`4.10e-09` (**3.71**)|`5.88e-14`|
||64|3 (196)|292|`8.33e-07` (2.02)|`5.72e-10` (**3.88**)|`1.03e-07` (2.27)|`2.74e-10` (**3.90**)|`1.62e-12`|
||128|3 (388)|544|`2.08e-07` (2.00)|`3.65e-11` (**3.97**)|`2.15e-08` (2.27)|`1.76e-11` (**3.96**)|`6.63e-12`|
|AB4–AM4 PC (4 阶)|8|5 (40)|10819|`5.53e-05` (—)|`2.85e-06` (—)|`1.17e-05` (—)|`1.26e-06` (—)|`5.72e-15`|
||16|5 (80)|7309|`1.35e-05` (2.03)|`7.02e-08` (**5.34**)|`2.38e-06` (2.29)|`4.00e-08` (**4.97**)|`2.79e-14`|
||32|5 (160)|3859|`3.33e-06` (2.02)|`9.17e-09` (**2.94**)|`4.92e-07` (2.28)|`4.78e-09` (**3.07**)|`9.29e-14`|
||64|5 (320)|280|`8.28e-07` (2.01)|`6.62e-10` (**3.79**)|`1.03e-07` (2.26)|`3.45e-10` (**3.79**)|`2.39e-13`|
||128|5 (640)|340|`2.07e-07` (2.00)|`4.34e-11` (**3.93**)|`2.14e-08` (2.26)|`2.28e-11` (**3.92**)|`2.18e-12`|

**表 6.11** 七种线性格式与两类四阶半线性格式的单步二维 FGT 调用数及近壁修正计算耗时占比。

|求解格式|设计阶|修正前 / 后每步 FGT|额外 FGT|L5 单步 FGT (ms)|L5 树操作 (ms)|L5 近壁修正 (ms)|L5 BL/FGT|2D 自适应 BL/FGT|1D Case 3 BL/FGT|
|---|:---:|:---:|:---:|---:|---:|---:|---:|---:|---:|
|`METH_TRAP`|2|1 / 1|0|123.17|3.60|1.31|1.06%|9.58%|2.38%|
|`METH_GL1`|2|2 / 2|0|304.39|1.66|1.51|0.50%|3.56%|2.70%|
|`METH_EAM3`|3|2 / 2|0|305.74|5.02|2.32|0.76%|10.32%|3.40%|
|`METH_SIMPSON`|4|2 / 2|0|298.21|5.15|3.40|1.14%|8.88%|4.52%|
|`METH_GL2`|4|3 / 3|0|408.45|3.38|3.83|0.94%|6.97%|5.80%|
|`METH_EAM4`|4|3 / 3|0|461.03|4.46|3.66|0.79%|11.84%|5.12%|
|`METH_GL3`|6|4 / 4|0|545.85|5.03|9.42|1.73%|12.48%|11.29%|
|`SEMI_AM4` (点隐式)|4|3 / 3 (388)|0|— (动态树)|—|—|—|3.86% (544 叶)|—|
|`SEMI_PC_EAM` (三点外推)|4|3 / 3 (388)|0|— (动态树)|—|—|—|4.00% (544 叶)|—|

![图 6.7：无外源二维半线性 Fisher-KPP 方程收敛阶对比（左）与均匀 L5 网格单步计算耗时分解（右，柱顶百分数为近壁修正耗时除以 FGT 耗时）。](../../../assets/moi-fgt-forced/figures/fig_wall_corr_fisher_overhead.png)

表 6.10 显示，在 $g \equiv 0$ 自由演化下，未开启近壁修正时 `AM4`、`EAM4-PEC`、`AB4–AM4` 在 $64\to 128$ 步的 $L_\infty$ 观测阶均为 `2.00`，$L_2$ 观测阶依次为 `2.27`、`2.27`、`2.26`（验证反应项 $\gamma u(1-u)$ 在壁面诱发 $\partial_{zz}f\rvert_w = -2\gamma(\partial_z u\rvert_w)^2 \neq 0$ 引起的二阶饱和）。启用离散树场近壁修正（$k\le 2$）后，最细区间（$64\to 128$ 步）的 $L_\infty$ 观测阶依次恢复至 `3.98`、`3.97`、`3.93`，128 步最大误差分别由 `2.08e-07` 降至 `4.66e-11`、由 `2.08e-07` 降至 `3.65e-11`、由 `2.07e-07` 降至 `4.34e-11`。

需要注意，中等步数区间的观测阶并不单调：`AB4–AM4` 在四段加密区间上依次为 `5.34`、`2.94`、`3.79`、`3.93`，`AM4` 依次为 `4.11`、`3.42`、`3.89`、`3.98`，`EAM4-PEC` 依次为 `4.05`、`3.71`、`3.88`、`3.97`。同时，同一终态解在不同时间步数下的步末物理叶数变化近 39 倍（例如 `AB4–AM4` 从 $N_T=8,16,32$ 的 `10819`、`7309`、`3859` 叶降至 $N_T=64,128$ 的 `280`、`340` 叶，`AM4` 从 `9352` 叶降至 `292–544` 叶）；$16\to 32$ 步的阶数凹陷可能与命题 2.3(4) 所述启动器的三阶局部壁误差及网格剧烈变化有关，归档未记录各子阶段的叶数变化来源。

调用开销方面，128 步时 `EAM4-PEC` 与逐点隐式 `AM4` 同为 `388` 次 FGT，较 `AB4–AM4` 的 `640` 次少 `39.4%`。表 6.11 的均匀 L5 基准中，一维近壁修正单步耗时为 `1.31–9.42 ms`，占二维裁剪 FGT 耗时的 **`0.50%–1.73%`**；动态树各列同样以对应 FGT 耗时为分母，半线性离散树场修正约占 `4.0%`，七种线性格式在 Case 3 上占 `2.38%–11.29%`，在二维行波源上占 `3.56%–12.48%`。

## 7. 结论、适用边界、改进方向与参考文献 {#zh-sec-7}

### 7.1 主要结论与复现说明 {#zh-sec-7-1}

1. **裁剪镜像热势与左端合并推进**：基于单次自适应目标裁剪算子 `moi_adaptive:adaptive_heat(..., MOI_CLIP)` 与左端点线性合并恒等式，构造了无需解椭圆方程的单步 Gauss/Lobatto 格式与多步 Lawson 型 Adams 格式。二阶梯形、四阶 Simpson 与四阶三点外推 `EAM4-PEC`（目前仅实现并测试了 Fisher–KPP 代数反应源，在该算例上与逐点隐式 `AM4` 调用数及精度相当）在平稳步每步分别调用 **1、2、3 次** 二维 FGT。
2. **固壁降阶分析与一维闭式短时修正**：证明了纵向奇延拓下固壁偶次法向导数跳变引起的 $O(\Delta t^{k_0+1})$（$L_\infty$）/ $O(\Delta t^{k_0+5/4})$（$L_2$）时间误差上界，并给出临界阶 $k_0 = p - 1$ 主项 $(p-1,0)$ 无对数损失的空间尺度分离估计（其余 $k+q=p-1$ 临界项的可积性验证待补）。利用横纵分离与求导递推关系 $\partial_s\mathcal{J}_{m+1} = \mathcal{J}_m$ 导出有限项闭式时间矩 $\mu_{k,q}(\zeta,h)$，在 Sobolev–Bochner 空间 $W^{p,\infty}((0,S); L_\infty(D))$ 上由 Peano 核余项给出完整修正的时间半离散误差界，同时证明本壁半空间修正精确抵消右端点固壁残差。
3. **适用条件**：近壁修正要求源项在近壁薄层内分段光滑（不含紧贴固壁的未解析 Dirac 点源），所用时间切片须满足算法 4.1 的时间戳互异条件。极细时间步下建议空间最细网格满足 $2^{-L_{\max}} \lesssim 0.5\sqrt{4ds_{\min}}$；$K=8$ Chebyshev 叶盒上的离散 `pfield` 法向导数提取固定取 $k \le 2$，面向 $p \le 4$ 格式，更高阶格式需另配稳定的高阶壁导数重构。

**复现流程与归档说明**：本报告由 `write_reports.py` 读取 `data/*.json` 归档生成；仅更新正文和导出 PDF 时不改写归档，依次运行 `python write_reports.py` 与 `python export_pdf.py reports/REPORT.md`。需注意：`run_report.py --render-only` 虽不重跑收敛与计时基准，但会覆写 `data/current.json` 中的源码哈希、构建产物清单、启动时间及重新运行的自测输出，因此归档中的源码哈希仅反映最近一次渲染时的代码状态，不能单独证明基准数据出自该源码版本；第 6.3.3 节修复前的二次混叠及非物理求根对照值，以及第 6.3.4 节表 6.9 中两条单侧细分未修复行（`max_lev = 7, 8`），源自历史基线归档 `data/audit_prefix_baseline.json`（由 `run_audit_supp_exp.py` 并入 `data/audit_verification.json`）。完整从头复现命令如下：

```powershell
python build.py ; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
$env:OMP_NUM_THREADS = "1"
.\build\forced_check.exe selftest ; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
python run_report.py --fresh ; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
python run_wall_corr_exp.py --fresh ; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
python run_audit_supp_exp.py --fresh ; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
python plot_wall_corr_supp.py ; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
python write_reports.py ; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
python export_pdf.py reports/REPORT.md ; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
```

### 7.2 已知局限与改进方向 {#zh-sec-7-2}

1. **两项待修的近壁修正实现细节**：(a) 算法 4.2 Step 3 按相邻阶幅值比截断高阶项，当 $c_0 = c_2 = 0$ 而 $c_4 \neq 0$（如 $f = z^4(1-z)^4$）时可能误删首个非零的 $c_4$ 项（第 4.1 节），应改为相对全局源幅值 $\lVert f\rVert$ 与边界层尺度的绝对阈值；(b) 算法 4.1 的壁切片缓存匹配容差 $10^{-13}\max(1,\lvert\tau\rvert)$ 与步长 $h$ 无关，当 $h \lesssim 10^{-13}\max(1,\lvert t_n\rvert)$ 时步初与步末时间戳碰撞会导致缩放 Newton 均差分母为零（第 4.2 节），应改为与 $h$ 成比例的容差或按 `(step_idx, node_idx)` 索引并补充互异时间戳断言。
2. **启动器阶数、高阶截断与实验补全**：(a) 半线性自启动器 `step_semi_rich_simpson` 在一般非齐次源下仅具三阶局部壁精度（命题 2.3(4)），显式外源可改用 `GL-3` 单步启动，纯半线性问题可加密启动子步以消除 $O(h^3)$ 局部项；(b) 显式源近壁修正统一改为 $k \le p - 2$（注 3.2）可避免 `GL-3` 提取 $c_{10}$ 时的病态放大，并据此排查表 6.4 中 `GL-3` 在 `4.09e-11` 处的局部误差停滞；(c) 后续需补齐梯度型对流项 $-\boldsymbol{u}\cdot\nabla\theta$ 的实现与测试以验证 `EAM4-PEC` 的目标应用场景，按 $\sqrt{4ds}$ 与输入最细叶宽预估 `extra_levels` 消除表 6.8 的容量重算，并在归档中分开记录测量时源码哈希、每步 `status`/钳制计数以及表 6.7 在渐近区 $N_T = 256, 512$ 的收敛数据。
3. **多步历史项的半群分解与单次多密度 FGT 合并（尚未实现）**：多步 `EAM` 与 `AB–AM` 的历史传播项均形如 $H(ih)f_{n+1-i}$。利用半群复合律 $H((k+1)h) = H(h)H(kh)$ 引入递推辅助场 $g_1^{(n)} := H(h)f_{n-1}$、$g_2^{(n)} := H(2h)f_{n-2} = H(h)g_1^{(n-1)}$，可将四阶历史和与下一步辅助场更新统一改写为同一核宽 $\delta = 4dh$ 下的三路热传播：

    $$
    S_{\text{hist}} = H(h)\!\left(u_n + \frac{19}{24}h f_n - \frac{5}{24}h g_1^{(n)} + \frac{1}{24}h g_2^{(n)}\right), \qquad g_1^{(n+1)} = H(h)f_n, \qquad g_2^{(n+1)} = H(h)g_1^{(n)}.
    $$

    底层 BoxFGT 原生支持多密度向量输入 `nd`，可将上述三路场在公共 2:1 平衡并集树上合并为 **1 次 `nd = 3` 的 `MOI_CLIP` 调用**，共享四叉树遍历、近邻表与平面波平移算子，有望大幅降低 `EAM4` 当前 `7.14×` 的单胞耗时倍数。该方案尚需定量评估三场并集树叶数增长的额外开销，以及两步递推中 FGT 与粗化扰动的累积（因 $\lVert H(h)\rVert \le 1$ 收缩，递推扰动有界稳定）。

### 7.3 参考文献 {#zh-sec-7-3}

1. T. Askham and A. J. Cerfon, "An adaptive fast multipole accelerated Poisson solver for complex geometries," *Journal of Computational Physics*, vol. 344, pp. 1–22, 2017. [DOI](https://doi.org/10.1016/j.jcp.2017.04.063)
2. F. Fryklund, M. C. A. Kropinski, and A.-K. Tornberg, "An integral equation–based numerical method for the forced heat equation on complex domains," *Advances in Computational Mathematics*, vol. 46, no. 5, article 69, 2020. [DOI](https://doi.org/10.1007/s10444-020-09804-z)
3. L. Greengard and J. Strain, "The fast Gauss transform," *SIAM Journal on Scientific and Statistical Computing*, vol. 12, no. 1, pp. 79–94, 1991.
4. L. Greengard and X. Sun, "A new version of the fast Gauss transform," *Documenta Mathematica*, Extra Volume ICM, vol. III, pp. 575–584, 1998.
5. J. Wang and L. Greengard, "An adaptive fast Gauss transform in two dimensions," *SIAM Journal on Scientific Computing*, vol. 40, no. 3, pp. A1274–A1300, 2018.
6. L. F. Greengard, S. Jiang, M. Rachh, and J. Wang, "A new version of the adaptive fast Gauss transform for discrete and continuous sources," *SIAM Review*, vol. 66, no. 2, pp. 287–315, 2024.
7. L. Greengard and J. Strain, "A fast algorithm for the evaluation of heat potentials," *Communications on Pure and Applied Mathematics*, vol. 43, no. 8, pp. 949–963, 1990.
8. L. Greengard and P. Lin, "Spectral approximation of the free-space heat kernel," *Applied and Computational Harmonic Analysis*, vol. 9, no. 1, pp. 83–97, 2000.
9. J. Wang, L. Greengard, S. Jiang, and S. Veerapaneni, "Fast integral equation methods for linear and semilinear heat equations in moving domains," *arXiv:1910.00755*, 2019.
10. S. M. Cox and P. C. Matthews, "Exponential time differencing for stiff systems," *Journal of Computational Physics*, vol. 176, no. 2, pp. 430–455, 2002.
11. M. Hochbruck and A. Ostermann, "Explicit exponential Runge–Kutta methods for semilinear parabolic problems," *SIAM Journal on Numerical Analysis*, vol. 43, no. 3, pp. 1069–1090, 2005.
12. M. Hochbruck and A. Ostermann, "Exponential integrators," *Acta Numerica*, vol. 19, pp. 209–286, 2010.
13. L. Einkemmer and A. Ostermann, "Overcoming order reduction in diffusion-reaction splitting. Part 1: Dirichlet boundary conditions," *SIAM Journal on Scientific Computing*, vol. 37, no. 3, pp. A1577–A1592, 2015.
14. L. Einkemmer and A. Ostermann, "Overcoming order reduction in diffusion-reaction splitting. Part 2: Oblique boundary conditions," *SIAM Journal on Scientific Computing*, vol. 38, no. 6, pp. A3741–A3757, 2016.
15. I. Alonso-Mallo, B. Cano, and N. Reguera, "Avoiding order reduction when integrating linear initial boundary value problems with Lawson methods," *IMA Journal of Numerical Analysis*, vol. 37, no. 4, pp. 2091–2119, 2017. [DOI](https://doi.org/10.1093/imanum/drw051)
16. M. Abramowitz and I. A. Stegun (Eds.), *Handbook of Mathematical Functions with Formulas, Graphs, and Mathematical Tables*, Chapter 7 (Error Function and Fresnel Integrals), National Bureau of Standards, 1964.
17. W. Gautschi, "Evaluation of Repeated Integrals of the Coerror Function," *ACM Transactions on Mathematical Software*, vol. 3, no. 3, pp. 240–252, 1977. [DOI](https://doi.org/10.1145/355744.355748)
18. W. Gautschi, "Computational aspects of three-term recurrence relations," *SIAM Review*, vol. 9, no. 1, pp. 24–82, 1967.
19. L. N. Trefethen, *Approximation Theory and Approximation Practice*, SIAM, Philadelphia, 2013.

<!-- zdd-lang:en -->

## 1. Problem Formulation, Literature Context, and Channel Method-of-Images Semigroup {#en-sec-1}

### 1.1 Governing Equations and Comparison with Existing Approaches {#en-sec-1-1}

Consider the forced or semilinear heat initial-boundary value problem on the two-dimensional parallel-plate channel $D := [0,1)\times[0,1]$, with $1$-periodic horizontal boundaries in $x$ and homogeneous Dirichlet (zero-temperature) solid walls at $z=0,1$:

$$
\begin{cases}
\partial_t u(x,z,t) = d\,\Delta u(x,z,t) + f, & (x,z)\in D,\; t\in(0,T], \\[4pt]
u(x+1,z,t) = u(x,z,t), & z\in[0,1],\; t\in[0,T], \\[4pt]
u(x,0,t) = u(x,1,t) = 0, & x\in[0,1),\; t\in[0,T], \\[4pt]
u(x,z,0) = u_0(x,z), & (x,z)\in D,
\end{cases}
$$

where $d > 0$ is a constant diffusivity and $\Delta = \partial_{xx} + \partial_{zz}$. The forcing $f$ may be a prescribed smooth function $f(x,z,t)$ or a solution-dependent nonlinear term $f = \mathcal{N}(u, x, z, t)$ such as $\gamma u(1-u) + g(x,z,t)$. Thermal advection $-\boldsymbol{u}\cdot\nabla\theta$ in incompressible Rayleigh–Bénard convection is a downstream target application not yet implemented or tested here.

High-order adaptive time stepping for parabolic PDEs broadly follows three paradigms:

1. **Implicit time discretization coupled with elliptic / modified-Helmholtz solvers**: Backward differentiation formulas (BDF) or implicit Runge–Kutta schemes reduce each step to $(I - \alpha d\Delta)u_{n+1} = \text{rhs}$, solved via adaptive fast multipole methods (FMM) or partition-of-unity volume potentials—for example Askham and Cerfon's adaptive FMM Poisson solver [1] and Fryklund, Kropinski, and Tornberg's IMEX-RK integral-equation solver on complex domains [2]. These methods bypass heat kernels at the expense of global elliptic or boundary-integral solves every step.
2. **Free-space volume heat potentials via FGT plus boundary-potential corrections**: Duhamel's principle expresses a step as a Gaussian convolution evaluated explicitly on volume trees via the fast Gauss transform (FGT) [3, 4] or BoxFGT [5, 6] (Greengard and Strain [7], Greengard and Lin [8], Wang et al. [9]). On bounded domains, each step typically splits into a free-space volume potential plus a homogeneous boundary-integral correction, or solves an auxiliary elliptic problem to annihilate boundary traces of the source.
3. **Exponential integrators and Lawson-type integrating-factor schemes**: Cox and Matthews [10] and Hochbruck and Ostermann [11, 12] developed exponential time differencing and exponential multistep/Runge–Kutta methods. Exponential Adams methods in the sense of Hochbruck–Ostermann [12] interpolate $f$ in time and integrate against $\varphi$-functions analytically, whereas Lawson (integrating-factor) schemes interpolate the semigroup-propagated integrand directly. Whenever $f(\cdot,t)\notin\mathcal{D}(A^k)$ at the boundary, both families suffer order reduction. Einkemmer and Ostermann [13, 14] analyzed order reduction in diffusion–reaction splitting under Dirichlet and oblique boundary conditions, and Alonso-Mallo, Cano, and Reguera [15] restored full order for Lawson methods on linear IBVPs by subtracting boundary-incompatible correction terms.

The multistep schemes in Table 2.1 are of Lawson type: they apply Lagrange interpolation on equispaced history nodes to the semigroup-propagated integrand $W(s)=H(s)f(t_{n+1}-s)$ rather than interpolating $f$ against $\varphi$-functions (we retain the code identifier `EAM` for Adams quadrature of the semigroup integrand, distinct from [12]). As analyzed in Section 3, order reduction arises because $W(s)$ loses high-order temporal smoothness inside an $O(\sqrt{ds})$ near-wall boundary layer. Following the singularity-subtraction spirit of [13–15], our near-wall correction operates directly inside the heat-kernel integral via closed-form half-space $i^n\operatorname{erfc}$ kernels: it solves zero elliptic equations, adds zero 2D FGT calls beyond the main step, and reduces the correction itself to 1D wall slices.

In a parallel-plate channel, the method of images (MOI) paired with `moi_adaptive:adaptive_heat(..., MOI_CLIP)` reduces the channel heat semigroup $H(s) := e^{-dsA}$ to **a single BoxFGT call** on the supercell $[0,2)^2$. Whenever $f$ or any of its even wall-normal derivatives is nonzero at $z=0,1$, however, odd reflection creates even-derivative jumps across the walls that degrade high-order quadrature. Without adding elliptic/FMM solves or 2D FGT calls, we derive a closed-form 1D near-wall short-time deficit correction, prove temporal semi-discrete error bounds for smooth explicit forcing, and test semilinear stepping on the 2D Fisher–KPP reaction–diffusion equation (gradient-dependent nonlinearities are left to future work).

!!! definition "Definition 1.1 (Negative Dirichlet–periodic Laplacian $A$)"
    On $L^2(D)$, define the positive self-adjoint operator $A := -\Delta_D$ with domain

    $$
    \mathcal{D}(A) := \Big\{ w \in H^2_{\text{loc}}(\mathbb{R}\times[0,1]) \;\Big|\; w(x+1,z) = w(x,z)\ \text{a.e.},\; w(\cdot,0) = w(\cdot,1) = 0 \Big\},
    $$

    orthonormal eigenbasis, and eigenvalues

    $$
    \phi_{m_x, m_z}(x,z) = \sqrt{2}\,e^{2\pi i m_x x}\sin(m_z\pi z), \qquad \lambda_{m_x, m_z} = (4m_x^2 + m_z^2)\pi^2 \ge \pi^2 > 0 \qquad (m_x\in\mathbb{Z},\; m_z\in\mathbb{Z}_{\ge 1}).
    $$

    A general smooth source $f(\cdot, t) \in C^\infty(\bar D)$ need not belong to $\mathcal{D}(A^k)$ and may have $f\big\rvert_{z=0,1} \neq 0$ or $\partial_z^{2k}f\big\rvert_{z=0,1} \neq 0$.

### 1.2 Odd Mirror Extension and Tensor-Product Decomposition of the Channel Heat Kernel {#en-sec-1-2}

!!! definition "Definition 1.2 (Odd periodic extension $\mathcal{E}_{\text{odd}}$ and heat semigroup $H(s)$)"
    For $\sigma \in L^2(D)$, define $\mathcal{E}_{\text{odd}} : L^2(D) \to L^2_{\text{loc}}(\mathbb{R}^2)$ by setting $(\mathcal{E}_{\text{odd}}\sigma)(y,\eta) := \operatorname{sgn}(\eta)\sigma(y,\lvert\eta\rvert)$ on $\eta \in [-1,1]$ ($0$ at $\eta=0$) and extending $1$-periodically in $y$ and $2$-periodically in $\eta$ (matching the four-quadrant supercell $\tilde D = [0,2)^2$). Writing the 1D free-space and $L$-periodic Gaussians as

    $$
    G_\delta(\xi) := \frac{1}{\sqrt{\pi\delta}}\,e^{-\xi^2/\delta}, \qquad \Theta_L(\xi;\delta) := \sum_{m\in\mathbb{Z}} G_\delta(\xi - mL),
    $$

    the channel semigroup $H(s) = e^{-dsA}$ on $(x,z)\in D$ for $s > 0$ has the integral representation

    $$
    \big(H(s)\sigma\big)(x,z) = \iint_{\mathbb{R}^2} G_{4ds}(x-y)\,G_{4ds}(z-\eta)\,\big(\mathcal{E}_{\text{odd}}\sigma\big)(y,\eta)\,dy\,d\eta = \iint_D \Theta_1(x-y; 4ds)\,\tilde{G}^D_s(z,\eta)\,\sigma(y,\eta)\,dy\,d\eta,
    $$

    with vertical homogeneous-Dirichlet image kernel

    $$
    \tilde{G}^D_s(z,\eta) := \Theta_2(z-\eta; 4ds) - \Theta_2(z+\eta; 4ds) = \sum_{n\in\mathbb{Z}} \Big[ G_{4ds}(z - \eta - 2n) - G_{4ds}(z + \eta - 2n) \Big].
    $$

    Separability of the 2D Gaussian yields the tensor factorization and contractivity bounds

    $$
    H(s) = H_x^{\text{per}}(s) \otimes H_z^D(s), \qquad
    \big\lVert H(s)\big\rVert_{L^2(D)\to L^2(D)} = e^{-d\pi^2 s} < 1, \qquad
    \big\lVert H(s)\big\rVert_{L^\infty(D)\to L^\infty(D)} \le 1.
    $$

    Because $\tilde{G}^D_s(0,\eta) = \tilde{G}^D_s(1,\eta) \equiv 0$, $(H(s)\sigma)\big\rvert_{z=0,1} = 0$ holds for every $s > 0$ and every bounded, interior-continuous $\sigma$ with well-defined traces. In the short-time limit $s \to 0^+$, however, if $\sigma\big\rvert_{z=0,1} \neq 0$, $(H(s)\sigma)(x,z) \to \sigma(x,z)$ pointwise on $z\in(0,1)$ while remaining identically $0$ at $z\in\{0,1\}$: taking $s\to 0^+$ does not commute with restriction to the solid walls.

## 2. Temporal Quadrature Rules, Left-Endpoint Merging, and Compatible-Source Bounds {#en-sec-2}

### 2.1 Single-Step Duhamel Formula, Quadrature Families, and Left-Endpoint Merging {#en-sec-2-1}

On an equispaced time grid $0 = t_0 < t_1 < \dots < t_{N_T} = T$ with step size $h := \Delta t = t_{n+1} - t_n > 0$, the semigroup law $H(s_1 + s_2) = H(s_1)H(s_2)$ folds history on $[0, t_n]$ into $u(\cdot, t_n)$ (up to tolerance-controlled coarsening projection error). Introducing the lookback lag $s := t_{n+1} - \tau \in [0, h]$, the exact single-step evolution reads

$$
u(x,z,t_{n+1}) = \big(H(h)u(\cdot, t_n)\big)(x,z) + \int_0^h W_n(x,z,s)\,ds, \qquad
W_n(x,z,s) := \begin{cases}
\big(H(s)f(\cdot, t_{n+1}-s)\big)(x,z), & s > 0, \\[4pt]
f(x,z,t_{n+1}), & s = 0,
\end{cases}
$$

where the right endpoint $s = 0$ ($\tau = t_{n+1}$) uses the interior limit $f(\cdot, t_{n+1})$ directly with zero FGT calls. Seven linear quadrature rules across two families are implemented (Table 2.1):

1. **Self-starting intra-step rules**: Gauss–Legendre or Gauss–Lobatto nodes on $s\in[0,h]$, comprising 2nd-order trapezoidal (`METH_TRAP`), 2nd-order midpoint (`METH_GL1`), 4th-order Simpson (`METH_SIMPSON`), 4th-order 2-point Gauss (`METH_GL2`), and 6th-order 3-point Gauss (`METH_GL3`).
2. **Multistep Lawson-type Adams rules (`EAM`)**: Lagrange interpolation of $W_n(s)=H(s)f(\cdot,t_{n+1}-s)$ at equispaced history lags $s_i = ih$ ($\tau = t_{n+1-i}$) integrated over $[0,h]$ (interpolating the semigroup integrand rather than $f$ as in [12]), with implicit and explicit predictor weights

    $$
    \begin{aligned}
    b^{\text{AM3}} &= \left(\frac{5}{12},\; \frac{8}{12},\; -\frac{1}{12}\right), &
    b^{\text{AM4}} &= \left(\frac{9}{24},\; \frac{19}{24},\; -\frac{5}{24},\; \frac{1}{24}\right), \\[4pt]
    b^{\text{AB2}} &= \left(\frac{3}{2},\; -\frac{1}{2}\right), &
    b^{\text{AB4}} &= \left(\frac{55}{24},\; -\frac{59}{24},\; \frac{37}{24},\; -\frac{9}{24}\right).
    \end{aligned}
    $$

    In linear mode, `EAM3` and `EAM4` bootstrap their first $1\sim 2$ steps using 6th-order `GL-3`.

Whenever a rule includes the left endpoint $s_1 = h$ (weight $w_{\text{left}}$), $w_{\text{left}}H(h)f(\cdot, t_n)$ shares the exact kernel variance $\delta = 4dh$ with the homogeneous propagation $H(h)u_n$. By linearity of $H(h)$, the two inputs are summed on their common refinement tree and evaluated in **a single FGT call**:

$$
\boxed{
H(h)u_n + w_{\text{left}}\,H(h)f(\cdot, t_n) = H(h)\big(u_n + w_{\text{left}}\,f(\cdot, t_n)\big).
}
$$

This identity holds pointwise on $D$ even when $f(\cdot, t_n)\big\rvert_{z=0,1} \neq 0$, saving one 2D FGT call per step. Moreover, multistep `EAM` does not force history levels onto a single static mesh: each history time stores its own adaptive tree $(T_{n+1-i}^{(f)}, f(\cdot, t_{n+1-i}))$, propagates via `adaptive_heat(..., s=ih, MOI_CLIP)`, and accumulates on the minimal 2:1 balanced union tree via exact degree-7 prolongation followed by tolerance-driven coarsening.

**Table 2.1** Design order, positive lag nodes, and merged per-step 2D FGT call counts of the seven linear time-stepping schemes.

|Scheme|Identifier|Order $p$|Degree $d_{\text{alg}}$|Positive lag nodes $s_m > 0$ (FGT)|Right weight $w_{\text{right}}$ ($s=0$)|Merged FGT calls/step|
|---|---|:---:|:---:|---|---|:---:|
|Trapezoidal / EAM2|`METH_TRAP`|2|1|$h$|$\frac{1}{2}h$|1|
|Midpoint Gauss|`METH_GL1`|2|1|$h$ (homog.), $\frac{1}{2}h$|$0$|2|
|3rd-order Lawson Adams|`METH_EAM3`|3|2|$h,\; 2h$|$\frac{5}{12}h$|2|
|4th-order Simpson|`METH_SIMPSON`|4|3|$h,\; \frac{1}{2}h$|$\frac{1}{6}h$|2|
|4th-order 2-pt Gauss|`METH_GL2`|4|3|$h$ (homog.), $\frac{1\pm 1/\sqrt{3}}{2}h$|$0$|3|
|4th-order Lawson Adams|`METH_EAM4`|4|3|$h,\; 2h,\; 3h$|$\frac{9}{24}h$|3|
|6th-order 3-pt Gauss|`METH_GL3`|6|5|$h$ (homog.), $\frac{1\pm\sqrt{3/5}}{2}h,\; \frac{1}{2}h$|$0$|4|

!!! definition "Definition 2.1 (Discrete quadrature $Q_h$ and quadrature deficit functional $\mathcal{D}_Q$)"
    For a rule $\{s_m, w_m\}_{m=1}^{N_q}$ satisfying $\sum_{m=1}^{N_q} w_m = h$ and polynomial exactness $\sum_{m=1}^{N_q} w_m s_m^r = \frac{h^{r+1}}{r+1}$ ($0 \le r \le d_{\text{alg}}$), define

    $$
    Q_h[\phi] := \sum_{m=1}^{N_q} w_m \phi(s_m), \qquad
    \mathcal{D}_Q[\phi] := \int_0^h \phi(s)\,ds - Q_h[\phi] = \int_0^h \phi(s)\,ds - \sum_{m=1}^{N_q} w_m \phi(s_m).
    $$

    Writing $u_{n+1}^{\text{raw}} := H(h)u_n + Q_h[W_n]$ for the uncorrected step, its local temporal truncation error is $E_n^{\text{raw}}(x,z) = \mathcal{D}_Q[W_n(x,z,\cdot)]$.

### 2.2 Compatible-Source Error Bounds and Semilinear Coupling Strategies {#en-sec-2-2}

!!! theorem "Proposition 2.1 (Coarse-step algebraic exactness on polynomial Duhamel integrands)"
    Let $A\phi = \lambda\phi$ ($\lambda > 0$), $Q_{m+1}(t)$ be any polynomial of degree $m+1$, and $P_m = Q'_{m+1}$. For $u_{\text{ex}} = e^{-d\lambda t}Q_{m+1}(t)\phi$ and $f = e^{-d\lambda t}P_m(t)\phi$, any rule with $d_{\text{alg}} \ge m$ incurs zero temporal truncation error at any step size $h > 0$.

???+ proof "Proof"

    Direct differentiation gives $(\partial_t + dA)u_{\text{ex}} = e^{-d\lambda t}P_m(t)\phi = f$.

    Since $H(s)\phi = e^{-d\lambda s}\phi$, the step integrand reduces to

    $$
    W_n(s) = H(s)f(t_{n+1}-s) = e^{-d\lambda t_{n+1}}P_m(t_{n+1}-s)\phi,
    $$

    which is a polynomial of degree $m$ in $s$; hence $\mathcal{D}_Q[W_n] \equiv 0$ whenever $d_{\text{alg}} \ge m$.

!!! theorem "Proposition 2.2 (Global accumulation of temporal truncation and FGT perturbation)"
    Suppose for $n \ge n_{\text{start}}$ each step satisfies $\lVert\tau_n\rVert_{L^2}\le C_p M_p h^{p+1}$ (and analogously in $L^\infty$) with FGT/coarsening perturbation $\lVert\eta_n\rVert \le C_{\text{op}}B_{\max}\varepsilon_{\text{FGT}}$. Then for $N \ge n_{\text{start}}$,

    $$
    \begin{aligned}
    \lVert u_N - u(t_N)\rVert_{L^2(D)} &\le e^{-d\pi^2(t_N-t_{n_{\text{start}}})}\lVert e_{n_{\text{start}}}\rVert_{L^2} + \frac{1+d\pi^2 h}{d\pi^2}C_p M_p h^p + \frac{C_{\text{op}}B_{\max}}{1-e^{-d\pi^2 h}}\varepsilon_{\text{FGT}}, \\[4pt]
    \lVert u_N - u(t_N)\rVert_{L^\infty(D)} &\le \lVert e_{n_{\text{start}}}\rVert_{L^\infty} + T C_{p,\infty}M_{p,\infty} h^p + \frac{T}{h}C_{\text{op},\infty}B_{\max,\infty}\varepsilon_{\text{FGT}}.
    \end{aligned}
    $$

???+ proof "Proof"

    The global error $e_n := u_n - u(t_n)$ satisfies the recurrence

    $$
    e_{n+1} = H(h)e_n + \tau_n + \eta_n \qquad (n \ge n_{\text{start}}).
    $$

    In $L^2(D)$, iterating $\lVert H(h)\rVert_{L^2\to L^2} = e^{-d\pi^2 h} < 1$, summing the geometric series, and using $\frac{h}{1 - e^{-d\pi^2 h}} \le \frac{1 + d\pi^2 h}{d\pi^2}$ yields the first bound.

    In $L^\infty(D)$, summing at most $N_T = T/h$ steps under $\lVert H(h)\rVert_{L^\infty\to L^\infty} \le 1$ yields the second.

!!! theorem "Proposition 2.3 (Four semilinear stepping components and per-step FGT call counts)"
    For $\partial_t u = d\Delta u + \mathcal{N}(u, x, z, t)$ with $\mathcal{N}$ locally Lipschitz in $u$ (constant $L_f$), call counts below assume no capacity retries, while formal convergence rates assume sufficient temporal regularity for extrapolation, Peano bounds on the corrected quadrature remainder, and matching accuracy in startup, spatial discretization, and wall-trace extraction:

    1. **Pointwise-implicit `AM-s` (`SEMI_IMPLICIT_PT`, for algebraic reactions $\gamma u(1-u)+g$)**: At $s_0=0$ each Chebyshev node decouples into a scalar quadratic equation, while $s_1=h$ merges $H(h)(u_n + h b_1^{\text{AM}}f_n)$, requiring **$s - 1$ FGT calls** per steady step (`1` for `AM2`, `3` for `AM4`).
    2. **Classical predictor–corrector `AB-s–AM-s` (`SEMI_PC_AB_AM`)**: The predictor computes $W_0 = H(h)u_n$ (`1` call) and $W_i = H(ih)f_{n+1-i}$ ($i=1,\dots,s$, `s` calls) for **$s + 1$ FGT calls** (`3` for `AB2–AM2`, `5` for `AB4–AM4`); the corrector recombines $W_0, W_1,\dots,W_{s-1}$ on the tree with **zero extra FGT calls**.
    3. **Shared-weight extrapolated predictor–corrector `EAM-s-PEC` (`SEMI_PC_EAM`)**: Each steady step forms the shared history sum using **$s - 1$ MOI-FGT calls** (`3` for `EAM4-PEC`), extrapolates the right endpoint from history ($3f_n-3f_{n-1}+f_{n-2}$ at 4th order; $2f_n-f_{n-1}$ or $f_n$ at 2nd order), and performs one explicit $\mathrm{PECE}$ pass (`2` nonlinear evaluations, `0` extra FGT calls, `0` inversions), achieving $O(h^{s+1})$ local and $O(h^s)$ global accuracy under the assumptions above. Although motivated by nonlinearities where $s_0=0$ cannot be inverted pointwise, only algebraic Fisher–KPP reaction has been implemented and tested so far, where its call count and accuracy match point-implicit `AM4` (Table 6.10).
    4. **Semilinear self-starter (`step_semi_rich_simpson`)**: Over $[t_k, t_k+h]$, running `AM2` ($M=2$) with one $h/2$ step and two $h/4$ substeps extrapolates the midpoint via symmetric Richardson extrapolation,

        $$
        u_{k+1/2}^{\text{Rich}} = \frac{4u^{(h/4)} - u^{(h/2)}}{3},
        $$

        before completing a Simpson pass (`5` FGT calls, `0` elliptic solves). Note that 4th-order midpoint accuracy requires leading errors of the $h/2$ and $h/4$ substeps to cancel uniformly up to the wall, which need not hold for general forcing: e.g., for $u_0=0$, $\gamma=0$, $g(t)=t^2$, a self-wall-corrected trapezoidal substep of size $a$ retains a $a^3/6$ temporal error at the wall, leaving a leading midpoint wall error of $-h^3/288 \neq 0$. Propagated under $\lVert H\rVert_{L_\infty\to L_\infty}\le 1$, an $O(h^3)$ startup error can cap global $L_\infty$ convergence at 3rd order (potentially explaining the dip to `3.42` and `2.94` from $16\to 32$ steps for `AM4` and `AB4–AM4` in Table 6.10; isolated startup errors were not archived). Single-step `GL-3` startup or finer Richardson substeps can remove this bottleneck.

## 3. Order-Reduction Mechanism from Incompatible Even Wall Derivatives and Near-Wall Short-Time Correction Theory {#en-sec-3}

### 3.1 Order Reduction Across Three Smooth Forcing Archetypes and Self-Similar Boundary-Layer Scaling {#en-sec-3-1}

Fixing $d = 0.2,\; T = 0.1,\; u_0 \equiv 0,\; \varepsilon_{\text{FGT}} = 10^{-12}$, we test all seven schemes without near-wall correction on three analytic sources that share identical interior smoothness and differ solely in their wall behavior at $z=0,1$:

- **Case 1**: $f_1(x,z,t) = \cos(20t+0.4)\cos(2\pi x)\sin(2\pi z)$, whose value and all even normal derivatives vanish at $z=0,1$;
- **Case 2**: $f_2(x,z,t) = \cos(20t+0.4)\,z(1-z)$, which satisfies $f_2\big\rvert_{z=0,1} = 0$ while $\partial_{zz}f_2\big\rvert_{z=0,1} = -2\cos(20t+0.4) \neq 0$;
- **Case 3**: $f_3(x,z,t) = \cos(20t+0.4)$, which is nonzero directly on the walls.

**Sampling convention for errors and wall residuals**: Throughout all numerical tables, $\lVert e\rVert_{L_\infty}$ ("sampled max error") and $\lVert e\rVert_{L_2}$ are evaluated on cell-centered $n_x\times n_z$ uniform grids

$$
\mathcal{G}_{n_x,n_z} = \left\{\left(\frac{i - 1/2}{n_x},\; \frac{j - 1/2}{n_z}\right) : 1 \le i \le n_x,\; 1 \le j \le n_z\right\},
$$

which exclude $z=0,1$ (closest points sit at $1/(2n_z)$ from the walls); errors directly on $z=0,1$ are reported separately as the **wall residual** (maximum magnitude of wall-adjacent leaf polynomials evaluated at $z=0,1$). Cell-centered max error can therefore be slightly smaller than the wall residual—for example `5.26e-04` vs. `5.76e-04` for 64-step trapezoidal on Case 3 in Table 3.1. Sections 1–3 use continuous spatial norms in proofs.

Table 3.1 and Figure 3.1 summarize uncorrected convergence: on Case 1 all seven schemes hit their design orders (2, 3, 4, 6); on parabolic Case 2 every 4th- and 6th-order scheme collapses to `~2.02` in $L_\infty$ and `~2.26` in $L_2$ (3rd-order `EAM3` still shows `2.98` at $N_T=64$ because interior $(\omega\Delta t)^3$ error at $\omega=20$ masks the wall layer, before dropping to `2.04` in $L_\infty$ and `2.64` in $L_2$ by $N_T=512$ in Table 6.2). On Case 3 ($f\rvert_w\neq 0$), every scheme drops further to `1.00–1.07` in $L_\infty$, and closed rules ($w_{\text{right}}\neq 0$) leave an $O(\Delta t)$ wall residual $\lvert w_{\text{right}}\rvert\lvert f(T)\rvert_w$.

**Table 3.1** Uncorrected errors, observed convergence orders, and wall residuals across Cases 1–3 ($d=0.2,\; T=0.1$).

|Time-stepping scheme|Steps $N_T$|Case 1 ($\sin 2\pi z$) $\lVert e\rVert_{L_\infty}$ (ord)|Case 2 ($z(1-z)$) $\lVert e\rVert_{L_\infty}$ (ord)|Case 2 ($z(1-z)$) $\lVert e\rVert_{L_2}$ (ord)|Case 3 ($f\rvert_w\neq 0$) $\lVert e\rVert_{L_\infty}$ (ord)|Case 3 wall res.|
|---|---:|---:|---:|---:|---:|---:|
|Trapezoidal / EAM2 (2nd)|64|`5.40e-06` (2.00)|`4.87e-07` (2.00)|`3.76e-07` (2.00)|`5.26e-04` (1.04)|`5.76e-04`|
|Midpoint GL-1 (2nd)|64|`2.70e-06` (2.00)|`2.44e-07` (2.00)|`1.88e-07` (2.00)|`8.47e-05` (1.01)|`1.93e-14`|
|Multistep EAM3 (3rd)|64|`3.76e-08` (3.00)|`2.31e-08` (2.98)|`1.68e-08` (2.95)|`4.33e-04` (1.04)|`4.80e-04`|
|Simpson (4th)|64|`2.02e-11` (4.00)|`2.98e-09` (2.02)|`3.99e-10` (2.26)|`1.62e-04` (1.07)|`1.92e-04`|
|Gauss GL-2 (4th)|64|`1.35e-11` (4.00)|`1.49e-09` (2.03)|`2.14e-10` (2.26)|`2.77e-05` (1.00)|`4.25e-13`|
|Multistep EAM4 (4th)|64|`1.48e-09` (3.94)|`1.66e-08` (2.02)|`2.78e-09` (2.30)|`3.86e-04` (1.05)|`4.32e-04`|
|Gauss GL-3 (6th)|8|`1.57e-11` (6.02)|`2.34e-08` (2.03)|`4.76e-09` (2.29)|`1.12e-04` (1.01)|`1.28e-12`|

![Figure 3.1: Uncorrected MOI-FGT convergence across Cases 1–3, near-wall pointwise error profiles, and self-similar boundary-layer collapse.](../../../assets/moi-fgt-forced/figures/fig_wall_corr_discovery.png)

Figure 3.1(b) plots Case 2 errors along $x=0.25$ for $z\in[0, 0.20]$: away from the wall ($0.16\le z\le 0.20$), uncorrected `GL-3` at $N_T = 8, 16, 32, 64$ plunges to `1.29e-10`, `1.68e-12`, `1.96e-14`, `4.95e-15`, confirming that order reduction is confined to an $O(\sqrt{d\Delta t})$ boundary layer. Rescaling uncorrected Simpson profiles by $\Delta t^{-2}$ against $z/\sqrt{4d\Delta t}$ in Figure 3.1(c) collapses all four step sizes onto a single curve.

Zero wall value paired with nonzero even normal derivatives arises generically in nonlinear problems: whenever $u$ (and $\theta$, $\boldsymbol{u}$) vanishes at the wall together with its second derivative, quadratic reaction and no-slip Rayleigh–Bénard advection satisfy

$$
\partial_{zz}\big[\gamma u(1-u)\big]\Big\rvert_w = -2\gamma\big(u_z\rvert_w\big)^2, \qquad \partial_{zz}(-u\theta_x - w\theta_z)\Big\rvert_w = -(2u_z\theta_{xz} + w_{zz}\theta_z)\Big\rvert_w,
$$

which are nonzero whenever the wall heat flux $u_z\rvert_w$ (or velocity–temperature gradient coupling) is nonzero, reducing uncorrected quadrature to second order.

### 3.2 Parity Dichotomy Under Odd Reflection and Uncorrected Order Bounds {#en-sec-3-2}

#### 3.2.1 One-Dimensional Half-Space Warm-Up: How Order Reduction Emerges {#en-sec-3-2-1}

Before stating the general expansion, convolving the first three monomials $p_0(\eta)=1$, $p_1(\eta)=\eta$, and $p_2(\eta)=\frac{1}{2}\eta^2$ on $\eta \ge 0$—extended by odd reflection $\tilde p_j(\eta) := \operatorname{sgn}(\eta)\frac{\lvert\eta\rvert^j}{j!}$—against the 1D Gaussian $G_{4ds}(z-\eta)$ ($z \ge 0,\; s > 0$) reveals the exact analytic origin of the three convergence regimes in Table 3.1:

- **Zeroth-degree term $p_0(\eta) = 1$ (Case 3, nonzero wall value)**: Odd reflection $\tilde p_0(\eta) = \operatorname{sgn}(\eta) = 1 - 2\,\mathbf{1}_{(-\infty,0)}(\eta)$ has a jump of amplitude $2$ across $\eta = 0$. Direct integration gives

    $$
    \big(H_z^D(s)p_0\big)(z) = \int_{-\infty}^\infty G_{4ds}(z-\eta)\,\operatorname{sgn}(\eta)\,d\eta = 1 - \operatorname{erfc}\!\left(\frac{z}{\sqrt{4ds}}\right) = \operatorname{erf}\!\left(\frac{z}{\sqrt{4ds}}\right).
    $$

    At any fixed interior point $z > 0$, this approaches $1$ exponentially fast as $s \to 0^+$; inside the boundary layer $z \sim \sqrt{4ds}$, however, its first derivative with respect to lag $s$ blows up:

    $$
    \partial_s\big(H_z^D(s)p_0\big)(z) = -\frac{1}{\sqrt{\pi}\,s}\,\frac{z}{\sqrt{4ds}}\,\exp\!\left(-\frac{z^2}{4ds}\right) = \Theta(s^{-1}) \qquad \big(z \sim \sqrt{4ds}\big),
    $$

    leaving an $\Theta(h)$ quadrature deficit across $z \lesssim \sqrt{4dh}$ for any fixed-node quadrature rule on $[0,h]$.

- **First-degree term $p_1(\eta) = \eta$ (Case 1, odd modes)**: Because $-\lvert\eta\rvert = \eta$ for $\eta < 0$, the odd extension pieces together into the globally smooth linear function $\tilde p_1(\eta) \equiv \eta \in C^\infty(\mathbb{R})$ with no derivative jumps across $\eta=0$. Its Gaussian convolution is simply

    $$
    \big(H_z^D(s)p_1\big)(z) = \int_{-\infty}^\infty G_{4ds}(z-\eta)\,\eta\,d\eta = z,
    $$

    a constant in $s$ integrated with zero error by every consistent quadrature rule.

- **Second-degree term $p_2(\eta) = \frac{1}{2}\eta^2$ (Case 2, zero wall value with nonzero curvature)**: Its odd reflection $\tilde p_2(\eta) = \frac{1}{2}\eta\lvert\eta\rvert = \frac{1}{2}\eta^2 - \mathbf{1}_{(-\infty,0)}(\eta)\eta^2$ has continuous value and first derivative at $\eta=0$, while $\tilde p_2''(\eta) = \operatorname{sgn}(\eta)$ jumps. Integration by parts gives

    $$
    \big(H_z^D(s)p_2\big)(z) = \Big(\frac{1}{2}z^2 + ds\Big)\operatorname{erf}\!\left(\frac{z}{\sqrt{4ds}}\right) + z\sqrt{\frac{ds}{\pi}}\,\exp\!\left(-\frac{z^2}{4ds}\right), \qquad \partial_s\big(H_z^D(s)p_2\big)(z) = d\,\operatorname{erf}\!\left(\frac{z}{\sqrt{4ds}}\right).
    $$

    Now the first $s$-derivative is bounded up to $s=0$, whereas differentiating once more returns to the $p_0$ singularity with $\partial_s^2(H_z^D(s)p_2) = \Theta(s^{-1})$ for $z \sim \sqrt{4ds}$. Single-step quadrature error is therefore capped at $O(h^2)$, collapsing every 4th- and 6th-order rule to second order on Case 2.

Extending this pattern to general odd powers $j = 2k+1$ and even powers $j = 2k$ gives Lemma 3.1.

#### 3.2.2 General Odd/Even Monomial Convolutions and Global Order-Reduction Bounds {#en-sec-3-2-2}

!!! theorem "Lemma 3.1 (Smoothness dichotomy of odd vs. even monomials under odd reflection)"
    Let $\varphi \in C^{2M+2}([0,1])$ have Taylor expansion $\varphi(\eta) = \sum_{j=0}^{2M+1} \frac{\varphi^{(j)}(0)}{j!}\eta^j + R_{2M+2}(\eta)$ at $\eta = 0^+$, and let $\tilde p_j(\eta) := \operatorname{sgn}(\eta)\frac{\lvert\eta\rvert^j}{j!}$ denote the odd reflection of $p_j(\eta) := \frac{\eta^j}{j!}$ ($\eta \ge 0$). Convolving $\tilde p_j$ with $G_{4ds}(z-\eta)$ for $z \ge 0,\; s > 0$ splits into two cases:

    1. **Odd powers ($j = 2k+1,\; k \ge 0$)**: Globally $\tilde p_{2k+1}(\eta) \equiv \frac{\eta^{2k+1}}{(2k+1)!} \in C^\infty(\mathbb{R})$, and its Gaussian convolution is an exact degree-$k$ polynomial in $s$:

        $$
        \int_{-\infty}^\infty G_{4ds}(z-\eta)\,\tilde p_{2k+1}(\eta)\,d\eta = \sum_{r=0}^{k} \frac{(ds)^r}{r!}\,\frac{z^{2k+1-2r}}{(2k+1-2r)!};
        $$

    2. **Even powers ($j = 2k,\; k \ge 0$)**: Writing $\tilde p_{2k}(\eta) = \frac{\eta^{2k}}{(2k)!} - 2\,\mathbf{1}_{(-\infty,0)}(\eta)\frac{\eta^{2k}}{(2k)!}$ exposes a jump in the $2k$-th derivative across $\eta = 0$, splitting the convolution into a degree-$k$ polynomial in $s$ minus a non-analytic near-wall boundary-layer integral:

    $$
    \int_{-\infty}^\infty G_{4ds}(z-\eta)\,\tilde p_{2k}(\eta)\,d\eta = \sum_{r=0}^{k} \frac{(ds)^r}{r!}\,\frac{z^{2k-2r}}{(2k-2r)!} - \frac{2}{\sqrt{4\pi ds}\,(2k)!}\int_0^\infty (\zeta')^{2k}\exp\!\left(-\frac{(z+\zeta')^2}{4ds}\right)d\zeta'.
    $$

???+ proof "Proof"

    - **Odd case (1)**: Since $-\lvert\eta\rvert^{2k+1} = \eta^{2k+1}$ for $\eta < 0$, $\tilde p_{2k+1}$ is the smooth monomial $\frac{\eta^{2k+1}}{(2k+1)!}$ on all of $\mathbb{R}$. Substituting $\eta = z + \sqrt{4ds}\,v$ and expanding binomially zeros out odd powers of $v$, while Gaussian moments $\pi^{-1/2}\int_{-\infty}^\infty v^{2r}e^{-v^2}dv = \frac{(2r)!}{4^r r!}$ give (1).
    - **Even case (2)**: Decomposing $\tilde p_{2k}$ into the global monomial $\frac{\eta^{2k}}{(2k)!}$ minus twice its restriction to $(-\infty,0)$ yields the degree-$k$ polynomial from the first part and, upon setting $\eta = -\zeta'$, the boundary-layer integral in (2). Integrating that layer over $z \in [0,\infty)$ gives $O(d^{k+1/2}s^{k+1/2})$, whose $(k+1)$-st derivative in $s$ diverges as $s\to 0^+$.

Before stating Theorem 3.1, two features of the passage from a single step to $N_T = T/h$ steps are worth clarifying:

- **Why does an $O(h^{k_0+1})$ single-step deficit stay $O(h^{k_0+1})$ globally after $N_T = T/h$ steps instead of losing one order to $O(h^{k_0})$?**
    Write $u(\cdot,T) = \int_0^T H(s)f(\cdot,T-s)\,ds = \sum_{m=0}^{N_T-1}\int_{mh}^{(m+1)h} W(s)\,ds$. Only the final few steps near $T$ ($m=0,1,2,\dots$, small lag $s\sim mh$) see a sharp boundary layer; earlier history intervals ($m \ge 1$) have already been smoothed by diffusion over $s \asymp mh$, damping $\partial_s^p W$ like $(mh)^{k_0-p}$ and shrinking the $m$-th step quadrature error to $O(h^{p+1}(mh)^{k_0-p}) = O(h^{k_0+1}m^{-(p-k_0)})$. Whenever $p \ge k_0 + 2$, $\sum_{m=1}^{N_T-1} m^{-(p-k_0)} < \infty$ uniformly in $N_T$, preventing $T/h$ error growth.

- **Why is the $L_2(D)$ rate $1/4$ order higher than $L_\infty(D)$ (e.g., `2.26` vs. `2.02` on Case 2 in Table 3.1)?**
    An $O(h^{k_0+1})$ error localized to a wall layer of thickness $\delta_{\text{BL}} = \sqrt{4dh} = O(h^{1/2})$ picks up $\sqrt{\delta_{\text{BL}}} = O(h^{1/4})$ under the $L_2(D)$ integral, yielding $O(h^{k_0+5/4})$.

!!! theorem "Theorem 3.1 (Error-order upper bounds for uncorrected quadrature)"
    Let $f \in C^\infty(\bar D \times [0,T])$ be $1$-periodic in $x$, and denote $L_- := \partial_\tau - d\Delta$. Let $k_0 \in \{0, 1, \dots, p-2\}$ be the first wall-incompatibility index, so $(L_-^j f)\big\rvert_{z=0,1} \equiv 0$ on $[0,1)\times[0,T]$ for $0 \le j < k_0$ while $(L_-^{k_0} f)(\cdot, z_w, T) \not\equiv 0$ on at least one wall $z_w \in \{0,1\}$. For a fixed-scaling quadrature rule $s_m=h\sigma_m\ge 0$, $w_m=h b_m$ ($\sigma_m, b_m$ independent of $h$) of design order $p \ge k_0 + 2$ ($d_{\text{alg}} \ge p - 1$) without near-wall correction, assuming exact spatial propagation and matching startup accuracy, the final-time error satisfies

    $$
    \big\lVert u(\cdot, T) - u_{N_T}^{\text{raw}} \big\rVert_{L_\infty(D)} = O\!\big(h^{k_0 + 1}\big), \qquad
    \big\lVert u(\cdot, T) - u_{N_T}^{\text{raw}} \big\rVert_{L_2(D)} = O\!\big(h^{k_0 + 5/4}\big).
    $$

    Writing $w_{\text{right}}=\sum_{m:s_m=0}w_m$, because positive-lag propagations vanish on $z=0,1$, the uncorrected wall trace equals $w_{\text{right}} f(\cdot,z_w,T)$: when $k_0=0$ and $w_{\text{right}}\neq 0$, the wall residual is $\lvert w_{\text{right}}\rvert\max_w\lVert f(\cdot,z_w,T)\rVert_\infty=\Theta(h)$; when $w_{\text{right}}=0$, the wall trace is zero while interior points at $z\sim\sqrt{4dh}$ still incur $O(h)$ error.

???+ proof "Proof"

    Without loss of generality take $u_0 \equiv 0$ and $\psi_{k_0}(\cdot, T) := (L_-^{k_0}f)(\cdot, 0, T) \not\equiv 0$ at $z=0$. With $W(x,z,s) := (H(s)f(\cdot, T-s))(x,z)$, decompose the $N_T$-step error into subinterval contributions $\sum_{m=0}^{N_T-1} E^{(m)}$ over $I_m = [mh, (m+1)h]$.

    First simplify the wall traces. Because $(\partial_\tau - d\partial_{xx})$ commutes with restriction to $z=0$, induction on $j$ shows $(L_-^j f)\big\rvert_{z=0} \equiv 0$ ($0 \le j < k_0$) is equivalent to $\partial_z^{2j}f(x,0,\tau) \equiv 0$ ($0 \le j < k_0$), reducing the leading nonzero trace to

    $$
    \psi_{k_0}(x, \tau) = (-d)^{k_0}\,\partial_z^{2k_0}f(x, 0, \tau).
    $$

    By Lemma 3.1(2), the leading singular part of $W(x,z,s)$ near $z=0$ is

    $$
    W_{\text{sing},k_0}(x,z,s) = -(-1)^{k_0}\psi_{k_0}(x,T)\,(4s)^{k_0}\,\mathcal{F}_{k_0}\!\left(\frac{z}{\sqrt{4ds}}\right), \qquad \mathcal{F}_{k_0}(\xi) := \frac{2}{\sqrt{\pi}(2k_0)!}\int_0^\infty u^{2k_0}e^{-(\xi+u)^2}du.
    $$

    Next bound the final step $m = 0$. Rescaling $s = h\sigma$, $w_r = h b_r$, and $\hat z = z/\sqrt{4dh}$ (with the boundary-layer kernel defined as $0$ at $\sigma_r = 0$) gives

    $$
    E_{\text{sing}}^{(0)}(x, z) = -(-1)^{k_0}\,4^{k_0}\,\psi_{k_0}(x, T)\,h^{k_0 + 1}\,\Phi_{k_0}(\hat z), \qquad
    \Phi_{k_0}(\hat z) := \int_0^1 \sigma^{k_0}\mathcal{F}_{k_0}\!\left(\frac{\hat z}{\sqrt{\sigma}}\right)d\sigma - \sum_{r=1}^{N_q} b_r\sigma_r^{k_0}\mathcal{F}_{k_0}\!\left(\frac{\hat z}{\sqrt{\sigma_r}}\right).
    $$

    Since $\Phi_{k_0} \in L^\infty([0,\infty))\cap L^2([0,\infty))$ (with $dz = \sqrt{4dh}\,d\hat z$ contributing $h^{1/4}$ in $L_2$), $m=0$ contributes $O(h^{k_0+1})$ in $L_\infty(D)$ and $O(h^{k_0+5/4})$ in $L_2(D)$ (and identically at $z=1$ with $1-z$).

    Finally bound history steps $m \ge 1$. With wall distances $r_0=z,\; r_1=1-z$ and rapidly decaying envelopes $\widetilde\Psi^{(w)}$,

    $$
    \big\lvert\partial_s^p W(x,z,s)\big\rvert \le C\,s^{k_0-p}\sum_{w=0}^1\Big\lvert\widetilde\Psi^{(w)}\!\Big(\frac{r_w}{\sqrt{4ds}}\Big)\Big\rvert + C_{\text{reg}}.
    $$

    Applying the order-$p$ Peano remainder on the convex hull $[mh, mh+S]$ ($S=\max(h,\max_r s_r)=O(h)$, e.g. $(m+3)h$ for `EAM4`), where $s\asymp mh$ for all $m\ge 1$, gives

    $$
    \big\lVert E^{(m)}\big\rVert_{L_\infty(D)} \le C_p\,h^{k_0+1}\,m^{-(p-k_0)}, \qquad
    \big\lVert E^{(m)}\big\rVert_{L_2(D)} \le C'_p\,h^{k_0+5/4}\,m^{-(p-k_0-1/4)} \qquad (m \ge 1),
    $$

    whose sums over $m \ge 1$ converge uniformly for $p \ge k_0 + 2$ (a matching lower bound would additionally require ruling out accidental cancellation between $m=0$ and $m\ge 1$).

!!! remark "Remark 3.1 (Spatial scale separation at the critical index $k_0 = p - 1$)"
    When the first incompatible index sits at $k_0 = p - 1$ (e.g., $c_0 = c_2 = c_4 = 0$, $c_6 \neq 0$ at $p=4$), taking $\sup_z$ inside the sum over $m$ gives $\sum_{m=1}^{N_T-1} m^{-1} = O(\ln(T/h))$; summing over $m$ at fixed $z>0$ *before* taking $\sup_{z>0}$ eliminates this apparent logarithmic loss on the leading term.

    Specifically, critical terms $k+q=p-1$ satisfy $\partial_s^p\big[s^q \mathcal{J}_k(z, s)\big] = s^{-1}\Psi_{k,q}(z/\sqrt{4ds})$ with Gaussian decay as $u\to\infty$. For the principal term $(k_0, q) = (p-1, 0)$, iterating Proposition 3.1(2) gives

    $$
    \partial_s^p \mathcal{J}_{p-1}(z, s) = \partial_s \mathcal{J}_0(z, s) = \frac{1}{\sqrt{\pi}\,s}\,\frac{z}{\sqrt{4ds}}\,\exp\!\left(-\frac{z^2}{4ds}\right), \qquad \Psi_{p-1,0}(u) = \frac{1}{\sqrt{\pi}}\,u e^{-u^2} = O(u) \quad (u\to 0^+).
    $$

    Summing over $m = 1, \dots, N_T - 1$ at fixed $z > 0$ via $u = z/\sqrt{4ds}$ ($ds/s = -2\,du/u$) before taking $\sup_{z>0}$ yields

    $$
    \sup_{z>0}\sum_{m=1}^{N_T-1} h^{p+1}\big\lvert\partial_s^p \mathcal{J}_{p-1}(z, s_m)\big\rvert \;\lesssim\; 2\,h^p \int_0^\infty \big\lvert\Psi_{p-1,0}(u)\big\rvert\,\frac{du}{u} = O(h^p),
    $$

    with no $\ln(T/h)$ factor, while $L_2(D)$ sums $\sum_{m=1}^{N_T-1} h^{p+1/4}m^{-3/4} = O(h^p)$ directly. Term-by-term verification of $\Psi_{k,q}(u) = O(u)$ ($u\to 0^+$) for the remaining $q \ge 1$ terms with $k+q=p-1$ is omitted here; subject to that check, $k_0 = p - 1$ preserves full $O(h^p)$ convergence in both $L_\infty(D)$ and $L_2(D)$, motivating the $k\le 2$ truncation for discrete `pfield` sources at $p=4$ in Section 4.5.

### 3.3 Half-Space Boundary-Layer Kernels, Singularity Subtraction, and Closed-Form Temporal Moments {#en-sec-3-3}

#### 3.3.1 Strategy: Singularity Subtraction with Zero Extra FGT Calls {#en-sec-3-3-1}

Because order reduction stems entirely from the non-smooth near-wall part of $W_n(x,z,s) = (H(s)f(\cdot,t_{n+1}-s))(x,z)$, full order can be restored by **singularity subtraction**. Suppose we construct from local wall data an explicit singular part $W_{n,\text{sing}}(s)$ capturing all even normal-derivative jumps up to order $2p-2$, rendering $W_n(s) - W_{n,\text{sing}}(s)$ $p$-times weakly differentiable in $s$. Adding and subtracting $W_{n,\text{sing}}$ inside the Duhamel integral yields

$$
\begin{aligned}
\int_0^h W_n(s)\,ds &= \int_0^h \big(W_n(s) - W_{n,\text{sing}}(s)\big)\,ds + \int_0^h W_{n,\text{sing}}(s)\,ds \\
&\approx Q_h\big[W_n - W_{n,\text{sing}}\big] + \int_0^h W_{n,\text{sing}}(s)\,ds = \underbrace{Q_h[W_n]}_{\text{existing 2D MOI-FGT quadrature}} + \underbrace{\left(\int_0^h W_{n,\text{sing}}(s)\,ds - Q_h[W_{n,\text{sing}}]\right)}_{=\,\mathcal{D}_Q[W_{n,\text{sing}}] \,=:\, \delta u_n^{\text{BL}}}.
\end{aligned}
$$

This rearrangement offers three practical advantages:

1. **Zero changes to 2D propagation**: $Q_h[W_n]$ is the unmodified target-clipped 2D MOI-FGT quadrature—no kernel edits and zero extra 2D FGT calls;
2. **Nodal error cancellation plus exact short-time restoration**: $-Q_h[W_{n,\text{sing}}]$ subtracts the quadrature-sampled singular layer while $+\int_0^h W_{n,\text{sing}}(s)\,ds$ restores its exact analytical integral;
3. **Exponential localization**: $W_{n,\text{sing}}$ is supported within an $O(\sqrt{dh})$ strip along $z=0,1$, reducing evaluation to 1D wall slices and cached lookup tables on near-wall leaves.

Making $\delta u_n^{\text{BL}}$ purely algebraic requires expressing Lemma 3.1(2)'s half-space integral in standard special functions and finding closed-form antiderivatives against $s^q$—achieved via repeated integrals of the complementary error function.

#### 3.3.2 Half-Space Kernel $\mathcal{J}_k(\zeta,s)$ and Temporal Antiderivative Ladder {#en-sec-3-3-2}

!!! definition "Definition 3.2 (Repeated integrals of the complementary error function)"
    [16] For integer $n \ge -1$ and $\xi \ge 0$, define recursively

    $$
    i^{-1}\operatorname{erfc}(\xi) := \frac{2}{\sqrt{\pi}}e^{-\xi^2}, \qquad
    i^0\operatorname{erfc}(\xi) := \operatorname{erfc}(\xi), \qquad
    i^n\operatorname{erfc}(\xi) := \int_\xi^\infty i^{n-1}\operatorname{erfc}(t)\,dt \quad (n \ge 1).
    $$

!!! theorem "Lemma 3.2 (Integral representation and three-term recurrence of $i^n\operatorname{erfc}$)"
    [16, 17] For all $\xi \ge 0$ and $n \ge 0$,

    $$
    i^n\operatorname{erfc}(\xi) = \frac{2}{\sqrt{\pi}\,n!}\int_0^\infty u^n e^{-(\xi + u)^2}\,du, \qquad
    \frac{d}{d\xi}i^n\operatorname{erfc}(\xi) = -i^{n-1}\operatorname{erfc}(\xi),
    $$

    with wall value and three-term recurrence

    $$
    i^{2k}\operatorname{erfc}(0) = \frac{1}{4^k k!}, \qquad
    i^{n-2}\operatorname{erfc}(\xi) = 2\xi\,i^{n-1}\operatorname{erfc}(\xi) + 2n\,i^n\operatorname{erfc}(\xi) \quad (n \ge 1).\ \blacksquare
    $$

    Even-order $i^{2k}\operatorname{erfc}$ functions turn Lemma 3.1(2)'s layer integral into an exact temporal antiderivative ladder:

!!! theorem "Proposition 3.1 (Half-space kernel $\mathcal{J}_k(\zeta,s)$ and temporal derivative ladder)"
    For wall distance $\zeta \ge 0$ and lag $s \ge 0$:

    1. **Kernel representation**: The boundary-layer integral in Lemma 3.1(2) equals $d^k \mathcal{J}_k(\zeta, s)$, where

        $$
        \mathcal{J}_k(\zeta, s) := \begin{cases}
        (4s)^k\,i^{2k}\operatorname{erfc}\!\left(\dfrac{\zeta}{\sqrt{4ds}}\right), & s > 0, \\[8pt]
        0, & s = 0 \quad (\forall\,\zeta \ge 0),
        \end{cases} \qquad \mathcal{J}_k(0, s) = \frac{s^k}{k!} \quad (s > 0);
        $$

    2. **Temporal ladder identity**: For every integer $m \ge 0$, $\zeta \ge 0$, and $s > 0$,

        $$
        \partial_s \mathcal{J}_{m+1}(\zeta, s) = \mathcal{J}_m(\zeta, s), \qquad \lim_{s\to 0^+}\sup_{\zeta\ge 0}\big\lvert\mathcal{J}_{m+1}(\zeta,s)\big\rvert = 0;
        $$

    3. **Two-wall paired kernels**: Defining

        $$
        \widetilde{\mathcal{J}}_k^{(0)}(z, s) := \mathcal{J}_k(z, s) - \mathcal{J}_k(2 - z, s), \qquad
        \widetilde{\mathcal{J}}_k^{(1)}(z, s) := \mathcal{J}_k(1 - z, s) - \mathcal{J}_k(1 + z, s),
        $$

        enforces $\widetilde{\mathcal{J}}_k^{(0)}(1, s) = \widetilde{\mathcal{J}}_k^{(1)}(0, s) \equiv 0$ at the opposite wall, while higher periodic images at distance $\ge 2$ contribute at most $O(\frac{s^k}{k!}e^{-1/(ds)})$.

???+ proof "Proof"

    - **Property (1)**: Substituting $\zeta' = \sqrt{4ds}\,u$ into Lemma 3.1(2) and matching Lemma 3.2 gives the formula, with $i^{2k}\operatorname{erfc}(0) = \frac{1}{4^k k!}$ yielding $\mathcal{J}_k(0,s) = \frac{s^k}{k!}$.
    - **Property (2)**: Setting $\xi = \zeta/\sqrt{4ds}$ ($\partial_s\xi = -\frac{\xi}{2s}$), differentiating $\mathcal{J}_{m+1}(\zeta,s)$ in $s$, and applying Lemma 3.2's recurrence with $n = 2m+2$ gives

        $$
        \partial_s\mathcal{J}_{m+1}(\zeta, s) = (4s)^m\Big[2\xi\,i^{2m+1}\operatorname{erfc}(\xi) + 2(2m+2)\,i^{2m+2}\operatorname{erfc}(\xi)\Big] = (4s)^m i^{2m}\operatorname{erfc}(\xi) = \mathcal{J}_m(\zeta, s).
        $$

    - **Property (3)**: Evaluating $\widetilde{\mathcal{J}}_k^{(0)}$ at $z=1$ and $\widetilde{\mathcal{J}}_k^{(1)}$ at $z=0$ cancels identically, while images at distance $\ge 2$ have $\xi \ge 1/\sqrt{ds}$ bounded by $O(\frac{s^k}{k!}e^{-1/(ds)})$.

#### 3.3.3 Tangential–Normal Decoupling in 2D Channels and Main Order-Recovery Theorem {#en-sec-3-3-3}

Returning to the 2D channel, write the $2k$-th wall-normal derivative traces of $f(y,\eta,\tau)$ at $\eta=0$ and $\eta=1$ as

$$
c_{2k}^{(0)}(x,\tau) := \partial_z^{2k}f(x,0,\tau), \qquad c_{2k}^{(1)}(x,\tau) := \partial_z^{2k}f(x,1,\tau).
$$

By tensor factorization $H(s) = H_x^{\text{per}}(s)\otimes H_z^D(s) = e^{sd\partial_{xx}}\otimes H_z^D(s)$, expanding $f$ normally near each wall sends even powers through $H_z^D(s)$ into $-d^k\widetilde{\mathcal{J}}_k^{(w)}(z,s)$, while the horizontal 1D periodic heat semigroup $e^{sd\partial_{xx}}$ acts solely on the smooth wall traces $c_{2k}^{(w)}(\cdot, t_{n+1}-s)$:

$$
\gamma_k^{(w)}(x, s) := \Big(e^{sd\partial_{xx}}c_{2k}^{(w)}(\cdot,\, t_{n+1}-s)\Big)(x).
$$

For an order-$p$ correction ($M = p - 1$), because $\widetilde{\mathcal{J}}_k^{(w)}(z,s)$ already scales as $s^k$, $\gamma_k^{(w)}(x,s)$ only needs expanding around $s = 0$ ($\tau = t_{n+1}$) through $s^{M-k}$. Expanding both the backward Taylor series in time and the operator exponential $e^{sd\partial_{xx}}$,

$$
c_{2k}^{(w)}(x, t_{n+1}-s) = \sum_{j=0}^{M-k} a_{k,j}^{(w)}(x)\,s^j + O(s^{M-k+1}), \qquad e^{sd\partial_{xx}} = \sum_{r=0}^{M-k} \frac{(sd)^r}{r!}\,\partial_{xx}^r + O(s^{M-k+1}),
$$

with $a_{k,j}^{(w)}(x) := \frac{(-1)^j}{j!}\partial_\tau^j c_{2k}^{(w)}(x, t_{n+1})$, and collecting powers $q = r + j$ gives $\gamma_k^{(w)}(x,s) = \sum_{q=0}^{M-k}\alpha_{k,q}^{(w)}(x)\,s^q + R_{\gamma,k,M-k}(x,s)$ with spatio-temporal wall coefficients

$$
\alpha_{k,q}^{(w)}(x) := \frac{1}{q!}\Big[\big(d\partial_{xx} - \partial_\tau\big)^q c_{2k}^{(w)}\Big](x, t_{n+1}) = \sum_{r=0}^{q} \frac{d^r}{r!}\,\partial_{xx}^r a_{k,\,q-r}^{(w)}(x), \qquad
a_{k,j}^{(w)}(x) := \frac{(-1)^j}{j!}\,\partial_\tau^j c_{2k}^{(w)}(x, t_{n+1}).
$$

!!! theorem "Theorem 3.2 (Full convergence-order recovery with near-wall deficit correction)"
    For any single-step or multistep rule of design order $p \ge 2$ ($d_{\text{alg}} \ge p - 1$), set $M = p - 1$ and augment $u_{n+1}^{\text{raw}}$ with the near-wall short-time deficit correction

    $$
    \boxed{
    u_{n+1}(x,z) = u_{n+1}^{\text{raw}}(x,z) + \delta u_n^{\text{BL}}(x,z), \qquad
    \delta u_n^{\text{BL}}(x,z) := -\sum_{w\in\{0,1\}}\sum_{k=0}^{p-1} d^k \sum_{q=0}^{p-1-k} \alpha_{k,q}^{(w)}(x)\,\mathcal{D}_Q\!\Big[s^q \widetilde{\mathcal{J}}_k^{(w)}(z, \cdot)\Big].
    }
    $$

    In the temporal semi-discrete regime (retaining untruncated kernels, exact wall derivatives, and order-$p$ startup), if $f \in C^{2p+2}(\bar D \times [0,T])$, the corrected single-step error satisfies $\big\lVert u(\cdot, t_{n+1}) - \big(H(h)u(\cdot,t_n) + Q_h[W_n] + \delta u_n^{\text{BL}}\big)\big\rVert_{L_\infty(D)} = O(h^{p+1})$, restoring global $O(h^p)$ convergence over $N_T = T/h$ steps in both $L_\infty(D)$ and $L_2(D)$ once spatial meshes and FGT tolerances resolve the layer.

???+ proof "Proof"

    Let $S=\max(h,\max_m s_m)=O(h)$ ($(p-1)h$ for `AM-p`, $ph$ for `AB-p`) so $[0,S]$ covers $[0,h]$ and all lag nodes, and denote the subtracted singular part by

    $$
    W_{n,\text{sing}}^{(p-1)}(x,z,s) := -\sum_{w\in\{0,1\}}\sum_{k=0}^{p-1} d^k \sum_{q=0}^{p-1-k}\alpha_{k,q}^{(w)}(x)\,s^q\widetilde{\mathcal{J}}_k^{(w)}(z,s).
    $$

    By linearity of $\mathcal{D}_Q$, the corrected single-step error decomposes as

    $$
    E_n^{\text{corr}} = \mathcal{D}_Q[W_n] - \mathcal{D}_Q\big[W_{n,\text{sing}}^{(p-1)}\big] = \mathcal{D}_Q\Big[W_{n,\text{reg}}^{(p-1)} - \sum_{w,k} d^k R_{\gamma,k,p-1-k}\widetilde{\mathcal{J}}_k^{(w)}\Big] + O\!\big(h e^{-1/(dS)}\big).
    $$

    Having canceled all even normal-derivative jumps of order $\le 2p-2$, the first remaining even index in $W_{n,\text{reg}}^{(p-1)}$ is $k_0' = p$, governed by $\mathcal{J}_p(\zeta, s)$. Applying Proposition 3.1(2) $p$ times gives, for all $s > 0$,

    $$
    \partial_s^p \mathcal{J}_p(\zeta, s) = \mathcal{J}_0(\zeta, s) = \operatorname{erfc}\!\left(\frac{\zeta}{\sqrt{4ds}}\right) \in [0, 1].
    $$

    One function-space subtlety deserves care: for fixed $\zeta > 0$, $\operatorname{erfc}(\zeta/\sqrt{4ds}) \to 0$ as $s\to 0^+$, yet for any $s > 0$ letting $\zeta \to 0^+$ gives $\operatorname{erfc}(\zeta/\sqrt{4ds}) \to 1$, so $\sup_{\zeta>0}\operatorname{erfc}(\zeta/\sqrt{4ds}) = 1 \not\to 0$. Thus $s \mapsto W_{n,\text{reg}}^{(p-1)}(\cdot, s)$ is not continuous at $s=0$ in the $L_\infty(D)$ norm and does not lie in $C^p([0,S]; L_\infty(D))$.

    Fixing each spatial point $(x,z) \in D$ *first*, however, the scalar function $s \mapsto W_{n,\text{reg}}^{(p-1)}(x,z,s)$ has absolutely continuous derivatives through order $p-1$ on $[0,S]$ and a $p$-th weak derivative uniformly bounded on $(0,S)\times D$ (belonging to the Sobolev–Bochner space $W^{p,\infty}((0,S); L_\infty(D))$). Applying the 1D Peano kernel remainder for bounded weak derivatives ($d_{\text{alg}} \ge p - 1$) pointwise at $(x,z)$ and then taking $\sup_{(x,z)\in D}$ bypasses the lack of uniform continuity at $s=0$:

    $$
    \big\lVert \mathcal{D}_Q\big[W_{n,\text{reg}}^{(p-1)}\big] \big\rVert_{L_\infty(D)} \le C_p\,h^{p+1}\,\big\lVert \partial_s^p W_{n,\text{reg}}^{(p-1)} \big\rVert_{L^\infty((0,S)\times D)} = O(h^{p+1}).
    $$

    Meanwhile $\lvert R_{\gamma,k,p-1-k}(x,s)\widetilde{\mathcal{J}}_k^{(w)}(z,s)\rvert \le C s^{p-k}\cdot \frac{s^k}{k!} = O(h^p)$ on $[0,S]$, contributing $O(h^{p+1})$ under $\mathcal{D}_Q$. Summing $N_T = T/h$ steps via $\lVert H(h)\rVert_{L_\infty\to L_\infty} \le 1$ yields $O(h^p)$.

!!! remark "Remark 3.2 (Trade-off between truncating at $k\le p-1$ vs. $k\le p-2$)"
    Theorem 3.2 sums through $k=p-1$, whereas Remark 3.1 shows that $k_0=p-1$ causes no order loss on the principal term (and if the remaining $k+q=p-1$ terms are likewise integrable, $k\le p-2$ already suffices for order $p$). Numerically the conditioning gap is large: for 6th-order `GL-3` ($p=6$), $k\le 5$ requires 10th normal derivatives $c_{10}$ ($\kappa_{10,10}=1.86\times 10^9$ times $(2/H)^{10}$ on 11-point Lobatto grids), whereas $k\le 4$ stops at $c_8$ ($\kappa_{10,8}=8.77\times 10^8$ times $(2/H)^8$). The discrete `pfield` path already uses $k\le 2$ at $p=4$ (Section 4.5.1); adopting $k\le p-2$ for explicit sources as well would substantially reduce high-order differentiation noise (whether this explains the `4.09e-11` plateau of `GL-3` in Table 6.4 remains to be tested).

#### 3.3.4 Closed-Form Temporal Moments, Exact Wall-Residual Cancellation, and Explicit $p=2,4$ Formulas {#en-sec-3-3-4}

Using $\mathcal{J}_m = \partial_s\mathcal{J}_{m+1}$ (Proposition 3.1(2)), every integral in Theorem 3.2 evaluates in finite closed form and automatically cancels closed-rule wall residuals:

!!! theorem "Theorem 3.3 (Closed-form temporal moments and self-wall endpoint residual cancellation)"
    Let $\mu_{k,q}(\zeta,h) := \int_0^h s^q\mathcal{J}_k(\zeta,s)\,ds$:

    1. **Finite closed-form expression**: For all integers $k, q \ge 0$ and $\zeta \ge 0,\; h > 0$, without numerical time integration,

        $$
        \mu_{k,q}(\zeta, h) = \sum_{r=0}^{q} (-1)^r \frac{q!}{(q-r)!}\,h^{q-r}(4h)^{k+1+r}\,i^{2(k+1+r)}\operatorname{erfc}\!\left(\frac{\zeta}{\sqrt{4dh}}\right);
        $$

    2. **Algebraic cancellation of self-wall endpoint residuals**: Whenever $d_{\text{alg}} \ge p - 1$, at $\zeta = 0$ one has $\mathcal{D}_Q[\mathcal{J}_0(0,\cdot)] = w_{\text{right}}$ while $\mathcal{D}_Q[s^q\mathcal{J}_k(0,\cdot)] = 0$ for all $1 \le k + q \le d_{\text{alg}}$. Consequently, the self-wall half-space correction evaluates on the wall to

        $$
        \delta u_{n,\mathrm{self}}^{\text{BL}}(x, z_w) = -w_{\text{right}}\,f(x, z_w, t_{n+1}),
        $$

        canceling $+w_{\text{right}}f(x, z_w, t_{n+1})$ from $s=0$ in $u_{n+1}^{\text{raw}}$ identically (up to an exponentially small image deficit at distance $2$ when using paired two-wall kernels).

???+ proof "Proof"

    - **Property (1)**: Since $\mathcal{J}_m(\zeta,s) = \partial_s\mathcal{J}_{m+1}(\zeta,s)$ with $\mathcal{J}_{m+1}(\zeta, 0^+) = 0$, $q=0$ gives $\mu_{k,0}(\zeta,h) = \mathcal{J}_{k+1}(\zeta,h)$, and $q \ge 1$ integrates by parts recursively:

        $$
        \mu_{k,q}(\zeta,h) = h^q\mathcal{J}_{k+1}(\zeta,h) - q\,\mu_{k+1,\,q-1}(\zeta,h),
        $$

        which unrolls in $q$ steps to the closed-form sum.

    - **Property (2)**: At $\zeta = 0$, for $(k,q)=(0,0)$, $\mathcal{J}_0(0,s)=1$ on $s>0$ and $0$ at $s=0$, giving

        $$
        \mathcal{D}_Q\big[\mathcal{J}_0(0,\cdot)\big] = \int_0^h 1\,ds - \sum_{s_m > 0} w_m = h - (h - w_{\text{right}}) = w_{\text{right}}.
        $$

        For $1 \le k+q \le d_{\text{alg}}$, $\frac{s^{k+q}}{k!}$ already vanishes at $s=0$ and thus agrees with $s_m^q\mathcal{J}_k(0,s_m)$ at every node $s_m \ge 0$, so polynomial exactness gives zero deficit, leaving $-w_{\text{right}}f(x,z_w,t_{n+1})$.

**Explicit low-order formulas (2nd-order trapezoidal and 4th-order Simpson)**: Writing $\xi_h := z/\sqrt{4dh}$ at the lower wall $w=0$ illustrates how individual $(k,q)$ terms act:

- **2nd-order trapezoidal rule ($p=2,\; M=1$, $s_1=h, w_1=\frac{h}{2}$, $s_2=0, w_2=\frac{h}{2}$)**: The triangle $0 \le k + q \le 1$ has just three terms $(0,0), (0,1), (1,0)$:

    $$
    \begin{aligned}
    \delta u_{n,\text{self}}^{\text{BL,trap}}(x,z) &= -f(x,0,t_{n+1})\,h\Big[4\,i^2\operatorname{erfc}(\xi_h) - \tfrac{1}{2}\operatorname{erfc}(\xi_h)\Big] \\
    &\quad - \big(d\partial_{xx}f - \partial_t f\big)(x,0,t_{n+1})\,h^2\Big[4\,i^2\operatorname{erfc}(\xi_h) - 16\,i^4\operatorname{erfc}(\xi_h) - \tfrac{1}{2}\operatorname{erfc}(\xi_h)\Big] \\
    &\quad - d\,\partial_{zz}f(x,0,t_{n+1})\,h^2\Big[16\,i^4\operatorname{erfc}(\xi_h) - 2\,i^2\operatorname{erfc}(\xi_h)\Big].
    \end{aligned}
    $$

    At $\xi_h = 0$, substituting $i^0\operatorname{erfc}(0)=1,\; i^2\operatorname{erfc}(0)=\frac{1}{4},\; i^4\operatorname{erfc}(0)=\frac{1}{32}$ shows that the first bracket equals $1 - \frac{1}{2} = +\frac{1}{2}$—producing $-\frac{h}{2}f(x,0,t_{n+1})$ to cancel the endpoint wall residual—while the second and third brackets vanish identically. When $f\rvert_w = 0$ (Case 2), the first two lines vanish and the third line supplies an $O(h^2)$ curvature correction that reduces the near-wall error constant even though trapezoidal is already 2nd-order (Tables 6.2 and 6.10).

- **4th-order Simpson rule ($p=4,\; M=3$)**: The triangle $0 \le k + q \le 3$ has $10$ terms ($k=0,1,2,3$, up to $i^8\operatorname{erfc}$). When $f\rvert_w = 0$ ($c_0 \equiv 0$, as in Case 2 or homogeneous-Dirichlet Fisher–KPP), the four $k=0$ terms drop out, while $(1,0),(1,1),(1,2)$, $(2,0),(2,1)$, and $(3,0)$ successively eliminate the $O(h^2)$, $O(h^3)$, and critical $O(h^4)$ boundary-layer deficits (`5` terms retained under $k\le 2$ for discrete `pfield` per Remark 3.1), restoring full 4th-order accuracy.

## 4. Numerical Implementation on Adaptive Quadtrees and Semilinear Coupling {#en-sec-4}

### 4.1 Piecewise Cancellation-Free Evaluation of $i^n\operatorname{erfc}$ {#en-sec-4-1}

Sixth-order `METH_GL3` ($M=5$) requires $i^n\operatorname{erfc}(\xi)$ up to $n_{\max} = 2(M+1) = 12$. Forward three-term recurrence from Lemma 3.2 suffers severe catastrophic cancellation for $\xi \gtrsim 1$ (Figure 5.1(a)) [17, 18]. Instead, `forced_wall_bl:ierfc_vec` partitions $\xi \ge 0$ into three strictly positive regimes:

1. **$0 \le \xi \le 1.25$**: Direct `erfc` for $n=0$; for $n \ge 1$, composite 16-point Gauss–Legendre quadrature (`real128`-precomputed nodes/weights, 64 points total across $[0, 1.4], [1.4, 3.2], [3.2, 5.6], [5.6, 9.2]$) applied to Lemma 3.2's positive integrand, with high/low-word split evaluation of $e^{-x^2}$.
2. **$1.25 < \xi \le 6.8$**: Miller's backward three-term recurrence [17, 18] with positive coefficients starting from $N_{\text{top}} = n_{\max} + \max(135, \lceil 320/\xi^2\rceil)$,

    $$
    g_{m-2} = 2\xi\,g_{m-1} + 2m\,g_m \qquad (m = N_{\text{top}}, N_{\text{top}}-1, \dots, 1),
    $$

    rescaled by $2^{\pm 256}$ mid-loop to prevent overflow and normalized by $i^{-1}\operatorname{erfc}(\xi)$.

3. **$\xi > 6.8$**: Set to zero ($\operatorname{erfc}(6.8) < 7\times 10^{-22}$). With maximum lag $s_{\max} = (p-1)h$ for `EAM-p`, corrections are restricted to leaves within

    $$
    Z_{\text{BL}} := 6.8\sqrt{4d\max(h, s_{\max})}
    $$

    of $z=0,1$, reusing quadrature-deficit tensors across leaves sharing `(level, irow)` via a 64-slot cache.

**Note on tail and asymptotic-ratio truncations**: Practical code introduces two truncations absent from Theorem 3.2: (i) cutting off $\xi > 6.8$ (omitting $\approx 2.01\times 10^{-23}h$ at $z=7\sqrt{4dh}$ for constant forcing under trapezoidal, well below binary64 unit roundoff), and (ii) Algorithm 4.2 Step 3's ratio test dropping higher $k$ terms when magnitudes grow. Note a caveat in the latter: if $c_0 = c_2 = 0$ while $c_4 \neq 0$ (e.g. $f = z^4(1-z)^4$), a near-zero baseline $m_0$ can falsely zero out the first nonzero $c_4$ term (see Section 7.2 for the planned fix).

### 4.2 Intra-Step Wall Time Sampling and Temporal Derivative Interpolation {#en-sec-4-2}

Evaluating $\alpha_{k,q}^{(w)}(x)$ requires step-end temporal derivatives $a_{k,j}^{(w)}(x)$ ($0 \le j \le p-1$), demanding at least $p$ distinct wall-slice times. Reusing only the main FGT quadrature instants provides just $N_s = d_s + 1 < p$ slices for open rules (`GL-2`, `GL-3`) on step 1 or standalone calls.

!!! theorem "Proposition 4.1 (Order reduction from undersampled wall time slices)"
    Suppose $f\big\rvert_{z=0,1} \neq 0$ and $\partial_t^{d_s+1}f\big\rvert_{z=0,1} \neq 0$. Interpolating wall time derivatives on $[t_n, t_{n+1}]$ from only $N_s = d_s + 1 < p$ fixed-scaling nodes ($p \ge 4,\; d_{\text{alg}} \ge p - 1$) leaves an $O(h^{d_s+1})$ wall trace remainder that integrates against $\mathcal{J}_0$ to an $O(h^{d_s+2})$ local error (propagated to final time via $H(T-h)$ if incurred on step 1; see Table 6.5 and Figure 6.4).

Linear single-step rules and startup steps of multistep rules therefore sample $M + 1 = p$ Chebyshev–Lobatto instants across $[t_n, t_{n+1}]$ (Algorithm 4.1, **zero 2D FGT calls**):

$$
\tau_r = t_n + \frac{1 + \cos(\pi r / M)}{2}\,h \qquad (r = 0, 1, \dots, M),
$$

caching endpoints $r=0$ ($t_{n+1}$) and $r=M$ ($t_n$) in $\mathcal{H}_{\text{wall}}$ across steps; steady steps of linear `EAM3`/`EAM4` reuse $p$ integer-step slices ($t_{n+1}, t_n, \dots$).

**Timestamp-matching caveat at tiny step sizes**: `bl_compute_alpha` forms scaled Newton divided differences from slice timestamps, requiring distinct $\tau_r$. Because cache lookup currently uses $|S.\tau - \tau_r| \le 10^{-13}\max(1,|\tau_r|)$ independent of $h$, an extreme step such as $t_n=0,\; h=10^{-14}$ collides both endpoints within tolerance and triggers a zero denominator if $t_{n+1}$ is cached first (see Section 7.2).

---

**Algorithm 4.1** Intra-step Chebyshev–Lobatto temporal wall-slice sampling

---

&emsp;**procedure** $\mathrm{BUILD\_LOBATTO\_STEP\_SLICES}(f_{\text{st}},\, t_n,\, h,\, d,\, M,\, L_{\text{hint}},\, \mathcal{H}_{\text{wall}})$  
&emsp;&emsp;$\triangleright$ **Input**: Forcing $f_{\text{st}}(x,z,t)$, step start $t_n$, step $h$, degree $M = p - 1$, slice cache $\mathcal{H}_{\text{wall}}$  
&emsp;&emsp;$\triangleright$ **Output**: Wall derivative slices $\{S_r\}_{r=0}^M$ at $M+1$ instants (2D FGT calls $= 0$)  
&emsp;&emsp;$\triangleright$ **Step 1** Sample or reuse 1D wall slices at Chebyshev–Lobatto nodes  
&emsp;&emsp;**for** $r = 0, 1, \dots, M$ **do**  
&emsp;&emsp;&emsp;$\theta_r \leftarrow \frac{1}{2}\big(1 + \cos(\pi r / M)\big),\quad \tau_r \leftarrow t_n + \theta_r h$  
&emsp;&emsp;&emsp;**if** $r \in \{0, M\}$ **and** $\mathcal{H}_{\text{wall}}$ holds $S$ with $|S.\tau-\tau_r|\le 10^{-13}\max(1,|\tau_r|)$ and sufficient resolution/order **then**  
&emsp;&emsp;&emsp;&emsp;$S_r \leftarrow S$ (preserving cached timestamp $S.\tau$)  
&emsp;&emsp;&emsp;**else**  
&emsp;&emsp;&emsp;&emsp;$S_r \leftarrow \mathrm{BL\_EXTRACT\_SLICE\_FUN}(f_{\text{st}},\, \tau_r,\, d,\, h,\, M,\, L_{\text{hint}})$  
&emsp;&emsp;&emsp;&emsp;**if** $\mathcal{H}_{\text{wall}}$ is active **and** $r \in \{0, M\}$ **then** store endpoint slice $S_r$ in $\mathcal{H}_{\text{wall}}$ **end if**  
&emsp;&emsp;&emsp;**end if**  
&emsp;&emsp;**end for**  
&emsp;&emsp;$\triangleright$ **Step 2** Compute step-end temporal derivatives  
&emsp;&emsp;Given distinct slice timestamps, apply scaled Newton divided differences to $\{S_0, \dots, S_M\}$ to obtain $a_{k,j}^{(w)}(x)$  
&emsp;**end procedure**

---

### 4.3 Normal-Derivative Stencil Window Selection and Coarse-Step Truncation {#en-sec-4-3}

!!! theorem "Proposition 4.2 (Truncation–roundoff window balance for Chebyshev–Lobatto endpoint differentiation and coarse-step asymptotic divergence)"
    [19] On $[0, H]$ with $N+1$ Chebyshev–Lobatto nodes ($N = 10$ in code), pseudospectral differentiation $\hat c_{2k}(H) = (2/H)^{2k}\sum_{j=0}^N D_N^{(2k)}(1, \xi_j)\tilde f(z_j)$ (with relative function-evaluation error $\epsilon_{\text{eval}}$) satisfies:

    1. **Truncation vs. roundoff balance**:

        $$
        \big\lvert \hat c_{2k}(H) - f^{(2k)}(0) \big\rvert \;\le\; \left(\frac{2}{H}\right)^{2k}\left[ \sum_{m=N+1}^{\infty} \lvert a_m(H)\rvert\,\big\lvert T_m^{(2k)}(1) - (D_N^{(2k)}T_m)(1)\big\rvert \;+\; \kappa_{N,2k}\,\epsilon_{\text{eval}}\,\lVert f\rVert_{L^\infty[0,H]} \right],
        $$

        where $T_N^{(2k)}(1) = \prod_{r=0}^{2k-1}\frac{N^2 - r^2}{2r+1}$ and the row-sum condition numbers at $N=10$ are

        $$
        \kappa_{10,2}=3.30\times 10^3,\quad \kappa_{10,4}=8.24\times 10^5,\quad \kappa_{10,6}=5.24\times 10^7,\quad \kappa_{10,8}=8.77\times 10^8,\quad \kappa_{10,10}=1.86\times 10^9.
        $$

        When spectral tails decay as $A(H/\ell_z)^{N+1}$ ($A>0$) with amplitude $F$, balancing the two bracketed terms gives $H_{\text{bal}} \asymp \ell_z(\kappa_{N,2k}\epsilon_{\text{eval}} F / A)^{1/(N+1)}$ (for polynomials of degree $\le N$ the spectral tail vanishes; Algorithm 4.2 minimizes the sum of measured tail $\tau_p$ and roundoff across dyadic windows $H_p = 0.25\cdot 2^{-p}$ per order $k$).

    2. **Coarse-step divergence of the short-time series**: For a narrow Gaussian $e^{-\eta^2/\sigma^2}$ at the wall with $a := dh/\sigma^2$, whenever $4dh > \sigma^2$ ($4a > 1$), the $k$-th term scale and successive ratio satisfy

        $$
        \mathcal{M}_k = a^k\,\frac{(2k)!}{k!\,(k+1)!}, \qquad \frac{\mathcal{M}_{k+1}}{\mathcal{M}_k} = \frac{2a(2k+1)}{k+2},
        $$

        which eventually diverge with $k$, requiring truncation once successive magnitudes grow (Algorithm 4.2 Step 3).

---

**Algorithm 4.2** Adaptive 1D horizontal refinement and per-order optimal-window wall-derivative extraction

---

&emsp;**procedure** $\mathrm{ADAPTIVE\_WALL\_SLICE\_AND\_ALPHA}(f_{\text{st}},\, \{\tau_r\}_{r=0}^M,\, t_{n+1},\, d,\, h,\, L_{\max},\, M)$  
&emsp;&emsp;$\triangleright$ **Input**: Explicit forcing or discrete `pfield` $f_{\text{st}}$, instants $\{\tau_r\}_{r=0}^M$, step end $t_{n+1}$, $(d, h, L_{\max}, M)$  
&emsp;&emsp;$\triangleright$ **Output**: Combined wall coefficients $\alpha_{k,q}^{(w)}(x)$ ($0 \le k + q \le M$) on the finest 1D grid  
&emsp;&emsp;$\triangleright$ **Step 1** Detect 1D horizontal resolution  
&emsp;&emsp;**if** input is discrete `pfield` **then**  
&emsp;&emsp;&emsp;Set $M \leftarrow \min(M, 2)$ and $L_x \in [4, 10]$ from finest near-wall leaves (taking max with probe level if $g$ is present)  
&emsp;&emsp;**else if** uniform mesh is requested **then** set $L_x \leftarrow \min(14, \max(4, L_{\text{unif}}))$  
&emsp;&emsp;**else**  
&emsp;&emsp;&emsp;Initialize $L_x \leftarrow \max(4, L_{\text{hint}})$  
&emsp;&emsp;&emsp;**while** $L_x < L_{\max}$ **do**  
&emsp;&emsp;&emsp;&emsp;Evaluate 8-pt Chebyshev tails along 4 near-wall lines (plus 3 sub-box probes when $L_x \le 7$)  
&emsp;&emsp;&emsp;&emsp;**if** tail $\le 10^{-11}\times\text{sample scale}$ **then** **break** **else** $L_x \leftarrow L_x + 1$ **end if**  
&emsp;&emsp;&emsp;**end while**  
&emsp;&emsp;**end if**  
&emsp;&emsp;$\triangleright$ **Step 2** Extract even wall-normal derivatives $c_{2k}^{(w)}(x_i)$  
&emsp;&emsp;Sample $c_0^{(w)}(x_i) \leftarrow f_{\text{st}}(x_i, z_w, \tau_r)$ at each horizontal node $x_i$ and wall $w \in \{0, 1\}$  
&emsp;&emsp;**if** input is discrete `pfield` **then**  
&emsp;&emsp;&emsp;Use the smooth window $H_{\text{pf}}$ of Section 4.5.1 with the 11-pt Lobatto matrix for $c_{2k}^{(w)}(x_i)$ ($1 \le k \le M$)  
&emsp;&emsp;**else**  
&emsp;&emsp;&emsp;Sample 11-pt Lobatto nodes across dyadic windows $H_p = 0.25 \cdot 2^{-p}$, recording amplitude $F_p$ and tail $\tau_p$  
&emsp;&emsp;&emsp;Stop shrinking at cap, $H_p \le 3\times 10^{-4}$, or when $H_p \le H_{\text{BL}} = \max(1.6\sqrt{4d\max(h,10^{-12})},\, 2\times 10^{-3})$ and $\tau_p \le 10^{-13}F_p$  
&emsp;&emsp;&emsp;**for** $k = 1, \dots, M$ **do**  
&emsp;&emsp;&emsp;&emsp;Filter candidates with $F_p \ge 0.05\max_q F_q$ and $\tau_p \le 10^{-3}F_p$ (falling back to finest $H_p$ if empty)  
&emsp;&emsp;&emsp;&emsp;$p_k^* \leftarrow \arg\min_p (2/H_p)^{2k}\big[0.05\,T_{10}^{(2k)}(1)\max(0, \tau_p - 16\epsilon_{\text{mach}}F_p) + \kappa_{10,2k}\epsilon_{\text{mach}}F_p\big]$  
&emsp;&emsp;&emsp;&emsp;$c_{2k}^{(w)}(x_i) \leftarrow (2/H_{p_k^*})^{2k}\,D_{10}^{(2k)}(1,:)\cdot \boldsymbol{f}_{p_k^*}$  
&emsp;&emsp;&emsp;**end for**  
&emsp;&emsp;**end if**  
&emsp;&emsp;$\triangleright$ **Step 3** Horizontal prolongation, coarse-step truncation, and $\alpha_{k,q}^{(w)}(x)$ assembly  
&emsp;&emsp;Prolong slices to $L_x^* = \max_r L_x(\tau_r)$ and form $a_{k,j}^{(w)}(x)$ via temporal divided differences  
&emsp;&emsp;Set $\widehat{\mathcal{M}}_k := \frac{(dh)^k}{(k+1)!}\lVert a_{k,0}^{(w)}\rVert_\infty$; if $\lVert a_{0,0}^{(w)}\rVert_\infty > 10^{-12}$ set $m_0 \leftarrow \lVert a_{0,0}^{(w)}\rVert_\infty, k_{\text{start}}\leftarrow 1$, else $m_0 \leftarrow \max(\tfrac{1}{2}dh\lVert a_{1,0}^{(w)}\rVert_\infty, 10^{-30}), k_{\text{start}}\leftarrow 2$; $m_{\text{prev}} \leftarrow m_0$  
&emsp;&emsp;**for** $k = k_{\text{start}}, \dots, M$ **do**  
&emsp;&emsp;&emsp;**if** $\widehat{\mathcal{M}}_k > 1.25\,m_{\text{prev}}$ **then** zero out all terms $k' \ge k$ and **break** **end if**  
&emsp;&emsp;&emsp;**if** $\widehat{\mathcal{M}}_k > 10^{-14}m_0$ **then** $m_{\text{prev}} \leftarrow \max(\widehat{\mathcal{M}}_k,\, 0.05\,m_{\text{prev}})$ **end if**  
&emsp;&emsp;**end for**  
&emsp;&emsp;Select horizontal stencil half-width (probed at peak/tail cells for explicit sources; in $[0.03, 0.18]$ by diffusion scale for `pfield` $k\ge 1$)  
&emsp;&emsp;For each $(k, j)$ initialize $\psi_0 \leftarrow a_{k,j}^{(w)}$ and iterate $\psi_{r+1} \leftarrow d\,\partial_{xx}\psi_r$ via 11-pt Lobatto second-derivative matrices  
&emsp;&emsp;Stop higher $x$-derivatives if $\frac{dh}{r+1}\lVert\partial_{xx}\psi_r\rVert_\infty > 4\lVert\psi_r\rVert_\infty$  
&emsp;&emsp;Accumulate $\alpha_{k,q}^{(w)} = \sum_{r=0}^q \frac{1}{r!}\psi_{r}\big\rvert_{j=q-r}$  
&emsp;**end procedure**

---

### 4.4 Cancellation-Preserving Near-Wall Mesh Refinement Criterion and Capacity Retry {#en-sec-4-4}

!!! theorem "Proposition 4.3 (Same-leaf nodal cancellation vs. one-sided refinement)"
    Suppose $u_{\text{raw}} + \delta = u_{\text{smooth}} + R$ with smooth solution $u_{\text{smooth}}$ and $\lVert R\rVert_\infty = O(h^{p+1})$. Summing directly at the nodes of leaf $B$ yields $I_B(u_{\text{raw}} + \delta) = I_B u_{\text{smooth}} + I_B R$, canceling the singular boundary layer at the nodes first; by contrast, prolonging $I_B u_{\text{raw}}$ to a finer child $C$ while re-evaluating $\delta$ fresh on $C$ (one-sided refinement) injects $(I_C - I_B)\delta$ with lower bound

    $$
    \big\lVert \big(I_B u_{\text{raw}} + I_C\delta\big) - u_{\text{smooth}} \big\rVert_{L^\infty(C)} \;\ge\; \big\lVert (I_C - I_B)\delta \big\rVert_{L^\infty(C)} - \big\lVert (I - I_B)u_{\text{smooth}} \big\rVert_{L^\infty(C)} - \big\lVert I_B R \big\rVert_{L^\infty(C)},
    $$

    amplifying error to $\lVert (I_C - I_B)\delta\rVert_\infty$ whenever $\delta$ carries a steep $O(h)$ wall layer on a box $B$ that already resolves $u_{\text{smooth}}$ (Table 6.9).

Let $\delta_{\text{char}} := \sqrt{4dS}$ ($S=\max(h,\max_m s_m)$), and for any $8\times 8$ nodal array $V$ on leaf $B$ of width $w_B$ (Chebyshev coefficients $c = V_{\text{v2c}}\,V\,V_{\text{v2c}}^\top$) define $\tau_V(B) := w_B\big(\max_{i\in\{7,8\},\,1\le j\le 8}\lvert c_{i,j}\rvert + \max_{1\le i\le 8,\,j\in\{7,8\}}\lvert c_{i,j}\rvert\big)$. On adaptive meshes (`uniform_lev == 0`, `tol_tree > 0`), whenever $w_B \le 4\delta_{\text{char}}$, `bl_apply_to_field` compares $\tau_{\text{sum}}(B)$ (for $u_{\text{raw}}|_B + \delta u_B^{\text{BL}}$) against $\tau_{\delta u}(B)$ (for $\delta u_B^{\text{BL}}$):

$$
\tau_{\text{sum}}(B) \le \max\!\big(\varepsilon_{\text{tree}} R,\; 0.25\,\tau_{\delta u}(B)\big), \qquad
R = \max\!\left(\lVert u_{\text{raw}}\rVert_{2,\text{quad}},\; \Big(\sum_B \lvert B\rvert \frac{1}{64}\sum_{i=1}^{64}\lvert\delta u_{B,i}\rvert^2\Big)^{1/2},\; 10^{-14}\right).
$$

Leaves satisfying this combined-tail guard are kept unsplit, preserving same-node cancellation.

**Automatic capacity-overflow retry**: `apply_moi_fgt` first calls the kernel with `nadd = max(0, min(cfg%extra_levels, cfg%max_lev - nlp))` and `clamp_level = .false.` (when `nlp < cfg%max_lev`). If multi-wave refinement exceeds `nadd` and returns `ADAPTIVE_CAPACITY` (`status = 2`) with `nlp < cfg%max_lev`, the failed call is counted in total calls and FGT time, and the wrapper retries once with `extra_levels = cfg%max_lev - nlp` (using `cfg%clamp_at_max_lev`, default `.true.`).

---

**Algorithm 4.3** Target-clipped MOI-FGT single-step evolution with near-wall short-time deficit correction

---

&emsp;**procedure** $\mathrm{FORCED\_HEAT\_STEP\_WALL\_CORR}(T_n,\, u_n,\, f_{\text{st}},\, t_n,\, h,\, d,\, \{s_m, w_m\}_{m=1}^{N_q},\, p,\, \varepsilon_{\text{FGT}},\, \varepsilon_{\text{tree}},\, L_{\max},\, \mathcal{H}_{\text{wall}})$  
&emsp;&emsp;$\triangleright$ **Input**: 2:1 balanced physical field $(T_n, u_n)$, forcing $f_{\text{st}}$, step $h=\Delta t$, rule $\{s_m, w_m\}$, order $p$ ($M \leftarrow p - 1$)  
&emsp;&emsp;$\triangleright$ **Output**: Next-step balanced field $(T_{n+1}, u_{n+1})$ (Poisson/FMM calls $= 0$, extra 2D FGT calls $= 0$)  
&emsp;&emsp;$\triangleright$ **Step 1** Left-endpoint merging and 2D target-clipped MOI-FGT quadrature  
&emsp;&emsp;**if** rule includes left endpoint $s_1 = h$ **then**  
&emsp;&emsp;&emsp;Evaluate $H(h)\big(u_n + w_{\text{left}} f_{\text{st}}(\cdot, t_n)\big)$ in 1 merged `apply_moi_fgt` call  
&emsp;&emsp;**else**  
&emsp;&emsp;&emsp;Evaluate $H(h)u_n$ in 1 `apply_moi_fgt` call  
&emsp;&emsp;**end if**  
&emsp;&emsp;**for** remaining positive lags $s_m > 0$ **do**  
&emsp;&emsp;&emsp;Call `apply_moi_fgt` (with automatic retry on `ADAPTIVE_CAPACITY`) for $w_m H(s_m)f_{\text{st}}(\cdot, t_{n+1}-s_m)$  
&emsp;&emsp;**end for**  
&emsp;&emsp;Sum all propagated fields plus $w_{\text{right}} f_{\text{st}}(\cdot, t_{n+1})$ on the 2:1 balanced union tree to form $(T_{\text{raw}}, u_{\text{raw}})$  
&emsp;&emsp;$\triangleright$ **Step 2** Extract 1D wall slices and assemble $\alpha_{k,q}^{(w)}(x)$  
&emsp;&emsp;**if** single-step rule or startup step **then** call Algorithm 4.1 for $p$ intra-step Lobatto wall slices  
&emsp;&emsp;**else** read $p$ integer-step slices $t_{n+1}, t_n, \dots, t_{n+2-p}$ from $\mathcal{H}_{\text{wall}}$ **end if**  
&emsp;&emsp;Call Algorithm 4.2 to compute $\alpha_{k,q}^{(w)}(x)$ ($0 \le k + q \le M$)  
&emsp;&emsp;$\triangleright$ **Step 3** Cancellation-preserving near-wall superposition and coarsening  
&emsp;&emsp;Evaluate $\delta u_B^{\text{BL}}$ on leaves within $\operatorname{dist}(z,\{0,1\}) \le 6.8\,\delta_{\text{char}}$  
&emsp;&emsp;**if** adaptive mode (`uniform_lev == 0` and $\varepsilon_{\text{tree}} > 0$) **then**  
&emsp;&emsp;&emsp;Keep unsplit any leaf with $w_B \le 4\delta_{\text{char}}$ and $\tau_{\text{sum}}(B) \le \max(\varepsilon_{\text{tree}}R,\, 0.25\,\tau_{\delta u}(B))$  
&emsp;&emsp;&emsp;Subdivide remaining over-tolerance near-wall leaves with periodic 2:1 balancing and recompute $\delta u^{\text{BL}}$  
&emsp;&emsp;**end if**  
&emsp;&emsp;Add nodally $u \leftarrow u_{\text{raw}} + \delta u^{\text{BL}}$; if `coarsen_step` and $\varepsilon_{\text{tree}} > 0$, run `field_coarsen` to output $(T_{n+1}, u_{n+1})$  
&emsp;**end procedure**

---

### 4.5 Discrete Tree-Field Wall Derivatives, Quadratic De-Aliasing, and `EAM4-PEC` {#en-sec-4-5}

When nonlinear forcing is available only as a piecewise bi-septic Chebyshev tree field `pfield` ($f_n = \mathcal{N}(u_n, t_n)$), three numerical ingredients are used:

#### 4.5.1 Smooth Differentiation Window and $k \le 2$ Cap on Discrete Tree Fields {#en-sec-4-5-1}

Because piecewise polynomials exhibit tiny high-derivative jumps across leaf boundaries, switching dyadic windows point-by-point along $x$ would create kinks. For `pfield` inputs, the code uses a single smooth window scaling with diffusion thickness:

$$
H_{\text{pf}} = \min\!\Big(0.25,\; \max\!\big(0.055,\; 2.4\sqrt{4d\max(h, 10^{-12})}\big)\Big).
$$

Below the $0.25$ cap, $(\sqrt{4dh}/H_{\text{pf}})^{2k} \le 2.4^{-2k} < 1$. At the floor $H_{\text{pf}} = 0.055$, 6th-derivative amplification $(2/H_{\text{pf}})^6\kappa_{10,6} \approx 1.21\times 10^{17}$ exceeds 4th-derivative amplification ($k=2$) by $8.4\times 10^4\times$. Invoking **Remark 3.1** (the critical $k_0' = 3$ principal term does not reduce 4th-order convergence), discrete `pfield` extraction caps $k \le 2$ ($c_0, c_2, c_4$ only), tailored to $p \le 4$ on $K=8$ leaves.

#### 4.5.2 Four-Child Oversampled De-Aliasing and Pointwise Implicit Quadratic Root Selection {#en-sec-4-5-2}

At the 8 Chebyshev zeros of the first kind, squaring $u = T_4(\xi)$ gives

$$
T_4^2(\xi) = \frac{1}{2} + \frac{1}{2}T_8(\xi),
$$

which aliases to the constant $\frac{1}{2}$ because $T_8(\xi) = 0$ at all 8 zeros. Whenever an adaptive leaf is below `max_lev` with `tol_tree > 0`, `eval_aligned_reaction` prolongs the leaf onto **4 child $8\times 8$ boxes (256 points)** to evaluate the quadratic reaction and check child interpolation residuals: since $q - I_8[q] \in \mathbb{P}_{14}$ cannot vanish at 16 distinct zeros in 1D, quadratic aliasing modes cannot escape detection in exact arithmetic.

Under `SEMI_IMPLICIT_PT` ($\gamma u(1-u)+g$), the right-endpoint relation at each node reduces to the scalar quadratic ($\alpha = h b_0^{\text{AM}}$)

$$
\Phi(u) := \alpha\gamma u^2 + (1-\alpha\gamma)u = c_{\text{rhs}},
$$

solved as $u = c_{\text{rhs}}$ when $\lvert\alpha\gamma\rvert \le 10^{-30}$, and otherwise by selecting the physical root $\Phi'(u_+) > 0$ (continuous with $\alpha\gamma\to 0$) via a cancellation-free piecewise Citardauq formula.

#### 4.5.3 Three-Point Extrapolated Predictor–Corrector `EAM4-PEC` {#en-sec-4-5-3}

For nonlinearities involving spatial derivatives (e.g. $-\boldsymbol{u}\cdot\nabla\theta$), $s_0=0$ no longer decouples pointwise. Classical `AB4–AM4` costs **5 FGT calls** per step versus 3 for linear `EAM4`: one extra lag $H(4h)f_{n-3}$ in `EAB4`, plus splitting $H(h)u_n$ from $H(h)f_n$ because $b_1^{\text{AB}} \neq b_1^{\text{AM}}$.

To restore 3 calls per steady step, we formulate the **shared-weight three-point extrapolated $\mathrm{PECE}$ scheme `EAM4-PEC`** (`SEMI_PC_EAM`, Algorithm 4.4; bootstrapped over the first 2 steps by Section 2.2's Richardson–Simpson starter; currently implemented and benchmarked on algebraic Fisher–KPP reaction). Each steady step reads $\{f_n, f_{n-1}, f_{n-2}\}$ and $\{S_n, S_{n-1}, S_{n-2}\}$ and forms the shared history sum in **3 `MOI_CLIP` calls**:

$$
S_{\text{hist}} = H(h)\!\left(u_n + \frac{19}{24}h f_n\right) - \frac{5}{24}h\,H(2h)f_{n-1} + \frac{1}{24}h\,H(3h)f_{n-2},
$$

followed by two FGT-free stages:

- **Predictor ($\mathrm{P}$)**: Extrapolate

    $$
    f_{n+1}^{(0)} = 3f_n - 3f_{n-1} + f_{n-2}, \qquad S_{n+1}^{(0)} = 3S_n - 3S_{n-1} + S_{n-2}
    $$

    (setting $c_0 \leftarrow g\rvert_w$ if explicit forcing $g$ is present) and form $u_{n+1}^{(0)} = S_{\text{hist}} + \frac{9}{24}h f_{n+1}^{(0)} + \delta u^{\text{BL},(0)}$ (where $e_f^{(0)} = O(h^3)$ multiplied by $\frac{9}{24}h$ contributes $O(h^4)$).

- **Corrector & evaluation ($\mathrm{ECE}$)**: Evaluate $f_{n+1}^{(1)} = \mathcal{N}(u_{n+1}^{(0)}, t_{n+1})$, extract $S_{n+1}^{(1)}$ ($k\le 2$), assemble $u_{n+1} = S_{\text{hist}} + \frac{9}{24}h f_{n+1}^{(1)} + \delta u^{\text{BL},(1)}$ reusing $S_{\text{hist}}$ (coarsening if configured), and evaluate $f_{n+1} = \mathcal{N}(u_{n+1}, t_{n+1})$ and $S_{n+1}$ for the history window.

Each steady step uses **2 nonlinear evaluations and 3 MOI-FGT calls**, totaling $2\times 5 + 3(N_T - 2) = 3N_T + 4$ calls over $N_T \ge 2$ steps without retries (`388` calls at $N_T=128$).

---

**Algorithm 4.4** Newton-free three-point extrapolated $\mathrm{PECE}$ 4th-order multistep scheme for Fisher–KPP (`EAM4-PEC`)

---

&emsp;**procedure** $\mathrm{STEP\_SEMILINEAR\_EAM4\_PEC}(u_n,\, \{f_n, f_{n-1}, f_{n-2}\},\, \{S_n, S_{n-1}, S_{n-2}\},\, \mathcal{N},\, t_n,\, h,\, d,\, \varepsilon_{\text{FGT}},\, \varepsilon_{\text{tree}})$  
&emsp;&emsp;$\triangleright$ **Input**: Current field $u_n$, 3 history sources $\{f_n, f_{n-1}, f_{n-2}\}$ and wall slices $\{S_n, S_{n-1}, S_{n-2}\}$ ($k \le 2$)  
&emsp;&emsp;$\triangleright$ **Output**: Next-step field $u_{n+1}$, source $f_{n+1}$, wall slice $S_{n+1}$ (MOI-FGT $= 3$ without retry, Newton/FMM $= 0$)  
&emsp;&emsp;$\triangleright$ **Step 1** Compute shared history semigroup sum (3 target-clipped MOI-FGT calls)  
&emsp;&emsp;$W_1 \leftarrow H(h)\big(u_n + \frac{19}{24}h f_n\big),\quad W_2 \leftarrow H(2h)f_{n-1},\quad W_3 \leftarrow H(3h)f_{n-2}$  
&emsp;&emsp;Accumulate $S_{\text{hist}} \leftarrow W_1 - \frac{5}{24}h W_2 + \frac{1}{24}h W_3$ on the balanced union tree  
&emsp;&emsp;$\triangleright$ **Step 2** Three-point extrapolated predictor ($\mathrm{P}$, 0 extra FGT calls)  
&emsp;&emsp;$f_{n+1}^{(0)} \leftarrow 3f_n - 3f_{n-1} + f_{n-2},\quad S_{n+1}^{(0)} \leftarrow 3S_n - 3S_{n-1} + S_{n-2}$ (setting $c_0 \leftarrow g\rvert_w$ if explicit $g$ is present)  
&emsp;&emsp;Compute $\delta u^{\text{BL},(0)}$ from $\{S_{n-2}, S_{n-1}, S_n, S_{n+1}^{(0)}\}$  
&emsp;&emsp;$u_{n+1}^{(0)} \leftarrow S_{\text{hist}} + \frac{9}{24}h f_{n+1}^{(0)} + \delta u^{\text{BL},(0)}$  
&emsp;&emsp;$\triangleright$ **Step 3** Explicit corrector and history update ($\mathrm{ECE}$, 0 extra FGT calls)  
&emsp;&emsp;Evaluate $f_{n+1}^{(1)} \leftarrow \mathcal{N}(u_{n+1}^{(0)}, t_{n+1})$ (checking 4-child 256-pt quadratic aliasing on adaptive leaves)  
&emsp;&emsp;Extract updated wall slice $S_{n+1}^{(1)}$ ($k \le 2$) and form $\delta u^{\text{BL},(1)}$  
&emsp;&emsp;$u_{n+1} \leftarrow S_{\text{hist}} + \frac{9}{24}h f_{n+1}^{(1)} + \delta u^{\text{BL},(1)}$; run `field_coarsen` if `coarsen_step` and $\varepsilon_{\text{tree}} > 0$  
&emsp;&emsp;Evaluate $f_{n+1} \leftarrow \mathcal{N}(u_{n+1}, t_{n+1})$ and $S_{n+1}$, and push into the sliding history window  
&emsp;**end procedure**

---

## 5. Numerical Experiments I: Unit Self-Tests, Compatible Convergence, Moving Spots, and Unit-Cell Cost Multiples {#en-sec-5}

All benchmarks run single-threaded (`OMP_NUM_THREADS = 1`, MSYS2 UCRT64 `gfortran 16.1.0`). Symbol scans (`nm`) across `libmoi_forced.a`, `forced_check.exe`, and `forced_driver.exe` confirm **`0`** elliptic solver symbols matching `fmm`, `poisson`, or `laplace_fmm`. All temporal convergence plots place smaller $\Delta t$ to the left on standard log–log axes.

### 5.1 Runtime Checks, Special Functions, and Polynomial Exactness Self-Test {#en-sec-5-1}

Running `forced_check.exe selftest` under full runtime checks (`-O0 -g -fcheck=all`) verifies `real128` accuracy of `ierfc_vec(0..14, xi)` and closed-form moments $\mu_{k,q}$, $L=18$ deep-tree wall derivatives (taking $\max(\text{abs}, \text{rel})$), regression assertions, multi-tree linear algebra, and coarse-step ($N_T=4$) polynomial exactness:

```text
IERFC_QUAD128_OK max_abs= 3.331E-16 max_rel= 1.223E-15
MOMENT_MU_QUAD128_OK max_err= 6.939E-18
DEEP_L18_DERIV_OK rel_err= 1.402E-08
AUDIT_TIMESLICE_OK ord_gl2= 4.749 ord_gl3= 6.288
AUDIT_SPATIAL_OK hiwave_c4_rel= 7.687E-09 spot_lev_x=9 spot_c2_rel= 1.947E-12
AUDIT_SEMILINEAR_OK bub_alias_err= 1.335E-10 pos_branch_u= 0.188549
TREE_ALGEBRA_OK err= 3.747E-16 coarsened_leaves=4
ROBUST_GUARDS_OK twin_leaves=145 spike_err= 3.242E-07
POLY_EXACT TRAP(deg1) steady_calls=1 err_inf= 7.103E-14 wall= 6.028E-17
POLY_EXACT GL1(deg1) steady_calls=2 err_inf= 7.105E-14 wall= 4.628E-17
POLY_EXACT EAM3(deg2) steady_calls=2 err_inf= 6.897E-14 wall= 4.488E-17
POLY_EXACT SIMP(deg3) steady_calls=2 err_inf= 6.853E-14 wall= 4.885E-17
POLY_EXACT EAM4(deg3) steady_calls=3 err_inf= 6.853E-14 wall= 5.226E-17
POLY_EXACT GL3(deg5) steady_calls=4 err_inf= 6.847E-14 wall= 4.186E-17
SELFTEST_PASS
```

![Figure 5.1: Relative error of forward recurrence vs. piecewise cancellation-free `ierfc_vec` (left) and normalized near-wall short-time quadrature-deficit kernels (right).](../../../assets/moi-fgt-forced/figures/fig_wall_corr_special_fn.png)

In Figure 5.1(a), forward recurrence reaches relative error `1.04e-3` at $n=10$ and `~2.00` at $n=14$ across 111 equispaced points on $[0, 5.5]$; the piecewise cancellation-free algorithm achieves max absolute error `3.331e-16` and max relative error `1.223e-15` (where reference $> 10^{-25}$) across $0\le n\le 14$ on $[0, 6]$, while $\mu_{k,q}$ matches quad-precision numerical integration to `6.939e-18`.

On exact degree-$m$ polynomial Duhamel integrands satisfying wall compatibility, all six rules achieve `6.847e-14` to `7.105e-14` max error at $N_T = 4$, confirming Proposition 2.1.

### 5.2 Multi-Modal Compatible Convergence and Tolerance Sweep {#en-sec-5-2}

Setting $d=0.2,\;T=0.2,\;\varepsilon_{\text{FGT}}=10^{-12}$, consider the infinitely wall-compatible exact solution built from odd sine modes $\sin(\pi z),\,\sin(3\pi z)$:

$$
u_{\text{ex}}(x,z,t) = \cos(15t+0.3)\big[\sin(2\pi x)+0.5\cos(4\pi x)\big]\sin(\pi z) + 0.4\sin(25t)\cos(2\pi x)\sin(3\pi z).
$$

**Table 5.1** Convergence orders and boundary residuals on the multi-modal compatible benchmark (`P1_modal`, $d=0.2,\;T=0.2,\;\varepsilon_{\text{FGT}}=10^{-12}$).

|Scheme|Steps $N_T$|$\Delta t$|FGT/step (total)|Final leaves|$\lVert e\rVert_{L_\infty}$|Order|$\lVert e\rVert_{L_2}$|Order|Wall / seam res.|Runtime|
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
|Trapezoidal / EAM2 (2nd)|4|`0.05`|1 (4)|1039|`1.199e-01`|—|`4.536e-02`|—|`2.32e-15` / `1.35e-14`|0.45s|
||8|`0.025`|1 (8)|1024|`2.988e-02`|2.00|`1.139e-02`|1.99|`2.48e-15` / `3.22e-15`|0.88s|
||16|`0.0125`|1 (16)|1024|`7.458e-03`|2.00|`2.848e-03`|2.00|`2.43e-15` / `3.00e-15`|2.51s|
||32|`0.00625`|1 (32)|1024|`1.864e-03`|2.00|`7.120e-04`|2.00|`3.72e-15` / `2.89e-15`|5.20s|
||64|`0.003125`|1 (64)|1024|`4.659e-04`|2.00|`1.780e-04`|2.00|`3.10e-15` / `3.11e-15`|17.86s|
|Midpoint GL-1 (2nd)|4|`0.05`|2 (8)|1024|`6.015e-02`|—|`2.264e-02`|—|`2.66e-15` / `7.99e-15`|0.57s|
||8|`0.025`|2 (16)|1024|`1.496e-02`|2.01|`5.691e-03`|1.99|`2.43e-15` / `3.11e-15`|1.80s|
||16|`0.0125`|2 (32)|1024|`3.731e-03`|2.00|`1.424e-03`|2.00|`2.94e-15` / `2.89e-15`|4.86s|
||32|`0.00625`|2 (64)|1024|`9.319e-04`|2.00|`3.560e-04`|2.00|`3.30e-15` / `2.89e-15`|13.11s|
|EAM3 (3rd)|4|`0.05`|2 (10)|1216|`6.529e-02`|—|`2.649e-02`|—|`2.13e-15` / `2.60e-14`|1.02s|
||8|`0.025`|2 (18)|1024|`1.055e-02`|2.63|`4.295e-03`|2.62|`2.61e-15` / `3.55e-15`|1.81s|
||16|`0.0125`|2 (34)|1024|`1.481e-03`|2.83|`6.164e-04`|2.80|`2.54e-15` / `3.11e-15`|4.58s|
||32|`0.00625`|2 (66)|1024|`1.953e-04`|2.92|`8.268e-05`|2.90|`3.38e-15` / `3.22e-15`|11.63s|
||64|`0.003125`|2 (130)|1024|`2.503e-05`|2.96|`1.071e-05`|2.95|`3.06e-15` / `3.22e-15`|28.40s|
|Simpson Lobatto-3 (4th)|4|`0.05`|2 (8)|1024|`1.775e-03`|—|`7.301e-04`|—|`2.40e-15` / `1.24e-14`|0.94s|
||8|`0.025`|2 (16)|1024|`1.177e-04`|3.91|`4.639e-05`|3.98|`2.58e-15` / `3.77e-15`|2.19s|
||16|`0.0125`|2 (32)|1024|`7.464e-06`|3.98|`2.912e-06`|3.99|`2.82e-15` / `3.22e-15`|5.80s|
||32|`0.00625`|2 (64)|1024|`4.682e-07`|3.99|`1.822e-07`|4.00|`3.47e-15` / `3.00e-15`|15.06s|
||64|`0.003125`|2 (128)|1024|`2.929e-08`|4.00|`1.139e-08`|4.00|`3.06e-15` / `3.11e-15`|30.83s|
|Gauss GL-2 (4th)|4|`0.05`|3 (12)|1024|`1.177e-03`|—|`4.862e-04`|—|`8.75e-15` / `5.77e-15`|1.12s|
||8|`0.025`|3 (24)|1024|`7.836e-05`|3.91|`3.092e-05`|3.98|`3.05e-15` / `2.55e-15`|2.89s|
||16|`0.0125`|3 (48)|1024|`4.975e-06`|3.98|`1.941e-06`|3.99|`6.34e-15` / `2.11e-15`|6.87s|
||32|`0.00625`|3 (96)|1024|`3.121e-07`|3.99|`1.215e-07`|4.00|`2.99e-15` / `2.89e-15`|19.55s|
|EAM4 (4th)|4|`0.05`|3 (14)|1438|`4.462e-02`|—|`1.918e-02`|—|`2.19e-15` / `8.57e-14`|1.71s|
||8|`0.025`|3 (26)|1066|`4.184e-03`|3.41|`2.064e-03`|3.22|`2.37e-15` / `5.33e-15`|2.66s|
||16|`0.0125`|3 (50)|1024|`3.884e-04`|3.43|`1.692e-04`|3.61|`2.50e-15` / `3.55e-15`|6.38s|
||32|`0.00625`|3 (98)|1024|`2.947e-05`|3.72|`1.210e-05`|3.81|`3.56e-15` / `3.11e-15`|16.77s|
||64|`0.003125`|3 (194)|1024|`2.026e-06`|3.86|`8.091e-07`|3.90|`3.20e-15` / `3.11e-15`|35.97s|
|Gauss GL-3 (6th)|4|`0.05`|4 (16)|1054|`8.201e-06`|—|`3.809e-06`|—|`2.55e-15` / `1.57e-14`|1.95s|
||8|`0.025`|4 (32)|1024|`1.478e-07`|5.79|`6.563e-08`|5.86|`5.74e-15` / `4.88e-15`|4.42s|
||16|`0.0125`|4 (64)|1024|`2.388e-09`|5.95|`1.051e-09`|5.96|`4.10e-15` / `3.00e-15`|12.09s|
||32|`0.00625`|4 (128)|1024|`3.750e-11`|5.99|`1.653e-11`|5.99|`3.13e-15` / `2.66e-15`|28.00s|

![Figure 5.2: Multi-modal compatible convergence, four-level FGT/tree tolerance sweep on Case 1, and work–precision diagram.](../../../assets/moi-fgt-forced/figures/fig_time_convergence.png)

In Table 5.1, every scheme approaches its design order: on the finest step interval `EAM4` reaches `3.86` ($L_\infty$) and `3.90` ($L_2$), `SIMPSON` hits `2.929e-08` at $N_T=64$, and `GL3` hits `3.750e-11` at $N_T=32$. Left-endpoint merging cuts `TRAP` from `2` to **`1` FGT call/step** with an endpoint discrepancy of `2.22e-16`.

Figure 5.2(b) sweeps four FGT tolerances on Case 1 ($T=0.1$) with tree tolerance `max(1e-13, 0.1 × eps_fgt)`: 64-step `GL-3` errors step down through `4.20e-08`, `3.73e-10`, `1.66e-12`, and `1.08e-14` (at fixed tolerance, errors drift mildly with step count—e.g. `SIMPSON` at `eps_fgt = 1e-4` grows from `3.04e-8` at 16 steps to `1.64e-7` at 128 steps).

### 5.3 Cross-Seam Adaptive Moving Thermal Spots and Compatible Semilinear Verification {#en-sec-5-3}

Two localized moving-spot benchmarks run with `wall_bl_corr = .true.`, $\varepsilon_{\text{FGT}} = 10^{-12}$, $\varepsilon_{\text{tree}} = 10^{-13}$, $d=0.02,\; T=0.40$, and periodic image distance

$$
\begin{aligned}
&x_c(t) = 0.80 + t, \qquad z_c(t) = 0.50 + 0.14\sin(4\pi t), \qquad \sigma = 0.065, \\[4pt]
&\tilde r_m^2 := \big(\operatorname{mod}(x,1) - \operatorname{mod}(x_c(t),1) - m\big)^2 + \big(z - z_c(t)\big)^2.
\end{aligned}
$$

1. **Zero-initial-data moving Gaussian source** (Table 5.2): Starting from $u_0 \equiv 0$ with forcing (truncated at $\tilde r_m^2 < 42\sigma^2$)

    $$
    f(x,z,t) = 10(1+0.3\cos 10t)\sin^2(\pi z)\sum_{m=-1}^1 \exp\!\big(-\tilde r_m^2/\sigma^2\big),
    $$

    where $\sin^2(\pi z)$ vanishes at $z=0,1$ with nonzero $\partial_{zz}f\rvert_w$, checked against an independent $192\times 192$ Fourier–Sine spectral reference with 64-panel 8-pt Gauss time integration (self-convergence residual `2.82e-16`).

2. **Manufactured solution crossing the periodic seam $x=0\equiv 1$** (Table 5.3, Figure 5.3): Using (`tests/forced_driver.f90:134` comment says $m=-2..2$, actual loop is $m=-1..1$)

    $$
    u_{\text{ex}}(x,z,t) = (1+0.3\cos 12t)\,W(z)\sum_{m=-1}^1 \exp\!\big(-\tilde r_m^2/\sigma^2\big), \qquad W(z) = 256z^4(1-z)^4,
    $$

    where $c_0=c_2=0$ and $c_4\neq 0$ at $z=0,1$, with $f = \partial_t u_{\text{ex}} - d\Delta u_{\text{ex}}$ evaluated on a $161\times 161$ cell-centered grid.

**Table 5.2** Dynamic adaptive convergence for the zero-initial-data moving Gaussian source against the Fourier–Sine reference.

|Scheme|Steps $N_T$|$\Delta t$|FGT/step (total)|Final leaves|$\lVert e\rVert_{L_\infty}$|Order|$\lVert e\rVert_{L_2}$|Order|Wall / seam res.|Runtime|
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
|Trapezoidal / EAM2 (2nd)|8|`0.05`|1 (8)|844|`3.893e-02`|—|`2.808e-03`|—|`4.74e-11` / `6.12e-12`|1.26s|
||16|`0.025`|1 (16)|784|`1.026e-02`|1.92|`7.149e-04`|1.97|`4.38e-11` / `8.70e-12`|1.83s|
||32|`0.0125`|1 (32)|796|`2.598e-03`|1.98|`1.792e-04`|2.00|`4.34e-11` / `8.58e-12`|5.10s|
||64|`0.00625`|1 (64)|790|`6.514e-04`|2.00|`4.481e-05`|2.00|`4.35e-11` / `7.73e-11`|8.52s|
|EAM3 (3rd)|8|`0.05`|2 (18)|826|`2.060e-02`|—|`1.620e-03`|—|`3.90e-11` / `6.07e-12`|2.18s|
||16|`0.025`|2 (34)|790|`3.846e-03`|2.42|`2.845e-04`|2.51|`4.40e-11` / `8.90e-12`|4.11s|
||32|`0.0125`|2 (66)|793|`6.005e-04`|2.68|`4.301e-05`|2.73|`4.36e-11` / `8.57e-12`|8.61s|
||64|`0.00625`|2 (130)|796|`8.473e-05`|2.83|`5.953e-06`|2.85|`4.29e-11` / `7.73e-11`|17.25s|
|Simpson (4th)|8|`0.05`|2 (16)|793|`1.034e-03`|—|`8.086e-05`|—|`4.26e-11` / `7.46e-12`|2.11s|
||16|`0.025`|2 (32)|796|`7.996e-05`|3.69|`5.900e-06`|3.78|`4.34e-11` / `8.68e-12`|4.19s|
||32|`0.0125`|2 (64)|796|`5.228e-06`|3.93|`3.793e-07`|3.96|`4.33e-11` / `8.57e-12`|9.51s|
||64|`0.00625`|2 (128)|796|`3.291e-07`|3.99|`2.383e-08`|3.99|`4.29e-11` / `7.73e-11`|18.59s|
|Gauss GL-2 (4th)|8|`0.05`|3 (24)|787|`6.815e-04`|—|`5.355e-05`|—|`4.40e-11` / `7.88e-11`|3.24s|
||16|`0.025`|3 (48)|781|`5.319e-05`|3.68|`3.927e-06`|3.77|`4.34e-11` / `8.69e-12`|5.22s|
||32|`0.0125`|3 (96)|754|`3.484e-06`|3.93|`2.528e-07`|3.96|`4.33e-11` / `7.73e-11`|15.12s|
||64|`0.00625`|3 (192)|727|`2.194e-07`|3.99|`1.589e-08`|3.99|`4.29e-11` / `7.73e-11`|22.45s|

**Table 5.3** Dynamic adaptive convergence for the cross-seam manufactured moving spot ($d=0.02,\; T=0.40$).

|Scheme|Steps $N_T$|$\Delta t$|FGT/step (total)|Final leaves|$\lVert e\rVert_{L_\infty}$|Order|$\lVert e\rVert_{L_2}$|Order|Wall / seam res.|Runtime|
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
|Trapezoidal / EAM2 (2nd)|8|`0.05`|1 (8)|1225|`2.148e-01`|—|`1.520e-02`|—|`3.47e-11` / `1.38e-11`|1.94s|
||16|`0.025`|1 (16)|898|`5.897e-02`|1.86|`4.021e-03`|1.92|`2.41e-11` / `1.58e-11`|2.60s|
||32|`0.0125`|1 (32)|841|`1.515e-02`|1.96|`1.015e-03`|1.99|`1.27e-11` / `1.94e-11`|6.75s|
||64|`0.00625`|1 (64)|802|`3.814e-03`|1.99|`2.541e-04`|2.00|`2.01e-11` / `1.86e-11`|10.11s|
|EAM3 (3rd)|8|`0.05`|2 (18)|1519|`1.320e-01`|—|`1.020e-02`|—|`6.24e-12` / `1.20e-11`|3.66s|
||16|`0.025`|2 (34)|1021|`2.648e-02`|2.32|`2.046e-03`|2.32|`1.30e-11` / `1.19e-11`|6.41s|
||32|`0.0125`|2 (66)|922|`4.393e-03`|2.59|`3.328e-04`|2.62|`3.20e-12` / `1.16e-11`|12.36s|
||64|`0.00625`|2 (130)|817|`6.444e-04`|2.77|`4.789e-05`|2.80|`1.92e-11` / `1.28e-11`|22.40s|
|Simpson (4th)|8|`0.05`|2 (16)|1243|`1.076e-02`|—|`7.822e-04`|—|`1.19e-11` / `1.13e-11`|3.31s|
||16|`0.025`|2 (32)|967|`9.196e-04`|3.55|`6.313e-05`|3.63|`7.12e-13` / `1.49e-11`|5.83s|
||32|`0.0125`|2 (64)|850|`6.283e-05`|3.87|`4.165e-06`|3.92|`3.05e-12` / `1.33e-11`|12.71s|
||64|`0.00625`|2 (128)|805|`4.004e-06`|3.97|`2.631e-07`|3.98|`2.60e-12` / `1.29e-11`|23.34s|
|EAM4 (4th)|8|`0.05`|3 (26)|1633|`9.680e-02`|—|`8.017e-03`|—|`6.95e-12` / `1.36e-11`|5.71s|
||16|`0.025`|3 (50)|1210|`1.804e-02`|2.42|`1.333e-03`|2.59|`8.19e-12` / `1.14e-11`|10.33s|
||32|`0.0125`|3 (98)|982|`2.191e-03`|3.04|`1.535e-04`|3.12|`3.07e-12` / `1.31e-11`|20.04s|
||64|`0.00625`|3 (194)|904|`1.996e-04`|3.46|`1.362e-05`|3.49|`9.71e-12` / `1.31e-11`|33.07s|

![Figure 5.3: Automatic refinement and wake coarsening on a dynamic 2:1 balanced quadtree as a localized thermal spot crosses the periodic seam.](../../../assets/moi-fgt-forced/figures/fig_moving_spot_adaptive.png)

At $N_T=64$, the adaptive quadtree tracks the spot across $x=0\equiv 1$ using **`805` physical leaves** (`19.7%` of a uniform 4096-leaf L6 mesh; Figure 5.3 right shows `850` leaves at $N_T=32$), while coarsening the wake around $x=0.80$ back to L3 leaves.

In Table 5.3, `EAM4` reaches observed order `3.46` ($L_\infty$) / `3.49` ($L_2$) at $N_T=64$ ($\Delta t=0.00625$), with error `1.996e-04` (~$50\times$ `SIMPSON`'s `4.004e-06`). Because the spot translates at speed $v_x=1$ with width $\sigma=0.065$, `EAM4`'s 3-step history stencil spans $3\Delta t = 0.01875 \approx 0.29\sigma$ ($2.3\sigma$ at $N_T=8$), making multi-step polynomial interpolation much coarser than intra-step $[0,\Delta t]$ quadrature; additionally, $W(z)=256z^4(1-z)^4$ ($c_0=c_2=0,\;c_4\neq 0$) may trigger the ratio truncation noted in Section 4.1. Finer $N_T$ runs were not archived.

Table 5.4 verifies self-starting convergence of semilinear `AM2`/`AM4` ($s-1 = 1, 3$ FGT calls/steady step) and `AB2–AM2`/`AB4–AM4` ($s+1 = 3, 5$ predictor calls, 0 extra corrector calls) under a compatible manufactured source:

**Table 5.4** Convergence orders and per-step FGT call counts of four semilinear coupling strategies on a compatible manufactured reaction–diffusion test.

|Semilinear strategy|Steps $N_T$|$\Delta t$|Steady FGT (total)|Final leaves|$\lVert e\rVert_{L_\infty}$|Order|Wall res.|Step time (ms)|
|---|---:|---:|---:|---:|---:|---:|---:|---:|
|Semilinear AM2 (point-implicit root)|8|`0.025`|1 (8)|1024|`3.243e-02`|—|`2.70e-15`|174.2|
||16|`0.0125`|1 (16)|1024|`8.113e-03`|2.00|`2.40e-15`|221.2|
||32|`0.00625`|1 (32)|1024|`2.029e-03`|2.00|`3.34e-15`|206.7|
||64|`0.003125`|1 (64)|1024|`5.072e-04`|2.00|`2.95e-15`|267.9|
||128|`0.001563`|1 (128)|1024|`1.268e-04`|2.00|`2.10e-15`|196.9|
|Semilinear AB2–AM2 (predictor–corrector)|8|`0.025`|3 (22)|1024|`2.621e-02`|—|`4.73e-15`|258.3|
||16|`0.0125`|3 (46)|1024|`7.148e-03`|1.87|`2.75e-15`|418.7|
||32|`0.00625`|3 (94)|1024|`1.892e-03`|1.92|`3.44e-15`|407.0|
||64|`0.003125`|3 (190)|1024|`4.888e-04`|1.95|`3.40e-15`|704.1|
||128|`0.001563`|3 (382)|1024|`1.244e-04`|1.97|`2.13e-15`|600.1|
|Semilinear AM4 (point-implicit root)|8|`0.025`|3 (28)|15574|`4.432e-03`|—|`1.43e-14`|3382.5|
||16|`0.0125`|3 (52)|11452|`4.173e-04`|3.41|`8.30e-15`|4300.9|
||32|`0.00625`|3 (100)|1024|`3.197e-05`|3.71|`3.32e-15`|626.7|
||64|`0.003125`|3 (196)|1024|`2.210e-06`|3.85|`2.95e-15`|565.0|
||128|`0.001563`|3 (388)|1024|`1.452e-07`|3.93|`2.12e-15`|592.5|
|Semilinear AB4–AM4 (predictor–corrector)|8|`0.025`|5 (40)|16384|`3.997e-03`|—|`1.43e-14`|4210.7|
||16|`0.0125`|5 (80)|12697|`3.288e-04`|3.60|`8.02e-15`|7062.8|
||32|`0.00625`|5 (160)|1024|`2.763e-05`|3.57|`3.43e-15`|850.8|
||64|`0.003125`|5 (320)|1024|`2.041e-06`|3.76|`3.41e-15`|1066.5|
||128|`0.001563`|5 (640)|1024|`1.393e-07`|3.87|`2.06e-15`|1061.0|

Note 1 (pointwise root finding): In Table 5.4, `AM2` and `AM4` initialize from the physical Citardauq root (Section 4.5.2) and apply at most 12 damped Newton polish iterations if needed (per-node iteration counts were not archived).

Note 2 (coarse-step runtime jump): Both 4th-order methods take `3.38–7.06 s/step` at $N_T=8,16$ before dropping to `626.7 / 850.8 ms` at $N_T=32$. This jump is not caused by switching between root-Fourier and plane-wave FGT branches: at $d=T=0.2$, all positive lags $s=i\Delta t$ for $N_T=8,16$ have $\delta = 4ds \ge 0.010 > \delta_c \approx 0.00905$ (all in root-Fourier, where `AM2` takes `174.2–221.2 ms`). Instead, `data/current.json` shows transient adaptive mesh inflation at coarse steps: `AM4` inflates to `15574` and `11452` leaves (`2760.4 / 3701.4 ms` FGT time) and `AB4–AM4` to `16384` (full L7) and `12697` leaves (`3879.2 / 6626.4 ms`), before settling back to `1024` leaves (`384.1–889.4 ms` FGT time) for $N_T\ge 32$. Sub-stage leaf counts are needed to isolate whether Richardson–Simpson startup, predictor overshoot, or quadratic de-aliasing drives this coarse-step inflation.

### 5.4 Full Forced Time-Step Wall-Clock Multiples Over $1\times 1$ Unit-Cell Periodic FGT {#en-sec-5-4}

Benchmarking against an identical-mesh $1\times 1$ doubly periodic `UNIT_PERIODIC` call (`1.00×` baseline: `86.72 ms` in L5 plane-wave regime, `8.99 ms` in L4 direct regime) under interleaved rotation batches gives Table 5.5 and Figure 5.4:

**Table 5.5** Full forced time-step wall-clock multiples relative to $1\times 1$ unit-cell periodic FGT and non-FGT overhead shares.

|Full time-step variant|Order|FGT calls/step|L5 plane-wave: ms (unit mult.)|L4 near-field: ms (unit mult.)|2D moving spot: ms (non-FGT %)|
|---|:---:|---:|---:|---:|---:|
|Homogeneous step baseline `H(dt)u_n` (`MOI_CLIP`)|—|1|222.66 (**2.58×**)|19.51 (**2.20×**)|210.06 (non-FGT `0.0%`)|
|**Trapezoidal / EAM2 (left-merged, `MOI_CLIP`)**|$O(\Delta t^2)$|1|222.27 (**2.76×**)|21.70 (**2.43×**)|245.07 (non-FGT `16.5%`)|
|Trapezoidal / EAM2 (unmerged split calls, `MOI_CLIP`)|$O(\Delta t^2)$|2|426.83 (**5.14×**)|40.44 (**4.59×**)|372.29 (non-FGT `11.2%`)|
|Trapezoidal / EAM2 (left-merged, unclipped `MOI_FULL`)|$O(\Delta t^2)$|1|327.06 (**3.97×**)|30.19 (**3.41×**)|301.65 (non-FGT `12.6%`)|
|Midpoint GL-1 (open rule, `MOI_CLIP`)|$O(\Delta t^2)$|2|351.18 (**4.30×**)|40.59 (**4.57×**)|309.73 (non-FGT `12.5%`)|
|**EAM3 (left-merged, `MOI_CLIP`)**|$O(\Delta t^3)$|2|357.93 (**4.41×**)|48.41 (**5.40×**)|392.98 (non-FGT `13.1%`)|
|**Simpson Lobatto-3 (left-merged, `MOI_CLIP`)**|$O(\Delta t^4)$|2|351.23 (**4.44×**)|45.09 (**5.12×**)|401.01 (non-FGT `21.5%`)|
|Simpson Lobatto-3 (unclipped `MOI_FULL`)|$O(\Delta t^4)$|2|541.31 (**6.20×**)|60.18 (**6.76×**)|510.15 (non-FGT `15.7%`)|
|Gauss GL-2 (open rule, `MOI_CLIP`)|$O(\Delta t^4)$|3|682.84 (**8.39×**)|62.59 (**7.19×**)|458.24 (non-FGT `17.4%`)|
|**EAM4 (left-merged, `MOI_CLIP`)**|$O(\Delta t^4)$|3|607.51 (**7.14×**)|74.31 (**8.43×**)|519.93 (non-FGT `11.8%`)|

Note 1 (paired ratios vs. column medians): Unit-cell multiples in Table 5.5 are medians of within-batch paired ratios against interleaved `UNIT_PERIODIC` calls, whereas millisecond columns are standalone medians. Because the unit baseline drifts slightly across batches, dividing a step-median ms directly by the global baseline (`86.72 ms` at L5) differs by up to ~8% (e.g., merged `TRAP` `222.27 ms` gives `2.56×` naively vs. `2.76×` paired, above `HOM_CLIP`'s `2.58×`).

Note 2 (parameter difference between Tables 5.5 and 6.11): Although both run on 1024-leaf uniform L5 meshes, Table 5.5 (`bench_step`) uses $d=0.2,\; \Delta t=2.5\times 10^{-4}$ ($\delta=2.0\times 10^{-4}$), $\varepsilon_{\text{FGT}}=10^{-12}$, whereas Table 6.11 (`bench_wall_corr`) uses $d=0.15,\; \Delta t=2.5\times 10^{-3}$ ($\delta=1.5\times 10^{-3}$), $\varepsilon_{\text{FGT}}=10^{-10}$, whose wider kernel and looser tolerance require fewer plane waves and active levels (`123.17 ms` vs. `222.27 ms` for `TRAP`).

![Figure 5.4: Full forced time-step wall-clock multiples over unit-cell FGT (left) and per-step runtime breakdown on the adaptive moving spot (right).](../../../assets/moi-fgt-forced/figures/fig_step_cost_multiples.png)

Full-step cost tracks FGT call count, kernel width, and tree algebra: 1-call merged `TRAP` runs in **`2.43×–2.76×`** unit-cell FGT time (left-merging saves `47.9%`, and `MOI_CLIP` saves `32.0%` over `MOI_FULL`), 2-call 4th-order `SIMPSON` runs in **`4.44×–5.12×`**, and 3-call `EAM4` runs in **`7.14×`** at L5.

## 6. Numerical Experiments II: Order Recovery on Incompatible Sources, Component Verifications, and Semilinear Fisher–KPP {#en-sec-6}

### 6.1 Full-Scheme Comparison Across Cases 1–3 {#en-sec-6-1}

Using Section 3.1's setup ($d = 0.2,\; T = 0.1,\; u_0 \equiv 0,\; \omega = 20,\; \phi_0 = 0.4,\; \varepsilon_{\text{FGT}} = 10^{-12}$), Tables 6.1–6.3 and Figures 6.1–6.2 compare all seven schemes with near-wall correction off vs. on:

**Table 6.1** Consistency check on compatible Case 1 ($f_1 = \cos(20t+0.4)\cos(2\pi x)\sin(2\pi z)$) with correction off vs. on.

|Scheme|Steps $N_T$|FGT/step (tot)|Uncorrected $\lVert e\rVert_{L_\infty}$ (ord)|Corrected $\lVert e\rVert_{L_\infty}$ (ord)|Abs. diff|Wall res.|
|---|---:|---:|---:|---:|---:|---:|
|TRAP (2nd)|16|1 (16)|`8.643e-05` (2.00)|`8.643e-05` (2.00)|`4.34e-18`|`3.19e-16`|
||64|1 (64)|`5.401e-06` (2.00)|`5.401e-06` (2.00)|`4.34e-18`|`3.21e-16`|
||128|1 (128)|`1.350e-06` (2.00)|`1.350e-06` (2.00)|`6.07e-18`|`3.22e-16`|
|EAM3 (3rd)|16|2 (34)|`2.397e-06` (2.98)|`2.397e-06` (2.98)|`3.47e-18`|`3.13e-16`|
||32|2 (66)|`3.006e-07` (3.00)|`3.006e-07` (3.00)|`0.00e+00`|`3.06e-16`|
||64|2 (130)|`3.758e-08` (3.00)|`3.758e-08` (3.00)|`0.00e+00`|`3.21e-16`|
|SIMPSON (4th)|8|2 (16)|`8.255e-08` (—)|`8.255e-08` (—)|`8.67e-19`|`3.14e-16`|
||16|2 (32)|`5.175e-09` (4.00)|`5.175e-09` (4.00)|`2.60e-18`|`3.07e-16`|
||32|2 (64)|`3.237e-10` (4.00)|`3.237e-10` (4.00)|`7.81e-18`|`3.11e-16`|
||64|2 (128)|`2.024e-11` (4.00)|`2.024e-11` (4.00)|`7.81e-18`|`3.22e-16`|
|GL-2 (4th)|8|3 (24)|`5.502e-08` (—)|`5.502e-08` (—)|`8.67e-19`|`2.80e-16`|
||16|3 (48)|`3.449e-09` (4.00)|`3.449e-09` (4.00)|`8.67e-19`|`3.12e-16`|
||32|3 (96)|`2.158e-10` (4.00)|`2.158e-10` (4.00)|`2.60e-18`|`3.53e-16`|
||64|3 (192)|`1.348e-11` (4.00)|`1.348e-11` (4.00)|`2.60e-18`|`3.19e-16`|
|GL-3 (6th)|4|4 (16)|`1.016e-09` (—)|`1.016e-09` (—)|`2.60e-18`|`9.11e-17`|
||8|4 (32)|`1.567e-11` (6.02)|`1.567e-11` (6.02)|`0.00e+00`|`3.26e-16`|
||16|4 (64)|`2.440e-13` (6.01)|`2.440e-13` (6.01)|`0.00e+00`|`2.65e-16`|

**Table 6.2** Order recovery on parabolic Case 2 ($f_2 = \cos(20t+0.4)z(1-z)$, $f_2\rvert_w=0,\; \partial_{zz}f_2\rvert_w \neq 0$).

|Scheme|Steps $N_T$|FGT/step (tot)|Off $\lVert e\rVert_{L_\infty}$ (ord)|**On $\lVert e\rVert_{L_\infty}$ (ord)**|Off $\lVert e\rVert_{L_2}$ (ord)|**On $\lVert e\rVert_{L_2}$ (ord)**|On wall res.|
|---|---:|---:|---:|---:|---:|---:|---:|
|TRAP (2nd)|16|1 (16)|`7.80e-06` (2.00)|`7.82e-06` (**2.00**)|`6.02e-06` (2.00)|`6.02e-06` (**2.00**)|`1.70e-16`|
||64|1 (64)|`4.87e-07` (2.00)|`4.89e-07` (**2.00**)|`3.76e-07` (2.00)|`3.77e-07` (**2.00**)|`1.01e-15`|
||128|1 (128)|`1.22e-07` (2.00)|`1.22e-07` (**2.00**)|`9.40e-08` (2.00)|`9.42e-08` (**2.00**)|`2.03e-15`|
|GL-1 (2nd)|8|2 (16)|`1.56e-05` (—)|`1.57e-05` (—)|`1.21e-05` (—)|`1.20e-05` (—)|`3.40e-16`|
||32|2 (64)|`9.74e-07` (2.00)|`9.77e-07` (**2.00**)|`7.52e-07` (2.00)|`7.53e-07` (**2.00**)|`1.90e-15`|
||64|2 (128)|`2.44e-07` (2.00)|`2.44e-07` (**2.00**)|`1.88e-07` (2.00)|`1.88e-07` (**2.00**)|`1.19e-14`|
|EAM3 (3rd)|32|2 (66)|`1.83e-07` (2.97)|`1.83e-07` (**2.97**)|`1.30e-07` (2.96)|`1.33e-07` (**2.97**)|`3.22e-17`|
||64|2 (130)|`2.31e-08` (2.98)|`2.31e-08` (**2.99**)|`1.68e-08` (2.95)|`1.67e-08` (**2.99**)|`4.14e-17`|
||128|2 (258)|`5.83e-09` (1.99)|`2.90e-09` (**2.99**)|`2.23e-09` (2.91)|`2.10e-09` (**2.99**)|`1.16e-13`|
||256|2 (514)|`1.46e-09` (2.00)|`3.64e-10` (**3.00**)|`3.19e-10` (2.81)|`2.63e-10` (**3.00**)|`5.68e-17`|
||512|2 (1026)|`3.56e-10` (2.04)|`4.55e-11` (**3.00**)|`5.13e-11` (2.64)|`3.29e-11` (**3.00**)|`3.44e-17`|
|SIMPSON (4th)|8|2 (16)|`1.99e-07` (—)|`1.26e-08` (—)|`4.60e-08` (—)|`9.89e-09` (—)|`4.24e-17`|
||16|2 (32)|`4.89e-08` (2.02)|`7.89e-10` (**4.00**)|`9.23e-09` (2.32)|`6.22e-10` (**3.99**)|`3.81e-17`|
||32|2 (64)|`1.21e-08` (2.02)|`4.93e-11` (**4.00**)|`1.91e-09` (2.27)|`3.90e-11` (**3.99**)|`4.10e-17`|
||64|2 (128)|`2.98e-09` (2.02)|`3.09e-12` (**4.00**)|`3.99e-10` (2.26)|`2.45e-12` (**4.00**)|`4.80e-17`|
||128|2 (256)|`7.30e-10` (2.03)|`1.94e-13` (3.99†)|`8.37e-11` (2.25)|`1.52e-13` (4.01†)|`3.77e-17`|
|GL-2 (4th)|8|3 (24)|`1.01e-07` (—)|`8.43e-09` (—)|`2.52e-08` (—)|`6.60e-09` (—)|`7.08e-18`|
||16|3 (48)|`2.46e-08` (2.03)|`5.26e-10` (**4.00**)|`4.99e-09` (2.34)|`4.15e-10` (**3.99**)|`3.37e-17`|
||32|3 (96)|`6.09e-09` (2.02)|`3.29e-11` (**4.00**)|`1.03e-09` (2.28)|`2.60e-11` (**3.99**)|`6.32e-15`|
||64|3 (192)|`1.49e-09` (2.03)|`2.05e-12` (**4.00**)|`2.14e-10` (2.26)|`1.63e-12` (**4.00**)|`2.75e-14`|
|EAM4 (4th)|16|3 (50)|`2.72e-07` (1.98)|`5.26e-08` (**3.76**)|`7.79e-08` (3.07)|`4.13e-08` (**3.74**)|`4.09e-17`|
||32|3 (98)|`6.73e-08` (2.02)|`3.53e-09` (**3.90**)|`1.37e-08` (2.50)|`2.78e-09` (**3.89**)|`4.77e-17`|
||64|3 (194)|`1.66e-08` (2.02)|`2.27e-10` (**3.95**)|`2.78e-09` (2.30)|`1.80e-10` (**3.95**)|`4.73e-17`|
||128|3 (386)|`4.11e-09` (2.02)|`1.44e-11` (**3.98**)|`5.78e-10` (2.27)|`1.14e-11` (**3.98**)|`3.75e-17`|
|GL-3 (6th)|4|4 (16)|`9.56e-08` (—)|`9.81e-11` (—)|`2.32e-08` (—)|`7.52e-11` (—)|`6.99e-16`|
||8|4 (32)|`2.34e-08` (2.03)|`1.53e-12` (**6.01**)|`4.76e-09` (2.29)|`1.20e-12` (**5.97**)|`4.60e-17`|
||16|4 (64)|`5.77e-09` (2.02)|`3.94e-14` (5.27†)|`9.86e-10` (2.27)|`2.05e-14` (5.87†)|`5.96e-15`|
||32|4 (128)|`1.42e-09` (2.02)|`4.76e-15` (3.05†)|`2.06e-10` (2.26)|`1.61e-15` (3.67†)|`3.90e-17`|

**Table 6.3** Order recovery and wall-residual elimination on nonzero-wall Case 3 ($f_3 = \cos(20t+0.4)$, $f_3\rvert_w \neq 0$).

|Scheme|Steps $N_T$|FGT/step (tot)|Off $\lVert e\rVert_{L_\infty}$ (ord)|**On $\lVert e\rVert_{L_\infty}$ (ord)**|**On $\lVert e\rVert_{L_2}$ (ord)**|Off wall res.|**On wall res.**|
|---|---:|---:|---:|---:|---:|---:|---:|
|TRAP (2nd)|8|1 (8)|`4.47e-03` (—)|`7.27e-05` (—)|`5.00e-05` (—)|`4.61e-03`|`8.82e-16`|
||32|1 (32)|`1.08e-03` (1.03)|`4.54e-06` (**2.00**)|`3.12e-06` (**2.00**)|`1.15e-03`|`9.94e-15`|
||64|1 (64)|`5.26e-04` (1.04)|`1.13e-06` (**2.00**)|`7.79e-07` (**2.00**)|`5.76e-04`|`2.62e-14`|
||128|1 (128)|`2.53e-04` (1.06)|`2.84e-07` (**2.00**)|`1.95e-07` (**2.00**)|`2.88e-04`|`1.50e-16`|
|GL-1 (2nd)|8|2 (16)|`7.14e-04` (—)|`3.64e-05` (—)|`2.50e-05` (—)|`2.90e-12`|`2.18e-14`|
||32|2 (64)|`1.71e-04` (1.02)|`2.27e-06` (**2.00**)|`1.56e-06` (**2.00**)|`1.72e-15`|`3.65e-16`|
||64|2 (128)|`8.47e-05` (1.01)|`5.67e-07` (**2.00**)|`3.90e-07` (**2.00**)|`1.93e-14`|`1.16e-13`|
|EAM3 (3rd)|16|2 (34)|`1.82e-03` (1.02)|`6.46e-06` (**2.93**)|`5.45e-06` (**2.94**)|`1.92e-03`|`4.21e-16`|
||32|2 (66)|`8.92e-04` (1.03)|`8.25e-07` (**2.97**)|`6.93e-07` (**2.97**)|`9.60e-04`|`6.00e-14`|
||64|2 (130)|`4.33e-04` (1.04)|`1.04e-07` (**2.99**)|`8.74e-08` (**2.99**)|`4.80e-04`|`8.18e-16`|
||128|2 (258)|`2.07e-04` (1.06)|`1.31e-08` (**2.99**)|`1.10e-08` (**2.99**)|`2.40e-04`|`1.20e-15`|
|SIMPSON (4th)|8|2 (16)|`1.45e-03` (—)|`1.90e-08` (—)|`1.30e-08` (—)|`1.54e-03`|`1.92e-12`|
||16|2 (32)|`7.06e-04` (1.04)|`1.18e-09` (**4.00**)|`8.12e-10` (**4.00**)|`7.68e-04`|`2.45e-15`|
||32|2 (64)|`3.41e-04` (1.05)|`7.39e-11` (**4.00**)|`5.07e-11` (**4.00**)|`3.84e-04`|`2.38e-15`|
||64|2 (128)|`1.62e-04` (1.07)|`4.70e-12` (**3.98**)|`3.19e-12` (**3.99**)|`1.92e-04`|`2.69e-17`|
|GL-2 (4th)|8|3 (24)|`2.24e-04` (—)|`1.26e-08` (—)|`8.68e-09` (—)|`9.66e-16`|`2.83e-14`|
||16|3 (48)|`1.11e-04` (1.01)|`7.89e-10` (**4.00**)|`5.41e-10` (**4.00**)|`8.36e-15`|`2.45e-15`|
||32|3 (96)|`5.54e-05` (1.00)|`4.93e-11` (**4.00**)|`3.38e-11` (**4.00**)|`4.06e-14`|`2.41e-15`|
||64|3 (192)|`2.77e-05` (1.00)|`3.10e-12` (**3.99**)|`2.09e-12` (**4.01**)|`4.25e-13`|`1.16e-13`|
|EAM4 (4th)|16|3 (50)|`1.64e-03` (1.02)|`7.01e-08` (**3.55**)|`4.94e-08` (**3.59**)|`1.73e-03`|`2.68e-15`|
||32|3 (98)|`7.99e-04` (1.03)|`5.00e-09` (**3.81**)|`3.48e-09` (**3.83**)|`8.64e-04`|`1.50e-13`|
||64|3 (194)|`3.86e-04` (1.05)|`3.32e-10` (**3.91**)|`2.29e-10` (**3.92**)|`4.32e-04`|`2.38e-15`|
||128|3 (386)|`1.84e-04` (1.07)|`2.14e-11` (**3.95**)|`1.47e-11` (**3.96**)|`2.16e-04`|`2.40e-15`|
|GL-3 (6th)|4|4 (16)|`2.27e-04` (—)|`1.09e-10` (—)|`7.52e-11` (—)|`4.49e-15`|`2.14e-15`|
||8|4 (32)|`1.12e-04` (1.01)|`1.74e-12` (**5.97**)|`1.20e-12` (**5.97**)|`1.28e-12`|`1.28e-12`|
||16|4 (64)|`5.61e-05` (1.00)|`1.24e-13` (3.81†)|`3.43e-14` (5.13†)|`6.78e-14`|`7.91e-17`|
||32|4 (128)|`2.80e-05` (1.00)|`4.92e-13` (-1.99†)|`6.08e-14` (-0.83†)|`3.56e-13`|`2.32e-15`|

Note: Entries marked `†` in Tables 6.2 and 6.3 have reached $\le 2\times 10^{-13}$, hitting the FGT tolerance ($\varepsilon_{\text{FGT}}=10^{-12}$) and binary64 roundoff floor rather than asymptotic temporal truncation.

![Figure 6.1: Convergence across Cases 2 and 3 (for Case 2 TRAP and GL-1 only corrected curves are plotted; see Table 6.2 for uncorrected values), showing $L_\infty(D)$ order recovery and wall-residual elimination.](../../../assets/moi-fgt-forced/figures/fig_wall_corr_compat_conv.png)

![Figure 6.2: Final-time ($T=0.1$) near-wall pointwise error profiles on $z\in[0,0.15]$ (left: Case 2; right: Case 3).](../../../assets/moi-fgt-forced/figures/fig_wall_corr_bl_profiles.png)

Key takeaways from Cases 1–3:

- **Case 1 (Table 6.1)**: Because all even normal derivatives vanish on $z=0,1$, turning the correction on changes $\lVert e\rVert_{L_\infty}$ by `0–7.81e-18` across the 17 displayed rows (`0–3.99e-17` across all 34 archived pairs, max at 8-step `EAM3`), confirming zero spurious bias on compatible sources.
- **Case 2 (Table 6.2)**: Uncorrected `EAM3` degrades from `2.98` to `2.04` ($L_\infty$) at $N_T=512$, whereas the corrected run recovers `3.00` (`4.55e-11`); all three 4th-order rules reach `3.98–4.00` on their finest intervals; 6th-order `GL-3` hits `6.01` (`1.53e-12`) from $4\to 8$ steps before entering the tolerance/roundoff floor at `3.94e-14` and `4.76e-15` (`5.27†`, `3.05†`).
- **Case 3 (Table 6.3, Figure 6.2(b))**: All $p\le 4$ rules recover `2.00`, `2.99`, and `3.95–4.00` on their finest intervals while collapsing closed-rule wall residuals from $10^{-3}\text{–}10^{-4}$ down to $10^{-17}\text{–}10^{-12}$; `GL-3` achieves `5.97` (`1.74e-12`) from $4\to 8$ steps before hitting the $10^{-13}$ floor at $N_T=16,32$.

### 6.2 Asymmetric Two-Wall 2D Traveling-Wave Source on Dynamic Adaptive Quadtrees {#en-sec-6-2}

On dynamic adaptive quadtrees (`uniform_lev = 0`), consider the asymmetric 2D traveling-wave source ($d=0.15,\; T=0.24$):

$$
f_{\text{asym}}(x,z,t) = \cos(15t+0.3)\big[1 + 0.6\cos 2\pi(x-t)\big]z(1-z)e^{0.8z},
$$

checked against a $64\times 80$ Fourier–Chebyshev spectral reference with 160-panel 8-pt Gauss time integration (midline self-refinement discrepancy `1.21e-15`). Fourth-derivative wall magnitudes at $z=1$ vs. $z=0$ stand in a $3.84:1$ ratio while exciting horizontal coupling $d\partial_{xx}c_{2k}^{(w)}$ (Table 6.4, Figure 6.3):

**Table 6.4** Dynamic adaptive convergence on the asymmetric 2D traveling-wave source ($d=0.15,\; T=0.24$).

|Scheme|Steps $N_T$|FGT/step (tot)|Final leaves|Off $\lVert e\rVert_{L_\infty}$ (ord)|**On $\lVert e\rVert_{L_\infty}$ (ord)**|**On $\lVert e\rVert_{L_2}$ (ord)**|On wall res.|
|---|---:|---:|---:|---:|---:|---:|---:|
|TRAP (2nd)|8|1 (8)|343|`4.35e-04` (—)|`4.36e-04` (—)|`2.48e-04` (—)|`2.70e-14`|
||32|1 (32)|412|`2.71e-05` (2.00)|`2.71e-05` (**2.00**)|`1.54e-05` (**2.00**)|`1.30e-13`|
||64|1 (64)|418|`6.78e-06` (2.00)|`6.77e-06` (**2.00**)|`3.85e-06` (**2.00**)|`2.61e-13`|
|GL-1 (2nd)|8|2 (16)|496|`2.18e-04` (—)|`2.18e-04` (—)|`1.24e-04` (—)|`1.14e-13`|
||32|2 (64)|436|`1.36e-05` (2.00)|`1.35e-05` (**2.00**)|`7.70e-06` (**2.00**)|`8.69e-14`|
||64|2 (128)|406|`3.39e-06` (2.00)|`3.38e-06` (**2.00**)|`1.92e-06` (**2.00**)|`2.72e-13`|
|EAM3 (3rd)|16|2 (34)|382|`2.91e-05` (3.00)|`2.99e-05` (**3.00**)|`1.52e-05` (**2.99**)|`6.30e-14`|
||32|2 (66)|388|`3.63e-06` (3.00)|`3.72e-06` (**3.00**)|`1.90e-06` (**3.00**)|`2.82e-13`|
||64|2 (130)|388|`5.78e-07` (2.65)|`4.64e-07` (**3.00**)|`2.38e-07` (**3.00**)|`9.90e-13`|
|SIMPSON (4th)|8|2 (16)|442|`4.78e-06` (—)|`5.58e-07` (—)|`2.38e-07` (—)|`7.98e-14`|
||16|2 (32)|418|`1.26e-06` (1.93)|`3.42e-08` (**4.03**)|`1.47e-08` (**4.01**)|`1.96e-13`|
||32|2 (64)|406|`3.20e-07` (1.97)|`2.12e-09` (**4.01**)|`9.19e-10` (**4.00**)|`1.59e-13`|
||64|2 (128)|394|`7.94e-08` (2.01)|`1.32e-10` (**4.00**)|`5.74e-11` (**4.00**)|`4.15e-12`|
|GL-2 (4th)|8|3 (24)|430|`2.26e-06` (—)|`3.72e-07` (—)|`1.59e-07` (—)|`7.50e-13`|
||16|3 (48)|412|`6.13e-07` (1.88)|`2.28e-08` (**4.03**)|`9.83e-09` (**4.01**)|`6.07e-14`|
||32|3 (96)|427|`1.59e-07` (1.95)|`1.42e-09` (**4.01**)|`6.13e-10` (**4.00**)|`2.44e-13`|
||64|3 (192)|415|`4.01e-08` (1.98)|`8.82e-11` (**4.00**)|`3.83e-11` (**4.00**)|`4.55e-13`|
|EAM4 (4th)|16|3 (50)|373|`6.17e-06` (2.87)|`2.82e-06` (**4.08**)|`1.19e-06` (**4.06**)|`6.96e-14`|
||32|3 (98)|409|`1.66e-06` (1.89)|`1.68e-07` (**4.06**)|`7.19e-08` (**4.04**)|`3.14e-13`|
||64|3 (194)|403|`4.27e-07` (1.96)|`1.03e-08` (**4.03**)|`4.42e-09` (**4.02**)|`1.09e-12`|
|GL-3 (6th)|4|4 (16)|2764|`2.23e-06` (—)|`1.97e-08` (—)|`8.47e-09` (—)|`5.10e-13`|
||8|4 (32)|433|`5.92e-07` (1.91)|`2.92e-10` (**6.08**)|`1.32e-10` (**6.00**)|`5.43e-14`|
||16|4 (64)|433|`1.52e-07` (1.96)|`4.09e-11` (**2.83**)|`2.20e-12` (**5.91**)|`1.30e-13`|

![Figure 6.3: Convergence orders, final adaptive quadtree, and full-channel vertical error profiles for the asymmetric 2D traveling-wave source.](../../../assets/moi-fgt-forced/figures/fig_wall_corr_asym2d_adapt.png)

All $p\le 4$ schemes converge cleanly to design order in Table 6.4, with `SIMPSON`, `GL-2`, and `EAM4` reaching `4.00–4.03` on their finest intervals.

Sixth-order `GL-3` shows `6.08` order (`2.92e-10`) from $4\to 8$ steps, then slows to `2.83` in $L_\infty$ from $8\to 16$ steps (`4.09e-11`, plateauing at `4.10e-11` at $N_T=32$) while discrete $L_2$ maintains `5.91` (`2.20e-12`, reaching `7.09e-13` at $N_T=32$). Because `4.09e-11` sits two orders above the $10^{-13}$ FGT/tree tolerance floor and is spatially localized, an unresolved local error bottleneck remains—candidates include ill-conditioning of $c_8, c_{10}$ (Remark 3.2), local-window $\partial_{xx}$ error, and `tol_tree`.

### 6.3 Verification of Intra-Step Lobatto Sampling, Adaptive Windows, De-Aliasing, and Combined-Tail Guard {#en-sec-6-3}

#### 6.3.1 Intra-Step Lobatto Time Sampling Under Weak Damping (Proposition 4.1) {#en-sec-6-3-1}

At weak diffusivity $d = 0.01,\; T = 0.16$ ($e^{-d\pi^2 T} = 0.984$) with $f = \cos(20t + 0.4)$, Table 6.5 and Figure 6.4 compare reusing FGT lag instants only vs. Algorithm 4.1's $p$-point Chebyshev–Lobatto wall slices:

**Table 6.5** Local and global order comparison before vs. after intra-step Chebyshev–Lobatto wall sampling under weak damping ($d=0.01,\; T=0.16$).

|Rule|Old 1-step err ($\Delta t{=}0.02$, ord)|**Lobatto 1-step err ($\Delta t{=}0.02$, ord)**|History-free old global err (ord)|**Lobatto global err (ord)**|4-step final err (old → new, $h=0.04, T=0.16$)|
|---|---:|---:|---:|---:|---:|
|`SIMPSON` ($p=4$)|`6.42e-07` (4.41)|`1.46e-07` (**4.75**)|`1.84e-09` (3.65)|`1.61e-09` (**4.00**)|`7.47e-06` → `6.65e-06`|
|`GL2` ($p=4$)|`8.23e-07` (4.35)|`9.77e-08` (**4.75**)|`2.33e-09` (3.74)|`1.07e-09` (**4.00**)|`6.89e-06` → `4.45e-06`|
|`GL3` ($p=6$)|`1.62e-08` (4.74)|`3.43e-11` (**6.72**)|`5.97e-10` (5.02)|`1.71e-12` (**5.78**)|`2.70e-08` → `6.11e-09`|

![Figure 6.4: Local and global convergence under weak damping. Panel (a) plots the first three step sizes; from 0.02 to 0.01 GL-3 drops from 3.43e-11 to 6.77e-13 (observed order 5.66).](../../../assets/moi-fgt-forced/figures/fig_audit_timeslice.png)

With intra-step Lobatto slices, standalone 1-step `GL-3` error at $\Delta t=0.02$ drops from `1.62e-08` to `3.43e-11`. In history-free chained stepping, `GL-3` order from `0.02` to `0.01` rises from `5.02` to **5.78** (approaching the floor from `0.01` to `0.005` at order `2.74`), while `SIMPSON` and `GL-2` recover from `3.65 / 3.74` to **4.00 / 4.00**.

#### 6.3.2 Adaptive Stencil Windows on High-Wavenumber Forcing and Narrow Wall Spots (Proposition 4.2) {#en-sec-6-3-2}

Direct 1D derivative checks on $f = \cos(15t+0.3)\cos(8\pi x)\cos(6\pi z)$ ($d=0.15,\; \Delta t=0.04$, `lev_x = 8`) show per-order optimal windows cutting $c_2$ relative error from `1.08e-04` to **`3.73e-12`** and $c_4$ from `1.09e-02` to **`8.86e-09`** ($\alpha_{0,1}$ including time interpolation moves from `3.57e-04` to `1.75e-04`). On a narrow wall Gaussian ($\sigma = 0.008,\; d = 0.05,\; \Delta t = 0.02$),

$$
f(x,z,t) = \cos(12t+0.2)\exp\!\left(-\frac{(x-0.37)^2+z^2}{\sigma^2}\right),
$$

automatic horizontal refinement to `lev_x = 9` cuts $c_0$ interpolation error from `9.53e-05` to **`1.59e-11`** and $c_2$ error from `0.171` to **`4.58e-11`**.

In full 2D PDE evolutions, high-wavenumber forcing ($d=0.15,\; T=0.16$, Table 6.6) achieves near-4th and near-6th order. For a narrow Gaussian spot sitting on $z=0$ ($\sigma = 0.009,\; d = 0.05,\; T = 0.08$, checked against a $384\times 176$ Fourier–Chebyshev reference with self-refinement diff `5.77e-15`, Table 6.7), entering the asymptotic regime $4d\Delta t < \sigma^2$ requires $N_T > 4dT/\sigma^2 \approx 198$; the tested range $N_T = 4\text{–}32$ ($\sqrt{4d\Delta t} \in [2.5\sigma, 7.0\sigma]$) lies strictly in the pre-asymptotic regime ($4d\Delta t > \sigma^2$) and tests coarse-step overshoot suppression rather than asymptotic 4th-order decay ($N_T = 256, 512$ remain to be run). Combining adaptive horizontal/normal windows with coarse-step truncation reduces error by `2.5–44.1×`, lifts the $16\to 32$ apparent order to `2.18`, and lowers wall residuals from `1.43e-12` at 4 steps to `1.81e-13` at 32 steps (Figure 6.5):

**Table 6.6** Dynamic adaptive convergence on high-wavenumber incompatible forcing $f = \cos(15t+0.3)\cos(8\pi x)\cos(6\pi z)$ ($d=0.15,\; T=0.16$).

|Scheme (high-wavenumber)|Steps $N_T$|$\Delta t$|Total FGT|Final leaves|$\lVert e\rVert_{L_\infty}$|$L_\infty$ ord|$\lVert e\rVert_{L_2}$|$L_2$ ord|Wall res.|
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
|SIMPSON ($p=4$)|4|`0.04`|8|16327|`2.638e-03`|—|`1.034e-03`|—|`2.94e-15`|
||8|`0.02`|16|11710|`1.697e-04`|**3.96**|`7.540e-05`|**3.78**|`3.12e-15`|
||16|`0.01`|32|8518|`1.112e-05`|**3.93**|`5.063e-06`|**3.90**|`1.13e-14`|
||32|`0.005`|64|8230|`7.141e-07`|**3.96**|`3.253e-07`|**3.96**|`3.44e-16`|
|GL-3 ($p=6$)|4|`0.04`|16|16384|`1.314e-04`|—|`5.098e-05`|—|`3.10e-14`|
||8|`0.02`|32|13396|`2.176e-06`|**5.92**|`9.553e-07`|**5.74**|`1.18e-15`|
||16|`0.01`|64|9385|`3.552e-08`|**5.94**|`1.614e-08`|**5.89**|`7.71e-15`|
||32|`0.005`|128|9352|`6.600e-10`|**5.75**|`2.716e-10`|**5.89**|`4.17e-15`|

Note: At $N_T=4$ in Table 6.6, `GL-3` reaches `16384 = 128^2` leaves (full L7 uniform tree) and `SIMPSON` reaches `16327`, indicating likely clamping at `max_lev = 7` (`clamp_at_max_lev = .true.`), where spatial refinement halts without a warning status; per-step status/clamping counters were not archived in `data/audit_verification.json`.

**Table 6.7** Pre-asymptotic comparison on a narrow wall Gaussian ($\sigma = 0.009,\; d=0.05,\; T=0.08$, 4th-order `SIMPSON`): legacy fixed window vs. adaptive window + coarse-step truncation.

|Scheme|Steps $N_T$|$\Delta t$|Total FGT|Legacy fixed window $\lVert e\rVert_{L_\infty}$ (ord)|**Adaptive + truncation $\lVert e\rVert_{L_\infty}$ (ord)**|Legacy wall res.|**New wall res.**|Final leaves (old → new)|
|---|---:|---:|---:|---:|---:|---:|---:|---:|
|SIMPSON ($p=4$)|4|`0.02`|8|`7.110e-03` (—)|`1.612e-04` (—)|`5.61e-08`|`1.43e-12`|1609 → 1612|
||8|`0.01`|16|`2.476e-03` (1.52)|`8.797e-05` (**0.87**)|`2.80e-08`|`7.17e-13`|1435 → 1288|
||16|`0.005`|32|`1.317e-04` (4.23)|`5.173e-05` (**0.77**)|`1.40e-08`|`3.58e-13`|1585 → 1117|
||32|`0.0025`|64|`1.033e-04` (0.35)|`1.145e-05` (**2.18**)|`7.01e-09`|`1.81e-13`|1246 → 1051|

![Figure 6.5: High-wavenumber derivative relative errors, high-wavenumber PDE convergence, and narrow wall-spot residuals.](../../../assets/moi-fgt-forced/figures/fig_audit_spatial_scale.png)

#### 6.3.3 Semilinear Nonzero-Wall Convergence, Quadratic De-Aliasing, and Physical Branch Selection {#en-sec-6-3-3}

With nonzero wall forcing ($g\rvert_w \neq 0,\; d=0.05,\; T=0.16$), semilinear `AM4` and `AB4–AM4` both converge at nearly 4th order (Table 6.8; because initial `extra_levels = 1` triggers the automatic `ADAPTIVE_CAPACITY` retry of Section 4.4, at $N_T=64$, total `AM4` calls are `225 = 196 + 29`, `AB4–AM4` calls are `321 = 320 + 1`; estimating `extra_levels` upfront from $\sqrt{4ds}$ vs. $2^{-L_{\text{in}}}$ would avoid those first-try retries).

In Figure 6.6(a), 1D child probes catch quadratic aliasing invisible at the 8 parent zeros; in Figure 6.6(b), advancing a localized reaction bubble to $t=0.02$ from initial minimum level 2 vs. 5 differed by `7.22e-03` before the fix and drops to `1.34e-10` with 4-child de-aliasing. In Figure 6.6(c), $1.2u^2 - 0.2u = 0.0025$ has roots `-0.01168` and `+0.17835`; in the corresponding 2D PDE step to $t=0.10$, selecting $\Phi'(u_+)>0$ restores midpoint $u(0.5,0.5)$ from the spurious branch `-0.02207` to `+0.18855`.

**Table 6.8** Fourth-order semilinear reaction–diffusion convergence under nonzero wall forcing ($g\rvert_w \neq 0,\; d=0.05,\; T=0.16$).

|Semilinear incompatible scheme|Steps $N_T$|$\Delta t$|Total FGT|$\lVert e\rVert_{L_\infty}$|Order|$\lVert e\rVert_{L_2}$|Wall res.|
|---|---:|---:|---:|---:|---:|---:|---:|
|Semilinear AM4 ($g\rvert_w\neq 0$)|8|`0.02`|28|`3.303e-04`|—|`1.696e-04`|`1.84e-15`|
||16|`0.01`|52|`2.292e-05`|**3.85**|`1.182e-05`|`1.37e-13`|
||32|`0.005`|100|`1.490e-06`|**3.94**|`7.690e-07`|`3.83e-15`|
||64|`0.0025`|225|`9.470e-08`|**3.98**|`4.891e-08`|`1.74e-11`|
|Semilinear AB4–AM4 ($g\rvert_w\neq 0$)|8|`0.02`|40|`2.153e-04`|—|`1.141e-04`|`2.13e-12`|
||16|`0.01`|80|`1.975e-05`|**3.45**|`1.026e-05`|`9.60e-12`|
||32|`0.005`|160|`1.401e-06`|**3.82**|`7.247e-07`|`8.05e-13`|
||64|`0.0025`|321|`9.210e-08`|**3.93**|`4.761e-08`|`7.80e-12`|

![Figure 6.6: Quadratic aliasing at $T_8$ zeros, nonzero-wall semilinear convergence and reaction-bubble mesh invariance, and scalar implicit root selection.](../../../assets/moi-fgt-forced/figures/fig_audit_semilinear_alias.png)

#### 6.3.4 Same-Leaf Combined Spectral-Tail Guard (Proposition 4.3) {#en-sec-6-3-4}

In 1-step `GL-3` tests at $d=0.01,\; f=\cos(20t+0.4)$ (Table 6.9), raising `max_lev = 7, 8` above FGT's natural level (`max_lev = 6`) while refining on the one-sided $\delta u^{\text{BL}}$ tail alone degrades $\Delta t=0.02$ error to `1.164e-08` and `1.140e-08`; enabling Section 4.4's combined-tail guard preserves `3.368e-11` at `max_lev = 7` (1-step order `+6.74`, `3136` leaves):

**Table 6.9** Single-step `GL-3` errors and leaf counts under one-sided refinement vs. the combined-tail cancellation guard.

|Level-cap configuration|`GL-3` $\Delta t = 0.04$ err|`GL-3` $\Delta t = 0.02$ err|1-step order|Final leaves ($\Delta t{=}0.02$)|FGT calls/step|
|---|---:|---:|---:|---:|---:|
|`max_lev = 6` (natural FGT level)|`3.607e-09`|`4.157e-11`|+6.44|1216|4|
|`max_lev = 7` (one-sided split, no combined guard)|`4.821e-09`|`1.164e-08`|-1.27|3136|4|
|`max_lev = 8` (one-sided split, no combined guard)|`4.819e-09`|`1.140e-08`|-1.24|6976|4|
|`max_lev = 7` (with combined-tail guard)|`3.607e-09`|`3.368e-11`|**+6.74**|3136|4|

### 6.4 Unforced 2D Semilinear Fisher–KPP Evolution and Near-Wall Overhead Breakdown {#en-sec-6-4}

Consider the unforced ($g \equiv 0$) 2D Fisher–KPP equation ($d=0.10,\; \gamma=2.0,\; T=0.20$):

$$
\partial_t u = d\Delta u + \gamma u(1-u), \qquad u_0(x,z) = \sin(\pi z)\big[0.8 + 0.4\cos(2\pi x)\big],
$$

checked against a 4096-step exact-integrating-factor RK4 spectral reference (midline self-refinement diff `1.87e-13`). Point-implicit `AM2`/`AM4`, classical `AB4–AM4` (5 FGT calls/steady step), and `EAM4-PEC` (3 FGT calls/steady step, 0 Newton solves; matching `AM4`'s call count on algebraic reaction) all extract near-wall derivatives directly from `pfield` (Tables 6.10–6.11, Figure 6.7):

**Table 6.10** Convergence and FGT call counts on unforced 2D Fisher–KPP ($g\equiv 0$, `pfield` wall derivatives).

|Scheme|Steps $N_T$|Steady(tot) FGT|Final leaves|Off $\lVert e\rVert_{L_\infty}$ (ord)|**On $\lVert e\rVert_{L_\infty}$ (ord)**|Off $\lVert e\rVert_{L_2}$ (ord)|**On $\lVert e\rVert_{L_2}$ (ord)**|Wall res.|
|---|---:|---:|---:|---:|---:|---:|---:|---:|
|AM2 point-implicit (2nd)|8|1 (8)|292|`1.89e-04` (—)|`1.06e-04` (—)|`7.92e-05` (—)|`6.21e-05` (—)|`7.07e-13`|
||32|1 (32)|352|`1.26e-05` (1.97)|`6.65e-06` (**2.00**)|`5.08e-06` (1.98)|`3.88e-06` (**2.00**)|`1.73e-14`|
||64|1 (64)|388|`3.17e-06` (1.99)|`1.66e-06` (**2.00**)|`1.28e-06` (1.99)|`9.71e-07` (**2.00**)|`3.84e-14`|
||128|1 (128)|352|`7.96e-07` (1.99)|`4.16e-07` (**2.00**)|`3.22e-07` (1.99)|`2.43e-07` (**2.00**)|`7.85e-14`|
|AM4 point-implicit (4th)|8|3 (28)|9352|`5.79e-05` (—)|`2.01e-06` (—)|`1.23e-05` (—)|`1.14e-06` (—)|`1.59e-14`|
||16|3 (52)|3445|`1.39e-05` (2.06)|`1.17e-07` (**4.11**)|`2.45e-06` (2.33)|`6.92e-08` (**4.04**)|`6.00e-14`|
||32|3 (100)|916|`3.37e-06` (2.04)|`1.09e-08` (**3.42**)|`4.99e-07` (2.29)|`5.73e-09` (**3.59**)|`5.88e-14`|
||64|3 (196)|292|`8.33e-07` (2.02)|`7.34e-10` (**3.89**)|`1.03e-07` (2.27)|`3.86e-10` (**3.89**)|`1.62e-12`|
||128|3 (388)|544|`2.08e-07` (2.00)|`4.66e-11` (**3.98**)|`2.15e-08` (2.27)|`2.48e-11` (**3.96**)|`6.63e-12`|
|EAM4-PEC extrap. (4th)|8|3 (28)|1126|`5.80e-05` (—)|`1.83e-06` (—)|`1.23e-05` (—)|`9.62e-07` (—)|`9.38e-14`|
||16|3 (52)|256|`1.39e-05` (2.06)|`1.10e-07` (**4.05**)|`2.45e-06` (2.33)|`5.37e-08` (**4.16**)|`2.02e-14`|
||32|3 (100)|880|`3.37e-06` (2.04)|`8.43e-09` (**3.71**)|`4.99e-07` (2.29)|`4.10e-09` (**3.71**)|`5.88e-14`|
||64|3 (196)|292|`8.33e-07` (2.02)|`5.72e-10` (**3.88**)|`1.03e-07` (2.27)|`2.74e-10` (**3.90**)|`1.62e-12`|
||128|3 (388)|544|`2.08e-07` (2.00)|`3.65e-11` (**3.97**)|`2.15e-08` (2.27)|`1.76e-11` (**3.96**)|`6.63e-12`|
|AB4–AM4 PC (4th)|8|5 (40)|10819|`5.53e-05` (—)|`2.85e-06` (—)|`1.17e-05` (—)|`1.26e-06` (—)|`5.72e-15`|
||16|5 (80)|7309|`1.35e-05` (2.03)|`7.02e-08` (**5.34**)|`2.38e-06` (2.29)|`4.00e-08` (**4.97**)|`2.79e-14`|
||32|5 (160)|3859|`3.33e-06` (2.02)|`9.17e-09` (**2.94**)|`4.92e-07` (2.28)|`4.78e-09` (**3.07**)|`9.29e-14`|
||64|5 (320)|280|`8.28e-07` (2.01)|`6.62e-10` (**3.79**)|`1.03e-07` (2.26)|`3.45e-10` (**3.79**)|`2.39e-13`|
||128|5 (640)|340|`2.07e-07` (2.00)|`4.34e-11` (**3.93**)|`2.14e-08` (2.26)|`2.28e-11` (**3.92**)|`2.18e-12`|

**Table 6.11** Per-step 2D FGT call counts and near-wall correction runtime share across seven linear and two 4th-order semilinear schemes.

|Scheme|Order|Off / On FGT/step|Extra FGT|L5 FGT (ms)|L5 tree (ms)|L5 BL (ms)|L5 BL/FGT|2D adapt. BL/FGT|1D Case 3 BL/FGT|
|---|:---:|:---:|:---:|---:|---:|---:|---:|---:|---:|
|`METH_TRAP`|2|1 / 1|0|123.17|3.60|1.31|1.06%|9.58%|2.38%|
|`METH_GL1`|2|2 / 2|0|304.39|1.66|1.51|0.50%|3.56%|2.70%|
|`METH_EAM3`|3|2 / 2|0|305.74|5.02|2.32|0.76%|10.32%|3.40%|
|`METH_SIMPSON`|4|2 / 2|0|298.21|5.15|3.40|1.14%|8.88%|4.52%|
|`METH_GL2`|4|3 / 3|0|408.45|3.38|3.83|0.94%|6.97%|5.80%|
|`METH_EAM4`|4|3 / 3|0|461.03|4.46|3.66|0.79%|11.84%|5.12%|
|`METH_GL3`|6|4 / 4|0|545.85|5.03|9.42|1.73%|12.48%|11.29%|
|`SEMI_AM4` (point-implicit)|4|3 / 3 (388)|0|— (dynamic tree)|—|—|—|3.86% (544 leaves)|—|
|`SEMI_PC_EAM` (3-pt extrap.)|4|3 / 3 (388)|0|— (dynamic tree)|—|—|—|4.00% (544 leaves)|—|

![Figure 6.7: Unforced 2D Fisher–KPP convergence comparison (left) and uniform-L5 per-step runtime breakdown (right; bar-top percentages give BL time / FGT time).](../../../assets/moi-fgt-forced/figures/fig_wall_corr_fisher_overhead.png)

Without wall correction in Table 6.10, `AM4`, `EAM4-PEC`, and `AB4–AM4` saturate at `2.00` in $L_\infty$ and `2.27 / 2.27 / 2.26` in $L_2$ from $64\to 128$ steps due to $\partial_{zz}f\rvert_w = -2\gamma(\partial_z u\rvert_w)^2 \neq 0$. Enabling discrete `pfield` wall correction ($k\le 2$) restores $64\to 128$ $L_\infty$ orders to `3.98`, `3.97`, and `3.93`, cutting 128-step max errors from `2.08e-07` to `4.66e-11`, `3.65e-11`, and `4.34e-11`.

Note that intermediate-step orders are non-monotone (`AB4–AM4`: `5.34, 2.94, 3.79, 3.93`; `AM4`: `4.11, 3.42, 3.89, 3.98`; `EAM4-PEC`: `4.05, 3.71, 3.88, 3.97`) alongside a nearly $39\times$ swing in final leaf count across $N_T$ (e.g. `AB4–AM4` drops from `10819, 7309, 3859` leaves at $N_T=8,16,32$ to `280, 340` at $N_T=64,128$); the $16\to 32$ dip may reflect the $O(h^3)$ local wall error of the Richardson–Simpson starter (Proposition 2.3(4)) coupled with sharp mesh transitions.

At $N_T=128$, `EAM4-PEC` and `AM4` each use `388` FGT calls (`39.4%` fewer than `AB4–AM4`'s `640`). On uniform L5 (Table 6.11), 1D near-wall correction takes `1.31–9.42 ms/step`, or **`0.50%–1.73%`** of 2D clipped FGT time (`~4.0%` on dynamic semilinear Fisher–KPP, `2.38%–11.29%` on 1D Case 3, and `3.56%–12.48%` on 2D asymmetric waves).

## 7. Conclusions, Scope, Future Work, and References {#en-sec-7}

### 7.1 Summary and Reproducibility {#en-sec-7-1}

1. **Target-clipped MOI heat potentials with left-endpoint merging**: Combining `moi_adaptive:adaptive_heat(..., MOI_CLIP)` with left-endpoint linear merging yields elliptic-solver-free Gauss/Lobatto single-step and Lawson-type Adams multistep integrators requiring **1, 2, and 3** 2D FGT calls per steady step for 2nd-order trapezoidal, 4th-order Simpson, and 4th-order `EAM4-PEC` (tested on Fisher–KPP reaction, matching `AM4`).
2. **Order-reduction analysis and closed-form 1D short-time correction**: Even normal-derivative jumps under odd reflection cap uncorrected errors at $O(\Delta t^{k_0+1})$ ($L_\infty$) and $O(\Delta t^{k_0+5/4})$ ($L_2$), while spatial scale separation eliminates logarithmic loss on the critical $(p-1,0)$ principal term (remaining $k+q=p-1$ terms pending). Using $\partial_s\mathcal{J}_{m+1} = \mathcal{J}_m$ yields finite closed-form moments $\mu_{k,q}(\zeta,h)$, recovers $O(h^p)$ in $W^{p,\infty}((0,S); L_\infty(D))$ via pointwise Peano bounds, and cancels closed-rule wall residuals identically.
3. **Operating regime**: Requires piecewise smoothness of $f$ across the near-wall strip and distinct slice timestamps in Algorithm 4.1, with finest mesh $2^{-L_{\max}} \lesssim 0.5\sqrt{4ds_{\min}}$ recommended at tiny $\Delta t$; discrete `pfield` extraction fixes $k \le 2$ on $K=8$ leaves for $p \le 4$.

**Reproducibility and archive provenance**: `write_reports.py` and `write_report_en.py` render `reports/REPORT.md` and `reports/REPORT_EN.md` directly from `data/*.json`. Note that `run_report.py --render-only` overwrites source/artifact hashes and `selftest` output in `data/current.json` without rerunning convergence/timing suites, while pre-fix aliasing/branch numbers in Section 6.3.3 and unfixed `max_lev = 7, 8` rows in Table 6.9 originate from `data/audit_prefix_baseline.json` (merged into `data/audit_verification.json` by `run_audit_supp_exp.py`). Full clean-room reproduction:

```powershell
python build.py ; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
$env:OMP_NUM_THREADS = "1"
.\build\forced_check.exe selftest ; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
python run_report.py --fresh ; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
python run_wall_corr_exp.py --fresh ; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
python run_audit_supp_exp.py --fresh ; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
python plot_wall_corr_supp.py ; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
python write_reports.py ; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
python write_report_en.py ; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
python export_pdf.py reports/REPORT.md ; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
python export_pdf.py reports/REPORT_EN.md ; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
```

### 7.2 Known Limitations and Future Directions {#en-sec-7-2}

1. **Two near-wall implementation refinements**: (a) Replace Algorithm 4.2 Step 3's adjacent-order ratio gate—which can misclassify a leading nonzero $c_4$ when $c_0 = c_2 = 0$ (Section 4.1)—with an absolute threshold scaled by global $\lVert f\rVert$; (b) Scale Algorithm 4.1's slice-cache timestamp tolerance with $h$ (or index by `(step_idx, node_idx)` plus a distinct-timestamp assertion) to prevent divided-difference collisions when $h \lesssim 10^{-13}\max(1,\lvert t_n\rvert)$ (Section 4.2).
2. **Starter order, $k \le p - 2$ truncation, and extended benchmarks**: (a) Upgrade `step_semi_rich_simpson` ($O(h^3)$ local wall error in Proposition 2.3(4)) via `GL-3` startup on explicit forcing or finer substeps on semilinear runs; (b) Cap explicit-source corrections at $k \le p - 2$ (Remark 3.2) to avoid $c_{10}$ ill-conditioning and investigate `GL-3`'s `4.09e-11` plateau in Table 6.4; (c) Implement and benchmark advective nonlinearities $-\boldsymbol{u}\cdot\nabla\theta$ with `EAM4-PEC`, pre-estimate `extra_levels` from $\sqrt{4ds}$ to avoid Table 6.8 retries, separate measurement-time vs. render-time hashes, log per-step clamping counts, and extend Table 6.7 into the asymptotic regime $N_T = 256, 512$.
3. **Semigroup recursion and single-call multi-density (`nd = 3`) FGT merging (unimplemented)**: Using $H((k+1)h) = H(h)H(kh)$ with auxiliary fields $g_1^{(n)} := H(h)f_{n-1}$ and $g_2^{(n)} := H(2h)f_{n-2} = H(h)g_1^{(n-1)}$ rewrites 4th-order history accumulation and auxiliary updates at the same variance $\delta = 4dh$:

    $$
    S_{\text{hist}} = H(h)\!\left(u_n + \frac{19}{24}h f_n - \frac{5}{24}h g_1^{(n)} + \frac{1}{24}h g_2^{(n)}\right), \qquad g_1^{(n+1)} = H(h)f_n, \qquad g_2^{(n+1)} = H(h)g_1^{(n)},
    $$

    which BoxFGT's multi-density `nd = 3` mode could evaluate in **1 `MOI_CLIP` call** on the union tree, sharing tree traversal, colleague lists, and M2L shifts to substantially reduce `EAM4`'s current `7.14×` unit-cell multiple (subject to union-tree leaf-count and two-step coarsening perturbation trade-offs).

### 7.3 References {#en-sec-7-3}

1. T. Askham and A. J. Cerfon, "An adaptive fast multipole accelerated Poisson solver for complex geometries," *Journal of Computational Physics*, vol. 344, pp. 1–22, 2017. [DOI](https://doi.org/10.1016/j.jcp.2017.04.063)
2. F. Fryklund, M. C. A. Kropinski, and A.-K. Tornberg, "An integral equation–based numerical method for the forced heat equation on complex domains," *Advances in Computational Mathematics*, vol. 46, no. 5, article 69, 2020. [DOI](https://doi.org/10.1007/s10444-020-09804-z)
3. L. Greengard and J. Strain, "The fast Gauss transform," *SIAM Journal on Scientific and Statistical Computing*, vol. 12, no. 1, pp. 79–94, 1991.
4. L. Greengard and X. Sun, "A new version of the fast Gauss transform," *Documenta Mathematica*, Extra Volume ICM, vol. III, pp. 575–584, 1998.
5. J. Wang and L. Greengard, "An adaptive fast Gauss transform in two dimensions," *SIAM Journal on Scientific Computing*, vol. 40, no. 3, pp. A1274–A1300, 2018.
6. L. F. Greengard, S. Jiang, M. Rachh, and J. Wang, "A new version of the adaptive fast Gauss transform for discrete and continuous sources," *SIAM Review*, vol. 66, no. 2, pp. 287–315, 2024.
7. L. Greengard and J. Strain, "A fast algorithm for the evaluation of heat potentials," *Communications on Pure and Applied Mathematics*, vol. 43, no. 8, pp. 949–963, 1990.
8. L. Greengard and P. Lin, "Spectral approximation of the free-space heat kernel," *Applied and Computational Harmonic Analysis*, vol. 9, no. 1, pp. 83–97, 2000.
9. J. Wang, L. Greengard, S. Jiang, and S. Veerapaneni, "Fast integral equation methods for linear and semilinear heat equations in moving domains," *arXiv:1910.00755*, 2019.
10. S. M. Cox and P. C. Matthews, "Exponential time differencing for stiff systems," *Journal of Computational Physics*, vol. 176, no. 2, pp. 430–455, 2002.
11. M. Hochbruck and A. Ostermann, "Explicit exponential Runge–Kutta methods for semilinear parabolic problems," *SIAM Journal on Numerical Analysis*, vol. 43, no. 3, pp. 1069–1090, 2005.
12. M. Hochbruck and A. Ostermann, "Exponential integrators," *Acta Numerica*, vol. 19, pp. 209–286, 2010.
13. L. Einkemmer and A. Ostermann, "Overcoming order reduction in diffusion-reaction splitting. Part 1: Dirichlet boundary conditions," *SIAM Journal on Scientific Computing*, vol. 37, no. 3, pp. A1577–A1592, 2015.
14. L. Einkemmer and A. Ostermann, "Overcoming order reduction in diffusion-reaction splitting. Part 2: Oblique boundary conditions," *SIAM Journal on Scientific Computing*, vol. 38, no. 6, pp. A3741–A3757, 2016.
15. I. Alonso-Mallo, B. Cano, and N. Reguera, "Avoiding order reduction when integrating linear initial boundary value problems with Lawson methods," *IMA Journal of Numerical Analysis*, vol. 37, no. 4, pp. 2091–2119, 2017. [DOI](https://doi.org/10.1093/imanum/drw051)
16. M. Abramowitz and I. A. Stegun (Eds.), *Handbook of Mathematical Functions with Formulas, Graphs, and Mathematical Tables*, Chapter 7 (Error Function and Fresnel Integrals), National Bureau of Standards, 1964.
17. W. Gautschi, "Evaluation of Repeated Integrals of the Coerror Function," *ACM Transactions on Mathematical Software*, vol. 3, no. 3, pp. 240–252, 1977. [DOI](https://doi.org/10.1145/355744.355748)
18. W. Gautschi, "Computational aspects of three-term recurrence relations," *SIAM Review*, vol. 9, no. 1, pp. 24–82, 1967.
19. L. N. Trefethen, *Approximation Theory and Approximation Practice*, SIAM, Philadelphia, 2013.
