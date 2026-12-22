---
title: "Tree-VS · 二维平行平板 Rayleigh–Bénard 对流的纯双 Chebyshev 自适应四叉树涡量–流函数算法"
date: 2026-12-14
updated: 2026-12-22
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
{#zh-abstract-method}

四个求解器在十个标准算例上均达到六检查点误差 $E_{path}\le 10^{-3}$，40 组中最大值为 9.12e-04。在 `center`、`pair` 与 `roll` 中，映射谱方法最快。在六个高 Ra 局部羽流算例中，Tree-VS 的计时中位数最小，相对映射法加速 1.28–24.13 倍。三个局部算例各测八个 Tree-VS 配置，最佳路径误差为 9.86e-06 至 1.18e-05。高精度档只测 Tree-VS，无法据此得出四种方法在相同高精度下的速度排序。

## 1. 引言 {#zh-sec-1}

设某一时刻的温度和速度已经给定。用 MOI-FGT 可以在水平周期、上下齐次 Dirichlet 条件下计算热传播，用 MOI-FMM 可以由涡量求出壁值为零的流函数。若用齐次热传播推进涡量，再解泊松方程，所得速度在壁面没有法向分量，却通常仍有切向滑移。下一步该向流体中补入多少涡量，才能恰好抵消这部分滑移？

图 1 给出 Tree-VS 的单步流程。先计算体积源造成的壁面滑移，再求两壁的涡量响应，最后在整棵树上恢复速度。这里有两个尺度不同的过程。短时热传播把壁面涡量限制在薄层内，泊松逆却把这层涡量与两面壁上的所有位置耦合起来。前者决定哪些叶盒需要更新，后者决定壁面线性系统的结构。

![图 1：单步流程与满足 2:1 平衡的示意网格。](../../../assets/tree-vs/figures/fig01_workflow_cn.svg){width="10000" height="4860"}

局部羽流可以落在周期接缝、固定面板内部或两壁的多个位置。为考察自适应细化的作用，本文在两个方向都采用实数 Chebyshev 多项式，用四阶段消融分离闭合代价，再将 Tree-VS 与三类谱方法比较。平移实验保持初值形状不变，单独考察节点位置的影响。计时均来自现代 Fortran 求解器，独立固定格式版本只作数值复核。

## 2. 控制方程与三通道分解 {#zh-sec-2}

### 2.1 扣除传导基态 {#zh-sec-2-1}

取板间距、热扩散时间和两壁温差为尺度。计算域 $D=[0,1)\times[0,1]$ 沿 $x$ 周期延拓，竖直坐标为 $z$。下壁与上壁的温度分别为 1 和 0，两壁均有 $\boldsymbol u=(u,w)^\top=\boldsymbol 0$。总温度 $T$、总压力 $P_{\mathrm{tot}}$ 和速度满足 Oberbeck–Boussinesq 方程

<div id="zh-eq-2-1" markdown="1">
$$
\begin{cases}
\partial_t \boldsymbol{u} + (\boldsymbol{u}\cdot\nabla)\boldsymbol{u} = \mathrm{Pr}\,\Delta\boldsymbol{u} - \nabla P_{\text{tot}} + \mathrm{Ra}\,\mathrm{Pr}\,T\,\boldsymbol{e}_z, \\[4pt]
\partial_t T + (\boldsymbol{u}\cdot\nabla)T = \Delta T, \qquad \nabla\cdot\boldsymbol{u} = \partial_x u + \partial_z w = 0,
\end{cases}
\tag{2.1}
$$
</div>

第 2 至 10 节记 $d=\mathrm{Pr}$。线性温度 $1-z$ 产生的浮力由静水压力 $P_{\mathrm{cond}}=\mathrm{Ra}\,d(z-z^2/2)$ 平衡。令

<div id="zh-eq-2-2" markdown="1">
$$
T(x,z,t) = (1 - z) + \theta(x,z,t), \qquad
P_{\text{tot}}(x,z,t) = P_{\text{cond}}(z) + p(x,z,t),
\tag{2.2}
$$
</div>

则 $\theta$ 在两壁为零。由于 $\boldsymbol u\cdot\nabla(1-z)=-w$，温度扰动方程右端保留 $+w$。

### 2.2 平均流与波动涡量 {#zh-sec-2-2}

记 $\mathcal M_x q=\int_0^1 q(x,z)\,dx$，$\mathcal Q_x=I-\mathcal M_x$，$\bar u=\mathcal M_xu$。不可压性给出 $\partial_z\mathcal M_xw=0$，无穿透再给出 $\mathcal M_xw=0$。水平流量 $\int_0^1u\,dz$ 则可随时间变化。若把全部水平速度写成一个两壁取零的流函数的竖直导数，就会强制该流量为零。为此单独推进 $\bar u$，只对剩余速度引入流函数。令总涡量 $\zeta=w_x-u_z$，则 $\mathcal M_x\zeta=-\partial_z\bar u$，且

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

### 2.3 三个扩散方程及其源项 {#zh-sec-2-3}

对水平动量方程取水平平均，对动量方程取旋度后再投影到零均值空间。利用压力的水平周期性和速度的不可压性，得到

<div id="zh-eq-2-4" markdown="1">
$$
\begin{aligned}
\partial_t\theta-\Delta\theta &= S_\theta
  =w-\nabla\cdot(\boldsymbol u\theta),\\
\partial_t\omega-d\Delta\omega &= S_\omega
  =\mathcal Q_x[-\boldsymbol u\cdot\nabla\zeta+\mathrm{Ra}\,d\,\partial_x\theta],\\
\partial_t\bar u-d\partial_{zz}\bar u &= S_{\bar u}
  =-\partial_z\mathcal M_x(uw).
\end{aligned}
\tag{2.4}
$$
</div>

其中 $\theta|_{\partial D}=\bar u|_{\partial D}=0$。涡量通道推进 $\omega$，平流项用的却是 $\zeta=\omega-\partial_z\bar u$。若直接以 $\omega$ 代替 $\zeta$，便会漏掉 $w\,\partial_{zz}\bar u$。

### 2.4 齐次热传播还缺哪个边界条件 {#zh-sec-2-4}

记 $A=-\Delta_D$ 为水平周期、上下齐次 Dirichlet 的负 Laplace 算子，$K=A^{-1}$，$H_\kappa(a)=\exp(-\kappa a A)$。取 $t_n=nh$。温度在一步内满足

<div id="zh-eq-2-5" markdown="1">
$$
\theta(t_{n+1}) = H_1(h)\theta(t_n) + \int_0^h H_1(h-\tau)\,S_\theta(t_n+\tau)\,d\tau.
\tag{2.5}
$$
</div>

平均流只需换成一维热半群和源 $S_{\bar u}$。对涡量，$\psi=K\omega$ 已经给出 $\psi|_{\partial D}=0$，从而 $w|_{\partial D}=0$。再由 $\bar u|_{\partial D}=0$，切向无滑移要求

<div id="zh-eq-2-6" markdown="1">
$$
\partial_z\psi(x,0,t) = 0, \qquad
\partial_z\psi(x,1,t) = 0 \qquad (\forall x\in[0,1)).
\tag{2.6}
$$
</div>

定义向内法向导数 $\mathcal C\psi=(\psi_z|_0,-\psi_z|_1)^\top$。式 (2.6) 约束的是 $\mathcal CK\omega$。壁上虽有 $w_x=0$，但 $u_z$ 未知，因而不能给涡量热方程直接指定零壁值。

### 2.5 从体积解到壁面闭合方程 {#zh-sec-2-5}

先用齐次边值推进涡量，记结果为 $\omega_{\mathrm{vol}}^{n+1}$。它与真解之差由一个零初值、无体源的热方程决定。设 $\mathcal G_d$ 是相应的齐次 Dirichlet 热核，$\nu_\eta$ 是源点外法向，$z_{\mathrm{bot}}=0$，$z_{\mathrm{top}}=1$。用外法向导数定义双层势密度 $\boldsymbol\mu$，则

<div id="zh-eq-2-7" markdown="1">
$$
\begin{aligned}
\omega^{n+1}&=\omega_{\mathrm{vol}}^{n+1}+\mathcal R_h\boldsymbol\mu,\\
\omega_{\mathrm{vol}}^{n+1}
 &=H_d(h)\omega^n+\int_0^hH_d(h-\tau)S_\omega(t_n+\tau)\,d\tau,\\
(\mathcal R_h\boldsymbol\mu)(x,z)
 &=d\int_0^h\sum_{j\in\{\mathrm{bot},\mathrm{top}\}}\int_0^1
 \partial_{\nu_\eta}\mathcal G_d(x-y,z,z_j;h-\tau)\,\mu_j(y,\tau)\,dy\,d\tau .
\end{aligned}
\tag{2.7}
$$
</div>

在步末施加式 (2.6)，得到

<div id="zh-eq-2-8" markdown="1">
$$
\big(\mathcal{C} K \mathcal{R}_h\big)\boldsymbol{\mu} = -\mathcal{C} K \omega_{\text{vol}}^{n+1}.
\tag{2.8}
$$
</div>

### 2.6 双层势密度与物理壁值的符号 {#zh-sec-2-6}

记 $\gamma$ 为两壁取迹，$g(\tau)=\gamma\omega(t_n+\tau)$。Green 公式的边界项为 $d(\mathcal G_d\partial_\nu\omega-\omega\partial_\nu\mathcal G_d)$，其中第一项在壁上消失。因此式 (2.7) 中 $\boldsymbol\mu=-g$。下文与程序统一使用正核 $-d\,\partial_{\nu_\eta}\mathcal G_d$，记 $R_hg=\mathcal R_h(-g)$。

距同侧壁 $r$、滞后 $a>0$ 时，源与反射源求导后同号相加。所得法向核为

$$
L(r,a)=\frac{r\,e^{-r^2/(4da)}}{\sqrt{4\pi d}\,a^{3/2}},\qquad
\int_0^h L(r,a)\,da=\operatorname{erfc}\!\left(\frac{r}{\sqrt{4dh}}\right).
$$

右端在 $r\downarrow0$ 时趋于 1，故连续壁值的内侧迹为 $\gamma R_hg=g(h)$，无需另乘跳跃系数。至此，给定一整步的壁值历史即可计算步末涡量。反过来仅给出步末无滑移条件，能否确定这段历史？

## 3. 壁面涡量闭合与时间历史近似 {#zh-sec-3}

### 3.1 步末无滑移不能确定整段历史 {#zh-sec-3-1}

固定本轮体积源。按物理壁值重写式 (2.8)，有

<div id="zh-eq-3-1" markdown="1">
$$
\mathcal CK\omega_{\mathrm{vol}}^{n+1}=-\mathcal CKR_hg .
\tag{3.1}
$$
</div>

左边是在两壁上各给定一个关于 $x$ 的函数。右边的 $g$ 还依赖步内时间 $\tau$。即使两端的涡量都给定，中间的历史也有可能不同。只在下壁叠加扰动

$$
\delta g_0(y,\tau)=\tau(h-\tau)(a_0+a_1\tau+a_2\tau^2)\cos(2\pi y),
\qquad \delta g_1=0 .
$$

两端值不变。热核和泊松核沿水平方向平移不变且为偶函数，所以步末滑移仍只有这一余弦模态。令上下壁两个振幅均为零，只给三个系数施加了两个齐次线性条件，必有非零解。于是不同历史可以产生完全相同的步末滑移。算法要先选定时间近似空间，让每壁每个位置只剩一个未知的步末值 $g_*$。

### 3.2 静止启动时需要抵消多少滑移 {#zh-sec-3-2}

以下 $t$ 从静止初态算起。此时 $\omega^0=0$，初始平流为零，故 $F_0=S_\omega(0)=\mathrm{Ra}\,d\,\partial_x\theta_0$。由热半群的强连续性，若体积源在零时刻连续，则

$$
\frac{\omega_{\mathrm{vol}}(t)}{t}
=\int_0^1 H_d(t(1-v))S_\omega(tv)\,dv\longrightarrow F_0,
\qquad
\mathcal CK\omega_{\mathrm{vol}}(t)=tA_0+o(t),\quad A_0=\mathcal CKF_0 .
$$

$A_0$ 是一对壁面函数。为了把涡量薄层对滑移的贡献也算到 $t$ 阶，给两壁测试函数 $q$ 作周期调和延拓 $Eq$，即 $\Delta Eq=0$、$\gamma Eq=q$。对 $\psi=Kf$ 用 Green 恒等式，得到

<div id="zh-eq-3-2" markdown="1">
$$
\langle q,\mathcal CKf\rangle_{\partial D}
=-\int_{\partial D} q\,\partial_\nu\psi\,dS
=\int_D(Eq)f\,dX .
\tag{3.2}
$$
</div>

在同侧壁附近 $Eq=q_j+O(r)$，且水平热卷积作用于光滑的 $q_j$ 只改变 $O(a)$。利用第 2.6 节的法向核，

$$
\int_0^\infty L(r,a)\,dr=\sqrt{\frac d{\pi a}},
\qquad \int_0^\infty rL(r,a)\,dr=d .
$$

第一项给出主核，第二项说明延拓余项对应的核有界。其余竖直镜像的影响指数小。对从零连续启动的 $g$，在式 (3.2) 的测试函数意义下得到 Abel 积分

<div id="zh-eq-3-3" markdown="1">
$$
\mathcal CKR_tg=\sqrt{\frac d\pi}\int_0^t\frac{g(\tau)}{\sqrt{t-\tau}}\,d\tau+o(t).
\tag{3.3}
$$
</div>

### 3.3 平方根系数 $B$ 的计算 {#zh-sec-3-3}

若 $g(t)$ 的首项为 $\beta t^\alpha$，则式 (3.3) 的主项正比于 $t^{\alpha+1/2}$。为抵消 $tA_0$ 的非零分量，须取 $\alpha=1/2$。又因 $\int_0^1\sqrt{v/(1-v)}\,dv=\pi/2$，匹配系数给出

<div id="zh-eq-3-4" markdown="1">
$$
A_0+\frac{\sqrt{\pi d}}2\beta=0,\qquad
\boxed{B=\sqrt h\,\beta=-2\sqrt{\frac h{\pi d}}\,\mathcal CKF_0 .}
\tag{3.4}
$$
</div>

给定步长后，对初始扭矩 $F_0$ 作一次泊松求解，取上下壁的向内导数，再乘式 (3.4) 的系数。静止初态的流函数为零，代入它会漏掉整个启动项。若某一分量 $A_0=0$，则该分量的 $B=0$。

例如取 $\theta_0=A_T\sin(\pi z)\cos(2\pi(x-x_0))$，则 $KF_0=F_0/(5\pi^2)$。两壁向内求导的结果同号，均有 $B=(4/5)A_T\mathrm{Ra}\sqrt{dh/\pi}\sin(2\pi(x-x_0))$。这个单模态同时检验了上壁符号与 $\sqrt h$ 尺度。

### 3.4 首步保留平方根，后续步匹配中点 {#zh-sec-3-4}

令 $s=\tau/h\in[0,1]$，已知左端值为 $g^n$，右端值为 $g_*$。主项在本步为 $B\sqrt{n+s}$。先扣除主项，对剩余函数作端点线性插值，再把主项加回，得到

<div id="zh-eq-3-5" markdown="1">
$$
\begin{aligned}
p_n(s)&=(1-s)(g^n-B\sqrt n)+s(g_*-B\sqrt{n+1})+B\sqrt{n+s}\\
&=(1-s)g^n+s g_*+B\rho_n(s),\\
\rho_n(s)&=\sqrt{n+s}-(1-s)\sqrt n-s\sqrt{n+1}.
\end{aligned}
\tag{3.5}
$$
</div>

首步 $g^0=0$，直接保留 $\widetilde g_0=s g_*+B(\sqrt s-s)$。其中 $-Bs$ 扣除了端点连线里已经包含的贡献，否则在 $s=1$ 会得到 $g_*+B$。若 $g_*=B$，整步恰好重现 $B\sqrt s$。

当 $n\ge1$ 时，$\rho_n$ 光滑且两端为零。为让后续各步共用一张曲率修正表，取 $\phi_3(s)=s(s-1)/2$，令 $c_n\phi_3(1/2)=\rho_n(1/2)$，得到

<div id="zh-eq-3-6" markdown="1">
$$
c_n=8\left(\frac{\sqrt n+\sqrt{n+1}}{2}-\sqrt{n+\tfrac12}\right),
\qquad \widetilde g_n(s)=(1-s)g^n+s g_*+c_nB\phi_3(s).
\tag{3.6}
$$
</div>

平方根是凹函数，故 $c_n<0$，与区间内部为负的 $\phi_3$ 相乘，恰好向上补偿弦线的偏差。由三点插值余项，$\rho_n-c_n\phi_3=O(n^{-5/2})$，这个估计只针对平方根形状的近似，不能用来判定完整算法的时间阶。

### 3.5 四张积分表与一个未知壁值 {#zh-sec-3-5}

对仅依赖壁面位置的函数 $v$，定义 $R^{(i)}v=R_h[\phi_i(\tau/h)v]$。时间形函数在热核积分内部，选取

$$
\phi_1=1-s,\quad \phi_2=s,\quad \phi_3=s(s-1)/2,\quad \phi_4=\sqrt s-s .
$$

只有第二张表乘未知量。记 $R_*=R^{(2)}$，把其余项归入已知涡量，式 (3.1) 化为

<div id="zh-eq-3-7" markdown="1">
$$
\begin{aligned}
W_n&=\begin{cases}
 R^{(4)}B,& n=0,\\
 R^{(1)}g^n+c_nR^{(3)}B,& n\ge1 ,
\end{cases}
&\omega_{\mathrm{known}}&=\omega_{\mathrm{vol}}^{n+1}+W_n,\\
\mathcal CKR_*g_*&=-\mathcal CK\omega_{\mathrm{known}},
&\omega^{n+1}&=\omega_{\mathrm{known}}+R_*g_* .
\end{aligned}
\tag{3.7}
$$
</div>

### 3.6 限制历史以后，步末值是否唯一 {#zh-sec-3-6}

固定步长和已知项。两个候选历史之差只能是 $(\tau/h)v$。从对应的热响应中减去 $(\tau/h)Ev$，余项满足零边值、零初值、体源为 $-Ev/h$ 的热方程，故

$$
R_*v=\left(I-\frac1h\int_0^h H_d(a)\,da\right)Ev .
$$

由式 (3.2) 和 $A$ 的最小特征值 $\pi^2$，对 $v\ne0$ 有

<div id="zh-eq-3-8" markdown="1">
$$
\langle v,\mathcal CKR_*v\rangle_{\partial D}
\ge\left(1-\frac{1-e^{-d\pi^2h}}{d\pi^2h}\right)\|Ev\|_{L^2(D)}^2>0 .
\tag{3.8}
$$
</div>

因此，空间连续时若式 (3.7) 有解，步末壁值就唯一。空间离散还涉及面板求积、叶盒投影和截断，式 (3.8) 不能保证最终矩阵对称正定。下面分别构造右端所需的体积解和左端的壁面响应。

## 4. 三阶体积时间推进与近壁修正 {#zh-sec-4}

### 4.1 两个正扩散滞后 {#zh-sec-4-1}

以 $q$ 代表 $\theta$、$\omega$ 的体积更新或 $\bar u$，相应扩散系数 $\kappa$ 依次为 $1,d,d$。对 Duhamel 积分取二节点左 Radau 公式。固定节点 0，由常数、一次和二次矩得到另一节点 $c=2/3$ 以及权重 $1/4,3/4$。将同一滞后的数据合并，记 $S_{q,c}\approx S_q(t_n+ch)$，则

<div id="zh-eq-4-1" markdown="1">
$$
V_q=H_\kappa(h)\left(q^n+\tfrac h4 S_{q,n}\right)
+\tfrac{3h}{4}H_\kappa(h/3)S_{q,c}.
\tag{4.1}
$$
</div>

两次热传播的滞后都是正数。若被积函数前三阶时间导数一致有界，求积局部误差为 $O(h^4)$，中间源的 $O(h^3)$ 误差乘以步长后也为 $O(h^4)$。近壁区域可能破坏这一致性，需另作处理。

### 4.2 三通道源项的预测与校正 {#zh-sec-4-2}

把浮力扭矩单独提出，记 $L=(S_\theta,-\mathcal Q_x(\boldsymbol u\cdot\nabla\zeta),S_{\bar u})$。在 $s=2/3$ 处，预测使用步初及过去的源。一次预测完成壁面闭合和速度恢复后，已可计算暂定步末源 $L_{\mathrm{trial}}$，校正时改用包含该点的插值。各分量共用下表。

| 步初 | 预测 $L_c$ | 校正 $L_c$ |
| --- | --- | --- |
| $n=0$ | $L_0$ | $(L_0+2L_{\mathrm{trial}})/3$ |
| $n=1$ | $(5L_1-2L_0)/3$ | $[5(L_1+L_{\mathrm{trial}})-L_0]/9$ |
| $n\ge2$ | $(20L_n-16L_{n-1}+5L_{n-2})/9$ | $[5(L_n+L_{\mathrm{trial}})-L_{n-1}]/9$ |

水平非匀质算例的前两步至少做一次 Picard 校正。每轮固定步初场与壁面历史，替换上轮的暂定源，重新计算整步。只有最后一轮进入时间历史。

### 4.3 浮力扭矩所需的中间温度 {#zh-sec-4-3}

窄羽流的水平温度梯度在一步内就可能显著扩散。三层外推的权重绝对值之和为 $41/9$，所得梯度误差还要乘 $\mathrm{Ra}\,d$。因此在 $[0,2h/3]$ 上另作一次中点求积，以两端源的平均近似子区间中点源，得到

<div id="zh-eq-4-2" markdown="1">
$$
\theta_c=H_1(2h/3)\theta^n+
\frac{2h}{3}H_1(h/3)\frac{S_{\theta,n}+S_{\theta,c}}2,\qquad
S_{\omega,c}=L_{\omega,c}+\mathrm{Ra}\,d\,\partial_x\theta_c.
\tag{4.2}
$$
</div>

求积点在 $h/3$，$\theta_c$ 对应的时刻为 $2h/3$。先把 $\theta_c$ 的壁迹校正为零，再取水平导数。光滑条件下该子步温度误差为 $O(h^3)$，扭矩还要求相应的导数精度。步末温度由式 (4.1) 独立计算。

### 4.4 奇延拓造成的近壁求积误差 {#zh-sec-4-4}

即使每次热卷积都精确，式 (4.1) 仍会漏掉一部分近壁贡献。设 $y$ 为向内法向坐标，源 $S$ 在壁上为零。Dirichlet 奇延拓将二次项 $y^2 S_{rr}/2$ 变为 $y|y| S_{rr}/2$。两者在负半轴相差 $-y^2S_{rr}$，卷积后在离壁 $r$ 处给出 $-\kappa W(a)J(a)$，其中

$$
\begin{aligned}
I_m(\xi)&=\frac{2}{\sqrt\pi\,m!}\int_\xi^\infty(v-\xi)^m e^{-v^2}\,dv,
& W(a)&=4aI_2\!\left(\frac{r}{\sqrt{4\kappa a}}\right),\\
J(a)&=H^x_\kappa(a)\big[S_{rr}(\cdot,0,t_{n+1}-a)\big] .
\end{aligned}
$$

$H_\kappa^x$ 只沿周期方向扩散。壁上有 $w_z=-u_x=0$，但 $w_{zz}=-u_{xz}$ 一般不为零。对式 (2.4) 的源求两次法向导数，保留壁上非零项，可得

$$
\begin{aligned}
S_{\theta,zz}|_\Gamma&=[(1-\theta_z)w_{zz}-2u_z\theta_{xz}]_\Gamma,\\
S_{\omega,zz}|_\Gamma&=\mathcal Q_x[-u_{zz}\zeta_x-2u_z\zeta_{xz}-w_{zz}\zeta_z
+\mathrm{Ra}\,d\,\theta_{xzz}]_\Gamma .
\end{aligned}
$$

这里 $\Gamma$ 表示任一固壁。实现中直接从阶段源场估计二阶法向导数，再沿壁扩散。为减轻过细叶上二次求导的舍入误差，八点求导使用的物理跨度取 $\max\{h_b,\min(1/2,2\sqrt{4\kappa h})\}$，$h_b$ 为贴壁叶边长。

令 $\mathcal E[f]=\int_0^h f(a)\,da-h[f(h)+3f(h/3)]/4$，$D_0=\kappa\mathcal E[W]$，$D_1=\kappa\mathcal E[aW]/h$。在 $h,h/3$ 间线性插值 $J$，则需要加回的修正为

<div id="zh-eq-4-3" markdown="1">
$$
\delta q=\left(\tfrac12D_0-\tfrac32D_1\right)J(h)
-\tfrac32(D_0-D_1)J(h/3).
\tag{4.3}
$$
</div>

取 $U_m(a)=(4a)^m I_{2m}(r/\sqrt{4\kappa a})$，则 $\int_0^h W\,da=U_2(h)$，$\int_0^h aW\,da=hU_2(h)-U_3(h)$。两壁分别按距离 $2j+r$ 和 $2(j+1)-r$ 作正负镜像求和，$j\ge0$，截断在 $6.8\sqrt{4\kappa h}$。最终 $\theta^{n+1}=V_\theta+\delta\theta$，$\omega_{\mathrm{vol}}^{n+1}=V_\omega+\delta\omega$。式 (4.2) 的中间温度不加此项。至此式 (3.7) 中的体积解已经确定，未知的壁面涡量仍待求解。

## 5. 自适应四叉树上的不可压离散 {#zh-sec-5}

### 5.1 热传播与泊松求解使用的多项式空间 {#zh-sec-5-1}

在 2:1 平衡四叉树 $\mathcal T$ 上，边长 $h_b$ 的叶盒 $b$ 以半宽 $a_b=h_b/2$ 映到 $[-1,1]^2$。两个方向各取八个 Chebyshev 根节点，基数多项式记为 $\ell_i$。热传播使用每方向至多七次的 $\mathbb Q_7$ 叶场。泊松源使用总次数至多七次的 $\mathbb P_7$，共 36 个模态。令 $V$ 为这些模态在 64 个节点上的取值矩阵，$M_{ij}=\tfrac12\int_{-1}^1\ell_i\ell_j\,d\xi$，$W=M\otimes M$。物理 $L^2$ 投影的系数和节点值分别为

<div id="zh-eq-5-1" markdown="1">
$$
Q=(V^\top W V)^{-1}V^\top W,\qquad c=Qf,\qquad \Pi_7 f=Vc .
\tag{5.1}
$$
</div>

这一投影逐高度保留叶内的水平积分。事实上 $e(z)=\int_b(f-\Pi_7f)\,dx$ 是至多七次的竖直多项式，故本身就是合法检验函数。正交性给出 $\int e(z)^2\,dz=0$。因此热传播与泊松接口可以共用下述水平平均。

### 5.2 非条带对齐树上的零均值投影 {#zh-sec-5-2}

若一个粗叶的右边与两个细叶相接，则右侧对水平积分的贡献在分界上下可为两条不同的七次多项式。把全域平均写回左侧粗叶只容得下一条多项式，再取平均时就会留下残差。

将所有叶盒的竖直端点去重并排序，得到 $S$ 个区间 $I_s$。每个叶盒先用八点 Fejér 求积求出水平积分多项式，再限制到它覆盖的各段，逐段累加。以 $F$ 保存二维涡量代表场，在每段的八个根节点上另存 $\chi$，令

<div id="zh-eq-5-2" markdown="1">
$$
\chi=-\mathcal M_{x,h}F,\qquad
\omega_h=F+\chi,\qquad
\zeta_h=F+\chi-\bar u_h' .
\tag{5.2}
$$
</div>

这样投影不改动 $F$。在十个标准算例中，重复投影的最大幂等性缺陷为 6.94e-18，六个局部算例的峰值分段数为 20 至 33。由于水平常数经齐次热传播后仍为水平常数，连续算子满足 $\mathcal Q_xH_d\mathcal Q_x=\mathcal Q_xH_d$。体积热传播可先用代表场，合成涡量后再取均值。计算非线性项时却必须用 $\partial_z\zeta_h=F_z+\chi'-\bar u_h''$，因为乘以 $w$ 后一维项也会产生水平波动。

### 5.3 一维平均流与流函数补偿 {#zh-sec-5-3}

平均流在同一组 $I_s$ 上推进。记 $p_\sigma(y)=e^{-y^2/\sigma^2}/(\sqrt\pi\sigma)$，$\ell_{sk}$ 为第 $s$ 段基函数。对滞后 $\lambda=h,h/3$ 各预组装一张 $8S\times8S$ 的矩阵，$\sigma=\sqrt{4d\lambda}$，

$$
G_{\lambda;i,sk}=\sum_{j=-J}^{J}\int_{I_s}
[p_\sigma(z_i+2j-y)-p_\sigma(-z_i+2j-y)]\ell_{sk}(y)\,dy,\quad
J=\lfloor(2+6.8\sigma)/2\rfloor .
$$

将两张矩阵代入式 (4.1)，再消去两端残差。恢复总流函数时，二维泊松逆只作用于 $F$。一维部分用分段积分补回，

<div id="zh-eq-5-3" markdown="1">
$$
-b_h''=\chi,\quad b_h(0)=b_h(1)=0,\qquad
\Psi_h=K_h F+b_h(z)+\int_0^z\bar u_h(y)\,dy .
\tag{5.3}
$$
</div>

两壁的流函数常数分别是 0 和 $\int_0^1\bar u_h\,dz$，其差正是第 2.2 节保留的流量。

### 5.4 由分片 $C^1$ 流函数恢复速度 {#zh-sec-5-4}

对每叶独立取旋度只能保证叶内无散。跨边法向速度取决于流函数的切向导数，悬挂边两侧若各自插值，便可能产生质量通量跳跃。为使整条边共享同一多项式，每方向改用六个 Lobatto 点的函数值和两端导数，张量积仍有 64 个自由度。

共形边和角点的数据由指定的一侧提供。2:1 悬挂边以粗边的函数迹与法向导数为准，先将参考导数换到物理坐标，限制到两个半边，再按细叶半宽换回参考导数。固壁上保留式 (5.3) 的常数并置法向导数为零。对拼接后的 $\widetilde\Psi_h$ 取 $(u_h,w_h)=(\partial_z\widetilde\Psi_h,-\partial_x\widetilde\Psi_h)$，混合导数相消，跨边法向速度连续。已检查的悬挂边法向跳跃界最大为 6.21e-12。

### 5.5 非线性源的回投与壁迹 {#zh-sec-5-5}

将叶值插到 $16\times16$ 节点后计算乘积，先求导再截回七次。两个七次多项式的积每方向至多十四次，若先截断就会丢失高阶模态导数中的低阶分量。跨多个 $I_s$ 的 $\chi'$ 与 $\bar u_h''$ 仍须分段取值。平均流源先对 $uw$ 作水平积分，叶宽 $h_b$ 与物理微分因子 $2/h_b$ 相乘，故参考微分矩阵前的系数为 $-2$。

对需要零迹的温度和体源，设参考竖直坐标为 $\eta$，端点 $\lambda=\pm1$ 处的回投残差为 $r_\lambda$。减去 $r_\lambda[T_6(\eta)+\lambda T_7(\eta)]/2$ 即可消去本端残差并保留对端。闭合后的涡量带有物理壁值，不作这项处理。

## 6. 热双层势的去奇异与快速求值 {#zh-sec-6-dlp}

### 6.1 从壁面历史到近壁叶盒 {#zh-sec-6-1}

每个贴壁叶的水平边构成一个面板，复用八个水平根节点。取宽度 $w_\alpha$ 的源面板 $\alpha$ 上的密度 $v$，定义水平卷积 $I_\alpha(x,\rho;v)=\int_\alpha p_\rho(x-y)v(y)\,dy$。令 $\delta$ 为目标到源壁的距离，$\lambda=h-\tau$，$\rho=\sqrt{4d\lambda}$，$\sigma=\sqrt{4dh}$。对每个水平周期像，式 (3.7) 所需的第 $i$ 个响应的最近竖直像为

<div id="zh-eq-6-1" markdown="1">
$$
\int_0^h L(\delta,\lambda)\,\phi_i(1-\lambda/h)\, I_\alpha(x,\rho;v)\,d\lambda .
\tag{6.1}
$$
</div>

法向核峰值位于 $\lambda=\delta^2/(6d)$，随目标贴近壁面而逼近零。此处用固定时间节点很难分辨尖峰。短时实现要求 $6.8\sigma<1$，只保留可能相交的 $-1,0,1$ 三个水平周期像，两壁独立筛选。法向尾部由 $\operatorname{erfc}(\delta/\sigma)$ 控制，$e^{-6.8^2}\approx8.3\times10^{-21}$ 仅表示截断位置的高斯因子。

### 6.2 两次换元与水平卷积复用 {#zh-sec-6-2}

令 $a=\delta/\sigma$，$\eta=\delta/\sqrt{4d\lambda}$。积分换向后，$L\,d\lambda$ 化为 $(2/\sqrt\pi)e^{-\eta^2}\,d\eta$，下限为 $a$。此时水平核宽 $\delta/\eta$ 仍随高度而变。再令 $\eta=a\cosh t$，则 $\lambda=h/\cosh^2t$，$s=\tanh^2t$，得到

<div id="zh-eq-6-2" markdown="1">
$$
\frac{2}{\sqrt\pi}\int_0^\infty
a\sinh t\,e^{-a^2\cosh^2t}\,\phi_i(\tanh^2t)\,
I_\alpha(x,\sigma/\cosh t;v)\,dt .
\tag{6.2}
$$
</div>

现在 $\rho=\sigma/\cosh t$ 与高度无关。固定 $t$ 时，只需计算一次八个水平目标与八个源基函数之间的 $8\times8$ 矩阵，八个高度和四个时间形函数共用。首步的 $\sqrt s-s$ 直接用 $\tanh t-\tanh^2t$。

### 6.3 水平高斯矩与分段求积 {#zh-sec-6-3}

设面板中心为 $c_\alpha$，取 $Y=2(x-c_\alpha)/w_\alpha$，$q=2\rho/w_\alpha$，$G(\xi)=p_q(\xi-Y)$。窄核 $q\le0.84$ 时计算 $M_j=\int_{-1}^1T_jG\,d\xi$。令 $a_\pm=(\pm1-Y)/q$，$E_\pm=e^{-a_\pm^2}/(2\sqrt\pi)$。由 $\xi G=YG-q^2G'/2$ 得

$$
\begin{aligned}
M_0&=[\operatorname{erfc}(a_-)-\operatorname{erfc}(a_+)]/2,\qquad M_1=YM_0+q(E_--E_+),\\
M_{j+1}&=2YM_j-M_{j-1}+jq^2 V_j+2q[(-1)^j E_--E_+],\\
V_0&=0,\quad V_1=M_0,\quad V_{j+1}=2M_j+V_{j-1},\qquad 1\le j\le6 .
\end{aligned}
$$

将矩行乘以节点值到模态系数的变换即得基函数积分。宽核改用 25 点 Clenshaw–Curtis 求积。设 $b$ 是水平目标节点到面板的最小间隙下界除以 $\sigma$，$a_{\min}$ 是盒内最小的 $a$。若 $l=\sqrt{a_{\min}^2+b^2}\ge6.8$ 则跳过整块，否则取 $t_{\max}=\operatorname{arcosh}(6.8/l)$。把积分区间均分成 $\lceil t_{\max}\rceil$ 段，每段用 17 点 Clenshaw–Curtis 求积。

### 6.4 四张面板到叶盒的响应矩阵 {#zh-sec-6-4}

把式 (6.2) 依次作用于八个源基函数，得到四张 $64\times8$ 矩阵 $D_{b\alpha}^{(i)}$。固定 $\sigma$ 后，只需按水平中心距的绝对值、盒心到源壁的距离、叶宽和面板宽度存表。水平反射同时反排源节点和目标横坐标，上壁反排目标高度。第 2.6 节已统一两壁的核符号，反射时涡量无需变号。按面板与叶盒的连接关系累加，便可分别得到 $W_n$ 和 $R_*g_*$。

## 7. 壁面线性系统与双掩码 Poisson 求解 {#zh-sec-7}

### 7.1 从面板节点到逐壁零均值坐标 {#zh-sec-7-1}

每壁按 $x$ 递增排列面板，合计 $N_{\mathrm{wall}}=N_{\mathrm{bot}}+N_{\mathrm{top}}$ 个。$\omega$ 在每个高度水平平均为零，故上下壁各有一个独立的积分约束。面板宽度不等，直接从节点列删除两个数不能保证这一点。

将第 5.1 节的质量矩阵分解为 $M=U^\top U$，令 $\mathsf B=\operatorname{diag}_\alpha(\sqrt{w_\alpha}U)$。变换后欧氏内积就是面板函数的物理 $L^2$ 内积。对每壁，$c=\mathsf B\boldsymbol1$ 为单位向量。用 $q=c+e_1$ 构造 Householder 反射 $J=I-2qq^\top/(q^\top q)$，则 $Jc=-e_1$，首坐标正好是壁面积分的相反数。以 $J$ 统记两次反射，$D_0$ 删除两壁首坐标，得到

<div id="zh-eq-7-1" markdown="1">
$$
\mathsf T=D_0J\mathsf B,\qquad
\mathsf E=\mathsf B^{-1}JD_0^\top,\qquad
\mathsf T\mathsf E=I_m,\qquad m=8N_{\mathrm{wall}}-2 .
\tag{7.1}
$$
</div>

$\mathsf E x$ 将未知向量还原为面板值，$\mathsf E\mathsf T$ 按物理质量逐壁减均值。这里的 $\mathsf B$ 是坐标变换，启动系数 $B$ 仍由式 (3.4) 给出。

### 7.2 壁面求导与闭合残差 {#zh-sec-7-2}

对下、上壁分别取 $\epsilon=-1,1$。从贴壁叶的泊松解直接提取内法向导数，再按式 (7.1) 投影，

$$
v_{\alpha i}=-\epsilon\,\frac{2}{w_\alpha}
\sum_{k=1}^8(\Psi_{ik}-\Psi_{11})\ell_k'(\epsilon),\qquad C_h\Psi=\mathsf T v .
$$

减去常数不改变导数。式 (5.3) 的一维项在每壁的导数都是常数，经 $\mathsf T$ 消去。因此迭代中只需二维代表场。记 $F_{\mathrm{known}}$ 为体积解加已知壁面响应的叶数组，$R_{*,h}x$ 为第 2 张表作用于 $\mathsf E x$ 的结果。$K_h$ 包含式 (5.1) 的投影和 MOI-FMM 求值。于是

<div id="zh-eq-7-2" markdown="1">
$$
A_hx=b,\qquad A_h=C_hK_hR_{*,h},\qquad b=-C_hK_hF_{\mathrm{known}},
\qquad b-A_hx=-C_hK_h(F_{\mathrm{known}}+R_{*,h}x).
\tag{7.2}
$$
</div>

残差的二范数就是合成场的投影滑移量。若先按第 5.4 节强制壁面无滑移，再读出这个量，就无法判断壁面方程实际解到了什么精度。

### 7.3 三种泊松调用各需哪些源和目标 {#zh-sec-7-3}

记 $\mathcal S$ 为热双层势连接到的近壁源叶，$\mathcal W$ 为直接贴壁的目标叶。$R_{*,h}x$ 在 $\mathcal S$ 外为零，$C_h$ 只读取 $\mathcal W$。

| 所求量 | 泊松源 | 泊松目标 | 用途 |
| --- | --- | --- | --- |
| $b$ | $\mathcal T$ | $\mathcal W$ | 已知场的滑移 |
| $A_hx$ | $\mathcal S$ | $\mathcal W$ | 初始残差与 Krylov 乘积 |
| $K_h(F_{\mathrm{known}}+R_{*,h}x)$ | $\mathcal T$ | $\mathcal T$ | 独立复核与速度恢复 |

双掩码只筛选源叶和目标叶。每个目标仍接收所有保留源的全局泊松贡献，包含异壁作用。以 `staggered_triple` 末帧为例，853 个叶中有 506 个近壁源叶，148 个下壁面板和 77 个上壁面板对应 225 个目标叶，共 $8\times225-2=1798$ 个未知量。若逐列构造 $A_h$，仍需 1798 次双掩码求值。下一节改用解析核组装近似矩阵，迭代残差始终由式 (7.2) 计算。

## 8. 周期条带核与预条件矩阵快速组装 {#zh-sec-8}

### 8.1 把泊松逆和壁面求导合并 {#zh-sec-8-1}

式 (3.2) 表明，$\mathcal CK$ 的积分核就是把壁面数据调和延拓到条带内部的 Poisson 核。记水平差为 $X=x-y$，源点到目标壁的距离为 $t$。将半平面核 $t/[\pi(X^2+t^2)]$ 沿水平方向周期化，得到

$$
P(X,t)=\operatorname{Im}\cot\!\big(\pi(X-\mathrm i t)\big)
=\frac{\sinh(2\pi t)}{2[\sinh^2(\pi t)+\sin^2(\pi X)]}.
$$

为使对壁取值为零，按竖直周期 2 添加正负镜像，得到条带核

<div id="zh-eq-8-1" markdown="1">
$$
K_{\mathrm{strip}}(X,t)=P(X,t)-t+
\sum_{j=1}^{\infty}[P(X,2j+t)-P(X,2j-t)] .
\tag{8.1}
$$
</div>

在 $t=1$ 处，主项与前 $J$ 对镜像相消至 $P(X,2J+1)\to1$，故必须减去 $t$。该项也将核的水平平均从 1 改为 $1-t$。对源点 $(y,z)$，下壁取 $t=z$，上壁取 $t=1-z$。

### 8.2 直接项与光滑镜像分开计算 {#zh-sec-8-2}

保留 $P(X,t)$ 的原式。对镜像距离 $a=2j\pm t\ge1$，令 $D_x=\sin^2(\pi X)$，$r_a=-1/\sinh^2(\pi a)$，则

$$
P(X,a)=\coth(\pi a)\left[\sum_{k=0}^{7}(r_aD_x)^k+
\frac{(r_aD_x)^8}{1-r_aD_x}\right].
$$

因 $|r_aD_x|<0.0075$，保留前八个系数。固定高度先对 $j=1,\ldots,4$ 的正负镜像合并同次幂，再用 Horner 法对不同水平距离求值。由 $|P(X,a)-1|\le2e^{-2\pi a}/(1-e^{-2\pi a})$，从第五对开始的尾项总和小于 $1.11\times10^{-24}$。这一界只针对被略去的镜像对。

### 8.3 近场块与接触奇异项 {#zh-sec-8-3}

先在质量坐标下组装，最后施加式 (7.1) 的反射和删行、删列。对源面板 $\alpha$，沿第 2 张热响应表找到相连的叶盒 $b$。将八个质量坐标还原为面板值，生成 64 个叶值，再经式 (5.1) 变成 36 个源系数。若 $G_{ib}$ 将源系数映到目标面板 $i$ 的八个导数值，则

<div id="zh-eq-8-2" markdown="1">
$$
Z_{b\alpha}=Q D_{b\alpha}^{(2)}U^{-1}/\sqrt{w_\alpha},
\qquad
P^{\mathrm{raw}}_{i\alpha}=\sqrt{w_i}\,U
\sum_{b\leftarrow\alpha}G_{ib} Z_{b\alpha}.
\tag{8.2}
$$
</div>

对光滑部分，以 $\lambda_k$ 和 $p_\ell$ 分别表示叶节点基和总次数基，预存 $J^b_{k\ell}=h_b^{-2}\int_b\lambda_k p_\ell\,dX$。在源节点插值核，得到

$$
G_{ib}(j,\ell)\simeq h_b^2\sum_{k=1}^{64}
 K_{\mathrm{strip}}(x_j-y_k,t_k)J^b_{k\ell}.
$$

若源叶接触目标叶，直接插值会漏掉尖峰。由 $-\log r/(2\pi)$ 在壁面求导，每个接触的真实源贡献 $t/[2\pi(X^2+t^2)]$。反射源的强度和高度同时变号，导数同号。因此真实叶接触就扣去一份，反射叶也接触再扣一份，只对余核作节点积分，随后加回对应的 MOI-FMM 局部泊松表。近场块按相对二进几何复用。仅组装预条件时略去 $\max|D_{b\alpha}^{(2)}|\le10^{-12}$ 的连接。

### 8.4 同壁远场的复余切矩 {#zh-sec-8-4}

以源面板中心为原点，令 $v=\xi+\mathrm i\eta$，$\eta$ 向内为正，$R$ 为所有相连源叶角点的最大半径。设两面板中心的最短周期差为 $\Delta$，$d_{\min}=|\Delta|-w_i/2$。当 $d_{\min}/R>2$，全体源点都落在最近极点距离的一半内，可合并源叶。对目标相对源中心的水平差 $X$，展开

$$
f_a(v)=\cot\!\big(\pi(X+\mathrm i a-v)\big)=\sum_{k\ge0}c_k(a)v^k,\qquad
c_k(a)=\frac{\pi}{k}\left[\mathbf1_{k=1}+
\sum_{j=0}^{k-1}c_j(a)c_{k-1-j}(a)\right],\quad k\ge1 .
$$

初值 $c_0(a)=f_a(0)$，递推来自 $f_a'=\pi(1+f_a^2)$。镜像系数互为共轭，式 (8.1) 的 $-t$ 只在一次项减 1。因此可将目标系数与源矩分离，

<div id="zh-eq-8-3" markdown="1">
$$
\begin{aligned}
H_k(X)&=c_k(0)-\mathbf1_{k=1}+2\sum_{j\ge1}\operatorname{Re} c_k(2j),\\
M_{k\ell}^{(\alpha)}&=\sum_{b\leftarrow\alpha}\sum_{p=1}^{64}
\operatorname{Im}(v_{bp}^{k})[h_b^2 J^b Z_{b\alpha}]_{p\ell},\\
P_{i\alpha}^{\mathrm{raw}}&\simeq\sqrt{w_i}\,U[H_k(X_j)] [M_{k\ell}^{(\alpha)}].
\end{aligned}
\tag{8.3}
$$
</div>

源矩只需按面板计算一次。按 $d_{\min}/R$ 依次跨过 $2,2.8,4,6,12,24,42$，主项截断阶依次为 $28,20,16,12,9,7,6$。远场只取高度 2、4 的镜像对，阶数分别再限于 13、6。高阶矩在叶节点上离散求和，这些近似均只进入右预条件子 $P_h$。

## 9. 分层低秩分解与右预条件 GMRES {#zh-sec-9}

### 9.1 同壁分层分解与异壁插值 {#zh-sec-9-1}

同壁块 $D_i$ 在相邻面板间变化最快。按水平位置排好自由度后，先组装完整同壁块，再对阶数超过 176 的方块二分。对两个非对角块分别作自适应交叉近似（ACA）。若剩余矩阵为 $F$，选行 $i$ 并在该行取绝对值最大的主元 $F_{ij}$，一次更新为

$$
u=F_{:j}/F_{ij},\quad w=F_{i:},\qquad F\leftarrow F-uw .
$$

用三个确定性探针 $\Omega$ 跟踪 $F\Omega$，按行绝对值和的最大值选行。该值降至初始最大元素绝对值的 $5\times10^{-11}$ 倍时停止。此判据测量探针残差。若任一块达到秩 64 仍不满足判据，或方块阶数不超过 176，就对当前方块作带部分主元的 LU 分解。否则递归处理两个对角子块。

对异壁作用，源点距源壁 $\eta$，距目标壁 $1-\eta$。在式 (8.1) 中合并同一奇数高度的镜像，得到

$$
K_{\mathrm{strip}}(X,1-\eta)=\eta+
\sum_{j\ge0}[P(X,2j+1-\eta)-P(X,2j+1+\eta)] .
$$

因此式 (8.3) 的目标系数换成 $\mathbf1_{k=1}-2\sum_{j\ge0}\operatorname{Re}c_k(2j+1)$，源矩仍可复用。$R<0.55$ 时按源矩计算异壁采样值。高度 1 的镜像按 $R\le0.11$、$0.11 < R \le 0.26$、$0.26 < R < 0.55$ 分别取 12、18、28 阶，高度 3、5 分别取 10、3 阶。$R\ge0.55$ 时直接逐叶积分。

异壁核的光滑程度由保留源叶边缘到对壁的最小间隙 $\delta$ 决定。将水平区间缩放到 $[-1,1]$ 后，最近复奇点距实轴至少 $2\delta$，相应的 Chebyshev 衰减因子约为 $\exp[-r\operatorname{asinh}(2\delta)]$。当 $\delta\ge0.16$，取 $r=\lceil31/\operatorname{asinh}(2\delta)\rceil$。令 $V_i$ 将第 $i$ 壁的源映到对壁的 $r$ 个 Chebyshev 根节点，$U_i$ 在本壁将采样值重心插值到所有目标并转入正交坐标，得到

<div id="zh-eq-9-1" markdown="1">
$$
P_h=\begin{pmatrix}D_1&U_1V_2\\ U_2V_1&D_2\end{pmatrix}.
\tag{9.1}
$$
</div>

间隙小于 0.16 时直接对双壁耦合矩阵作稠密 LU。取阶与切换阈值是实现参数。

### 9.2 一次预条件求解 {#zh-sec-9-2}

解 $P_hz=v$ 时，预存 $W_i=D_i^{-1}U_i$，每次只需计算 $q_i=D_i^{-1}v_i$。令 $y_1=V_2z_2$、$y_2=V_1z_1$，则 $z_i=q_i-W_i y_i$。回代后只余一个 $2r$ 阶系统，

<div id="zh-eq-9-2" markdown="1">
$$
\begin{pmatrix}I&V_2W_2\\ V_1W_1&I\end{pmatrix}
\binom{y_1}{y_2}=\binom{V_2q_2}{V_1q_1}.
\tag{9.2}
$$
</div>

同壁递归分解的各层也可按这个公式合并，两个非对角秩可以不同。

### 9.3 历史亏损热启动与右预条件迭代 {#zh-sec-9-3}

用 $j$ 标记闭合调用。同一物理步的预测、校正和换树重解都可能产生新的右端。先计算当前预条件解，再沿用上次解中预条件未能给出的部分，

<div id="zh-eq-9-3" markdown="1">
$$
x_0^{(j)}=P_j^{-1}b_j+
\Pi_{j\leftarrow j-1}\big(x^{(j-1)}-P_{j-1}^{-1}b_{j-1}\big).
\tag{9.3}
$$
</div>

无历史时第二项为零。面板改变时按物理质量投影并逐壁去均值。固定树和步长时，$\Pi=I$，$P_j=P_{j-1}=P_h$，直接代入可得

$$
b_j-A_h x_0^{(j)}=(b_{j-1}-A_hx^{(j-1)})
+(I-A_hP_h^{-1})(b_j-b_{j-1}).
$$

上次已收敛时，初始残差主要取决于预条件子对右端增量的逼近精度。右端变化剧烈时，热启动未必减少迭代。这个历史差值只提供迭代初值，与式 (3.7) 中的 $g^n,B$ 分开保存。取 $r_0=b-A_hx_0$，令

$$
A_hP_h^{-1}y=r_0,\qquad x=x_0+P_h^{-1}y,\qquad
r_0-A_hP_h^{-1}y=b-A_hx .
$$

右端为零时直接取 $x=0$。否则每步保存 $z_j=P_h^{-1}v_j$，对 Arnoldi 向量的像 $A_hz_j$ 做两遍修正 Gram–Schmidt 正交化，用 Givens 旋转更新最小二乘残差。停止阈值为 $2\times10^{-13}\|b\|_2$，即使停滞或达到 48 步上限也必须满足，否则报错。

### 9.4 全树独立复核 {#zh-sec-9-4}

合成 $F^{n+1}=F_{\mathrm{known}}+R_{*,h}x$ 后，在全树重新求解泊松方程。对尚未施加速度边界修正的结果，要求

<div id="zh-eq-9-4" markdown="1">
$$
e_{\mathrm{check}}=\|C_h K_h^{\mathcal T\to\mathcal T}F^{n+1}\|_2
\le 2\times10^{-8}\|b\|_2+10^{-13}.
\tag{9.4}
$$
</div>

通过后复用这次求解的流函数恢复速度。标准算例非零右端中，$e_{\mathrm{check}}/\|b\|_2$ 最大为 5.37e-13。它来自全树复算，与旋转更新的递推残差有不同的误差来源。图 2 中七个消融算例的 Stage 4 每次闭合最多迭代 2 步。

![图 2：三羽流壁面迹和面板端点。右上为末帧叶盒数，右下为迭代分布，柱顶为闭合总次数。](../../../assets/tree-vs/figures/fig02_wall_closure_mechanics_cn.svg){width="8749" height="4995"}

## 10. 动态换树、完整算法与复杂度 {#zh-sec-10}

### 10.1 初温与启动热层的分辨率 {#zh-sec-10-1}

给定 $h=T_f/N_t$，先在每叶采样 $16\times16$ 个初温值，截到 $\mathbb Q_7$ 并校正壁迹。除尾模态和回代误差外，还在高斯包中心及其周围一个包宽内的九点检查，避免窄包落在采样点之间。每次细化后恢复 2:1 平衡。

初温已解析时，启动热层仍可能比贴壁叶细。用 $K_h F_0$ 的壁面响应检查 $\operatorname{erfc}(\delta/\sigma)$ 的分辨率。只要存在非零响应，每个壁叶均须满足 $h_b(1-\cos(\pi/16))/2\le\sigma$。将十六点剖面截到七次，检查八点、十六点和壁面端点的最大误差，再乘本叶壁面导数峰值与全树一阶导数峰值之比，要求不超过树容差。若树改变，重算初始响应，直至分辨率达标，再按式 (3.4) 保存 $B$。

### 10.2 演化期的细化与合并 {#zh-sec-10-2}

水平非匀质问题在接受第 $k=1,5,9,\ldots$ 步后检查网格，末步除外。对二维涡量代表场和温度分别计算全局峰值 $A_j$。以 $c_{pq}^{(r)}$ 表示当前多项式在 $r$ 点网格上的系数，$E_8$ 将八点值延拓到十六点。若任一通道满足下式，则标记叶盒细化，

<div id="zh-eq-10-1" markdown="1">
$$
\max\left\{\sum_{p+q\ge8}|c_{pq}^{(16)}|,
\ 0.02\sum_{p+q\ge6}|c_{pq}^{(8)}|,
\ h\|S_{16}-E_8 S_8 E_8^\top\|_{\max}\right\}
>\mathrm{tol}_{\mathrm{tree}} A_j .
\tag{10.1}
$$
</div>

前两项衡量场的高阶模态，末项估计源截断对一步更新的影响。细化时直接限制父多项式。合并四个兄弟叶时，设 $T_i$ 为父区间到第 $i$ 个半区间的限制，$P_i=\tfrac12M^{-1}T_i^\top M$，则父盒的物理质量投影为 $\sum_{i,j=1}^2P_i F_{ij}P_j^\top$。

候选父盒需满足层级、热层分辨率与平衡约束。将投影值回代到全部旧节点，检查温度、涡量、体积解、源历史、一维剖面和两套壁面历史。父盒指标及相应回代误差须低于各自峰值的 $0.035\,\mathrm{tol}_{\mathrm{tree}}$ 倍。任一量不通过就保留子盒。

### 10.3 换树后在同一时刻重新闭合 {#zh-sec-10-3}

记旧树、新树为 $o,p$，场转移为 $T$，壁面转移为 $\Pi_w$。源投影、泊松迹和热层表均随树改变，一般有

$$
C_p K_p T\ne\Pi_w C_o K_o,\qquad TR_{*,o}\ne R_{*,p}\Pi_w .
$$

旧树无滑移并不能保证新树无滑移。转移本步尚未叠加热层的体积涡量、温度、平均流及所需历史，在新面板上重建 $W_n$ 和未知列，仍以原来的 $n,h$ 求解式 (7.2)。若转移了完整涡量再加一次热层，就会重复计算壁面贡献。重解后重新构造速度和源。

即使没有换树，$g_*$ 也不一定等于叶内八个竖直根节点外推到壁面的迹。薄层未被七次多项式精确表示时，二者会有差异。因此下一步采用最终接受场的多项式迹，

<div id="zh-eq-10-2" markdown="1">
$$
g^{n+1}=\mathsf E\mathsf T\,\gamma_{\mathrm{poly}}F_{\mathrm{accepted}}^{n+1}.
\tag{10.2}
$$
</div>

两套壁面历史分别是这个逐步更新的迹与固定步长的启动系数 $B$。换树时两者都要转移。

### 10.4 一次接受步的执行顺序 {#zh-sec-10-4}

1. **步初传播。** 计算当前扭矩。缓存式 (4.1) 中温度和涡量的第一项，以及式 (4.2) 的 $H_1(2h/3)\theta^n$。
2. **预测。** 给出 $L_c$，计算步末温度和 $\theta_c$，由后者求浮力扭矩。完成体积涡量与平均流推进，按式 (4.3) 修正两个二维通道的步末值。
3. **闭合。** 加入 $W_n$，构造 $b$，求解式 (7.2)。叠加未知热层，全树复核后按式 (5.3) 恢复速度，重算 $L_{\mathrm{trial}}$。
4. **校正与接受。** 若还需校正，用第 4.2 节的校正式替换预测值，重复第 2、3 步。仅在最后一轮后移动源历史并接受状态。
5. **换树和保存。** 若网格改变，按第 10.3 节在同一物理时刻重解。最后更新式 (10.2)，计算诊断量，输出检查点。

若输入温度沿水平方向恒定且初始静止，则浮力扭矩为零。该分支跳过中间温度、扭矩和非线性求值，无需强制前两步校正，也不在演化期换树。

### 10.5 算子调用次数与复杂度 {#zh-sec-10-5}

对 Stage 4 的水平非匀质算例，记一次接受步的校正次数为 $c$，实际换树指示量为 $I_{\mathrm{mesh}}$。每次闭合内，$I_{\mathrm{init}}$ 表示是否计算初始残差，$k$ 为 Krylov 步数。

| 操作 | 调用数 | 实现 |
| --- | --- | --- |
| 每步二维热传播 | $3+3(1+c)$ | `rb_vs_heat` |
| 每步壁面闭合 | $1+c+I_{\mathrm{mesh}}$ | `rb_vs_solver`、`rb_vs_mesh` |
| 每次闭合的掩码泊松求值 | $1+I_{\mathrm{init}}+k$ | `rb_vs_wall` |
| 每次闭合的全树泊松求值 | 1 | `rb_vs_wall` |

以 `focus_quarter` 的 12 步记录为例，前两步各校正一次，第 1、5、9 步换树。热传播共 $12\times6+2\times3=78$ 次，闭合共 $12+2+3=17$ 次。17 个右端均非零，累计 32 个 Krylov 步，故掩码求值 $17+17+32=66$ 次。计入一次初始检查，全树求值 18 次。末帧有 304 个叶盒、66 个下壁面板和 8 个上壁面板，壁面系统维数为 590。

固定阶树算子的代价只占完整步的一部分。$S$ 个竖直分段上的一维热矩阵存储与作用为 $O(S^2)$，单壁 $m_i$ 个自由度的预条件矩阵在分层压缩前占用 $O(m_i^2)$ 存储。完整耗时还取决于热层连接数、低秩因子、迭代次数及换树重建频率。后面的消融实验分别测量这些操作对总耗时的影响。

## 11. 对比基准与实验评测口径 {#zh-sec-11}

### 11.1 三类纯双 Chebyshev 对比求解器 {#zh-sec-11-1}

四个程序均在 AMD Ryzen 9 7940H、Windows 上单线程运行。现代 Fortran 模块用 GNU Fortran 16.1.0 编译，主要选项为 `-O3 -ffp-contract=off -std=f2018`。水平和竖直离散均采用实数 Chebyshev 多项式。

1. **`Base-SingleCheb`（单域双 CGL 耦合谱方法）**：在单张全局 $N_x \times N_z$ Chebyshev–Gauss–Lobatto 网格上采用实周期奇异值配对模态，以二阶 Crank–Nicolson / Adams–Bashforth（CN–AB2）紧耦合 Schur 补消去压力。该方法无分片接口开销，但水平节点仅在周期接缝 $x\in\{0,1\}$ 处呈 $O(N_x^{-2})$ 聚密，在区间内部 $x\in(0.15, 0.85)$ 退化为 $O(N_x^{-1})$。
2. **`Base-UniformCheb`（均匀二进分片无散谱元方法）**：将计算域等分为 $2^\ell \times 2^\ell$ 个等宽双 CGL 面板，在分片 $C^1$ 原函数无散 Galerkin 基上采用 8 级 5 阶 `ARK548L2SA` 半隐式格式推进。它兼具位置均匀性与逐点代数无散性，用于衡量无局部自适应的均匀加密代价。
3. **`Base-MappedCheb-IMEX`（双面板有理拉伸 Woodbury 隐式谱方法）**：传统谱方法针对边界层与局部羽流强化后的高性能基准。它将水平域对称切分为 $[0,0.5]\cup[0.5,1]$ 两块面板并施加双向有理坐标拉伸 $(b_x, b_z)$，在逐模无散原函数基下利用竖直二阶算子的低秩亏格性质，通过每模态秩 $\le 6$ 的 Woodbury 公式在 $O(6M_x M_z)$ 复杂度内隐式耦合黏性、热扩散、无滑移与线性浮力。其节点在 $x\in\{0, 0.5, 1\}$ 三处接缝高度聚密，但在面板腹地或多羽流交错位置仍会遇到横向分辨率退化。

固定网格与局部细化的差别要结合具体初值及容差评估。下面使用相同误差门槛，分别比较达标时间和内存。

### 11.2 标准测试算例与误差、计时评测口径 {#zh-sec-11-2}

全部评测算例均从静止初值 $\boldsymbol{u}_0 = \boldsymbol{0}$ 启动，划分为低 $\mathrm{Ra}$ 全域光滑流动（4 个）与高 $\mathrm{Ra}$ 局部窄羽流及多尺度演化（6 个标准算例 + 2 个附加非二进平移算例）两组，具体物理参数列于表 11.1。四个可执行程序仅读取纯数值参数文件，不含任何算例名称分支或掩码硬编码。

**表 11.1** 十个标准算例与两个补充平移位置

| 算例组别 | 算例代号 | $\mathrm{Ra}$ | $\mathrm{Pr}$ | 演化时长 $T$ | 初始温度扰动 $\theta_0(x,z)$ 空间特征 | 测试目的 |
| :--- | :--- | :---: | :---: | :---: | :--- | :--- |
| **第一组**<br>低 $\mathrm{Ra}$ 光滑流 | `hydro` | $5\times 10^3$ | $0.7$ | $6\times 10^{-3}$ | 水平均匀层结 $0.02\sin(\pi z)$ | 静水平衡与零寄生速度保持 |
| | `center` | $5\times 10^3$ | $0.7$ | $6\times 10^{-3}$ | 中心单高斯热斑 $(0.5, 0.5)$，标准差 $\sigma=0.055$ | 光滑耦合流基准与时空收敛阶 |
| | `pair` | $5\times 10^3$ | $0.7$ | $6\times 10^{-3}$ | $(0.3, 0.4)$ 热斑与 $(0.7, 0.6)$ 冷斑（$\sigma=0.055$） | 非对称双涡斑耦合演化 |
| | `roll` | $2.5\times 10^4$ | $1.0$ | $6\times 10^{-2}$ | 单模全域扰动，水平波数 $k=1$ | 全域滚胞与非线性过冲 |
| **第二组**<br>高 $\mathrm{Ra}$ 窄羽流 | `focus` | $1.28\times 10^8$ | $1.2$ | $10^{-5}$ | 底壁超窄热羽流 $(0.999, 0.007)$，$\sigma=0.003$ | 周期边界接缝 $x\approx 1$ 聚密区 |
| | `focus_moved` | $1.28\times 10^8$ | $1.2$ | $10^{-5}$ | 底壁超窄热羽流 $(0.499, 0.007)$，$\sigma=0.003$ | 双面板中缝 $x\approx 0.5$ 聚密区 |
| | `focus_quarter` | $1.28\times 10^8$ | $1.2$ | $10^{-5}$ | 底壁超窄热羽流 $(0.250, 0.007)$，$\sigma=0.003$ | 双面板半周期腹地（四分点） |
| | `shift_0371` / `shift_0137` | $1.28\times 10^8$ | $1.2$ | $10^{-5}$ | 同上羽流平移至 $x_0 = 0.371$ 与 $x_0 = 0.137$（用于 12.3 节） | 非二进一般面板腹地位置敏感性 |
| | `dual_plume` | $1.28\times 10^8$ | $1.2$ | $10^{-5}$ | 底壁 $(0.25, 0.007)$ 热羽流 + 顶壁 $(0.73, 0.993)$ 冷羽流（$\sigma=0.003$） | 上下固壁双羽流并发耦合 |
| | `staggered_triple` | $2.0\times 10^8$ | $1.0$ | $10^{-5}$ | 底壁 $(0.18, 0.007), (0.82, 0.007)$ 双热 + 顶壁 $(0.63, 0.993)$ 单冷（$\sigma=0.0024$） | 三股超窄羽流交错并发 |
| | `plume_ascend` | $3.2\times 10^8$ | $1.0$ | $6\times 10^{-5}$ | 底壁 $(0.31, 0.012)$ 强浮力热羽流（中心值 $+0.32,\ \sigma=0.0035$） | 蘑菇头加速抬升与动态分裂/粗化 |

初温是若干项之和。每项的周期距离 $d=x-x_0-\lfloor x-x_0+1/2\rfloor$，包络宽度为零时去掉指数因子。

$$\theta_{0,j}=A\sin^p(\pi z)\cos(2\pi k d)\exp\left(-\frac{d^2+(z-z_0)^2}{2\sigma^2}\right).$$

`hydro` 与 `roll` 不带包络，前者如表，后者取 $(A,p,k,x_0)=(0.03,1,1,0.19)$。`center` 与 `pair` 取 $p=2$、$k=0$，前者 $A=0.04$，后者两项分别为 $0.04$ 和 $-0.032$。各窄羽流取 $p=1$、$k=0$，按 $A\sin(\pi z_0)=\pm0.16$ 指定高斯中心的单项值，`plume_ascend` 改用 $+0.32$。

参考计算采用独立的高阶 Chebyshev 离散与 ETDRK4 时间积分。标准与平移算例经空间、时间分别加密，观测场最大相对变化为 1.89e-10。这是自收敛检查，不能当作相对精确解的严格上界。

- **全路径相对误差**：在演化区间 $[0, T]$ 内取 $6$ 个等距检查点 $t_m = mT/6$（$m=1,\dots,6$），分别按复合 Clenshaw–Curtis 求积计算速度与温度的相对 $L^2(D)$ 误差 $e_{\boldsymbol{u}}(t_m),\ e_\theta(t_m)$（`hydro` 静水速度为零，改取绝对 $L^2$ 范数）。定义全路径误差为 $E_{\text{path}} := \max_{1\le m\le 6}\max\{e_{\boldsymbol{u}}(t_m), e_\theta(t_m)\}$，步末误差为 $E_{\text{final}} := \max\{e_{\boldsymbol{u}}(T), e_\theta(T)\}$，正式达标门槛统一取 $E_{\text{path}} \le 10^{-3}$。
- **纯净墙钟耗时与峰值内存**：每个参数配置独立运行 1 次带诊断输出的观测进程与 3 次关闭一切场输出的纯净计时进程。汇报耗时取 Fortran 内部 64 位墙钟的三次中位数，峰值内存取三次计时进程操作系统工作集峰值（`PeakWorkingSetSize`）的最大值。

正文和插图中的 Single、Uniform 和 Mapped 分别指上述三种基准。`moved`、`quarter`、`dual`、`triple`、`ascend` 对应表 11.1 中的五个长名称。计时取各配置独立进程的中位数，不包含离线参考场生成和作图。

共计 152 个不同配置，其中 68 个传统方法配置沿用原始测量缓存。本次重测 84 个 Tree-VS 配置，包括 84 次观测和 252 次单独计时。本轮首末进程跨 2.01 小时，含进程间隙。`summary.json` 的 `archive_span_seconds` 跨越两轮测量。部分重测期间，其他处理器核运行精度测试或编译，系统负载可能影响计时。

## 12. 数值实验与结果分析 {#zh-sec-12}

<div id="zh-sec-6"></div>

### 12.1 四阶段消融与换树耗时 {#zh-sec-12-1}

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

### 12.2 十个标准算例的误差、时间与内存 {#zh-sec-12-2}

**表 12.1** 标准配置。每个单元格依次给出秒数和路径误差。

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

**表 12.2** 峰值工作集（MiB）与 Tree-VS 峰值规模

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

### 12.3 同一底壁羽流的五位置平移 {#zh-sec-12-3}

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

### 12.4 精度扫描与六个检查点 {#zh-sec-12-4}

光滑算例 `roll` 保留四种方法的完整精度扫描。下表在各方法已测样本内，选出满足指定门槛的最短运行时间。未在样本之间插值。

| 目标误差 | Tree-VS 秒 | Single 秒 | Uniform 秒 | Mapped 秒 |
| --- | --- | --- | --- | --- |
| 0.005 | 0.779 | 0.169 | 0.194 | 0.0946 |
| 0.001 | 1.1 | 0.307 | 0.229 | 0.128 |
| 0.0005 | 1.21 | 0.671 | 0.779 | 0.16 |
| 0.00025 | 1.4 | 1.34 | 1.32 | 0.235 |

三个局部算例的传统方法各测一个粗点，并复用标准门槛的测量。Tree-VS 各测八点，联合改变步数与树容差，高档使用 `eps_fgt=1e-10`、`iprec_fmm=4`。图中标记全部实测点，连线按耗时递增连接误差继续下降的点。

![图 9：局部羽流的 42 个实测点。虚线为常规门槛，底部标注各算例最小路径误差及其耗时。](../../../assets/tree-vs/figures/fig09_precision_scaling_cn.svg){width="8645" height="3470"}

**表 12.3** Tree-VS 路径误差最低的实测配置

| 算例 | 步数 | 容差 | 路径误差 | 末端误差 | 秒 | MiB | 叶盒 | 壁自由度 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `focus_quarter` | 48 | 1e-05 | 9.86e-06 | 3.48e-06 | 9.92 | 97.8 | 1168 | 2846 |
| `dual_plume` | 48 | 1e-05 | 1.18e-05 | 7.42e-06 | 24.4 | 126 | 2212 | 5390 |
| `staggered_triple` | 48 | 1e-05 | 1.04e-05 | 5.66e-06 | 33.8 | 135 | 2548 | 5942 |

表 12.3 中的耗时对应更严格的误差。三个局部算例在 $10^{-3}$ 以下没有传统方法的同档扫描，故不能把不同精度的计时比解释成同精度加速。24 组高精度数据见 `tree_vs_high_precision.csv`。

**标准配置的末端观测量与最差检查点**

| 算例 | Re / 参考 | 下壁 Nu / 参考 | 最差检查点 | 路径误差 | 末端误差 |
| --- | --- | --- | --- | --- | --- |
| `roll` | 35.428 / 35.424 | 4.0358 / 4.0342 | 4 | 3.28e-04 | 2.11e-04 |
| `staggered_triple` | 0.52577 / 0.5258 | 0.83328 / 0.83333 | 2 | 7.32e-04 | 1.70e-04 |
| `plume_ascend` | 5.3474 / 5.3486 | 0.94703 / 0.94704 | 1 | 8.66e-04 | 2.76e-04 |

![图 10：上排为 Tree-VS 的 Re（绿）与下壁 Nu（红），空心点为参考值。下排为速度和温度误差的较大者。各方法在同一检查点略作水平错位。](../../../assets/tree-vs/figures/fig10_observables_checkpoints_cn.svg){width="8580" height="4522"}

### 12.5 时间阶、空间容差与交叉控制 {#zh-sec-12-5}

在光滑算例 `center` 上使用 `iprec_fmm=4` 和 `eps_fgt=1e-11`。时间扫描固定树容差为 2.56e-08。连续二分步长后，末端联合误差的观测阶为 2.931–2.962。空间扫描固定 384 步，将树容差从 0.01 收紧至 5.12e-09。容差与网格宽度之间没有固定比例，因此不把对容差的对数斜率解释为网格阶。

| 步数 | 时间步长 | 路径误差 | 末端误差 | 时间阶（末端） |
| --- | --- | --- | --- | --- |
| 12 | 5.00e-04 | 4.30e-05 | 2.84e-05 | – |
| 24 | 2.50e-04 | 6.38e-06 | 3.72e-06 | 2.931 |
| 48 | 1.25e-04 | 9.45e-07 | 4.84e-07 | 2.945 |
| 96 | 6.25e-05 | 1.28e-07 | 6.21e-08 | 2.962 |

将时间末档的树容差进一步收紧至 5.12e-09，路径误差的绝对变化为 7.88e-13。在空间末档，192 步时路径误差为 1.85e-08，384 步时为 5.68e-09，末端误差为 1.02e-09。这表明最紧空间档仍受时间离散影响。

![图 11：步长与容差扫描。右图的 Δ 为收紧树容差或减半步数带来的路径误差绝对变化。](../../../assets/tree-vs/figures/fig11_convergence_cn.svg){width="8474" height="3298"}

### 12.6 上升羽流、动态网格与守恒收支 {#zh-sec-12-6}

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

### 12.7 旧版复核与当前版本的一致性 {#zh-sec-12-7}

`legacy_crosscheck.csv` 的 37 行覆盖八个旧算例。原始验收将修复前缓存与 `rb_forced_benchmark` 比较，路径误差最大差为 9.68e-12，满足 $10^{-9}$ 要求。新版加强了初温分辨率和粗化历史检查，可能改变起始树、启动次数和误差。新版 S4 与旧基准的最大路径误差变化为 9.41e-06。下表单独报告这一变化，当前算法的阶段一致性见第 12.1 节。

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

## 13. 结论与选型建议 {#zh-sec-13}

全域光滑且存在显著速度的三个算例中，Mapped 适合追求短耗时。高 Ra 窄羽流分布在面板内部或多个位置时，Tree-VS 能把自由度集中在随时间变化的局部区域。若内存受限，仍应查看表 12.2，因为接缝附近的映射网格可能更省内存。

对新初值，先检查初温、扩散层和两套壁面历史的分辨率，再比较最差检查点与末端误差。时间与空间容差应分别控制。本文的性能结论限于所测参数、单线程平台与有限时间区间。

<!-- zdd-lang:en -->

## Abstract {#en-abstract}

For two-dimensional Rayleigh–Bénard convection with horizontal periodicity and two stationary walls, the wall velocity is prescribed while the wall vorticity evolves with the flow. Tree-VS advances temperature and volume vorticity on a balanced quadtree. A one-dimensional partition induced by the leaves carries the mean flow. Each wall leaf supplies an eight-node panel, and the no-slip condition determines its density. Closure combines a local heat double layer, masked Poisson evaluations and right-preconditioned GMRES. Velocity follows from the curl of a piecewise $C^1$ streamfunction.
{#en-abstract-method}

All four solvers met the six-checkpoint tolerance $E_{path}\le 10^{-3}$ on all ten standard cases. The largest of the 40 errors was 9.12e-04. The mapped method had the lowest median time for `center`, `pair` and `roll`. Tree-VS had the lowest median on the six localized high-Ra cases, with a speedup of 1.28–24.13× over the mapped solver. Eight Tree-VS configurations per case on three plume problems yielded best path errors between 9.86e-06 and 1.18e-05. The high-accuracy extension covers Tree-VS alone, so a four-solver ranking at that tolerance remains open.

## 1. Introduction {#en-sec-1}

Suppose the temperature and velocity are known at the start of a step. MOI-FGT advances heat with horizontal periodicity and homogeneous Dirichlet data on the plates. MOI-FMM recovers a streamfunction with zero wall values from a vorticity field. Applying the two solvers in succession enforces impermeability but generally leaves tangential slip. How much vorticity must enter the fluid over the step to cancel that slip?

Figure 1 outlines one Tree-VS step. The volume update determines the slip to cancel. A solve on the two walls supplies the vorticity correction, after which the velocity is recovered on the full tree. Short-time diffusion confines the correction to thin layers, whereas the Poisson inverse couples those layers to every point on both walls. The first property determines which leaves receive vorticity. The second determines the structure of the wall system.

![Figure 1: One update and a schematic 2:1 balanced tree.](../../../assets/tree-vs/figures/fig01_workflow_en.svg){width="10000" height="4860"}

Local plumes can lie on the periodic seam, inside a fixed panel or at several positions on both walls. All four solvers use real Chebyshev polynomials in both directions. A four-stage ablation isolates the cost of closure before comparison with three spectral methods. Translating an unchanged initial profile isolates the effect of node placement. Timings come from the modern Fortran solvers. An independent fixed-form version serves as a numerical check.

## 2. Governing Equations and Three-Channel Decomposition {#en-sec-2}

### 2.1 Removing the conductive state {#en-sec-2-1}

Scale length, time and temperature by the plate separation, thermal diffusion time and imposed temperature difference. The domain $D=[0,1)\times[0,1]$ is periodic in $x$, with vertical coordinate $z$. The bottom and top temperatures are 1 and 0, respectively, and $\boldsymbol u=(u,w)^\top=\boldsymbol 0$ on both walls. The total temperature $T$, total pressure $P_{\mathrm{tot}}$ and velocity satisfy the Oberbeck–Boussinesq equations

<div id="en-eq-2-1" markdown="1">
$$
\begin{cases}
\partial_t \boldsymbol{u} + (\boldsymbol{u}\cdot\nabla)\boldsymbol{u} = \mathrm{Pr}\,\Delta\boldsymbol{u} - \nabla P_{\text{tot}} + \mathrm{Ra}\,\mathrm{Pr}\,T\,\boldsymbol{e}_z, \\[4pt]
\partial_t T + (\boldsymbol{u}\cdot\nabla)T = \Delta T, \qquad \nabla\cdot\boldsymbol{u} = \partial_x u + \partial_z w = 0,
\end{cases}
\tag{2.1}
$$
</div>

In Sections 2–10 write $d=\mathrm{Pr}$. The hydrostatic pressure $P_{\mathrm{cond}}=\mathrm{Ra}\,d(z-z^2/2)$ balances the buoyancy of the linear temperature profile $1-z$. Set

<div id="en-eq-2-2" markdown="1">
$$
T(x,z,t) = (1 - z) + \theta(x,z,t), \qquad
P_{\text{tot}}(x,z,t) = P_{\text{cond}}(z) + p(x,z,t),
\tag{2.2}
$$
</div>

so that $\theta$ vanishes on both walls. Advection of the conductive profile gives $\boldsymbol u\cdot\nabla(1-z)=-w$, hence the source $+w$ in the perturbation equation.

### 2.2 Mean flow and fluctuating vorticity {#en-sec-2-2}

Let $\mathcal M_x q=\int_0^1q(x,z)\,dx$, $\mathcal Q_x=I-\mathcal M_x$ and $\bar u=\mathcal M_xu$. Incompressibility gives $\partial_z\mathcal M_xw=0$, and impermeability gives $\mathcal M_xw=0$. The horizontal flux $\int_0^1u\,dz$ can vary in time. Representing the entire horizontal velocity by the vertical derivative of a streamfunction vanishing at both walls would force this flux to zero. We therefore evolve $\bar u$ separately and use a streamfunction for the remaining velocity. For total vorticity $\zeta=w_x-u_z$, we have $\mathcal M_x\zeta=-\partial_z\bar u$ and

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

### 2.3 Three diffusion equations and their sources {#en-sec-2-3}

Average the horizontal momentum equation and project the curl of the momentum equations onto the zero-mean subspace. Periodicity of the pressure and incompressibility give

<div id="en-eq-2-4" markdown="1">
$$
\begin{aligned}
\partial_t\theta-\Delta\theta &= S_\theta
  =w-\nabla\cdot(\boldsymbol u\theta),\\
\partial_t\omega-d\Delta\omega &= S_\omega
  =\mathcal Q_x[-\boldsymbol u\cdot\nabla\zeta+\mathrm{Ra}\,d\,\partial_x\theta],\\
\partial_t\bar u-d\partial_{zz}\bar u &= S_{\bar u}
  =-\partial_z\mathcal M_x(uw).
\end{aligned}
\tag{2.4}
$$
</div>

Here $\theta|_{\partial D}=\bar u|_{\partial D}=0$. The vorticity equation advances $\omega$ but advects $\zeta=\omega-\partial_z\bar u$. Substituting $\omega$ for $\zeta$ in the advection term would omit $w\,\partial_{zz}\bar u$.

### 2.4 Which boundary condition remains to be imposed? {#en-sec-2-4}

Let $A=-\Delta_D$ be the negative Laplacian with horizontal periodicity and zero Dirichlet wall data, $K=A^{-1}$ and $H_\kappa(a)=\exp(-\kappa a A)$. With $t_n=nh$, the temperature satisfies

<div id="en-eq-2-5" markdown="1">
$$
\theta(t_{n+1}) = H_1(h)\theta(t_n) + \int_0^h H_1(h-\tau)\,S_\theta(t_n+\tau)\,d\tau.
\tag{2.5}
$$
</div>

The mean flow uses the one-dimensional heat semigroup and $S_{\bar u}$. For vorticity, $\psi=K\omega$ already gives $\psi|_{\partial D}=0$ and hence $w|_{\partial D}=0$. Since $\bar u|_{\partial D}=0$, tangential no slip also requires

<div id="en-eq-2-6" markdown="1">
$$
\partial_z\psi(x,0,t) = 0, \qquad
\partial_z\psi(x,1,t) = 0 \qquad (\forall x\in[0,1)).
\tag{2.6}
$$
</div>

Define the inward normal trace $\mathcal C\psi=(\psi_z|_0,-\psi_z|_1)^\top$. Equation (2.6) constrains $\mathcal CK\omega$. On the wall $w_x=0$ but $u_z$ is unknown, so zero vorticity cannot be prescribed for the heat equation.

### 2.5 From the volume solution to wall closure {#en-sec-2-5}

First advance vorticity with zero wall data to obtain $\omega_{\mathrm{vol}}^{n+1}$. The missing contribution solves a heat equation with zero initial data and no volume forcing. Let $\mathcal G_d$ be the homogeneous Dirichlet heat kernel, $\nu_\eta$ the outward source normal, $z_{\mathrm{bot}}=0$ and $z_{\mathrm{top}}=1$. With the double-layer density $\boldsymbol\mu$ defined using this outward derivative,

<div id="en-eq-2-7" markdown="1">
$$
\begin{aligned}
\omega^{n+1}&=\omega_{\mathrm{vol}}^{n+1}+\mathcal R_h\boldsymbol\mu,\\
\omega_{\mathrm{vol}}^{n+1}
 &=H_d(h)\omega^n+\int_0^hH_d(h-\tau)S_\omega(t_n+\tau)\,d\tau,\\
(\mathcal R_h\boldsymbol\mu)(x,z)
 &=d\int_0^h\sum_{j\in\{\mathrm{bot},\mathrm{top}\}}\int_0^1
 \partial_{\nu_\eta}\mathcal G_d(x-y,z,z_j;h-\tau)\,\mu_j(y,\tau)\,dy\,d\tau .
\end{aligned}
\tag{2.7}
$$
</div>

Imposing (2.6) at the end of the step gives

<div id="en-eq-2-8" markdown="1">
$$
\big(\mathcal{C} K \mathcal{R}_h\big)\boldsymbol{\mu} = -\mathcal{C} K \omega_{\text{vol}}^{n+1}.
\tag{2.8}
$$
</div>

### 2.6 Sign of the density and the physical trace {#en-sec-2-6}

Write $\gamma$ for restriction to both walls and $g(\tau)=\gamma\omega(t_n+\tau)$. In Green's formula the boundary term is $d(\mathcal G_d\partial_\nu\omega-\omega\partial_\nu\mathcal G_d)$. The first term vanishes on the wall, so $\boldsymbol\mu=-g$ in (2.7). In what follows we use the positive kernel $-d\,\partial_{\nu_\eta}\mathcal G_d$ as in the implementation, with $R_hg=\mathcal R_h(-g)$.

At distance $r$ from the emitting wall and lag $a>0$, the source and its reflection add after differentiation. The normal factor is

$$
L(r,a)=\frac{r\,e^{-r^2/(4da)}}{\sqrt{4\pi d}\,a^{3/2}},\qquad
\int_0^h L(r,a)\,da=\operatorname{erfc}\!\left(\frac{r}{\sqrt{4dh}}\right).
$$

As $r\downarrow0$ the integral tends to 1. The interior trace for continuous data is therefore $\gamma R_hg=g(h)$, with no additional jump factor. A full wall history now determines the final vorticity. Does no slip at the endpoint determine that history?

## 3. Wall Vorticity Closure and Approximation of the Time History {#en-sec-3}

### 3.1 Why endpoint no slip leaves the history undetermined {#en-sec-3-1}

Fix the volume forcing for the current update. In terms of the physical wall data, (2.8) reads

<div id="en-eq-3-1" markdown="1">
$$
\mathcal CK\omega_{\mathrm{vol}}^{n+1}=-\mathcal CKR_hg .
\tag{3.1}
$$
</div>

The left side specifies one function of $x$ on each wall. The unknown $g$ on the right also depends on the time $\tau$ within the step. Even prescribed endpoint vorticities leave freedom in the interior. Perturb only the lower wall by

$$
\delta g_0(y,\tau)=\tau(h-\tau)(a_0+a_1\tau+a_2\tau^2)\cos(2\pi y),
\qquad \delta g_1=0 .
$$

Both endpoint values are unchanged. The heat and Poisson kernels are even and translation invariant in the horizontal direction, so the slip retains this single cosine mode. Setting its two wall amplitudes to zero imposes only two homogeneous linear constraints on three coefficients. A nonzero perturbation therefore exists with no effect on endpoint slip. We restrict the time dependence so that only one endpoint value $g_*$ remains unknown at each wall position.

### 3.2 Slip generated by a start from rest {#en-sec-3-2}

Measure $t$ from the start of the flow. At rest $\omega^0=0$ and the advective terms vanish, so $F_0=S_\omega(0)=\mathrm{Ra}\,d\,\partial_x\theta_0$. Strong continuity of the heat semigroup and continuity of the forcing at zero give

$$
\frac{\omega_{\mathrm{vol}}(t)}{t}
=\int_0^1 H_d(t(1-v))S_\omega(tv)\,dv\longrightarrow F_0,
\qquad
\mathcal CK\omega_{\mathrm{vol}}(t)=tA_0+o(t),\quad A_0=\mathcal CKF_0 .
$$

The pair of functions $A_0$ measures the initial slip rate. To evaluate the contribution of a thin vorticity layer to the same order, let $Eq$ be the periodic harmonic extension of smooth wall data $q$, with $\Delta Eq=0$ and $\gamma Eq=q$. Green's identity for $\psi=Kf$ gives

<div id="en-eq-3-2" markdown="1">
$$
\langle q,\mathcal CKf\rangle_{\partial D}
=-\int_{\partial D} q\,\partial_\nu\psi\,dS
=\int_D(Eq)f\,dX .
\tag{3.2}
$$
</div>

Near wall $j$, $Eq=q_j+O(r)$ and horizontal heat convolution changes smooth $q_j$ by $O(a)$. The normal kernel of Section 2.6 satisfies

$$
\int_0^\infty L(r,a)\,dr=\sqrt{\frac d{\pi a}},
\qquad \int_0^\infty rL(r,a)\,dr=d .
$$

The first integral supplies the leading kernel, while the second bounds the error from the harmonic extension. Other vertical images are exponentially small. For $g$ continuous from zero, the resulting Abel integral in the weak sense of (3.2) is

<div id="en-eq-3-3" markdown="1">
$$
\mathcal CKR_tg=\sqrt{\frac d\pi}\int_0^t\frac{g(\tau)}{\sqrt{t-\tau}}\,d\tau+o(t).
\tag{3.3}
$$
</div>

### 3.3 Computing the square-root coefficient $B$ {#en-sec-3-3}

A leading term $\beta t^\alpha$ in $g(t)$ contributes at order $t^{\alpha+1/2}$ in (3.3). Cancellation of a nonzero component of $tA_0$ requires $\alpha=1/2$. Since $\int_0^1\sqrt{v/(1-v)}\,dv=\pi/2$, matching coefficients gives

<div id="en-eq-3-4" markdown="1">
$$
A_0+\frac{\sqrt{\pi d}}2\beta=0,\qquad
\boxed{B=\sqrt h\,\beta=-2\sqrt{\frac h{\pi d}}\,\mathcal CKF_0 .}
\tag{3.4}
$$
</div>

For a fixed step size, solve one Poisson problem with the initial torque $F_0$, take inward derivatives on both walls and apply the factor in (3.4). The initial streamfunction itself is zero and would lose the entire startup term. Components with $A_0=0$ have $B=0$.

For example, with $\theta_0=A_T\sin(\pi z)\cos(2\pi(x-x_0))$, one has $KF_0=F_0/(5\pi^2)$. Both inward derivatives have the same sign, giving $B=(4/5)A_T\mathrm{Ra}\sqrt{dh/\pi}\sin(2\pi(x-x_0))$ on both walls. This mode checks the upper-wall sign and the $\sqrt h$ scaling.

### 3.4 Exact startup shape and midpoint matching on later steps {#en-sec-3-4}

Set $s=\tau/h\in[0,1]$, with known left endpoint $g^n$ and unknown right endpoint $g_*$. The leading term on this step is $B\sqrt{n+s}$. Subtract it, interpolate the remainder linearly at the endpoints, then restore it to obtain

<div id="en-eq-3-5" markdown="1">
$$
\begin{aligned}
p_n(s)&=(1-s)(g^n-B\sqrt n)+s(g_*-B\sqrt{n+1})+B\sqrt{n+s}\\
&=(1-s)g^n+s g_*+B\rho_n(s),\\
\rho_n(s)&=\sqrt{n+s}-(1-s)\sqrt n-s\sqrt{n+1}.
\end{aligned}
\tag{3.5}
$$
</div>

With $g^0=0$ the first step uses $\widetilde g_0=s g_*+B(\sqrt s-s)$ directly. The subtraction $-Bs$ removes the contribution already present in the endpoint line. Omitting it would give $g_*+B$ at $s=1$. For $g_*=B$ the full curve is exactly $B\sqrt s$.

For $n\ge1$, $\rho_n$ is smooth and vanishes at both ends. To reuse one curvature table on every later step, take $\phi_3(s)=s(s-1)/2$ and impose $c_n\phi_3(1/2)=\rho_n(1/2)$. This gives

<div id="en-eq-3-6" markdown="1">
$$
c_n=8\left(\frac{\sqrt n+\sqrt{n+1}}{2}-\sqrt{n+\tfrac12}\right),
\qquad \widetilde g_n(s)=(1-s)g^n+s g_*+c_nB\phi_3(s).
\tag{3.6}
$$
</div>

Concavity gives $c_n<0$. Since $\phi_3$ is negative inside the interval, the correction raises the chord toward the square root. The three-point interpolation remainder gives $\rho_n-c_n\phi_3=O(n^{-5/2})$. This estimate concerns only the shape approximation and does not determine the temporal order of the full scheme.

### 3.5 Four response tables and one unknown trace {#en-sec-3-5}

For a spatial wall function $v$, define $R^{(i)}v=R_h[\phi_i(\tau/h)v]$. The four weights inside the heat integral are

$$
\phi_1=1-s,\quad \phi_2=s,\quad \phi_3=s(s-1)/2,\quad \phi_4=\sqrt s-s .
$$

Only the second table multiplies the unknown. Set $R_*=R^{(2)}$ and collect the other terms with the known vorticity. Equation (3.1) becomes

<div id="en-eq-3-7" markdown="1">
$$
\begin{aligned}
W_n&=\begin{cases}
 R^{(4)}B,& n=0,\\
 R^{(1)}g^n+c_nR^{(3)}B,& n\ge1 ,
\end{cases}
&\omega_{\mathrm{known}}&=\omega_{\mathrm{vol}}^{n+1}+W_n,\\
\mathcal CKR_*g_*&=-\mathcal CK\omega_{\mathrm{known}},
&\omega^{n+1}&=\omega_{\mathrm{known}}+R_*g_* .
\end{aligned}
\tag{3.7}
$$
</div>

### 3.6 Uniqueness after restricting the history {#en-sec-3-6}

For fixed step size and known data, two candidate histories differ by $(\tau/h)v$. Subtract $(\tau/h)Ev$ from the corresponding heat response. The remainder has zero boundary and initial values and forcing $-Ev/h$, so

$$
R_*v=\left(I-\frac1h\int_0^h H_d(a)\,da\right)Ev .
$$

By (3.2) and the lowest eigenvalue $\pi^2$ of $A$, every $v\ne0$ satisfies

<div id="en-eq-3-8" markdown="1">
$$
\langle v,\mathcal CKR_*v\rangle_{\partial D}
\ge\left(1-\frac{1-e^{-d\pi^2h}}{d\pi^2h}\right)\|Ev\|_{L^2(D)}^2>0 .
\tag{3.8}
$$
</div>

Thus a solution of (3.7), if it exists, has a unique trace in continuous space. Panel quadrature, leaf projection and truncation enter the spatial discretization, so (3.8) does not establish symmetry or positive definiteness of the final matrix. We next construct the volume update for the right side and the wall response for the left.

## 4. Third-Order Volume Integration and Near-Wall Correction {#en-sec-4}

### 4.1 Two positive diffusion lags {#en-sec-4-1}

Let $q$ denote the volume update of $\theta$, $\omega$ or $\bar u$, with diffusivity $\kappa=1,d,d$, respectively. Apply the two-node left Radau rule to the Duhamel integral. With the first node fixed at zero, matching moments through degree two gives $c=2/3$ and weights $1/4,3/4$. Combining terms with equal lag and writing $S_{q,c}\approx S_q(t_n+ch)$ yields

<div id="en-eq-4-1" markdown="1">
$$
V_q=H_\kappa(h)\left(q^n+\tfrac h4 S_{q,n}\right)
+\tfrac{3h}{4}H_\kappa(h/3)S_{q,c}.
\tag{4.1}
$$
</div>

Both heat propagations have positive lags. Uniform bounds on the first three time derivatives of the integrand give a local quadrature error of $O(h^4)$. An $O(h^3)$ error in the stage source also contributes $O(h^4)$ after multiplication by the step size. Uniformity can fail near a wall.

### 4.2 Prediction and correction of the three sources {#en-sec-4-2}

Separate the buoyancy torque and set $L=(S_\theta,-\mathcal Q_x(\boldsymbol u\cdot\nabla\zeta),S_{\bar u})$. Prediction at $s=2/3$ uses present and earlier sources. Once wall closure and velocity recovery give the trial endpoint source $L_{\mathrm{trial}}$, correction interpolates through that endpoint. All components use the same coefficients.

| Start | Predictor $L_c$ | Corrector $L_c$ |
| --- | --- | --- |
| $n=0$ | $L_0$ | $(L_0+2L_{\mathrm{trial}})/3$ |
| $n=1$ | $(5L_1-2L_0)/3$ | $[5(L_1+L_{\mathrm{trial}})-L_0]/9$ |
| $n\ge2$ | $(20L_n-16L_{n-1}+5L_{n-2})/9$ | $[5(L_n+L_{\mathrm{trial}})-L_{n-1}]/9$ |

Horizontally varying cases use at least one Picard correction in each of the first two steps. Each pass holds the starting fields and wall history fixed and repeats the step with the latest trial source. Only the final pass enters the time history.

### 4.3 Stage temperature for the buoyancy torque {#en-sec-4-3}

Horizontal temperature gradients in a narrow plume may diffuse appreciably within a step. The absolute extrapolation weights sum to $41/9$, and the torque multiplies gradient errors by $\mathrm{Ra}\,d$. We integrate over $[0,2h/3]$ by the midpoint rule, using the average of the two endpoint sources at its midpoint,

<div id="en-eq-4-2" markdown="1">
$$
\theta_c=H_1(2h/3)\theta^n+
\frac{2h}{3}H_1(h/3)\frac{S_{\theta,n}+S_{\theta,c}}2,\qquad
S_{\omega,c}=L_{\omega,c}+\mathrm{Ra}\,d\,\partial_x\theta_c.
\tag{4.2}
$$
</div>

The quadrature point is at $h/3$, whereas $\theta_c$ is the value at $2h/3$. Its trace is set to zero before horizontal differentiation. Smooth data give an $O(h^3)$ stage temperature error. The torque also requires corresponding derivative accuracy. Equation (4.1) advances the final temperature independently.

### 4.4 Near-wall quadrature error from odd extension {#en-sec-4-4}

Even exact heat convolutions leave a near-wall quadrature error in (4.1). Let $y$ be the inward normal coordinate and let $S$ vanish on the wall. Odd Dirichlet extension replaces $y^2 S_{rr}/2$ by $y|y|S_{rr}/2$. Their difference on the negative half-line is $-y^2S_{rr}$. At wall distance $r$, its convolution is $-\kappa W(a)J(a)$, where

$$
\begin{aligned}
I_m(\xi)&=\frac{2}{\sqrt\pi\,m!}\int_\xi^\infty(v-\xi)^m e^{-v^2}\,dv,
& W(a)&=4aI_2\!\left(\frac{r}{\sqrt{4\kappa a}}\right),\\
J(a)&=H^x_\kappa(a)\big[S_{rr}(\cdot,0,t_{n+1}-a)\big] .
\end{aligned}
$$

Here $H_\kappa^x$ diffuses only along the periodic direction. On the wall $w_z=-u_x=0$, whereas $w_{zz}=-u_{xz}$ need not vanish. Taking two normal derivatives of the sources in (2.4) leaves the following terms on either wall $\Gamma$,

$$
\begin{aligned}
S_{\theta,zz}|_\Gamma&=[(1-\theta_z)w_{zz}-2u_z\theta_{xz}]_\Gamma,\\
S_{\omega,zz}|_\Gamma&=\mathcal Q_x[-u_{zz}\zeta_x-2u_z\zeta_{xz}-w_{zz}\zeta_z
+\mathrm{Ra}\,d\,\theta_{xzz}]_\Gamma .
\end{aligned}
$$

The implementation estimates the second normal derivative from each stage source before tangential diffusion. To limit roundoff on fine leaves, the eight-point differentiation uses a physical span of $\max\{h_b,\min(1/2,2\sqrt{4\kappa h})\}$, where $h_b$ is the wall leaf width.

Set $\mathcal E[f]=\int_0^h f(a)\,da-h[f(h)+3f(h/3)]/4$, $D_0=\kappa\mathcal E[W]$ and $D_1=\kappa\mathcal E[aW]/h$. Linear interpolation of $J$ at $h,h/3$ gives the additive correction

<div id="en-eq-4-3" markdown="1">
$$
\delta q=\left(\tfrac12D_0-\tfrac32D_1\right)J(h)
-\tfrac32(D_0-D_1)J(h/3).
\tag{4.3}
$$
</div>

With $U_m(a)=(4a)^m I_{2m}(r/\sqrt{4\kappa a})$, the moments are $\int_0^h W\,da=U_2(h)$ and $\int_0^h aW\,da=hU_2(h)-U_3(h)$. For each wall sum positive and negative images at distances $2j+r$ and $2(j+1)-r$, respectively, for $j\ge0$, up to $6.8\sqrt{4\kappa h}$. This gives $\theta^{n+1}=V_\theta+\delta\theta$ and $\omega_{\mathrm{vol}}^{n+1}=V_\omega+\delta\omega$. The stage temperature in (4.2) receives no such correction. The volume solution in (3.7) is now specified, leaving the wall vorticity to determine.

## 5. Incompressible Discretization on an Adaptive Quadtree {#en-sec-5}

### 5.1 Polynomial spaces for heat and Poisson solves {#en-sec-5-1}

Each leaf $b$ of side $h_b$ in the 2:1 balanced quadtree $\mathcal T$ maps to $[-1,1]^2$ using half-width $a_b=h_b/2$. Eight Chebyshev roots per direction define cardinal polynomials $\ell_i$. Heat propagation uses $\mathbb Q_7$, of degree at most seven in each variable. Poisson sources use the 36 modes of total degree at most seven in $\mathbb P_7$. Let $V$ evaluate those modes on the 64 nodes, $M_{ij}=\tfrac12\int_{-1}^1\ell_i\ell_j\,d\xi$ and $W=M\otimes M$. The coefficients and nodal values of the physical $L^2$ projection are

<div id="en-eq-5-1" markdown="1">
$$
Q=(V^\top W V)^{-1}V^\top W,\qquad c=Qf,\qquad \Pi_7 f=Vc .
\tag{5.1}
$$
</div>

This projection preserves the horizontal integral of each leaf at every height. The error integral $e(z)=\int_b(f-\Pi_7f)\,dx$ is itself a vertical polynomial of degree at most seven and hence an admissible test function. Orthogonality gives $\int e(z)^2\,dz=0$. Both interfaces can therefore use the same horizontal mean.

### 5.2 Zero-mean projection without strip alignment {#en-sec-5-2}

Consider a coarse leaf facing two smaller leaves across its right edge. The right-hand contribution to the horizontal integral can be a different seventh-degree polynomial above and below the split. Interpolating this mean back into the single coarse polynomial leaves a residual on taking the mean again.

Sort the distinct vertical endpoints of all leaves into $S$ intervals $I_s$. Eight-point Fejér quadrature gives the horizontal integral polynomial of each leaf. Restrict it to each covered interval and sum there. Store the two-dimensional vorticity representative $F$ and a separate correction $\chi$ at the eight roots of each interval,

<div id="en-eq-5-2" markdown="1">
$$
\chi=-\mathcal M_{x,h}F,\qquad
\omega_h=F+\chi,\qquad
\zeta_h=F+\chi-\bar u_h' .
\tag{5.2}
$$
</div>

The projection leaves $F$ intact. The worst idempotence defect over ten benchmarks is 6.94e-18. Peak interval counts range from 20 to 33 in the six local cases. Homogeneous heat propagation preserves horizontal constants, so $\mathcal Q_xH_d\mathcal Q_x=\mathcal Q_xH_d$ in continuous space. The volume update can propagate representatives and remove the mean after combining contributions. Nonlinear evaluation needs $\partial_z\zeta_h=F_z+\chi'-\bar u_h''$, since multiplication by $w$ generates horizontal fluctuations even from one-dimensional terms.

### 5.3 Mean flow and the streamfunction correction {#en-sec-5-3}

The mean flow advances on the same intervals. Let $p_\sigma(y)=e^{-y^2/\sigma^2}/(\sqrt\pi\sigma)$ and let $\ell_{sk}$ denote a cardinal function on interval $s$. Preassemble an $8S\times8S$ matrix for each lag $\lambda=h,h/3$ with $\sigma=\sqrt{4d\lambda}$,

$$
G_{\lambda;i,sk}=\sum_{j=-J}^{J}\int_{I_s}
[p_\sigma(z_i+2j-y)-p_\sigma(-z_i+2j-y)]\ell_{sk}(y)\,dy,\quad
J=\lfloor(2+6.8\sigma)/2\rfloor .
$$

Use these matrices in (4.1) and remove the endpoint residuals. In recovering the total streamfunction the two-dimensional Poisson inverse acts on $F$ alone. Piecewise integration supplies the remaining terms,

<div id="en-eq-5-3" markdown="1">
$$
-b_h''=\chi,\quad b_h(0)=b_h(1)=0,\qquad
\Psi_h=K_h F+b_h(z)+\int_0^z\bar u_h(y)\,dy .
\tag{5.3}
$$
</div>

The two wall constants are 0 and $\int_0^1\bar u_h\,dz$. Their difference is precisely the flux retained in Section 2.2.

### 5.4 Velocity from a piecewise $C^1$ streamfunction {#en-sec-5-4}

Independent curls enforce divergence freedom inside each leaf. Normal velocity across a face depends on the tangential derivative of the streamfunction, so separate traces can produce a flux jump. To share a single polynomial along the face, use six Lobatto values and two endpoint derivatives per direction, retaining 64 tensor degrees of freedom.

A designated owner supplies each conforming face and corner. At a 2:1 interface, convert coarse derivatives to physical units, restrict the coarse trace and its normal derivative to the two half-faces, then rescale derivatives by the fine half-width. Preserve the constants in (5.3) and impose zero normal derivative on the plates. With $(u_h,w_h)=(\partial_z\widetilde\Psi_h,-\partial_x\widetilde\Psi_h)$, mixed derivatives cancel and the normal velocity is continuous across faces. The largest measured bound on the hanging-face normal jump is 6.21e-12.

### 5.5 Nonlinear products and wall traces {#en-sec-5-5}

Evaluate products on $16\times16$ nodes and differentiate before truncating to degree seven. Products of two degree-seven polynomials have degree at most fourteen per direction. Early truncation loses low modes of their derivatives. Evaluate $\chi'$ and $\bar u_h''$ by interval when a leaf spans several $I_s$. For the mean source, horizontal integration of $uw$ contributes $h_b$ and physical differentiation contributes $2/h_b$, giving a factor $-2$ on the reference differentiation matrix.

For temperature and volume sources requiring zero trace, let $r_\lambda$ be the residual at reference endpoint $\eta=\lambda=\pm1$. Subtracting $r_\lambda[T_6(\eta)+\lambda T_7(\eta)]/2$ removes this residual while preserving the other endpoint. The closed vorticity retains its physical wall data.

## 6. Desingularization and Fast Evaluation of the Heat Double Layer {#en-sec-6-dlp}

### 6.1 From wall history to near-wall leaves {#en-sec-6-1}

Each wall leaf supplies one panel with its eight horizontal roots. For density $v$ on a source panel $\alpha$ of width $w_\alpha$, write $I_\alpha(x,\rho;v)=\int_\alpha p_\rho(x-y)v(y)\,dy$. Let $\delta$ be the distance to the source wall, $\lambda=h-\tau$, $\rho=\sqrt{4d\lambda}$ and $\sigma=\sqrt{4dh}$. For each horizontal image, the nearest vertical image of response $i$ in (3.7) contributes

<div id="en-eq-6-1" markdown="1">
$$
\int_0^h L(\delta,\lambda)\,\phi_i(1-\lambda/h)\, I_\alpha(x,\rho;v)\,d\lambda .
\tag{6.1}
$$
</div>

The normal kernel peaks at $\lambda=\delta^2/(6d)$, tending to zero with the wall distance. Fixed time nodes miss this narrowing peak. The short-time implementation requires $6.8\sigma<1$ and tests the three horizontal images $-1,0,1$ independently for each wall. The normal tail is controlled by $\operatorname{erfc}(\delta/\sigma)$. The value $e^{-6.8^2}\approx8.3\times10^{-21}$ describes only the Gaussian factor at the cutoff.

### 6.2 Two changes of variable and reuse of the horizontal convolution {#en-sec-6-2}

Put $a=\delta/\sigma$ and $\eta=\delta/\sqrt{4d\lambda}$. After reversing the limits, $L\,d\lambda$ becomes $(2/\sqrt\pi)e^{-\eta^2}\,d\eta$ with lower limit $a$. The horizontal width $\delta/\eta$ still depends on height. Setting $\eta=a\cosh t$ gives $\lambda=h/\cosh^2t$, $s=\tanh^2t$ and

<div id="en-eq-6-2" markdown="1">
$$
\frac{2}{\sqrt\pi}\int_0^\infty
a\sinh t\,e^{-a^2\cosh^2t}\,\phi_i(\tanh^2t)\,
I_\alpha(x,\sigma/\cosh t;v)\,dt .
\tag{6.2}
$$
</div>

The width $\rho=\sigma/\cosh t$ is now independent of height. At each $t$ a single $8\times8$ matrix between eight horizontal targets and eight source basis functions serves all eight heights and four time shapes. The startup weight becomes $\tanh t-\tanh^2t$.

### 6.3 Horizontal Gaussian moments and composite quadrature {#en-sec-6-3}

For panel center $c_\alpha$, set $Y=2(x-c_\alpha)/w_\alpha$, $q=2\rho/w_\alpha$ and $G(\xi)=p_q(\xi-Y)$. For narrow kernels $q\le0.84$ evaluate $M_j=\int_{-1}^1T_jG\,d\xi$. With $a_\pm=(\pm1-Y)/q$ and $E_\pm=e^{-a_\pm^2}/(2\sqrt\pi)$, the identity $\xi G=YG-q^2G'/2$ gives

$$
\begin{aligned}
M_0&=[\operatorname{erfc}(a_-)-\operatorname{erfc}(a_+)]/2,\qquad M_1=YM_0+q(E_--E_+),\\
M_{j+1}&=2YM_j-M_{j-1}+jq^2 V_j+2q[(-1)^j E_--E_+],\\
V_0&=0,\quad V_1=M_0,\quad V_{j+1}=2M_j+V_{j-1},\qquad 1\le j\le6 .
\end{aligned}
$$

Multiplying the moment row by the nodal-to-modal transform gives the cardinal integrals. Wider kernels use 25-point Clenshaw–Curtis quadrature. Let $b$ be a lower bound on the horizontal gap from target nodes to the panel divided by $\sigma$ and $a_{\min}$ the smallest $a$ in the box. Skip the block if $l=\sqrt{a_{\min}^2+b^2}\ge6.8$. Otherwise take $t_{\max}=\operatorname{arcosh}(6.8/l)$ and use 17-point Clenshaw–Curtis quadrature on each of $\lceil t_{\max}\rceil$ equal subintervals.

### 6.4 Four panel-to-leaf response matrices {#en-sec-6-4}

Applying (6.2) to the eight source cardinal functions gives four $64\times8$ matrices $D_{b\alpha}^{(i)}$. At fixed $\sigma$, the table key consists of the absolute horizontal center offset, box-center distance to the wall, leaf width and panel width. Horizontal reflection reverses both source and target horizontal indices. The upper wall reverses target heights. Section 2.6 already accounts for the normal signs, so scalar vorticity keeps its sign. Accumulating over panel-to-leaf links gives $W_n$ and $R_*g_*$ separately.

## 7. Wall System and Dual-Mask Poisson Solves {#en-sec-7}

### 7.1 Zero-mean coordinates on each wall {#en-sec-7-1}

Order panels by increasing $x$ on each wall, giving $N_{\mathrm{wall}}=N_{\mathrm{bot}}+N_{\mathrm{top}}$ panels. Since $\omega$ has zero horizontal mean at every height, each wall has an independent integral constraint. With unequal widths, deleting two nodal entries would not enforce these constraints.

Factor the mass matrix of Section 5.1 as $M=U^\top U$ and set $\mathsf B=\operatorname{diag}_\alpha(\sqrt{w_\alpha}U)$. Euclidean products now equal physical panel $L^2$ products. On each wall $c=\mathsf B\boldsymbol1$ is a unit vector. With $q=c+e_1$, the Householder reflection $J=I-2qq^\top/(q^\top q)$ sends $c$ to $-e_1$, so the first coordinate is the negative wall integral. Denote the two reflections together by $J$ and delete both first coordinates with $D_0$. Then

<div id="en-eq-7-1" markdown="1">
$$
\mathsf T=D_0J\mathsf B,\qquad
\mathsf E=\mathsf B^{-1}JD_0^\top,\qquad
\mathsf T\mathsf E=I_m,\qquad m=8N_{\mathrm{wall}}-2 .
\tag{7.1}
$$
</div>

The map $\mathsf E x$ restores panel values, and $\mathsf E\mathsf T$ removes the physical mean on each wall. The transformation $\mathsf B$ is distinct from the startup coefficient $B$ in (3.4).

### 7.2 Wall derivatives and the closure residual {#en-sec-7-2}

Take $\epsilon=-1,1$ at the lower and upper walls, respectively. Extract the inward derivative directly from the Poisson solution on each touching leaf and project by (7.1),

$$
v_{\alpha i}=-\epsilon\,\frac{2}{w_\alpha}
\sum_{k=1}^8(\Psi_{ik}-\Psi_{11})\ell_k'(\epsilon),\qquad C_h\Psi=\mathsf T v .
$$

Subtracting a constant leaves the derivative unchanged. Derivatives of the one-dimensional terms in (5.3) are constant on each wall and vanish under $\mathsf T$. Iteration therefore needs only the two-dimensional representative. Let $F_{\mathrm{known}}$ contain the volume update plus the known wall response, and let $R_{*,h}x$ apply the second table to $\mathsf E x$. The map $K_h$ includes projection (5.1) and MOI-FMM evaluation. Thus

<div id="en-eq-7-2" markdown="1">
$$
A_hx=b,\qquad A_h=C_hK_hR_{*,h},\qquad b=-C_hK_hF_{\mathrm{known}},
\qquad b-A_hx=-C_hK_h(F_{\mathrm{known}}+R_{*,h}x).
\tag{7.2}
$$
</div>

The residual norm measures the projected slip of the combined field. Imposing the wall values of Section 5.4 before taking this trace would erase the quantity used to assess closure.

### 7.3 Source and target sets for three Poisson calls {#en-sec-7-3}

Let $\mathcal S$ contain the near-wall leaves reached by the heat double layer and $\mathcal W$ the target leaves touching a wall. The response $R_{*,h}x$ vanishes outside $\mathcal S$, and $C_h$ reads only $\mathcal W$.

| Quantity | Poisson sources | Poisson targets | Purpose |
| --- | --- | --- | --- |
| $b$ | $\mathcal T$ | $\mathcal W$ | Slip from the known field |
| $A_hx$ | $\mathcal S$ | $\mathcal W$ | Initial residual and Krylov products |
| $K_h(F_{\mathrm{known}}+R_{*,h}x)$ | $\mathcal T$ | $\mathcal T$ | Independent check and velocity recovery |

The two masks select sources and targets only. Every target receives the global Poisson contribution of all retained sources, including the opposite wall. In the last `staggered_triple` frame, 506 of 853 leaves are active sources. The 148 bottom and 77 top panels give 225 targets and $8\times225-2=1798$ unknowns. Forming $A_h$ column by column would still require 1798 dual-mask calls. The next section assembles an approximation from an analytic kernel, while (7.2) continues to define the residual.

## 8. Periodic Strip Kernel and Fast Preconditioner Assembly {#en-sec-8}

### 8.1 Combining the Poisson inverse and the wall derivative {#en-sec-8-1}

By (3.2), the kernel of $\mathcal CK$ is the Poisson kernel for harmonic extension from the walls into the strip. Write $X=x-y$ for horizontal separation and $t$ for the distance from the source to the target wall. Periodizing the half-plane kernel $t/[\pi(X^2+t^2)]$ horizontally gives

$$
P(X,t)=\operatorname{Im}\cot\!\big(\pi(X-\mathrm i t)\big)
=\frac{\sinh(2\pi t)}{2[\sinh^2(\pi t)+\sin^2(\pi X)]}.
$$

Adding signed vertical images with period two and imposing zero data on the opposite wall gives the strip kernel

<div id="en-eq-8-1" markdown="1">
$$
K_{\mathrm{strip}}(X,t)=P(X,t)-t+
\sum_{j=1}^{\infty}[P(X,2j+t)-P(X,2j-t)] .
\tag{8.1}
$$
</div>

At $t=1$ the principal term and the first $J$ pairs telescope to $P(X,2J+1)\to1$, explaining the subtraction of $t$. This also changes the horizontal mean from 1 to $1-t$. For a source $(y,z)$, use $t=z$ at the bottom and $t=1-z$ at the top.

### 8.2 Principal term and smooth images {#en-sec-8-2}

Evaluate $P(X,t)$ directly. For image distances $a=2j\pm t\ge1$, set $D_x=\sin^2(\pi X)$ and $r_a=-1/\sinh^2(\pi a)$. Then

$$
P(X,a)=\coth(\pi a)\left[\sum_{k=0}^{7}(r_aD_x)^k+
\frac{(r_aD_x)^8}{1-r_aD_x}\right].
$$

Since $|r_aD_x|<0.0075$, keep eight coefficients. At fixed height combine the signed coefficients of the first four image pairs by degree, then use Horner evaluation at each horizontal distance. The bound $|P(X,a)-1|\le2e^{-2\pi a}/(1-e^{-2\pi a})$ puts the tail from the fifth pair onward below $1.11\times10^{-24}$. This bounds only the omitted image pairs.

### 8.3 Near blocks and contact singularities {#en-sec-8-3}

Assemble in mass coordinates before applying the reflections and coordinate deletions in (7.1). For source panel $\alpha$, follow the second heat table to connected leaves $b$. Restore eight nodal values from the mass coordinates, generate 64 leaf values and project them to 36 coefficients by (5.1). If $G_{ib}$ maps these coefficients to eight derivatives on target panel $i$, then

<div id="en-eq-8-2" markdown="1">
$$
Z_{b\alpha}=Q D_{b\alpha}^{(2)}U^{-1}/\sqrt{w_\alpha},
\qquad
P^{\mathrm{raw}}_{i\alpha}=\sqrt{w_i}\,U
\sum_{b\leftarrow\alpha}G_{ib} Z_{b\alpha}.
\tag{8.2}
$$
</div>

For the smooth part let $\lambda_k$ and $p_\ell$ denote leaf cardinal and total-degree bases. Precompute $J^b_{k\ell}=h_b^{-2}\int_b\lambda_k p_\ell\,dX$. Interpolating the kernel at source nodes gives

$$
G_{ib}(j,\ell)\simeq h_b^2\sum_{k=1}^{64}
 K_{\mathrm{strip}}(x_j-y_k,t_k)J^b_{k\ell}.
$$

When a source leaf touches the target leaf, nodal interpolation misses the peak. Differentiating $-\log r/(2\pi)$ at the wall gives $t/[2\pi(X^2+t^2)]$ per touching real source. Reflection changes both sign and height, leaving the derivative unchanged. Subtract one copy for a touching real leaf and another if the reflected leaf touches. Integrate only the remainder by interpolation, then add the corresponding local MOI-FMM Poisson tables. Near blocks reuse relative dyadic geometry. Only preconditioner assembly skips links with $\max|D_{b\alpha}^{(2)}|\le10^{-12}$.

### 8.4 Complex cotangent moments for same-wall far blocks {#en-sec-8-4}

Center the coordinates at the source panel and put $v=\xi+\mathrm i\eta$ with $\eta$ positive inward. Let $R$ be the maximum corner radius of all connected source leaves. For shortest periodic center separation $\Delta$, set $d_{\min}=|\Delta|-w_i/2$. If $d_{\min}/R>2$, all sources lie within half the distance to the nearest pole and can be combined. For target offset $X$ from the source center, expand

$$
f_a(v)=\cot\!\big(\pi(X+\mathrm i a-v)\big)=\sum_{k\ge0}c_k(a)v^k,\qquad
c_k(a)=\frac{\pi}{k}\left[\mathbf1_{k=1}+
\sum_{j=0}^{k-1}c_j(a)c_{k-1-j}(a)\right],\quad k\ge1 .
$$

Start with $c_0(a)=f_a(0)$. The recurrence follows from $f_a'=\pi(1+f_a^2)$. Image coefficients occur in conjugate pairs, and the $-t$ in (8.1) subtracts one from the linear coefficient. Separate target coefficients and source moments as

<div id="en-eq-8-3" markdown="1">
$$
\begin{aligned}
H_k(X)&=c_k(0)-\mathbf1_{k=1}+2\sum_{j\ge1}\operatorname{Re} c_k(2j),\\
M_{k\ell}^{(\alpha)}&=\sum_{b\leftarrow\alpha}\sum_{p=1}^{64}
\operatorname{Im}(v_{bp}^{k})[h_b^2 J^b Z_{b\alpha}]_{p\ell},\\
P_{i\alpha}^{\mathrm{raw}}&\simeq\sqrt{w_i}\,U[H_k(X_j)] [M_{k\ell}^{(\alpha)}].
\end{aligned}
\tag{8.3}
$$
</div>

Compute the source moments once per panel. As $d_{\min}/R$ passes $2,2.8,4,6,12,24,42$, the principal truncation order is $28,20,16,12,9,7,6$, respectively. The far expansion keeps images at heights 2 and 4 with orders capped at 13 and 6. Higher moments are discrete nodal sums. These approximations enter only the right preconditioner $P_h$.

## 9. Hierarchical Low-Rank Factorization and Right-Preconditioned GMRES {#en-sec-9}

### 9.1 Hierarchical same-wall factors and cross-wall interpolation {#en-sec-9-1}

Same-wall blocks $D_i$ vary most rapidly between neighboring panels. Order the degrees of freedom horizontally, assemble each full block, then bisect square blocks larger than 176. Apply adaptive cross approximation (ACA) separately to both off-diagonal blocks. For residual matrix $F$, choose row $i$ and its largest pivot in magnitude $F_{ij}$. One update is

$$
u=F_{:j}/F_{ij},\quad w=F_{i:},\qquad F\leftarrow F-uw .
$$

Track $F\Omega$ with three deterministic probes and select the largest absolute row sum. Stop when this sum falls to $5\times10^{-11}$ times the largest absolute entry of the initial probe response. This criterion measures the probe residual. If either block fails at rank 64, or the square block has size at most 176, use dense LU with partial pivoting on the current block. Otherwise recurse on the diagonal subblocks.

For cross-wall interaction, a source at distance $\eta$ from its own wall is $1-\eta$ from the target wall. Grouping images at equal odd heights in (8.1) gives

$$
K_{\mathrm{strip}}(X,1-\eta)=\eta+
\sum_{j\ge0}[P(X,2j+1-\eta)-P(X,2j+1+\eta)] .
$$

Replace the target coefficients of (8.3) by $\mathbf1_{k=1}-2\sum_{j\ge0}\operatorname{Re}c_k(2j+1)$ and reuse the source moments. For $R<0.55$, evaluate opposite-wall samples by moments. Images at height 1 use orders 12, 18 and 28 for $R\le0.11$, $0.11 < R \le 0.26$ and $0.26 < R < 0.55$, respectively. Heights 3 and 5 use orders 10 and 3. For $R\ge0.55$ integrate leaf by leaf.

Smoothness across the channel depends on the minimum clearance $\delta$ from retained source-leaf edges to the opposite wall. Scaling to $[-1,1]$ places the nearest complex pole at least $2\delta$ from the real axis, suggesting Chebyshev decay of order $\exp[-r\operatorname{asinh}(2\delta)]$. For $\delta\ge0.16$ use $r=\lceil31/\operatorname{asinh}(2\delta)\rceil$. Let $V_i$ map sources on wall $i$ to $r$ Chebyshev roots on the opposite wall, and let $U_i$ interpolate samples on wall $i$ barycentrically to all its targets and convert to orthonormal coordinates. Then

<div id="en-eq-9-1" markdown="1">
$$
P_h=\begin{pmatrix}D_1&U_1V_2\\ U_2V_1&D_2\end{pmatrix}.
\tag{9.1}
$$
</div>

For gaps below 0.16 the full two-wall system uses dense LU. The order and switching threshold are implementation choices.

### 9.2 Applying the inverse preconditioner {#en-sec-9-2}

To solve $P_hz=v$, precompute $W_i=D_i^{-1}U_i$ and evaluate $q_i=D_i^{-1}v_i$ for each input. Set $y_1=V_2z_2$ and $y_2=V_1z_1$. Then $z_i=q_i-W_i y_i$, leaving a system of size $2r$,

<div id="en-eq-9-2" markdown="1">
$$
\begin{pmatrix}I&V_2W_2\\ V_1W_1&I\end{pmatrix}
\binom{y_1}{y_2}=\binom{V_2q_2}{V_1q_1}.
\tag{9.2}
$$
</div>

Each level of the same-wall hierarchy uses the same elimination, allowing different ranks on the two sides.

### 9.3 History-defect warm start and right preconditioning {#en-sec-9-3}

Index closure calls by $j$. Prediction, correction and remeshing within one physical step can all change the right side. Start from the current preconditioner solve and carry forward the part of the previous solution that its preconditioner missed,

<div id="en-eq-9-3" markdown="1">
$$
x_0^{(j)}=P_j^{-1}b_j+
\Pi_{j\leftarrow j-1}\big(x^{(j-1)}-P_{j-1}^{-1}b_{j-1}\big).
\tag{9.3}
$$
</div>

Without history the second term vanishes. When panels change, project in physical mass and remove the mean separately on each wall. On a fixed tree at constant step size, $\Pi=I$ and $P_j=P_{j-1}=P_h$. Substitution gives

$$
b_j-A_h x_0^{(j)}=(b_{j-1}-A_hx^{(j-1)})
+(I-A_hP_h^{-1})(b_j-b_{j-1}).
$$

After convergence of the previous solve, the initial residual depends mainly on how accurately the preconditioner handles the right-side increment. Rapid changes can eliminate the benefit of a warm start. This defect supplies only the initial iterate and is stored separately from $g^n,B$ in (3.7). With $r_0=b-A_hx_0$, solve

$$
A_hP_h^{-1}y=r_0,\qquad x=x_0+P_h^{-1}y,\qquad
r_0-A_hP_h^{-1}y=b-A_hx .
$$

For zero right side take $x=0$ directly. Otherwise store $z_j=P_h^{-1}v_j$ at each iteration, orthogonalize $A_hz_j$ by two passes of modified Gram–Schmidt and update the least-squares residual with Givens rotations. The tolerance is $2\times10^{-13}\|b\|_2$. Stagnation or reaching the limit of 48 iterations without satisfying it is an error.

### 9.4 Independent full-tree check {#en-sec-9-4}

After forming $F^{n+1}=F_{\mathrm{known}}+R_{*,h}x$, repeat the Poisson solve on the full tree. Before imposing velocity boundary values, require

<div id="en-eq-9-4" markdown="1">
$$
e_{\mathrm{check}}=\|C_h K_h^{\mathcal T\to\mathcal T}F^{n+1}\|_2
\le 2\times10^{-8}\|b\|_2+10^{-13}.
\tag{9.4}
$$
</div>

Once the check passes, reuse this streamfunction for velocity recovery. Across nonzero right sides in the standard cases, the maximum $e_{\mathrm{check}}/\|b\|_2$ is 5.37e-13. Full-tree recomputation and the recursive residual from rotations have different error sources. In the seven ablation cases of Figure 2, Stage 4 needed at most two iterations per closure.

![Figure 2: Wall traces and panel ends for the triple plume. Right, final leaf counts and iteration shares with total closures above each bar.](../../../assets/tree-vs/figures/fig02_wall_closure_mechanics_en.svg){width="8708" height="4976"}

## 10. Remeshing, Complete Algorithm and Cost {#en-sec-10}

### 10.1 Resolving the initial temperature and startup layer {#en-sec-10-1}

With $h=T_f/N_t$, sample the initial temperature on $16\times16$ nodes per leaf, truncate to $\mathbb Q_7$ and correct the wall trace. In addition to tail modes and interpolation errors, check a nine-point stencil spanning one width around each Gaussian center so that a narrow peak cannot hide between nodes. Restore 2:1 balance after refinement.

The startup layer may remain thinner than the wall leaves even when the temperature is resolved. Use the wall response of $K_h F_0$ to test the profile $\operatorname{erfc}(\delta/\sigma)$. For any nonzero response, every wall leaf must satisfy $h_b(1-\cos(\pi/16))/2\le\sigma$. Truncate the 16-point profile to degree seven and check the largest error on the eight and sixteen roots and at the wall. Weight it by the ratio of the local peak wall derivative to the global peak first derivative and compare with the tree tolerance. After any change of tree, recompute the response until resolved, then store $B$ from (3.4).

### 10.2 Refinement and coarsening during evolution {#en-sec-10-2}

For horizontally varying cases, check the mesh after accepted steps $k=1,5,9,\ldots$, excluding the final step. Compute a global peak $A_j$ separately for the vorticity representative and temperature. Let $c_{pq}^{(r)}$ denote the current polynomial's coefficients on an $r$-point grid and let $E_8$ extend eight values to sixteen. Mark a leaf for refinement if either channel satisfies

<div id="en-eq-10-1" markdown="1">
$$
\max\left\{\sum_{p+q\ge8}|c_{pq}^{(16)}|,
\ 0.02\sum_{p+q\ge6}|c_{pq}^{(8)}|,
\ h\|S_{16}-E_8 S_8 E_8^\top\|_{\max}\right\}
>\mathrm{tol}_{\mathrm{tree}} A_j .
\tag{10.1}
$$
</div>

The first two terms measure high modes of the field. The last estimates the effect of source truncation on one step. Refinement restricts the parent polynomial. For coarsening four siblings, let $T_i$ restrict the parent to half-interval $i$ and set $P_i=\tfrac12M^{-1}T_i^\top M$. The physical mass projection to the parent is $\sum_{i,j=1}^2P_i F_{ij}P_j^\top$.

Candidate parents must respect level, layer resolution and balance constraints. Transfer projected values back to all old nodes and test temperature, vorticity, volume solution, source histories, one-dimensional profiles and both wall histories. Parent indicators and reconstruction errors must fit within $0.035\,\mathrm{tol}_{\mathrm{tree}}$ times the corresponding peak. A failed test retains the children.

### 10.3 Reclosing at the same physical time {#en-sec-10-3}

Denote the old and new trees by $o,p$, the field transfer by $T$ and the wall transfer by $\Pi_w$. Source projection, Poisson traces and layer tables change with the tree, so in general

$$
C_p K_p T\ne\Pi_w C_o K_o,\qquad TR_{*,o}\ne R_{*,p}\Pi_w .
$$

No slip on the old tree does not ensure no slip on the new one. Transfer the volume vorticity before adding wall layers, along with temperature, mean flow and the required histories. Rebuild $W_n$ and the unknown response on the new panels and solve (7.2) with the same $n,h$. Adding the layer after transferring the full vorticity would count it twice. Recompute velocity and sources after this solve.

Even on a fixed tree, $g_*$ can differ from extrapolation of the eight interior vertical roots to the wall. A seventh-degree polynomial need not represent a thin layer exactly. The next step therefore uses the polynomial trace of the final accepted field,

<div id="en-eq-10-2" markdown="1">
$$
g^{n+1}=\mathsf E\mathsf T\,\gamma_{\mathrm{poly}}F_{\mathrm{accepted}}^{n+1}.
\tag{10.2}
$$
</div>

The two wall histories are this evolving trace and the startup coefficient $B$ for the fixed step size. Both transfer to new panels.

### 10.4 Order of operations in one accepted step {#en-sec-10-4}

1. **Initial propagation.** Compute the current torque. Cache the first terms of (4.1) for temperature and vorticity and the term $H_1(2h/3)\theta^n$ in (4.2).
2. **Prediction.** Estimate $L_c$, compute the endpoint temperature and $\theta_c$, and form the stage torque from the latter. Advance volume vorticity and mean flow and apply (4.3) to both two-dimensional endpoint fields.
3. **Closure.** Add $W_n$, form $b$ and solve (7.2). Add the unknown layer, check the full-tree result, recover velocity using (5.3) and recompute $L_{\mathrm{trial}}$.
4. **Correction and acceptance.** If another correction is needed, replace the prediction by the corrected stage source of Section 4.2 and repeat steps 2 and 3. Shift source histories and accept the state only after the final pass.
5. **Remeshing and storage.** If the mesh changes, repeat closure at the same time as in Section 10.3. Finally update (10.2), compute diagnostics and record checkpoints.

For horizontally invariant temperature and a start from rest, the buoyancy torque vanishes. This branch skips the stage temperature, torque and nonlinear evaluations. It requires neither mandatory startup corrections nor remeshing during evolution.

### 10.5 Operator counts and complexity {#en-sec-10-5}

For horizontally varying Stage 4 cases let $c$ count corrections in an accepted step and let $I_{\mathrm{mesh}}$ indicate a mesh change. Within each closure, $I_{\mathrm{init}}$ indicates an initial residual evaluation and $k$ counts Krylov iterations.

| Operation | Calls | Implementation |
| --- | --- | --- |
| 2D heat propagations per step | $3+3(1+c)$ | `rb_vs_heat` |
| Wall closures per step | $1+c+I_{\mathrm{mesh}}$ | `rb_vs_solver`, `rb_vs_mesh` |
| Masked Poisson calls per closure | $1+I_{\mathrm{init}}+k$ | `rb_vs_wall` |
| Full-tree Poisson calls per closure | 1 | `rb_vs_wall` |

In the 12-step `focus_quarter` run, the first two steps each used one correction and the mesh changed at steps 1, 5 and 9. This gives $12\times6+2\times3=78$ heat propagations and $12+2+3=17$ closures. All 17 right sides were nonzero. The 32 Krylov iterations brought the masked count to $17+17+32=66$. Including one initial check, there were 18 full-tree solves. The final 304 leaves included 66 bottom and 8 top panels, giving a wall system of dimension 590.

Fixed-order tree operations account for only part of the step. One-dimensional heat matrices on $S$ intervals require $O(S^2)$ storage and work per application. A wall with $m_i$ coordinates needs $O(m_i^2)$ storage before hierarchical compression. Total cost also depends on layer links, ranks, iterations and rebuild frequency. The ablation experiments below measure the resulting changes in run time.

## 11. Baseline Solvers and Benchmark Protocol {#en-sec-11}

### 11.1 Three Pure Double-Chebyshev Baseline Solvers {#en-sec-11-1}

All four programs run single-threaded on AMD Ryzen 9 7940H under Windows. Modern modules use GNU Fortran 16.1.0 with `-O3 -ffp-contract=off -std=f2018`. Both horizontal and vertical discretizations use real Chebyshev polynomials.

1. **`Base-SingleCheb` (Single-domain coupled double-CGL spectral solver)**: discretizes $D$ on one $N_x \times N_z$ Chebyshev–Gauss–Lobatto grid using real periodic singular-value-paired horizontal modes and a second-order Crank–Nicolson / Adams–Bashforth (CN–AB2) pressure Schur complement. It avoids subdomain interfaces, but horizontal nodes cluster as $O(N_x^{-2})$ only at the periodic seam $x\in\{0,1\}$ and coarsen to $O(N_x^{-1})$ across $x\in(0.15, 0.85)$.
2. **`Base-UniformCheb` (Uniform dyadic multidomain divergence-free spectral-element solver)**: partitions $D$ into $2^\ell \times 2^\ell$ equal CGL panels and advances in a piecewise $C^1$ antiderivative divergence-free Galerkin basis via the 8-stage 5th-order `ARK548L2SA` IMEX scheme. It is position-uniform and pointwise divergence-free, measuring the cost of non-adaptive uniform refinement.
3. **`Base-MappedCheb-IMEX` (Two-panel rational-mapped Woodbury IMEX spectral solver)**: a high-performance spectral baseline tailored for boundary layers and localized plumes. Splitting $x$ into $[0,0.5]\cup[0.5,1]$ with bidirectional rational coordinate stretching $(b_x, b_z)$ in an exact modal divergence-free basis, it exploits the low-rank vertical second-derivative structure via rank-$\le 6$ Woodbury solves to couple viscosity, thermal diffusion, no-slip, and linear buoyancy implicitly in $O(6M_x M_z)$ work. It clusters densely at $x\in\{0, 0.5, 1\}$ but loses horizontal clustering inside half-panel interiors or multi-plume configurations.

Grid placement and tolerance both affect these comparisons. We therefore report time and memory at a common error threshold.

### 11.2 Benchmark Case Suite and Evaluation Metrics {#en-sec-11-2}

All test cases start from rest ($\boldsymbol{u}_0 = \boldsymbol{0}$) and fall into two physical groups: 4 low-$\mathrm{Ra}$ domain-filling smooth flows and 6 high-$\mathrm{Ra}$ localized narrow-plume / multiscale benchmarks (plus 2 non-dyadic translation points), summarized in Table 11.1. All executables read purely numerical input files without case-name branches or hardcoded masks.

**Table 11.1** Ten standard cases and two additional translations

| Regime Group | Case ID | $\mathrm{Ra}$ | $\mathrm{Pr}$ | Horizon $T$ | Initial Temperature Perturbation $\theta_0(x,z)$ | Primary Test Target |
| :--- | :--- | :---: | :---: | :---: | :--- | :--- |
| **Group I**<br>Low-$\mathrm{Ra}$ Smooth | `hydro` | $5\times 10^3$ | $0.7$ | $6\times 10^{-3}$ | Horizontally uniform stratification $0.02\sin(\pi z)$ | Hydrostatic balance & zero parasitic flow |
| | `center` | $5\times 10^3$ | $0.7$ | $6\times 10^{-3}$ | Centered Gaussian hot spot at $(0.5, 0.5)$, standard deviation $\sigma=0.055$ | Smooth coupled baseline & convergence order |
| | `pair` | $5\times 10^3$ | $0.7$ | $6\times 10^{-3}$ | Hot spot $(0.3, 0.4)$ & cold spot $(0.7, 0.6)$ ($\sigma=0.055$) | Asymmetric dipole interaction |
| | `roll` | $2.5\times 10^4$ | $1.0$ | $6\times 10^{-2}$ | Single-mode roll, horizontal wavenumber $k=1$ | Domain-filling roll & nonlinear overshoot |
| **Group II**<br>High-$\mathrm{Ra}$ Plumes | `focus` | $1.28\times 10^8$ | $1.2$ | $10^{-5}$ | Bottom narrow hot plume at $(0.999, 0.007)$, $\sigma=0.003$ | Periodic boundary seam $x\approx 1$ |
| | `focus_moved` | $1.28\times 10^8$ | $1.2$ | $10^{-5}$ | Bottom narrow hot plume at $(0.499, 0.007)$, $\sigma=0.003$ | Two-panel mid-seam $x\approx 0.5$ |
| | `focus_quarter` | $1.28\times 10^8$ | $1.2$ | $10^{-5}$ | Bottom narrow hot plume at $(0.250, 0.007)$, $\sigma=0.003$ | Half-period panel interior (quarter point) |
| | `shift_0371` / `shift_0137` | $1.28\times 10^8$ | $1.2$ | $10^{-5}$ | Same plume shifted to $x_0 = 0.371$ and $x_0 = 0.137$ (Sec. 12.3) | Non-dyadic panel-interior sensitivity to shifts |
| | `dual_plume` | $1.28\times 10^8$ | $1.2$ | $10^{-5}$ | Bottom hot $(0.25, 0.007)$ + top cold $(0.73, 0.993)$ ($\sigma=0.003$) | Concurrent opposing-wall plumes |
| | `staggered_triple` | $2.0\times 10^8$ | $1.0$ | $10^{-5}$ | Bottom hot $(0.18, 0.007), (0.82, 0.007)$ + top cold $(0.63, 0.993)$ ($\sigma=0.0024$) | Three staggered ultra-narrow plumes |
| | `plume_ascend` | $3.2\times 10^8$ | $1.0$ | $6\times 10^{-5}$ | Strong hot plume at $(0.31, 0.012)$ (center value $+0.32,\ \sigma=0.0035$) | Mushroom-cap ascent & dynamic split/merge |

The initial disturbance is a sum of terms. Each uses the signed periodic distance $d=x-x_0-\lfloor x-x_0+1/2\rfloor$. A term with zero envelope width omits the exponential factor.

$$\theta_{0,j}=A\sin^p(\pi z)\cos(2\pi k d)\exp\left(-\frac{d^2+(z-z_0)^2}{2\sigma^2}\right).$$

The `hydro` and `roll` cases have no envelope. The former is given in Table 11.1 and the latter uses $(A,p,k,x_0)=(0.03,1,1,0.19)$. Both `center` and `pair` have $p=2$ and $k=0$, with $A=0.04$ for `center` and $0.04,-0.032$ for the two terms in `pair`. The localized cases have $p=1$, $k=0$ and $A\sin(\pi z_0)=\pm0.16$ at each Gaussian center, except `plume_ascend` with $+0.32$.

The independent reference uses high-order Chebyshev discretization and ETDRK4 time integration. Separate spatial and temporal refinements changed sampled fields by at most 1.89e-10 across standard and translated cases. This self-convergence check does not certify an absolute bound against the exact solution.

- **Full-path relative error**: at $6$ equally spaced checkpoints $t_m = mT/6$ ($m=1,\dots,6$), relative $L^2(D)$ velocity and temperature errors $e_{\boldsymbol{u}}(t_m),\ e_\theta(t_m)$ are integrated by composite Clenshaw–Curtis quadrature (`hydro` uses absolute velocity $L^2$ norm since $\boldsymbol{u}_* \equiv \boldsymbol{0}$). Full-path error is $E_{\text{path}} := \max_{1\le m\le 6}\max\{e_{\boldsymbol{u}}(t_m), e_\theta(t_m)\}$, end-of-step error is $E_{\text{final}} := \max\{e_{\boldsymbol{u}}(T), e_\theta(T)\}$, and the uniform feasibility threshold is $E_{\text{path}} \le 10^{-3}$.
- **Clean wall-clock runtime and peak memory**: each configuration executes 1 diagnostic observation pass plus 3 I/O-free timing processes. Reported runtime is the median of three internal 64-bit wall-clock measurements, and peak memory is the maximum OS working-set peak (`PeakWorkingSetSize`) across the three timing processes.

Single, Uniform and Mapped denote the three baselines above. The abbreviated case names `moved`, `quarter`, `dual`, `triple` and `ascend` refer to the corresponding entries in Table 11.1. Timings exclude offline reference generation and plotting.

The 152 distinct configurations include 68 cached baseline measurements. The new campaign covered 84 Tree-VS configurations with 84 observations and 252 timing processes. The first and last new processes spanned 2.01 hours, including gaps. The separate `archive_span_seconds` field in `summary.json` spans both campaigns. During part of the run other cores handled accuracy tests or compilation, which may affect timings.

## 12. Numerical Experiments and Results {#en-sec-12}

<div id="en-sec-6"></div>

### 12.1 Four-stage ablation and remeshing costs {#en-sec-12-1}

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

### 12.2 Accuracy, time and memory on ten benchmarks {#en-sec-12-2}

**Table 12.1** Standard configurations. Each cell lists seconds and path error.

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

**Table 12.2** Peak working set (MiB) and maximum Tree-VS sizes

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

### 12.3 Translation of the same bottom plume {#en-sec-12-3}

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

### 12.4 Accuracy sweeps and six checkpoints {#en-sec-12-4}

All four solvers were swept over accuracy on `roll`. Each entry below is the fastest measured time, in seconds, satisfying the threshold within that method. No interpolation was used.

| Target | Tree-VS s | Single s | Uniform s | Mapped s |
| --- | --- | --- | --- | --- |
| 0.005 | 0.779 | 0.169 | 0.194 | 0.0946 |
| 0.001 | 1.1 | 0.307 | 0.229 | 0.128 |
| 0.0005 | 1.21 | 0.671 | 0.779 | 0.16 |
| 0.00025 | 1.4 | 1.34 | 1.32 | 0.235 |

On each of the three localized cases, every baseline has a coarse point and its reused standard benchmark. Tree-VS uses eight configurations per case, changing steps and tree tolerance together. The finer settings use `eps_fgt=1e-10` and `iprec_fmm=4`. Markers show all measurements. Lines join successive improvements in error as cost rises.

![Figure 9: All 42 localized samples. The dashed line marks the standard threshold. Labels pair time and the smallest measured error.](../../../assets/tree-vs/figures/fig09_precision_scaling_en.svg){width="8619" height="3460"}

**Table 12.3** Measured Tree-VS configurations with the smallest path errors

| Case | Steps | Tol. | Path | Final | s | MiB | Leaves | Wall DOFs |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `focus_quarter` | 48 | 1e-05 | 9.86e-06 | 3.48e-06 | 9.92 | 97.8 | 1168 | 2846 |
| `dual_plume` | 48 | 1e-05 | 1.18e-05 | 7.42e-06 | 24.4 | 126 | 2212 | 5390 |
| `staggered_triple` | 48 | 1e-05 | 1.04e-05 | 5.66e-06 | 33.8 | 135 | 2548 | 5942 |

The times in Table 12.3 apply to tighter errors. The localized baseline sweeps do not cover targets below $10^{-3}$. A ratio across these different accuracies is therefore unsuitable as a matched-accuracy speedup. All 24 Tree-VS points appear in `tree_vs_high_precision.csv`.

**Final observables and worst checkpoints at standard settings**

| Case | Re / ref. | Bottom Nu / ref. | Worst index | Path | Final |
| --- | --- | --- | --- | --- | --- |
| `roll` | 35.428 / 35.424 | 4.0358 / 4.0342 | 4 | 3.28e-04 | 2.11e-04 |
| `staggered_triple` | 0.52577 / 0.5258 | 0.83328 / 0.83333 | 2 | 7.32e-04 | 1.70e-04 |
| `plume_ascend` | 5.3474 / 5.3486 | 0.94703 / 0.94704 | 1 | 8.66e-04 | 2.76e-04 |

![Figure 10: Top, Tree-VS Re in green and bottom Nu in red, with open reference markers. Bottom, larger field error at each checkpoint, offset slightly by method.](../../../assets/tree-vs/figures/fig10_observables_checkpoints_en.svg){width="8529" height="4506"}

### 12.5 Temporal order, spatial tolerance and cross-checks {#en-sec-12-5}

The smooth `center` test uses `iprec_fmm=4` and `eps_fgt=1e-11`. At a fixed tree tolerance of 2.56e-08, successive step halvings gave observed orders 2.931–2.962 in the combined final error. The space scan holds 384 steps and tightens the tree tolerance from 0.01 to 5.12e-09. The tolerance has no fixed relation to mesh width, so its logarithmic slope is not a grid order.

| Steps | Step size | Path error | Final error | Order (final) |
| --- | --- | --- | --- | --- |
| 12 | 5.00e-04 | 4.30e-05 | 2.84e-05 | – |
| 24 | 2.50e-04 | 6.38e-06 | 3.72e-06 | 2.931 |
| 48 | 1.25e-04 | 9.45e-07 | 4.84e-07 | 2.945 |
| 96 | 6.25e-05 | 1.28e-07 | 6.21e-08 | 2.962 |

Tightening the last time-scan tolerance to 5.12e-09 changed path error by 7.88e-13 in absolute terms. At the tightest space setting, 192 steps produced path error 1.85e-08. With 384 steps the path and final errors were 5.68e-09 and 1.02e-09. Time discretization still affects this endpoint.

![Figure 11: Time and space scans. At right, Δ is the absolute change in path error after tightening the tree tolerance or halving the step count.](../../../assets/tree-vs/figures/fig11_convergence_en.svg){width="8460" height="3267"}

### 12.6 Rising plume, remeshing and balance checks {#en-sec-12-6}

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

### 12.7 Historical controls and consistency within this version {#en-sec-12-7}

The 37 rows of `legacy_crosscheck.csv` cover eight historical cases. The archived pre-fix control differs from `rb_forced_benchmark` by at most 9.68e-12 in path error, within the $10^{-9}$ compatibility threshold. Strengthened initialization and history checks may alter the tree, startup count and error. Current S4 differs from the historical benchmark by up to 9.41e-06. The table separates this change from the within-version stage test in Section 12.1.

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

## 13. Conclusions and solver selection {#en-sec-13}

Mapped is an efficient choice for the three smooth cases with nonzero velocity. For high-Ra plumes inside panels or at multiple sites, Tree-VS concentrates resolution in moving local regions. Table 12.2 matters when memory is limited because mapped grids can use less memory near a panel seam.

For new inputs, check the initial field, diffusion layer and both wall histories before comparing worst-checkpoint and endpoint errors. Control temporal and spatial errors separately. Performance conclusions apply to the measured parameters, single-thread platform and finite time intervals.
