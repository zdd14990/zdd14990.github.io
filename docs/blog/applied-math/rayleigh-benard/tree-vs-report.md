---
title: "Tree-VS · 二维平行平板 Rayleigh–Bénard 对流的纯双 Chebyshev 自适应四叉树涡量–流函数算法"
date: 2026-12-14
render_macros: false
description: "Tree-VS 在自适应四叉树上推进温度与涡量，在一维壁面上求解无滑移约束。通过 10 个算例，比较它与三类双 Chebyshev 谱方法的精度、耗时和内存占用。"
title_en: "Tree-VS · A Pure Double-Chebyshev Adaptive Quadtree Vorticity–Streamfunction Algorithm for Two-Dimensional Rayleigh–Bénard Convection"
standfirst_zh: "Tree-VS 在自适应四叉树上推进温度与涡量，在一维壁面上求解无滑移约束。通过 10 个算例，比较它与三类双 Chebyshev 谱方法的精度、耗时和内存占用。"
standfirst_en: "Tree-VS advances temperature and vorticity on an adaptive quadtree and enforces no slip through a one-dimensional wall solve. Ten benchmarks compare its accuracy, run time and memory use with three double-Chebyshev spectral methods."
category_en: "Applied Mathematics"
bilingual: true
zdd_assets:
  - bilingual
  - tree-vs
hide:
  - navigation
categories:
  - 应用数学
  - Rayleigh–Bénard
tags:
  - tree-vs
  - rayleigh-benard
  - adaptive-mesh
  - vorticity-streamfunction
  - chebyshev
  - fgt
  - fmm
---
# Tree-VS · 二维平行平板 Rayleigh–Bénard 对流的纯双 Chebyshev 自适应四叉树涡量–流函数算法

<!-- zdd-lang:zh -->

---

## 摘要 {#zh-abstract}

本文针对水平周期、上下固壁无滑移且维持恒定温差的二维平行平板 Rayleigh–Bénard 热对流问题，建立并验证了一套纯双 Chebyshev 自适应四叉树涡量–流函数求解器（`Tree-VS`）。该求解器在横纵两个方向全部采用实数 Chebyshev 节点离散，不使用任何二维全局辅助网格或空间 Fourier 变换。在相同编译环境与统一误差口径下，本文将其与单域谱方法、均匀分片谱元方法及有理映射隐式谱方法进行了系统对比。

在局部加密的 2:1 平衡四叉树上求解不可压无滑移热对流，核心难点在于边界条件的不对称性：温度扰动与一维水平平均剪切流在上下固壁处均满足已知的齐次 Dirichlet 零边值，可直接由受迫通道热算子 `moi_fgt_forced` 推进；唯独二维零均值波动涡量缺乏显式固壁边值，需由流函数的切向无滑移迹条件隐式确定。`Tree-VS` 通过三项机制在单步 $O(N_{\text{leaf}})$ 复杂度内完成闭合：

1. **四叉树上的两项不可压适配**：采用“未修改二维叶场 + 一维叶诱导二进 $z$ 分段”配对表示，在不切碎同高度粗叶的前提下实现双精度幂等的零水平均值投影，并解析积分一维流函数修正项；在速度恢复步采用粗边主导的分片 $C^1$ Hermite–Chebyshev（$\mathbb{Q}_7$）旋度重构，保证叶内逐点无散与跨 2:1 悬挂边法向速度连续。
2. **一维贴壁面板短时热双层势闭合**：利用单步时间 $\Delta t$ 内新生成壁面涡量仅向内扩散 $\sigma_h = \sqrt{4\mathrm{Pr}\,\Delta t}$ 薄层的空间局域性，将未知密度限制在一维贴壁叶面板上，由去奇异解析积分表直接计算近壁热双层势响应，壁面算子无需调用二维快速高斯变换（FGT）。
3. **实空间分裂右预条件与历史亏损热启动 GMRES**：将通道泊松逆算子 `MOI-FMM` 作为黑盒调用，利用周期条带泊松核展开、同壁递归自适应交叉近似（ACA）与异壁 Chebyshev 插值 Woodbury 修正构造快速右预条件子。配合历史亏损热启动后，每步仅需 $2\text{--}4$ 次近壁稀疏泊松调用与 1 次全树泊松求值，即可将固壁切向滑移压至 $10^{-14}\text{--}10^{-13}$。

10 个标准算例的评测结果表明：低 $\mathrm{Ra}$ 全域光滑对流下，低自由度有理映射谱方法 `Base-MappedCheb-IMEX` 耗时最短；而在 $\mathrm{Ra} \in [1.28\times 10^8,\,3.2\times 10^8]$ 的全部 6 个局部窄羽流与多羽流算例中，`Tree-VS` 在全路径误差门槛 $E_{\text{path}} \le 10^{-3}$ 下比 `Base-MappedCheb-IMEX` 快 $2.5\text{--}35.5$ 倍，比无拉伸双 Chebyshev 方法快 $16.3\text{--}196.2$ 倍，多羽流峰值内存降低 $31.5\%\text{--}42.3\%$。将 `Tree-VS` 进一步加密至 $E_{\text{path}} \approx 1.1\times 10^{-5}$ 时，其耗时仍短于传统方法达到 $10^{-3}$ 所需的时间。

---

## 1. 引言 {#zh-sec-1}

高 Rayleigh 数（$\mathrm{Ra}$）下的平行平板热对流会在近壁边界层内自发形成尺度极窄的冷热羽流。当空间离散严格限定为横纵双向实数 Chebyshev 多项式（不使用水平 Fourier 谱展开）时，传统全局张量积网格与固定分片网格面临明显的位置敏感性瓶颈：单域 Chebyshev–Gauss–Lobatto（CGL）网格仅在周期接缝处二次聚密；固定面板有理拉伸网格虽能在预设接缝处加密，但一旦窄羽流平移至面板腹地或在多处交错并发，就必须在整个通道横向上同步增加自由度，导致计算耗时与内存急剧上升。

直接在动态 2:1 平衡四叉树上离散物理空间，可以按羽流局部梯度投放自由度，从根本上消除固定网格的位置偏置。但要在不含任何二维全局辅助网格的四叉树上直接求解不可压无滑移 Oberbeck–Boussinesq 方程组，必须解决三个耦合问题：

- **非条带对齐树上的水平均值提取**：通道涡量–流函数分解需要频繁提取水平均值。四叉树在同一高度处同时存在羽流细叶与远场粗叶，强行切碎粗叶会退化为全局条带网格，而直接向粗叶插值回写又会破坏零均值投影的幂等性。
- **跨 2:1 悬挂边的无散速度恢复**：泊松求解器在各叶盒上独立输出流函数节点值，直接分叶求导会在 1 粗对 2 细的悬挂边上产生切向导数不连续，引起法向质量通量跳变。
- **缺乏显式边值的固壁涡量闭合**：物理固壁给定的是速度无滑移条件而非壁面涡量值。若显式组装全局泊松算子与壁面未知量的稠密耦合矩阵，每步需要上千次椭圆求解，计算代价不可接受。

本文基于两个现成的 $O(N_{\text{leaf}})$ 树算子黑盒——受迫通道热半群算子 `moi_fgt_forced` 与周期–Dirichlet 通道泊松逆算子 `MOI-FMM`——构建了纯四叉树求解器 `Tree-VS`。通过将原方程解耦为温度、平均剪切流和零均值波动涡量三个扩散通道，配合一维叶诱导分段配对、粗边主导分片 $C^1$ 旋度重构以及分裂右预条件一维贴壁热双层势闭合，`Tree-VS` 在保持全树线性复杂度的同时实现了代数级无散与机器精度级固壁无滑移。

---

## 2. 控制方程、三通道分解与固壁闭合方程 {#zh-sec-2}

### 2.1 无量纲控制方程与三通道换元 {#zh-sec-2-1}

设无量纲计算域为 $D := [0,1)\times[0,1]$，水平坐标 $x$ 以 $1$ 为周期，下固壁 $z=0$（恒温 $T=1$）与上固壁 $z=1$（恒温 $T=0$）均无滑移。以板间距、热扩散时间与上下壁温差作无量纲化，速度 $\boldsymbol{u} = (u,w)^\top$、总温度 $T$ 与总压力 $P_{\text{tot}}$ 满足 Oberbeck–Boussinesq 方程组：

<div id="zh-eq-2-1" markdown="1">
$$
\begin{cases}
\partial_t \boldsymbol{u} + (\boldsymbol{u}\cdot\nabla)\boldsymbol{u} = \mathrm{Pr}\,\Delta\boldsymbol{u} - \nabla P_{\text{tot}} + \mathrm{Ra}\,\mathrm{Pr}\,T\,\boldsymbol{e}_z, \\[4pt]
\partial_t T + (\boldsymbol{u}\cdot\nabla)T = \Delta T, \qquad \nabla\cdot\boldsymbol{u} = \partial_x u + \partial_z w = 0,
\end{cases}
\tag{2.1}
$$
</div>

固壁边界条件为 $\boldsymbol{u}(x,0,t) = \boldsymbol{u}(x,1,t) = \boldsymbol{0}$，$T(x,0,t)=1$，$T(x,1,t)=0$。

扣除静止线性传导基态 $T_{\text{cond}}(z) = 1 - z$ 及对应静水压力 $P_{\text{cond}}(z) = \mathrm{Ra}\,\mathrm{Pr}(z - z^2/2)$，令

<div id="zh-eq-2-2" markdown="1">
$$
T(x,z,t) = (1 - z) + \theta(x,z,t), \qquad
P_{\text{tot}}(x,z,t) = P_{\text{cond}}(z) + p(x,z,t),
\tag{2.2}
$$
</div>

扰动场 $(u, w, \theta)$ 在上下固壁 $z\in\{0,1\}$ 上全部转化为齐次 Dirichlet 边界条件 $u = w = \theta = 0$。

定义水平平均算子 $\mathcal{M}_x q(z) := \int_0^1 q(x,z)\,dx$ 与零水平均值投影算子 $\mathcal{Q}_x := I - \mathcal{M}_x$。由不可压条件与固壁无穿透条件可知，水平平均竖直速度恒为零（$\bar{w} := \mathcal{M}_x w \equiv 0$）。记总标量涡量为 $\zeta := \partial_x w - \partial_z u$，将运动学关系分解为零水平均值波动涡量 $\omega$、波动流函数 $\psi$ 与一维水平平均剪切速度 $\bar{u}(z,t) := (\mathcal{M}_x u)(z,t)$：

<div id="zh-eq-2-3" markdown="1">
$$
\begin{aligned}
\omega(x,z,t) &:= \mathcal{Q}_x\zeta = \partial_x w - \partial_z u + \partial_z\bar{u}(z,t), \qquad (\mathcal{M}_x\omega)(z,t) \equiv 0, \\[4pt]
-\Delta\psi &= \omega \quad \text{in } D, \qquad \psi(x,0,t) = \psi(x,1,t) = 0, \\[4pt]
u(x,z,t) &= \bar{u}(z,t) + \partial_z\psi(x,z,t), \qquad w(x,z,t) = -\partial_x\psi(x,z,t).
\end{aligned}
\tag{2.3}
$$
</div>

上述换元将压力梯度从演化方程中消去，原方程组等价转化为 $(\omega, \bar{u}, \theta)$ 三个抛物型扩散演化通道：

<div id="zh-eq-2-4" markdown="1">
$$
\begin{cases}
\partial_t\omega - \mathrm{Pr}\,\Delta\omega = S_\omega(\boldsymbol{u},\theta) := \mathcal{Q}_x\Big[\partial_z\nabla\cdot(\boldsymbol{u}u) - \partial_x\nabla\cdot(\boldsymbol{u}w) + \mathrm{Ra}\,\mathrm{Pr}\,\partial_x\theta\Big], \\[5pt]
\partial_t\bar{u} - \mathrm{Pr}\,\partial_{zz}\bar{u} = S_{\bar{u}}(\boldsymbol{u}) := -\partial_z\mathcal{M}_x(u w), \qquad \bar{u}(0,t) = \bar{u}(1,t) = 0, \\[5pt]
\partial_t\theta - \Delta\theta = S_\theta(\boldsymbol{u},\theta) := -\nabla\cdot(\boldsymbol{u}\theta) + w, \qquad \theta(x,0,t) = \theta(x,1,t) = 0.
\end{cases}
\tag{2.4}
$$
</div>

### 2.2 切向无滑移约束与一维热双层势闭合方程 {#zh-sec-2-2}

在方程组 (2.4) 中，一维平均流 $\bar{u}$ 与二维温度扰动 $\theta$ 均自带齐次 Dirichlet 固壁边值。记带水平周期与上下齐次 Dirichlet 边值的负 Laplace 算子为 $A := -\Delta_D$，其正定泊松逆为 $K := A^{-1} = (-\Delta_D)^{-1}$，扩散系数为 $d$ 的齐次通道热半群为 $H_d(s) := e^{-dsA}$。在单个时间步 $[t_n, t_{n+1}]$（步长 $h := t_{n+1} - t_n$）内，温度扰动直接按齐次 Duhamel 公式推进：

<div id="zh-eq-2-5" markdown="1">
$$
\theta(t_{n+1}) = H_1(h)\theta(t_n) + \int_0^h H_1(h-\tau)\,S_\theta(t_n+\tau)\,d\tau.
\tag{2.5}
$$
</div>

唯一需要边界闭合的是波动涡量 $\omega$。固壁并未直接给出 $\omega|_{z=0,1}$，而是要求波动流函数在满足无穿透条件 $\psi|_{z=0,1} = 0$（已内置于泊松逆 $\psi = K\omega$）的同时，满足切向无滑移对应的法向齐次 Neumann 迹条件：

<div id="zh-eq-2-6" markdown="1">
$$
\partial_z\psi(x,0,t) = 0, \qquad
\partial_z\psi(x,1,t) = 0 \qquad (\forall x\in[0,1)).
\tag{2.6}
$$
</div>

依据非齐次热传导问题的势论分解，步末波动涡量可唯一表示为齐次边值体积受迫分量 $\omega_{\text{vol}}^{n+1}$ 与上下固壁未知双层势密度 $\boldsymbol{\mu} = (\mu_{\text{bot}}, \mu_{\text{top}})^\top$ 激发的短时热双层势（Thermal DLP）响应 $\mathcal{R}_h\boldsymbol{\mu}$ 之和：

<div id="zh-eq-2-7" markdown="1">
$$
\begin{aligned}
\omega(x,z,t_{n+1}) &= \omega_{\text{vol}}^{n+1}(x,z) + (\mathcal{R}_h\boldsymbol{\mu})(x,z), \\[4pt]
\omega_{\text{vol}}^{n+1} &:= H_{\mathrm{Pr}}(h)\omega(t_n) + \int_0^h H_{\mathrm{Pr}}(h-\tau)\,S_\omega(t_n+\tau)\,d\tau, \\[4pt]
(\mathcal{R}_h\boldsymbol{\mu})(x,z) &:= \mathrm{Pr}\int_0^h \sum_{w\in\{\text{bot},\text{top}\}} \int_0^1 \frac{\partial \mathcal{G}_{\mathrm{Pr}}(x-y, z, z_w;\, h-\tau)}{\partial\nu_\eta}\,\mu_w(y,\tau)\,dy\,d\tau,
\end{aligned}
\tag{2.7}
$$
</div>

其中 $\mathcal{G}_{\mathrm{Pr}}$ 为通道齐次 Dirichlet 热格林函数，$\partial/\partial\nu_\eta$ 为固壁外法向导数。定义朝向流体域内部的流函数法向导数迹算子 $\mathcal{C}\psi := (\partial_z\psi|_{z=0},\, -\partial_z\psi|_{z=1})^\top$。对式 (2.7) 作用泊松逆 $\psi^{n+1} = K\omega^{n+1}$ 并施加无滑移约束 $\mathcal{C}\psi^{n+1} = \boldsymbol{0}$，即得到关于一维壁面密度 $\boldsymbol{\mu}$ 的闭合方程：

<div id="zh-eq-2-8" markdown="1">
$$
\big(\mathcal{C} K \mathcal{R}_h\big)\boldsymbol{\mu} = -\mathcal{C} K \omega_{\text{vol}}^{n+1}.
\tag{2.8}
$$
</div>

---

## 3. 四叉树离散与不可压专门适配 {#zh-sec-3}

空间离散直接建立在动态维护的水平周期 2:1 平衡四叉树 $\mathcal{T}$ 上，不设任何二维全局辅助网格（输入网格参数强制为 `nx = nz = 0`）。每个活动叶盒 $b \in \mathcal{L}(\mathcal{T})$（边长 $h_b = 2^{-\ell_b}$，总叶数 $N_{\text{leaf}}$）配置 $8\times 8$ 第一类 Chebyshev 根节点，张成局部双七次多项式空间 $\mathbb{Q}_7(\Omega_b)$。二次平流项在叶内延拓至 $16\times 16$ Chebyshev 根节点计算，以消除乘积混叠；每推进 4 个时间步，程序按叶盒最高两阶 Chebyshev 尾模态能量同步执行局部细化分裂与保矩粗化合并。下文用下标 $h$ 标记各连续算子在四叉树上的离散对应算子（如 $K_h, R_h, C_h$）。

在四叉树 $\mathcal{T}$ 上，`Tree-VS` 将两类 $O(N_{\text{leaf}})$ 快速树算子作为标准黑盒调用：

- **受迫通道热算子 `moi_fgt_forced`**：通过跨壁奇反射延拓在树上直接计算齐次 Dirichlet 热半群卷积 $H_d(s)$，结合近壁一维 $i^n\operatorname{erfc}$ 解析修正项消除源项二阶法向导数的边界奇异性，并在树拓扑不变时复用各扩散滞后的截止层工作区。
- **通道泊松逆算子 `MOI-FMM`（$K_h$）**：先将叶盒 $\mathbb{Q}_7$ 源场经 $64\times 64$ 局部质量正交投影映射至 36 项总次数七次空间 $\mathbb{P}_7$，再求解满足 $\psi|_{z=0,1}=0$ 的水平周期泊松方程。`Tree-VS` 仅调用其两个接口：全树求值接口 `moi_fmm_apply` 输出全体叶盒上的 $\psi_h$；双掩码稀疏接口 `moi_fmm_apply_sparse` 仅从指定源叶聚集多极展开，并仅在指定目标叶上计算势值。

在标量热传导四叉树框架之上，不可压通道结构 (2.3)–(2.4) 只需增加以下两项专门适配。

### 3.1 免条带切分的水平均值配对表示 {#zh-sec-3-1}

计算涡量源项投影 $\mathcal{Q}_x[\cdots]$ 与平均流雷诺应力项 $\mathcal{M}_x(uw)$ 时，需要对树上二维场计算水平积分 $\bar{F}(z) = \int_0^1 F_h(x,z)\,dx$。在局部自适应四叉树中，同一高度 $z$ 处羽流区为深层细叶，远场区为大跨度粗叶。若按最深层级切碎整条水平带上的粗叶，会破坏二维局部稀疏性；若不分裂粗叶，$\bar{F}(z)$ 在粗叶竖直跨度内是一条分段七次多项式，强行插值回粗叶的单个七次多项式会产生截断误差，使零均值投影失去幂等性。

为兼顾二维稀疏性与投影精度，本文保持二维粗叶不动，额外维护一条一维叶诱导二进 $z$ 分段：提取当前树全体叶盒的竖直端点 $\{z_{b,-}, z_{b,+}\}$ 并去重排序，将 $[0,1]$ 划分为 $N_{z,\text{seg}}$ 个互不重叠的最细二进子区间 $\{I_s\}_{s=1}^{N_{z,\text{seg}}}$，每段配置 $8$ 个第一类 Chebyshev 节点。在高 $\mathrm{Ra}$ 局部羽流算例中，即使二维叶盒数达到数百至两千余个，$N_{z,\text{seg}}$ 也仅有 $19\text{--}42$ 段。每个二维叶盒通过 8 点 Fejér 求积精确积分出自身的水平均值七次多项式，再精确限制累加到所覆盖的诱导段 $I_s$ 上，得到水平均值剖面 $g_h := -\mathcal{M}_{x,h}^{\text{leaf}}F_h$。

借此，任意零水平均值场统一存为“未修改二维叶场 $F_h$ + 一维诱导分段修正 $g_h$”的配对 $(F_h, g_h)$。这一表示带来两项直接收益：

1. **双精度浮点幂等性**：重复作用零均值投影时，程序始终读取未修改的 $F_h$ 执行同一确定性求和，IEEE-754 双精度下的二次投影差稳定在机器零量级（10 个算例实测上界为 $4.16\times 10^{-17}$）。
2. **一维流函数解析提升**：二维黑盒 `MOI-FMM` 只需对原始叶场 $F_h$ 作用一次求得 $\psi_{2\text{D},h} = K_h F_h$。一维修正项对应的泊松解 $-b_h''(z) = g_h(z)$（$b_h(0)=b_h(1)=0$）与平均剪切流对应的流函数 $\overline{\Psi}_h(z) = \int_0^z \bar{u}_h(\zeta)\,d\zeta$，均在诱导分段 $\{I_s\}$ 上由 Chebyshev 不定积分三项递推解析算出，单步耗时低于 $0.05\text{ ms}$。

### 3.2 跨 2:1 悬挂边的分片 $C^1$ 流函数旋度重构 {#zh-sec-3-2}

合成总流函数 $\Psi_h = K_h F_h + b_h + \overline{\Psi}_h$ 后，需由旋度 $(u,w) = (\partial_z\Psi, -\partial_x\Psi)$ 恢复速度场。由于泊松算子在各叶盒上独立输出节点值，直接分叶求偏导会在 1 个粗叶与 2 个细叶交界的 2:1 悬挂边 $E = e_1 \cup e_2$ 两侧产生不一致的切向导数，导致跨边法向速度 $\boldsymbol{u}\cdot\boldsymbol{n} = -\partial_{\boldsymbol{\tau}}\Psi$ 出现跳变。

本文在不升高局部多项式空间 $\mathbb{Q}_7$ 的前提下，通过局部粗边主导的分片 $C^1$ Hermite 拼接消除该跳变。具体做法是将每个叶盒的 64 个自由度等价转换至 Hermite–泡函数基：包含 4 个角点的 $(\Psi, \partial_x\Psi, \partial_z\Psi, \partial_{xz}\Psi)$、4 条边各自的前四阶切向与法向泡函数矩，以及 16 个内部泡函数矩。内部公共顶点与同层共形边取相邻叶盒的算术平均；在 1 粗对 2 细的悬挂边 $E = e_1\cup e_2$ 上，先在粗边 $E$ 上拟合单一的主七次迹多项式 $\Psi_E \in \mathbb{P}_7(E)$，再将其二进限制 $\Psi_E|_{e_1},\ \Psi_E|_{e_2}$ 精确赋给两个细叶半边；上下固壁边上的流函数迹与法向导数矩则直接置零。

由于悬挂边两侧共享同一条连续可微的七次流函数迹，对拼接后的分片 $C^1$ 流函数 $\widetilde{\Psi}_{h,b} \in \mathbb{Q}_7(\Omega_b)$ 在叶内直接求偏导 $\boldsymbol{u}_{h,b} = (\partial_z\widetilde{\Psi}_{h,b},\, -\partial_x\widetilde{\Psi}_{h,b})^\top$，可同时保证三条物理性质：

1. 每个叶盒内部任意求积点上代数无散：$\nabla\cdot\boldsymbol{u}_{h,b} = \partial_{xz}\widetilde{\Psi}_{h,b} - \partial_{zx}\widetilde{\Psi}_{h,b} \equiv 0$；
2. 跨所有共形边与 2:1 悬挂边的法向速度连续（10 个算例实测悬挂边法向跳跃上界为 $3.63\times 10^{-12}$）；
3. 上下固壁精确满足无滑移与无穿透条件 $u_h|_{z=0,1} = w_h|_{z=0,1} = 0$。

---

## 4. 一维贴壁无滑移闭合、分裂预条件与单步流程 {#zh-sec-4}

### 4.1 闭合系统的物理局域性与快速求解思路 {#zh-sec-4-1}

离散式 (2.8) 对应的边界闭合系统 $A_h \boldsymbol{x}^{(n)} = \boldsymbol{b}^{(n)}$（其中 $A_h := C_h K_h R_h$）之所以能在纯四叉树上快速求解，源于单步涡量演化在空间与代数上的两项结构特征：

1. **短时黏性扩散的空间强局域性**：在单步时间 $h = \Delta t$ 内，固壁新生成的涡量向流体内部扩散的特征厚度仅为 $\sigma_h := \sqrt{4\mathrm{Pr}\,h}$。当离壁距离超过 $6.8\,\sigma_h$ 时，高斯热核已衰减至 $e^{-6.8^2} < 10^{-20}$（低于双精度机器零）。因此，未知密度只需定义在紧贴上下固壁的一维活动叶面板上，且离散热双层势算子 $R_h$ 仅向离壁不超过 $6.8\,\sigma_h$ 的近壁窄带叶盒投放非零涡量。该映射可由一维解析积分表直接查表完成，无需调用任何二维 FGT。
2. **稀疏精确矩阵–向量乘积与实空间预条件的分工**：泊松逆 $K_h$ 是全局椭圆算子，若按列调用 `MOI-FMM` 显式组装 $A_h$，每步需上千次 FMM 求值。改用无矩阵 GMRES 迭代后，每次矩阵–向量乘积 $A_h\boldsymbol{z} = C_h K_h (R_h\boldsymbol{z})$ 的输入源仅在近壁 $6.8\,\sigma_h$ 窄带内非零，输出也仅需读取上下贴壁叶盒的法向导数迹 $C_h$，故可直接调用双掩码稀疏接口 `moi_fmm_apply_sparse` 跳过全部内部叶盒。与此同时，利用周期条带泊松格林函数的解析表达式，可在实空间不调用 FMM 的前提下直接构造 $A_h$ 的高精度近似逆 $P_h^{-1}$ 作为右预条件子（仅在重网格步更新一次），并配合历史亏损热启动将迭代步数压缩至 $0\text{--}2$ 步。

图 1 给出了 `Tree-VS` 单步三通道演化流水线及四叉树空间耦合几何。

![图 1：Tree-VS 单步三通道推进流水线与四叉树空间耦合几何结构](../../../assets/tree-vs/figures/fig01_workflow_cn.svg){width="9800" height="4440"}

### 4.2 一维贴壁面板正交基与去奇异热双层势 $R_h$ {#zh-sec-4-2}

从四叉树中提取紧贴下壁 $z=0$ 的 $N_{\text{bot}}$ 个叶盒与紧贴上壁 $z=1$ 的 $N_{\text{top}}$ 个叶盒，按水平坐标递增排列组成 $N_{\text{wall}} = N_{\text{bot}} + N_{\text{top}}$ 个一维贴壁面板，并直接复用叶盒自身的 $8$ 个水平 Chebyshev 根节点作为面板节点。

由于波动涡量在任意高度上的水平均值恒为零，上下两壁各自的常数密度位于迹算子零空间内。程序先对单面板 8 点 Chebyshev 基的精确质量矩阵做 Cholesky 分解实现正交化，再通过两次 Householder 反射分别消去上下壁的常数方向，得到 $N_{\text{dof,wall}} = 8N_{\text{wall}} - 2$ 个标准正交壁自由度。在贴壁叶盒上求流函数内法向偏导并投影至该正交基底，即构成无矩阵迹算子 $C_h$。

流体从静止初值启动时，壁面涡量呈 $\mu \propto \sqrt{t}$ 演化（首步时间导数奇异）；同时当近壁目标点离壁极近（$\Delta z := |z-z_w| \ll \sigma_h$）时，式 (2.7) 的热双层势核含有 $(h-\tau)^{-3/2}\exp(-\Delta z^2/[4\mathrm{Pr}(h-\tau)])$ 指数尖峰。`Tree-VS` 采用两步解析去奇异化消除数值积分误差：

1. **步内四项时间形函数**：在单步内引入 $\{\sqrt{\tau},\, 1-\tau,\, \tau,\, \tau(1-\tau)\}$ 四项时间基底，将历史平方根项与曲率项并入已知右端项，使当前步待求未知量仅对应单一的步末线性系数。
2. **双曲共享宽度变量代换**：令 $a := \Delta z/\sigma_h$，作双曲代换 $\eta := \Delta z/\sqrt{4\mathrm{Pr}(h-\tau)} = a\cosh t$（$t \ge 0$）。该变换在消去指数尖峰与端点平方根奇异性的同时，将水平一维高斯扩散宽度化为与目标点高度 $\Delta z$ 无关的公共宽度 $\rho(t) = \sigma_h/\cosh t$。由此，同一近壁叶盒内 8 个不同高度的节点可共享同一组水平区间 `erfc`–Chebyshev 递推矩；按“面板–叶盒”相对二进几何四元组 $(\Delta x, \Delta z, h_b, w_\alpha)$ 哈希缓存后，$R_h$ 的建表与单步作用耗时均在毫秒量级。

### 4.3 实空间分裂右预条件与历史亏损热启动 GMRES {#zh-sec-4-3}

求解离散闭合方程 $A_h \boldsymbol{x}^{(n)} = \boldsymbol{b}^{(n)}$（右端项 $\boldsymbol{b}^{(n)} = -C_h K_h \omega_{\text{known},h}^{n+1}$）时，程序将精确残差算子 $A_h$ 与实空间快速右预条件子 $P_h \approx A_h$ 严格分离：

- **实空间周期条带核快速组装**：连续泊松逆 $K = (-\Delta_D)^{-1}$ 在固壁处的内法向导数等于周期条带 $[0,1)\times[0,1]$ 的解析泊松边界核 $K_{\text{strip}}(d,\eta)$。将其拆分出主奇异项 $P(\eta) = \frac{1}{2}\sinh(2\pi\eta)/(\sinh^2(\pi\eta) + \sin^2(\pi d))$ 后，其余跨壁镜像级数关于 $D = \sin^2(\pi d)$ 呈几何级数收敛，公比不超过 $1/\sinh^2(\pi) < 0.0075$，取 7 阶多项式展开即可达到双精度，避免了内层循环的大规模超越函数求值。同壁净距超过源团极径 2 倍的远场面板对通过 $6\text{--}28$ 阶复余切调和矩合成单次矩阵乘法计算，近场块则按相对二进几何复用。
- **同壁递归 ACA 与异壁 Woodbury 分裂求逆**：高 $\mathrm{Ra}$ 多羽流工况下 $N_{\text{dof,wall}}$ 可达 $1\,000\text{--}5\,500$，全矩阵稠密 LU 分解开销显著。由于上下两壁相隔整条通道高度（$\Delta z \approx 1$），跨壁耦合核高度光滑，可在约 24 个实空间 Chebyshev 节点上通过重心插值压缩为低秩 Woodbury 修正项；上下两壁各自的对角块则采用递归自适应交叉近似（ACA）分层分解（子块维数超过 176 时，按 $5\times 10^{-11}$ 容差压缩非对角块，秩上限设为 64）。由于 $P_h$ 仅作右预条件子，GMRES 每次迭代计算的仍是无截断算子 $C_h K_h R_h\boldsymbol{z}$，预条件子中的低秩与远场近似不会改变最终收敛解的物理精度。
- **历史亏损热启动**：利用相邻时间步壁面涡量的连续性，右预条件 GMRES 采用如下热启动初值：

<div id="zh-eq-4-1" markdown="1">
$$
\boldsymbol{x}_0^{(n)} := P_n^{-1}\boldsymbol{b}^{(n)} + \Pi_{n\leftarrow n-1}\Big(\boldsymbol{x}^{(n-1)} - P_{n-1}^{-1}\boldsymbol{b}^{(n-1)}\Big),
\tag{4.1}
$$
</div>

其中第二项为上一步真实解与单次预条件近似解之间的算子亏损（重网格步通过一维 Chebyshev 插值算子 $\Pi_{n\leftarrow n-1}$ 转移至新面板并重新消去每壁常数分量）。热启动将初始稀疏残差直接降至 $10^{-8}\text{--}2\times 10^{-5}$，随后仅需 $k \in \{0,1,2\}$ 步稀疏 GMRES 迭代即可达到 $2\times 10^{-13}\|\boldsymbol{b}^{(n)}\|_2$ 的收敛阈值。计入右端项 1 次贴壁稀疏求值与初始残差 1 次双侧稀疏求值，单步闭合共调用 $(2+k)$ 次稀疏 `MOI-FMM` 与步末 1 次全树 `MOI-FMM`。

图 2 展示了三羽流算例 `staggered_triple` 步末实测的上下壁涡量密度剖面与自适应面板分布、四个羽流算例的近壁稀疏叶盒过滤比例，以及热启动 GMRES 的迭代步数分布。可以看到贴壁面板在羽流根部自动加密至最细尺度 $h_{\min}=2^{-9}$ 以解析正负涡量双峰，近壁双侧稀疏掩码跳过了约一半内部叶盒，且全部求解步的 GMRES 迭代次数均不超过 2 步。

![图 2：一维贴壁面板无滑移闭合实测机理：壁面涡量密度剖面、近壁稀疏叶盒过滤比例与热启动 GMRES 步数分布](../../../assets/tree-vs/figures/fig02_wall_closure_mechanics_cn.svg){width="8064" height="3880"}

### 4.4 单步时间推进流程与复杂度账本 {#zh-sec-4-4}

时间积分采用局部四阶、全局三阶的二节点左 Gauss–Radau 指数半群求积格式（求积节点 $\tau_1 = 0,\ \tau_2 = \frac{2}{3}$，权重 $w_1 = \frac{1}{4},\ w_2 = \frac{3}{4}$，对应正扩散滞后 $s_1 = h,\ s_2 = \frac{h}{3}$）。将步初场与左端点源项合并后，单个通道的推进公式为

<div id="zh-eq-4-2" markdown="1">
$$
q^{n+1} = H_d(h)\!\left(q^n + \frac{h}{4}g(t_n)\right) + \frac{3h}{4}\,H_d\!\left(\frac{h}{3}\right)g\!\left(t_n + \frac{2}{3}h\right).
\tag{4.2}
$$
</div>

在高 $\mathrm{Ra}$ 薄热边界层内，若直接对涡量源项中的浮力扭矩 $+\mathrm{Ra}\,\mathrm{Pr}\,\partial_x\theta$ 做三层历史向后外推，首项 $\frac{20}{9}$ 的放大系数容易引发斜率过冲。为此，`Tree-VS` 仅对二次非线性平流项采用三层 Lagrange 历史外推，而对 $\tau_2 = \frac{2}{3}$ 处的温度场先在子区间 $[t_n, t_n + \frac{2}{3}h]$ 上做一次半步热半群积分得到 $\theta_h^{n+2/3}$，再求水平偏导构造浮力扭矩（从静止初值启动的前两步 $n=1,2$ 另执行 1 次步内 Picard 校正以消除低阶启动误差）。

据此，单个时间步 $[t_n, t_{n+1}]$ 按顺序执行 5 个阶段：

1. **左端热半群传播**：调用 3 次 `moi_fgt_forced`，分别计算滞后 $h$ 的温度初值传播、滞后 $h$ 的涡量初值传播及滞后 $\frac{2}{3}h$ 的半步温度自由扩散。
2. **步末温度与半步浮力合成**：外推 $\tau_2=\frac{2}{3}$ 处的温度平流源，调用 2 次滞后 $\frac{h}{3}$ 的 `moi_fgt_forced` 合成 $\theta_h^{n+1}$ 与 $\theta_h^{n+2/3}$，求水平偏导得到浮力扭矩 $+\mathrm{Ra}\,\mathrm{Pr}\,\partial_x\theta_h^{n+2/3}$。
3. **齐次体积涡量与平均流推进**：调用 1 次滞后 $\frac{h}{3}$ 的黏性 `moi_fgt_forced` 合成 $\omega_{\text{vol},h}^{n+1}$；同时在一维诱导分段 $\{I_s\}$ 上推进平均剪切流 $\bar{u}_h^{n+1}$。
4. **一维贴壁面板无滑移闭合**：叠加历史双层势贡献得到 $\omega_{\text{known},h}^{n+1}$，执行 $(2+k)$ 次（$k \in \{0,1,2\}$）稀疏 `MOI-FMM` 完成热启动分裂右预条件 GMRES 求解 $\boldsymbol{\mu}^{n+1}$，合成全涡量 $\omega_h^{n+1}$ 后调用 1 次全树 `MOI-FMM` 解出 $\psi_{2\text{D},h}^{n+1}$ 并复核固壁滑移残差。
5. **分片 $C^1$ 速度重构与动态重网格**：叠加一维解析提升 $b_h + \overline{\Psi}_h$，经粗边主导分片 $C^1$ Hermite 旋度恢复无散速度 $\boldsymbol{u}_h^{n+1}$，并用 $16\times 16$ 过采样更新下一时间步的非线性平流源；每 4 步检查一次尾模态能量，仅在树拓扑发生分裂或合并时重建树算子工作区与壁面分裂预条件子。

**表 4.1** `Tree-VS` 单个常规时间步的核心算子调用次数、作用区域与渐近复杂度

| 计算阶段 | 核心算子调用次数 | 空间作用区域 | 单步复杂度 | 对应源码模块 |
| :--- | :--- | :--- | :---: | :--- |
| 温度、半步浮力与体积涡量 | `moi_fgt_forced` $\times\ 6$（温度 4，涡量 2） | 全体活动叶盒 $N_{\text{leaf}}$ | $O(N_{\text{leaf}})$ | `rb_vs_heat.f90`, `rb_compact_heat.f90` |
| 壁面右端项与热启动 GMRES | 稀疏 `MOI-FMM` $\times\ (2 + k)$（$k\le 2$） | $6.8\sigma_h$ 近壁带 $\to$ 贴壁叶 $N_{\text{wall}}$ | $O(N_{\text{leaf}})$ | `rb_vs_wall.f90`, `rb_fast_blocks.f90`, `rb_hierarchical.f90` |
| 全域流函数与滑移复核 | 全树 `MOI-FMM` $\times\ 1$ | 全体活动叶盒 $N_{\text{leaf}}$ | $O(N_{\text{leaf}})$ | `rb_vs_wall.f90`, `rb_wall_panels.f90` |
| 零均值配对、$C^1$ 速度与去混叠 | 诱导分段积分 + $C^1$ 旋度 + $16\times 16$ 求积 | 叶盒 $N_{\text{leaf}}$ 与分段 $N_{z,\text{seg}}$ | $O(N_{\text{leaf}})$ | `rb_profiles.f90`, `rb_compatible.f90`, `rb_vs_transport.f90` |

由于树细化判据、盒内 Chebyshev 节点及周期条带核均不含固定横坐标原点偏置，上述流程在二进有理平移下严格协变，对任意非二进连续水平平移亦保持叶盒数、精度与耗时一致有界。

---

## 5. 对比基准与实验评测口径 {#zh-sec-5}

### 5.1 三类纯双 Chebyshev 对比求解器 {#zh-sec-5-1}

所有参评程序均采用单线程 Fortran 2018 编写，使用相同的编译参数（`-O3 -ffp-contract=off -std=f2018`），且横纵双向严格限定为实数 Chebyshev 空间离散（零空间 Fourier 变换）。选取以下三类代表不同网格拓扑的经典方法作为对比基准（汇总见表 5.1）：

1. **`Base-SingleCheb`（单域双 CGL 耦合谱方法）**：在单张全局 $N_x \times N_z$ Chebyshev–Gauss–Lobatto 网格上采用实周期奇异值配对模态，以二阶 Crank–Nicolson / Adams–Bashforth（CN–AB2）紧耦合 Schur 补消去压力。该方法无分片接口开销，但水平节点仅在周期接缝 $x\in\{0,1\}$ 处呈 $O(N_x^{-2})$ 聚密，在区间内部 $x\in(0.15, 0.85)$ 退化为 $O(N_x^{-1})$。
2. **`Base-UniformCheb`（均匀二进分片无散谱元方法）**：将计算域等分为 $2^\ell \times 2^\ell$ 个等宽双 CGL 面板，在分片 $C^1$ 原函数无散 Galerkin 基上采用 8 级 5 阶 `ARK548L2SA` 半隐式格式推进。它兼具位置均匀性与逐点代数无散性，用于衡量无局部自适应的均匀加密代价。
3. **`Base-MappedCheb-IMEX`（双面板有理拉伸 Woodbury 隐式谱方法）**：传统谱方法针对边界层与局部羽流强化后的高性能基准。它将水平域对称切分为 $[0,0.5]\cup[0.5,1]$ 两块面板并施加双向有理坐标拉伸 $(b_x, b_z)$，在逐模无散原函数基下利用竖直二阶算子的低秩亏格性质，通过每模态秩 $\le 6$ 的 Woodbury 公式在 $O(6M_x M_z)$ 复杂度内隐式耦合黏性、热扩散、无滑移与线性浮力。其节点在 $x\in\{0, 0.5, 1\}$ 三处接缝高度聚密，但在面板腹地或多羽流交错位置仍会遇到横向分辨率退化。

**表 5.1** 四种纯 Fortran 双 Chebyshev 求解器的离散机制与位置敏感性对比

| 求解器 | 空间网格拓扑 | 不可压与固壁无滑移机制 | 时间推进格式 | 单步渐近复杂度 | 水平位置敏感性 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`Tree-VS`** | 动态 2:1 局部四叉树 + 一维贴壁面板 | 零均值配对 + `MOI-FMM` + 分裂预条件热双层势 + $C^1$ 旋度 | 二节点左 Radau 半群 + 半步浮力（3 阶） | $O(N_{\text{leaf}})$ | 位置无关（随局部梯度自适应） |
| **`Base-SingleCheb`** | 单张全局 $N_x\times N_z$ 双 CGL 网格 | 周期配对模态压力 Schur 补消元 | 二阶 CN–AB2 | $O(N_x^2 N_z + N_x N_z^2)$ | 强敏感（仅 $x=0,1$ 聚密） |
| **`Base-UniformCheb`** | 均匀 $2^\ell\times 2^\ell$ 等宽双 CGL 面板 | 分片 $C^1$ 原函数无散 Galerkin 基 | 5 阶 `ARK548L2SA` | $O(M_x^2 M_z + M_x M_z^2)$ | 位置均匀（全域同步升阶） |
| **`Base-MappedCheb-IMEX`** | 双半周期有理拉伸双 CGL 面板 | 映射原函数无散基 + 秩 $\le 6$ Woodbury 隐式耦合 | 5 阶 `ARK548L2SA` | $O(M_x Q_x M_z + M_x M_z Q_z)$ | 接缝敏感（仅 $x=0, 0.5, 1$ 聚密） |

### 5.2 标准测试算例与误差、计时评测口径 {#zh-sec-5-2}

全部评测算例均从静止初值 $\boldsymbol{u}_0 = \boldsymbol{0}$ 启动，划分为低 $\mathrm{Ra}$ 全域光滑流动（4 个）与高 $\mathrm{Ra}$ 局部窄羽流及多尺度演化（6 个标准算例 + 2 个附加非二进平移算例）两组，具体物理参数列于表 5.2。四个可执行程序仅读取纯数值参数文件，不含任何算例名称分支或掩码硬编码。

**表 5.2** 10 个标准基准算例与 2 个附加非二进平移算例的物理参数与初值特征

| 算例组别 | 算例代号 | $\mathrm{Ra}$ | $\mathrm{Pr}$ | 演化时长 $T$ | 初始温度扰动 $\theta_0(x,z)$ 空间特征 | 测试目的 |
| :--- | :--- | :---: | :---: | :---: | :--- | :--- |
| **第一组**<br>低 $\mathrm{Ra}$ 光滑流 | `hydro` | $5\times 10^3$ | $0.7$ | $6\times 10^{-3}$ | 水平均匀层结 $0.02\sin(\pi z)$ | 静水平衡与零寄生速度保持 |
| | `center` | $5\times 10^3$ | $0.7$ | $6\times 10^{-3}$ | 中心单高斯热斑 $(0.5, 0.5)$，半宽 $\sigma=0.055$ | 光滑耦合流基准与时空收敛阶 |
| | `pair` | $5\times 10^3$ | $0.7$ | $6\times 10^{-3}$ | $(0.3, 0.4)$ 热斑与 $(0.7, 0.6)$ 冷斑（$\sigma=0.055$） | 非对称双涡斑耦合演化 |
| | `roll` | $2.5\times 10^4$ | $1.0$ | $6\times 10^{-2}$ | 单模全域扰动，长时演化至 $Re\approx 35.42,\ Nu_{\text{bot}}\approx 4.034$ | 全域稳态滚胞与非线性过冲 |
| **第二组**<br>高 $\mathrm{Ra}$ 窄羽流 | `focus` | $1.28\times 10^8$ | $1.2$ | $10^{-5}$ | 底壁超窄热羽流 $(0.999, 0.007)$，$\sigma=0.003$ | 周期边界接缝 $x\approx 1$ 聚密区 |
| | `focus_moved` | $1.28\times 10^8$ | $1.2$ | $10^{-5}$ | 底壁超窄热羽流 $(0.499, 0.007)$，$\sigma=0.003$ | 双面板中缝 $x\approx 0.5$ 聚密区 |
| | `focus_quarter` | $1.28\times 10^8$ | $1.2$ | $10^{-5}$ | 底壁超窄热羽流 $(0.250, 0.007)$，$\sigma=0.003$ | 双面板半周期腹地（四分点） |
| | `shift_0371` / `0137` | $1.28\times 10^8$ | $1.2$ | $10^{-5}$ | 同上羽流平移至 $x_0 = 0.371$ 与 $x_0 = 0.137$（用于 6.3 节） | 非二进一般面板腹地平移不变性 |
| | `dual_plume` | $1.28\times 10^8$ | $1.2$ | $10^{-5}$ | 底壁 $(0.25, 0.007)$ 热羽流 + 顶壁 $(0.73, 0.993)$ 冷羽流（$\sigma=0.003$） | 上下固壁双羽流并发耦合 |
| | `staggered_triple` | $2.0\times 10^8$ | $1.0$ | $10^{-5}$ | 底壁 $(0.18, 0.007), (0.82, 0.007)$ 双热 + 顶壁 $(0.63, 0.993)$ 单冷（$\sigma=0.0024$） | 三股超窄羽流交错并发 |
| | `plume_ascend` | $3.2\times 10^8$ | $1.0$ | $6\times 10^{-5}$ | 底壁 $(0.31, 0.012)$ 强浮力热羽流（峰值 $+0.32,\ \sigma=0.0035$，$Re\to 5.35$） | 蘑菇头加速抬升与动态分裂/粗化 |

评测指标遵循统一规范：

- **独立参考真值**：由离线高阶分片 Chebyshev 原函数夹支流函数–温度特征分解配合四阶 ETDRK4 积分生成。全部算例均通过空间与时间双档加密自收敛认证，参考真值自身最大误差严格低于 $1.9\times 10^{-10}$，比评测门槛高出近七个数量级。
- **全路径相对误差**：在演化区间 $[0, T]$ 内取 $6$ 个等距检查点 $t_m = mT/6$（$m=1,\dots,6$），分别按复合 Clenshaw–Curtis 求积计算速度与温度的相对 $L^2(D)$ 误差 $e_{\boldsymbol{u}}(t_m),\ e_\theta(t_m)$（`hydro` 静水速度为零，改取绝对 $L^2$ 范数）。定义全路径误差为 $E_{\text{path}} := \max_{1\le m\le 6}\max\{e_{\boldsymbol{u}}(t_m), e_\theta(t_m)\}$，步末误差为 $E_{\text{final}} := \max\{e_{\boldsymbol{u}}(T), e_\theta(T)\}$，正式达标门槛统一取 $E_{\text{path}} \le 10^{-3}$。
- **纯净墙钟耗时与峰值内存**：每个参数配置独立运行 1 次带诊断输出的观测进程与 3 次关闭一切场输出的纯净计时进程。汇报耗时取 Fortran 内部 64 位墙钟的三次中位数，峰值内存取三次计时进程操作系统工作集峰值（`PeakWorkingSetSize`）的最大值。

---

## 6. 数值实验与结果分析 {#zh-sec-6}

### 6.1 四阶段递进消融与重网格单步耗时摊销 {#zh-sec-6-1}

在开展跨求解器对比之前，首先固定四叉树网格与时间步长，按启用顺序拆解第 4 章加速机制对 `Tree-VS` 的独立贡献：

- **Stage 1（基础版）**：无热算子缓存，GMRES 每步调用全树泊松包装，冷启动（恒为 3 步迭代），壁预条件采用全矩阵稠密组装与稠密 LU 分解；
- **Stage 2（+ 热算子缓存）**：切换至新全树泊松算子并启用固定树拓扑下的热算子截止层缓存；
- **Stage 3（+ 稀疏泊松与热启动）**：壁面闭合切换为近壁双侧稀疏接口 `moi_fmm_apply_sparse`，并启用式 (4.1) 的历史亏损热启动；
- **Stage 4（终版 `Tree-VS`）**：启用周期条带核 7 阶展开、同壁递归 ACA / 异壁 Woodbury 分裂预条件及工作区复用。

图 3 展示了四个阶段的分模块耗时瀑布图及标准档（$E_{\text{path}}\le 10^{-3}$）与严格档（$E_{\text{path}}\le 2.5\times 10^{-4}$）下的峰值内存变化；图 4 展示了动态重网格算例 `plume_ascend` 全部 55 个时间步的逐时间步耗时分解及壁面预条件（`wall_setup`）内部四个子项的压缩比例。

![图 3：Tree-VS 四阶段递进消融（Stage 1 → 2 → 3 → 4）的分模块耗时拆解与双精度档峰值内存下降](../../../assets/tree-vs/figures/fig03_ablation_stages_cn.svg){width="8208" height="3896"}

![图 4：动态重网格算例 plume_ascend 逐时间步模块耗时脉冲与壁面预条件四子项压缩对比](../../../assets/tree-vs/figures/fig04_step_amortization_cn.svg){width="8064" height="3432"}

图 3 与图 4 清晰反映了计算瓶颈的逐层转移与消除过程：

1. **计算瓶颈依次消除且物理轨迹保持 13 位一致**：以壁自由度最多的标准档算例 `staggered_triple`（$N_{\text{dof,wall}} = 1\,526$）为例，Stage 2 的热算子缓存先将总耗时从 $7.32\text{ s}$ 降至 $4.49\text{ s}$；Stage 3 的双侧稀疏求值与热启动将泊松模块耗时压缩至 $0.28\text{ s}$，此时稠密壁预条件组装（$2.79\text{ s}$）占比升至 $68\%$ 以上，成为主要瓶颈；Stage 4 通过条带核展开与 ACA/Woodbury 分裂分解将 `wall_setup` 压缩 $23.0$ 倍至 $0.12\text{ s}$，总耗时随之降至 $0.86\text{ s}$（累计提速 $8.47$ 倍）。由于所有低秩和远场近似均严格局限于右预条件子 $P_h$ 内，四个阶段在全部算例上的 $E_{\text{path}}$、步末 $Re$ 与壁面 $Nu$ 保持 13 位有效数字一致。
2. **重网格步的建壁耗时尖峰被显著压平**：在图 4a1 中，Stage 1 在 `plume_ascend` 的 14 个动态重网格步上均出现约 $427\text{ ms}$ 的稠密建壁尖峰（单步总耗时峰值达 $740\text{ ms}$）。进入 Stage 4（图 4a2）后，常规步耗时稳定在 $16\text{--}32\text{ ms}$，即便在包含跨树投影与预条件重建的 14 个重网格步上，单步总耗时也仅在 $53\text{--}76\text{ ms}$ 之间（其中矩阵组装与分解两项合计压缩超过 15 倍）。
3. **峰值工作集内存下降 $29\%\text{--}59\%$**：用分层 ACA 与低秩 Woodbury 结构替代全壁稠密 LU 矩阵后，标准档下多羽流算例峰值内存下降 $41\%\text{--}58\%$；在 $E_{\text{path}} \le 2.5\times 10^{-4}$ 严格档下，`dual_plume` 与 `staggered_triple` 的峰值内存分别由 $118.3\text{ MiB}$ 和 $137.8\text{ MiB}$ 降至 $53.7\text{ MiB}$ 和 $56.3\text{ MiB}$，同时总耗时分别缩短 $8.88$ 倍与 $10.20$ 倍。

---

### 6.2 二维流场结构与 10 算例耗时、内存分水岭 {#zh-sec-6-2}

图 5 给出了三个代表性算例——低 $\mathrm{Ra}$ 全域对流滚胞 `roll`（64 叶）、双壁并发羽流 `dual_plume`（466 叶）与三股交错超窄羽流 `staggered_triple`（718 叶）在 $t=T$ 时刻的二维温度扰动场 $\theta(x,z)$、2:1 四叉树网格、零均值波动涡量 $\omega(x,z)$、分片 $C^1$ 总流函数 $\widetilde{\Psi}_h(x,z)$ 等值线以及纵轴对齐的一维诱导分段 $\{I_s\}$ 均值剖面。

![图 5：代表性算例步末二维流场、2:1 自适应四叉树网格与一维叶诱导 z 分段均值剖面](../../../assets/tree-vs/figures/fig05_flow_fields_quadtree_cn.svg){width="8208" height="7272"}

从图 5 可以直观观察到三项空间离散特征：第一，在 `dual_plume` 与 `staggered_triple` 中，超过 $95\%$ 的静止通道区域仅由 `level 3` 粗叶覆盖，而 `level 9`（$h = 2^{-9} \approx 1.95\times 10^{-3}$）细叶集中包裹羽流锋面与近壁剪切涡偶极子；第二，经粗边主导分片 $C^1$ Hermite 拼接后，流函数等值线平滑穿过 1 粗对 2 细的悬挂界面，无折角或法向通量跳变；第三，图 5c 左侧绿色刻度表明，即使二维叶盒增至 $466\text{--}718$ 个，一维诱导分段 $\{I_s\}$ 仅用 30 段即可精确承载平均温度 $\bar{\theta}(z)$ 与非对称三羽流诱导的净平均剪切流 $\bar{u}(z)$。

在 $E_{\text{path}} \le 10^{-3}$ 统一门槛下，四种求解器在全部 10 个标准算例上均达标通过（40/40 组通过，实测最大误差 $9.12\times 10^{-4}$）。图 6、图 7 与表 6.1 汇总了四类方法的三次独立计时、加速比、峰值内存及低/高 $\mathrm{Ra}$ Pareto 前沿。

![图 6：10 个标准算例达标（E_path ≤ 10⁻³）耗时分布对比与低/高 Ra 算法优势分水岭](../../../assets/tree-vs/figures/fig06_benchmark_watershed_cn.svg){width="8064" height="3896"}

![图 7：跨求解器峰值内存对比与低/高 Ra 误差–耗时及误差–内存 Pareto 前沿](../../../assets/tree-vs/figures/fig07_memory_pareto_cn.svg){width="8208" height="4308"}

**表 6.1** 10 个标准算例在 $E_{\text{path}} \le 10^{-3}$ 达标门槛下的中位墙钟耗时（秒）与峰值工作集内存（MiB）

| 算例 | $\mathrm{Ra}$ | `Tree-VS` (s) | `Mapped` (s) | `Uniform` (s) | `Single` (s) | `Tree` (MiB) | `Map` (MiB) | `Uni` (MiB) | `Sin` (MiB) | `Tree-VS` 相对最快传统基准 |
| :--- | :---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | :--- |
| `hydro` | $5\times 10^3$ | **0.0087** | 0.0234 | 0.0107 | 0.0193 | 10.0 | 6.1 | **5.9** | 7.3 | **快 $1.24\times$**（保持 $Re\equiv 0$） |
| `center` | $5\times 10^3$ | 0.0734 | **0.0515** | 0.0742 | 0.2990 | 15.1 | **6.7** | 7.2 | 15.4 | 慢 $1.43\times$（与 `Uniform` 持平） |
| `pair` | $5\times 10^3$ | 0.1580 | **0.0541** | 0.0745 | 0.2824 | 24.2 | **6.7** | 7.2 | 15.5 | 慢 $2.92\times$（快于 `Single` $1.79\times$） |
| `roll` | $2.5\times 10^4$ | 0.7250 | **0.2348** | 0.7789 | 0.6708 | 13.1 | **6.6** | 7.0 | 10.8 | 慢 $3.09\times$（64 粗叶达谱精度） |
| `focus` | $1.28\times 10^8$ | **0.2936** | 0.7484 | 11.7443 | 4.7777 | 29.9 | **13.5** | 144.3 | 175.1 | **快 $2.55\times$**（快于 `Single` $16.3\times$） |
| `focus_moved` | $1.28\times 10^8$ | **0.2899** | 0.7191 | 11.5110 | 56.8811 | 29.9 | **13.5** | 144.3 | 737.0 | **快 $2.48\times$**（快于 `Single` $196.2\times$） |
| `focus_quarter` | $1.28\times 10^8$ | **0.2890** | 8.9708 | 11.5546 | 33.8938 | **30.0** | 43.8 | 144.3 | 638.1 | **快 $31.04\times$**（内存低 $31.5\%$） |
| `dual_plume` | $1.28\times 10^8$ | **0.5460** | 19.3767 | 30.2134 | 41.0504 | **38.5** | 66.7 | 220.4 | 706.2 | **快 $35.49\times$**（内存低 $42.3\%$） |
| `staggered_triple` | $2.0\times 10^8$ | **0.8638** | 26.2645 | 87.5532 | 82.3689 | **47.0** | 80.6 | 351.8 | 1125.6 | **快 $30.41\times$**（内存低 $41.7\%$） |
| `plume_ascend` | $3.2\times 10^8$ | **1.9975** | 9.9951 | 112.5437 | 43.4600 | 39.6 | **32.9** | 339.3 | 499.4 | **快 $5.00\times$**（快于 `Uniform` $56.3\times$） |

耗时与内存数据在两类流动之间划出了明确的性能分水岭：

- **低 $\mathrm{Ra}$ 全域光滑区（前 4 个算例及图 7-b1）**：当流场由横跨全通道的光滑大涡胞主导时，空间无需局部深层加密。`Base-MappedCheb-IMEX` 仅凭一两千个全局模态自由度与五阶大步长即可达标，内存仅占 $6\text{--}7\text{ MiB}$，耗时比 `Tree-VS` 短 $1.4\text{--}3.1$ 倍（静水算例 `hydro` 因零速度场无迭代开销除外）。在此区间内，树算子的固定调度开销高于小规模稠密矩阵乘法，有理映射谱方法更为高效。
- **高 $\mathrm{Ra}$ 局部窄羽流与多羽流演化区（后 6 个算例及图 7-b2~b4）**：进入 $\mathrm{Ra} \ge 1.28\times 10^8$ 区间后，`Tree-VS` 在全部 6 个算例上均取得最短耗时。即便单羽流恰好落在双面板有理映射的聚密接缝上（`focus` 与 `focus_moved`），`Tree-VS` 仍比 `Base-MappedCheb-IMEX` 快约 $2.5$ 倍；一旦羽流移入半周期面板腹地或多股并发（`focus_quarter`、`dual_plume`、`staggered_triple`），`Tree-VS` 耗时优势扩大至 $30.4\text{--}35.5$ 倍，峰值内存反比 `Base-MappedCheb-IMEX` 低 $31.5\%\text{--}42.3\%$。无坐标拉伸的 `Base-UniformCheb` 与 `Base-SingleCheb` 则受全局或等宽网格拖累，耗时慢至数十乃至上百秒，峰值内存攀升至 $144\text{--}352\text{ MiB}$ 与 $499\text{--}1\,126\text{ MiB}$。图 7-b2~b4 还表明，即使将 `Tree-VS` 加密近两个数量级至 $1.1\times 10^{-5}$，其内存占用依然显著低于无拉伸方法在 $10^{-3}$ 门槛下的开销。

---

### 6.3 五位置物理坐标平移扫描与位置敏感性机理 {#zh-sec-6-3}

为单独检验网格拓扑对局部结构水平位置的敏感性，锁定四种方法在 `focus`（$x_0=0.999$）处的达标配置，将同一股 $\sigma=0.003$ 热羽流平移至 $x_0 = 0.499$、$0.250$ 以及两个非二进一般位置 $0.371$ 和 $0.137$。图 8 按线性物理横坐标 $x_0 \in [0,1]$ 给出了各方法的节点聚密形态、锁定配置路径误差以及重新调参达标后的墙钟耗时。

![图 8：5 个物理横坐标位置（含非二进腹地 x₀ = 0.137, 0.371）的网格聚密机理、锁定网格误差与重新达标耗时](../../../assets/tree-vs/figures/fig08_position_mechanism_cn.svg){width="8208" height="3984"}

三类固定网格拓扑的位置偏置与自适应树的平移不变性形成鲜明对比：

1. **单域 CGL 网格的周期接缝偏置**：`Base-SingleCheb` 仅在 $x\in\{0,1\}$ 处具有二次聚密，锁定配置在 5 个位置中仅 `focus` 1 点达标；羽流移入其余 4 个内部位置后，锁定误差跃升至 $0.41\text{--}0.74$，重新达标需将水平模态 $N_x$ 从 $149$ 增至 $435\text{--}609$，耗时升至 $28.1\text{--}56.9\text{ s}$。
2. **固定分片网格的面板接缝偏置**：双面板 `Base-MappedCheb-IMEX` 在 $x\in\{0, 0.5, 1\}$ 聚密，锁定配置仅 2/5 达标，在三个面板内部位置重新加密后耗时跳升约 10 倍至 $6.67\text{--}8.97\text{ s}$。四等分面板 `Base-UniformCheb` 的接缝恰好落在 $\{0, 0.25, 0.5, 0.75, 1\}$，因此在 $0.250, 0.499, 0.999$ 三个二进点只需每面板 50 阶（$11.5\text{ s}$）；但一旦移至真正的非二进面板腹地 $x_0 = 0.137$ 与 $0.371$，锁定误差同样跳升至 $0.31$，每面板阶数须增至 157（总自由度逾 30 万），耗时激增至 $110.5\text{--}115.0\text{ s}$。
3. **`Tree-VS` 的任意位置平移不变性**：锁定宽松容差 $\text{tol}_{\text{tree}}=10^{-3}$ 时，`Tree-VS` 在 4 个位置直接达标，$x_0=0.371$ 处亦仅为 $1.09\times 10^{-3}$。统一采用 $\text{tol}_{\text{tree}}=2\times 10^{-4}$ 后，5 个位置全部一次达标，路径误差稳定在 $2.56\times 10^{-4}\text{--}2.71\times 10^{-4}$，叶盒数恒为 $337\text{--}352$，耗时恒为 $0.37\text{--}0.41\text{ s}$（按各点 $10^{-3}$ 达标档计仅 $0.28\text{--}0.37\text{ s}$，在非二进腹地比传统方法快 $18.2\text{--}398$ 倍）。

---

### 6.4 高精度深推（$\sim 10^{-5}$）与逐检查点瞬态误差分析 {#zh-sec-6-4}

为验证算法在更高精度要求下的扩展性，实验在 `focus_quarter`、`dual_plume`、`staggered_triple` 三个高 $\mathrm{Ra}$ 算例上将 `Tree-VS` 沿 8 个加密档位推进至 $E_{\text{path}} \approx 1.1\times 10^{-5}$，并与三类传统基准从粗网格向 $10^{-3}$ 达标网格的加密轨迹对比（图 9 与表 6.2）。同时，图 10 提取了四种达标求解器连续输出的宏观物理量 $Re(t),\ Nu_{\text{bot}}(t)$ 以及 6 个检查点 $t_1,\dots,t_6$ 上的速度与温度误差演化。

![图 9：高 Ra 局部窄羽流与多羽流算例高精度深推曲线（Tree-VS 8 档推进至 ~10⁻⁵ 对照传统方法粗细两档轨迹）](../../../assets/tree-vs/figures/fig09_precision_scaling_cn.svg){width="8208" height="3104"}

**表 6.2** `Tree-VS` 高精度深推代表档位与最快传统基准（`Base-MappedCheb-IMEX`）$10^{-3}$ 达标档对比

| 算例 | 求解器与精度档位 | 叶盒数 $N_{\text{leaf}}$ | 壁自由度 $N_{\text{dof,wall}}$ | 全路径误差 $E_{\text{path}}$ | 步末误差 $E_{\text{final}}$ | 墙钟耗时 (s) | 峰值内存 (MiB) |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: |
| **`focus_quarter`** | `MappedCheb`（$10^{-3}$ 达标档） | — (62,520 DOF) | — | $6.25\times 10^{-4}$ | $1.52\times 10^{-6}$ | 8.971 | 43.8 |
| ($\mathrm{Ra}=1.28\times 10^8$) | `Tree-VS` 基准档 ($N_t=12,\ \text{tol}=10^{-3}$) | 262 | 574 | $3.56\times 10^{-4}$ | $1.14\times 10^{-4}$ | **0.289** | **30.0** |
| | `Tree-VS` 中间档 ($N_t=18,\ \text{tol}=4\times 10^{-5}$) | 490 | 1,086 | $1.04\times 10^{-4}$ | $3.75\times 10^{-5}$ | **0.764** | **39.3** |
| | `Tree-VS` 深推档 ($N_t=48,\ \text{tol}=10^{-5}$) | 928 | 2,206 | **$1.13\times 10^{-5}$** | **$4.34\times 10^{-6}$** | **7.069** | 72.2 |
| **`dual_plume`** | `MappedCheb`（$10^{-3}$ 达标档） | — (135,324 DOF) | — | $4.07\times 10^{-4}$ | $9.74\times 10^{-6}$ | 19.377 | 66.7 |
| ($\mathrm{Ra}=1.28\times 10^8$) | `Tree-VS` 基准档 ($N_t=12,\ \text{tol}=10^{-3}$) | 466 | 1,022 | $5.54\times 10^{-4}$ | $1.36\times 10^{-4}$ | **0.546** | **38.5** |
| | `Tree-VS` 中间档 ($N_t=18,\ \text{tol}=4\times 10^{-5}$) | 904 | 2,038 | $1.27\times 10^{-4}$ | $3.75\times 10^{-5}$ | **1.452** | **56.6** |
| | `Tree-VS` 深推档 ($N_t=48,\ \text{tol}=10^{-5}$) | 1,774 | 4,238 | **$1.28\times 10^{-5}$** | **$7.71\times 10^{-6}$** | **16.034** | 106.8 |
| **`staggered_triple`** | `MappedCheb`（$10^{-3}$ 达标档） | — (167,160 DOF) | — | $5.47\times 10^{-4}$ | $4.68\times 10^{-5}$ | 26.264 | 80.6 |
| ($\mathrm{Ra}=2.0\times 10^8$) | `Tree-VS` 基准档 ($N_t=12,\ \text{tol}=5\times 10^{-4}$) | 718 | 1,526 | $7.34\times 10^{-4}$ | $1.70\times 10^{-4}$ | **0.864** | **47.0** |
| | `Tree-VS` 中间档 ($N_t=18,\ \text{tol}=4\times 10^{-5}$) | 1,234 | 2,654 | $1.60\times 10^{-4}$ | $5.78\times 10^{-5}$ | **2.263** | **74.6** |
| | `Tree-VS` 深推档 ($N_t=48,\ \text{tol}=10^{-5}$) | 2,404 | 5,550 | **$1.09\times 10^{-5}$** | **$6.80\times 10^{-6}$** | **18.766** | 131.1 |

![图 10：宏观物理可观测量演化轨迹（对照 ETDRK4 真值）与 6 检查点速度/温度瞬态误差时间分布](../../../assets/tree-vs/figures/fig10_observables_checkpoints_cn.svg){width="8208" height="3896"}

实验结果揭示了三点规律：

1. **高精度深推无误差平台**：图 9 中 `Tree-VS` 的全路径误差随树容差与时间步同步加密单调降至 $(1.09\text{--}1.28)\times 10^{-5}$。即使在最密网格（$N_{\text{dof,wall}} = 5\,550$）下，热启动 GMRES 平均迭代仍仅为 $1.97$ 步，固壁滑移不超过 $8.7\times 10^{-14}$；且三个算例在 $\sim 10^{-5}$ 精度下的总耗时（$7.07\text{ s},\ 16.03\text{ s},\ 18.77\text{ s}$）均短于 `Base-MappedCheb-IMEX` 达到 $10^{-3}$ 门槛所需的耗时（$8.97\text{ s},\ 19.38\text{ s},\ 26.26\text{ s}$）。
2. **宏观物理可观测量与参考真值吻合**：图 10 上排显示，无论是长时滚胞 `roll` 在 $t\approx 0.05$ 附近的动能过冲与回落（$Re$ 升至 $40.34$ 后回落至 $35.42$，$Nu_{\text{bot}}$ 稳定至 $4.034$），还是高 $\mathrm{Ra}$ 算例的快速浮力加速过程，四种达标求解器的连续曲线均穿过全部 6 个 ETDRK4 参考真值点。
3. **检查点误差分布解释了 $E_{\text{path}}$ 与 $E_{\text{final}}$ 的量级落差**：表 6.2 中五阶传统基准的步末误差 $E_{\text{final}}$ 往往比全路径误差 $E_{\text{path}}$ 小一至两个数量级。图 10 下排表明，静止启动的超窄羽流在早期检查点 $t_1$ 处空间梯度最尖锐，固定网格因局部空间分辨率不足在 $t_1$ 产生瞬态误差尖峰并主导了 $E_{\text{path}}$，随后因热扩散轻微展宽而在步末 $t_6$ 回落；`Tree-VS` 则从 $t=0$ 起对羽流初值局部建树加密，因此在 $t_1\dots t_6$ 全程保持了均衡的时空误差分布。

---

### 6.5 时空收敛阶与正交交叉控制实验 {#zh-sec-6-5}

在光滑耦合算例 `center` 上开展时间与空间双向独立收敛测试（图 11）：

- **时间收敛扫描（图 11a）**：固定树容差 $\text{tol}_{\text{tree}} = 2.56\times 10^{-8}$（`eps_fgt` $= 10^{-11}$，`iprec_fmm = 4`），将时间步数按 $N_t = 12, 24, 48, 96$ 连续加倍；另在 $N_t=96$ 处增设将 $\text{tol}_{\text{tree}}$ 再收紧 5 倍至 $5.12\times 10^{-9}$ 的空间控制点（金色星号）。
- **自适应空间收敛扫描（图 11b）**：固定细时间步 $N_t = 384$（$\Delta t = 1.5625\times 10^{-5}$），将 $\text{tol}_{\text{tree}}$ 从 $10^{-2}$ 连续收紧 10 档至 $5.12\times 10^{-9}$（局部多项式固定为双七次空间 $\mathbb{Q}_7$）；另在最细树容差处增设 $N_t=192$ 的粗步长控制点（金色星号）。

![图 11：Tree-VS 在光滑耦合算例 center 上的三阶时间收敛、自适应空间加密收敛与时空交叉控制实验](../../../assets/tree-vs/figures/fig11_convergence_cn.svg){width="8064" height="3024"}

图 11a 中，路径误差 $E_{\text{path}}$ 的实测收敛阶依次为 $2.75,\ 2.76,\ 2.88$（降至 $1.28\times 10^{-7}$），步末误差 $E_{\text{final}}$ 的实测阶依次为 $2.93,\ 2.95,\ 2.96$（降至 $6.21\times 10^{-8}$），与二节点左 Radau 半群格式的全局三阶理论值一致；$N_t=96$ 处的空间加密控制星号与原曲线重合（相对变化仅 $0.0006\%$），排除了空间离散误差污染。

图 11b 中，随着活动叶盒数从 $292$ 增至 $3\,988$，固定 $\mathbb{Q}_7$ 局部多项式的自适应空间加密紧贴 $O(N_{\text{leaf}}^{-4}) = O(h_{\text{eff}}^8)$ 理论八阶参考斜率下降，路径速度与温度误差分别达到 $5.89\times 10^{-9}$ 与 $2.12\times 10^{-9}$，步末速度与温度误差分别降至 $9.86\times 10^{-10}$ 与 $1.02\times 10^{-9}$。最右端 $N_t=192$ 粗步长控制星号（误差抬升至 $1.84\times 10^{-8}$）证实，曲线末端在 $10^{-9}$ 量级的轻微放缓来自 $N_t=384$ 的时间步长底线，空间离散与一维贴壁闭合本身无精度饱和平台。

---

### 6.6 上升羽流动态重网格快照与全程守恒账本 {#zh-sec-6-6}

最后，以 $\mathrm{Ra}=3.2\times 10^8$ 的强浮力上升羽流算例 `plume_ascend` 检验动态分裂、保矩粗化及物理守恒性质。对式 (2.1)–(2.2) 在全域 $D$ 上分部积分，精确无散无滑移解满足全域动能 $K(t) := \frac{1}{2}\|\boldsymbol{u}\|_{L^2}^2$ 与扰动热能 $H(t) := \int_D \theta\,d\boldsymbol{x}$ 的积分收支恒等式：

<div id="zh-eq-6-1" markdown="1">
$$
\begin{aligned}
K(T) - K(0) &= \int_0^T \Big(\mathrm{Ra}\,\mathrm{Pr}\langle w,\theta\rangle - \mathrm{Pr}\|\nabla\boldsymbol{u}\|_{L^2}^2\Big)\,dt, \\[4pt]
H(T) - H(0) &= \int_0^T \big(Nu_{\text{bot}}(t) - Nu_{\text{top}}(t)\big)\,dt.
\end{aligned}
\tag{6.1}
$$
</div>

图 12 展示了 `plume_ascend` 在 `step = 0, 18, 33, 54` 四个时刻羽流局部窗口 $[0.27,0.35]\times[0,0.08]$ 内的温度/速度场演化与按最近一次重网格操作着色的四叉树拓扑；图 13 绘出了全部 55 个时间步（无抽样）的活动叶盒数、分裂/合并计数、动能与热质心高度 $z_{\theta^2}(t)$ 轨迹，以及逐步代数约束与双步能量/热量收支残差；表 6.3 汇总了代表性算例与全套 10 个算例的守恒误差上界。

![图 12：强浮力上升羽流 plume_ascend（Ra = 3.2×10⁸）四时刻局部流场与“头部细化 + 尾迹保矩粗化”四叉树快照](../../../assets/tree-vs/figures/fig12_plume_snapshots_cn.svg){width="8208" height="4124"}

![图 13：plume_ascend 全程 55 个时间步动态网格统计、能量/热质心抬升与四项逐步守恒残差](../../../assets/tree-vs/figures/fig13_plume_dynamics_cn.svg){width="8208" height="3722"}

**表 6.3** `Tree-VS` 在代表性算例与全套 10 算例上的代数不变量及积分能量/热量收支相对残差

| 算例 | 重网格次数（分裂 / 合并） | 零均值投影幂等差 | 2:1 悬挂边法向跳跃上界 | 固壁滑移上界 $\|\boldsymbol{u}\|_{\infty,\partial D}$ | 全程动能收支相对残差 | 全程热通量收支相对残差 |
| :--- | :---: | ---: | ---: | ---: | ---: | ---: |
| `hydro` | $0\ (0 / 0)$ | $0.0$ | $0.0$ | $0.0$ | $0.0$（精确静水） | $2.40\times 10^{-10}$ |
| `roll` | $0\ (0 / 0)$ | $0.0$ | $0.0$ | $3.64\times 10^{-13}$ | $1.93\times 10^{-5}$ | $2.08\times 10^{-7}$ |
| `focus_quarter` | $3\ (42 / 4)$ | $0.0$ | $3.90\times 10^{-13}$ | $1.30\times 10^{-14}$ | $2.05\times 10^{-4}$ | $5.90\times 10^{-5}$ |
| `dual_plume` | $3\ (90 / 9)$ | $6.94\times 10^{-18}$ | $3.74\times 10^{-13}$ | $1.67\times 10^{-13}$ | $2.06\times 10^{-4}$ | $3.05\times 10^{-6}$ |
| `staggered_triple` | $3\ (155 / 27)$ | $1.39\times 10^{-17}$ | $3.46\times 10^{-13}$ | $2.00\times 10^{-13}$ | $3.62\times 10^{-4}$ | $1.25\times 10^{-5}$ |
| `plume_ascend` | $14\ (206 / 125)$ | $4.16\times 10^{-17}$ | $3.63\times 10^{-12}$ | $1.27\times 10^{-13}$ | $1.64\times 10^{-5}$ | $3.03\times 10^{-7}$ |
| **10 算例全局上界** | **累计 26 次重网格** | **$\le 4.16\times 10^{-17}$** | **$\le 3.63\times 10^{-12}$** | **$\le 3.64\times 10^{-13}$** | **$\le 2.27\times 10^{-3}$** | **$\le 5.91\times 10^{-5}$** |

空间快照与逐步守恒记录共同验证了动态网格演化的物理一致性：

1. **头部跟踪分裂与尾迹保矩粗化同步运行**：随着热羽流卷起两侧对称涡对并演化为上升蘑菇头（热质心高度从 $0.0130$ 升至 $0.0216$，动能增至 $14.30$），图 12 下排蓝色新分裂细叶始终紧贴蘑菇头前沿与卷吸侧翼，而下方恢复平缓的尾迹区则持续触发橙红色四合一保矩粗化（如第 3 列 `step 33` 发生 0 次分裂、14 次尾迹纯合并，活动叶盒数从 $385$ 回落至 $343$）。全程累计 206 次分裂与 125 次合并，将总叶盒数稳定控制在 $340\text{--}412$ 之间。
2. **跨树转移平滑且代数与积分守恒严密**：对照图 13b 中的 14 条重网格时刻竖虚线，每次网格拓扑调整与贴壁面板重建后，动能 $K(t)$ 与热质心 $z_{\theta^2}(t)$ 均平滑演化，无数值毛刺。在全套 10 个算例上，零均值二次投影幂等差不超过 $4.16\times 10^{-17}$，逾两万条 2:1 悬挂边的法向速度跳变不超过 $3.63\times 10^{-12}$，固壁滑移不超过 $3.64\times 10^{-13}$；`plume_ascend` 历经 14 次重网格后的全程动能与热通量积分收支相对残差分别仅为 $1.64\times 10^{-5}$ 与 $3.03\times 10^{-7}$。

---

## 7. 结论与方法选型建议 {#zh-sec-7}

本文在不使用二维全局辅助网格与空间 Fourier 变换的约束下，构建并验证了二维平行平板 Rayleigh–Bénard 热对流的纯双 Chebyshev 自适应四叉树涡量–流函数求解器 `Tree-VS`。主要结论与选型边界如下：

1. **线性复杂度的纯四叉树不可压无滑移闭合**：借助三通道分解、“二维叶场 + 一维叶诱导 $z$ 分段”零均值配对、粗边主导分片 $C^1$ Hermite 旋度重构以及一维贴壁短时热双层势，`Tree-VS` 将单步推进归结为固定次数的黑盒热算子 `moi_fgt_forced` 与黑盒泊松算子 `MOI-FMM` 调用。引入周期条带核展开、同壁递归 ACA / 异壁 Woodbury 分裂右预条件及历史亏损热启动后，每步仅需 $2\text{--}4$ 次近壁稀疏泊松调用与 1 次全树泊松求值即可将固壁滑移压至 $10^{-14}\text{--}10^{-13}$，较未加速纯树实现提速 $4.4\text{--}8.5$ 倍（严格档最高 $10.2$ 倍），多羽流峰值内存降低 $29\%\text{--}59\%$。
2. **明确的方法适用分水岭**：
    - **低 $\mathrm{Ra}$ 全域光滑对流工况（$\mathrm{Ra} \lesssim 10^5$）**：流场无强局部梯度，具备双向坐标拉伸与五阶大步长 IMEX 推进的 `Base-MappedCheb-IMEX` 仅需一两千自由度即可达标，耗时比 `Tree-VS` 短 $1.4\text{--}3.1$ 倍，是该区间的首选方法。
    - **高 $\mathrm{Ra}$ 局部窄羽流、任意水平位置及多羽流动态工况（$\mathrm{Ra} \gtrsim 10^8$）**：传统全局或固定分片 Chebyshev 网格受限于张量积拓扑与固定聚密接缝，在面板腹地或多羽流并发时代价急剧上升；`Tree-VS` 完全不受羽流水平位置影响，在 6 个高 $\mathrm{Ra}$ 算例上比 `Base-MappedCheb-IMEX` 快 $2.5\text{--}35.5$ 倍（一般位置与多羽流算例快 $30.4\text{--}35.5$ 倍，内存低 $31.5\%\text{--}42.3\%$），比无拉伸双 Chebyshev 方法快 $16.3\text{--}196.2$ 倍，且深推至 $E_{\text{path}} \approx 1.1\times 10^{-5}$ 的耗时仍短于传统方法达到 $10^{-3}$ 的耗时。
3. **后续扩展方向**：本文建立的黑盒树热/泊松算子调用框架与一维贴壁分裂预条件机制，可直接向三维平行平板自适应八叉树（双分量涡量–矢量势通道配合二维固壁叶面板分层预条件）及局部多速率时间–空间自适应推进推广。

相关笔记　[求解流程简述](tree-vs-brief.md) · [算法推导与实现](tree-vs-notes.md)

<!-- zdd-lang:en -->

---

## Abstract {#en-abstract}

We develop and verify a pure double-Chebyshev adaptive quadtree vorticity–streamfunction solver (`Tree-VS`) for two-dimensional parallel-plate Rayleigh–Bénard thermal convection with horizontal periodicity and no-slip isothermal walls. Using real Chebyshev node discretizations in both spatial directions, the solver operates without any global two-dimensional auxiliary grid or spatial Fourier transform. Under identical compiler settings and unified trajectory error metrics, `Tree-VS` is benchmarked against single-domain spectral, uniform spectral-element, and rational-mapped implicit–explicit (IMEX) spectral solvers.

Solving incompressible no-slip thermal convection directly on a locally refined 2:1 balanced quadtree hinges on an asymmetry in the boundary conditions: both the temperature perturbation and the one-dimensional horizontally averaged shear flow satisfy known homogeneous Dirichlet wall conditions and advance directly through the forced channel heat operator `moi_fgt_forced`; only the two-dimensional zero-horizontal-mean fluctuating vorticity lacks prescribed wall data and must be closed implicitly via the tangential no-slip trace of the streamfunction. `Tree-VS` achieves $O(N_{\text{leaf}})$ per-step complexity through three components:

1. **Two incompressible quadtree adaptations**: (i) a paired representation combining an unmodified 2D leaf field with a 1D leaf-induced dyadic $z$-segmentation, providing floating-point-idempotent zero-mean projection and analytical 1D streamfunction integration without strip-splitting coarse leaves; and (ii) a coarse-edge-owned piecewise $C^1$ Hermite–Chebyshev ($\mathbb{Q}_7$) curl reconstruction that ensures pointwise divergence-free velocity inside every leaf and continuous normal flux across 2:1 hanging faces.
2. **One-dimensional wall-panel short-time thermal double-layer closure**: because wall vorticity generated within a single step $\Delta t$ diffuses inward only across the thin viscous layer $\sigma_h = \sqrt{4\mathrm{Pr}\,\Delta t}$, the unknown wall density is restricted to 1D wall-touching leaf panels and mapped to near-wall leaves via desingularized analytical quadrature tables, requiring zero 2D fast Gauss transform (FGT) calls.
3. **Real-space split right preconditioning and history-defect warm-started GMRES**: treating the channel Poisson solver `MOI-FMM` strictly as a black box, we combine a periodic-strip Poisson kernel expansion, recursive Adaptive Cross Approximation (ACA) on same-wall blocks, and low-rank Chebyshev–Woodbury coupling across opposing walls into a fast right preconditioner. With history-defect warm starting, each step requires only $2\text{--}4$ near-wall sparse Poisson calls and $1$ full-tree Poisson solve to drive tangential wall slip down to $10^{-14}\text{--}10^{-13}$.

Across 10 standard benchmark cases, low-$\mathrm{Ra}$ domain-filling smooth rolls remain fastest with the low-DOF rational-mapped spectral solver `Base-MappedCheb-IMEX`. By contrast, across all 6 localized narrow-plume and multi-plume benchmarks at $\mathrm{Ra} \in [1.28\times 10^8,\,3.2\times 10^8]$, `Tree-VS` is $2.5\text{--}35.5\times$ faster at the $E_{\text{path}} \le 10^{-3}$ threshold than `Base-MappedCheb-IMEX`, $16.3\text{--}196.2\times$ faster than unmapped double-Chebyshev baselines, and uses $31.5\%\text{--}42.3\%$ less peak memory on multi-plume flows. Pushing `Tree-VS` to $E_{\text{path}} \approx 1.1\times 10^{-5}$ still takes less wall-clock time than classical baselines require merely to reach $10^{-3}$.

---

## 1. Introduction {#en-sec-1}

At high Rayleigh numbers ($\mathrm{Ra}$), parallel-plate thermal convection spontaneously forms narrow thermal plumes inside thin boundary layers. When spatial discretization is restricted strictly to real Chebyshev polynomials in both horizontal and vertical directions (without horizontal Fourier expansions), classical tensor-product and fixed-panel grids face a severe position-sensitivity bottleneck. Single-domain Chebyshev–Gauss–Lobatto (CGL) grids cluster quadratically only at the periodic seam; fixed multidomain rational mappings cluster nodes at preset panel seams, but lose horizontal resolution whenever plumes drift into panel interiors or emerge at multiple staggered positions. Resolving such features on tensor-product grids forces global horizontal refinement across the entire channel.

Discretizing physical space directly on a dynamic 2:1 balanced quadtree concentrates degrees of freedom around active plume gradients and eliminates fixed-seam bias. However, solving the incompressible no-slip Oberbeck–Boussinesq system directly on a quadtree without any global 2D auxiliary grid requires resolving three coupled difficulties:

- **Horizontal averaging on non-strip-aligned trees**: channel vorticity–streamfunction formulations repeatedly extract horizontal means. At any height $z$, a locally refined quadtree contains deep fine leaves inside plumes alongside wide coarse leaves in the quiescent far field. Splitting coarse leaves to match the finest vertical level destroys 2D sparsity, whereas interpolating the piecewise mean profile back into a single coarse-leaf polynomial breaks projection idempotence.
- **Divergence-free velocity recovery across 2:1 hanging faces**: leafwise Poisson values differentiated independently produce mismatched tangential derivatives across 1-to-2 hanging interfaces, introducing normal mass-flux jumps.
- **Wall vorticity closure without prescribed Dirichlet data**: physical walls prescribe velocity no-slip rather than wall vorticity. Explicitly assembling the dense coupling matrix between wall unknowns and the global Poisson operator would demand thousands of elliptic solves per step.

Building on two existing $O(N_{\text{leaf}})$ black-box tree operators—the forced channel heat semigroup `moi_fgt_forced` and the periodic–Dirichlet channel Poisson solver `MOI-FMM`—we formulate the pure-quadtree solver `Tree-VS`. By decoupling the governing equations into temperature, horizontal-mean shear, and zero-mean fluctuating vorticity channels, and combining 1D leaf-induced segment pairing, coarse-edge piecewise $C^1$ curl reconstruction, and split-preconditioned 1D wall-panel thermal double-layer closure, `Tree-VS` achieves pointwise incompressibility and machine-precision no-slip in linear complexity.

---

## 2. Governing Equations, Three-Channel Decomposition, and Wall Closure {#en-sec-2}

### 2.1 Dimensionless Governing System and Three-Channel Reformulation {#en-sec-2-1}

Consider the dimensionless channel $D := [0,1)\times[0,1]$, periodic of period $1$ in $x$, bounded by a hot no-slip bottom wall $z=0$ ($T=1$) and a cold no-slip top wall $z=1$ ($T=0$). Scaling length by the plate gap, time by thermal diffusion, and temperature by the imposed wall difference, the velocity $\boldsymbol{u} = (u,w)^\top$, total temperature $T$, and total pressure $P_{\text{tot}}$ satisfy the Oberbeck–Boussinesq system:

<div id="en-eq-2-1" markdown="1">
$$
\begin{cases}
\partial_t \boldsymbol{u} + (\boldsymbol{u}\cdot\nabla)\boldsymbol{u} = \mathrm{Pr}\,\Delta\boldsymbol{u} - \nabla P_{\text{tot}} + \mathrm{Ra}\,\mathrm{Pr}\,T\,\boldsymbol{e}_z, \\[4pt]
\partial_t T + (\boldsymbol{u}\cdot\nabla)T = \Delta T, \qquad \nabla\cdot\boldsymbol{u} = \partial_x u + \partial_z w = 0,
\end{cases}
\tag{2.1}
$$
</div>

subject to $\boldsymbol{u}(x,0,t) = \boldsymbol{u}(x,1,t) = \boldsymbol{0}$, $T(x,0,t)=1$, and $T(x,1,t)=0$.

Subtracting the quiescent conductive profile $T_{\text{cond}}(z) = 1 - z$ and its hydrostatic pressure $P_{\text{cond}}(z) = \mathrm{Ra}\,\mathrm{Pr}(z - z^2/2)$ via

<div id="en-eq-2-2" markdown="1">
$$
T(x,z,t) = (1 - z) + \theta(x,z,t), \qquad
P_{\text{tot}}(x,z,t) = P_{\text{cond}}(z) + p(x,z,t),
\tag{2.2}
$$
</div>

converts all wall conditions on $(u, w, \theta)$ to homogeneous Dirichlet data $u = w = \theta = 0$ at $z\in\{0,1\}$.

Define the horizontal average $\mathcal{M}_x q(z) := \int_0^1 q(x,z)\,dx$ and zero-horizontal-mean projector $\mathcal{Q}_x := I - \mathcal{M}_x$. Incompressibility and wall impermeability imply $\bar{w} := \mathcal{M}_x w \equiv 0$. Letting $\zeta := \partial_x w - \partial_z u$ denote total scalar vorticity, we decompose the kinematics into zero-mean fluctuating vorticity $\omega$, fluctuating streamfunction $\psi$, and 1D horizontal-mean shear velocity $\bar{u}(z,t) := (\mathcal{M}_x u)(z,t)$:

<div id="en-eq-2-3" markdown="1">
$$
\begin{aligned}
\omega(x,z,t) &:= \mathcal{Q}_x\zeta = \partial_x w - \partial_z u + \partial_z\bar{u}(z,t), \qquad (\mathcal{M}_x\omega)(z,t) \equiv 0, \\[4pt]
-\Delta\psi &= \omega \quad \text{in } D, \qquad \psi(x,0,t) = \psi(x,1,t) = 0, \\[4pt]
u(x,z,t) &= \bar{u}(z,t) + \partial_z\psi(x,z,t), \qquad w(x,z,t) = -\partial_x\psi(x,z,t).
\end{aligned}
\tag{2.3}
$$
</div>

This transformation eliminates pressure from the evolution and recasts (2.1) into three coupled parabolic channels for $(\omega, \bar{u}, \theta)$:

<div id="en-eq-2-4" markdown="1">
$$
\begin{cases}
\partial_t\omega - \mathrm{Pr}\,\Delta\omega = S_\omega(\boldsymbol{u},\theta) := \mathcal{Q}_x\Big[\partial_z\nabla\cdot(\boldsymbol{u}u) - \partial_x\nabla\cdot(\boldsymbol{u}w) + \mathrm{Ra}\,\mathrm{Pr}\,\partial_x\theta\Big], \\[5pt]
\partial_t\bar{u} - \mathrm{Pr}\,\partial_{zz}\bar{u} = S_{\bar{u}}(\boldsymbol{u}) := -\partial_z\mathcal{M}_x(u w), \qquad \bar{u}(0,t) = \bar{u}(1,t) = 0, \\[5pt]
\partial_t\theta - \Delta\theta = S_\theta(\boldsymbol{u},\theta) := -\nabla\cdot(\boldsymbol{u}\theta) + w, \qquad \theta(x,0,t) = \theta(x,1,t) = 0.
\end{cases}
\tag{2.4}
$$
</div>

### 2.2 Tangential No-Slip Constraint and 1D Thermal Double-Layer Closure {#en-sec-2-2}

In (2.4), both $\bar{u}$ and $\theta$ carry known homogeneous Dirichlet wall conditions. Let $A := -\Delta_D$ denote the negative Laplacian on $D$ with horizontal periodicity and homogeneous Dirichlet wall data, $K := A^{-1} = (-\Delta_D)^{-1}$ its positive-definite Poisson inverse, and $H_d(s) := e^{-dsA}$ the homogeneous channel heat semigroup of diffusivity $d$. Over a time step $[t_n, t_{n+1}]$ of size $h := t_{n+1} - t_n$, temperature advances directly by Duhamel's formula:

<div id="en-eq-2-5" markdown="1">
$$
\theta(t_{n+1}) = H_1(h)\theta(t_n) + \int_0^h H_1(h-\tau)\,S_\theta(t_n+\tau)\,d\tau.
\tag{2.5}
$$
</div>

Only the fluctuating vorticity $\omega$ requires boundary closure. Rather than prescribing $\omega|_{z=0,1}$, the solid walls require the streamfunction to satisfy impermeability $\psi|_{z=0,1}=0$ (built into $\psi = K\omega$) together with the homogeneous Neumann trace enforcing tangential no-slip:

<div id="en-eq-2-6" markdown="1">
$$
\partial_z\psi(x,0,t) = 0, \qquad
\partial_z\psi(x,1,t) = 0 \qquad (\forall x\in[0,1)).
\tag{2.6}
$$
</div>

By parabolic potential theory, the end-of-step fluctuating vorticity decomposes uniquely into a homogeneous-wall volume forced component $\omega_{\text{vol}}^{n+1}$ plus a short-time thermal double-layer potential (Thermal DLP) $\mathcal{R}_h\boldsymbol{\mu}$ generated by unknown wall densities $\boldsymbol{\mu} = (\mu_{\text{bot}}, \mu_{\text{top}})^\top$:

<div id="en-eq-2-7" markdown="1">
$$
\begin{aligned}
\omega(x,z,t_{n+1}) &= \omega_{\text{vol}}^{n+1}(x,z) + (\mathcal{R}_h\boldsymbol{\mu})(x,z), \\[4pt]
\omega_{\text{vol}}^{n+1} &:= H_{\mathrm{Pr}}(h)\omega(t_n) + \int_0^h H_{\mathrm{Pr}}(h-\tau)\,S_\omega(t_n+\tau)\,d\tau, \\[4pt]
(\mathcal{R}_h\boldsymbol{\mu})(x,z) &:= \mathrm{Pr}\int_0^h \sum_{w\in\{\text{bot},\text{top}\}} \int_0^1 \frac{\partial \mathcal{G}_{\mathrm{Pr}}(x-y, z, z_w;\, h-\tau)}{\partial\nu_\eta}\,\mu_w(y,\tau)\,dy\,d\tau,
\end{aligned}
\tag{2.7}
$$
</div>

where $\mathcal{G}_{\mathrm{Pr}}$ is the homogeneous Dirichlet channel heat Green's function and $\partial/\partial\nu_\eta$ is the outward wall normal derivative. Defining the inward normal-derivative trace $\mathcal{C}\psi := (\partial_z\psi|_{z=0},\, -\partial_z\psi|_{z=1})^\top$, applying $\psi^{n+1} = K\omega^{n+1}$ to (2.7), and enforcing $\mathcal{C}\psi^{n+1} = \boldsymbol{0}$ yields the 1D boundary closure equation for $\boldsymbol{\mu}$:

<div id="en-eq-2-8" markdown="1">
$$
\big(\mathcal{C} K \mathcal{R}_h\big)\boldsymbol{\mu} = -\mathcal{C} K \omega_{\text{vol}}^{n+1}.
\tag{2.8}
$$
</div>

---

## 3. Quadtree Discretization and Incompressible Adaptations {#en-sec-3}

Spatial discretization is built directly on a dynamically maintained periodic 2:1 balanced quadtree $\mathcal{T}$ without any global 2D auxiliary grid (input grid parameters enforce `nx = nz = 0`). Each active leaf $b \in \mathcal{L}(\mathcal{T})$ (side length $h_b = 2^{-\ell_b}$, total leaf count $N_{\text{leaf}}$) carries $8\times 8$ Type-I Chebyshev root nodes spanning the bicubic-heptic space $\mathbb{Q}_7(\Omega_b)$. Quadratic convective terms are evaluated alias-free by prolongating leaf polynomials onto $16\times 16$ Chebyshev root grids; every 4 steps, leaves are refined and moment-preservingly coarsened based on the energy of the last two Chebyshev tail modes. Below, subscript $h$ denotes discrete counterparts of continuous operators on $\mathcal{T}$ (such as $K_h, R_h, C_h$).

On $\mathcal{T}$, `Tree-VS` invokes two $O(N_{\text{leaf}})$ fast tree solvers strictly as black boxes:

- **Forced channel heat operator `moi_fgt_forced`**: evaluates the homogeneous Dirichlet heat convolution $H_d(s)$ on $\mathcal{T}$ via odd cross-wall reflection, applies near-wall 1D $i^n\operatorname{erfc}$ analytical defect corrections for singular normal source curvature, and reuses cutoff-level workspaces whenever the tree topology is unchanged.
- **Channel Poisson solver `MOI-FMM` ($K_h$)**: projects leaf $\mathbb{Q}_7$ sources onto the 36-term total-degree-7 space $\mathbb{P}_7$ via local $64\times 64$ mass-orthogonal projection and solves $-\Delta\psi = f$ with horizontal periodicity and $\psi|_{z=0,1}=0$. Only two entry points are used: full-tree evaluation `moi_fmm_apply`, which returns $\psi_h$ on all leaves, and dual-masked sparse evaluation `moi_fmm_apply_sparse`, which aggregates multipoles solely from active source leaves and evaluates potentials solely on active target leaves.

Beyond standard scalar heat transport on a quadtree, the incompressible channel system (2.3)–(2.4) requires only two specialized adaptations.

### 3.1 Strip-Free Horizontal-Mean Pairing {#en-sec-3-1}

Evaluating $\mathcal{Q}_x[\cdots]$ in $S_\omega$ and $\mathcal{M}_x(uw)$ in $S_{\bar{u}}$ requires horizontal integration $\bar{F}(z) = \int_0^1 F_h(x,z)\,dx$. On a locally refined quadtree, narrow plumes contain deep fine leaves while the far field at the same height $z$ is covered by large coarse leaves. Splitting every coarse leaf across the channel width would destroy 2D locality, whereas interpolating the piecewise degree-7 profile $\bar{F}(z)$ back into a single degree-7 polynomial on an unsplit coarse leaf introduces truncation error and breaks projection idempotence.

To preserve both 2D sparsity and exact projection, we leave all 2D coarse leaves untouched and maintain a 1D leaf-induced dyadic $z$-segmentation: sorting and deduplicating all leaf vertical endpoints $\{z_{b,-}, z_{b,+}\}$ partitions $[0,1]$ into $N_{z,\text{seg}}$ non-overlapping finest dyadic subintervals $\{I_s\}_{s=1}^{N_{z,\text{seg}}}$, each carrying $8$ Type-I Chebyshev nodes. Across localized plume benchmarks, $N_{z,\text{seg}}$ is only $19\text{--}42$ even when $N_{\text{leaf}}$ reaches several thousand. Each 2D leaf integrates its horizontal mean exactly via 8-point Fejér quadrature and restricts the resulting degree-7 polynomial onto the covered subsegments $I_s$, forming $g_h := -\mathcal{M}_{x,h}^{\text{leaf}}F_h$.

Storing every zero-horizontal-mean field as the pair $(F_h, g_h)$—an unmodified 2D leaf field $F_h$ plus its 1D segment correction $g_h$—provides two direct benefits:

1. **Floating-point idempotence**: re-applying the zero-mean projector reads the same unmodified $F_h$ and reproduces the exact deterministic sum, yielding machine-zero idempotence defect in IEEE-754 double precision ($\le 4.16\times 10^{-17}$ across all 10 benchmarks).
2. **Analytical 1D streamfunction lift**: the 2D black-box `MOI-FMM` is called once on $F_h$ to obtain $\psi_{2\text{D},h} = K_h F_h$, while both the 1D Poisson correction $-b_h''(z) = g_h(z)$ ($b_h(0)=b_h(1)=0$) and the mean-flow streamfunction $\overline{\Psi}_h(z) = \int_0^z \bar{u}_h(\zeta)\,d\zeta$ are integrated analytically on $\{I_s\}$ via three-term Chebyshev antiderivative recurrence in under $0.05\text{ ms}$ per step.

### 3.2 Piecewise $C^1$ Hermite–Chebyshev Curl Reconstruction Across 2:1 Hanging Faces {#en-sec-3-2}

Given the composite streamfunction $\Psi_h = K_h F_h + b_h + \overline{\Psi}_h$, recovering velocity via $(u,w) = (\partial_z\Psi, -\partial_x\Psi)$ leaf-by-leaf would create mismatched tangential derivatives across 2:1 hanging faces $E = e_1 \cup e_2$ where one coarse leaf meets two fine leaves, causing normal velocity jumps $\boldsymbol{u}\cdot\boldsymbol{n} = -\partial_{\boldsymbol{\tau}}\Psi$.

We eliminate this jump without raising the local polynomial space $\mathbb{Q}_7$ through a local coarse-edge-owned piecewise $C^1$ Hermite stitch. Re-expressing the 64 degrees of freedom on each leaf in a Hermite–bubble basis—4 corner jets $(\Psi, \partial_x\Psi, \partial_z\Psi, \partial_{xz}\Psi)$, first four tangential and normal edge-bubble moments on each of the 4 edges, and 16 interior bubbles—we average vertex jets and conforming same-level edge moments across neighbors. On every 1-to-2 hanging face $E = e_1\cup e_2$, a single master degree-7 trace $\Psi_E \in \mathbb{P}_7(E)$ is fitted on the coarse edge and restricted exactly by dyadic subdivision ($\Psi_E|_{e_1}, \Psi_E|_{e_2}$) onto both fine half-edges; on the solid walls $z\in\{0,1\}$, streamfunction trace and normal-derivative moments are zeroed identically.

Because coarse and fine sides share the exact same continuously differentiable degree-7 streamfunction trace along every interface, differentiating the stitched streamfunction $\widetilde{\Psi}_{h,b} \in \mathbb{Q}_7(\Omega_b)$ locally via $\boldsymbol{u}_{h,b} = (\partial_z\widetilde{\Psi}_{h,b},\, -\partial_x\widetilde{\Psi}_{h,b})^\top$ simultaneously guarantees:

1. Pointwise algebraic incompressibility $\nabla\cdot\boldsymbol{u}_{h,b} = \partial_{xz}\widetilde{\Psi}_{h,b} - \partial_{zx}\widetilde{\Psi}_{h,b} \equiv 0$ at all quadrature points inside every leaf;
2. Continuous normal velocity across all conforming and 2:1 hanging faces (measured jump bound $\le 3.63\times 10^{-12}$ across all 10 cases);
3. Exact wall no-slip and impermeability $u_h|_{z=0,1} = w_h|_{z=0,1} = 0$.

---

## 4. 1D Wall No-Slip Closure, Split Preconditioning, and Step Pipeline {#en-sec-4}

### 4.1 Physical Locality and Fast Iterative Architecture {#en-sec-4-1}

Fast solution of the discrete wall closure system $A_h \boldsymbol{x}^{(n)} = \boldsymbol{b}^{(n)}$ ($A_h := C_h K_h R_h$) on an auxiliary-grid-free quadtree rests on two complementary properties of single-step vorticity evolution:

1. **Spatial locality of short-time viscous diffusion**: over a single step $h = \Delta t$, vorticity generated at the walls penetrates inward over the viscous length scale $\sigma_h := \sqrt{4\mathrm{Pr}\,h}$. Beyond distance $6.8\,\sigma_h$, the Gaussian heat kernel decays below $e^{-6.8^2} < 10^{-20}$ (machine zero). Unknown densities therefore live exclusively on 1D wall-touching leaf panels, and the discrete thermal double-layer operator $R_h$ deposits nonzero vorticity only into near-wall leaves within $6.8\,\sigma_h$ via 1D analytical lookup tables, requiring zero 2D FGT calls.
2. **Division of labor between sparse exact matvecs and real-space preconditioning**: because $K_h$ is globally coupled, assembling $A_h$ column-by-column would cost thousands of FMM solves per step. Under matrix-free GMRES, every matvec $A_h\boldsymbol{z} = C_h K_h(R_h\boldsymbol{z})$ has sources restricted to the $6.8\,\sigma_h$ strip and reads normal-derivative traces $C_h$ solely on wall-touching leaves, allowing `moi_fmm_apply_sparse` to skip all interior leaves. Meanwhile, exploiting the analytical periodic-strip Poisson Green's function yields an FMM-free real-space approximate inverse $P_h^{-1} \approx A_h^{-1}$ as a right preconditioner (rebuilt only on remeshing steps), which paired with history-defect warm starting converges GMRES in $0\text{--}2$ iterations.

Figure 1 summarizes the single-step three-channel pipeline and spatial coupling geometry on $\mathcal{T}$.

![Figure 1: Single-step three-channel pipeline and quadtree spatial coupling geometry in Tree-VS](../../../assets/tree-vs/figures/fig01_workflow_en.svg){width="9800" height="4440"}

### 4.2 Orthonormal 1D Wall-Panel Basis and Desingularized Thermal DLP $R_h$ {#en-sec-4-2}

Extracting the $N_{\text{bot}}$ leaves touching $z=0$ and $N_{\text{top}}$ leaves touching $z=1$, ordered by increasing $x$, defines $N_{\text{wall}} = N_{\text{bot}} + N_{\text{top}}$ 1D wall panels that directly reuse each leaf's $8$ horizontal Chebyshev root nodes.

Because $\mathcal{M}_x\omega \equiv 0$ at every height, constant densities on the bottom and top walls lie in the nullspace of the trace operator. We orthonormalize the 8-node physical mass matrix on each panel via Cholesky factorization and apply two Householder reflections to remove the per-wall constant directions, yielding $N_{\text{dof,wall}} = 8N_{\text{wall}} - 2$ orthonormal unknowns. Evaluating the inward normal derivative of $\psi_h$ on wall leaves and projecting onto this orthonormal basis defines the matrix-free trace operator $C_h$.

Flows started from rest exhibit $\mu \propto \sqrt{t}$ startup wall vorticity growth, while near-wall targets ($\Delta z := |z-z_w| \ll \sigma_h$) encounter a sharp $(h-\tau)^{-3/2}\exp(-\Delta z^2/[4\mathrm{Pr}(h-\tau)])$ kernel spike in (2.7). Both singularities are removed analytically:

1. **Four-term temporal shape basis**: introducing $\{\sqrt{\tau},\, 1-\tau,\, \tau,\, \tau(1-\tau)\}$ over each step absorbs historical square-root and curvature terms into the known right-hand side, leaving a single linear end-of-step unknown.
2. **Hyperbolic shared-width substitution**: setting $a := \Delta z/\sigma_h$ and substituting $\eta := \Delta z/\sqrt{4\mathrm{Pr}(h-\tau)} = a\cosh t$ ($t \ge 0$) eliminates both the exponential spike and endpoint singularity while mapping the 1D horizontal Gaussian spread to $\rho(t) = \sigma_h/\cosh t$, independent of target height $\Delta z$. All 8 vertical nodes inside a near-wall leaf thus share a single batch of horizontal `erfc`–Chebyshev recurrence moments; hashing interactions by the relative dyadic quadruple $(\Delta x, \Delta z, h_b, w_\alpha)$ reduces both table setup and per-step evaluation of $R_h$ to milliseconds.

### 4.3 Real-Space Split Right Preconditioner and History-Defect Warm-Started GMRES {#en-sec-4-3}

To solve $A_h \boldsymbol{x}^{(n)} = \boldsymbol{b}^{(n)}$ ($\boldsymbol{b}^{(n)} = -C_h K_h \omega_{\text{known},h}^{n+1}$), the exact residual operator $A_h$ is separated strictly from the real-space right preconditioner $P_h \approx A_h$:

- **Periodic-strip kernel polynomial expansion**: the inward wall-normal derivative of $K = (-\Delta_D)^{-1}$ equals the analytical periodic-strip Poisson boundary kernel $K_{\text{strip}}(d,\eta)$ on $[0,1)\times[0,1]$. Isolating its primary singular term $P(\eta) = \frac{1}{2}\sinh(2\pi\eta)/(\sinh^2(\pi\eta) + \sin^2(\pi d))$ leaves a shifted cross-wall image series that converges geometrically in $D = \sin^2(\pi d)$ with ratio $\le 1/\sinh^2(\pi) < 0.0075$, reaching double precision at degree 7 without inner-loop hyperbolic calls. Well-separated same-wall panel pairs (gap $> 2\times$ source radius) are evaluated via $6\text{--}28$-term complex cotangent harmonic moments in a single matrix product, while near-field blocks are hashed by dyadic geometry.
- **Same-wall recursive ACA and cross-wall Woodbury split inverse**: in multi-plume regimes where $N_{\text{dof,wall}}$ reaches $1\,000\text{--}5\,500$, dense LU factorization becomes costly. Because opposing walls are separated by unit channel height ($\Delta z \approx 1$), the smooth cross-wall blocks are compressed onto $\sim 24$ real-space Chebyshev nodes via barycentric interpolation as a low-rank Woodbury update, while each wall's diagonal block is factored by recursive Adaptive Cross Approximation (ACA) (compressing off-diagonal blocks larger than $176$ at tolerance $5\times 10^{-11}$ with rank cap $64$). Since $P_h$ acts solely as a right preconditioner while GMRES evaluates the unapproximated operator $C_h K_h R_h\boldsymbol{z}$, low-rank and far-field approximations inside $P_h$ do not alter the converged physical solution.
- **History-defect warm start**: exploiting temporal continuity of wall vorticity, right-preconditioned GMRES starts from

<div id="en-eq-4-1" markdown="1">
$$
\boldsymbol{x}_0^{(n)} := P_n^{-1}\boldsymbol{b}^{(n)} + \Pi_{n\leftarrow n-1}\Big(\boldsymbol{x}^{(n-1)} - P_{n-1}^{-1}\boldsymbol{b}^{(n-1)}\Big),
\tag{4.1}
$$
</div>

where the second term transfers the previous step's operator defect (interpolated onto new panels via $\Pi_{n\leftarrow n-1}$ with per-wall constants removed after remeshing). Warm starting drops the initial sparse residual directly to $10^{-8}\text{--}2\times 10^{-5}$, requiring only $k \in \{0,1,2\}$ sparse GMRES iterations to reach the $2\times 10^{-13}\|\boldsymbol{b}^{(n)}\|_2$ stopping threshold. Counting $1$ wall-target sparse call for $\boldsymbol{b}^{(n)}$ and $1$ dual-masked sparse call for the initial residual, each wall closure uses $(2+k)$ sparse `MOI-FMM` calls plus $1$ full-tree `MOI-FMM` solve at step end.

Figure 2 shows the solved top and bottom wall vorticity profiles and adaptive 1D panels on `staggered_triple`, the near-wall sparse leaf filtering ratios across four plume cases, and the warm-started GMRES iteration counts. Wall panels refine automatically to $h_{\min}=2^{-9}$ at plume roots to capture sharp bipolar vorticity peaks, dual-masked sparse calls skip roughly half of all active leaves, and GMRES never exceeds $2$ iterations.

![Figure 2: Measured 1D wall-panel no-slip closure mechanics: wall vorticity profiles, near-wall leaf sparsity, and warm-started GMRES iteration distribution](../../../assets/tree-vs/figures/fig02_wall_closure_mechanics_en.svg){width="8064" height="3880"}

### 4.4 Single-Step Time-Marching Pipeline and Complexity Ledger {#en-sec-4-4}

Time integration uses a locally fourth-order, globally third-order two-node left Gauss–Radau exponential quadrature ($\tau_1 = 0,\ \tau_2 = \frac{2}{3}$, weights $w_1 = \frac{1}{4},\ w_2 = \frac{3}{4}$, positive diffusive lags $s_1 = h,\ s_2 = \frac{h}{3}$). Merging the initial state and left-endpoint source yields

<div id="en-eq-4-2" markdown="1">
$$
q^{n+1} = H_d(h)\!\left(q^n + \frac{h}{4}g(t_n)\right) + \frac{3h}{4}\,H_d\!\left(\frac{h}{3}\right)g\!\left(t_n + \frac{2}{3}h\right).
\tag{4.2}
$$
</div>

Across thin high-$\mathrm{Ra}$ thermal layers, three-level backward extrapolation of the large buoyancy torque $+\mathrm{Ra}\,\mathrm{Pr}\,\partial_x\theta$ (whose leading weight is $\frac{20}{9}$) would cause slope overshoot. Accordingly, three-level Lagrange extrapolation is applied only to quadratic advection, whereas $\theta_h^{n+2/3}$ at $\tau_2 = \frac{2}{3}$ is evaluated directly by a substep Duhamel semigroup call over $[t_n, t_n + \frac{2}{3}h]$ prior to horizontal differentiation (with one in-step Picard correction on startup steps $n=1,2$).

Each time step $[t_n, t_{n+1}]$ executes in five sequential stages:

1. **Left-endpoint heat propagation**: invoke `moi_fgt_forced` $3$ times for lag-$h$ temperature propagation, lag-$h$ vorticity propagation, and lag-$\frac{2}{3}h$ substep temperature free decay.
2. **End-of-step temperature and substep buoyancy**: extrapolate thermal advection to $\tau_2=\frac{2}{3}$, invoke lag-$\frac{h}{3}$ `moi_fgt_forced` $2$ times to form $\theta_h^{n+1}$ and $\theta_h^{n+2/3}$, and differentiate horizontally to obtain $+\mathrm{Ra}\,\mathrm{Pr}\,\partial_x\theta_h^{n+2/3}$.
3. **Homogeneous volume vorticity and 1D mean shear**: invoke $1$ lag-$\frac{h}{3}$ viscous `moi_fgt_forced` call for $\omega_{\text{vol},h}^{n+1}$, and advance $\bar{u}_h^{n+1}$ on the 1D induced segments $\{I_s\}$.
4. **1D wall-panel no-slip closure**: add historical double-layer terms to form $\omega_{\text{known},h}^{n+1}$, perform $(2+k)$ ($k \in \{0,1,2\}$) sparse `MOI-FMM` calls in warm-started split-preconditioned GMRES for $\boldsymbol{\mu}^{n+1}$, assemble $\omega_h^{n+1}$, and execute $1$ full-tree `MOI-FMM` solve for $\psi_{2\text{D},h}^{n+1}$ while certifying wall slip.
5. **Piecewise $C^1$ velocity recovery and dynamic remeshing**: add the 1D lifts $b_h + \overline{\Psi}_h$, reconstruct divergence-free velocity $\boldsymbol{u}_h^{n+1}$ via coarse-edge piecewise $C^1$ Hermite curl, and update $16\times 16$ dealiased convective sources; every 4 steps, check tail-mode energies and rebuild operator workspaces and the split wall preconditioner only when leaf splits or merges occur.

**Table 4.1** Per-step core operator call counts, active spatial supports, asymptotic complexity, and source modules of `Tree-VS`

| Stage | Core Operator Calls | Active Spatial Support | Step Cost | Source Modules |
| :--- | :--- | :--- | :---: | :--- |
| Temperature, substep buoyancy & volume $\omega$ | `moi_fgt_forced` $\times\ 6$ (4 thermal, 2 viscous) | All active leaves $N_{\text{leaf}}$ | $O(N_{\text{leaf}})$ | `rb_vs_heat.f90`, `rb_compact_heat.f90` |
| Wall RHS & warm-started GMRES | Sparse `MOI-FMM` $\times\ (2 + k)$ ($k\le 2$) | $6.8\sigma_h$ strip $\to$ wall leaves $N_{\text{wall}}$ | $O(N_{\text{leaf}})$ | `rb_vs_wall.f90`, `rb_fast_blocks.f90`, `rb_hierarchical.f90` |
| Global streamfunction & slip check | Full-tree `MOI-FMM` $\times\ 1$ | All active leaves $N_{\text{leaf}}$ | $O(N_{\text{leaf}})$ | `rb_vs_wall.f90`, `rb_wall_panels.f90` |
| Zero-mean pairing, $C^1$ curl & dealiasing | 1D segments + $C^1$ curl + $16\times 16$ quadrature | Leaves $N_{\text{leaf}}$ & segments $N_{z,\text{seg}}$ | $O(N_{\text{leaf}})$ | `rb_profiles.f90`, `rb_compatible.f90`, `rb_vs_transport.f90` |

Because refinement indicators, leaf Chebyshev nodes, and periodic-strip kernels carry no preferred horizontal origin, this pipeline is strictly covariant under dyadic shifts and maintains uniformly bounded leaf counts, accuracy, and runtime under arbitrary non-dyadic horizontal translations.

---

## 5. Baseline Solvers and Benchmark Protocol {#en-sec-5}

### 5.1 Three Pure Double-Chebyshev Baseline Solvers {#en-sec-5-1}

All four solvers are implemented in single-threaded Fortran 2018, compiled with identical flags (`-O3 -ffp-contract=off -std=f2018`), and restricted strictly to real Chebyshev discretizations in both $x$ and $z$ (zero spatial Fourier transforms). Three classical baselines represent global, uniform multidomain, and stretched multidomain topologies (Table 5.1):

1. **`Base-SingleCheb` (Single-domain coupled double-CGL spectral solver)**: discretizes $D$ on one $N_x \times N_z$ Chebyshev–Gauss–Lobatto grid using real periodic singular-value-paired horizontal modes and a second-order Crank–Nicolson / Adams–Bashforth (CN–AB2) pressure Schur complement. It avoids subdomain interfaces, but horizontal nodes cluster as $O(N_x^{-2})$ only at the periodic seam $x\in\{0,1\}$ and coarsen to $O(N_x^{-1})$ across $x\in(0.15, 0.85)$.
2. **`Base-UniformCheb` (Uniform dyadic multidomain divergence-free spectral-element solver)**: partitions $D$ into $2^\ell \times 2^\ell$ equal CGL panels and advances in a piecewise $C^1$ antiderivative divergence-free Galerkin basis via the 8-stage 5th-order `ARK548L2SA` IMEX scheme. It is position-uniform and pointwise divergence-free, measuring the cost of non-adaptive uniform refinement.
3. **`Base-MappedCheb-IMEX` (Two-panel rational-mapped Woodbury IMEX spectral solver)**: a high-performance spectral baseline tailored for boundary layers and localized plumes. Splitting $x$ into $[0,0.5]\cup[0.5,1]$ with bidirectional rational coordinate stretching $(b_x, b_z)$ in an exact modal divergence-free basis, it exploits the low-rank vertical second-derivative structure via rank-$\le 6$ Woodbury solves to couple viscosity, thermal diffusion, no-slip, and linear buoyancy implicitly in $O(6M_x M_z)$ work. It clusters densely at $x\in\{0, 0.5, 1\}$ but loses horizontal clustering inside half-panel interiors or multi-plume configurations.

**Table 5.1** Comparison of spatial topologies, incompressibility mechanisms, and horizontal position sensitivity across the four solvers

| Solver | Spatial Mesh Topology | Incompressibility & No-Slip Mechanism | Time Integrator | Step Complexity | Horizontal Position Sensitivity |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`Tree-VS`** | Dynamic 2:1 local quadtree + 1D wall panels | Zero-mean pairing + `MOI-FMM` + split-precond. Thermal DLP + $C^1$ curl | 2-node left Radau semigroup + substep buoyancy (3rd order) | $O(N_{\text{leaf}})$ | Position-invariant (tracks local gradients) |
| **`Base-SingleCheb`** | Single global $N_x\times N_z$ double CGL grid | Periodic paired-mode pressure Schur complement | 2nd-order CN–AB2 | $O(N_x^2 N_z + N_x N_z^2)$ | Strongly sensitive (clusters at $x=0,1$) |
| **`Base-UniformCheb`** | Uniform $2^\ell\times 2^\ell$ equal CGL panels | Piecewise $C^1$ antiderivative div-free Galerkin basis | 5th-order `ARK548L2SA` | $O(M_x^2 M_z + M_x M_z^2)$ | Position-uniform (refines globally) |
| **`Base-MappedCheb-IMEX`** | Two half-period rational-stretched CGL panels | Mapped div-free basis + rank-$\le 6$ Woodbury implicit coupling | 5th-order `ARK548L2SA` | $O(M_x Q_x M_z + M_x M_z Q_z)$ | Seam-sensitive (clusters at $x=0, 0.5, 1$) |

### 5.2 Benchmark Case Suite and Evaluation Metrics {#en-sec-5-2}

All test cases start from rest ($\boldsymbol{u}_0 = \boldsymbol{0}$) and fall into two physical groups: 4 low-$\mathrm{Ra}$ domain-filling smooth flows and 6 high-$\mathrm{Ra}$ localized narrow-plume / multiscale benchmarks (plus 2 non-dyadic translation points), summarized in Table 5.2. All executables read purely numerical input files without case-name branches or hardcoded masks.

**Table 5.2** Physical parameters and initial temperature perturbation profiles of the 10 standard benchmarks and 2 non-dyadic shifts

| Regime Group | Case ID | $\mathrm{Ra}$ | $\mathrm{Pr}$ | Horizon $T$ | Initial Temperature Perturbation $\theta_0(x,z)$ | Primary Test Target |
| :--- | :--- | :---: | :---: | :---: | :--- | :--- |
| **Group I**<br>Low-$\mathrm{Ra}$ Smooth | `hydro` | $5\times 10^3$ | $0.7$ | $6\times 10^{-3}$ | Horizontally uniform stratification $0.02\sin(\pi z)$ | Hydrostatic balance & zero parasitic flow |
| | `center` | $5\times 10^3$ | $0.7$ | $6\times 10^{-3}$ | Centered Gaussian hot spot at $(0.5, 0.5)$, half-width $\sigma=0.055$ | Smooth coupled baseline & convergence order |
| | `pair` | $5\times 10^3$ | $0.7$ | $6\times 10^{-3}$ | Hot spot $(0.3, 0.4)$ & cold spot $(0.7, 0.6)$ ($\sigma=0.055$) | Asymmetric dipole interaction |
| | `roll` | $2.5\times 10^4$ | $1.0$ | $6\times 10^{-2}$ | Single-mode roll evolving to $Re\approx 35.42,\ Nu_{\text{bot}}\approx 4.034$ | Domain-filling roll & nonlinear overshoot |
| **Group II**<br>High-$\mathrm{Ra}$ Plumes | `focus` | $1.28\times 10^8$ | $1.2$ | $10^{-5}$ | Bottom narrow hot plume at $(0.999, 0.007)$, $\sigma=0.003$ | Periodic boundary seam $x\approx 1$ |
| | `focus_moved` | $1.28\times 10^8$ | $1.2$ | $10^{-5}$ | Bottom narrow hot plume at $(0.499, 0.007)$, $\sigma=0.003$ | Two-panel mid-seam $x\approx 0.5$ |
| | `focus_quarter` | $1.28\times 10^8$ | $1.2$ | $10^{-5}$ | Bottom narrow hot plume at $(0.250, 0.007)$, $\sigma=0.003$ | Half-period panel interior (quarter point) |
| | `shift_0371` / `0137` | $1.28\times 10^8$ | $1.2$ | $10^{-5}$ | Same plume shifted to $x_0 = 0.371$ and $x_0 = 0.137$ (Sec. 6.3) | Non-dyadic panel-interior shift invariance |
| | `dual_plume` | $1.28\times 10^8$ | $1.2$ | $10^{-5}$ | Bottom hot $(0.25, 0.007)$ + top cold $(0.73, 0.993)$ ($\sigma=0.003$) | Concurrent opposing-wall plumes |
| | `staggered_triple` | $2.0\times 10^8$ | $1.0$ | $10^{-5}$ | Bottom hot $(0.18, 0.007), (0.82, 0.007)$ + top cold $(0.63, 0.993)$ ($\sigma=0.0024$) | Three staggered ultra-narrow plumes |
| | `plume_ascend` | $3.2\times 10^8$ | $1.0$ | $6\times 10^{-5}$ | Strong hot plume at $(0.31, 0.012)$ (peak $+0.32,\ \sigma=0.0035$, $Re\to 5.35$) | Mushroom-cap ascent & dynamic split/merge |

Evaluation metrics follow three uniform rules:

- **Independent reference truth**: generated offline via a high-order multidomain Chebyshev clamped streamfunction–temperature eigendecomposition integrated with fourth-order ETDRK4. Dual spatial and temporal self-convergence certificates confirm reference errors strictly below $1.9\times 10^{-10}$, nearly seven orders of magnitude tighter than the benchmark threshold.
- **Full-path relative error**: at $6$ equally spaced checkpoints $t_m = mT/6$ ($m=1,\dots,6$), relative $L^2(D)$ velocity and temperature errors $e_{\boldsymbol{u}}(t_m),\ e_\theta(t_m)$ are integrated by composite Clenshaw–Curtis quadrature (`hydro` uses absolute velocity $L^2$ norm since $\boldsymbol{u}_* \equiv \boldsymbol{0}$). Full-path error is $E_{\text{path}} := \max_{1\le m\le 6}\max\{e_{\boldsymbol{u}}(t_m), e_\theta(t_m)\}$, end-of-step error is $E_{\text{final}} := \max\{e_{\boldsymbol{u}}(T), e_\theta(T)\}$, and the uniform feasibility threshold is $E_{\text{path}} \le 10^{-3}$.
- **Clean wall-clock runtime and peak memory**: each configuration executes 1 diagnostic observation pass plus 3 I/O-free timing processes. Reported runtime is the median of three internal 64-bit wall-clock measurements, and peak memory is the maximum OS working-set peak (`PeakWorkingSetSize`) across the three timing processes.

---

## 6. Numerical Experiments and Results {#en-sec-6}

### 6.1 Four-Stage Progressive Ablation and Per-Step Remeshing Amortization {#en-sec-6-1}

Before comparing across different solvers, we fix the quadtree meshes and time steps to isolate the individual contributions of the Chapter 4 acceleration mechanisms in activation order:

- **Stage 1 (Baseline)**: no FGT workspace cache, full-tree legacy Poisson wrapper per GMRES step, cold-started 3-step GMRES, and dense wall matrix assembly with dense LU factorization;
- **Stage 2 (+ FGT workspace cache)**: new full-tree Poisson operator plus persistent cutoff-level FGT workspace caching across fixed-topology steps;
- **Stage 3 (+ Sparse Poisson & warm start)**: dual-masked near-wall `moi_fmm_apply_sparse` for wall closure together with the history-defect warm start (4.1);
- **Stage 4 (Final `Tree-VS`)**: 7th-order periodic-strip kernel expansion, same-wall recursive ACA / cross-wall Woodbury split preconditioning, and buffer reuse.

Figure 3 shows the module runtime waterfall across the four stages alongside peak memory reduction at both standard ($E_{\text{path}}\le 10^{-3}$) and strict ($E_{\text{path}}\le 2.5\times 10^{-4}$) accuracy tiers. Figure 4 dissects per-step runtime pulses across all 55 steps of `plume_ascend` and the four internal subphases of `wall_setup`.

![Figure 3: Four-stage progressive ablation of Tree-VS (Stage 1 → 2 → 3 → 4): per-module runtime breakdown and standard/strict-tier peak memory drop](../../../assets/tree-vs/figures/fig03_ablation_stages_en.svg){width="8208" height="3896"}

![Figure 4: Per-step module runtime pulses across all 55 steps of plume_ascend and four-subphase wall_setup compression](../../../assets/tree-vs/figures/fig04_step_amortization_en.svg){width="8064" height="3432"}

Figures 3 and 4 trace how successive computational bottlenecks shift and are eliminated:

1. **Sequential bottleneck removal with 13-digit trajectory invariance**: on `staggered_triple` ($N_{\text{dof,wall}} = 1\,526$), Stage 2's FGT cache cuts runtime from $7.32\text{ s}$ to $4.49\text{ s}$; Stage 3's sparse Poisson interface and warm start shrink Poisson time to $0.28\text{ s}$, leaving dense `wall_setup` ($2.79\text{ s}$, $>68\%$ of Stage 3 time) as the primary bottleneck; Stage 4's strip-kernel expansion and split ACA/Woodbury factorization compress `wall_setup` by $23.0\times$ down to $0.12\text{ s}$, bringing total runtime to $0.86\text{ s}$ ($8.47\times$ cumulative speedup). Because all low-rank and far-field approximations reside strictly inside the right preconditioner $P_h$, all four stages agree to 13 significant digits in $E_{\text{path}}$, final $Re$, and wall $Nu$.
2. **Suppression of remeshing setup spikes**: in Stage 1 (Fig. 4a1), every one of the 14 dynamic remeshing steps on `plume_ascend` incurs an $\approx 427\text{ ms}$ dense-LU spike (total step peak $740\text{ ms}$). In Stage 4 (Fig. 4a2), routine steps take $16\text{--}32\text{ ms}$ and full remeshing steps—including cross-tree projection and preconditioner rebuild—take only $53\text{--}76\text{ ms}$ (with matrix assembly and factorization compressed over $15\times$).
3. **$29\%\text{--}59\%$ peak working-set memory drop**: replacing full-wall dense LU factors cuts standard-tier multi-plume peak memory by $41\%\text{--}58\%$; at the strict $E_{\text{path}} \le 2.5\times 10^{-4}$ tier, peak memory on `dual_plume` and `staggered_triple` drops from $118.3\text{ MiB}$ and $137.8\text{ MiB}$ to $53.7\text{ MiB}$ and $56.3\text{ MiB}$, accompanied by $8.88\times$ and $10.20\times$ overall speedups.

---

### 6.2 2D Flow Structures and the 10-Case Runtime & Memory Watershed {#en-sec-6-2}

Figure 5 displays the $t=T$ temperature perturbation $\theta(x,z)$, 2:1 quadtree mesh, zero-mean vorticity $\omega(x,z)$, stitched piecewise $C^1$ streamfunction contours $\widetilde{\Psi}_h(x,z)$, and vertically aligned 1D induced segments $\{I_s\}$ on three representative cases: low-$\mathrm{Ra}$ global `roll` (64 leaves), opposing-wall `dual_plume` (466 leaves), and three-plume `staggered_triple` (718 leaves).

![Figure 5: End-of-step 2D flow fields, adaptive 2:1 quadtree meshes, and aligned 1D leaf-induced z-segment mean profiles on representative benchmarks](../../../assets/tree-vs/figures/fig05_flow_fields_quadtree_en.svg){width="8208" height="7272"}

Figure 5 highlights three spatial discretization features. First, in `dual_plume` and `staggered_triple`, over $95\%$ of the quiescent channel interior remains covered by `level 3` coarse boxes while `level 9` ($h = 2^{-9} \approx 1.95\times 10^{-3}$) fine leaves track thin thermal fronts and near-wall shear-vorticity dipoles. Second, after coarse-edge piecewise $C^1$ Hermite stitching, streamfunction contours cross 1-to-2 hanging faces smoothly without slope kinks or flux jumps. Third, the green left-axis ticks in Fig. 5c show that even with $466\text{--}718$ active 2D leaves, just $30$ induced 1D segments $\{I_s\}$ capture $\bar{\theta}(z)$ and the net asymmetric mean shear $\bar{u}(z)$ without splitting coarse leaves.

At the unified $E_{\text{path}} \le 10^{-3}$ threshold, all four solvers pass all 10 standard cases (40/40 certified; max observed error $9.12\times 10^{-4}$). Figures 6 and 7 together with Table 6.1 summarize the 3-replicate timings, speedups, peak memory footprints, and low/high-$\mathrm{Ra}$ Pareto frontiers.

![Figure 6: Ten-case feasible runtime benchmark (E_path ≤ 10⁻³) and low/high-Ra solver performance watershed](../../../assets/tree-vs/figures/fig06_benchmark_watershed_en.svg){width="8064" height="3896"}

![Figure 7: Cross-solver peak memory comparison and low/high-Ra error–time and error–memory Pareto frontiers](../../../assets/tree-vs/figures/fig07_memory_pareto_en.svg){width="8208" height="4308"}

**Table 6.1** Certified 10-case median wall-clock runtimes (s) and peak working-set memory footprints (MiB) at $E_{\text{path}} \le 10^{-3}$

| Case | $\mathrm{Ra}$ | `Tree-VS` (s) | `Mapped` (s) | `Uniform` (s) | `Single` (s) | `Tree` (MiB) | `Map` (MiB) | `Uni` (MiB) | `Sin` (MiB) | `Tree-VS` vs Fastest Classical Baseline |
| :--- | :---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | :--- |
| `hydro` | $5\times 10^3$ | **0.0087** | 0.0234 | 0.0107 | 0.0193 | 10.0 | 6.1 | **5.9** | 7.3 | **$1.24\times$ faster** ($Re\equiv 0$ preserved) |
| `center` | $5\times 10^3$ | 0.0734 | **0.0515** | 0.0742 | 0.2990 | 15.1 | **6.7** | 7.2 | 15.4 | $1.43\times$ slower (on par with `Uniform`) |
| `pair` | $5\times 10^3$ | 0.1580 | **0.0541** | 0.0745 | 0.2824 | 24.2 | **6.7** | 7.2 | 15.5 | $2.92\times$ slower ($1.79\times$ faster than `Single`) |
| `roll` | $2.5\times 10^4$ | 0.7250 | **0.2348** | 0.7789 | 0.6708 | 13.1 | **6.6** | 7.0 | 10.8 | $3.09\times$ slower (64 coarse leaves suffice) |
| `focus` | $1.28\times 10^8$ | **0.2936** | 0.7484 | 11.7443 | 4.7777 | 29.9 | **13.5** | 144.3 | 175.1 | **$2.55\times$ faster** ($16.3\times$ vs `Single`) |
| `focus_moved` | $1.28\times 10^8$ | **0.2899** | 0.7191 | 11.5110 | 56.8811 | 29.9 | **13.5** | 144.3 | 737.0 | **$2.48\times$ faster** ($196.2\times$ vs `Single`) |
| `focus_quarter` | $1.28\times 10^8$ | **0.2890** | 8.9708 | 11.5546 | 33.8938 | **30.0** | 43.8 | 144.3 | 638.1 | **$31.04\times$ faster** ($31.5\%$ less memory) |
| `dual_plume` | $1.28\times 10^8$ | **0.5460** | 19.3767 | 30.2134 | 41.0504 | **38.5** | 66.7 | 220.4 | 706.2 | **$35.49\times$ faster** ($42.3\%$ less memory) |
| `staggered_triple` | $2.0\times 10^8$ | **0.8638** | 26.2645 | 87.5532 | 82.3689 | **47.0** | 80.6 | 351.8 | 1125.6 | **$30.41\times$ faster** ($41.7\%$ less memory) |
| `plume_ascend` | $3.2\times 10^8$ | **1.9975** | 9.9951 | 112.5437 | 43.4600 | 39.6 | **32.9** | 339.3 | 499.4 | **$5.00\times$ faster** ($56.3\times$ vs `Uniform`) |

Runtime and memory measurements establish a clear physical watershed between the two flow regimes:

- **Low-$\mathrm{Ra}$ domain-filling smooth regime (first 4 cases & Fig. 7-b1)**: when smooth channel-wide convection cells dominate, local deep refinement is unnecessary. `Base-MappedCheb-IMEX` reaches $10^{-3}$ with $1\,200\text{--}2\,300$ modal DOFs and $6\text{--}7\text{ MiB}$ RAM, running $1.4\text{--}3.1\times$ faster than `Tree-VS` (aside from quiescent `hydro`, which requires zero GMRES iterations). Here fixed tree-scheduling overhead outweighs small dense matrix products, favoring rational-mapped spectral methods.
- **High-$\mathrm{Ra}$ localized narrow-plume and multi-plume regime (last 6 cases & Fig. 7-b2–b4)**: for $\mathrm{Ra} \ge 1.28\times 10^8$, `Tree-VS` achieves the shortest runtime on every benchmark. Even when a single plume sits directly on mapped panel seams (`focus`, `focus_moved`), `Tree-VS` runs $\approx 2.5\times$ faster than `Base-MappedCheb-IMEX`; once plumes occupy panel interiors or emerge concurrently (`focus_quarter`, `dual_plume`, `staggered_triple`), `Tree-VS` runs $30.4\text{--}35.5\times$ faster while using $31.5\%\text{--}42.3\%$ less peak memory. Unstretched `Base-UniformCheb` and `Base-SingleCheb` take tens to over a hundred seconds and consume $144\text{--}352\text{ MiB}$ and $499\text{--}1\,126\text{ MiB}$, respectively. As Fig. 7-b2–b4 shows, even when `Tree-VS` is pushed nearly two orders of magnitude deeper to $1.1\times 10^{-5}$, its memory footprint remains well below the $10^{-3}$ memory cost of unstretched classical methods.

---

### 6.3 Five-Position Physical-Coordinate Translation Sweep {#en-sec-6-3}

To isolate how grid topology governs horizontal position sensitivity, we lock each solver's feasible `focus` ($x_0=0.999$) settings and translate the same $\sigma=0.003$ plume to $x_0 = 0.499$, $0.250$, and two non-dyadic interior locations $0.371$ and $0.137$. Figure 8 plots the node clustering mechanisms, locked-grid path errors, and retuned feasible runtimes directly against the linear physical coordinate $x_0 \in [0,1]$.

![Figure 8: Node clustering mechanisms, locked-grid path error, and retuned feasible runtime across 5 physical positions x₀ ∈ [0, 1] (including non-dyadic interiors x₀ = 0.137, 0.371)](../../../assets/tree-vs/figures/fig08_position_mechanism_en.svg){width="8208" height="3984"}

The position bias of fixed tensor-product panels contrasts sharply with adaptive tree invariance:

1. **Periodic-seam bias of single-domain CGL**: `Base-SingleCheb` clusters quadratically only at $x\in\{0,1\}$, passing $1/5$ locked positions; shifting into any of the 4 interior points raises locked error to $0.41\text{--}0.74$ and forces horizontal resolution from $N_x=149$ up to $435\text{--}609$ ($28.1\text{--}56.9\text{ s}$).
2. **Fixed panel-seam bias of multidomain baselines**: two-panel `Base-MappedCheb-IMEX` clusters at $x\in\{0, 0.5, 1\}$ ($2/5$ locked pass), jumping roughly $10\times$ in retuned runtime to $6.67\text{--}8.97\text{ s}$ at panel interiors. Four-panel `Base-UniformCheb` places seams at $\{0, 0.25, 0.5, 0.75, 1\}$ and thus passes the three dyadic points at per-panel degree $50$ ($11.5\text{ s}$); once shifted into genuinely non-dyadic interiors $x_0 = 0.137$ and $0.371$, locked error spikes to $0.31$, forcing per-panel horizontal order to $157$ ($>300\,000$ DOFs) and runtime to $110.5\text{--}115.0\text{ s}$.
3. **Arbitrary-position invariance of `Tree-VS`**: under the loose locked tolerance $\text{tol}_{\text{tree}}=10^{-3}$, `Tree-VS` passes $4/5$ positions directly and reaches $1.09\times 10^{-3}$ at $x_0=0.371$. Under a single uniform tolerance $\text{tol}_{\text{tree}}=2\times 10^{-4}$, all $5/5$ positions pass simultaneously with $E_{\text{path}} \in [2.56\times 10^{-4},\,2.71\times 10^{-4}]$, $337\text{--}352$ leaves, and $0.37\text{--}0.41\text{ s}$ runtime ($0.28\text{--}0.37\text{ s}$ at each point's $10^{-3}$ tier, outperforming classical baselines by $18.2\text{--}398\times$ at non-dyadic interiors).

---

### 6.4 High-Precision Scaling ($\sim 10^{-5}$) and Per-Checkpoint Transient Error Analysis {#en-sec-6-4}

To test high-accuracy scalability on narrow and multi-plume flows, we refine `Tree-VS` across 8 progressive tiers down to $E_{\text{path}} \approx 1.1\times 10^{-5}$ on `focus_quarter`, `dual_plume`, and `staggered_triple`, comparing against coarse-to-feasible classical trajectories (Fig. 9 and Table 6.2). Figure 10 pairs continuous macroscopic observables $Re(t),\ Nu_{\text{bot}}(t)$ with per-checkpoint velocity and temperature errors across $t_1,\dots,t_6$.

![Figure 9: High-precision 8-tier refinement of Tree-VS down to ~10⁻⁵ on narrow and multi-plume benchmarks versus coarse-to-feasible classical trajectories](../../../assets/tree-vs/figures/fig09_precision_scaling_en.svg){width="8208" height="3104"}

**Table 6.2** Representative high-precision `Tree-VS` tiers compared against the fastest classical baseline (`Base-MappedCheb-IMEX`) at $10^{-3}$

| Case | Solver & Accuracy Tier | Leaves $N_{\text{leaf}}$ | Wall DOF $N_{\text{dof,wall}}$ | Path Error $E_{\text{path}}$ | Final Error $E_{\text{final}}$ | Runtime (s) | Peak Mem (MiB) |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: |
| **`focus_quarter`** | `MappedCheb` ($10^{-3}$ feasible) | — (62,520 DOF) | — | $6.25\times 10^{-4}$ | $1.52\times 10^{-6}$ | 8.971 | 43.8 |
| ($\mathrm{Ra}=1.28\times 10^8$) | `Tree-VS` std ($N_t=12,\ \text{tol}=10^{-3}$) | 262 | 574 | $3.56\times 10^{-4}$ | $1.14\times 10^{-4}$ | **0.289** | **30.0** |
| | `Tree-VS` mid ($N_t=18,\ \text{tol}=4\times 10^{-5}$) | 490 | 1,086 | $1.04\times 10^{-4}$ | $3.75\times 10^{-5}$ | **0.764** | **39.3** |
| | `Tree-VS` deep ($N_t=48,\ \text{tol}=10^{-5}$) | 928 | 2,206 | **$1.13\times 10^{-5}$** | **$4.34\times 10^{-6}$** | **7.069** | 72.2 |
| **`dual_plume`** | `MappedCheb` ($10^{-3}$ feasible) | — (135,324 DOF) | — | $4.07\times 10^{-4}$ | $9.74\times 10^{-6}$ | 19.377 | 66.7 |
| ($\mathrm{Ra}=1.28\times 10^8$) | `Tree-VS` std ($N_t=12,\ \text{tol}=10^{-3}$) | 466 | 1,022 | $5.54\times 10^{-4}$ | $1.36\times 10^{-4}$ | **0.546** | **38.5** |
| | `Tree-VS` mid ($N_t=18,\ \text{tol}=4\times 10^{-5}$) | 904 | 2,038 | $1.27\times 10^{-4}$ | $3.75\times 10^{-5}$ | **1.452** | **56.6** |
| | `Tree-VS` deep ($N_t=48,\ \text{tol}=10^{-5}$) | 1,774 | 4,238 | **$1.28\times 10^{-5}$** | **$7.71\times 10^{-6}$** | **16.034** | 106.8 |
| **`staggered_triple`** | `MappedCheb` ($10^{-3}$ feasible) | — (167,160 DOF) | — | $5.47\times 10^{-4}$ | $4.68\times 10^{-5}$ | 26.264 | 80.6 |
| ($\mathrm{Ra}=2.0\times 10^8$) | `Tree-VS` std ($N_t=12,\ \text{tol}=5\times 10^{-4}$) | 718 | 1,526 | $7.34\times 10^{-4}$ | $1.70\times 10^{-4}$ | **0.864** | **47.0** |
| | `Tree-VS` mid ($N_t=18,\ \text{tol}=4\times 10^{-5}$) | 1,234 | 2,654 | $1.60\times 10^{-4}$ | $5.78\times 10^{-5}$ | **2.263** | **74.6** |
| | `Tree-VS` deep ($N_t=48,\ \text{tol}=10^{-5}$) | 2,404 | 5,550 | **$1.09\times 10^{-5}$** | **$6.80\times 10^{-6}$** | **18.766** | 131.1 |

![Figure 10: Macroscopic observable trajectories (against ETDRK4 truth) and 6-checkpoint transient velocity/temperature error evolution](../../../assets/tree-vs/figures/fig10_observables_checkpoints_en.svg){width="8208" height="3896"}

These experiments establish three findings:

1. **Plateau-free convergence down to $1.1\times 10^{-5}$**: in Fig. 9, tightening tree tolerance and step size drives $E_{\text{path}}$ monotonically down to $(1.09\text{--}1.28)\times 10^{-5}$. Even on the finest mesh ($N_{\text{dof,wall}} = 5\,550$), warm-started GMRES averages $1.97$ iterations with wall slip $\le 8.7\times 10^{-14}$, and the $\sim 10^{-5}$ runtimes ($7.07\text{ s},\ 16.03\text{ s},\ 18.77\text{ s}$) remain strictly shorter than `Base-MappedCheb-IMEX` requires to reach $10^{-3}$ ($8.97\text{ s},\ 19.38\text{ s},\ 26.26\text{ s}$).
2. **Macroscopic observable agreement with reference truth**: in Fig. 10 (top row), across both the nonlinear kinetic-energy overshoot on `roll` ($Re$ peaking at $40.34$ near $t\approx 0.05$ before relaxing to $35.42$ with $Nu_{\text{bot}}\to 4.034$) and rapid buoyant acceleration on high-$\mathrm{Ra}$ plumes, all four certified trajectories pass cleanly through all 6 ETDRK4 truth markers.
3. **Origin of the $E_{\text{path}}$ vs $E_{\text{final}}$ gap**: in Table 6.2, 5th-order classical baselines exhibit $E_{\text{final}}$ one to two orders of magnitude smaller than $E_{\text{path}}$. Figure 10 (bottom row) shows why: narrow plumes starting from rest possess their sharpest gradients near $t_1$, where fixed-grid spatial under-resolution produces an early error spike dominating $E_{\text{path}}$ before thermal diffusion slightly broadens the plume toward $t_6$. Because `Tree-VS` adapts locally to the initial plume at $t=0$, it maintains balanced errors across all checkpoints $t_1\dots t_6$.

---

### 6.5 Spatiotemporal Convergence Orders and Orthogonal Cross-Controls {#en-sec-6-5}

On the smooth coupled benchmark `center`, we test temporal and adaptive spatial convergence independently (Fig. 11):

- **Temporal refinement scan (Fig. 11a)**: fix $\text{tol}_{\text{tree}} = 2.56\times 10^{-8}$ (`eps_fgt` $= 10^{-11}$, `iprec_fmm = 4`) while doubling $N_t = 12, 24, 48, 96$, and add a $5\times$ tighter spatial control ($\text{tol}_{\text{tree}} = 5.12\times 10^{-9}$, gold star) at $N_t=96$.
- **Adaptive spatial refinement scan (Fig. 11b)**: fix $N_t = 384$ ($\Delta t = 1.5625\times 10^{-5}$) while tightening $\text{tol}_{\text{tree}}$ across 10 tiers from $10^{-2}$ to $5.12\times 10^{-9}$ at fixed local polynomial degree $\mathbb{Q}_7$, and add a $2\times$ coarser-step temporal control ($N_t=192$, gold star) at the finest tree tolerance.

![Figure 11: Third-order temporal convergence, adaptive spatial refinement scaling, and spatiotemporal cross-controls of Tree-VS on center](../../../assets/tree-vs/figures/fig11_convergence_en.svg){width="8064" height="3024"}

In Fig. 11a, empirical orders are $2.75,\ 2.76,\ 2.88$ for $E_{\text{path}}$ (reaching $1.28\times 10^{-7}$) and $2.93,\ 2.95,\ 2.96$ for $E_{\text{final}}$ (reaching $6.21\times 10^{-8}$), matching the global third-order rate of the two-node left Radau scheme. The overlapping spatial-control star at $N_t=96$ ($\Delta = 0.0006\%$) confirms zero spatial discretization pollution.

In Fig. 11b, as $N_{\text{leaf}}$ grows from $292$ to $3\,988$, adaptive spatial refinement at fixed local degree $\mathbb{Q}_7$ tracks the theoretical eighth-order reference slope $O(N_{\text{leaf}}^{-4}) = O(h_{\text{eff}}^8)$, driving path velocity and temperature errors down to $5.89\times 10^{-9}$ and $2.12\times 10^{-9}$, and final errors to $9.86\times 10^{-10}$ and $1.02\times 10^{-9}$. The elevated $N_t=192$ control star ($1.84\times 10^{-8}$) confirms that the slight tail bend near $10^{-9}$ reflects the $N_t=384$ temporal step floor rather than any spatial or wall-closure saturation.

---

### 6.6 Ascending-Plume Dynamic Remeshing Snapshots and Conservation Ledger {#en-sec-6-6}

Finally, we verify dynamic splitting, moment-preserving coarsening, and physical conservation on the ascending buoyant plume `plume_ascend` ($\mathrm{Ra}=3.2\times 10^8$). Integrating (2.1)–(2.2) by parts over $D$, exact divergence-free no-slip solutions satisfy the global kinetic energy $K(t) := \frac{1}{2}\|\boldsymbol{u}\|_{L^2}^2$ and thermal perturbation $H(t) := \int_D \theta\,d\boldsymbol{x}$ balance identities:

<div id="en-eq-6-1" markdown="1">
$$
\begin{aligned}
K(T) - K(0) &= \int_0^T \Big(\mathrm{Ra}\,\mathrm{Pr}\langle w,\theta\rangle - \mathrm{Pr}\|\nabla\boldsymbol{u}\|_{L^2}^2\Big)\,dt, \\[4pt]
H(T) - H(0) &= \int_0^T \big(Nu_{\text{bot}}(t) - Nu_{\text{top}}(t)\big)\,dt.
\end{aligned}
\tag{6.1}
$$
</div>

Figure 12 shows four physical-space snapshots (`step = 0, 18, 33, 54`) inside the plume window $[0.27,0.35]\times[0,0.08]$, pairing temperature/velocity fields with the 2:1 quadtree colored by the most recent remeshing operation. Figure 13 plots the unsampled 55-step leaf counts, split/merge operations, kinetic energy and thermal centroid $z_{\theta^2}(t)$, and stepwise algebraic/energy residuals. Table 6.3 summarizes conservation bounds across representative cases and all 10 benchmarks.

![Figure 12: Four-time local flow fields and head-refinement / wake-coarsening 2:1 quadtree snapshots on buoyant plume plume_ascend (Ra = 3.2×10⁸)](../../../assets/tree-vs/figures/fig12_plume_snapshots_en.svg){width="8208" height="4124"}

![Figure 13: Unsampled 55-step dynamic mesh statistics, kinetic-energy / thermal-centroid ascent, and four stepwise conservation residuals on plume_ascend](../../../assets/tree-vs/figures/fig13_plume_dynamics_en.svg){width="8208" height="3722"}

**Table 6.3** Algebraic invariants and cumulative kinetic-energy / heat-flux relative balance defects of `Tree-VS`

| Case | Regrids (Splits / Merges) | Zero-Mean Idempotence | 2:1 Hanging Normal Jump | Wall Slip $\|\boldsymbol{u}\|_{\infty,\partial D}$ | Kinetic Energy Balance Defect | Heat Flux Balance Defect |
| :--- | :---: | ---: | ---: | ---: | ---: | ---: |
| `hydro` | $0\ (0 / 0)$ | $0.0$ | $0.0$ | $0.0$ | $0.0$ (exact quiescent) | $2.40\times 10^{-10}$ |
| `roll` | $0\ (0 / 0)$ | $0.0$ | $0.0$ | $3.64\times 10^{-13}$ | $1.93\times 10^{-5}$ | $2.08\times 10^{-7}$ |
| `focus_quarter` | $3\ (42 / 4)$ | $0.0$ | $3.90\times 10^{-13}$ | $1.30\times 10^{-14}$ | $2.05\times 10^{-4}$ | $5.90\times 10^{-5}$ |
| `dual_plume` | $3\ (90 / 9)$ | $6.94\times 10^{-18}$ | $3.74\times 10^{-13}$ | $1.67\times 10^{-13}$ | $2.06\times 10^{-4}$ | $3.05\times 10^{-6}$ |
| `staggered_triple` | $3\ (155 / 27)$ | $1.39\times 10^{-17}$ | $3.46\times 10^{-13}$ | $2.00\times 10^{-13}$ | $3.62\times 10^{-4}$ | $1.25\times 10^{-5}$ |
| `plume_ascend` | $14\ (206 / 125)$ | $4.16\times 10^{-17}$ | $3.63\times 10^{-12}$ | $1.27\times 10^{-13}$ | $1.64\times 10^{-5}$ | $3.03\times 10^{-7}$ |
| **10-Case Global Bound** | **26 regrids total** | **$\le 4.16\times 10^{-17}$** | **$\le 3.63\times 10^{-12}$** | **$\le 3.64\times 10^{-13}$** | **$\le 2.27\times 10^{-3}$** | **$\le 5.91\times 10^{-5}$** |

Spatial snapshots and stepwise ledgers jointly confirm the physical fidelity of dynamic quadtree evolution:

1. **Concurrent mushroom-head splitting and wake moment-preserving coarsening**: as the hot spot rolls up symmetric vortices into a rising mushroom cap ($z_{\theta^2}: 0.0130 \to 0.0216$, $K: 0 \to 14.30$), newly split blue fine leaves in Fig. 12 track the advancing cap front and vortex flanks while newly merged orange-red coarse leaves reclaim the relaxed wake below (for instance, `step 33` executes $0$ splits and $14$ pure wake merges, reducing $N_{\text{leaf}}$ from $385$ to $343$). Across $206$ splits and $125$ merges, active leaf counts remain bounded within $340\text{--}412$.
2. **Smooth cross-tree transfers and tight conservation**: across all 14 remeshing vertical markers in Fig. 13b, $K(t)$ and $z_{\theta^2}(t)$ evolve smoothly without spurious glitches. Across all 10 benchmarks, zero-mean idempotence stays $\le 4.16\times 10^{-17}$, normal velocity jumps across $>20\,000$ 2:1 hanging faces stay $\le 3.63\times 10^{-12}$, wall slip stays $\le 3.64\times 10^{-13}$, and cumulative kinetic-energy and heat-flux relative balance defects on `plume_ascend` stand at $1.64\times 10^{-5}$ and $3.03\times 10^{-7}$.

---

## 7. Conclusions and Solver Selection Guidelines {#en-sec-7}

Without relying on global 2D auxiliary grids or spatial Fourier transforms, we have formulated and verified `Tree-VS`, a pure double-Chebyshev adaptive quadtree vorticity–streamfunction solver for 2D parallel-plate Rayleigh–Bénard convection. The main conclusions and practical selection guidelines are:

1. **Linear-complexity pure-quadtree no-slip closure**: combining the three-channel decomposition, strip-free 1D leaf-induced $z$-segment pairing, coarse-edge piecewise $C^1$ Hermite curl reconstruction, and 1D wall-panel short-time Thermal DLP reduces each step to a fixed number of black-box `moi_fgt_forced` and `MOI-FMM` calls. Equipping the wall system with a 7th-order periodic-strip expansion, same-wall recursive ACA / cross-wall Woodbury split right preconditioning, and history-defect warm starting converges wall slip to $10^{-14}\text{--}10^{-13}$ in $2\text{--}4$ sparse Poisson calls plus $1$ full-tree Poisson solve per step—accelerating `Tree-VS` by $4.4\text{--}8.5\times$ (up to $10.2\times$ at strict tolerances) and cutting multi-plume peak memory by $29\%\text{--}59\%$.
2. **Regime-dependent solver selection guidelines**:
    - **Low-$\mathrm{Ra}$ domain-filling smooth rolls ($\mathrm{Ra} \lesssim 10^5$)**: in smooth global flows without sharp internal fronts, `Base-MappedCheb-IMEX` reaches $10^{-3}$ with $\sim 10^3$ modal DOFs and large 5th-order IMEX steps, running $1.4\text{--}3.1\times$ faster than `Tree-VS` and remaining the preferred choice.
    - **High-$\mathrm{Ra}$ localized narrow plumes, arbitrary horizontal shifts, and multi-plume dynamics ($\mathrm{Ra} \gtrsim 10^8$)**: tensor-product and fixed-seam Chebyshev grids suffer severe resolution loss away from preset seams, whereas `Tree-VS` is position-invariant, running $2.5\text{--}35.5\times$ faster than `Base-MappedCheb-IMEX` across all 6 high-$\mathrm{Ra}$ benchmarks ($30.4\text{--}35.5\times$ faster with $31.5\%\text{--}42.3\%$ less memory on general-position and multi-plume flows, and $16.3\text{--}196.2\times$ faster than unstretched baselines), while reaching $E_{\text{path}} \approx 1.1\times 10^{-5}$ in less time than classical baselines need for $10^{-3}$.
3. **Future extensions**: the black-box tree heat/Poisson interface and split wall-panel preconditioner extend naturally to 3D parallel-plate adaptive octrees (coupling two-component vorticity–vector-potential channels with 2D wall-panel hierarchical preconditioners) and local multi-rate spatiotemporal adaptive stepping.

Related notes in Chinese　[Solver walkthrough](tree-vs-brief.md) · [Derivations and implementation](tree-vs-notes.md)
