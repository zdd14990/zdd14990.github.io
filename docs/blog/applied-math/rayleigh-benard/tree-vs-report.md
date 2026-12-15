---
title: "Tree-VS · 二维平行平板 Rayleigh–Bénard 对流的纯双 Chebyshev 自适应四叉树涡量–流函数算法"
date: 2026-12-14
updated: 2026-12-15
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

## 摘要 {#zh-abstract}

在水平周期、上下固壁无滑移的二维 Rayleigh–Bénard 对流中，固壁速度已知，涡量边值却随流动变化。Tree-VS 在一棵 2:1 平衡四叉树上推进温度扰动和体积涡量，用叶盒端点划分的一维区间保存平均流。每个贴壁叶提供一个八节点面板。面板密度通过无滑移条件确定，局部热双层势、双掩码泊松求值和分裂右预条件 GMRES 共同完成闭合。速度由分片 $C^1$ 流函数旋度恢复。

四个求解器在十个标准算例上均达到六检查点误差 $E_{path}\le 10^{-3}$，40 组中最大值为 9.12e-04。在 `center`、`pair` 与 `roll` 中，映射谱方法最快。在六个高 Ra 局部羽流算例中，Tree-VS 的计时中位数最小，相对映射法加速 1.28–24.13 倍。三个局部算例各测八个 Tree-VS 配置，最佳路径误差为 9.86e-06 至 1.18e-05。高精度档只测 Tree-VS，无法据此得出四种方法在相同高精度下的速度排序。

## 1. 引言 {#zh-sec-1}

局部羽流可出现在周期接缝、固定面板内部或两壁的多个位置。在水平和竖直两个方向都使用实数 Chebyshev 多项式时，单域节点在端点聚密，分片网格则由面板位置控制局部分辨率。平移完全相同的初值，可以区分物理尺度和离散节点位置对误差的影响。

局部细化能追踪温度和涡量梯度，也引入三个数值问题。

- **非条带对齐树上的水平均值提取**：通道涡量–流函数分解需要频繁提取水平均值。四叉树在同一高度处同时存在羽流细叶与远场粗叶，强行切碎粗叶会退化为全局条带网格，而直接向粗叶插值回写又会破坏零均值投影的幂等性。
- **跨 2:1 悬挂边的无散速度恢复**：泊松求解器在各叶盒上独立输出流函数节点值，直接分叶求导会在 1 粗对 2 细的悬挂边上产生切向导数不连续，引起法向质量通量跳变。
- **缺乏显式边值的固壁涡量闭合**：物理固壁给定的是速度无滑移条件而非壁面涡量值。若显式组装全局泊松算子与壁面未知量的稠密耦合矩阵，每步需要上千次椭圆求解，计算代价不可接受。

下面先给出控制方程与离散闭合，再用四阶段消融、达标比较、平移扫描、精度扫描和收敛实验分别检验这些机制。所有耗时均来自现代 Fortran 求解器。独立固定格式版本另做数值对照。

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

## 3. 四叉树离散与不可压专门适配 {#zh-sec-3}

计算域采用水平周期的 2:1 平衡四叉树 $\mathcal{T}$。每个边长 $h_b=2^{-\ell_b}$ 的叶盒用 $8\times8$ 个第一类 Chebyshev 根节点表示张量多项式 $\mathbb Q_7$，求二次平流时延拓到 $16\times16$ 节点。二维演化不依赖辅助均匀网格，独立观测网格只在场误差评测时使用。下标 $h$ 表示离散算子。

建初树时，程序在过采样点、中心、顶点和每个高斯包中心附近的九个探针检查初温，并结合包宽、波数和竖直幂次界判断是否还有未解析的结构。壁面负载非零时，还需有法向节点落在扩散厚度内。超过最大层级仍未达标会报错。动力学细化检查最高阶模态及源项截断误差。粗化前用物理 $L^2$ 投影合并四个子盒，再回到原节点检验损失。体积涡量、温度、旧源、分段平均流与两套壁面历史分别检查，避免一个强场遮蔽弱场。

体积热传播由 `rb_vs_heat` 与 `rb_compact_heat` 实现，复用树上高斯卷积与壁面二阶法向导数修正。对扩散系数 $d$ 和步长 $h$，修正保留截断半径 $6.8\sqrt{4dh}$ 内的水平周期镜像和法向奇镜像。若 $z$ 表示距源壁的距离，每对法向镜像的距离为 $2j+z$ 与 $2(j+1)-z$，贡献异号。壁面涡量双层势另有短时条件 $6.8\sqrt{4\mathrm{Pr}h}<1$。

- **通道泊松逆算子 `MOI-FMM`（$K_h$）**：先将叶盒 $\mathbb{Q}_7$ 源场经 $64\times 64$ 局部质量正交投影映射至 36 项总次数七次空间 $\mathbb{P}_7$，再求解满足 $\psi|_{z=0,1}=0$ 的水平周期泊松方程。`Tree-VS` 仅调用其两个接口：全树求值接口 `moi_fmm_apply` 输出全体叶盒上的 $\psi_h$；双掩码稀疏接口 `moi_fmm_apply_sparse` 仅从指定源叶聚集多极展开，并仅在指定目标叶上计算势值。

在标量热传导四叉树框架之上，不可压通道结构 (2.3)–(2.4) 只需增加以下两项专门适配。

### 3.1 免条带切分的水平均值配对表示 {#zh-sec-3-1}

计算涡量源项投影 $\mathcal{Q}_x[\cdots]$ 与平均流雷诺应力项 $\mathcal{M}_x(uw)$ 时，需要对树上二维场计算水平积分 $\bar{F}(z) = \int_0^1 F_h(x,z)\,dx$。在局部自适应四叉树中，同一高度 $z$ 处羽流区为深层细叶，远场区为大跨度粗叶。若按最深层级切碎整条水平带上的粗叶，会破坏二维局部稀疏性；若不分裂粗叶，$\bar{F}(z)$ 在粗叶竖直跨度内是一条分段七次多项式，强行插值回粗叶的单个七次多项式会产生截断误差，使零均值投影失去幂等性。

将全部叶盒竖直端点去重，得到诱导分段 $I_s$。每段存八个根节点值。各叶先以八点 Fejér 求积求出自身的水平积分，再将该七次多项式限制到它覆盖的每个 $I_s$。取 $g_h=-\mathcal{M}_{x,h}F_h$。六个局部标准算例的峰值分段数为 20 至 33。

借此，任意零水平均值场统一存为“未修改二维叶场 $F_h$ + 一维诱导分段修正 $g_h$”的配对 $(F_h, g_h)$。这一表示带来两项直接收益：

1. 重复执行确定性求和，十算例的最大投影幂等性缺陷为 6.94e-18。
2. 二维泊松求值作用于 $F_h$。一维修正满足 $-b_h^{\prime\prime}=g_h$ 与齐次 Dirichlet 条件。它和 $\overline\Psi_h(z)=\int_0^z\bar u_h(\zeta)d\zeta$ 都由分段多项式积分得到。

### 3.2 跨 2:1 悬挂边的分片 $C^1$ 流函数旋度重构 {#zh-sec-3-2}

合成总流函数 $\Psi_h = K_h F_h + b_h + \overline{\Psi}_h$ 后，需由旋度 $(u,w) = (\partial_z\Psi, -\partial_x\Psi)$ 恢复速度场。由于泊松算子在各叶盒上独立输出节点值，直接分叶求偏导会在 1 个粗叶与 2 个细叶交界的 2:1 悬挂边 $E = e_1 \cup e_2$ 两侧产生不一致的切向导数，导致跨边法向速度 $\boldsymbol{u}\cdot\boldsymbol{n} = -\partial_{\boldsymbol{\tau}}\Psi$ 出现跳变。

每个 $\mathbb Q_7$ 叶多项式可改写为顶点函数值、一阶导数和混合导数、边上迹及法向导数的剩余自由度和内部自由度。相邻同层边协调其迹，在 2:1 悬挂边上用粗边七次主迹及其法向导数限制到两个半边。固壁流函数沿壁为常数，法向导数为零。

由于悬挂边两侧共享同一条连续可微的七次流函数迹，对拼接后的分片 $C^1$ 流函数 $\widetilde{\Psi}_{h,b} \in \mathbb{Q}_7(\Omega_b)$ 在叶内直接求偏导 $\boldsymbol{u}_{h,b} = (\partial_z\widetilde{\Psi}_{h,b},\, -\partial_x\widetilde{\Psi}_{h,b})^\top$，可同时保证三条物理性质：

1. 每个叶盒内部任意求积点上代数无散：$\nabla\cdot\boldsymbol{u}_{h,b} = \partial_{xz}\widetilde{\Psi}_{h,b} - \partial_{zx}\widetilde{\Psi}_{h,b} \equiv 0$；
2. 共形边及 2:1 悬挂边的法向速度连续。全部已检查的 2:1 悬挂边上，法向跳跃界最大为 6.21e-12。
3. 上下固壁精确满足无滑移与无穿透条件 $u_h|_{z=0,1} = w_h|_{z=0,1} = 0$。

## 4. 一维贴壁无滑移闭合、分裂预条件与单步流程 {#zh-sec-4}

### 4.1 闭合系统的物理局域性与快速求解思路 {#zh-sec-4-1}

式 (2.7) 用源点外法向导数。代码与图 1、图 2 则取正热核 $-\mathrm{Pr}\,\partial_{\nu_\eta}\mathcal G_{\mathrm{Pr}}$，壁面涡量 $g=-\mu$。这里的 $g$ 与一维修正 $g_h(z)$ 分属不同变量。将步内已知历史并入 $\omega_{\mathrm{known},h}$，用 $R_h$ 表示未知步末密度的离散响应，$\boldsymbol x$ 为其面板坐标。此时闭合条件为

$$A_h\boldsymbol x=-C_h K_h\omega_{\mathrm{known},h},\qquad A_h=C_h K_h R_h.$$

令 $\sigma_h=\sqrt{4\mathrm{Pr}\,h}$。热双层势只向截断带内的叶盒投放涡量，离壁 $6.8\sigma_h$ 处的高斯因子约为 $8.3\times10^{-21}$。每次 GMRES 乘积 $C_h K_h R_h z$ 只需近壁源到贴壁目标的两侧掩码泊松求值。已知右端则使用全源到壁面目标的求值。收敛后另作一次全树求值供独立残差检查与速度恢复。

![图 1：单步流程与满足 2:1 平衡的示意网格。](../../../assets/tree-vs/figures/fig01_workflow_cn.svg){width="10000" height="4860"}

### 4.2 一维贴壁面板正交基与去奇异热双层势 $R_h$ {#zh-sec-4-2}

从四叉树中提取紧贴下壁 $z=0$ 的 $N_{\text{bot}}$ 个叶盒与紧贴上壁 $z=1$ 的 $N_{\text{top}}$ 个叶盒，按水平坐标递增排列组成 $N_{\text{wall}} = N_{\text{bot}} + N_{\text{top}}$ 个一维贴壁面板，并直接复用叶盒自身的 $8$ 个水平 Chebyshev 根节点作为面板节点。

在每个面板上，对八个基函数的物理质量矩阵作 Cholesky 分解。波动涡量逐壁零均值，因此用两次 Householder 反射分别消去两壁的常数方向，得到 $8N_{\mathrm{wall}}-2$ 个正交自由度。把流函数的内法向导数限制到壁面，再投影至这组坐标，便得到 $C_h$。

壁面密度在静止启动时含 $\sqrt t$ 首项。令 $s$ 为步内归一化时间，双层势表的四列时间权分别为 $1-s$、$s$、$s(s-1)/2$、$\sqrt{s}-s$。第二列乘以未知步末密度，其余列并入已知右端。

设 $a=\Delta z/\sigma_h$，作代换 $\eta=a\cosh t$。水平高斯宽度 $\rho(t)=\sigma_h/\cosh t$ 与目标高度无关，同叶八个高度可共用水平矩。Stage 4 将积分区间分段，每段用 17 点 Clenshaw–Curtis 求积，按相对几何复用积分表。

### 4.3 实空间分裂右预条件与历史亏损热启动 GMRES {#zh-sec-4-3}

求解离散闭合方程 $A_h \boldsymbol{x}^{(n)} = \boldsymbol{b}^{(n)}$（右端项 $\boldsymbol{b}^{(n)} = -C_h K_h \omega_{\text{known},h}^{n+1}$）时，程序将精确残差算子 $A_h$ 与实空间快速右预条件子 $P_h \approx A_h$ 严格分离：

- **实空间周期条带核快速组装**：连续泊松逆 $K = (-\Delta_D)^{-1}$ 在固壁处的内法向导数等于周期条带 $[0,1)\times[0,1]$ 的解析泊松边界核 $K_{\text{strip}}(d,\eta)$。将其拆分出主奇异项 $P(\eta) = \frac{1}{2}\sinh(2\pi\eta)/(\sinh^2(\pi\eta) + \sin^2(\pi d))$ 后，其余跨壁镜像级数关于 $D = \sin^2(\pi d)$ 呈几何级数收敛，公比不超过 $1/\sinh^2(\pi) < 0.0075$，取 7 阶多项式展开即可达到双精度，避免了内层循环的大规模超越函数求值。同壁净距超过源团极径 2 倍的远场面板对通过 $6\text{--}28$ 阶复余切调和矩合成单次矩阵乘法计算，近场块则按相对二进几何复用。

同壁对角块先装配再分层分解。块阶数超过 176 时尝试 ACA，三个确定性探针检查残余行，容差为 $5\times10^{-11}$，秩上限 64。若压缩失败则改用带主元 LU。设热源支撑至对壁的最小间隔为 $\delta$。当 $\delta\ge0.16$ 时，用 $r=\lceil31/\operatorname{asinh}(2\delta)\rceil$ 个节点近似跨壁块，再作低秩修正。更小间隔采用双壁稠密分解。低秩近似仅用于构造右预条件，原离散系统决定最终残差。

- **历史亏损热启动**：利用相邻时间步壁面涡量的连续性，右预条件 GMRES 采用如下热启动初值：

<div id="zh-eq-4-1" markdown="1">
$$
\boldsymbol{x}_0^{(n)} := P_n^{-1}\boldsymbol{b}^{(n)} + \Pi_{n\leftarrow n-1}\Big(\boldsymbol{x}^{(n-1)} - P_{n-1}^{-1}\boldsymbol{b}^{(n-1)}\Big),
\tag{4.1}
$$
</div>

式 (4.1) 中的历史差值经面板物理投影转移，再逐壁消去常数方向。当前右端为零时跳过热启动和 Krylov 步。非零右端的递推停止条件为 $|g_{k+1}|\le2\times10^{-13}\|b\|_2$，到达迭代上限仍须通过该条件。最后还会用全树解独立复核投影壁迹。

全树复核在施加速度边界修正前进行。若投影壁迹二范数 $e>2\times10^{-8}\|b\|_2+10^{-13}$，程序停止。在标准算例的非零右端中，$e/\|b\|_2$ 最大为 5.37e-13。这是全树重算值，GMRES 递推停止条件约束的是旋转后的最小二乘残差。

`staggered_triple` 末帧共有 148 个下壁面板和 77 个上壁面板。853 个叶盒中，506 个属于源掩码，225 个属于目标掩码。七个消融算例中，Stage 4 单次闭合最多迭代 2 步。

![图 2：三羽流壁面迹和面板端点。右上为末帧叶盒数，右下为迭代分布，柱顶为闭合总次数。](../../../assets/tree-vs/figures/fig02_wall_closure_mechanics_cn.svg){width="8749" height="4995"}

### 4.4 单步时间推进流程与复杂度账本 {#zh-sec-4-4}

在被积函数足够光滑时，二节点左 Radau 公式的单步求积余项为 $O(h^4)$。取节点 $0,2/3$，权重 $1/4,3/4$。将左端点源合并到初值可得

<div id="zh-eq-4-2" markdown="1">
$$
q^{n+1} = H_d(h)\!\left(q^n + \frac{h}{4}g(t_n)\right) + \frac{3h}{4}\,H_d\!\left(\frac{h}{3}\right)g\!\left(t_n + \frac{2}{3}h\right).
\tag{4.2}
$$
</div>

二次平流源按历史外推到 $2h/3$，浮力扭矩则直接使用该时刻的温度子步。非水平匀质问题的前两步至少校正一次。一次接受步的调用数取决于校正和换树次数。

| 操作 | 调用规则 | 实现 |
| --- | --- | --- |
| 步初传播 | 温度 2 次，涡量 1 次 | `rb_vs_heat` |
| 每轮预测或校正 | 温度 2 次，涡量 1 次，闭合 1 次 | `rb_vs_solver` |
| 每次闭合 | 稀疏 $1+I_{init}+k$ 次，全树 1 次 | `rb_vs_wall` |
| 换树 | 转移体积涡量与历史，在同一时刻追加一次闭合 | `rb_vs_mesh` |

上表针对 Stage 4 的水平非匀质问题，$I_{init}$ 指是否计算初始残差，$k$ 为 GMRES 步数。另计初始壁面检查。固定阶树算子的线性代价不等于完整步的无条件复杂度。若有 $S$ 个竖直分段，一维热矩阵的存储与作用为 $O(S^2)$。单壁 $m$ 个自由度的预条件装配先占用 $O(m^2)$ 存储，重建频率和压缩秩均影响总成本。

## 5. 对比基准与实验评测口径 {#zh-sec-5}

### 5.1 三类纯双 Chebyshev 对比求解器 {#zh-sec-5-1}

四个程序均在 AMD Ryzen 9 7940H、Windows 上单线程运行。现代 Fortran 模块用 GNU Fortran 16.1.0 编译，主要选项为 `-O3 -ffp-contract=off -std=f2018`。水平和竖直离散均采用实数 Chebyshev 多项式。

1. **`Base-SingleCheb`（单域双 CGL 耦合谱方法）**：在单张全局 $N_x \times N_z$ Chebyshev–Gauss–Lobatto 网格上采用实周期奇异值配对模态，以二阶 Crank–Nicolson / Adams–Bashforth（CN–AB2）紧耦合 Schur 补消去压力。该方法无分片接口开销，但水平节点仅在周期接缝 $x\in\{0,1\}$ 处呈 $O(N_x^{-2})$ 聚密，在区间内部 $x\in(0.15, 0.85)$ 退化为 $O(N_x^{-1})$。
2. **`Base-UniformCheb`（均匀二进分片无散谱元方法）**：将计算域等分为 $2^\ell \times 2^\ell$ 个等宽双 CGL 面板，在分片 $C^1$ 原函数无散 Galerkin 基上采用 8 级 5 阶 `ARK548L2SA` 半隐式格式推进。它兼具位置均匀性与逐点代数无散性，用于衡量无局部自适应的均匀加密代价。
3. **`Base-MappedCheb-IMEX`（双面板有理拉伸 Woodbury 隐式谱方法）**：传统谱方法针对边界层与局部羽流强化后的高性能基准。它将水平域对称切分为 $[0,0.5]\cup[0.5,1]$ 两块面板并施加双向有理坐标拉伸 $(b_x, b_z)$，在逐模无散原函数基下利用竖直二阶算子的低秩亏格性质，通过每模态秩 $\le 6$ 的 Woodbury 公式在 $O(6M_x M_z)$ 复杂度内隐式耦合黏性、热扩散、无滑移与线性浮力。其节点在 $x\in\{0, 0.5, 1\}$ 三处接缝高度聚密，但在面板腹地或多羽流交错位置仍会遇到横向分辨率退化。

固定网格与局部细化的差别要结合具体初值及容差评估。下面使用相同误差门槛，分别比较达标时间和内存。

### 5.2 标准测试算例与误差、计时评测口径 {#zh-sec-5-2}

全部评测算例均从静止初值 $\boldsymbol{u}_0 = \boldsymbol{0}$ 启动，划分为低 $\mathrm{Ra}$ 全域光滑流动（4 个）与高 $\mathrm{Ra}$ 局部窄羽流及多尺度演化（6 个标准算例 + 2 个附加非二进平移算例）两组，具体物理参数列于表 5.1。四个可执行程序仅读取纯数值参数文件，不含任何算例名称分支或掩码硬编码。

**表 5.1** 十个标准算例与两个补充平移位置

| 算例组别 | 算例代号 | $\mathrm{Ra}$ | $\mathrm{Pr}$ | 演化时长 $T$ | 初始温度扰动 $\theta_0(x,z)$ 空间特征 | 测试目的 |
| :--- | :--- | :---: | :---: | :---: | :--- | :--- |
| **第一组**<br>低 $\mathrm{Ra}$ 光滑流 | `hydro` | $5\times 10^3$ | $0.7$ | $6\times 10^{-3}$ | 水平均匀层结 $0.02\sin(\pi z)$ | 静水平衡与零寄生速度保持 |
| | `center` | $5\times 10^3$ | $0.7$ | $6\times 10^{-3}$ | 中心单高斯热斑 $(0.5, 0.5)$，标准差 $\sigma=0.055$ | 光滑耦合流基准与时空收敛阶 |
| | `pair` | $5\times 10^3$ | $0.7$ | $6\times 10^{-3}$ | $(0.3, 0.4)$ 热斑与 $(0.7, 0.6)$ 冷斑（$\sigma=0.055$） | 非对称双涡斑耦合演化 |
| | `roll` | $2.5\times 10^4$ | $1.0$ | $6\times 10^{-2}$ | 单模全域扰动，水平波数 $k=1$ | 全域滚胞与非线性过冲 |
| **第二组**<br>高 $\mathrm{Ra}$ 窄羽流 | `focus` | $1.28\times 10^8$ | $1.2$ | $10^{-5}$ | 底壁超窄热羽流 $(0.999, 0.007)$，$\sigma=0.003$ | 周期边界接缝 $x\approx 1$ 聚密区 |
| | `focus_moved` | $1.28\times 10^8$ | $1.2$ | $10^{-5}$ | 底壁超窄热羽流 $(0.499, 0.007)$，$\sigma=0.003$ | 双面板中缝 $x\approx 0.5$ 聚密区 |
| | `focus_quarter` | $1.28\times 10^8$ | $1.2$ | $10^{-5}$ | 底壁超窄热羽流 $(0.250, 0.007)$，$\sigma=0.003$ | 双面板半周期腹地（四分点） |
| | `shift_0371` / `shift_0137` | $1.28\times 10^8$ | $1.2$ | $10^{-5}$ | 同上羽流平移至 $x_0 = 0.371$ 与 $x_0 = 0.137$（用于 6.3 节） | 非二进一般面板腹地位置敏感性 |
| | `dual_plume` | $1.28\times 10^8$ | $1.2$ | $10^{-5}$ | 底壁 $(0.25, 0.007)$ 热羽流 + 顶壁 $(0.73, 0.993)$ 冷羽流（$\sigma=0.003$） | 上下固壁双羽流并发耦合 |
| | `staggered_triple` | $2.0\times 10^8$ | $1.0$ | $10^{-5}$ | 底壁 $(0.18, 0.007), (0.82, 0.007)$ 双热 + 顶壁 $(0.63, 0.993)$ 单冷（$\sigma=0.0024$） | 三股超窄羽流交错并发 |
| | `plume_ascend` | $3.2\times 10^8$ | $1.0$ | $6\times 10^{-5}$ | 底壁 $(0.31, 0.012)$ 强浮力热羽流（中心值 $+0.32,\ \sigma=0.0035$） | 蘑菇头加速抬升与动态分裂/粗化 |

初温是若干项之和。每项的周期距离 $d=x-x_0-\lfloor x-x_0+1/2\rfloor$，包络宽度为零时去掉指数因子。

$$\theta_{0,j}=A\sin^p(\pi z)\cos(2\pi k d)\exp\left(-\frac{d^2+(z-z_0)^2}{2\sigma^2}\right).$$

`hydro` 与 `roll` 不带包络，前者如表，后者取 $(A,p,k,x_0)=(0.03,1,1,0.19)$。`center` 与 `pair` 取 $p=2$、$k=0$，前者 $A=0.04$，后者两项分别为 $0.04$ 和 $-0.032$。各窄羽流取 $p=1$、$k=0$，按 $A\sin(\pi z_0)=\pm0.16$ 指定高斯中心的单项值，`plume_ascend` 改用 $+0.32$。

参考计算采用独立的高阶 Chebyshev 离散与 ETDRK4 时间积分。标准与平移算例经空间、时间分别加密，观测场最大相对变化为 1.89e-10。这是自收敛检查，不能当作相对精确解的严格上界。

- **全路径相对误差**：在演化区间 $[0, T]$ 内取 $6$ 个等距检查点 $t_m = mT/6$（$m=1,\dots,6$），分别按复合 Clenshaw–Curtis 求积计算速度与温度的相对 $L^2(D)$ 误差 $e_{\boldsymbol{u}}(t_m),\ e_\theta(t_m)$（`hydro` 静水速度为零，改取绝对 $L^2$ 范数）。定义全路径误差为 $E_{\text{path}} := \max_{1\le m\le 6}\max\{e_{\boldsymbol{u}}(t_m), e_\theta(t_m)\}$，步末误差为 $E_{\text{final}} := \max\{e_{\boldsymbol{u}}(T), e_\theta(T)\}$，正式达标门槛统一取 $E_{\text{path}} \le 10^{-3}$。
- **纯净墙钟耗时与峰值内存**：每个参数配置独立运行 1 次带诊断输出的观测进程与 3 次关闭一切场输出的纯净计时进程。汇报耗时取 Fortran 内部 64 位墙钟的三次中位数，峰值内存取三次计时进程操作系统工作集峰值（`PeakWorkingSetSize`）的最大值。

正文和插图中的 Single、Uniform 和 Mapped 分别指上述三种基准。`moved`、`quarter`、`dual`、`triple`、`ascend` 对应表 5.1 中的五个长名称。计时取各配置独立进程的中位数，不包含离线参考场生成和作图。

共计 152 个不同配置，其中 68 个传统方法配置沿用原始测量缓存。本次重测 84 个 Tree-VS 配置，包括 84 次观测和 252 次单独计时。本轮首末进程跨 2.01 小时，含进程间隙。`summary.json` 的 `archive_span_seconds` 跨越两轮测量。部分重测期间，其他处理器核运行精度测试或编译，系统负载可能影响计时。

## 6. 数值实验与结果分析 {#zh-sec-6}

### 6.1 四阶段消融与换树耗时 {#zh-sec-6-1}

七个算例各运行四个阶段。S1 使用旧泊松算子、全树求值与冷启动。S2 更换为缓存计划的泊松算子。S3 启用稀疏求值与历史热启动。S4 再加入分裂壁面预条件、压缩存储和工作区复用。每个阶段沿用同一算例的求解参数，表中各列为总秒数。

| 算例 | S1 | S2 | S3 | S4 | S1/S4 | 建表加速 | 迭代 S1 → S4 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `roll` | 4.556 | 2.861 | 2.680 | 1.276 | 3.57× | 5.50× | 486 → 191 |
| `focus` | 2.590 | 1.554 | 1.670 | 0.585 | 4.43× | 7.17× | 51 → 32 |
| `focus_moved` | 2.757 | 1.690 | 1.281 | 0.503 | 5.48× | 8.61× | 51 → 32 |
| `focus_quarter` | 2.285 | 1.393 | 1.340 | 0.439 | 5.20× | 8.28× | 51 → 32 |
| `dual_plume` | 4.783 | 2.991 | 2.957 | 0.803 | 5.96× | 14.93× | 51 → 32 |
| `staggered_triple` | 9.651 | 7.447 | 8.185 | 1.361 | 7.09× | 21.75× | 51 → 32 |
| `plume_ascend` | 20.259 | 13.936 | 16.260 | 4.034 | 5.02× | 14.74× | 210 → 136 |

同一算例的 S2–S4 与 S1 相比，路径误差最大绝对变化为 3.77e-14。S4 相对 S1 总加速为 3.57–7.09 倍，单独壁面建表加速为 5.50–21.75 倍。减少 Krylov 迭代不一定缩短整个运行时间，尤其当 S3 仍需建立稠密预条件子时。

![图 3：左图按同一算例的 S1 总耗时归一。右图为严格档峰值内存，对数横轴。](../../../assets/tree-vs/figures/fig03_ablation_stages_cn.svg){width="8621" height="3585"}

**严格档对照　$E_{path}\le2.5\times10^{-4}$**

| 算例 | S1 秒 | S4 秒 | S1 MiB | S4 MiB | 峰值降幅 | S4 路径误差 |
| --- | --- | --- | --- | --- | --- | --- |
| `roll` | 6.241 | 1.403 | 17.750 | 14.168 | 20.2% | 2.42e-04 |
| `focus_quarter` | 5.472 | 0.882 | 69.562 | 38.445 | 44.7% | 2.44e-04 |
| `dual_plume` | 14.520 | 1.063 | 134.020 | 55.965 | 58.2% | 2.28e-04 |
| `staggered_triple` | 31.221 | 2.681 | 143.672 | 55.508 | 61.4% | 1.93e-04 |

`plume_ascend` 在 54 步内换树 14 次。S4 总耗时居中的进程中，换树步和普通步的耗时中位数分别为 139.2 与 53.9 ms。初始化另列为第 0 步。全程壁面建表时间由 7.265 降至 0.493 s。

![图 4：上升羽流逐步耗时及壁面建表分项。其余项为建表总计减去四个分项。](../../../assets/tree-vs/figures/fig04_step_amortization_cn.svg){width="8580" height="3256"}

### 6.2 十个标准算例的误差、时间与内存 {#zh-sec-6-2}

**表 6.1** 标准配置。每个单元格依次给出秒数和路径误差。

| 算例 | Tree-VS | Single | Uniform | Mapped |
| --- | --- | --- | --- | --- |
| `hydro` | **0.00987 / 2.64e-10** | 0.0193 / 3.00e-08 | 0.0107 / 5.09e-11 | 0.0234 / 1.30e-13 |
| `center` | 0.174 / 2.59e-04 | 0.299 / 7.56e-04 | 0.0742 / 3.17e-04 | **0.0515 / 2.01e-04** |
| `pair` | 0.314 / 2.57e-04 | 0.282 / 7.08e-04 | 0.0745 / 1.95e-04 | **0.0541 / 1.41e-04** |
| `roll` | 1.28 / 3.28e-04 | 0.671 / 4.16e-04 | 0.779 / 3.26e-04 | **0.235 / 1.53e-04** |
| `focus` | **0.585 / 3.51e-04** | 4.78 / 9.09e-04 | 11.7 / 4.67e-04 | 0.748 / 1.22e-04 |
| `focus_moved` | **0.503 / 3.51e-04** | 56.9 / 9.12e-04 | 11.5 / 4.67e-04 | 0.719 / 4.38e-04 |
| `focus_quarter` | **0.439 / 3.52e-04** | 33.9 / 9.12e-04 | 11.6 / 4.60e-04 | 8.97 / 6.25e-04 |
| `dual_plume` | **0.803 / 5.45e-04** | 41.1 / 9.09e-04 | 30.2 / 4.89e-04 | 19.4 / 4.07e-04 |
| `staggered_triple` | **1.36 / 7.32e-04** | 82.4 / 8.96e-04 | 87.6 / 3.59e-04 | 26.3 / 5.47e-04 |
| `plume_ascend` | **4.03 / 8.66e-04** | 43.5 / 4.80e-04 | 113 / 1.74e-04 | 10 / 1.47e-04 |

`hydro` 的速度恒为零，Tree-VS 无需 Krylov 迭代。这组耗时仅为 9.87 ms，不能代表一般光滑流。另三组光滑问题由 Mapped 领先。对六个局部问题，Tree-VS 相对 Single、Uniform、Mapped 的耗时比分别折合 8.17–113.16、20.07–64.32、1.28–24.13 倍加速。每个方法独立调节空间与时间参数，达标误差可以相差一个数量级。

图 5 的第一行显示整个通道，第二和第三行放大底壁热羽流。左两列取各自显示区域内的峰值作标度。叶盒边界取自接受步，水平平均温度由叶内求积和诱导分段限制获得。右列按各条剖面的绝对峰值分别归一，标题给出温度与平均流的实际尺度。平均流很小时，归一化也会放大微弱变化。

![图 5：左列为温度扰动和网格，中列为速率和方向，标题依次给出两列窗口峰值。右列是全高度平均剖面，后两行按 Chebyshev 角度展开两壁。箭头长度按速率平方根缩放。](../../../assets/tree-vs/figures/fig05_flow_fields_quadtree_cn.svg){width="7934" height="7364"}

图 6 各点的横线表示三次计时的范围。`roll` 的 Tree-VS 耗时为 1.004–1.357 秒。对六个局部算例，取 Mapped 最短时间除以 Tree-VS 最长时间，所得比值最小为 1.24。它只描述现有样本，两轮测量并非同时进行。

![图 6：同一门槛下的耗时范围与中位数。右图为 Mapped 与 Tree-VS 计时中位数之比。](../../../assets/tree-vs/figures/fig06_benchmark_watershed_cn.svg){width="8382" height="3671"}

**表 6.2** 峰值工作集（MiB）与 Tree-VS 峰值规模

| 算例 | Tree-VS | Single | Uniform | Mapped | 叶盒数 | 壁自由度 |
| --- | --- | --- | --- | --- | --- | --- |
| `hydro` | 11.02 | 7.26 | 5.88 | 6.13 | 16 | 62 |
| `center` | 20.47 | 15.45 | 7.23 | 6.72 | 136 | 190 |
| `pair` | 28.29 | 15.48 | 7.22 | 6.71 | 223 | 270 |
| `roll` | 14.17 | 10.80 | 7.02 | 6.61 | 64 | 126 |
| `focus` | 31.95 | 175.14 | 144.25 | 13.51 | 304 | 598 |
| `focus_moved` | 31.93 | 737.02 | 144.26 | 13.52 | 304 | 598 |
| `focus_quarter` | 31.84 | 638.09 | 144.27 | 43.80 | 304 | 590 |
| `dual_plume` | 41.67 | 706.21 | 220.37 | 66.70 | 538 | 1078 |
| `staggered_triple` | 56.12 | 1125.57 | 351.79 | 80.61 | 853 | 1798 |
| `plume_ascend` | 39.90 | 499.43 | 339.31 | 32.92 | 514 | 1150 |

Tree-VS 的内存优势受几何位置影响。与 Mapped 相比，峰值较低的标准算例为 `focus_quarter`、`dual_plume`、`staggered_triple`。贴近固定面板接缝时，映射法用较少自由度也能达标。

![图 7：标准峰值内存及误差–内存关系。每种方法的实心点为非支配样本，空心点被其他样本支配。虚线为常规门槛。](../../../assets/tree-vs/figures/fig07_memory_pareto_cn.svg){width="8549" height="3456"}

### 6.3 同一底壁羽流的五位置平移 {#zh-sec-6-3}

保持 `focus` 的网格、步数和容差不变，只改变初温包中心。每个锁参位置单独记录路径误差。失败时，传统方法直接使用对应的恢复配置，同位置未执行中间网格阶梯。Tree-VS 另用统一的 `tol_tree=2e-4` 在五个位置运行。

| 中心 | Tree-VS | Single | Uniform | Mapped | Tree-VS 统一收紧 |
| --- | --- | --- | --- | --- | --- |
| 0.999 | 3.51e-04 | 9.09e-04 | 4.67e-04 | 1.22e-04 | 2.55e-04 |
| 0.499 | 3.51e-04 | 7.43e-01 | 4.67e-04 | 4.38e-04 | 2.55e-04 |
| 0.371 | 1.08e-03 | 7.07e-01 | 3.08e-01 | 4.64e-01 | 2.60e-04 |
| 0.250 | 3.52e-04 | 6.12e-01 | 4.60e-04 | 5.37e-01 | 2.56e-04 |
| 0.137 | 8.44e-04 | 4.08e-01 | 3.05e-01 | 4.42e-01 | 2.70e-04 |

四种方法按表列顺序分别通过 4、1、3、2 个位置。Tree-VS 在 0.371 处锁参失败，统一收紧后最大全路径误差为 2.70e-04。这组数据支持局部加密可以缓解位置敏感性，同时显示容差设置仍然重要。

图 8 的自由度按各程序报告的演化状态计数。Tree-VS 取 $128N_{\rm leaf}+8S$ 的峰值，$S$ 为竖直分段数。Single 取 $3N_xN_z$，Uniform 和 Mapped 取两通道系数数组的元素总数。壁面闭合变量和工作区另计，因此状态规模与峰值内存不能互相换算。

![图 8：五个离散位置分组显示，组内水平错开放置。右两图保留锁参通过点，失败时改用同位置恢复配置。](../../../assets/tree-vs/figures/fig08_position_mechanism_cn.svg){width="8621" height="3465"}

### 6.4 精度扫描与六个检查点 {#zh-sec-6-4}

光滑算例 `roll` 保留四种方法的完整精度扫描。下表在各方法已测样本内，选出满足指定门槛的最短运行时间。未在样本之间插值。

| 目标误差 | Tree-VS 秒 | Single 秒 | Uniform 秒 | Mapped 秒 |
| --- | --- | --- | --- | --- |
| 0.005 | 0.779 | 0.169 | 0.194 | 0.0946 |
| 0.001 | 1.1 | 0.307 | 0.229 | 0.128 |
| 0.0005 | 1.21 | 0.671 | 0.779 | 0.16 |
| 0.00025 | 1.4 | 1.34 | 1.32 | 0.235 |

三个局部算例的传统方法各测一个粗点，并复用标准门槛的测量。Tree-VS 各测八点，联合改变步数与树容差，高档使用 `eps_fgt=1e-10`、`iprec_fmm=4`。图中标记全部实测点，连线按耗时递增连接误差继续下降的点。

![图 9：局部羽流的 42 个实测点。虚线为常规门槛，底部标注各算例最小路径误差及其耗时。](../../../assets/tree-vs/figures/fig09_precision_scaling_cn.svg){width="8645" height="3470"}

**表 6.3** Tree-VS 路径误差最低的实测配置

| 算例 | 步数 | 容差 | 路径误差 | 末端误差 | 秒 | MiB | 叶盒 | 壁自由度 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `focus_quarter` | 48 | 1e-05 | 9.86e-06 | 3.48e-06 | 9.92 | 97.8 | 1168 | 2846 |
| `dual_plume` | 48 | 1e-05 | 1.18e-05 | 7.42e-06 | 24.4 | 126 | 2212 | 5390 |
| `staggered_triple` | 48 | 1e-05 | 1.04e-05 | 5.66e-06 | 33.8 | 135 | 2548 | 5942 |

表 6.3 中的耗时对应更严格的误差。三个局部算例在 $10^{-3}$ 以下没有传统方法的同档扫描，故不能把不同精度的计时比解释成同精度加速。24 组高精度数据见 `tree_vs_high_precision.csv`。

**标准配置的末端观测量与最差检查点**

| 算例 | Re / 参考 | 下壁 Nu / 参考 | 最差检查点 | 路径误差 | 末端误差 |
| --- | --- | --- | --- | --- | --- |
| `roll` | 35.428 / 35.424 | 4.0358 / 4.0342 | 4 | 3.28e-04 | 2.11e-04 |
| `staggered_triple` | 0.52577 / 0.5258 | 0.83328 / 0.83333 | 2 | 7.32e-04 | 1.70e-04 |
| `plume_ascend` | 5.3474 / 5.3486 | 0.94703 / 0.94704 | 1 | 8.66e-04 | 2.76e-04 |

![图 10：上排为 Tree-VS 的 Re（绿）与下壁 Nu（红），空心点为参考值。下排为速度和温度误差的较大者。各方法在同一检查点略作水平错位。](../../../assets/tree-vs/figures/fig10_observables_checkpoints_cn.svg){width="8580" height="4522"}

### 6.5 时间阶、空间容差与交叉控制 {#zh-sec-6-5}

在光滑算例 `center` 上使用 `iprec_fmm=4` 和 `eps_fgt=1e-11`。时间扫描固定树容差为 2.56e-08。连续二分步长后，末端联合误差的观测阶为 2.931–2.962。空间扫描固定 384 步，将树容差从 0.01 收紧至 5.12e-09。容差与网格宽度之间没有固定比例，因此不把对容差的对数斜率解释为网格阶。

| 步数 | 时间步长 | 路径误差 | 末端误差 | 时间阶（末端） |
| --- | --- | --- | --- | --- |
| 12 | 5.00e-04 | 4.30e-05 | 2.84e-05 | – |
| 24 | 2.50e-04 | 6.38e-06 | 3.72e-06 | 2.931 |
| 48 | 1.25e-04 | 9.45e-07 | 4.84e-07 | 2.945 |
| 96 | 6.25e-05 | 1.28e-07 | 6.21e-08 | 2.962 |

将时间末档的树容差进一步收紧至 5.12e-09，路径误差的绝对变化为 7.88e-13。在空间末档，192 步时路径误差为 1.85e-08，384 步时为 5.68e-09，末端误差为 1.02e-09。这表明最紧空间档仍受时间离散影响。

![图 11：步长与容差扫描。右图的 Δ 为收紧树容差或减半步数带来的路径误差绝对变化。](../../../assets/tree-vs/figures/fig11_convergence_cn.svg){width="8474" height="3298"}

### 6.6 上升羽流、动态网格与守恒收支 {#zh-sec-6-6}

`plume_ascend` 用 54 步推进至 $6\times10^{-5}$。初始叶盒 223 个，峰值 514 个出现在第 29 步，最终保留 475 个。换树 14 次，共分裂 135 个父盒、合并 51 组子盒，满足 $N_f=N_0+3(N_s-N_m)$。温度扰动平方的竖直重心由 0.01298 升至 0.02162。

图 12 末帧窗口的采样范围是 -0.00115 至 0.03437。负扰动幅度达到正峰值的 3.35%。蓝色表示低于静止导热剖面的温度。箭头长度按每帧箭头采样中最大速率的平方根归一，初始速度为零。

![图 12：上排为局部温度扰动和速度，虚线为扰动平方重心。带符号平方根色标保留正负值。下排为叶盒与 10%、50%、90% 等值线。](../../../assets/tree-vs/figures/fig12_plume_snapshots_cn.svg){width="8211" height="4863"}

令 $K=\tfrac12\int_D(u^2+w^2)$，$H=\int_D\theta$，$W=\mathrm{Ra}\,\mathrm{Pr}\int_Dw\theta$，$D_v=\mathrm{Pr}\int_D|\nabla\boldsymbol u|^2$。用复合 Simpson 求积 $\mathcal I$ 检查动能与热量收支。

$$
r_K=\Delta K+\mathcal I D_v-\mathcal I W,\qquad r_H=\Delta H-\mathcal I(Nu_0-Nu_1).
$$

动能相对残差以 $\max(|\Delta K|,\mathcal I|W|,\mathcal I D_v)$ 归一。热量同时给出绝对残差与按两壁总通量 $\mathcal I(|Nu_0|+|Nu_1|)$ 归一的残差，避免两壁通量接近时把微小净值当作尺度。表中列出所有接受态的最大界。

| 算例 | 动能相对 | 热量绝对 | 热量 / 总通量 | 叶内散度界 | 悬挂边跳跃界 | 滑移界 |
| --- | --- | --- | --- | --- | --- | --- |
| `hydro` | – | 2.89e-12 | 2.40e-10 | 0.00e+00 | – | 0.00e+00 |
| `center` | 2.27e-03 | 6.27e-11 | 5.22e-09 | 6.16e-13 | 1.15e-15 | 9.83e-17 |
| `pair` | 1.79e-03 | 2.28e-11 | 1.90e-09 | 8.94e-13 | 8.47e-16 | 1.09e-16 |
| `roll` | 1.93e-05 | 4.74e-08 | 2.08e-07 | 4.68e-10 | – | 4.87e-13 |
| `focus` | 2.05e-04 | 1.11e-09 | 5.87e-05 | 5.74e-09 | 2.91e-13 | 1.65e-14 |
| `focus_moved` | 2.05e-04 | 1.11e-09 | 5.87e-05 | 4.84e-09 | 4.30e-13 | 1.63e-14 |
| `focus_quarter` | 2.05e-04 | 1.11e-09 | 5.87e-05 | 4.19e-09 | 3.02e-13 | 1.45e-14 |
| `dual_plume` | 2.05e-04 | 3.46e-13 | 1.92e-08 | 4.80e-09 | 3.36e-13 | 1.51e-13 |
| `staggered_triple` | 3.62e-04 | 2.16e-10 | 1.20e-05 | 6.13e-09 | 3.89e-13 | 1.27e-13 |
| `plume_ascend` | 1.54e-05 | 7.36e-11 | 6.37e-07 | 4.27e-08 | 6.21e-12 | 9.32e-14 |

横线表示该项不适用。`hydro` 静水的动能残差和归一化分母都为零。`hydro` 和 `roll` 没有悬挂边。法向跳跃的检查仅覆盖 2:1 悬挂边，共 32404 个半边样本，包含同一条边在不同步的重复检查。散度界和滑移界取对应 Chebyshev 系数绝对值之和。

采用净收支尺度 $\max(|\Delta H|,\mathcal I|Nu_0-Nu_1|)$ 时，`roll` 与 `dual_plume` 的热量相对残差分别为 1.02 和 0.854。这两个算例正负通量显著抵消。具体分母和积分量保留在 `conservation_budget.csv`，各双步窗口见 `conservation_steps.csv`。

`roll` 的热储量变化为 1.12e-09，两壁净热量积分为 -4.63e-08。两项异号，故净收支相对缺陷超过 1，不能从总通量归一后的较小值推断净收支也精确。

![图 13：上升羽流的网格与收支。右下图给出双步收支残差绝对值和逐步速度界，纵轴在零附近线性。第 0 步速度界为零，收支由第 2 步起每两步计算一次。](../../../assets/tree-vs/figures/fig13_plume_dynamics_cn.svg){width="8370" height="4459"}

### 6.7 旧版复核与当前版本的一致性 {#zh-sec-6-7}

`legacy_crosscheck.csv` 的 37 行覆盖八个旧算例。原始验收将修复前缓存与 `rb_forced_benchmark` 比较，路径误差最大差为 9.68e-12，满足 $10^{-9}$ 要求。新版加强了初温分辨率和粗化历史检查，可能改变起始树、启动次数和误差。新版 S4 与旧基准的最大路径误差变化为 9.41e-06。下表单独报告这一变化，当前算法的阶段一致性见第 6.1 节。

| 算例 | 旧控叶数 | 当前叶数 | 旧路径误差 | 当前 S4 | 绝对变化 |
| --- | --- | --- | --- | --- | --- |
| `hydro` | 16 | 16 | 2.64e-10 | 2.64e-10 | 2.64e-15 |
| `center` | 100 | 136 | 2.59e-04 | 2.59e-04 | 1.96e-08 |
| `pair` | 151 | 223 | 2.57e-04 | 2.57e-04 | 3.61e-09 |
| `roll` | 64 | 64 | 3.28e-04 | 3.28e-04 | 1.22e-12 |
| `focus` | 262 | 304 | 3.58e-04 | 3.51e-04 | 7.62e-06 |
| `focus_moved` | 262 | 304 | 3.58e-04 | 3.51e-04 | 7.62e-06 |
| `focus_quarter` | 262 | 304 | 3.56e-04 | 3.52e-04 | 4.13e-06 |
| `dual_plume` | 466 | 538 | 5.54e-04 | 5.45e-04 | 9.41e-06 |

传统方法和峰值叶盒数未变的 Tree-VS 共 27 行仍要求路径误差差值小于 $10^{-9}$。冷启动的壁面构建、闭合与 Krylov 步数必须与旧仓一致。全树求值次数等于启动求值次数加两倍闭合次数再加 Krylov 步数，因此跨版本全树次数差必须恰好等于启动次数差。下表各列均为新版减旧仓。

| 算例 | 启动求值变化 | 全树求值变化 | 构建变化 | 闭合变化 | 迭代变化 |
| --- | --- | --- | --- | --- | --- |
| `roll` | 0 | 0 | 0 | 0 | 0 |
| `focus` | -1 | -1 | 0 | 0 | 0 |
| `focus_moved` | -1 | -1 | 0 | 0 | 0 |
| `focus_quarter` | -1 | -1 | 0 | 0 | 0 |
| `dual_plume` | -1 | -1 | 0 | 0 | 0 |

## 7. 结论与选型建议 {#zh-sec-7}

全域光滑且存在显著速度的三个算例中，Mapped 适合追求短耗时。高 Ra 窄羽流分布在面板内部或多个位置时，Tree-VS 能把自由度集中在随时间变化的局部区域。若内存受限，仍应查看表 6.2，因为接缝附近的映射网格可能更省内存。

对新初值，先检查初温、扩散层和两套壁面历史的分辨率，再比较最差检查点与末端误差。时间与空间容差应分别控制。本文的性能结论限于所测参数、单线程平台与有限时间区间。

相关笔记　[求解流程简述](tree-vs-brief.md) · [算法推导与实现](tree-vs-notes.md)

<!-- zdd-lang:en -->

## Abstract {#en-abstract}

For two-dimensional Rayleigh–Bénard convection with horizontal periodicity and two stationary walls, the wall velocity is prescribed while the wall vorticity evolves with the flow. Tree-VS advances temperature and volume vorticity on a balanced quadtree. A one-dimensional partition induced by the leaves carries the mean flow. Each wall leaf supplies an eight-node panel, and the no-slip condition determines its density. Closure combines a local heat double layer, masked Poisson evaluations and right-preconditioned GMRES. Velocity follows from the curl of a piecewise $C^1$ streamfunction.

All four solvers met the six-checkpoint tolerance $E_{path}\le 10^{-3}$ on all ten standard cases. The largest of the 40 errors was 9.12e-04. The mapped method had the lowest median time for `center`, `pair` and `roll`. Tree-VS had the lowest median on the six localized high-Ra cases, with a speedup of 1.28–24.13× over the mapped solver. Eight Tree-VS configurations per case on three plume problems yielded best path errors between 9.86e-06 and 1.18e-05. The high-accuracy extension covers Tree-VS alone, so a four-solver ranking at that tolerance remains open.

## 1. Introduction {#en-sec-1}

Narrow plumes may occur near a periodic seam, inside a fixed panel or at several locations on both walls. With real Chebyshev discretizations in both coordinates, the highest resolution of a single domain occurs near the endpoints. In a panel method it depends on panel placement. Translating the same initial condition isolates this geometric sensitivity from the physical length scales.

Local refinement follows temperature and vorticity gradients and introduces three numerical problems.

- **Horizontal averaging on non-strip-aligned trees**: channel vorticity–streamfunction formulations repeatedly extract horizontal means. At any height $z$, a locally refined quadtree contains deep fine leaves inside plumes alongside wide coarse leaves in the quiescent far field. Splitting coarse leaves to match the finest vertical level destroys 2D sparsity, whereas interpolating the piecewise mean profile back into a single coarse-leaf polynomial breaks projection idempotence.
- **Divergence-free velocity recovery across 2:1 hanging faces**: leafwise Poisson values differentiated independently produce mismatched tangential derivatives across 1-to-2 hanging interfaces, introducing normal mass-flux jumps.
- **Wall vorticity closure without prescribed Dirichlet data**: physical walls prescribe velocity no-slip rather than wall vorticity. Explicitly assembling the dense coupling matrix between wall unknowns and the global Poisson operator would demand thousands of elliptic solves per step.

We first derive the closure and the tree discretization. Four-stage ablations, a common-error comparison, translations, accuracy sweeps and convergence tests then examine their behavior. The timings refer to the modern Fortran solvers. Independent fixed-form ports are checked separately.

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

## 3. Quadtree Discretization and Incompressible Adaptations {#en-sec-3}

The domain uses a periodic 2:1 balanced quadtree $\mathcal{T}$. Each leaf of width $h_b=2^{-\ell_b}$ carries a tensor polynomial in $\mathbb Q_7$ at $8\times8$ first-kind Chebyshev roots. Quadratic transport uses $16\times16$ oversampling. Two-dimensional evolution takes place on the tree, with a separate observation grid used only for error evaluation. Subscript $h$ denotes discrete operators.

Initial refinement checks the oversampled field, center, corners and nine probes around each Gaussian, together with bounds on envelope width, frequency and vertical power. A nonzero wall load also requires a normal node inside the diffusion length. Unresolved data at the level limit trigger an error. Dynamic refinement monitors modal tails and source truncation. Coarsening projects four children in physical $L^2$ and checks the loss on the original nodes. Separate tests cover volume vorticity, temperature, historical loads, mean profiles and both wall histories, so a large field cannot mask a small one.

The volume heat step in `rb_vs_heat` and `rb_compact_heat` uses tree Gaussian convolution and a correction for the second normal derivative. For diffusivity $d$ and step $h$, the correction includes horizontal periodic copies and odd normal images inside radius $6.8\sqrt{4dh}$. If $z$ is the distance to the source wall, the normal distances are $2j+z$ and $2(j+1)-z$ with opposite signs. The wall-vorticity double layer separately requires $6.8\sqrt{4\mathrm{Pr}h}<1$.

- **Channel Poisson solver `MOI-FMM` ($K_h$)**: projects leaf $\mathbb{Q}_7$ sources onto the 36-term total-degree-7 space $\mathbb{P}_7$ via local $64\times 64$ mass-orthogonal projection and solves $-\Delta\psi = f$ with horizontal periodicity and $\psi|_{z=0,1}=0$. Only two entry points are used: full-tree evaluation `moi_fmm_apply`, which returns $\psi_h$ on all leaves, and dual-masked sparse evaluation `moi_fmm_apply_sparse`, which aggregates multipoles solely from active source leaves and evaluates potentials solely on active target leaves.

Beyond standard scalar heat transport on a quadtree, the incompressible channel system (2.3)–(2.4) requires only two specialized adaptations.

### 3.1 Strip-Free Horizontal-Mean Pairing {#en-sec-3-1}

Evaluating $\mathcal{Q}_x[\cdots]$ in $S_\omega$ and $\mathcal{M}_x(uw)$ in $S_{\bar{u}}$ requires horizontal integration $\bar{F}(z) = \int_0^1 F_h(x,z)\,dx$. On a locally refined quadtree, narrow plumes contain deep fine leaves while the far field at the same height $z$ is covered by large coarse leaves. Splitting every coarse leaf across the channel width would destroy 2D locality, whereas interpolating the piecewise degree-7 profile $\bar{F}(z)$ back into a single degree-7 polynomial on an unsplit coarse leaf introduces truncation error and breaks projection idempotence.

Sorting the distinct vertical leaf endpoints defines intervals $I_s$ with eight root values each. An eight-point Fejér rule integrates each leaf horizontally. Restricting the resulting degree-seven polynomial to every covered interval yields $g_h=-\mathcal{M}_{x,h}F_h$. The peak interval count ranged from 20 to 33 across the six localized benchmarks.

Storing every zero-horizontal-mean field as the pair $(F_h, g_h)$—an unmodified 2D leaf field $F_h$ plus its 1D segment correction $g_h$—provides two direct benefits:

1. Repeating the same deterministic sum gave a maximum projection idempotence defect of 6.94e-18 over ten cases.
2. The two-dimensional Poisson step acts on $F_h$. The one-dimensional correction satisfies $-b_h^{\prime\prime}=g_h$ with homogeneous Dirichlet data. It and $\overline\Psi_h(z)=\int_0^z\bar u_h(\zeta)d\zeta$ follow by integrating the piecewise polynomials.

### 3.2 Piecewise $C^1$ Hermite–Chebyshev Curl Reconstruction Across 2:1 Hanging Faces {#en-sec-3-2}

Given the composite streamfunction $\Psi_h = K_h F_h + b_h + \overline{\Psi}_h$, recovering velocity via $(u,w) = (\partial_z\Psi, -\partial_x\Psi)$ leaf-by-leaf would create mismatched tangential derivatives across 2:1 hanging faces $E = e_1 \cup e_2$ where one coarse leaf meets two fine leaves, causing normal velocity jumps $\boldsymbol{u}\cdot\boldsymbol{n} = -\partial_{\boldsymbol{\tau}}\Psi$.

Each $\mathbb Q_7$ leaf polynomial can be expressed through vertex values, first and mixed derivatives, remaining trace and normal-derivative data on the edges, and interior degrees of freedom. Equal-level edges share traces. At a 2:1 interface the coarse degree-seven trace and its normal derivative restrict to both half edges. On a wall the streamfunction is constant and its normal derivative vanishes.

Because coarse and fine sides share the exact same continuously differentiable degree-7 streamfunction trace along every interface, differentiating the stitched streamfunction $\widetilde{\Psi}_{h,b} \in \mathbb{Q}_7(\Omega_b)$ locally via $\boldsymbol{u}_{h,b} = (\partial_z\widetilde{\Psi}_{h,b},\, -\partial_x\widetilde{\Psi}_{h,b})^\top$ simultaneously guarantees:

1. Pointwise algebraic incompressibility $\nabla\cdot\boldsymbol{u}_{h,b} = \partial_{xz}\widetilde{\Psi}_{h,b} - \partial_{zx}\widetilde{\Psi}_{h,b} \equiv 0$ at all quadrature points inside every leaf;
2. Normal velocity is continuous across conforming and 2:1 interfaces. The largest measured jump bound over all tested hanging segments was 6.21e-12.
3. Exact wall no-slip and impermeability $u_h|_{z=0,1} = w_h|_{z=0,1} = 0$.

## 4. 1D Wall No-Slip Closure, Split Preconditioning, and Step Pipeline {#en-sec-4}

### 4.1 Physical Locality and Fast Iterative Architecture {#en-sec-4-1}

$\mathcal R_h$ in (2.7) uses the outward source normal. The implementation and Figs. 1 and 2 use the positive heat kernel $-\mathrm{Pr}\,\partial_{\nu_\eta}\mathcal G_{\mathrm{Pr}}$ and wall vorticity $g=-\mu$. This wall field is distinct from the one-dimensional correction $g_h(z)$. The known temporal history enters $\omega_{\mathrm{known},h}$. Let $R_h$ denote the discrete response to the unknown end-of-step wall density in panel coordinates $\boldsymbol x$. The closure becomes

$$A_h\boldsymbol x=-C_h K_h\omega_{\mathrm{known},h},\qquad A_h=C_h K_h R_h.$$

Set $\sigma_h=\sqrt{4\mathrm{Pr}\,h}$. The heat double layer deposits vorticity only inside the cutoff band. At $6.8\sigma_h$ the Gaussian factor is about $8.3\times10^{-21}$. Each GMRES product $C_h K_h R_h z$ uses a near-wall source mask and a wall target mask. The known right-hand side uses all sources and wall targets. One full solve after convergence supplies an independent residual check and the velocity reconstruction.

![Figure 1: One update and a schematic 2:1 balanced tree.](../../../assets/tree-vs/figures/fig01_workflow_en.svg){width="10000" height="4860"}

### 4.2 Orthonormal 1D Wall-Panel Basis and Desingularized Thermal DLP $R_h$ {#en-sec-4-2}

Extracting the $N_{\text{bot}}$ leaves touching $z=0$ and $N_{\text{top}}$ leaves touching $z=1$, ordered by increasing $x$, defines $N_{\text{wall}} = N_{\text{bot}} + N_{\text{top}}$ 1D wall panels that directly reuse each leaf's $8$ horizontal Chebyshev root nodes.

A Cholesky factorization of the physical mass matrix orthonormalizes the eight panel coordinates. Fluctuating vorticity has zero mean on each wall. Two Householder reflections remove the constant directions, leaving $8N_{\mathrm{wall}}-2$ coordinates. Restricting the inward derivative of the streamfunction to the wall and projecting onto these coordinates defines $C_h$.

The wall density has a leading $\sqrt t$ term at rest. For normalized within-step time $s$, the four columns of the double-layer table carry $1-s$, $s$, $s(s-1)/2$ and $\sqrt{s}-s$. The second column multiplies the unknown endpoint density. The remaining columns contribute to the right-hand side.

With $a=\Delta z/\sigma_h$, the substitution $\eta=a\cosh t$ yields a common horizontal Gaussian width $\rho(t)=\sigma_h/\cosh t$ at all eight heights. Stage 4 subdivides the transformed interval and applies a 17-point Clenshaw–Curtis rule on each part. Tables are reused by relative geometry.

### 4.3 Real-Space Split Right Preconditioner and History-Defect Warm-Started GMRES {#en-sec-4-3}

To solve $A_h \boldsymbol{x}^{(n)} = \boldsymbol{b}^{(n)}$ ($\boldsymbol{b}^{(n)} = -C_h K_h \omega_{\text{known},h}^{n+1}$), the exact residual operator $A_h$ is separated strictly from the real-space right preconditioner $P_h \approx A_h$:

- **Periodic-strip kernel polynomial expansion**: the inward wall-normal derivative of $K = (-\Delta_D)^{-1}$ equals the analytical periodic-strip Poisson boundary kernel $K_{\text{strip}}(d,\eta)$ on $[0,1)\times[0,1]$. Isolating its primary singular term $P(\eta) = \frac{1}{2}\sinh(2\pi\eta)/(\sinh^2(\pi\eta) + \sin^2(\pi d))$ leaves a shifted cross-wall image series that converges geometrically in $D = \sin^2(\pi d)$ with ratio $\le 1/\sinh^2(\pi) < 0.0075$, reaching double precision at degree 7 without inner-loop hyperbolic calls. Well-separated same-wall panel pairs (gap $> 2\times$ source radius) are evaluated via $6\text{--}28$-term complex cotangent harmonic moments in a single matrix product, while near-field blocks are hashed by dyadic geometry.

Same-wall blocks are assembled before hierarchical factorization. Blocks larger than 176 use ACA with three deterministic residual probes, tolerance $5\times10^{-11}$ and rank cap 64. Failed compression falls back to pivoted LU. If the clearance $\delta$ from heat support to the opposite wall is at least 0.16, cross-wall blocks use $r=\lceil31/\operatorname{asinh}(2\delta)\rceil$ interpolation points and a low-rank correction. A smaller gap triggers a dense two-wall factorization. Only the right preconditioner uses this compression. The discrete operator defines the final residual.

- **History-defect warm start**: exploiting temporal continuity of wall vorticity, right-preconditioned GMRES starts from

<div id="en-eq-4-1" markdown="1">
$$
\boldsymbol{x}_0^{(n)} := P_n^{-1}\boldsymbol{b}^{(n)} + \Pi_{n\leftarrow n-1}\Big(\boldsymbol{x}^{(n-1)} - P_{n-1}^{-1}\boldsymbol{b}^{(n-1)}\Big),
\tag{4.1}
$$
</div>

The history correction in (4.1) transfers by physical panel projection followed by removal of the constant on each wall. A zero right-hand side bypasses the warm start and Krylov steps. For a nonzero right-hand side the recurrence must satisfy $|g_{k+1}|\le2\times10^{-13}\|b\|_2$, including at the iteration limit. An independent projected trace check follows the full-tree solve.

The independent full-tree check precedes velocity reconstruction. It rejects a projected trace norm $e>2\times10^{-8}\|b\|_2+10^{-13}$. On nonzero benchmark right-hand sides, the maximum recomputed ratio $e/\|b\|_2$ was 5.37e-13. The GMRES stopping test applies to the rotated least-squares residual.

The last `staggered_triple` frame contains 148 bottom panels and 77 top panels. Of the 853 leaves, 506 enter the source mask and 225 the target mask. The largest Stage 4 iteration count per closure was 2 across the seven ablation cases.

![Figure 2: Wall traces and panel ends for the triple plume. Right, final leaf counts and iteration shares with total closures above each bar.](../../../assets/tree-vs/figures/fig02_wall_closure_mechanics_en.svg){width="8708" height="4976"}

### 4.4 Single-Step Time-Marching Pipeline and Complexity Ledger {#en-sec-4-4}

For a smooth integrand, the two-node left Radau rule has local quadrature error $O(h^4)$. Its nodes are $0,2/3$ and its weights are $1/4,3/4$. Grouping the left-end load with the initial value gives

<div id="en-eq-4-2" markdown="1">
$$
q^{n+1} = H_d(h)\!\left(q^n + \frac{h}{4}g(t_n)\right) + \frac{3h}{4}\,H_d\!\left(\frac{h}{3}\right)g\!\left(t_n + \frac{2}{3}h\right).
\tag{4.2}
$$
</div>

Transport loads are extrapolated to $2h/3$, while buoyancy uses a thermal substep evaluated there. The first two horizontally varying steps include at least one correction. Calls per accepted step therefore depend on corrections and changes of mesh.

| Work | Call count | Implementation |
| --- | --- | --- |
| Initial propagation | 2 thermal and 1 vorticity | `rb_vs_heat` |
| Each predictor or correction | 2 thermal, 1 vorticity, 1 closure | `rb_vs_solver` |
| Each closure | Sparse $1+I_{init}+k$, full 1 | `rb_vs_wall` |
| Remesh | Transfer volume and histories, repeat closure | `rb_vs_mesh` |

These counts apply to horizontally varying Stage 4 problems. $I_{init}$ indicates an initial residual evaluation and $k$ counts GMRES steps. Startup checks are separate. Fixed-order tree operations alone do not establish linear complexity for a full step. With $S$ vertical intervals, dense mean-flow heat matrices use $O(S^2)$ storage and work. A wall with $m$ degrees of freedom requires $O(m^2)$ initial assembly space. Rebuild frequency and compression rank affect total cost.

## 5. Baseline Solvers and Benchmark Protocol {#en-sec-5}

### 5.1 Three Pure Double-Chebyshev Baseline Solvers {#en-sec-5-1}

All four programs run single-threaded on AMD Ryzen 9 7940H under Windows. Modern modules use GNU Fortran 16.1.0 with `-O3 -ffp-contract=off -std=f2018`. Both horizontal and vertical discretizations use real Chebyshev polynomials.

1. **`Base-SingleCheb` (Single-domain coupled double-CGL spectral solver)**: discretizes $D$ on one $N_x \times N_z$ Chebyshev–Gauss–Lobatto grid using real periodic singular-value-paired horizontal modes and a second-order Crank–Nicolson / Adams–Bashforth (CN–AB2) pressure Schur complement. It avoids subdomain interfaces, but horizontal nodes cluster as $O(N_x^{-2})$ only at the periodic seam $x\in\{0,1\}$ and coarsen to $O(N_x^{-1})$ across $x\in(0.15, 0.85)$.
2. **`Base-UniformCheb` (Uniform dyadic multidomain divergence-free spectral-element solver)**: partitions $D$ into $2^\ell \times 2^\ell$ equal CGL panels and advances in a piecewise $C^1$ antiderivative divergence-free Galerkin basis via the 8-stage 5th-order `ARK548L2SA` IMEX scheme. It is position-uniform and pointwise divergence-free, measuring the cost of non-adaptive uniform refinement.
3. **`Base-MappedCheb-IMEX` (Two-panel rational-mapped Woodbury IMEX spectral solver)**: a high-performance spectral baseline tailored for boundary layers and localized plumes. Splitting $x$ into $[0,0.5]\cup[0.5,1]$ with bidirectional rational coordinate stretching $(b_x, b_z)$ in an exact modal divergence-free basis, it exploits the low-rank vertical second-derivative structure via rank-$\le 6$ Woodbury solves to couple viscosity, thermal diffusion, no-slip, and linear buoyancy implicitly in $O(6M_x M_z)$ work. It clusters densely at $x\in\{0, 0.5, 1\}$ but loses horizontal clustering inside half-panel interiors or multi-plume configurations.

Grid placement and tolerance both affect these comparisons. We therefore report time and memory at a common error threshold.

### 5.2 Benchmark Case Suite and Evaluation Metrics {#en-sec-5-2}

All test cases start from rest ($\boldsymbol{u}_0 = \boldsymbol{0}$) and fall into two physical groups: 4 low-$\mathrm{Ra}$ domain-filling smooth flows and 6 high-$\mathrm{Ra}$ localized narrow-plume / multiscale benchmarks (plus 2 non-dyadic translation points), summarized in Table 5.1. All executables read purely numerical input files without case-name branches or hardcoded masks.

**Table 5.1** Ten standard cases and two additional translations

| Regime Group | Case ID | $\mathrm{Ra}$ | $\mathrm{Pr}$ | Horizon $T$ | Initial Temperature Perturbation $\theta_0(x,z)$ | Primary Test Target |
| :--- | :--- | :---: | :---: | :---: | :--- | :--- |
| **Group I**<br>Low-$\mathrm{Ra}$ Smooth | `hydro` | $5\times 10^3$ | $0.7$ | $6\times 10^{-3}$ | Horizontally uniform stratification $0.02\sin(\pi z)$ | Hydrostatic balance & zero parasitic flow |
| | `center` | $5\times 10^3$ | $0.7$ | $6\times 10^{-3}$ | Centered Gaussian hot spot at $(0.5, 0.5)$, standard deviation $\sigma=0.055$ | Smooth coupled baseline & convergence order |
| | `pair` | $5\times 10^3$ | $0.7$ | $6\times 10^{-3}$ | Hot spot $(0.3, 0.4)$ & cold spot $(0.7, 0.6)$ ($\sigma=0.055$) | Asymmetric dipole interaction |
| | `roll` | $2.5\times 10^4$ | $1.0$ | $6\times 10^{-2}$ | Single-mode roll, horizontal wavenumber $k=1$ | Domain-filling roll & nonlinear overshoot |
| **Group II**<br>High-$\mathrm{Ra}$ Plumes | `focus` | $1.28\times 10^8$ | $1.2$ | $10^{-5}$ | Bottom narrow hot plume at $(0.999, 0.007)$, $\sigma=0.003$ | Periodic boundary seam $x\approx 1$ |
| | `focus_moved` | $1.28\times 10^8$ | $1.2$ | $10^{-5}$ | Bottom narrow hot plume at $(0.499, 0.007)$, $\sigma=0.003$ | Two-panel mid-seam $x\approx 0.5$ |
| | `focus_quarter` | $1.28\times 10^8$ | $1.2$ | $10^{-5}$ | Bottom narrow hot plume at $(0.250, 0.007)$, $\sigma=0.003$ | Half-period panel interior (quarter point) |
| | `shift_0371` / `shift_0137` | $1.28\times 10^8$ | $1.2$ | $10^{-5}$ | Same plume shifted to $x_0 = 0.371$ and $x_0 = 0.137$ (Sec. 6.3) | Non-dyadic panel-interior sensitivity to shifts |
| | `dual_plume` | $1.28\times 10^8$ | $1.2$ | $10^{-5}$ | Bottom hot $(0.25, 0.007)$ + top cold $(0.73, 0.993)$ ($\sigma=0.003$) | Concurrent opposing-wall plumes |
| | `staggered_triple` | $2.0\times 10^8$ | $1.0$ | $10^{-5}$ | Bottom hot $(0.18, 0.007), (0.82, 0.007)$ + top cold $(0.63, 0.993)$ ($\sigma=0.0024$) | Three staggered ultra-narrow plumes |
| | `plume_ascend` | $3.2\times 10^8$ | $1.0$ | $6\times 10^{-5}$ | Strong hot plume at $(0.31, 0.012)$ (center value $+0.32,\ \sigma=0.0035$) | Mushroom-cap ascent & dynamic split/merge |

The initial disturbance is a sum of terms. Each uses the signed periodic distance $d=x-x_0-\lfloor x-x_0+1/2\rfloor$. A term with zero envelope width omits the exponential factor.

$$\theta_{0,j}=A\sin^p(\pi z)\cos(2\pi k d)\exp\left(-\frac{d^2+(z-z_0)^2}{2\sigma^2}\right).$$

The `hydro` and `roll` cases have no envelope. The former is given in Table 5.1 and the latter uses $(A,p,k,x_0)=(0.03,1,1,0.19)$. Both `center` and `pair` have $p=2$ and $k=0$, with $A=0.04$ for `center` and $0.04,-0.032$ for the two terms in `pair`. The localized cases have $p=1$, $k=0$ and $A\sin(\pi z_0)=\pm0.16$ at each Gaussian center, except `plume_ascend` with $+0.32$.

The independent reference uses high-order Chebyshev discretization and ETDRK4 time integration. Separate spatial and temporal refinements changed sampled fields by at most 1.89e-10 across standard and translated cases. This self-convergence check does not certify an absolute bound against the exact solution.

- **Full-path relative error**: at $6$ equally spaced checkpoints $t_m = mT/6$ ($m=1,\dots,6$), relative $L^2(D)$ velocity and temperature errors $e_{\boldsymbol{u}}(t_m),\ e_\theta(t_m)$ are integrated by composite Clenshaw–Curtis quadrature (`hydro` uses absolute velocity $L^2$ norm since $\boldsymbol{u}_* \equiv \boldsymbol{0}$). Full-path error is $E_{\text{path}} := \max_{1\le m\le 6}\max\{e_{\boldsymbol{u}}(t_m), e_\theta(t_m)\}$, end-of-step error is $E_{\text{final}} := \max\{e_{\boldsymbol{u}}(T), e_\theta(T)\}$, and the uniform feasibility threshold is $E_{\text{path}} \le 10^{-3}$.
- **Clean wall-clock runtime and peak memory**: each configuration executes 1 diagnostic observation pass plus 3 I/O-free timing processes. Reported runtime is the median of three internal 64-bit wall-clock measurements, and peak memory is the maximum OS working-set peak (`PeakWorkingSetSize`) across the three timing processes.

Single, Uniform and Mapped denote the three baselines above. The abbreviated case names `moved`, `quarter`, `dual`, `triple` and `ascend` refer to the corresponding entries in Table 5.1. Timings exclude offline reference generation and plotting.

The 152 distinct configurations include 68 cached baseline measurements. The new campaign covered 84 Tree-VS configurations with 84 observations and 252 timing processes. The first and last new processes spanned 2.01 hours, including gaps. The separate `archive_span_seconds` field in `summary.json` spans both campaigns. During part of the run other cores handled accuracy tests or compilation, which may affect timings.

## 6. Numerical Experiments and Results {#en-sec-6}

### 6.1 Four-stage ablation and remeshing costs {#en-sec-6-1}

Each of seven cases runs through four stages with the same case parameters. S1 uses the legacy Poisson kernel with full solves and cold starts. S2 switches to cached Poisson plans. S3 enables masked evaluations and warm starts. S4 adds split wall preconditioning, compact storage and workspace reuse. The four time columns are in seconds.

| Case | S1 | S2 | S3 | S4 | S1/S4 | Setup gain | Iterations S1 → S4 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `roll` | 4.556 | 2.861 | 2.680 | 1.276 | 3.57× | 5.50× | 486 → 191 |
| `focus` | 2.590 | 1.554 | 1.670 | 0.585 | 4.43× | 7.17× | 51 → 32 |
| `focus_moved` | 2.757 | 1.690 | 1.281 | 0.503 | 5.48× | 8.61× | 51 → 32 |
| `focus_quarter` | 2.285 | 1.393 | 1.340 | 0.439 | 5.20× | 8.28× | 51 → 32 |
| `dual_plume` | 4.783 | 2.991 | 2.957 | 0.803 | 5.96× | 14.93× | 51 → 32 |
| `staggered_triple` | 9.651 | 7.447 | 8.185 | 1.361 | 7.09× | 21.75× | 51 → 32 |
| `plume_ascend` | 20.259 | 13.936 | 16.260 | 4.034 | 5.02× | 14.74× | 210 → 136 |

The largest absolute change in path error from S1 to later stages was 3.77e-14. S4 accelerated the entire solve by 3.57–7.09× and wall setup by 5.50–21.75× relative to S1. A smaller Krylov count alone does not guarantee a faster run, particularly while S3 still constructs a dense preconditioner.

![Figure 3: Left, time relative to S1 in each case. Right, strict-grid peak memory on a logarithmic axis.](../../../assets/tree-vs/figures/fig03_ablation_stages_en.svg){width="8594" height="3568"}

**Strict-grid comparison at $E_{path}\le2.5\times10^{-4}$**

| Case | S1 s | S4 s | S1 MiB | S4 MiB | Reduction | S4 path error |
| --- | --- | --- | --- | --- | --- | --- |
| `roll` | 6.241 | 1.403 | 17.750 | 14.168 | 20.2% | 2.42e-04 |
| `focus_quarter` | 5.472 | 0.882 | 69.562 | 38.445 | 44.7% | 2.44e-04 |
| `dual_plume` | 14.520 | 1.063 | 134.020 | 55.965 | 58.2% | 2.28e-04 |
| `staggered_triple` | 31.221 | 2.681 | 143.672 | 55.508 | 61.4% | 1.93e-04 |

`plume_ascend` changed mesh 14 times over 54 steps. In the median-time S4 process, medians for remeshing and ordinary steps were 139.2 and 53.9 ms. Step 0 is initialization. Total wall setup fell from 7.265 to 0.493 s.

![Figure 4: Step times and setup costs for the rising plume. Other is total setup less the four timed parts.](../../../assets/tree-vs/figures/fig04_step_amortization_en.svg){width="8552" height="3226"}

### 6.2 Accuracy, time and memory on ten benchmarks {#en-sec-6-2}

**Table 6.1** Standard configurations. Each cell lists seconds and path error.

| Case | Tree-VS | Single | Uniform | Mapped |
| --- | --- | --- | --- | --- |
| `hydro` | **0.00987 / 2.64e-10** | 0.0193 / 3.00e-08 | 0.0107 / 5.09e-11 | 0.0234 / 1.30e-13 |
| `center` | 0.174 / 2.59e-04 | 0.299 / 7.56e-04 | 0.0742 / 3.17e-04 | **0.0515 / 2.01e-04** |
| `pair` | 0.314 / 2.57e-04 | 0.282 / 7.08e-04 | 0.0745 / 1.95e-04 | **0.0541 / 1.41e-04** |
| `roll` | 1.28 / 3.28e-04 | 0.671 / 4.16e-04 | 0.779 / 3.26e-04 | **0.235 / 1.53e-04** |
| `focus` | **0.585 / 3.51e-04** | 4.78 / 9.09e-04 | 11.7 / 4.67e-04 | 0.748 / 1.22e-04 |
| `focus_moved` | **0.503 / 3.51e-04** | 56.9 / 9.12e-04 | 11.5 / 4.67e-04 | 0.719 / 4.38e-04 |
| `focus_quarter` | **0.439 / 3.52e-04** | 33.9 / 9.12e-04 | 11.6 / 4.60e-04 | 8.97 / 6.25e-04 |
| `dual_plume` | **0.803 / 5.45e-04** | 41.1 / 9.09e-04 | 30.2 / 4.89e-04 | 19.4 / 4.07e-04 |
| `staggered_triple` | **1.36 / 7.32e-04** | 82.4 / 8.96e-04 | 87.6 / 3.59e-04 | 26.3 / 5.47e-04 |
| `plume_ascend` | **4.03 / 8.66e-04** | 43.5 / 4.80e-04 | 113 / 1.74e-04 | 10 / 1.47e-04 |

In `hydro` the velocity vanishes and Tree-VS performs no Krylov iterations. Its 9.87 ms runtime is atypical of smooth flow. Mapped leads on the other three smooth problems. For six localized cases Tree-VS achieved speedups of 8.17–113.16×, 20.07–64.32× and 1.28–24.13× over Single, Uniform and Mapped, respectively. Space and time parameters were tuned per solver. Passing errors may differ by an order of magnitude.

Figure 5 shows the full channel for the roll and lower-wall details for the two plume cases. The first two columns use separate maxima over the plotted region. Mesh edges come from accepted states. The horizontal temperature mean uses leaf quadrature and restriction to induced intervals. The right column scales each profile by its own peak magnitude. The headings give the physical scales of temperature and mean flow, so very small mean velocities can be distinguished from strong shear.

![Figure 5: Anomaly and mesh, then speed and direction. The middle titles give both window maxima in order. Right, mean profiles over full height with Chebyshev-angle spacing in the last two rows. Arrow length scales with the square root of speed.](../../../assets/tree-vs/figures/fig05_flow_fields_quadtree_en.svg){width="7908" height="7337"}

The whiskers in Fig. 6 span three timings. For `roll`, Tree-VS took 1.004–1.357 s. Across the six localized cases, the smallest ratio of the fastest Mapped run to the slowest Tree-VS run was 1.24. This range describes three observations under separate campaigns.

![Figure 6: Times and sample ranges at the common threshold. Right, Mapped median divided by Tree-VS median.](../../../assets/tree-vs/figures/fig06_benchmark_watershed_en.svg){width="8353" height="3661"}

**Table 6.2** Peak working set (MiB) and maximum Tree-VS sizes

| Case | Tree-VS | Single | Uniform | Mapped | Leaves | Wall DOFs |
| --- | --- | --- | --- | --- | --- | --- |
| `hydro` | 11.02 | 7.26 | 5.88 | 6.13 | 16 | 62 |
| `center` | 20.47 | 15.45 | 7.23 | 6.72 | 136 | 190 |
| `pair` | 28.29 | 15.48 | 7.22 | 6.71 | 223 | 270 |
| `roll` | 14.17 | 10.80 | 7.02 | 6.61 | 64 | 126 |
| `focus` | 31.95 | 175.14 | 144.25 | 13.51 | 304 | 598 |
| `focus_moved` | 31.93 | 737.02 | 144.26 | 13.52 | 304 | 598 |
| `focus_quarter` | 31.84 | 638.09 | 144.27 | 43.80 | 304 | 590 |
| `dual_plume` | 41.67 | 706.21 | 220.37 | 66.70 | 538 | 1078 |
| `staggered_triple` | 56.12 | 1125.57 | 351.79 | 80.61 | 853 | 1798 |
| `plume_ascend` | 39.90 | 499.43 | 339.31 | 32.92 | 514 | 1150 |

The memory comparison depends on geometry. Tree-VS used less peak memory than Mapped on `focus_quarter`, `dual_plume`, `staggered_triple`. Near a fixed panel seam the mapped grid can satisfy the threshold with few degrees of freedom.

![Figure 7: Peak memory and error versus memory. In the two right panels, connected filled markers are nondominated within each method. Open markers are dominated. The dashed line marks the standard threshold.](../../../assets/tree-vs/figures/fig07_memory_pareto_en.svg){width="8521" height="3440"}

### 6.3 Translation of the same bottom plume {#en-sec-6-3}

The locked scan changes only the initial center while retaining the grid, step count and tolerances of `focus`. On failure a baseline goes directly to its recovery configuration, without intermediate grid trials. A separate Tree-VS scan uses `tol_tree=2e-4` at all five positions.

| Center | Tree-VS | Single | Uniform | Mapped | Tree-VS tighter |
| --- | --- | --- | --- | --- | --- |
| 0.999 | 3.51e-04 | 9.09e-04 | 4.67e-04 | 1.22e-04 | 2.55e-04 |
| 0.499 | 3.51e-04 | 7.43e-01 | 4.67e-04 | 4.38e-04 | 2.55e-04 |
| 0.371 | 1.08e-03 | 7.07e-01 | 3.08e-01 | 4.64e-01 | 2.60e-04 |
| 0.250 | 3.52e-04 | 6.12e-01 | 4.60e-04 | 5.37e-01 | 2.56e-04 |
| 0.137 | 8.44e-04 | 4.08e-01 | 3.05e-01 | 4.42e-01 | 2.70e-04 |

In table order, the four methods passed 4, 1, 3 and 2 positions. Tree-VS missed the target at 0.371. Tightening its tolerance uniformly gave a worst path error of 2.70e-04. These samples show reduced sensitivity to location and a remaining dependence on tolerance.

Figure 8 uses each solver’s state size. Tree-VS reports the peak of $128N_{\rm leaf}+8S$ with $S$ vertical intervals. Single uses $3N_xN_z$. Uniform and Mapped count both channels in their coefficient arrays. Separate wall variables and workspaces preclude a direct conversion from these counts to memory.

![Figure 8: Five distinct positions with horizontal offsets within each group. The two right panels use passing locked runs or a recovery run at the same position.](../../../assets/tree-vs/figures/fig08_position_mechanism_en.svg){width="8601" height="3453"}

### 6.4 Accuracy sweeps and six checkpoints {#en-sec-6-4}

All four solvers were swept over accuracy on `roll`. Each entry below is the fastest measured time, in seconds, satisfying the threshold within that method. No interpolation was used.

| Target | Tree-VS s | Single s | Uniform s | Mapped s |
| --- | --- | --- | --- | --- |
| 0.005 | 0.779 | 0.169 | 0.194 | 0.0946 |
| 0.001 | 1.1 | 0.307 | 0.229 | 0.128 |
| 0.0005 | 1.21 | 0.671 | 0.779 | 0.16 |
| 0.00025 | 1.4 | 1.34 | 1.32 | 0.235 |

On each of the three localized cases, every baseline has a coarse point and its reused standard benchmark. Tree-VS uses eight configurations per case, changing steps and tree tolerance together. The finer settings use `eps_fgt=1e-10` and `iprec_fmm=4`. Markers show all measurements. Lines join successive improvements in error as cost rises.

![Figure 9: All 42 localized samples. The dashed line marks the standard threshold. Labels pair time and the smallest measured error.](../../../assets/tree-vs/figures/fig09_precision_scaling_en.svg){width="8619" height="3460"}

**Table 6.3** Measured Tree-VS configurations with the smallest path errors

| Case | Steps | Tol. | Path | Final | s | MiB | Leaves | Wall DOFs |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `focus_quarter` | 48 | 1e-05 | 9.86e-06 | 3.48e-06 | 9.92 | 97.8 | 1168 | 2846 |
| `dual_plume` | 48 | 1e-05 | 1.18e-05 | 7.42e-06 | 24.4 | 126 | 2212 | 5390 |
| `staggered_triple` | 48 | 1e-05 | 1.04e-05 | 5.66e-06 | 33.8 | 135 | 2548 | 5942 |

The times in Table 6.3 apply to tighter errors. The localized baseline sweeps do not cover targets below $10^{-3}$. A ratio across these different accuracies is therefore unsuitable as a matched-accuracy speedup. All 24 Tree-VS points appear in `tree_vs_high_precision.csv`.

**Final observables and worst checkpoints at standard settings**

| Case | Re / ref. | Bottom Nu / ref. | Worst index | Path | Final |
| --- | --- | --- | --- | --- | --- |
| `roll` | 35.428 / 35.424 | 4.0358 / 4.0342 | 4 | 3.28e-04 | 2.11e-04 |
| `staggered_triple` | 0.52577 / 0.5258 | 0.83328 / 0.83333 | 2 | 7.32e-04 | 1.70e-04 |
| `plume_ascend` | 5.3474 / 5.3486 | 0.94703 / 0.94704 | 1 | 8.66e-04 | 2.76e-04 |

![Figure 10: Top, Tree-VS Re in green and bottom Nu in red, with open reference markers. Bottom, larger field error at each checkpoint, offset slightly by method.](../../../assets/tree-vs/figures/fig10_observables_checkpoints_en.svg){width="8529" height="4506"}

### 6.5 Temporal order, spatial tolerance and cross-checks {#en-sec-6-5}

The smooth `center` test uses `iprec_fmm=4` and `eps_fgt=1e-11`. At a fixed tree tolerance of 2.56e-08, successive step halvings gave observed orders 2.931–2.962 in the combined final error. The space scan holds 384 steps and tightens the tree tolerance from 0.01 to 5.12e-09. The tolerance has no fixed relation to mesh width, so its logarithmic slope is not a grid order.

| Steps | Step size | Path error | Final error | Order (final) |
| --- | --- | --- | --- | --- |
| 12 | 5.00e-04 | 4.30e-05 | 2.84e-05 | – |
| 24 | 2.50e-04 | 6.38e-06 | 3.72e-06 | 2.931 |
| 48 | 1.25e-04 | 9.45e-07 | 4.84e-07 | 2.945 |
| 96 | 6.25e-05 | 1.28e-07 | 6.21e-08 | 2.962 |

Tightening the last time-scan tolerance to 5.12e-09 changed path error by 7.88e-13 in absolute terms. At the tightest space setting, 192 steps produced path error 1.85e-08. With 384 steps the path and final errors were 5.68e-09 and 1.02e-09. Time discretization still affects this endpoint.

![Figure 11: Time and space scans. At right, Δ is the absolute change in path error after tightening the tree tolerance or halving the step count.](../../../assets/tree-vs/figures/fig11_convergence_en.svg){width="8460" height="3267"}

### 6.6 Rising plume, remeshing and balance checks {#en-sec-6-6}

`plume_ascend` used 54 steps to reach $6\times10^{-5}$. The leaf count started at 223, peaked at 514 on step 29 and ended at 475. The 14 remeshes involved 135 parent splits and 51 sibling merges, satisfying $N_f=N_0+3(N_s-N_m)$. The vertical centroid of squared temperature anomaly rose from 0.01298 to 0.02162.

Final samples in the Fig. 12 window range from -0.00115 to 0.03437. The negative magnitude reaches 3.35% of the positive peak. Blue indicates temperatures below the conductive profile. Arrow length scales with the square root of speed relative to its sampled maximum in each frame. Initial velocity is zero.

![Figure 12: Local anomaly and velocity above measured leaves and 10%, 50% and 90% contours. The signed square-root color scale retains both signs. The dotted line marks the thermal centroid.](../../../assets/tree-vs/figures/fig12_plume_snapshots_en.svg){width="8189" height="4834"}

Write $K=\tfrac12\int_D(u^2+w^2)$, $H=\int_D\theta$, $W=\mathrm{Ra}\,\mathrm{Pr}\int_Dw\theta$ and $D_v=\mathrm{Pr}\int_D|\nabla\boldsymbol u|^2$. Composite Simpson integration $\mathcal I$ gives the kinetic and heat residuals

$$
r_K=\Delta K+\mathcal I D_v-\mathcal I W,\qquad r_H=\Delta H-\mathcal I(Nu_0-Nu_1).
$$

The kinetic scale is $\max(|\Delta K|,\mathcal I|W|,\mathcal I D_v)$. Heat is reported both as an absolute defect and relative to the total wall flux $\mathcal I(|Nu_0|+|Nu_1|)$. This avoids a nearly vanishing net flux as the sole denominator. The bounds are maxima over accepted states.

| Case | Kinetic rel. | Heat abs. | Heat / flux | Div. bound | Jump bound | Slip bound |
| --- | --- | --- | --- | --- | --- | --- |
| `hydro` | – | 2.89e-12 | 2.40e-10 | 0.00e+00 | – | 0.00e+00 |
| `center` | 2.27e-03 | 6.27e-11 | 5.22e-09 | 6.16e-13 | 1.15e-15 | 9.83e-17 |
| `pair` | 1.79e-03 | 2.28e-11 | 1.90e-09 | 8.94e-13 | 8.47e-16 | 1.09e-16 |
| `roll` | 1.93e-05 | 4.74e-08 | 2.08e-07 | 4.68e-10 | – | 4.87e-13 |
| `focus` | 2.05e-04 | 1.11e-09 | 5.87e-05 | 5.74e-09 | 2.91e-13 | 1.65e-14 |
| `focus_moved` | 2.05e-04 | 1.11e-09 | 5.87e-05 | 4.84e-09 | 4.30e-13 | 1.63e-14 |
| `focus_quarter` | 2.05e-04 | 1.11e-09 | 5.87e-05 | 4.19e-09 | 3.02e-13 | 1.45e-14 |
| `dual_plume` | 2.05e-04 | 3.46e-13 | 1.92e-08 | 4.80e-09 | 3.36e-13 | 1.51e-13 |
| `staggered_triple` | 3.62e-04 | 2.16e-10 | 1.20e-05 | 6.13e-09 | 3.89e-13 | 1.27e-13 |
| `plume_ascend` | 1.54e-05 | 7.36e-11 | 6.37e-07 | 4.27e-08 | 6.21e-12 | 9.32e-14 |

Dashes indicate inapplicable entries. In `hydro` both the kinetic defect and its scale vanish. Neither `hydro` nor `roll` has hanging faces. The normal-jump diagnostic covers 2:1 hanging segments only, with 32404 checks counting repeated visits at different times. Divergence and wall-slip bounds use sums of absolute Chebyshev coefficients.

With the net scale $\max(|\Delta H|,\mathcal I|Nu_0-Nu_1|)$ the relative heat residuals for `roll` and `dual_plume` are 1.02 and 0.854. Opposing fluxes largely cancel in these cases. The integrated terms are available in `conservation_budget.csv` and the two-step windows in `conservation_steps.csv`.

In `roll`, storage changes by 1.12e-09 while net wall input is -4.63e-08. Their signs differ. The net relative defect exceeds one despite the small ratio to total wall flux.

![Figure 13: Mesh and balances for the rising plume. Lower right, absolute two-step defects and velocity bounds on a scale linear near zero. Velocity bounds start at zero. Disjoint windows end at steps 2, 4 and so on.](../../../assets/tree-vs/figures/fig13_plume_dynamics_en.svg){width="8346" height="4427"}

### 6.7 Historical controls and consistency within this version {#en-sec-6-7}

The 37 rows of `legacy_crosscheck.csv` cover eight historical cases. The archived pre-fix control differs from `rb_forced_benchmark` by at most 9.68e-12 in path error, within the $10^{-9}$ compatibility threshold. Strengthened initialization and history checks may alter the tree, startup count and error. Current S4 differs from the historical benchmark by up to 9.41e-06. The table separates this change from the within-version stage test in Section 6.1.

| Case | Old leaves | Now | Old path | Current S4 | Abs. change |
| --- | --- | --- | --- | --- | --- |
| `hydro` | 16 | 16 | 2.64e-10 | 2.64e-10 | 2.64e-15 |
| `center` | 100 | 136 | 2.59e-04 | 2.59e-04 | 1.96e-08 |
| `pair` | 151 | 223 | 2.57e-04 | 2.57e-04 | 3.61e-09 |
| `roll` | 64 | 64 | 3.28e-04 | 3.28e-04 | 1.22e-12 |
| `focus` | 262 | 304 | 3.58e-04 | 3.51e-04 | 7.62e-06 |
| `focus_moved` | 262 | 304 | 3.58e-04 | 3.51e-04 | 7.62e-06 |
| `focus_quarter` | 262 | 304 | 3.56e-04 | 3.52e-04 | 4.13e-06 |
| `dual_plume` | 466 | 538 | 5.54e-04 | 5.45e-04 | 9.41e-06 |

The 27 baseline and unchanged-peak-leaf rows retain the $10^{-9}$ threshold on path-error changes. Cold-start wall builds, closures and Krylov iterations must equal the historical counts. Full solves equal startup solves plus twice the closures plus Krylov iterations. The change in full solves must therefore equal the change in startup solves. The table gives current minus historical counts.

| Case | Startup solves | Full solves | Builds | Closures | Krylov steps |
| --- | --- | --- | --- | --- | --- |
| `roll` | 0 | 0 | 0 | 0 | 0 |
| `focus` | -1 | -1 | 0 | 0 | 0 |
| `focus_moved` | -1 | -1 | 0 | 0 | 0 |
| `focus_quarter` | -1 | -1 | 0 | 0 | 0 |
| `dual_plume` | -1 | -1 | 0 | 0 | 0 |

## 7. Conclusions and solver selection {#en-sec-7}

Mapped is an efficient choice for the three smooth cases with nonzero velocity. For high-Ra plumes inside panels or at multiple sites, Tree-VS concentrates resolution in moving local regions. Table 6.2 matters when memory is limited because mapped grids can use less memory near a panel seam.

For new inputs, check the initial field, diffusion layer and both wall histories before comparing worst-checkpoint and endpoint errors. Control temporal and spatial errors separately. Performance conclusions apply to the measured parameters, single-thread platform and finite time intervals.

Related notes in Chinese　[Solver walkthrough](tree-vs-brief.md) · [Derivations and implementation](tree-vs-notes.md)
