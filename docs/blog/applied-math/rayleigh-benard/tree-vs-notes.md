---
title: "Tree-VS 笔记 · 自适应四叉树上二维 Rayleigh–Bénard 对流的涡量–流函数算法"
date: 2026-12-14
render_macros: false
description: "固壁给定速度，涡量方程需要壁值。如何由无滑移条件求出壁面涡量？本文从三通道分解推导一维壁面方程，再逐步说明时间推进、速度重构和动态换树的实现。"
zdd_assets:
  - tree-vs
  - tree-vs-notes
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
  - fortran
  - gmres
---
# Tree-VS 笔记 · 自适应四叉树上二维 Rayleigh–Bénard 对流的涡量–流函数算法

固壁给定速度，涡量方程需要壁值。如何由无滑移条件求出壁面涡量？本文从三通道分解推导一维壁面方程，再逐步说明时间推进、速度重构和动态换树的实现。

本文以 `rb_tree_vs` 的 `RB_STAGE=4` 分支为准。可先读[求解流程简述](tree-vs-brief.md)，或对照[中英文报告](tree-vs-report.md)查看数值实验。

## 1. 控制方程与三通道分解 {#ch1}

本章要确定时间推进需要保存的三个量，并解释两个看似矛盾的条件。两壁的流函数为何都能设为零？已经给泊松方程指定了 Dirichlet 条件，为何还要对流函数的法向导数施加约束？

### 1.1 计算域、尺度与边界数据 {#s1.1}

取 $D=\mathbb T\times(0,1)$，$\mathbb T=\mathbb R/\mathbb Z$。场点 $X=(x,z)$，源点 $Y=(y,\eta)$，下、上壁为 $\Gamma_j=\mathbb T\times\{j\}$，$j=0,1$。水平长度和板间距都为 1。$\boldsymbol u=(u,w)^\top$，$T$ 为总温度，$P$ 为总压力，$\boldsymbol e_z=(0,1)^\top$。以板间距 $H$、热扩散时间 $H^2/\kappa$ 和壁面温差 $\Delta T$ 为尺度，记 $d=\mathrm{Pr}=\nu/\kappa$，$\mathrm{Ra}=g_{\rm grav}\alpha\Delta T H^3/(\nu\kappa)$。这里 $\nu,\kappa,\alpha,g_{\rm grav}$ 依次为运动黏度、热扩散率、热膨胀系数和重力加速度大小。

<div id="eq-1.1" markdown="1">
$$
\begin{aligned}
\partial_t\boldsymbol u+(\boldsymbol u\cdot\nabla)\boldsymbol u
&=d\Delta\boldsymbol u-\nabla P+\mathrm{Ra}\,d\,T\boldsymbol e_z,\\
\partial_tT+\boldsymbol u\cdot\nabla T&=\Delta T,\qquad
\partial_xu+\partial_zw=0 .
\end{aligned}\tag{1.1}
$$
</div>

两壁 $\boldsymbol u=0$，下壁 $T=1$，上壁 $T=0$。所有未知量在 $x$ 方向周期，压力亦周期，未施加额外水平压降。程序从静止出发，指定初始温度扰动 $\theta_0$。下文的连续推导假定解具有所用空间导数与边界迹，涉及启动时刻的时间极限单独处理。

### 1.2 扣除传导基态后，温度源项为什么有一个正的 w {#s1.2}

静止传导解满足 $T_c''=0$ 和上述壁温，故 $T_c=1-z$。令动量方程中静水压力梯度抵消基态浮力，取 $P_c'=\mathrm{Ra}\,d(1-z)$，积分得 $P_c=\mathrm{Ra}\,d(z-z^2/2)$，任意加法常数略去。代入 $T=T_c+\theta,\ P=P_c+p$，有

$$
-\nabla P+\mathrm{Ra}\,d\,T\boldsymbol e_z
=-\nabla p+\big[\mathrm{Ra}\,d(T_c+\theta)-P_c'\big]\boldsymbol e_z
=-\nabla p+\mathrm{Ra}\,d\,\theta\boldsymbol e_z .
$$

又有 $\partial_t T_c=\Delta T_c=0$，$\boldsymbol u\cdot\nabla T_c=-w$。于是 $\partial_t\theta-w+\boldsymbol u\cdot\nabla\theta=\Delta\theta$。利用 $\nabla\cdot(\boldsymbol u f)=\boldsymbol u\cdot\nabla f+f\nabla\cdot\boldsymbol u$，定义

<div id="eq-1.2" markdown="1">
$$
D_f:=\partial_x(uf)+\partial_z(wf),\qquad
S_\theta=-D_\theta+w,\qquad \partial_t\theta-\Delta\theta=S_\theta.
\tag{1.2}
$$
</div>

此时 $\theta|_{\Gamma_j}=0$。温度通道已具备热传播所需的两个边值。

### 1.3 为什么要单独推进平均水平流 {#s1.3}

记 $\mathcal M_x f=\int_0^1 f(x,z,t)\,dx$，$\mathcal Q_x f=f-\mathcal M_x f$。把平均量视为沿 $x$ 恒定的场。周期性给出 $\mathcal M_x\partial_x f=f(1,z,t)-f(0,z,t)=0$，而 $\mathcal M_x\partial_z f=\partial_z\mathcal M_x f$。所以

$$
\partial_z\bar w=-\mathcal M_x\partial_xu=0,\quad
\bar w(0,t)=0\ \Longrightarrow\ \bar w\equiv0.
$$

同一论证对 $\bar u=\mathcal M_x u$ 不成立。若用单个总流函数 $\Psi$，约定 $u=\partial_z\Psi,\ w=-\partial_x\Psi$，对 $z$ 积分得

$$
\Psi(x,1,t)-\Psi(x,0,t)=\int_0^1u(x,z,t)\,dz=:J(t).
$$

右侧与 $x$ 无关，因为 $\partial_x\int_0^1u\,dz=-[w(x,1,t)-w(x,0,t)]=0$。再对 $x$ 平均得 $J(t)=\int_0^1\bar u(z,t)\,dz$。若把总流函数两壁同时设零，就额外要求 $J=0$。即使初始 $J=0$，两壁剪应力之差仍可使它变化。

将水平动量方程 $\partial_tu+D_u=d\Delta u-\partial_xp$ 对 $x$ 平均。由于 $\mathcal M_xD_u=\partial_z\mathcal M_x(wu)$，得到

<div id="eq-1.3" markdown="1">
$$
\partial_t\bar u-d\partial_{zz}\bar u=-\partial_z\mathcal M_x(uw)=:S_{\bar u},
\qquad \bar u(0,t)=\bar u(1,t)=0 .
\tag{1.3}
$$
</div>

对[式（1.3）](#eq-1.3)由下到上积分，$uw$ 的两端值为零，故 $J'=d[\partial_z\bar u(1,t)-\partial_z\bar u(0,t)]$。保存一维 $\bar u$ 后，二维泊松问题只需处理零均值波动。

### 1.4 取旋度时的符号与零均值投影 {#s1.4}

取标量涡量 $\zeta=\partial_xw-\partial_zu$。将竖直动量方程对 $x$ 求导，水平动量方程对 $z$ 求导，相减得到

$$
\begin{aligned}
\partial_t\zeta+\partial_xD_w-\partial_zD_u
&=d\Delta\zeta-\partial_{xz}p+\partial_{zx}p
 +\mathrm{Ra}\,d\,\partial_x\theta,\\
\partial_t\zeta-d\Delta\zeta
&=\partial_zD_u-\partial_xD_w+\mathrm{Ra}\,d\,\partial_x\theta=:F_\zeta .
\end{aligned}
$$

由 $\mathcal M_x\zeta=-\partial_z\bar u$ 得 $\omega:=\mathcal Q_x\zeta=\zeta+\partial_z\bar u$。水平平均与 $\partial_t,\Delta$ 可交换，故

<div id="eq-1.4" markdown="1">
$$
\boxed{\partial_t\omega-d\Delta\omega
=\mathcal Q_xF_\zeta=:S_\omega,\qquad \mathcal M_x\omega=0.}
\tag{1.4}
$$
</div>

检验被投掉的部分。$\mathcal M_xF_\zeta=\partial_z\mathcal M_xD_u=\partial_{zz}\mathcal M_x(uw)$。对[式（1.3）](#eq-1.3)作用 $-\partial_z$ 正好得到这个源项。因此将[式（1.4）](#eq-1.4)与 $-\partial_z$ 作用后的[式（1.3）](#eq-1.3)相加可恢复总涡量方程。离散时保留原始二维场并单独记录平均修正，具体见[第 4 章](#ch4)。

### 1.5 从速度构造流函数，再从涡量恢复速度 {#s1.5}

取 $\psi(x,z,t)=\int_0^z[u(x,\xi,t)-\bar u(\xi,t)]\,d\xi$。直接得到 $\psi_z=u-\bar u$，并且

$$
\psi_x=\int_0^z\partial_xu\,d\xi
=-\int_0^z\partial_\xi w\,d\xi
=-w(x,z,t)+w(x,0,t)=-w(x,z,t).
$$

下壁 $\psi=0$，上壁 $\psi=J-\int_0^1\bar u\,dz=0$。代入 $\omega=\partial_xw-\partial_zu+\partial_z\bar u$，得到

<div id="eq-1.5" markdown="1">
$$
-\Delta\psi=\omega,\qquad \psi|_{\Gamma_0\cup\Gamma_1}=0,
\qquad u=\bar u+\psi_z,\quad w=-\psi_x .
\tag{1.5}
$$
</div>

记 $K=(-\Delta_D)^{-1}$ 为水平周期、竖直齐次 Dirichlet 的正定泊松逆，故 $\psi=K\omega$。反过来，$\partial_xu+\partial_zw=\psi_{zx}-\psi_{xz}=0$，且 $-(\mathcal M_x\psi)''=\mathcal M_x\omega=0$ 配两端零值得 $\mathcal M_x\psi=0$，因此恢复出的水平速度均值确为 $\bar u$。

若还要恢复压力，令 $\boldsymbol r=\partial_t\boldsymbol u+(D_u,D_w)^\top-d\Delta\boldsymbol u-\mathrm{Ra}\,d\,\theta\boldsymbol e_z$。总涡量方程给出 $\partial_xr_z-\partial_zr_x=0$，[式（1.3）](#eq-1.3)给出 $\int_0^1r_x\,dx=0$。前者保证局部存在势函数，后者使沿周期一圈的积分为零。故可取周期 $p$ 使 $\boldsymbol r=-\nabla p$。这解释了为何消去压力后仍要保留平均动量方程。

### 1.6 无穿透与切向无滑移分别在哪里施加 {#s1.6}

两壁 $\psi$ 沿 $x$ 恒定，所以 $w=-\partial_x\psi=0$ 已由泊松边值保证。又因 $\bar u|_{\partial D}=0$，要使 $u=0$，还需要 $\psi_z=0$。定义朝向流体内部的导数迹

<div id="eq-1.6" markdown="1">
$$
\mathcal C\psi=\big(\psi_z(x,0),-\psi_z(x,1)\big)^\top.
\qquad \boxed{\mathcal CK\omega=0.}
\tag{1.6}
$$
</div>

上壁第二分量是切向速度的相反数，求零时二者等价。[式（1.6）](#eq-1.6)约束可以送入 $K$ 的**涡量**。若固定任意右端 $\omega$，Dirichlet 泊松解已唯一，不能再任意指定它的法向导数。[第 2 章](#ch2)让未知的壁面涡量承担这两个约束。

| 演化量 | 扩散系数 | 体积源 | 已知的壁面信息 |
|---|---|---|---|
| $\theta(x,z)$ | $1$ | $-D_\theta+w$ | 两壁零值 |
| $\bar u(z)$ | $d$ | $-\partial_z\mathcal M_x(uw)$ | 两端零值 |
| $\omega(x,z)$ | $d$ | $\mathcal Q_x F_\zeta$ | $\mathcal CK\omega=0$ |

<figure id="flow" class="tree-vs-figure">
<figcaption><b>图 1.1</b>　从步初状态到下一次非线性求值</figcaption>
<div class="tree-vs-graphic">
<svg viewBox="0 0 792 349" role="img" aria-label="三个通道中仅涡量需要额外的壁面闭合，温度提供浮力，速度反馈给下一步的三个源项">
<defs><marker id="arr" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><path d="M0 0L7 3.5L0 7Z" fill="#507173"/></marker></defs>
<g fill="#eff4f2" stroke="#ccdad6"><rect x="18" y="34" width="201" height="56" rx="6"/><rect x="293" y="34" width="201" height="56" rx="6"/><rect x="571" y="34" width="201" height="56" rx="6"/></g>
<g fill="none" stroke="#507173" stroke-width="1.65" marker-end="url(#arr)">
<path d="M119 90V119H388"/><path d="M394 90V149"/><path d="M671 90V249H515"/><path d="M394 209V220"/><path d="M394 278V299"/><path d="M505 320H785V9H65V30"/><path d="M394 9V30"/><path d="M670 9V30"/></g>
<rect x="275" y="151" width="238" height="58" rx="6" fill="#116560"/><rect x="275" y="221" width="238" height="57" rx="6" fill="#e2f0ec" stroke="#9ccdc0"/><rect x="282" y="300" width="224" height="39" rx="6" fill="#f4ece0"/>
<g text-anchor="middle" font-size="17" font-weight="600"><text x="119" y="58">温度扰动 θ</text><text x="394" y="58">波动涡量 ω</text><text x="671" y="58">平均水平流 ū</text><text x="394" y="176" fill="white">一维壁面闭合</text><text x="394" y="246">合成流函数并求旋度</text><text x="394" y="326">重算三个通道的源</text></g>
<g text-anchor="middle" font-size="15" fill="#476264"><text x="119" y="78">步末值与中间温度</text><text x="394" y="78">步初传播与平流源</text><text x="671" y="78">一维热扩散</text><text x="394" y="197" fill="#defffa">密度 → 热层 → 泊松逆 → 壁迹</text><text x="394" y="266">二维势 + 一维修正 + 平均流</text><text x="227" y="112">2h/3 处的浮力</text><text x="444" y="136">体积涡量</text><text x="713" y="301">反馈</text></g>
</svg>
</div>
<p>中间温度只为浮力扭矩提供输入。步末温度随其他状态一起保存，并参与新源的计算。</p>
</figure>

### 1.7 两个已有算子的使用边界 {#s1.7}

**体积热传播。** 给定物理树上的节点场、扩散系数、正滞后和精度，`moi_fgt_forced` 所代表的热传播后端计算齐次 Dirichlet 热作用。程序以 `apply_heat` 调用 `heat_clipped`，在 `volume_start / volume_finish` 外层组合不同滞后与边界修正。热双层势另行求积。

**通道泊松逆。** `MOI-FMM` 接受投影后的源多项式，返回对应的 $\psi$ 节点值。稀疏调用分别指定源叶和目标叶。只取贴壁目标时，内域源仍可能影响壁面，不能据此把内域源删去。[第 6 章](#ch6)分清哪种调用能同时缩小源区和目标区。

??? note "源码定位"
    `rb_vs_solver.f90:48–126` 组织三通道推进，`rb_vs_transport.f90` 计算非线性源，`rb_vs_heat.f90` 与 `rb_poisson.f90` 封装两个后端。下文均以 `rb_tree_vs/tree` 为相对目录，采用 `RB_STAGE=4` 分支。

## 2. 涡量固壁边界条件的闭合 {#ch2}

本章从一个给定壁值的热方程出发，推导[原报告式（2.7）](tree-vs-report.md#zh-eq-2-7)。随后释放这个壁值，用无滑移约束确定它，得到[原报告式（2.8）](tree-vs-report.md#zh-eq-2-8)。这两步分别回答“给定密度能解什么方程”和“物理条件如何选出密度”。

### 2.1 哪个条件还不知道 {#s2.1}

壁上 $w(x,j,t)=0$ 意味着 $\partial_xw(x,j,t)=0$。代入波动涡量的定义，得到

$$
\omega(x,j,t)=-\partial_zu(x,j,t)+\partial_z\bar u(j,t).
$$

$u=0$ 并不给出 $\partial_z u$。例如 $u(z)=z(1-z)$ 与 $u(z)=0$ 两端值相同而导数不同。此例只说明值和导数的区别。取 $h=t_{n+1}-t_n$，$\tau$ 是从 $t_n$ 起算的时间，令 $\Omega(X,\tau)=\omega(X,t_n+\tau)$，$F(X,\tau)=S_\omega(X,t_n+\tau)$，$\omega^n=\omega(\cdot,t_n)$。先把待定的壁面涡量写作 $g_j(y,\tau)=\Omega(y,j,\tau)$，$j=0,1$。

<div id="eq-2.1" markdown="1">
$$
\begin{cases}
(\partial_\tau-d\Delta)\Omega=F,& X\in D,\quad 0<\tau\le h,\\
\Omega(X,0)=\omega^n(X),& X\in D,\\
\Omega(y,j,\tau)=g_j(y,\tau),& j=0,1 .
\end{cases}\tag{2.1}
$$
</div>

固定一条源项历史 $F$，此问题对初值、体源和壁值线性。实际 $F$ 依赖速度和温度，因此这一步只是分解线性热传播。源项的预测和校正见[第 3 章](#ch3)。

### 2.2 热格林函数对应哪一组条件 {#s2.2}

记 $a>0$ 为扩散滞后。$G_d(X,Y;a)$ 满足

$$
\begin{aligned}
(\partial_a-d\Delta_X)G_d&=0,\qquad G_d|_{z=0,1}=0,\\
G_d(x+1,z,Y;a)&=G_d(x,z,Y;a),\\
\lim_{a\downarrow0}\int_DG_d(X,Y;a)f(Y)\,dY&=f(X),\qquad X\in D .
\end{aligned}
$$

最后一行对连续 $f$ 成立，即初值是位于 $Y$ 的周期 Dirac 单位点源。定义

$$
p_d(r,a)=\frac{e^{-r^2/(4da)}}{\sqrt{4\pi da}},\quad
P_d(r,a)=\sum_{k\in\mathbb Z}p_d(r+k,a).
$$

先在竖直方向对下壁作奇反射，再以 2 为周期重复，横向按周期 1 求和，得到

<div id="eq-2.2" markdown="1">
$$
G_d=P_d(x-y,a)\sum_{m\in\mathbb Z}
\big[p_d(z-\eta+2m,a)-p_d(z+\eta+2m,a)\big].
\tag{2.2}
$$
</div>

在 $\eta=0$ 两项直接抵消，在 $\eta=1$ 两列经指标平移后抵消。核对 $X,Y$ 对称，故也满足 $\partial_aG_d=d\Delta_YG_d$。定义 $[H_d(a)f](X)=\int_DG_d(X,Y;a)f(Y)\,dY$。**源点在壁上时核值为零，源点法向导数一般不为零。** 后者给出边界输入传入内部的权重。

### 2.3 为什么需要余项 {#s2.3}

保留相同的初值、体源，把两壁数据暂时换成零。对应的 Duhamel 解记为

<div id="eq-2.3" markdown="1">
$$
V(X,t)=[H_d(t)\omega^n](X)+
\int_0^t[H_d(t-\tau)F(\cdot,\tau)](X)\,d\tau,\quad 0< t\le h .
\tag{2.3}
$$
</div>

这里 $t$ 是步内的目标时刻。$V$ 满足 $(\partial_t-d\Delta)V=F$，在内域取初值 $\omega^n$，正时间的壁值为零。定义 $r=\Omega-V$。逐项相减得

$$
\begin{aligned}
(\partial_t-d\Delta)r&=F-F=0,\\
r(X,0)&=\omega^n(X)-\omega^n(X)=0,\quad X\in D,\\
r(y,j,t)&=g_j(y,t)-0=g_j(y,t),\quad t>0 .
\end{aligned}
$$

若步初壁值非零，$V$ 在初始时刻的壁面角点不相容，$r$ 也如此。零初值在内点或 $L^2$ 意义下理解。两部分相加才恢复真实的壁值。$r$ 表示当前步内两壁输入产生的全部响应。

### 2.4 从余项方程得到边界积分 {#s2.4}

固定 $X\in D$，暂记 $G=G_d(X,Y;t-\tau)$。外法向导数 $\partial_{\nu_Y}$ 在下壁为 $-\partial_\eta$，在上壁为 $+\partial_\eta$。引入 $\Phi(\tau)=\int_D G r(Y,\tau)\,dY$。由链式法则，$\partial_\tau G=-d\Delta_YG$，而 $\partial_\tau r=d\Delta_Yr$。因此

<div id="eq-2.4" markdown="1">
$$
\begin{aligned}
\Phi'(\tau)
&=\int_D[(\partial_\tau G)r+G\partial_\tau r]\,dY\\
&=d\int_D(G\Delta_Yr-r\Delta_YG)\,dY\\
&=d\int_{\partial D}(G\partial_{\nu_Y}r-r\partial_{\nu_Y}G)\,dS_Y\\
&=-d\sum_{j=0}^1\int_0^1g_j(y,\tau)\partial_{\nu_Y}G_d(X,(y,j);t-\tau)\,dy.
\end{aligned}\tag{2.4}
$$
</div>

第三行使用 Green 第二恒等式，周期切口的两项相互抵消。第四行用到 $G|_{\partial D}=0$，这恰好去掉未知的 $\partial_\nu r$。对 $\tau$ 从 $\varepsilon$ 积分到 $t-\varepsilon$。当 $\varepsilon\downarrow0$，

$$
\Phi(\varepsilon)\to [H_d(t)0](X)=0,\qquad
\Phi(t-\varepsilon)=[H_d(\varepsilon)r(\cdot,t-\varepsilon)](X)\to r(X,t).
$$

前一个极限来自内域零初值及有界性，后一个来自热核逼近恒等。固定内点到壁的距离为 $\delta>0$，由[式（2.2）](#eq-2.2)求导，核沿壁积分后的绝对值可用 $C a^{-3/2}\exp[-\delta^2/(8da)]$ 控制，$a=t-\tau$。这个上界在零附近可积。因此

<div id="eq-2.5" markdown="1">
$$
\boxed{[R_t g](X):=-d\int_0^t\sum_{j=0}^1\int_0^1
\partial_{\nu_Y}G_d(X,(y,j);t-\tau)\,g_j(y,\tau)\,dy\,d\tau=r(X,t).}
\tag{2.5}
$$
</div>

### 2.5 为什么程序里的密度与原报告相差一个负号 {#s2.5}

把[式（2.2）](#eq-2.2)在下壁对 $\eta$ 求导。记 $p'_d$ 为对首变量求导，则

$$
\begin{aligned}
\partial_\eta[p_d(z-\eta+2m,a)-p_d(z+\eta+2m,a)]_{\eta=0}
 &=-2p'_d(z+2m,a),\\
p'_d(r,a)&=-\frac{r}{2da}p_d(r,a).
\end{aligned}
$$

下壁 $-d\partial_{\nu_Y}=d\partial_\eta$，上壁作反射 $z\mapsto1-z$。令 $\delta_0=z,\ \delta_1=1-z$，则

<div id="eq-2.6" markdown="1">
$$
-d\partial_{\nu_Y}G_d(X,(y,j);a)=P_d(x-y,a)
\sum_{m\in\mathbb Z}\frac{\delta_j+2m}{a}p_d(\delta_j+2m,a).
\tag{2.6}
$$
</div>

同壁最近项的法向因子为 $L(\delta,a)=\delta\,e^{-\delta^2/(4da)}/(\sqrt{4\pi d}\,a^{3/2})$，系数为正。令 $q=\delta/\sqrt{4da}$，把 $a=\delta^2/(4dq^2)$ 与 $\mathrm da=-[\delta^2/(2d\,q^3)]\,\mathrm dq$ 代入，得到

$$
\int_0^t L(\delta,a)\,da=\frac{2}{\sqrt\pi}
\int_{\delta/\sqrt{4dt}}^\infty e^{-q^2}\,dq
=\operatorname{erfc}\!\left(\frac{\delta}{\sqrt{4dt}}\right).
$$

当 $\delta\downarrow0$ 它趋向 1，而任意区间 $[\varepsilon,t]$ 上的质量趋向 0。水平热核同时趋向恒等，所以连续壁值的同壁最近项趋向 $g_j(x,t)$。同壁其余镜像在极限处按 $m,-m$ 抵消，异壁按 $m,-1-m$ 抵消。它们都远离奇点，可以逐项取极限。因此 $\gamma R_tg=g(\cdot,t)$，$\gamma$ 表示两壁取值。这里已经使用 Dirichlet 镜像核，不能再额外乘自由空间双层势的半跳跃系数。

> **两套约定的换算**　原报告把 $+d\,\partial_{\nu_Y}G_d$ 乘以 $\mu$，这里把 $-d\,\partial_{\nu_Y}G_d$ 乘以 $g$。故 $\mu=-g$，$\mathcal R_h\mu=R_hg$。程序 `layer_table` 对应后者。下文的 $g$ 始终按壁面涡量方向定义，且与重力加速度无关。

### 2.6 从原报告式（2.7）到式（2.8） {#s2.6}

在 $t=h$ 处定义 $\omega_{\mathrm{vol}}^{n+1}=V(\cdot,h)$。合并[式（2.3）](#eq-2.3)与（2.5），得到

<div id="eq-2.7" markdown="1">
$$
\omega^{n+1}=H_d(h)\omega^n+
\int_0^h H_d(h-\tau)F(\cdot,\tau)\,d\tau+R_hg
=\omega_{\mathrm{vol}}^{n+1}+R_hg.
\tag{2.7}
$$
</div>

给定 $g$ 后，[式（2.7）](#eq-2.7)给出[式（2.1）](#eq-2.1)的步末值。由热方程唯一性，该解在给定初值、体源和壁值历史后唯一。它通常仍有切向滑移。依次施加泊松逆和迹算子，

<div id="eq-2.8" markdown="1">
$$
\begin{aligned}
\psi^{n+1}&=K(\omega_{\mathrm{vol}}^{n+1}+R_hg)
=K\omega_{\mathrm{vol}}^{n+1}+KR_hg,\\
0=\mathcal C\psi^{n+1}
&=\mathcal CK\omega_{\mathrm{vol}}^{n+1}+\mathcal CKR_hg,\\
\mathcal CKR_hg&=-\mathcal CK\omega_{\mathrm{vol}}^{n+1}.
\end{aligned}\tag{2.8}
$$
</div>

右边表示应当抵消的已知滑移，左边是壁面涡量扩散后经全局泊松逆诱导的两壁速度迹。热传播很短程，速度响应仍然是全局的。

### 2.7 为什么只在步末施加一次约束还不够 {#s2.7}

连续问题要求 $\mathcal CKR_tg=-\mathcal CKV(\cdot,t)$ 对**每个** $0< t\le h$ 成立。固定体源，若有两条可行历史，令 $\xi$ 为两解之差，$\phi=K\xi$。则 $\xi_t=d\Delta\xi$，$\xi(0)=0$，$-\Delta\phi=\xi$，且 $\phi=\partial_\nu\phi=0$。对足够光滑的正时间解，

$$
\begin{aligned}
\frac12\frac{d}{dt}\|\nabla\phi\|_2^2
&=\int_D\nabla\phi\cdot\nabla\phi_t
=\int_D\phi(-\Delta\phi_t)=\int_D\phi\,\xi_t\\
&=d\int_D\phi\Delta\xi
=d\int_D\xi\Delta\phi
=-d\|\xi\|_2^2 .
\end{aligned}
$$

交换拉普拉斯时的边界项是 $\phi\partial_\nu\xi-\xi\partial_\nu\phi=0$。从零初始能量积分，得到 $\xi=0$，取迹即两条 $g$ 相同。这证明了给定源且连续解存在时的唯一性，未给出任意离散矩阵的可逆性。

反过来，若仅约束步末，取下壁增量 $a(\tau)\cos(2\pi y)$，上壁为零，令 $a=\tau(h-\tau)(c_0+c_1\tau+c_2\tau^2)$。因核横向平移不变且偶对称，输出两壁仍各为同一余弦乘一个系数。三个待定系数只受到两个线性条件，至少有一个非零组合产生零步末滑移。这个例子只用于检验唯一性，离散算法没有引入水平 Fourier 变换。

**下一步必须限制时间自由度。** [第 3 章](#ch3)把整段壁面历史写成已知形状与一个待求的步末空间函数之和，随后[式（2.8）](#eq-2.8)才成为可用于单步计算的闭合系统。

## 3. 时间离散与壁面密度的确定 {#ch3}

本章要把两个含时间积分的表达式变成一个可执行的时间步。体积项需要在步内预测未知的源。壁面项需要先限定密度在步内随时间变化的形式，把待求量缩减为一组空间系数，再用步末无滑移条件求解。

### 3.1 两个正扩散滞后从何而来 {#s3.1}

设步长恒为 $h$，步初 $t_n=nh$，$n=0,1,\ldots$，步末 $t_{n+1}$。程序的 `step` 等于这里的 $n+1$。记经过的时间为 $\tau=t-t_n$，归一化时间为 $s=\tau/h$，**剩余扩散时间**为 $a=h-\tau=h(1-s)$。后文常同时用 $s$ 和 $a$，前者决定源取在哪一刻，后者决定热核有多宽。

暂用 $q$ 表示任一通道，$\kappa_q$ 表示其无量纲扩散系数，$F$ 表示对应的源，$H=H_{\kappa_q}$。平均流通道取一维热算子。把 Duhamel 公式中的时间积分换元 $\tau=hs$，得

$$
q_{\rm vol}^{n+1}=H(h)q^n+h\int_0^1 f(s)\,ds,\qquad
f(s)=H\big(h(1-s)\big)F(t_n+hs).
$$

选定左端点 $0$ 就能直接使用已有的步初源。再选一个节点 $c$，要求 $w_0f(0)+w_cf(c)$ 对 $1,s,s^2$ 都给出精确积分。依次代入，得到

$$
w_0+w_c=1,\qquad w_c c=\frac12,\qquad w_c c^2=\frac13.
$$

后两式相除得 $c=(1/3)/(1/2)=2/3$，再回代得 $w_c=(1/2)/(2/3)=3/4$，$w_0=1-3/4=1/4$。令 $F_n=F(t_n)$，$F_c$ 表示对 $F(t_n+2h/3)$ 的近似。代回后利用 $H$ 的线性性，

<div id="eq-3.1" markdown="1">
$$
\begin{aligned}
q_{\rm raw}^{n+1}
&=H(h)q^n+\frac h4 H(h)F_n+\frac{3h}{4}H(h-2h/3)F_c\\
&=H(h)\left(q^n+\frac h4 F_n\right)+\frac{3h}{4}H(h/3)F_c .
\end{aligned}\tag{3.1}
$$
</div>

这就是 `volume_start` 和 `volume_finish` 中两次热作用的来源。两个滞后 $h,h/3$ 都严格为正。二维通道还要在 $q_{\rm raw}^{n+1}$ 上加[第 3.4 节](#s3.4)的修正。平均流直接用两张一维核矩阵计算[式（3.1）](#eq-3.1)，再修正两端的数值迹。矩阵由诱导分段上的高斯积分与竖直奇反射构成，见 `rb_profiles.f90:152–206`。

**阶数的适用条件。** 对三次单项式，积分与求积之差为 $1/4-(3/4)(2/3)^3=1/36$。设 $J(\tau)=H(h-\tau)F(t_n+\tau)$ 的前三阶时间导数有与 $h$ 无关的界。把 $J(hs)$ 展开到二次，余项是 $O(h^3)$，再乘外面的 $h$，局部求积误差为 $O(h^4)$。若 $F_c$ 的误差是 $O(h^3)$，它通过[式（3.1）](#eq-3.1)同样只贡献 $O(h^4)$。这个计算给出光滑条件下的局部阶数。要推出整个耦合算法的全局阶数，还需控制启动、近壁正则性、壁面求逆、时间稳定性和换树误差。

### 3.2 哪些量可以外推，前两步缺历史时怎么办 {#s3.2}

程序把浮力扭矩 $T_b(\theta)=\mathrm{Ra}\,d\,\partial_x\theta$ 单独计算。记 $L$ 为其余三个源组成的向量，分别对应涡量平流项、温度源 $-D_\theta+w$ 和平均流源 $-\partial_z\mathcal M_x(uw)$。二维涡量平流源在树上以未减均值的代表场存储，[第 4 章](#ch4)说明一维补偿怎样进入速度恢复。当前值、上一步值、上两步值依次记为 $L_n,L_{n-1},L_{n-2}$。以下运算逐分量执行。

当 $n\ge2$ 时，令 $p(s)$ 是通过归一化节点 $0,-1,-2$ 的二次插值多项式。按每个节点取值为 1、其余两点取值为 0 的条件构造，

$$
p(s)=\frac{(s+1)(s+2)}{2}L_n
-s(s+2)L_{n-1}+\frac{s(s+1)}{2}L_{n-2}.
$$

在 $c=2/3$ 处，三个权重依次为 $(5/3)(8/3)/2=20/9$、$-(2/3)(8/3)=-16/9$ 和 $(2/3)(5/3)/2=5/9$。于是预测值为

<div id="eq-3.2" markdown="1">
$$
L_c^{[0]}=\frac{20L_n-16L_{n-1}+5L_{n-2}}9.
\tag{3.2}
$$
</div>

第一步 $n=0$ 只有 $L_0$，故 $L_c^{[0]}=L_0$。第二步 $n=1$ 已知两个源，直线 $L_1+s(L_1-L_0)$ 在 $s=2/3$ 处给出 $(5L_1-2L_0)/3$。

一次预测走完温度、涡量、平均流、壁面闭合和速度恢复后，可以由暂定步末状态重新计算源 $L_{\rm trial}$。有了这个位于 $s=1$ 的点，校正时就可以改用插值。第一步取 $0,1$ 两点，得到 $(1-c)L_0+cL_{\rm trial}$。后续步取 $-1,0,1$ 三点，得到

$$
\begin{aligned}
p_{\rm corr}(s)
&=\tfrac12s(s-1)L_{n-1}+(1-s^2)L_n+\tfrac12s(s+1)L_{\rm trial},\\
p_{\rm corr}(2/3)
&=-\tfrac19L_{n-1}+\tfrac59L_n+\tfrac59L_{\rm trial}.
\end{aligned}
$$

| 从哪一步出发 | 预测使用的 $L_c$ | 每次校正使用的 $L_c$ |
|---|---|---|
| $n=0$ | $L_0$ | $(L_0+2L_{\rm trial})/3$ |
| $n=1$ | $(5L_1-2L_0)/3$ | $[5(L_1+L_{\rm trial})-L_0]/9$ |
| $n\ge2$ | [式（3.2）](#eq-3.2) | $[5(L_n+L_{\rm trial})-L_{n-1}]/9$ |

每次 Picard 校正固定步初状态，只替换上轮暂定步末源，重新计算本步。非水平匀质分支在前两步至少校正一次，其余步按 `corrector` 的设置执行。只有最后一轮的状态进入下一步。启动时采用的低次插值与常规三层外推的误差性质不同。

??? note "源码定位"
    `rb_vs_solver.f90:87–145,246–268`。`rhs`、`prev`、`older`、`trial` 分别存放表中的四组源。

### 3.3 为什么专门计算中间温度 {#s3.3}

三层外推权重的绝对值之和为 $(20+16+5)/9=41/9$。若历史量各有不超过 $\varepsilon$ 的误差，外推误差中仅由这些扰动形成的部分就可能达到 $41\varepsilon/9$。这只是最坏情形的放大界。窄羽流的 $\partial_x\theta$ 在快速扩散时变化很快，之后还要乘以 $\mathrm{Ra}\,d$。程序用热传播直接估计中间温度，以保留这段时间内的扩散作用。

令 $b=2h/3$，温度源的预测或校正值为 $F_{\theta,c}$。在子区间 $[0,b]$ 上写出精确表达式

$$
\theta(t_n+b)=H_1(b)\theta^n+
\int_0^b H_1(b-\tau)S_\theta(t_n+\tau)\,d\tau .
$$

对被积函数作中点求积，节点 $\tau=b/2$，滞后 $b-b/2=h/3$。用经过两端源值的直线近似中点源，

$$
S_\theta(t_n+b/2)\approx
F_{\theta,n}+\frac{b/2}{b}(F_{\theta,c}-F_{\theta,n})
=\frac{F_{\theta,n}+F_{\theta,c}}2.
$$

故程序中的 `midpoint` 存放

<div id="eq-3.3" markdown="1">
$$
\theta_c=H_1(2h/3)\theta^n+
\frac{2h}{3}H_1(h/3)\left(\frac{F_{\theta,n}+F_{\theta,c}}2\right).
\tag{3.3}
$$
</div>

它对应物理时刻 $t_n+2h/3$，中点指子区间内的求积节点。若时间被积函数二阶导数有界，中点求积产生 $O(h^3)$ 误差，端点线性插值在中点的 $O(h^2)$ 误差再乘 $2h/3$ 也是 $O(h^3)$。将 $\theta_c$ 的误差传给涡量还涉及 $\partial_x$，需要相应的空间导数误差控制。

把 $\theta_c$ 的固壁迹校正为零，令 $L_{\omega,c}$ 为[第 3.2 节](#s3.2)预测或校正得到的涡量平流源，构造

$$
F_{\omega,n}=L_{\omega,n}+\mathrm{Ra}\,d\,\partial_x\theta^n,\qquad
F_{\omega,c}=L_{\omega,c}+\mathrm{Ra}\,d\,\partial_x\theta_c.
$$

这两项代入[式（3.1）](#eq-3.1)给出体积涡量的第一部分。步末温度也按[式（3.1）](#eq-3.1)独立计算。[式（3.3）](#eq-3.3)中的两次 `apply_heat` 都直接使用体积热算子，代码没有对这个中间阶段另加下一节的积分修正。

??? note "源码定位"
    `rb_vs_solver.f90:90–125,229–244`。`hot` 只依赖步初温度，放在校正循环外。`add_torque` 使用物理坐标导数，并重新校正源的壁面迹。

### 3.4 为什么二维体积热传播还要修正近壁源项 {#s3.4}

[式（3.1）](#eq-3.1)已经调用两次热算子，为什么 `volume_finish` 还要向近壁节点加一列值？这里需要区分固定滞后上的空间卷积精度和时间积分精度。即使每次卷积都精确，$a\downarrow0$ 时，近壁被积函数对 $a$ 的高阶导数也可能缺少一致界。

#### 从奇反射中提取二阶法向项

本节以 $\kappa=\kappa_q$ 表示当前通道的无量纲扩散系数，温度取 $1$，涡量取 $d$。固定一面壁，记 $r\ge0$ 为目标点离壁距离，$y\ge0$ 为沿内法向的源坐标。源在壁面已被置零。沿法向展开，

$$
F(x,y,t)=yF_r(x,0,t)+\tfrac12y^2F_{rr}(x,0,t)+O(y^3).
$$

齐次 Dirichlet 热作用把源作奇延拓。一次项在全线上仍为 $y$，二次项由 $y^2/2$ 变成 $y|y|/2$，在 $y<0$ 半轴与光滑延拓的差为 $-y^2$。令 $p_\kappa(v,a)=e^{-v^2/(4\kappa a)}/\sqrt{4\pi\kappa a}$。这个差经过法向高斯卷积给出的系数是

$$
\begin{aligned}
-\int_{-\infty}^{0}y^2p_\kappa(r-y,a)\,dy
&=-\int_0^\infty y^2p_\kappa(r+y,a)\,dy\\
&=-\frac{4\kappa a}{\sqrt\pi}\int_\xi^\infty (v-\xi)^2e^{-v^2}\,dv,\qquad
\xi=\frac r{\sqrt{4\kappa a}} .
\end{aligned}
$$

第二步使用 $v=(r+y)/\sqrt{4\kappa a}$，所以 $y=\sqrt{4\kappa a}(v-\xi)$。定义重复积分

$$
I_m(\xi)=\frac{2}{\sqrt\pi\,m!}\int_\xi^\infty (v-\xi)^m e^{-v^2}\,dv,\qquad
I_0=\operatorname{erfc}.
$$

可见上式等于 $-\kappa(4a)I_2(\xi)$。水平方向仍须扩散。记 $H^x_\kappa$ 为水平周期热算子，令

$$
J(a)=H_\kappa^x(a)\left[F_{rr}(\cdot,0,t_{n+1}-a)\right],\qquad
W(a)=(4a)I_2\left(\frac r{\sqrt{4\kappa a}}\right).
$$

于是单壁局部模型中，时间被积函数的首个偶阶边界贡献为 $-\kappa W(a)J(a)$。此项已经随奇反射进入两次热调用。程序只补偿它的**时间积分与两点求积之差**。该模型对每一面壁分别使用，保留了二阶法向项，高阶偶次项未作同样补偿。

#### 两个时间矩决定修正权重

设求积滞后 $a_1=h,\ a_2=h/3$，已乘步长的权重 $w_1=h/4,\ w_2=3h/4$，令 $J_i=J(a_i)$。关于 $u=a/h$ 在 $1,1/3$ 两点插值，

$$
\begin{aligned}
J(a)&\approx\frac{u-1/3}{1-1/3}J_1+\frac{1-u}{1-1/3}J_2\\
&=\left(-\tfrac12+\tfrac32u\right)J_1+
\left(\tfrac32-\tfrac32u\right)J_2 .
\end{aligned}
$$

记 $\mathcal E[v]=\int_0^h v(a)\,da-\sum_{i=1}^2w_iv(a_i)$，$D_0=\kappa\mathcal E[W]$，$D_1=(\kappa/h)\mathcal E[aW]$。代入上式，把 $J_1,J_2$ 从时间积分中提出，

<div id="eq-3.4" markdown="1">
$$
\begin{aligned}
\delta q
&\approx-\kappa\mathcal E\left[W\left\{\left(-\tfrac12+\tfrac32u\right)J_1+
\left(\tfrac32-\tfrac32u\right)J_2\right\}\right]\\
&=\left(\tfrac12D_0-\tfrac32D_1\right)J_1
-\tfrac32(D_0-D_1)J_2 .
\end{aligned}\tag{3.4}
$$
</div>

这给出 `prepare_volume` 中的两列 `deficit`。负号来自奇延拓后负半轴上减少的二次项。

为核对程序中的 $I_4,I_6$，令 $U_m(a)=(4a)^m I_{2m}(\xi)$。由积分定义得 $I_j'=-I_{j-1}$，对 $j\ge2$ 分部积分得 $2jI_j=I_{j-2}-2\xi I_{j-1}$。又有 $\xi'=-\xi/(2a)$，故

$$
U_m'(a)=(4a)^{m-1}\big[4mI_{2m}+2\xi I_{2m-1}\big]
=(4a)^{m-1}I_{2m-2}=U_{m-1}(a).
$$

由 $W=U_1$ 和 $U_m(0^+)=0$（$m>0$），

$$
\int_0^h W\,da=U_2(h),\qquad
\int_0^h aW\,da=[aU_2(a)]_0^h-\int_0^h U_2(a)\,da=hU_2(h)-U_3(h).
$$

分别减去两点求积值，再乘 $\kappa$ 与 $\kappa/h$ 就得到 $D_0,D_1$。程序在两壁求和，将 $\delta q$ 加回[式（3.1）](#eq-3.1)。在过细叶上直接二次求导会放大舍入误差，所以用跨度 $\max\{h_b,\min(1/2,2\sqrt{4\kappa h})\}$ 上的八个点估计导数，$h_b$ 为贴壁叶边长。随后沿壁面作一维高斯卷积，目标点与贴壁叶不同层时再沿 $x$ 插值。

??? note "源码定位"
    `rb_vs_heat.f90:43–108,121–207` 和 `rb_heat_backend.f90:73–115`。这是体积源的近壁时间求积修正，与下面为无滑移条件求解的未知壁面密度分别计算。

### 3.5 静止启动时，壁值为什么含有平方根 {#s3.5}

以下 $t$ 从最初的静止时刻算起。沿用[第 2 章](#ch2)的符号，$g$ 是壁面波动涡量，$R_t$ 使用正的半空间边界热核。原报告中与外法向导数正号相乘的密度满足 $\mu=-g$。程序虽把步末数组命名为 `mu`，其作用方向与本章的 $g$ 一致。

#### 先算出必须抵消的滑移

由 $\boldsymbol u(0)=0$，有 $\omega(0)=0$，初始平流项也为零。因 $\mathcal M_x\partial_x\theta_0=0$，初始涡量源为

$$
F_0=S_\omega(0)=\mathrm{Ra}\,d\,\partial_x\theta_0,\qquad
A_0=\mathcal C K F_0 .
$$

这里 $A_0$ 是两壁上的函数。将 $\tau=tv$ 代入体积项，

$$
\frac{\omega_{\rm vol}(t)}{t}
=\int_0^1H_d(t(1-v))S_\omega(tv)\,dv\ \longrightarrow\ F_0.
$$

上式用到源在 $t=0$ 的连续性和热半群的强连续性。在 $L^2$ 中取极限，泊松解的法向迹可连续映到壁面 $L^2$，于是 $\mathcal CK\omega_{\rm vol}(t)=tA_0+o(t)$。闭合需要壁面贡献的首项为 $-tA_0$。

#### 再求一层薄涡量对壁面导数的贡献

不能直接把壁面涡量 $g$ 当作速度。为看清 $K$ 的作用，任选光滑的两壁测试函数 $\chi=(\chi_0,\chi_1)$，令 $E\chi$ 满足 $\Delta E\chi=0$、$\gamma E\chi=\chi$ 和水平周期条件。记 $\langle\chi,v\rangle_\partial=\sum_{j=0}^1\int_0^1\chi_j v_j\,dx$。对任意体源 $f$，写 $\phi=Kf$。因 $\phi$ 在壁面为零，Green 恒等式给出

$$
\begin{aligned}
\int_D(E\chi) f\,dX
&=\int_D\big(\phi\Delta E\chi-(E\chi)\Delta\phi\big)\,dX\\
&=-\int_{\partial D}\chi\,\partial_\nu\phi\,dS
=\langle\chi,\mathcal CKf\rangle_\partial .
\end{aligned}
$$

在第 $j$ 面壁附近，离壁距离为 $r$，有 $E\chi(x,z)=\chi_j(x)+O(r)$。把 $f=R_tg$ 代入。滞后 $a=t-\tau$ 很小时，[式（2.6）](#eq-2.6)同壁最近项的法向因子为 $L(r,a)=r\,e^{-r^2/(4da)}/(\sqrt{4\pi d}\,a^{3/2})$。先对 $r$ 积分，令 $v=r^2/(4da)$，有 $r\,dr=2da\,dv$，所以

$$
\int_0^\infty L(r,a)\,dr
=\frac{2da}{\sqrt{4\pi d}\,a^{3/2}}\int_0^\infty e^{-v}\,dv
=\frac{\sqrt d}{\sqrt{\pi a}} .
$$

这里把上限从 1 延至无穷远只引入指数小的误差。其余竖直镜像对这一首项也只有指数小影响。由于 $\int_0^\infty rL(r,a)\,dr=d$，以 $\chi_j$ 替换 $E\chi$ 只产生有界核误差。沿 $x$ 的卷积移到光滑测试函数上，有 $H_d^x(a)\chi_j=\chi_j+O(a)$。若 $g$ 从零连续启动，上述误差在时间积分后均为 $o(t)$。故在与任意此类 $\chi$ 配对的意义下，

<div id="eq-3.5" markdown="1">
$$
\mathcal CKR_tg=
\sqrt{\frac d\pi}\int_0^t\frac{g(\tau)}{\sqrt{t-\tau}}\,d\tau+o(t).
\tag{3.5}
$$
</div>

#### 匹配首项并确定符号

若壁值有非零幂次首项 $g(t)=\beta t^\alpha+o(t^\alpha)$，$\alpha>0$，在[式（3.5）](#eq-3.5)中令 $\tau=tv$，主要积分变为

$$
\int_0^t\frac{\tau^\alpha}{\sqrt{t-\tau}}\,d\tau
=t^{\alpha+1/2}\int_0^1\frac{v^\alpha}{\sqrt{1-v}}\,dv.
$$

为了抵消 $tA_0$ 的非零分量，必须有 $\alpha+1/2=1$，即 $\alpha=1/2$。令 $v=\sin^2\varphi$ 得

$$
\int_0^1\frac{\sqrt v}{\sqrt{1-v}}\,dv
=2\int_0^{\pi/2}\sin^2\varphi\,d\varphi=\frac{\pi}{2}.
$$

把体积和壁面贡献相加，令 $t$ 的系数为零，

$$
A_0+\sqrt{\frac d\pi}\frac{\pi}{2}\beta=0
\quad\Longrightarrow\quad
\beta=-\frac{2}{\sqrt{\pi d}}A_0 .
$$

程序使用 $s=\tau/h$，故首步的 $\beta\sqrt{\tau}=(\beta\sqrt h)\sqrt{s}$。令

<div id="eq-3.6" markdown="1">
$$
\boxed{B=\beta\sqrt h=-2\sqrt{\frac h{\pi d}}\,\mathcal CKF_0 .}
\tag{3.6}
$$
</div>

这个推导确定了静止启动、光滑切向数据及幂次渐近展开下的首项。若 $A_0=0$，对应分量的平方根系数为零。程序只预先保存 $B$，步末值仍要解闭合方程。`initial_density` 的输入 `psi0` 来自 $KF_0$，其含义是由初始**源**求出的势。静止流体的初始流函数本身为零，若误将它代入[式（3.6）](#eq-3.6)会丢失整个修正。

??? note "源码定位"
    `rb_vs_solver.f90:54–85` 先对初始扭矩调用泊松逆，再依据壁面响应检查加密。`rb_vs_wall.f90:89–97` 把投影后的 $B$ 存入 `hist(:,:,2)`。

### 3.6 怎样保留平方根项又只解一个步末值 {#s3.6}

逐壁、逐水平位置构造近似，暂省略空间自变量。记 $g^n$ 为本步采用的已知左端值，$g_*$ 为待求右端值。定义 $\widetilde g_n(s)$ 近似物理壁值 $g(t_n+hs)$。要求 $\widetilde g_n(0)=g^n$，$\widetilde g_n(1)=g_*$。先取直线 $a_0+a_1s$。由 $a_0=g^n$、$a_0+a_1=g_*$ 得 $a_1=g_*-g^n$，于是

$$
a_0+a_1s=g^n+(g_*-g^n)s=(1-s)g^n+s\,g_*.
$$

这给出了原时间变量中乘未知量的函数 $\ell(\tau)=\tau/h$。其余修正都应在 $s=0,1$ 处为零，否则 $g_*$ 就不能直接解释成该近似的步末值。

#### 第一步保留完整的平方根形状

此时 $g^0=0$。先从两个端点中扣掉已知主项 $B\sqrt{s}$。剩余函数在 $s=0$ 的值为 $0$，在 $s=1$ 的值为 $g_*-B$。给剩余函数作直线插值，再加回主项，得到

<div id="eq-3.7" markdown="1">
$$
\widetilde g_0(s)=B\sqrt{s}+s(g_*-B)=s\,g_*+B(\sqrt{s}-s).
\tag{3.7}
$$
</div>

若 $g_*=B$，就精确重现 $B\sqrt{s}$。若直接把 $B\sqrt{s}$ 加到 $s\,g_*$ 上，右端点会变成 $g_*+B$，重复计入了主项的步末贡献。

#### 后续步用一个二次函数匹配平方根的中点偏差

在第 $n+1$ 步，已知主项随 $s$ 的变化为 $\beta\sqrt{nh+hs}=B\sqrt{n+s}$。扣去其端点连线后，除去公因子 $B$，余量为

$$
\rho_n(s)=\sqrt{n+s}-(1-s)\sqrt n-s\sqrt{n+1}.
$$

当 $n\ge1$ 时，$\rho_n$ 在步内光滑。程序取一个所有后续步都能复用积分表的二次函数来近似它。两端为零的二次多项式必为常数乘 $s(s-1)$。选择

$$
\phi_3(s)=\tfrac12s(s-1),\qquad \phi_3''(s)=1,
$$

使系数直接等于这条抛物线关于 $s$ 的二阶导数。这个 $1/2$ 是归一化选择。要求 $c_n\phi_3(1/2)=\rho_n(1/2)$，代入得

<div id="eq-3.8" markdown="1">
$$
\begin{aligned}
-\frac{c_n}{8}
&=\sqrt{n+\tfrac12}-\frac{\sqrt n+\sqrt{n+1}}{2},\\
c_n&=8\left[\frac{\sqrt n+\sqrt{n+1}}{2}-\sqrt{n+\tfrac12}\right].
\end{aligned}\tag{3.8}
$$
</div>

平方根函数为凹函数，所以 $c_n<0$，而 $\phi_3(s)<0$ 对 $0< s<1$ 成立。两者乘积为正，正好补偿端点连线低于平方根曲线的部分。匹配只在两端与中点精确，步内其余位置仍有插值误差。对 $n\ge1$，由三点插值余项，

$$
\rho_n(s)-c_n\phi_3(s)
=\frac{3}{8(n+\xi)^{5/2}}\,
\frac{s(s-\tfrac12)(s-1)}{3!},\qquad 0<\xi<1.
$$

这里用到 $(\sqrt{n+s})'''=3/[8(n+s)^{5/2}]$。它说明这一项在远离启动时刻后衰减，也说明不能把同一余项界直接用在 $n=0$。

对 $n\ge1$，先给扣除主项后的剩余部分作端点线性插值，再加回平方根部分，记结果为 $p_n$。最后用中点匹配的二次式代替 $\rho_n$，得到程序采用的后续步公式，

$$
\begin{aligned}
p_n(s)
&=(1-s)(g^n-B\sqrt n)+s(g_*-B\sqrt{n+1})+B\sqrt{n+s}\\
&=(1-s)g^n+s\,g_*+B\rho_n(s)\\
&\approx\widetilde g_n(s):=(1-s)g^n+s\,g_*+\tfrac12 c_n B\,s(s-1).
\end{aligned}
$$

<figure id="time" class="tree-vs-figure">
<figcaption><b>图 3.1</b>　把平方根项减去端点连线，观察程序补回的量</figcaption>
<div class="slide"><label for="nstep">时间步</label><input type="range" id="nstep" min="0" max="11" value="1" step="1"><output id="nout"></output></div>
<div class="tree-vs-graphic">
<svg viewBox="0 0 780 265" role="img" aria-label="首步的平方根偏差与后续二次中点匹配的比较">
<g stroke="#d8e2e0" fill="none"><path d="M90 30H754M90 118H754M90 208H754M90 30V208H754"/><path stroke-dasharray="4 3" d="M422 30V208"/></g>
<g font-size="15" text-anchor="middle"><text x="90" y="232">0</text><text x="256" y="232">0.25</text><text x="422" y="232">0.5</text><text x="588" y="232">0.75</text><text x="754" y="232">1</text><text x="422" y="257">步内时间 s</text></g>
<g font-size="14" text-anchor="end"><text x="81" y="35" id="rmax"></text><text x="81" y="123" id="rhalf"></text><text x="81" y="212">0</text></g>
<path id="exact" fill="none" stroke="#116560" stroke-width="4"/><path id="interp" fill="none" stroke="#ca672f" stroke-width="3" stroke-dasharray="9 6"/><circle id="midmark" cx="422" r="5" fill="#ca672f" stroke="white" stroke-width="1.5"/>
</svg>
</div>

<div class="legend"><span>平方根项减去端点连线</span><span>程序修正项</span></div>
<p id="timeout" aria-live="polite"></p><p>取 B = 1。切换步数时纵轴自动缩放，便于观察两条曲线在中点之外的偏差。</p>
</figure>

#### 四张时间积分表的分工

| 编号 | 时间形函数 | 首步 $n=0$ 的系数 | 后续步 $n\ge1$ 的系数 |
|---|---|---|---|
| 1 | $\phi_1=1-s$ | $0$ | $g^n$ |
| 2 | $\phi_2=s$ | $g_*$ | $g_*$ |
| 3 | $\phi_3=s(s-1)/2$ | $0$ | $c_nB$ |
| 4 | $\phi_4=\sqrt{s}-s$ | $B$ | $0$ |

原报告所列的 $\sqrt{s},1-s,s,s(1-s)$ 和上表张成相同空间，因为 $\sqrt{s}=\phi_4+\phi_2$，$s(1-s)=-2\phi_3$。换成程序使用的基底后，右端点只有第二个基函数取值为 1，其余三个都取零。因此一次壁面求解只需要一组空间未知量。

??? note "源码定位"
    `rb_wall_panels.f90:275–288,311–323` 同时累积四张积分表。`rb_vs_wall.f90:35,162–173` 选择本步使用的列。

### 3.7 从四个时间形函数到壁面线性系统 {#s3.7}

记 $Y$ 为壁面位置，$X$ 为体内目标点。对任一仅依赖 $Y$ 的壁面函数 $v$，定义

<div id="eq-3.9" markdown="1">
$$
\begin{aligned}
\big[R^{(i)}v\big](X)
&:=R_h[\phi_i(\tau/h)v](X)\\
&=-d\int_0^h\!\int_{\partial D}
\partial_{\nu_Y}G_d(X,Y;h-\tau)\,\phi_i(\tau/h)v(Y)\,dS_Y\,d\tau .
\end{aligned}\tag{3.9}
$$
</div>

形函数依赖积分变量，不能移到积分外。把[第 3.6 节](#s3.6)的两种密度分别代入，记 $R_*:=R^{(2)}$，

$$
\begin{aligned}
n=0:\quad
R_h[\widetilde g_0]&=R_h[\phi_2 g_*+\phi_4B]
=R_*g_*+R^{(4)}B,\\
n\ge1:\quad
R_h[\widetilde g_n]&=R_h[\phi_1 g^n+\phi_2g_*+\phi_3 c_n B]\\
&=R^{(1)}g^n+R_*g_*+c_nR^{(3)}B .
\end{aligned}
$$

上式把 $\widetilde g_n$ 作为 $\tau\mapsto\widetilde g_n(\tau/h)$ 送入 $R_h$。定义已知壁面贡献 $W_n$ 和已知涡量 $\omega_{\rm known}$，

$$
W_n=
\begin{cases}
R^{(4)}B,&n=0,\\
R^{(1)}g^n+c_nR^{(3)}B,&n\ge1,
\end{cases}
\qquad
\omega_{\rm known}=\omega_{\rm vol}^{n+1}+W_n .
$$

其中 $\omega_{\rm vol}^{n+1}$ 从本轮已给定的源算出，已含[式（3.4）](#eq-3.4)的修正。代入[式（2.8）](#eq-2.8)，先展开泊松逆，再展开迹算子，最后把已知量移到右边，

<div id="eq-3.10" markdown="1">
$$
\begin{aligned}
\mathcal CK[W_n+R_*g_*]&=-\mathcal CK\omega_{\rm vol}^{n+1},\\
\mathcal C[KW_n+KR_*g_*]&=-\mathcal CK\omega_{\rm vol}^{n+1},\\
\mathcal CKW_n+\mathcal CKR_*g_*&=-\mathcal CK\omega_{\rm vol}^{n+1},\\
\mathcal CKR_*g_*&=-\mathcal CK\omega_{\rm vol}^{n+1}-\mathcal CKW_n\\
&=-\mathcal CK(\omega_{\rm vol}^{n+1}+W_n)=-\mathcal CK\omega_{\rm known}.
\end{aligned}\tag{3.10}
$$
</div>

[式（3.10）](#eq-3.10)的未知量只依赖壁面位置。空间离散后，记 $x$ 为步末密度的正交坐标，$\mathsf E$ 为还原面板节点值的映射。用 $\mathsf E x$ 表示 $g_*$ 在各面板上的节点值，就得到[第 6 章](#ch6)的线性系统。每轮给定源和历史，左侧只对 $g_*$ 做线性运算。解出 $g_*$ 后再合成 $\omega^{n+1}=\omega_{\rm known}+R_*g_*$，用同一次全树泊松求值检查滑移并为速度恢复提供流函数。若需要 Picard 校正，再用新速度更新本轮的源。


#### 只保留步末一个未知函数以后，解是否唯一

这里先固定 $h>0$ 与本轮全部已知项，暂不进行空间离散。[第 2.7 节](#s2.7)已经说明，整段任意历史不能由一次步末约束确定。现在两个候选历史的差只能是 $(\tau/h)v$，其中 $v$ 是两壁上步末值之差。如何判断它能否产生零滑移？

记 $e=Ev$ 为[第 3.5 节](#s3.5)定义的调和延拓，即 $\Delta e=0$、$\gamma e=v$。这里 $E$ 作用在壁面函数上，与离散的正交坐标还原 $\mathsf E$ 区分。设 $r$ 为这个线性增长壁值产生的热响应。则 $r_\tau-d\Delta r=0$，初值为零，$\gamma r=(\tau/h)v$。令 $w_r=r-(\tau/h)e$，则

$$
\begin{aligned}
\gamma w_r&=(\tau/h)v-(\tau/h)v=0,\qquad w_r(0)=0,\\
(\partial_\tau-d\Delta)w_r
&=(\partial_\tau-d\Delta)r-\frac1h e+\frac{\tau}{h}d\Delta e
=-\frac1h e .
\end{aligned}
$$

用齐次边值热半群求 $w_r(h)$，再加回 $e$，并令 $a=h-\tau$，

$$
R_*v=r(h)=e-\frac1h\int_0^h H_d(h-\tau)e\,d\tau
=\left(I-\frac1h\int_0^h H_d(a)\,da\right)e .
$$

利用[第 3.5 节](#s3.5)的 Green 配对公式 $\langle v,\mathcal CKf\rangle_\partial=\langle Ev,f\rangle_D$，有

$$
\langle v,\mathcal CKR_*v\rangle_\partial
=\|e\|_{L^2(D)}^2-\frac1h\int_0^h\langle e,H_d(a)e\rangle_D\,da .
$$

水平周期、两壁齐次 Dirichlet 的负 Laplace 算子最低特征值为 $\pi^2$。对每条竖线用一维 Poincaré 不等式可得下界，取水平常数模态 $\sin(\pi z)$ 就达到此界。因此 $\|H_d(a)e\|_2\le e^{-d\pi^2a}\|e\|_2$。用 Cauchy–Schwarz 后积分，

<div id="eq-3.11" markdown="1">
$$
\begin{aligned}
\langle v,\mathcal CKR_*v\rangle_\partial
&\ge \left(1-\frac1h\int_0^h e^{-d\pi^2a}\,da\right)\|e\|_2^2\\
&=\left(1-\frac{1-e^{-d\pi^2h}}{d\pi^2h}\right)\|e\|_2^2.
\end{aligned}
\tag{3.11}
$$
</div>

当 $x=d\pi^2h>0$ 时，$1-e^{-x}=\int_0^x e^{-y}\,dy< x$，括号严格为正。若两个步末值都解同一方程，则相减得 $\mathcal CKR_*v=0$，由[式（3.11）](#eq-3.11)知 $e=0$，于是 $v=\gamma e=0$。这对具有上述调和延拓和迹的光滑数据证明了**时间离散、空间连续时的唯一性**。

下界中出现的是内部延拓范数 $\|Ev\|_2$，没有给出相对于壁面范数的统一稳定常数，也没有证明任意右端都可达。程序包含源投影、核截断、节点求导和壁面坐标变换，未强制实现上述精确伴随关系。因此还需单独研究离散矩阵，不能从[式（3.11）](#eq-3.11)直接推出其对称性或条件数。

### 3.8 步末未知量为什么没有直接作为下一步历史 {#s3.8}

[式（3.7）](#eq-3.7)和后续步的插值式都给出 $\widetilde g_n(1)=g_*$。连续热双层势满足[第 2 章](#ch2)的边界极限。离散程序存储的却是每个叶盒内八乘八个**内点**上的涡量值。热层很薄时，从这些内点重建的七次多项式在端点的值可以与 $g_*$ 不同。换树也可能改变端点迹。

因此 `rb_vs_solver.f90:145–158` 在接受本步并完成可能的换树和重新闭合后，对每个贴壁叶盒取最终涡量多项式 $Q_b$ 的端点值。若竖直基的端点取值向量为 $t_j$，这一列值为 $Q_b t_j$。拼成两壁节点数组后，`to_dof` 消去各壁常数方向，`from_dof` 再恢复节点值。记这一复合投影为 $\Pi_{\rm wall}$，则

<div id="eq-3.12" markdown="1">
$$
g^{n+1}=\Pi_{\rm wall}\,\gamma_{\rm poly} q_{\omega,\rm accepted}^{n+1}.
\tag{3.12}
$$
</div>

这里 $\gamma_{\rm poly}$ 取所存二维代表场的多项式迹。代表场与零均值涡量相差一个仅依赖 $z$ 的修正，它在每面壁上是常数，恰好被 $\Pi_{\rm wall}$ 去掉。[式（3.12）](#eq-3.12)的结果存入 `hist(:,:,1)`。`hist(:,:,2)` 保存的始终是启动系数 $B$，重网格时两者均转移到新面板。GMRES 的历史亏损另存于 `defect`，不参与这两项时间插值。

???+ note "算法伪代码"

    ```text
    给定本轮体积涡量、壁面左端历史 g^n、启动系数 B
    known ← 体积涡量
    若 n = 0
        known ← known + 第 4 张表作用于 B
    否则
        按式（3.8）计算 c_n
        known ← known + 第 1 张表作用于 g^n + 第 3 张表作用于 c_n B
    b ← −C K known
    用“第 2 张表 → 泊松逆 → 壁面迹”作为线性算子，求解右端为 b 的系统，得到 g_*
    本轮涡量 ← known + 第 2 张表作用于 g_*
    恢复速度，按需继续校正或换树
    本步最终接受后，按式（3.12）提取下一步左端历史
    ```

## 4. 自适应四叉树上的不可压离散 {#ch4}

本章解决两个离散问题。第一，同一高度的叶盒粗细不同，如何准确扣除水平平均涡量，又保留原有叶盒？第二，泊松求解给出逐叶流函数，如何恢复叶内无散、跨叶法向速度连续且固壁无滑移的速度？最后说明这些构造如何进入非线性源项和重网格步骤。

### 4.1 二维叶场、泊松源与两个黑箱的接口 {#s4.1}

记叶盒 $b$ 的中心为 $(x_b,z_b)$，边长为 $h_b$，半宽为 $a_b=h_b/2$。本章的 $h$ 仍表示时间步长，$F$ 专指涡量通道的二维状态量。局部坐标满足 $x=x_b+a_b\xi$、$z=z_b+a_b\eta$。每个方向用 8 个 Chebyshev 根节点 $\xi_i$，记对应基数多项式为 $L_i$。二维叶场的局部表示为

$$
F_b(x,z)=\sum_{i=1}^8\sum_{j=1}^8 F_{ij}^{b} L_i(\xi)L_j(\eta)
\in\mathbb Q_7.
$$

程序保存的第一通道 $F$（`q(:,:,1)`）允许带有水平平均分量。为避免与[第 3 章](#ch3)的壁面密度 $g$ 混淆，下文用 $\chi(z)$ 表示一维涡量修正 `lift`。波动涡量由 $\omega_h=F+\chi$ 表示。第二通道 `q(:,:,2)` 保存 $\theta_h$，平均速度 $\bar u_h$ 单独保存在一维分段上。

热算子接受二维叶场。泊松接口多一道局部投影，因为它使用总次数不超过 7 的源多项式 $\mathbb P_7$。设 $V_P$ 的第 $(p,q)$ 列为 $T_p(\xi_i)T_q(\eta_j)$ 在 64 个节点上的值，$p+q\le7$，故 $V_P$ 有 $1+2+\cdots+8=36$ 列。记一维物理质量矩阵为 $M_{ij}=\int_{-1}^{1} L_i L_j\,d\xi$，二维矩阵为 $W=M\otimes M$。实际积分还乘以 $a_b^2$，它在投影方程两边抵消。代码实际用区间平均权重，所得一维矩阵为这里的 $M/2$，二维矩阵为 $W/4$。共同的因子同样抵消，[第 5 章](#ch5)在面板上沿用平均权重。

把叶值按 $x$ 下标优先排成列向量 $f$。若投影结果为 $V_P c$，正交条件要求对任意系数向量 $y$ 都有

<div id="eq-4.1" markdown="1">
$$
\begin{aligned}
(V_P y)^\top W(f-V_P c)&=0,\\
y^\top(V_P^\top W f-V_P^\top W V_P c)&=0,\\
(V_P^\top W V_P)c&=V_P^\top W f,\\
\Pi_7 f=V_P c&=V_P(V_P^\top W V_P)^{-1}V_P^\top W f .
\end{aligned}
\tag{4.1}
$$
</div>

这里 $V_P$ 满列秩，$W$ 正定。程序用 25 点 Clenshaw–Curtis 积分构造 $M/2$，足以积分次数至多 14 的 $L_iL_j$。`p7_map` 是[式（4.1）](#eq-4.1)的 $64\times64$ 矩阵，故黑箱仍接收 64 个节点值。

**这个投影保留了什么？** 取 $y$ 对应的检验函数为任意 $p(z)\in\mathbb P_7$。定义 $e(z)=\int_{x_b-a_b}^{x_b+a_b}(F_b-\Pi_7 F_b)\,dx$，则正交性给出 $\int_{z_b-a_b}^{z_b+a_b}e(z)p(z)\,dz=0$。因 $e$ 本身次数也至多为 7，令 $p=e$ 即得 $\int e^2\,dz=0$，故 $e\equiv0$。这说明 **投影前后逐叶的水平积分多项式相同**。因此下文从 $F$ 计算的一维修正与传给泊松求解器的源相容。这里的结论针对输入多项式，求解器的势值仍有数值误差。

实现见 `rb_vs_cheb.f90:69–103`、`rb_vs_wall.f90:282–310`。

### 4.2 为什么不能把零均值修正写回每个粗叶 {#s4.2}

考虑一个宽度为 $1/2$ 的粗叶，与其右侧若干细叶覆盖相同的竖直区间 $J$。设粗叶场为 0，细叶场在 $J$ 下半段为 0、上半段为 2。则水平平均 $M(z)$ 在下、上半段分别为 0 和 1。理想投影 $F-M$ 在粗叶上要分别取 0 和 $-1$。任何单个七次多项式都无法在半个开区间恒为 0、又在另半个开区间恒为 $-1$。

若用粗叶的 8 个节点把 $M$ 插值成 $I_JM$，而细叶精确保留 $M$，水平积分后剩下

$$
M(z)-\tfrac12 I_JM(z)-\tfrac12 M(z)
=\tfrac12\big[M(z)-I_JM(z)\big].
$$

这个残差会在第二次投影时再次被扣除。即使把例子中的阶跃改为连续的分段折线，只要它不属于粗叶上的单一七次空间，同一问题仍然存在。

### 4.3 一维诱导分段与水平积分 {#s4.3}

把全体叶盒的竖直端点去重排序为 $0=e_0< e_1<\cdots< e_S=1$。实际代码先在最深层标记整数行号，再换回物理坐标。只需标记 0 及所有叶盒上端点，因为每个内部下端点也是相邻叶盒的上端点。每段 $I_k=[e_{k-1},e_k]$ 独立保存 8 个值，内部公共端点求值时取上侧分段。积分不受单点取值影响。

对给定叶盒，把 $x$ 积掉后，在该叶第 $j$ 个竖直节点得到

$$
\begin{aligned}
r_j^b
&=\int_{x_b-a_b}^{x_b+a_b}F_b(x,z_b+a_b\xi_j)\,dx\\
&=a_b\int_{-1}^{1}\sum_i F_{ij}^bL_i(\xi)\,d\xi
=a_b\sum_i w_iF_{ij}^b,\qquad
w_i=\int_{-1}^1 L_i(\xi)\,d\xi .
\end{aligned}
$$

$w_i$ 是 8 点 Fejér 权重，$\sum_i w_i=2$。对该叶覆盖的每个 $I_k$，记其中点为 $c_k$、长度为 $d_k$。段上第 $r$ 个节点的物理高度与原叶参考高度分别为

$$
z_{kr}=c_k+\tfrac12 d_k\xi_r,\qquad
\eta_{kr}^{b}=\frac{z_{kr}-z_b}{a_b}
=\frac{2(c_k-z_b)+d_k\xi_r}{h_b}.
$$

因此水平积分在该段的贡献为 $\sum_j L_j(\eta_{kr}^b)r_j^b$。对所有覆盖 $I_k$ 的叶求和即得

<div id="eq-4.2" markdown="1">
$$
(\mathcal M_{x,h} F)_{kr}
=\sum_{b\,:\,I_k\subseteq[z_b-a_b,z_b+a_b]}
\sum_{j=1}^8 L_j(\eta_{kr}^b)r_j^b.
\tag{4.2}
$$
</div>

每项关于 $z$ 的次数不超过 7。限制到子段仍为七次以内多项式，故该步骤在精确算术下无插值损失。新增加的只有一维分段和相应的限制求和。

实现见 `rb_profiles.f90:24–103`。

### 4.4 配对投影的幂等性与推进时机 {#s4.4}

把 $(F,\chi)$ 解释为 $F(x,z)+\chi(z)$。由于水平周期长为 1，$\mathcal M_{x,h}\chi=\chi$。从配对中扣除水平平均时，保持 $F$ 不变，只更新 $\chi$。记更新前的残差为 $r$，则

$$
\begin{aligned}
r&=\mathcal M_{x,h}F+\chi,\\
\chi_{\rm new}&=\chi-r
=\chi-(\mathcal M_{x,h}F+\chi)=-\mathcal M_{x,h}F,\\
\mathcal M_{x,h}(F+\chi_{\rm new})
&=\mathcal M_{x,h}F-\mathcal M_{x,h}F=0.
\end{aligned}
$$

再次调用时 $r=0$，故 $\mathcal Q_{x,h}^2=\mathcal Q_{x,h}$。在浮点运算中，`certify_state` 对同一 $F$ 和修正的副本再投影一次，统计两次修正之差。该值检验幂等性，不能单独代表涡量场的物理误差。

**为什么热推进可以只传 $F$？** 对任意只依赖 $z$ 的函数 $v$，周期通道的热传播 $H_{\mathrm{Pr}}(a)v$ 仍与 $x$ 无关。因此 $\mathcal Q_x H_{\mathrm{Pr}}(a)v=0$。令 $v=\mathcal M_x F$ 可得

$$
\begin{aligned}
\mathcal Q_x H_{\mathrm{Pr}}(a)\mathcal Q_x F
&=\mathcal Q_x H_{\mathrm{Pr}}(a)(F-\mathcal M_xF)\\
&=\mathcal Q_x H_{\mathrm{Pr}}(a)F.
\end{aligned}
$$

同样的计算适用于源项的每个时间积分节点。程序在热推进中保留原始二维代表，壁面系统逐壁去掉常数方向，接受涡量后由 `recover` 重新建立修正。此处推导说明连续算子为什么允许延后投影。在非均匀树上，离散热传播是否与投影严格交换，不能由配对投影的幂等性推出。

实现见 `rb_vs_solver.f90:90–96,120–127,218–227`、`rb_profiles.f90:105–117`、`rb_invariants.f90:21–23`。

### 4.5 把一维涡量修正与平均流加回流函数 {#s4.5}

记二维泊松求值为 $\psi_{2D}=K_hF$，其中 $K_h$ 包含[式（4.1）](#eq-4.1)的投影。对一维修正 $\chi$，只需解 $-b''=\chi$，$b(0)=b(1)=0$。先给两次原函数都取零初值，

$$
J_1(z)=-\int_0^z \chi(y)\,dy,\qquad
J_2(z)=\int_0^z J_1(y)\,dy .
$$

此时 $J_2''=-\chi$、$J_2(0)=0$，但 $J_2(1)$ 未必为零。加上不改变二阶导数的线性项 $az$，由 $J_2(1)+a=0$ 得 $a=-J_2(1)$。于是

$$
b(z)=J_2(z)-zJ_2(1),\qquad b'(z)=J_1(z)-J_2(1).
$$

再并入平均流，定义

<div id="eq-4.3" markdown="1">
$$
\begin{aligned}
U_L(z)&=J_1(z)-J_2(1)+\bar u_h(z),\\
L(z)&=\int_0^z U_L(y)\,dy
=b(z)+\int_0^z\bar u_h(y)\,dy,\\
\Psi(x,z)&=\psi_{2D}(x,z)+L(z).
\end{aligned}
\tag{4.3}
$$
</div>

因此 $\partial_z\Psi=\partial_z\psi_{2D}+b'+\bar u_h$，而 $-\partial_x\Psi=-\partial_x\psi_{2D}$。总流函数应取的两个固壁常数是

$$
\Psi(x,0)=0,\qquad \Psi(x,1)=L(1)=\int_0^1\bar u_h(z)\,dz.
$$

后一个常数等于通道体积流量。**上下壁同时取零的是波动流函数。** 若把总流函数两壁都置零，就额外强加了零净流量。

每段对 $T_j$ 积分时乘以坐标因子 $d_k/2$。常数和一次项的原函数分别取 $T_1$ 和 $T_2/4$，对 $j\ge2$ 使用 $T_{j+1}/[2(j+1)]-T_{j-1}/[2(j-1)]$。若上段终值为 $v$，本段原函数的常数系数取 $v-\sum_{j\ge1}(-1)^j b_j$，因为 $T_j(-1)=(-1)^j$。本段右端值为 $\sum_{j\ge0}b_j$，传给下一段。七次源的两次积分依次需要 9、10 个系数。`stream_lift` 第一遍得到 $J_2(1)$，第二遍积分 $U_L$。这一步保留段内的高次项，下一步嵌入叶盒 $\mathbb Q_7$ 时才重新插值。

实现见 `rb_profiles.f90:208–251`、`rb_compatible.f90:32–62`。

### 4.6 局部旋度无散，为什么仍要拼接流函数 {#s4.6}

取公共边上固定的单位法向 $\boldsymbol n=(n_x,n_z)$ 和切向 $\boldsymbol t=(-n_z,n_x)$，两侧都用同一方向。对于 $\boldsymbol u=(\Psi_z,-\Psi_x)$，

$$
\begin{aligned}
\boldsymbol u\cdot\boldsymbol n
&=n_x\Psi_z-n_z\Psi_x=\partial_{\boldsymbol t}\Psi,\\
\boldsymbol u\cdot\boldsymbol t
&=-n_z\Psi_z-n_x\Psi_x=-\partial_{\boldsymbol n}\Psi .
\end{aligned}
$$

若两侧只在各自内部从同一多项式求旋度，固然各自无散，但公共边上的两条流函数迹可能相差一个随切向坐标变化的函数。其切向导数正是法向速度的跳跃，分叶积分质量方程时会留下未抵消的界面通量。要使法向速度连续，共享流函数迹已经足够。程序还共享法向导数迹，从而也控制切向速度。

### 4.7 如何把 64 个局部数据拼成分片连续可微流函数 {#s4.7}

#### 一维插值与二维自由度

在单方向上定义六个取值点

$$
(y_1,\ldots,y_6)
=(-1,1,-\cos(\pi/5),-\cos(2\pi/5),\cos(2\pi/5),\cos(\pi/5)).
$$

对七次以内多项式 $p$ 取

$$
\mathcal Dp=
\big(p(y_1),\ldots,p(y_6),p'(-1),p'(1)\big)^\top .
$$

若八项全为零，则端点各至少是二重根，另有四个内部根，计重至少八个，故 $p\equiv0$。设 $A$ 的第 $k+1$ 列为 $\mathcal D T_k$，$0\le k\le7$。上述唯一性保证 $A$ 可逆。令 $\boldsymbol T(y)=(T_0(y),\ldots,T_7(y))$，定义行向量

$$
V(y)=\boldsymbol T(y)A^{-1},\qquad
V'(y)=\boldsymbol T'(y)A^{-1}.
$$

则 $p(y)=V(y)\mathcal Dp$。两个方向做张量积，叶盒数据矩阵 $D_b=\mathcal D_\xi\mathcal D_\eta\Psi$ 含有

- 四个角点各自的 $\Psi,a_b\Psi_x,a_b\Psi_z,a_b^2\Psi_{xz}$，共 16 项。
- 四条边各四个内部点的函数值和沿法向坐标轴的参考导数，共 32 项。
- $4\times4$ 个内部函数值，共 16 项。

这里的导数都沿坐标递增方向。代码直接保存点值与端点导数。由 `psi` 的 8 个根节点构造这些数据时，先对两个方向分别应用取值与端点微分矩阵，再在六个竖直取值高度加上[式（4.3）](#eq-4.3)的 $L(z)$，在上下端点的竖直导数项加 $a_bU_L(z)$。由于 $L$ 与 $x$ 无关，所有含 $x$ 导数的项不变。固壁上的函数值统一设为相应的壁常数，竖直导数、水平导数和混合导数设为零。

#### 共形边与角点由哪一侧提供

同层竖边的四个内部值及水平导数取右叶的左边数据，横边对应地取上叶的下边数据。角点按水平周期回绕后，用 `tree_leaf_at` 确定唯一提供者。若提供叶和目标叶的半宽为 $a_c,a_b$，由 $\Psi_\xi=a_b\Psi_x$ 可知，提供叶的参考一阶导数应乘 $a_b/a_c$，混合导数乘 $(a_b/a_c)^2$。悬挂点的数据随后由粗边限制覆盖。原报告所写的“算术平均”与这里的单侧取值不同，二者可能得到不同的公共迹。

#### 2:1 悬挂边的两次尺度换算

先处理粗叶，再处理细叶。设粗边切向坐标为 $\lambda$，细边的为 $r$，二者均在 $[-1,1]$。细边位于粗边前半段时 $\lambda=(r-1)/2$，后半段时 $\lambda=(r+1)/2$。统一写成 $\lambda=(r+\epsilon)/2$，其中 $\epsilon=\pm1$。粗边迹为 $p(\lambda)$，则

$$
q(r)=p\left(\frac{r+\epsilon}{2}\right),\qquad
q'(r)=\frac12 p'\left(\frac{r+\epsilon}{2}\right).
$$

把六个取值行 $V((y_i+\epsilon)/2)$ 与两个导数行 $\tfrac12V'((\pm1+\epsilon)/2)$ 叠成 $8\times8$ 矩阵 $H_\epsilon$，就有 $\mathcal D q=H_\epsilon\mathcal D p$。这一步中的 $1/2$ 来自**切向**链式法则。

再取沿固定坐标轴的物理法向导数 $p_N$。粗边保存 $a_c p_N$，细边要保存 $a_f p_N$，且 $a_f=a_c/2$。令 $d_c,d_f$ 为两边函数值迹对应的八项数据，$n_c,n_f$ 为参考法向导数迹对应的八项数据，则

<div id="eq-4.4" markdown="1">
$$
d_f=H_\epsilon d_c,\qquad
n_f=\frac{a_f}{a_c}H_\epsilon n_c
=\tfrac12 H_\epsilon n_c.
\tag{4.4}
$$
</div>

外面的 $1/2$ 来自**法向**参考尺度。对混合导数两次换算相乘，得到 $1/4$。两侧物理导数一致，使用同向坐标导数时无需再翻转符号。

实现见 `rb_compatible.f90:16–99`、`rb_compatible.f90:102–169`。

<figure id="edge" class="tree-vs-figure">
<figcaption><b>图 4.1</b>　同一条粗边的两个半段</figcaption>
<div class="tree-vs-graphic">
<svg viewBox="0 0 782 274" role="img" aria-label="粗边沿切向分成上下两个半区间，限制函数时切向链式法则与法向尺度各贡献二分之一">
<rect x="32" y="18" width="232" height="232" fill="#e8f2ef" stroke="#7d9c97"/><rect x="264" y="18" width="116" height="116" fill="#fbf0e3" stroke="#ad8f72"/><rect x="264" y="134" width="116" height="116" fill="#fff7ed" stroke="#ad8f72"/>
<path d="M264 18V250" stroke="#17685e" stroke-width="4"/><g fill="#17685e"><circle cx="264" cy="18" r="5"/><circle cx="264" cy="250" r="5"/></g><circle cx="264" cy="134" r="6" fill="#c4622b" stroke="white" stroke-width="2"/>
<g font-size="17" text-anchor="middle"><text x="130" y="129">粗叶</text><text x="130" y="155">边长 2a</text><text x="322" y="82">上半边</text><text x="322" y="198">下半边</text></g>
<g text-anchor="end" font-size="15"><text x="248" y="38">λ = 1</text><text x="248" y="139">0</text><text x="248" y="242">−1</text></g>
<g font-size="17"><text x="430" y="53" font-weight="600">切向坐标映射</text><text x="430" y="86">上半边　λ = (r + 1) / 2</text><text x="430" y="115">下半边　λ = (r − 1) / 2</text><path stroke="#c8d4d2" d="M430 139H748"/><text x="430" y="171" font-weight="600">法向导数换算</text><text x="430" y="203">细叶的参考半宽为粗叶的一半</text><text x="430" y="232">混合导数的系数为 ½ × ½ = ¼</text></g>
</svg>
</div>

<p>橙色点是悬挂点。两片细叶从同一个粗边多项式读取这个点的值与导数。</p>
</figure>

### 4.8 从拼接后的流函数恢复速度 {#s4.8}

记共享边与角点处理后的数据仍为 $D_b$。局部插值及速度为

<div id="eq-4.5" markdown="1">
$$
\begin{aligned}
\widetilde\Psi_b(\xi,\eta)&=V(\xi)D_bV(\eta)^\top,\\
u_b(\xi,\eta)&=a_b^{-1} V(\xi)D_bV'(\eta)^\top,\\
w_b(\xi,\eta)&=-a_b^{-1} V'(\xi)D_bV(\eta)^\top.
\end{aligned}
\tag{4.5}
$$
</div>

程序在求导前从 $6\times6$ 个函数值中统一减去左下角值。该操作相当于减去局部常数，不改变任何导数。用于跨叶传递的矩阵在减常数之前已保存。

**叶内无散。** 对[式（4.5）](#eq-4.5)求导，

$$
\partial_xu_b+\partial_zw_b
=a_b^{-2}V'(\xi)D_bV'(\eta)^\top
-a_b^{-2}V'(\xi)D_bV'(\eta)^\top=0.
$$

**跨叶连续。** 两侧的限制迹和物理法向导数迹均为七次以内多项式。共形边直接共享八项数据，悬挂边由[式（4.4）](#eq-4.4)共享限制后的八项数据。一维插值的唯一性保证每对迹在整条公共边上相同。由[第 4.6 节](#s4.6)的关系，两侧速度的法向分量和切向分量均相同。固壁上流函数沿切向为常数且法向导数为零，故两分量都为零。

???+ note "算法伪代码"

    ```text
    输入当前二维涡量代表 F、闭合返回的二维泊松势、平均流
    按式（4.2）计算 χ，按式（4.3）计算 L 和 U_L
    逐叶将泊松势从根节点变换到 8 × 8 个 Hermite 数据
    逐叶加入 L 和 U_L，并设置两壁的流函数值与导数
    按层从粗到细，对每个活动叶
        从同层右邻和上邻同步公共边内部数据
        从周期归属叶取四角数据，按半宽比换算导数
        若有更粗邻叶，按式（4.4）覆盖对应半边数据
        保存此叶共享后的数据，供更细邻叶使用
        在工作副本中扣除左下角常数，按式（4.5）求速度
    ```

**两个检验不能混用。** 上述性质对重构后的多项式成立，并不保证 $-\Delta\widetilde\Psi_b$ 逐点等于原始泊松源。[第 6 章](#ch6)的无滑移残差直接取自重构前的泊松势，能检验壁面密度求解。重构后的固壁速度已经由插值条件约束，仅检查它会漏掉闭合误差。

`rb_invariants.f90:21–76` 从速度多项式另算叶内散度、固壁速度和悬挂边法向跳跃。对悬挂边，把粗侧速度限制到同一半边，求出差值的 Chebyshev 系数 $d_j$。因 $|T_j|\le1$，$\|\sum_jd_jT_j\|_\infty\le\sum_j|d_j|$，从而检验涵盖整条半边。该项统计只遍历粗细界面，未把同层边或切向跳跃计入其中。

### 4.9 三通道的非线性源如何落到叶盒上 {#s4.9}

#### 为什么代码求总涡量的一阶导数

[第 1 章](#ch1)的守恒形式为 $\partial_z D_u-\partial_x D_w$。利用不可压条件，有 $D_u=u u_x+w u_z$、$D_w=u w_x+w w_z$。展开后把二阶导数项和一阶乘积项分开，

$$
\begin{aligned}
\partial_zD_u-\partial_xD_w
&=u(u_{xz}-w_{xx})+w(u_{zz}-w_{zx})\\
&\quad+u_z u_x+w_z u_z-u_x w_x-w_xw_z\\
&=-u\partial_x\zeta-w\partial_z\zeta
 +(u_x+w_z)(u_z-w_x)\\
&=-u\partial_x\zeta-w\partial_z\zeta.
\end{aligned}
$$

程序使用最后一行。由 $\zeta=\omega-\bar u'$ 和 $\omega_h=F+\chi$，总涡量的离散代表是 $F+\chi-\bar u_h'$。于是非线性源的二维代表取为

<div id="eq-4.6" markdown="1">
$$
S_{F,\mathrm{adv}}
=-u_h\partial_x F-w_h\big(\partial_z F+\chi'-\bar u_h''\big).
\tag{4.6}
$$
</div>

遗漏 $\chi'$ 或 $\bar u_h''$ 都会改变涡量平流。代码在每个过采样高度找到对应分段，对分段多项式求导。浮力项另由 `add_torque` 加入，故可用[第 3 章](#ch3)的中间温度。[式（4.6）](#eq-4.6)与守恒形式在连续层面等价。离散时速度经过拼接，程序使用推进得到的总涡量，直接对拼接速度再取旋度通常给出不同的离散场。

#### 求导、截断和固壁迹修正的顺序

记 $E$ 为从 8 根节点向 16 根节点的延拓矩阵，$P$ 为对 16 个值作 Chebyshev 变换、保留次数 0 至 7、再在 8 个根节点上求值的矩阵。原叶数组 $A$ 的延拓是 $EAE^\top$，过采样数组 $Z$ 的回投是 $PZP^\top$。温度源在过采样网格上按

$$
S_{\theta,16}
=w_{16}-a_b^{-1}\big[
D_{16}(u_{16}\odot\theta_{16})
+(w_{16}\odot\theta_{16})D_{16}^{\top}\big]
$$

计算。$D_{16}$ 是参考区间微分矩阵，$\odot$ 表示逐点乘法。两个七次多项式的积每方向至多 14 次，16 个节点可完整表示。先求导再截断有实际区别，例如 $T_8'$ 中包含 $T_7$，若先截去 $T_8$ 就会漏掉其导数中的低阶项。对[式（4.6）](#eq-4.6)，若一叶跨越多个一维分段，$\chi'$ 与 $\bar u_h''$ 在整叶上通常不是单一多项式，此时不能用上述次数论证保证没有混叠。

回投后，底壁或顶壁上的数值迹可能偏离零。记 $\lambda=-1$ 表示底壁、$\lambda=1$ 表示顶壁。若回投多项式在该端的迹为 $r_\lambda(\xi)$，程序做

$$
v_{\rm new}(\xi,\eta)=v(\xi,\eta)
-r_\lambda(\xi)\frac{T_6(\eta)+\lambda T_7(\eta)}2.
$$

因为 $T_6(\pm1)=1$ 且 $T_7(\pm1)=\pm1$，修正因子在本端为 1、对端为 0。该操作只修改最高两个竖向系数，用于零迹的温度和体积源等量。壁面闭合后的涡量状态需要保留非零边值，不能对它使用此修正。

#### 平均剪切流源中的系数 −2

设 $\widehat w_i$ 为归一化到和为 1 的 16 点物理积分权重。固定竖直节点，第 $b$ 叶的 $uw$ 水平积分为 $h_b\sum_i\widehat w_i u_iw_i$。从参考导数换到物理导数还要乘 $1/a_b=2/h_b$，因此

$$
-\partial_z\int_{x_b-a_b}^{x_b+a_b}u_hw_h\,dx
\ \longrightarrow\
-\frac{2}{h_b}D_{16}
 \left(h_b\sum_i\widehat w_i u_iw_i\right)
=-2D_{16}\sum_i\widehat w_i u_iw_i .
$$

程序乘 $P$ 截断这一向量，再用[式（4.2）](#eq-4.2)中的限制步骤累加到全局一维分段。平均流及其源在两端用 $(1\mp\eta)/2$ 去掉对应端点残差。

#### 平均流的两张热传播矩阵

设目标节点高度为 $z_i$，令 $q_\sigma(y)=\exp[-(y/\sigma)^2]/(\sqrt\pi\,\sigma)$。滞后 $\lambda=h,h/3$ 分别对应 $\sigma=\sqrt{4\,\mathrm{Pr}\,\lambda}$。在第 $k$ 段上把待传播函数展开为 $\sum_r v_{kr} L_r(2(y-c_k)/d_k)$。将此式代入一维 Dirichlet 热积分，并交换求和与积分，每个 $v_{kr}$ 的系数就是

$$
\begin{aligned}
G_{\lambda;i,kr}=\sum_{\ell=-L_0}^{L_0}\int_{I_k}
&\big[q_\sigma(z_i+2\ell-y)-q_\sigma(-z_i+2\ell-y)\big]\\
&\quad\cdot L_r\left(\frac{2(y-c_k)}{d_k}\right)\,dy .
\end{aligned}
$$

两项分别对应源及其在零壁的奇反射，周期延拓长度为 2。程序取 $L_0=\lfloor(2+6.8\sigma)/2\rfloor$，用[第 5 章](#ch5)的 `gauss_row` 求各段积分。每张矩阵大小为 $8S\times8S$，固定分段时重复使用。把两张矩阵分别作用于 $\bar u_h^n+h S_{\bar u}^n/4$、$3h S_{\bar u}^{n+2/3}/4$ 并相加，最后修正两壁速度为零。这里的稠密矩阵只沿 $z$ 方向构造。

实现见 `rb_profiles.f90:152–206`、`rb_vs_transport.f90:38–88`、`rb_vs_cheb.f90:30–68,105–128`、`rb_vs_solver.f90:208–244`。

### 4.10 换树时转移哪些量，哪些量必须重算 {#s4.10}

#### 触发判据

第 $k$ 个已接受时间步从 1 开始计数。程序在 $k=1,5,9,\ldots$ 且 $k$ 未到末步、初温依赖水平位置时检查网格。对每个通道 $j$ 分别取二维代表场的全局节点峰值 $A_j$，以机器最小正规正数作下限。设 $c_{pq}^{(r)}$ 是当前叶数据在 $r$ 点网格上的 Chebyshev 系数，$r=16$ 时先由当前 8 点多项式延拓。指标为

$$
\begin{aligned}
e_b&=\max\left\{
\sum_{p+q\ge8}|c_{pq}^{(16)}|,\
0.02\sum_{p+q\ge6}|c_{pq}^{(8)}|
\right\},\\
\delta_b&=\max_{i,j}|(S_{16}-E S_8 E^\top)_{ij}| .
\end{aligned}
$$

$S_8$ 是已截断并修正壁面迹的非线性源，$\delta_b$ 衡量丢失部分。若任一通道 $\max(e_b,h\delta_b)>\mathrm{tol}_{\rm tree}A_j$ 就标记细化。两项都具有状态量的量纲。由同一父盒产生的四个叶都未标记细化且满足最小层约束时，尝试合并。两个通道各自的父盒指标和回代误差均不超过 $0.035\,\mathrm{tol}_{\rm tree} A_j$ 才允许合并，之后恢复 2:1 平衡。这里的 0.02、0.035 是实现参数。

#### 合并是否严格保持物理积分矩

细化时，父盒七次多项式精确限制到子盒。同一位置且层级不变的叶直接复制。合并时，`project_children` 在父盒的 $16\times16$ 个根节点上分别读取四个子叶多项式，拼成 $Z$。例如父盒左半段的参考坐标 $\xi$ 对应子叶坐标 $2\xi+1$，右半段对应 $2\xi-1$。接着计算

$$
A_{\rm parent}=PZP^\top,\qquad
\mathrm{loss}=\max_{i,j}|(E A_{\rm parent}E^\top-Z)_{ij}|.
$$

这里 $P$ 是[第 4.9 节](#s4.9)的模态截断。**合并保留了采样后低阶 Chebyshev 系数，不能据此断言物理积分矩严格守恒。** [式（4.1）](#eq-4.1)的质量投影应用于泊松源接口，合并时没有调用它。

一个直接的检验是取父盒参考场 $f(\xi,\eta)=|\xi|$。子盒上它分别是线性函数，真实物理平均为 $\tfrac12\int_{-1}^1|\xi|\,d\xi=1/2$。令 $\alpha_i=(i-1/2)\pi/16$，对 16 根节点样本作变换，常数系数为 $c_0=\sum_i|\cos\alpha_i|/16$，偶数阶系数为 $c_k=\sum_i|\cos\alpha_i|\cos(k\alpha_i)/8$。奇数阶系数为零。用 $\tfrac12\int_{-1}^1 T_k\,d\xi=1/(1-k^2)$（偶数 $k$）得到截断后的平均

$$
c_0-\frac{c_2}{3}-\frac{c_4}{15}-\frac{c_6}{35}
\simeq0.5014057958.
$$

这个反例针对合并算子本身。实际判据会拒绝损失过大的合并，但给场加上常数并按任意小因子缩放折线部分即可使误差低于阈值，积分差则随缩放因子变小。应分别报告近似误差和守恒收支残差。

#### 为什么换树后必须再次闭合

用 $o,p$ 分别标记旧树和新树。设 $T$ 为旧树到新树的场转移，$P_w$ 为两组壁面坐标之间的转移。沿用[第 6 章](#ch6)的离散记号，旧树闭合方程为 $C_oK_o(F_{\rm known,o}+R_{*,o}x_o)=0$，其中 $x_o$ 为步末壁面密度的自由度向量。新树上的迹、源投影、热层响应和壁面坐标都已改变。一般没有 $C_pK_pT=P_w C_oK_o$ 这样的交换关系，也没有 $TR_{*,o}=R_{*,p}P_w$。即使旧树残差为零，直接转移旧树的完整涡量也无法据此推出新树残差为零。

实际转移的是**本步体积涡量**。在新面板上重新计算历史热层与本步未知热层，避免把旧热层算两遍。平均速度与一维源历史在新分段节点上重新求值。若发生区间合并，这种重采样也有截断误差。

[第 7 章](#ch7)给出换树伪代码。重新闭合后还须重新计算速度和源，最后才从接受的涡量多项式提取下一步壁面历史。

网格判据与转移见 `rb_vs_mesh.f90:24–36,144–247`、`moi_fgt_forced/vendor/moi_fgt/moi_cheb.f90:74–85`。换树顺序见 `rb_vs_solver.f90:145–158,270–315,358–373` 与 `rb_vs_wall.f90:48–83`。

## 5. 壁面热双层势的离散与快速求值 {#ch5}

本章要把一条壁面多项式变成近壁叶盒的节点涡量。先确定一维未知量的坐标，再把[式（2.5）](#eq-2.5)中的时空积分化为可复用的 $64\times8$ 矩阵。关键在于怎样计算离壁极近的节点，以及八个不同高度为何能共用一套水平积分。

### 5.1 每面板八个值，为什么总数还要减二 {#s5.1}

取所有与下壁相接的活动叶，在该壁上按中心横坐标排序；对上壁重复，按下壁在前的顺序连接。面板 $\alpha$ 的中心和宽度为 $x_\alpha,w_\alpha$，参考坐标 $\xi=2(y-x_\alpha)/w_\alpha$。以八个第一类 Chebyshev 根上的基数多项式 $l_i$ 表示

$$
g_\alpha(y)=\sum_{i=1}^8 g_{\alpha i}l_i(\xi),\qquad
l_i(\xi_k)=\delta_{ik}.
$$

上下壁各自覆盖长度 1。若共有 $N_b,N_t$ 块面板，原始向量长度为 $8(N_b+N_t)$。[式（1.4）](#eq-1.4)要求每个高度的水平平均涡量为零。连续解可取边界迹时，在两壁分别取极限便得到 $\int_0^1 g_j(y)\,dy=0$。两条约束作用在互不重叠的坐标上，故剩余维数

<div id="eq-5.1" markdown="1">
$$
m=8(N_b+N_t)-2.
\tag{5.1}
$$
</div>

这是**波动变量的定义**带来的约束。对一般常数源 $f=1$，$Kf=z(1-z)/2$，$\mathcal CKf=(1/2,1/2)^\top$。可见常数并不天然属于未投影的 $\mathcal CK$ 零空间。程序在表示密度、读取滑移时都去掉每壁的平均方向。平均运动由一维通道负责。

### 5.2 为什么先做质量正交化再删除方向 {#s5.2}

两个节点列向量 $v,w$ 的普通点积不等于面板函数的物理内积。定义

$$
M_{ik}=\frac12\int_{-1}^1l_i(\xi)l_k(\xi)\,d\xi,\qquad
\int_{\alpha}v(y)w(y)\,dy=w_\alpha v^\top M w .
$$

被积多项式至多 14 次，故用 15 个 Clenshaw–Curtis 点精确计算 $M$。`cc_weights` 返回区间平均权重，和为 1，已经包含 $1/2$。作 $M=L L^\top$，令 $U=L^\top$，则 $B_\alpha=\sqrt{w_\alpha}U$ 满足 $(B_\alpha v)^\top(B_\alpha w)=w_\alpha v^\top M w$。令 $B$ 为这些块的直和。

在一面墙上把每个节点都填 1 得 $\boldsymbol 1$，其质量坐标 $c=B\boldsymbol1$ 的范数平方就是整面墙的长度 1。对任意节点值 $v$，$c^\top Bv$ 正是该壁积分。取 $e_1$ 为第一坐标向量，$q=c+e_1$，

$$
J=I-\frac{2qq^\top}{q^\top q},\qquad
Jc=c-\frac{2(1+c_1)}{2(1+c_1)}(c+e_1)=-e_1 .
$$

故 $JBv$ 首项为 $-c^\top Bv$。上下壁分别反射，以 $J$ 统记两个反射的直和。令 $D_0$ 删除两壁各自的首项，$D_0^\top$ 在相应位置补零。于是

<div id="eq-5.2" markdown="1">
$$
\mathsf T=D_0JB,\qquad \mathsf E=B^{-1}JD_0^\top,\qquad
\mathsf T\mathsf E=I_m .
\tag{5.2}
$$
</div>

`to_dof` 实现 $\mathsf T$，`from_dof` 实现 $\mathsf E$。反向组合 $\mathsf E\mathsf T$ 是在物理质量内积下逐壁减均值的投影。质量坐标中的欧氏范数可直接用于衡量面板多项式的 $L^2$ 范数。

### 5.3 流函数节点值如何变为壁面迹 {#s5.3}

对贴壁叶 $\alpha$，令 $\Psi_{ik}$ 为横向第 $i$、竖向第 $k$ 个根节点的流函数。下壁取 $\epsilon_0=-1$，上壁取 $\epsilon_1=1$，$d_{kj}=l'_k(\epsilon_j)$。从参考坐标转到物理坐标需乘 $2/w_\alpha$，内法向导数还需乘 $-\epsilon_j$。程序计算

<div id="eq-5.3" markdown="1">
$$
v_{\alpha i}=-\epsilon_j\frac{2}{w_\alpha}
\sum_{k=1}^8(\Psi_{ik}-\Psi_{11})d_{kj},\qquad C_h\Psi=\mathsf T v .
\tag{5.3}
$$
</div>

减去 $\Psi_{11}$ 不改变多项式导数，因为 $\sum_k l_k=1$，故 $\sum_kd_{kj}=0$。这样可减少大常数背景对求导的舍入影响。这里的 $C_h$ 测量原始泊松结果的投影迹，尚未进入[第 4 章](#ch4)的速度拼接。

??? note "源码定位"
    `rb_wall_panels.f90:35–104` 建立面板和质量坐标，`rb_wall_panels.f90:106–151` 实现反射与坐标转换，`rb_wall_panels.f90:174–187` 读取迹。

### 5.4 从周期核到短时局部面板核 {#s5.4}

记 $\lambda=h-\tau$ 为热传播滞后，$\rho=\sqrt{4d\lambda}$，$\sigma=\sqrt{4dh}$，因此 $0<\rho\le\sigma$。令 $\delta$ 表示到当前源壁的法向距离。由[式（2.6）](#eq-2.6)，对某一水平周期像、竖直最近像，核为

<div id="eq-5.4" markdown="1">
$$
\underbrace{\frac{e^{-(x-y)^2/\rho^2}}{\sqrt\pi\,\rho}}_{\text{水平}}
\ \underbrace{\frac{\delta\, e^{-\delta^2/\rho^2}}{\lambda\sqrt\pi\,\rho}}_{\text{法向}} .
\tag{5.4}
$$
</div>

距离超过 $6.8\sigma$ 时，指数因子至多为 $e^{-6.8^2}\approx8.3\times10^{-21}$。对水平常数密度，法向因子在 $[0,h]$ 上的积分正好是 $\operatorname{erfc}(\delta/\sigma)$。因此对有界密度，单壁最近像在该目标点的贡献至多是 $\|g\|_\infty\operatorname{erfc}(\delta/\sigma)$。这给出法向尾部控制，不能把一个指数因子直接当作整个求解器的相对误差。

程序要求 $6.8\sigma<1$，否则 `setup_links` 报错。此时竖直非最近像距离至少为 1，可以按上述精度截去。横向保留可能相交的 $-1,0,1$ 三个周期像；每面墙单独判断，厚度相交时两壁都贡献。树越粗，按盒筛选越可能保留实际只含少量近壁节点的盒，故还需逐节点截断。

<figure id="layer" class="tree-vs-figure">
<figcaption><b>图 5.1</b>　一步内壁面输入能传到多深</figcaption>
<div class="slide"><label for="lag">步长 h</label><input id="lag" type="range" min="-7" max="-4" step=".05" value="-6"><output id="lagout"></output></div>
<div class="tree-vs-graphic">
<svg viewBox="0 0 780 250" role="img" aria-label="半空间恒定壁值产生的余误差函数剖面以及随步长移动的截断线">
<g stroke="#d8e2e0" fill="none"><path d="M62 24H748M62 104H748M62 184H748M62 24V184"/></g>
<path id="layerfill" fill="#cee8e0" opacity=".8"/><path id="layerline" stroke="#126559" stroke-width="3" fill="none"/><path id="layermark" stroke="#c5612f" stroke-dasharray="5 4" stroke-width="2"/>
<g font-size="15" text-anchor="end"><text x="52" y="29">1</text><text x="52" y="109">0.5</text><text x="52" y="189">0</text></g><g font-size="15" text-anchor="middle" id="layeraxis"></g><text font-size="15" x="405" y="239" text-anchor="middle">到壁面的距离 δ</text>
</svg>
</div>
<div class="legend"><span>单位壁值的响应 erfc(δ/σ)</span><span>截断距离 6.8σ</span></div>
<p id="layerout" aria-live="polite"></p><p>取 Pr = 1。图中仅画单壁最近像，横轴按距离自动缩放。步长减至四分之一时，热层厚度减半。</p>
</figure>

### 5.5 第一次换元消除法向尖峰 {#s5.5}

对固定面板源多项式 $p(y)$ 和时间形函数 $\phi(s)$，令

$$
I_\alpha(x,\rho;p)=\int_{\alpha}
\frac{e^{-(x-y)^2/\rho^2}}{\sqrt\pi\,\rho}p(y)\,dy .
$$

把原积分从 $\tau$ 换成 $\lambda=h-\tau$，$d\tau=-d\lambda$，交换上下限。一个面板给出的响应为

$$
\int_0^h
\frac{\delta e^{-\delta^2/(4d\lambda)}}{\sqrt{4\pi d}\,\lambda^{3/2}}
\phi(1-\lambda/h)I_\alpha(x,\sqrt{4d\lambda};p)\,d\lambda .
$$

当 $\delta$ 很小时，主要贡献挤在 $\lambda=O(\delta^2/d)$。令 $a=\delta/\sigma$，$\eta=\delta/\sqrt{4d\lambda}$。求解出

$$
\lambda=\frac{\delta^2}{4d\eta^2},\quad
\frac{d\lambda}{d\eta}=-\frac{\delta^2}{2d\eta^3},\quad
s=1-\frac{a^2}{\eta^2},\quad \rho=\frac{\delta}{\eta}.
$$

用 $\lambda^{-3/2}=(4d)^{3/2}\eta^3/\delta^3$ 消去雅可比中的 $\eta^{-3}$，余下常数 $-2/\sqrt\pi$。$\lambda$ 从 $0$ 增到 $h$ 时 $\eta$ 从 $\infty$ 减到 $a$，再交换积分限，得

<div id="eq-5.5" markdown="1">
$$
\frac{2}{\sqrt\pi}\int_a^\infty e^{-\eta^2}
\phi(1-a^2/\eta^2)I_\alpha(x,\delta/\eta;p)\,d\eta.
\tag{5.5}
$$
</div>

此时指数尖峰已消去，$\sqrt{s}=\sqrt{\eta^2-a^2}/\eta$ 在下端仍有根号。参考路径令 $r=\sqrt{\eta^2-a^2}$，则 $\eta=\sqrt{a^2+r^2}$，$d\eta=(r/\eta)\,dr$，$\sqrt s=r/\eta$，对 $r\ge0$ 成为光滑函数。

### 5.6 第二次换元为什么能共享水平积分 {#s5.6}

取 $r=a\sinh t$，故 $\eta=a\cosh t,\ d\eta=a\sinh t\,dt$。代入[式（5.5）](#eq-5.5)，

<div id="eq-5.6" markdown="1">
$$
\begin{aligned}
s&=1-\frac{a^2}{a^2\cosh^2t}=\tanh^2t,\quad \sqrt s=\tanh t,\\
\rho&=\frac{\delta}{a\cosh t}
=\frac{\delta}{(\delta/\sigma)\cosh t}
=\frac{\sigma}{\cosh t},\\
R_{\alpha,\phi}p
&=\frac{2}{\sqrt\pi}\int_0^\infty
a\sinh t\,e^{-a^2\cosh^2t}\,
\phi(\tanh^2t)\,I_\alpha(x,\sigma/\cosh t;p)\,dt .
\end{aligned}\tag{5.6}
$$
</div>

$\delta$ 只出现在法向权重中。同一叶盒每个高度都有相同的八个 $x$ 节点。固定 $t$ 后，只需组装一次八个横向目标对八个面板基函数的矩阵，八个高度各乘一个标量。第一类根节点均在盒内，$\delta>0$。壁上极限由[第 2 章](#ch2)给出，不能在此直接令 $a=0$。

### 5.7 如何用高斯矩计算水平面板积分 {#s5.7}

设面板宽度 $w$、中心 $c$，令 $y=c+w\xi/2$，用标量 $Y=2(x-c)/w$ 表示本节的归一化目标横坐标，$q=2\rho/w$。用 $\xi$ 做积分变量，定义

$$
G(\xi)=\frac{e^{-(\xi-Y)^2/q^2}}{\sqrt\pi q},\qquad
M_j=\int_{-1}^1T_j(\xi)G(\xi)\,d\xi,\qquad
a_-=\frac{-1-Y}{q},\quad a_+=\frac{1-Y}{q}.
$$

零阶矩 $M_0=[\operatorname{erfc}(a_-)-\operatorname{erfc}(a_+)]/2$。当 $a_-\le0$ 时用等价式 $[\operatorname{erfc}(-a_+)-\operatorname{erfc}(-a_-)]/2$ 减轻两项同时接近 2 的消减。令 $E_\pm=e^{-a_\pm^2}/(2\sqrt\pi)$。由 $G'=-2(\xi-Y)G/q^2$ 得 $\xi G=YG-q^2G'/2$，

$$
M_1=YM_0-\frac{q^2}{2}[G]_{-1}^1=YM_0+q(E_--E_+).
$$

对 $j=1,\ldots,6$ 用 $T_{j+1}=2\xi T_j-T_{j-1}$，

<div id="eq-5.7" markdown="1">
$$
\begin{aligned}
M_{j+1}
&=2YM_j-M_{j-1}-q^2\int_{-1}^1T_jG'\,d\xi\\
&=2YM_j-M_{j-1}+q^2\int_{-1}^1T'_jG\,d\xi
 -q^2[T_jG]_{-1}^1\\
&=2YM_j-M_{j-1}+jq^2 V_j+2q[(-1)^jE_--E_+] .
\end{aligned}\tag{5.7}
$$
</div>

这里 $V_j=\int U_{j-1}G$，$U_k$ 为第二类 Chebyshev 多项式。由 $T'_j=jU_{j-1}$ 和 $U_j=2T_j+U_{j-2}$ 得 $V_0=0,\ V_1=M_0,\ V_{j+1}=2M_j+V_{j-1}$。将矩行 $(M_0,\ldots,M_7)$ 右乘节点值到模态系数矩阵 `v2c`，就得到所需的八个基数函数积分。

`gauss_panel` 对 $a_->6.8$ 或 $a_+<-6.8$ 的行取零，对 $|a_\pm|\ge9$ 的端点把相应的 $E_\pm$ 设为零。在 $q\le0.84$ 时采用这条递推。当 $q>0.84$ 时调用 `gauss_row`，此时 $\rho>0.42w$，必然满足其 $\rho\ge0.25w$ 分支，改用 25 点 Clenshaw–Curtis 求积。阈值属于数值选择。对一般高斯乘多项式，此处的有限点求积有误差。

### 5.8 四个时间矩阵与截断区间 {#s5.8}

记 $u_t=\tanh t,\ s_t=u_t^2$，[第 3 章](#ch3)四个时间因子变成

$$
(\phi_1,\phi_2,\phi_3,\phi_4)
=(1-s_t,\ s_t,\ s_t(s_t-1)/2,\ u_t-s_t).
$$

对第 $j$ 个竖向根节点取 $a_j=\delta_j/\sigma$。记 $I_{ik}(t)=I_\alpha(x_i,\sigma/\cosh t;l_k)$，求积节点与对应权重为 $t_p,W_p$。面板到盒的四张矩阵为

<div id="eq-5.8" markdown="1">
$$
D^{(r)}_{i+8(j-1),k}
\approx\sum_p W_p\frac{2}{\sqrt\pi}\sinh t_p\,
 a_j e^{-(a_j\cosh t_p)^2}
 \phi_r(s_{t_p})I_{ik}(t_p),\qquad r=1,\ldots,4 .
\tag{5.8}
$$
</div>

为确定积分上限，先把目标中心反射到源面板中心右侧。设 $\xi_1$ 为最左根，取 $b=\max(0,|\Delta x|+h_b\xi_1/2-w_\alpha/2)/\sigma$，这是将水平间隙除以 $\sigma$ 后的保守下界。令 $a_{\min}=\min_j a_j$。水平核与竖直核乘积的最大指数因子不超过 $\exp[-(a_{\min}^2+b^2)\cosh^2 t]$。若 $\sqrt{a_{\min}^2+b^2}\ge6.8$，整块跳过。否则取

$$
t_{\max}=\operatorname{arcosh}\frac{6.8}{\sqrt{a_{\min}^2+b^2}} .
$$

把 $[0,t_{\max}]$ 均分成 $\lceil t_{\max}\rceil$ 段，每段使用 17 点 Clenshaw–Curtis。相邻段共享端点，权重合并。$t=0$ 时 $\sinh t=0$，可以直接跳过。单个高度若 $a_j\cosh t_p\ge6.8$ 也跳过。

### 5.9 哪些矩阵可复用，怎样作用到整棵树 {#s5.9}

固定 $\sigma$，将源壁反射成下壁，令目标盒边长为 $h_b$，中心到源壁的距离为 $z_b^*$。横向周期像的相对中心距离为 $\Delta x$。矩阵只依赖

$$
(|\Delta x|,\ z_b^*,\ h_b,\ w_\alpha).
$$

$\Delta x<0$ 时反向读取源节点及水平目标节点，上壁则反向读取竖直目标节点。对标量涡量不额外翻转符号，[式（2.6）](#eq-2.6)已经统一两壁方向。`setup_links` 逐个比较四元组以复用表项，现有代码用线性查找。改变 $\sigma$ 时清空有效表项数。连接记录只需目标叶号、源面板号、带水平反射符号的表项索引。

???+ note "算法伪代码"

    ```text
    输入：面板节点列 pα，时间权重 λ[1:4]，已有连接表和四张矩阵
    将所有叶盒输出清零
    对每条连接 (目标 b，源 α，带符号索引 k)
        按 k 的符号调整源节点次序
        对每个非零 λ[r]，累加 λ[r] D[|k|,r] pα
        将本连接结果按水平反射、上下壁方向还原，累加到 b
    返回：所有叶盒的响应；无连接的盒保持为零
    ```

首步已知项取第 4 张表，后续取第 1 张表和乘以 $c_n$ 的第 3 张表。对待求的正交坐标 $x$，先还原节点 $\mathsf E x$，只用第 2 张表。下文记该离散映射为 $R_*x$，即对 $R_h[s\,\mathsf E x]$ 的数值实现。四张表共用几何与求积，但每次 Krylov 乘积只使用其中一张。

??? note "源码定位"
    `rb_wall_panels.f90:212–293` 实现水平矩与双曲积分，`rb_wall_panels.f90:332–397` 建表和筛选，`rb_wall_panels.f90:399–482` 处理反射并施加面板响应。宽核分支见 `rb_vs_cheb.f90:133–149`。

## 6. 壁面闭合系统的快速求解 {#ch6}

本章从[第 5 章](#ch5)得到的热双层势出发，构造实际求解的壁面方程 $A_h x=b$，再推导加速迭代的预条件矩阵 $P_h$。需要区分两条计算路径。形成残差和计算 Krylov 矩阵乘积时用离散泊松算子。只有构造 $P_h$ 时，程序才用解析条带核、远场矩和低秩近似代替大批泊松求值。下文对应 `RB_STAGE=4`。

### 6.1 从密度插值到壁面方程 {#s6.1}

取当前时间步 $[t_n,t_{n+1}]$，局部时间 $s=\tau/h$。用 $g$ 表示按壁面涡量取正号的密度。记 $g_{\rm old}(Y,s)$ 为[第 3 章](#ch3)插值中**所有系数已知的项之和**，包括启动修正或曲率修正。沿用[第 5 章](#ch5)的维数记号，令 $N_1=N_b$、$N_2=N_t$，$m_i=8N_i-1$，$m=m_1+m_2$。未知向量 $x\in\mathbb R^m$ 是步末密度的正交坐标。[第 3 章](#ch3)的待求密度函数 $g_*(Y)$ 在这里用节点值 $\mathsf E x$ 表示，单独出现的 $m$ 则沿用[式（5.1）](#eq-5.1)表示维数。$Y$ 表示壁面点。于是

$$
g_h(Y,s)=g_{\rm old}(Y,s)+s(\mathsf E x)(Y).
$$

用 $R_h$ 表示热双层势的离散求值，定义 $R_*x=R_h[s(\mathsf E x)]$。令 $K_h$ 包含体积源从 $\mathbb Q_7$ 到 $\mathbb P_7$ 的投影和 MOI-FMM 求值，$C_h$ 包含壁面内法向求导和正交坐标提取。先在二维叶上组装

$$
\begin{aligned}
\omega^{n+1}_h
&=\omega_{\rm vol}^{n+1}+R_h[g_{\rm old}+s(\mathsf E x)]\\
&=\omega_{\rm vol}^{n+1}+R_h[g_{\rm old}]+R_h[s(\mathsf E x)]\\
&=\omega_{\rm known}+R_*x,\qquad
\omega_{\rm known}:=\omega_{\rm vol}^{n+1}+R_h[g_{\rm old}].
\end{aligned}
$$

这里的二维数组尚未叠加[第 4 章](#ch4)的一维零均值修正。该修正通过一维泊松逆产生的法向导数在每面壁上都是常数，$C_h$ 对每壁分别去掉常数，故它对下式的贡献为零。由无滑移约束，

<div id="eq-6.1" markdown="1">
$$
\begin{aligned}
0&=C_hK_h(\omega_{\rm known}+R_*x)\\
 &=C_hK_h\omega_{\rm known}+C_hK_hR_*x,\\
\underbrace{C_hK_hR_*}_{A_h}\,x
 &={}\underbrace{-C_hK_h\omega_{\rm known}}_b .
\end{aligned}
\tag{6.1}
$$
</div>

[式（6.1）](#eq-6.1)有 $m$ 个未知量和 $m$ 条方程。其残差 $b-A_hx$ 恰为当前合成涡量产生的**投影后壁面迹的相反数**。这个恒等式给出了可直接检验的物理量。方程为方阵本身不能保证非奇异。

### 6.2 泊松算子的三种调用方式 {#s6.2}

记 $\mathcal T$ 为全部活动叶，$\mathcal W$ 为上下贴壁叶，$\mathcal S$ 为[第 5 章](#ch5)热双层势连接表中出现过的全部接收叶。双层势在这些叶上产生涡量，因此它们在下一次泊松调用中变成源叶。对任何向量 $v$，已截断的 $R_*v$ 在 $\mathcal T\setminus\mathcal S$ 上为零，$C_h$ 又只读取 $\mathcal W$ 上的流函数。令 $\Pi_{\mathcal B}$ 保留集合 $\mathcal B$ 上的数据、其余位置补零，则

<div id="eq-6.2" markdown="1">
$$
R_*v=\Pi_{\mathcal S}R_*v,\qquad
C_h=C_h\Pi_{\mathcal W},\qquad
A_hv=C_h\Pi_{\mathcal W}K_h\Pi_{\mathcal S}R_*v.
\tag{6.2}
$$
</div>

这一步只省去零源和未读取的输出。任一保留的泊松源仍然影响所有保留的目标，包括另一面壁。程序按以下三种方式调用同一泊松黑箱。

| 用途 | 泊松源叶 | 求值目标叶 | 原因 |
|---|---|---|---|
| 计算 $b$ | $\mathcal T$ | $\mathcal W$ | 已知体积涡量可能遍及全域 |
| 计算 $A_hv$ | $\mathcal S$ | $\mathcal W$ | 只传播新密度的增量 |
| 计算步末流函数 | $\mathcal T$ | $\mathcal T$ | 下一步需要全部叶上的速度 |

计算一次矩阵与向量的乘积，依次执行下列操作。

???+ note "算法伪代码"

    ```text
    ApplyA(v)
        density ← from_dof(v)
        corr    ← panel_potential(density, [0, 1, 0, 0])
        对每个 b ∈ S
            projected[b] ← p7_map × corr[b]
        pot ← MOI-FMM 稀疏求值(projected, 源 S, 目标 W)
        返回 wall_trace(pot)
    ```

权重向量的第二项取 1 对应时间形函数 $s$。其余形函数已在构造 $\omega_{\rm known}$ 时作用过一次，反复施加它们会把常量项混进矩阵乘积，破坏线性性。

??? note "源码定位"
    `rb_vs_wall.f90:58–80,162–177,207–212,277–305`，`rb_wall_panels.f90:123–150,174–187`。

### 6.3 为什么还要构造一个近似矩阵 {#s6.3}

逐列组装 $A_h$ 需要对 $m$ 个坐标基向量分别执行 `ApplyA`。无矩阵迭代省下这 $m$ 次调用，但每多一次迭代仍要做一次稀疏泊松求值。程序希望快速解出 $P_hz=v$，使 $A_hz$ 接近 $v$。若 $P_h$ 可逆，则

$$
A_hP_h^{-1}=I+(A_h-P_h)P_h^{-1}.
$$

因此预条件是否有效取决于右侧误差项的大小及结构。单看 $A_h-P_h$ 的元素大小还不够。具体做法是保留热双层势表、源投影和壁面坐标变换，把中间的“泊松求值再取壁面导数”换成可直接积分的核。这样可以一次生成整块面板响应。

### 6.4 周期条带泊松边界核的来源 {#s6.4}

#### 从内部体积源到壁面迹

设 $-\Delta\psi=f$，上下壁 $\psi=0$。取调和函数 $v$，下壁值为任意光滑周期函数 $q(x)$，上壁值为零。Green 第二恒等式给出

$$
\begin{aligned}
\int_D vf\,dX
&=\int_D(\psi\Delta v-v\Delta\psi)\,dX\\
&=\int_{\partial D}(\psi\partial_\nu v-v\partial_\nu\psi)\,dS\\
&=\int_0^1 q(x)\partial_z\psi(x,0)\,dx .
\end{aligned}
$$

这里 $\nu$ 为外法向，下壁 $-\partial_\nu=\partial_z$。设调和延拓可写成
$v(y,\eta)=\int_0^1 L(x-y,\eta)q(x)\,dx$。将其代入左侧，交换积分次序，并利用 $q$ 的任意性，得到

<div id="eq-6.3" markdown="1">
$$
\begin{aligned}
\partial_z\psi(x,0)&=\int_D L(x-y,\eta) f(y,\eta)\,dy\,d\eta,\\
-\partial_z\psi(x,1)&=\int_D L(x-y,1-\eta) f(y,\eta)\,dy\,d\eta.
\end{aligned}
\tag{6.3}
$$
</div>

第二式来自竖直反射。以后用 $d$ 表示水平距离，用 $t\in(0,1)$ 表示源点到目标壁的距离。本节至 6.8 节中的 $d,t$ 均为长度。

#### 从周期半平面到双壁条带

上半平面的泊松核为 $t/[\pi(d^2+t^2)]$。将水平方向按周期 1 求和，利用余切的部分分式展开，得

$$
\begin{aligned}
P(d,t)
&=\sum_{k\in\mathbb Z}\frac{t}{\pi((d+k)^2+t^2)}
=\operatorname{Im}\cot\!\big(\pi(d-it)\big)\\
&=\frac{\sinh(2\pi t)}{\cosh(2\pi t)-\cos(2\pi d)}
=\frac{\sinh(2\pi t)}{2(\sinh^2(\pi t)+\sin^2(\pi d))}.
\end{aligned}
$$

$P$ 在 $t\downarrow0$ 时趋于周期单位点源，但在 $t=1$ 处不为零。为消去上壁数据，同下壁原点相距 $2j$ 的镜像要成对加入，使它们在下壁的贡献相消。记

$$
S_J(d,t)=P(d,t)+\sum_{j=1}^{J}[P(d,2j+t)-P(d,2j-t)].
$$

在 $t=0$ 处，每对的差为零。在 $t=1$ 处，展开后得到

$$
S_J(d,1)=P(d,1)+P(d,3)-P(d,1)+\cdots
+P(d,2J+1)-P(d,2J-1)=P(d,2J+1).
$$

由显式公式，$P(d,a)\to1$ 当 $a\to\infty$。所以镜像和在上壁还剩一个常数 1。调和函数 $t$ 在下壁为零、上壁为 1，减去它正好消去剩余常数。故

<div id="eq-6.4" markdown="1">
$$
\boxed{L(d,t)=P(d,t)-t+
\sum_{j=1}^{\infty}[P(d,2j+t)-P(d,2j-t)].}
\tag{6.4}
$$
</div>

下节的指数估计保证镜像差级数局部一致收敛。将此核与光滑的 $q$ 卷积，得到满足两壁条件的调和函数，由 Dirichlet 问题唯一性即得[式（6.3）](#eq-6.3)所需的核。还可用水平常数源检验归一化。每个 $P$ 在一个周期上的积分为 1，故 $\int_0^1L(d,t)\,dd=1-t$，与一维方程 $-\psi''=f$ 的下壁导数一致。

### 6.5 镜像项的快速展开与截断 {#s6.5}

令 $D_x=\sin^2(\pi d)$。首项 $P(d,t)$ 在 $d,t$ 同时趋近零时尖锐，直接按分式求值。镜像距离 $a=2j\pm t\ge1$，可将分母中的 $D_x$ 提出来，

$$
\begin{aligned}
P(d,a)&=\frac{\coth(\pi a)}{1+D_x/\sinh^2(\pi a)},\\
q_a&=e^{-2\pi a},\qquad
\coth(\pi a)=\frac{1+q_a}{1-q_a}=1+\frac{2q_a}{1-q_a},\\
r_a&=-\frac{1}{\sinh^2(\pi a)}=-\frac{4q_a}{(1-q_a)^2},\\
P(d,a)&=\coth(\pi a)\left[
\sum_{k=0}^7(r_aD_x)^k+\frac{(r_aD_x)^8}{1-r_aD_x}\right].
\end{aligned}
$$

因为 $0\le D_x\le1$ 且 $|r_a|\le1/\sinh^2\pi<0.00750$，每个七次展开的绝对余项至多 $\coth(\pi)(0.00750)^8$。对 $j=1,\ldots,4$，先将正、负镜像的同次幂系数相减再累加。常数系数从 $-t$ 开始，只需累加 $\pm2q_a/(1-q_a)$，因为两个 1 抵消。固定源高度时，所有水平距离共享这八个系数，逐点只需计算 $D_x$ 和用 Horner 法求值。

为什么只取四对镜像？由分式可知 $\tanh(\pi a)\le P(d,a)\le\coth(\pi a)$，故 $|P(d,a)-1|\le 2q_a/(1-q_a)$。当 $j\ge5$，有 $2j\pm t\ge 2j-1\ge9$，于是余尾满足

$$
\sum_{j=5}^\infty |P(d,2j+t)-P(d,2j-t)|
\le \frac{4e^{-18\pi}}{(1-e^{-18\pi})(1-e^{-4\pi})}.
$$

这些界只针对镜像核展开，尚未包含面板求积、远场矩和矩阵压缩的误差。

??? note "源码定位"
    `rb_fast_blocks.f90:41–106` 中的 `image_coeff`、`boundary_kernel` 和 `moments`。

### 6.6 近场面板块怎样组装 {#s6.6}

#### 从壁面八个数到体积源的 36 个系数

用 $\alpha$ 标记源面板，$i$ 标记目标面板，$B$ 标记接收热双层势的源叶。设面板宽度分别为 $w_\alpha,b$，叶边长为 $a$。记 $M$ 为[第 5 章](#ch5)参考面板的归一化质量矩阵，取 $S=U$ 为[式（5.2）](#eq-5.2)前定义的质量因子，$S^\top S=M$，故宽度为 $w$ 的面板节点向量 $f$ 对应质量坐标 $\sqrt w\,Sf$。

先不做去常数的 Householder 变换。设 $T_{B\alpha}^{(2)}\in\mathbb R^{64\times 8}$ 为第二个时间形函数 $s$ 的热双层势表，已按叶盒方向调整节点顺序。以质量坐标作为输入时，要先乘 $S^{-1}/\sqrt{w_\alpha}$，再生成 64 个叶节点值，最后投影成 36 个 $\mathbb P_7$ 系数。令 $Q$ 表示 `p7_coeff`，得到

$$
Z_{B\alpha}=Q T_{B\alpha}^{(2)}S^{-1}/\sqrt{w_\alpha}
\quad(36\times 8).
$$

若 $G_{iB}$ 把这 36 个系数送到目标面板的 8 个法向导数值，则同壁块在质量坐标中为

<div id="eq-6.5" markdown="1">
$$
P_{i\alpha}^{\rm raw}
=\sqrt b\, S\sum_{B\leftarrow\alpha}G_{iB} Z_{B\alpha}.
\tag{6.5}
$$
</div>

这里 $B\leftarrow\alpha$ 只遍历该源面板的热双层势连接。预条件组装时还会略去 $\max|T_{B\alpha}^{(2)}|\le10^{-12}$ 的表。[式（6.2）](#eq-6.2)的乘积保留原有连接。

#### 光滑积分与接触奇异项

在局部坐标中把目标壁放在高度零，竖直轴指向流体。记 $\lambda_k$ 为源叶上第 $k$ 个张量积节点基函数，$p_\ell$ 为第 $\ell$ 个 $\mathbb P_7$ 基函数。令

$$
J^{B}_{k\ell}=\frac1{a^2}\int_B\lambda_k(X)p_\ell(X)\,dX.
$$

这就是 `p7_moments`。对目标节点 $x_j$，令 $d_{jk}$ 为它到源节点 $k$ 的水平差，$t_k$ 为该源点离目标壁的距离。用节点基插值光滑核并积分，两步展开得

$$
\begin{aligned}
G_{iB}(j,\ell)
&=\int_B L(x_j-y,t)p_\ell(y,t)\,dy\,dt\\
&\simeq \sum_{k=1}^{64}L(d_{jk},t_k)
    \int_B\lambda_k p_\ell\,dX\\
&=a^2\sum_{k=1}^{64}L(d_{jk},t_k)J^{B}_{k\ell}.
\end{aligned}
$$

源叶与贴壁目标叶接触时，尖峰核的节点插值精度不足。程序把接触部分交给 MOI-FMM 的局部泊松表。为避免重复计入，须先从上式中扣除相同的自由空间核。由二维 $-\Delta$ 的基本解 $-(2\pi)^{-1}\log r$，单个真实源在壁面处给出

$$
\left.\partial_z\left[-\frac{1}{4\pi}
 \log\!\big(d^2+(z-t)^2\big)\right]\right|_{z=0}
=\frac{t}{2\pi(d^2+t^2)}.
$$

关于壁面反射的负源同时变号、反转高度，导数仍为同一正值。于是有三种处理。

| 源叶与目标叶的几何关系 | 节点积分前从 $L$ 中扣除 | 随后加回 |
|---|---|---|
| 不接触 | 0 | 无 |
| 真实源叶接触，反射叶不接触 | $t/[2\pi(d^2+t^2)]$ | 真实源局部表 |
| 真实源叶和反射叶均接触 | $t/[\pi(d^2+t^2)]$ | 真实源和负镜像的局部表 |

具体地，若叶中心水平差为 $\Delta x$、源中心高度为 $y_c$，接触条件为 $|\Delta x|\le(a+b)/2$ 且 $y_c-a/2\le b$。再有 $y_c=a/2$ 时，反射叶也接触。按两叶尺度比 $1,2,1/2$ 选表。源面积变换给出 $(a/2)^2$，目标法向求导给出 $2/b$，再按底层局部表的泊松符号取负，得到因子 $-a^2/(2b)$。竖直次数为 $k_z$ 的多项式在反射时乘 $(-1)^{k_z}$，负源再乘 $-1$。程序还利用水平方向的奇偶性复用左右对称的近场块。

??? note "源码定位"
    `rb_vs_cheb.f90:79–103`，`rb_wall_blocks.f90:18–82`，`rb_fast_blocks.f90:108–153,206–233,307–333`。

### 6.7 远场为什么可以只传递一组矩 {#s6.7}

#### 把源面板周围的叶合并

一个源面板产生的热层分布在多个叶内。取源面板中心为原点，向域内的高度记为 $\eta$，水平偏移记为 $\xi$，令 $v=\xi+\mathrm i\eta$。设 $d$ 为目标壁节点相对源面板中心的水平距离，按周期取值。主核满足

$$
P(d-\xi,\eta)=\operatorname{Im}\cot\!\big(\pi(d-v)\big).
$$

令 $R$ 为该面板所有保留源叶的最大角点半径，$\Delta$ 为目标与源面板中心的最短周期水平差。目标面板宽 $b$，故目标点到最近周期极点的距离至少为 $d_{\min}=|\Delta|-b/2$。当 $d_{\min}/R>2$ 时，所有源点均满足 $|v|/d_{\min}<1/2$，可以围绕 $v=0$ 展开。否则执行[第 6.6 节](#s6.6)逐叶计算。

#### 由余切微分式递推核系数

对镜像高度 $a_0$ 定义

$$
F_{a_0}(v)=\cot\!\big(\pi(d+\mathrm i a_0-v)\big)
=\sum_{k=0}^\infty c_k(a_0)v^k .
$$

求导后 $F'_{a_0}=\pi(1+F_{a_0}^2)$。比较 $v^{k-1}$ 的系数，

$$
\begin{aligned}
c_0(a_0)&=\frac{\sin(2\pi d)-\mathrm i\sinh(2\pi a_0)}
 {\cosh(2\pi a_0)-\cos(2\pi d)},\\
c_1(a_0)&=\pi(1+c_0(a_0)^2),\\
c_k(a_0)&=\frac{\pi}{k}\sum_{j=0}^{k-1}
 c_j(a_0)c_{k-1-j}(a_0),\qquad k\ge2 .
\end{aligned}
$$

主核取 $a_0=0$，此时系数为实数。镜像成对出现，由

$$
\begin{aligned}
\operatorname{Im}F_{-a_0}(v)&=P(d-\xi,a_0+\eta),\\
\operatorname{Im}F_{a_0}(v)&=-P(d-\xi,a_0-\eta),\\
c_k(-a_0)+c_k(a_0)&=2\operatorname{Re}c_k(a_0)
\end{aligned}
$$

可知每对镜像也只需要实系数。[式（6.4）](#eq-6.4)中的 $-\eta=-\operatorname{Im}v$ 使一次项系数减 1。记 $\mathbf 1_{k=1}$ 为当 $k=1$ 时等于 1、其他情况为 0 的指示量，则同壁核的系数为

$$
H_k(d)=c_k(0)-\mathbf 1_{k=1}
 +2\sum_{j=1}^\infty\operatorname{Re}c_k(2j).
$$

常数项对虚部无贡献。对源面板 $\alpha$ 的第 $\ell$ 个输入坐标，把所有相关叶的离散矩合并成

$$
M_{k\ell}^{(\alpha)}
=\sum_{B\leftarrow\alpha}\sum_{p=1}^{64}
\operatorname{Im}(v_{Bp}^k)\,
\left[a_B^2 J^{B} Z_{B\alpha}\right]_{p\ell}.
$$

这里 $a_B$ 是叶边长。对每个目标节点，展开式中的 $H_k(d)$ 与源点位置无关，因此从源求和中提出，得到

<div id="eq-6.6" markdown="1">
$$
P_{i\alpha}^{\rm raw}\simeq
\sqrt b\, S\,[H_k(d_j)]_{8\times n_f}
[M_{k\ell}^{(\alpha)}]_{n_f\times 8}.
\tag{6.6}
$$
</div>

计算 $\operatorname{Im}(v^k)$ 时只需递推实部和虚部。若 $v^{k-1}=u+\mathrm i w$，则 $v^k=(u\xi-w\eta)+\mathrm i(u\eta+w\xi)$。这些是离散矩，较高阶的幂仍在叶节点上取样，不能据此推断高阶连续矩均已精确积分。

程序依次使用下表的截断阶数。主核保留至 $n_f$，高度 2、4 的镜像对分别保留至 $\min(n_f,13)$、$\min(n_f,6)$。这与[第 6.5 节](#s6.5)直接算近场核时的四对镜像、七次展开属于不同的近似。

| $d_{\min}/R$ | $(2,2.8]$ | $(2.8,4]$ | $(4,6]$ | $(6,12]$ | $(12,24]$ | $(24,42]$ | $>42$ |
|---|---|---|---|---|---|---|---|
| $n_f$ | 28 | 20 | 16 | 12 | 9 | 7 | 6 |

??? note "源码定位"
    `rb_fast_blocks.f90:176–305,335–397`。近远场的分界与阶数是预条件构造的参数。最终残差仍由[式（6.2）](#eq-6.2)计算。

### 6.8 异壁耦合与同壁压缩 {#s6.8}

#### 异壁核为何光滑

沿用上一节以源壁为原点的坐标，源点至另一壁的距离为 $1-\eta$。将[式（6.4）](#eq-6.4)的 $t$ 换成 $1-\eta$，第一个主项为 $P(d,1-\eta)$，镜像和依次包含 $P(d,3-\eta)-P(d,1+\eta)$、$P(d,5-\eta)-P(d,3+\eta)$ 等项。把同一奇数高度的两项配对时，末尾剩余的 $P(d,2J+1-\eta)$ 趋于 1，抵消 $-(1-\eta)$ 中的 $-1$。故

$$
L(d,1-\eta)=\eta+
\sum_{j=0}^\infty
[P(d,2j+1-\eta)-P(d,2j+1+\eta)].
$$

这里的 $d$ 为目标与源点的水平差。代入上一节局部坐标时取 $d-\xi$。与同壁展开相比，镜像高度改为奇数，每对次序交换，故系数是 $\mathbf 1_{k=1}-2\sum_{j\ge0}\operatorname{Re}c_k(2j+1)$。程序在 $R<0.55$ 时用源矩计算对壁采样值。高度 1 的镜像阶数按 $R\le0.11$、$0.11< R\le0.26$、$0.26< R<0.55$ 分别取 12、18、28，高度 3、5 分别取 10、3。$R\ge0.55$ 时直接对各叶应用[第 6.6 节](#s6.6)的光滑积分，竖直反射时补上基函数奇偶因子。

#### 由对壁采样得到低秩块

记 $\delta$ 为全部热层源叶到各自对壁的最小竖直净距，扣除叶的半边长后计算。最近的复水平极点距实轴至少 $\delta$。将 $[0,1]$ 映至 $[-1,1]$ 后距离变为 $2\delta$。Bernstein 椭圆的半短轴为 $(\rho-\rho^{-1})/2$，以 $2\delta$ 为参考尺度，令

$$
(\rho-\rho^{-1})/2=2\delta,\qquad
\log\rho=\operatorname{arsinh}(2\delta).
$$

按 Chebyshev 逼近的指数因子 $\rho^{-r}$，若希望该因子约为 $e^{-31}$，便取

$$
r=\left\lceil 31/\operatorname{arsinh}(2\delta)\right\rceil .
$$

这是程序取阶的依据。严格误差界还需要在不接触极点的椭圆上估计函数模及插值常数。$r$ 随几何变化，$\delta<0.16$ 时程序直接构造两壁耦合的稠密预条件矩阵并做 LU 分解。

对 $\delta\ge0.16$，在每壁上取 $r$ 个水平节点 $\chi_j=(1-\cos((j-1/2)\pi/r))/2$。若 $V_i$ 把第 $i$ 壁的源坐标映到**对壁**的 $r$ 个采样值，$U_i$ 把本壁上的 $r$ 个采样值重心插值到本壁全部目标节点，再变换为正交坐标，则上壁源到下壁目标的块为 $U_1V_2$，反向为 $U_2V_1$。设每壁的 Householder 矩阵为 $J_i$，$D_{0,i}$ 删除第一个坐标，$D_i^{\rm raw}$ 为同壁质量坐标矩阵。相应的去常数变换为

$$
D_i=D_{0,i}J_iD_i^{\rm raw}J_iD_{0,i}^\top,\qquad
U_i=D_{0,i}J_iU_i^{\rm raw},\qquad
V_i=V_i^{\rm raw}J_iD_{0,i}^\top .
$$

$D_i$ 的行列都属于本壁，$U_i$ 只需变换输出，$V_i$ 只需变换输入。最终预条件矩阵有如下形式，其中 $U_i$ 为 $m_i\times r$，$V_i$ 为 $r\times m_i$。

<div id="eq-6.7" markdown="1">
$$
P_h=
\begin{pmatrix}
D_1&U_1V_2\\
U_2V_1&D_2
\end{pmatrix}.
\tag{6.7}
$$
</div>

#### 同壁递归 ACA

程序先按面板横坐标排列并装配整块同壁矩阵，再按自由度个数二分。相隔较远的两段之间核光滑，且相邻段只有靠近交界处的部分可能需要高分辨率。程序对两个非对角块分别试做 ACA，不预设它们互为转置。设其中一块为 $B$，当前剩余矩阵为 $F=B-UV$。若选定第 $i$ 行、该行绝对值最大的第 $j$ 列和主元 $p=F_{ij}$，则

$$
u=F_{:j}/p,\quad w=F_{i:},\quad F_{\rm new}=F-uw .
$$

因为 $u_i=1$ 且 $w_j=p$，新残差的第 $i$ 行和第 $j$ 列同时为零。实际只取原块的这一行和这一列，减掉已有低秩项的相应贡献，无需逐轮重建 $F$。

选行和停止使用三个确定性探测向量组成的矩阵 $\Omega$。先算 $Y=B\Omega$，保存 $\sigma_0=\max|Y_{ij}|$，以后更新 $Y\leftarrow Y-u(w\Omega)$。每轮选 $\sum_{j=1}^3|Y_{ij}|$ 最大的行。该最大值不超过 $5\times10^{-11}\sigma_0$ 时停止。若主元绝对值小于 $10^{-15}\sigma_0$，只清除该行的探测残差再选行。因此停止判据衡量的是探测结果，不能当作整个矩阵的范数误差上界。

若当前方块维数不超过 176，或任一非对角块达到秩 64 后仍未满足判据，则对当前整个方块做带部分主元的稠密 LU。否则递归分解两个对角子块。每层拼合沿用下一节的分块求逆公式，两个非对角秩可不同。

??? note "源码定位"
    `rb_fast_blocks.f90:398–522`，`rb_hierarchical.f90:39–154`。`build_side` 先分配单壁稠密矩阵 `raw`，再调用 `make_factor`。分层因子减少后续求解的工作量，但不能消除构建期间已经发生的平方级存储和装配。

### 6.9 分块求逆与历史亏损热启动 {#s6.9}

#### 一次预条件求解

给定向量 $v=(v_1,v_2)^\top$，求解 $P_hz=v$。由[式（6.7）](#eq-6.7)，

$$
D_1z_1+U_1V_2z_2=v_1,\qquad
D_2z_2+U_2V_1z_1=v_2.
$$

假设两对角块可逆，定义 $W_i=D_i^{-1}U_i$ 和 $q_i=D_i^{-1}v_i$。每个方程左乘相应的对角块逆并移项，得到

$$
z_1=q_1-W_1V_2z_2,\qquad z_2=q_2-W_2V_1z_1.
$$

令 $y_1=V_2z_2$，$y_2=V_1z_1$。把上式的 $z_2$ 代入 $y_1$、$z_1$ 代入 $y_2$，

$$
\begin{aligned}
y_1&=V_2q_2-V_2W_2y_2,\\
y_2&=V_1q_1-V_1W_1y_1.
\end{aligned}
$$

把含未知量的项移到左侧，只需再解一个 $2r$ 阶系统，

<div id="eq-6.8" markdown="1">
$$
\underbrace{\begin{pmatrix}I&V_2W_2\\V_1W_1&I\end{pmatrix}}_{\mathcal B}
\begin{pmatrix}y_1\\y_2\end{pmatrix}
=\begin{pmatrix}V_2q_2\\V_1q_1\end{pmatrix},
\qquad
\boxed{z_i=q_i-W_i y_i.}
\tag{6.8}
$$
</div>

这就是本程序的 Woodbury 修正。构建时对 $U_i$ 的每列应用一次同壁求解器，保存 $W_i$，同时分解 $\mathcal B$。以后每次调用只需两个同壁求解、一个小系统求解及矩阵与向量的乘法。递归 ACA 节点若上下非对角块的秩分别为 $r_1,r_2$，则同一推导给出 $r_1+r_2$ 阶小系统。程序对分解时检测到的奇异块报错。

#### 为何保存上一步的差值

用下标 $j$ 编号相邻两次壁面求解。一次时间步内的预测、校正以及重网格后重算都可能引起新的求解。若只做一次预条件求逆，得到 $p_j=P_j^{-1}b_j$。设上次接受的求解向量是 $x_{j-1}$，则上次预条件预测没有给出的部分为

$$
e_{j-1}=x_{j-1}-p_{j-1}.
$$

当相邻两次的几何和源项变化平缓，可以用转移后的 $e_{j-1}$ 预测这次的修正。记 $\Pi$ 为转移算子，则

<div id="eq-6.9" markdown="1">
$$
x_{j,0}=p_j+\Pi e_{j-1}
=P_j^{-1}b_j+\Pi(x_{j-1}-P_{j-1}^{-1}b_{j-1}).
\tag{6.9}
$$
</div>

固定树、固定步长时 $\Pi=I$ 且 $P_j=P_{j-1}=P$，从而

$$
\begin{aligned}
x_{j,0}&=x_{j-1}+P^{-1}(b_j-b_{j-1}),\\
b_j-A_h x_{j,0}
&=(b_{j-1}-A_hx_{j-1})+(I-A_hP^{-1})(b_j-b_{j-1}).
\end{aligned}
$$

后一式说明初始残差为何会变小，也指出失效条件。若右端变化很快，或预条件对其增量不够准确，热启动未必减少迭代。第一步取历史差值为零。网格改变时先将旧差值恢复成面板节点值，在新面板根节点按所在旧面板做一维插值，再逐壁投影去常数。这里的历史差值仅用于预测初值，和[第 3 章](#ch3)用于构造 $\omega_{\rm known}$ 的物理密度历史分开保存，分别对应 `sys%defect` 与 `sys%hist`。

??? note "源码定位"
    `rb_fast_blocks.f90:469–477,511–544`，`rb_hierarchical.f90:133–177`，`rb_vs_wall.f90:49–76,181–200,242–245`，`rb_wall_panels.f90:189–210`。

### 6.10 右预条件迭代与步末复核 {#s6.10}

设 $x_0$ 为[式（6.9）](#eq-6.9)的初值，$r_0=b-A_hx_0$。令 $x=x_0+P_h^{-1}y$，代入[式（6.1）](#eq-6.1)，移去 $A_hx_0$ 得

$$
A_hP_h^{-1}y=r_0,\qquad
b-A_hx=r_0-A_hP_h^{-1}y.
$$

右端第二式保证 GMRES 最小化的就是原壁面方程的残差。只要 $P_h$ 可逆，精确求解此变换系统得到的 $x$ 满足原方程。若 $A_h$ 也可逆，近似解 $\widehat x$ 的误差满足

$$
\|x-\widehat x\|_2
\le \|A_h^{-1}\|_2\,\|b-A_h\widehat x\|_2 .
$$

因此预条件中的核近似主要改变收敛速度。有限残差、离散算子的条件数以及构造 $A_h$ 本身时的空间、时间和黑箱求值误差仍会影响最终精度。

程序把 $\beta=\|b\|_2$ 作为停止尺度。$\beta=0$ 时直接取 $x=0$，跳过热启动和 GMRES。若 $\beta>0$，先计算初始残差。每次迭代将 Arnoldi 基向量 $v_j$ 送入预条件求解器，保存 $z_j=P_h^{-1}v_j$，然后只调用一次 `ApplyA` 计算 $A_hz_j$。两遍正交化后用 Givens 旋转更新最小二乘残差估计。取 $k$ 步后的最小二乘系数 $a$，解向量为 $x_0+[z_1,\ldots,z_k]a$。收敛阈值为 $2\times10^{-13}\beta$，另有子空间不再增长的退出条件和 48 步上限。原报告中的 0 至 2 步是算例观测。

???+ note "算法伪代码"

    ```text
    CloseWall(ωvol, 已知密度历史, 预测差值)
        ωknown ← ωvol + 热双层势(已知密度历史)
        b ← −壁面迹(泊松求值(ωknown, 全部源, 贴壁目标))
        β ← norm2(b)
        若 β = 0
            p ← 0，x ← 0
        否则
            p ← SolveSplit(b)
            x ← p + 转移后的预测差值
            r ← b − ApplyA(x)
            若 norm2(r) > 2×10⁻¹³ β
                用右预条件 GMRES 求校正，逐步计算 z ← SolveSplit(v)，w ← ApplyA(z)
                x ← x + 所存 z 向量的最小二乘线性组合
        保存 from_dof(x − p) 供下次预测
        ω ← ωknown + R_* x
        ψ ← 泊松求值(ω, 全部源, 全部目标)
        复核 norm2(壁面迹(ψ))，失败则停止
        返回 ω、ψ 和 from_dof(x)
    ```

最后一次全树求值同时服务于速度恢复和独立于 GMRES 递推的残差复核。它在[第 4 章](#ch4)的壁面拼接之前执行，避免把拼接时强制为零的导数误作闭合精度。设 $e_{\rm check}=\|C_hK_h(\omega_{\rm known}+R_*x)\|_2$，若其非有限或

$$
e_{\rm check}>2\times10^{-8}\beta+10^{-13}
$$

则程序终止。这个较宽的保护阈值与迭代停止阈值用途不同。复核通过意味着投影后壁面迹在保护阈值内，不能据此声称每次求解都达到了更紧的迭代目标。

按一次 `close_wall` 计，右端需一次全源、贴壁目标求值。非零右端的初始残差另需一次双掩码求值，$k$ 次迭代再需 $k$ 次双掩码求值。总计

$$
N_{\rm sparse}=1+\mathbf 1_{\beta>0}+k,\qquad
N_{\rm full}=1.
$$

预测校正或树变化后再次闭合时，上式分别计数。独立复算和调用次数的检查见 `tests/rb_check_wall_panels.f90`，条带核、热层表和分裂预条件的对照检查见 `tests/check_wall_kernel.f90`。

??? note "源码定位"
    `rb_vs_wall.f90:122–144,174–275`。本章的输出是步末二维涡量、全树流函数和本次求得的面板密度。下一章将它们放回时间主循环，说明何时接受新状态、何时重新计算壁面响应。

## 7. 完整执行流程、收支核查与计算代价 {#ch7}

本章沿 `run_vs` 的实际调用顺序，把前六章拼成一个可复现的时间步。重点是区分预测、校正、重网格后重解以及最终接受的状态。最后用一次 12 步运行核对各算子的调用次数。

### 7.1 启动为什么需要先解一次泊松方程 {#s7.1}

设输入演化时长为 $T_f$，步数为 $N_t$，取 $h=T_f/N_t$，$\sigma=\sqrt{4dh}$。在最小层级的初始树上，每个叶盒先对 $\theta_0$ 取 $16\times16$ 个样本，截断至 $\mathbb Q_7$，校正贴壁迹。将回代误差、尾模态指标和四角探测误差的最大值与 `tol_tree` 乘全局探测峰值比较。四角探测能检查根节点未覆盖的端点。分裂并平衡后继续检查新叶。

**温度已经解析，为什么还可能继续加密？** 初速度为零，故涡量平流源为零。第一个非零驱动为 $F_0=\mathrm{Ra}\,d\,\partial_x\theta_0$。计算 $\psi_{\rm src}=K_h F_0$，读取贴壁叶上的内法向导数。这个 $\psi_{\rm src}$ 是初始源的泊松响应，初始流函数本身仍为零。把每个壁叶上导数的最大绝对值记为 $L_b$，全树两种一阶导数最大绝对值记为 $L$。

[第 5 章](#ch5)的单位常值热层在离壁距离 $\delta$ 处为 $\operatorname{erfc}(\delta/\sigma)$。以叶盒下壁为原点的参考距离是 $\delta=h_b(1+\xi)/2$，上壁用反射距离。分别取八根与十六根样本 $v_8,v_{16}$，令 $p$ 是由 $v_{16}$ 截得的八根多项式。计算

$$
e_b=\max\left\{
\|v_8-p\|_\infty,\ |p(-1)-1|,\
\|p|_{16}-v_{16}\|_\infty
\right\}.
$$

当 $L_b>0$ 且 $(L_b/L)e_b$ 超过树容差时，细化该叶。零响应叶直接跳过。若拓扑改变，转移温度，重新计算初始源与 $\psi_{\rm src}$，直到无需再分裂。此时用最后的 $C_h\psi_{\rm src}$ 构造[第 3 章](#ch3)的 $B$。这解释了为什么启动泊松求值有时超过一次。

??? note "源码定位"
    `rb_vs_solver.f90:48–86`、`rb_vs_mesh.f90:38–141`、`rb_vs_wall.f90:89–97`。初始化从 `q(:,:,1)=0` 与 `vel=0` 开始。为计算初始响应临时加入的浮力扭矩随后被清除，避免第一步加两次。

### 7.2 一个时间步开始时究竟有哪些数据 {#s7.2}

| 状态 | 代码名 | 在下一步中的用途 |
|---|---|---|
| 二维代表场 $F^n$ 与温度 $\theta^n$ | `q(:,:,1:2)` | 两次步初热传播，第一通道另配一维修正 |
| 平均流、零均值修正、速度 | `bar, lift, vel` | 构造真实总涡量梯度及输运项 |
| 当前与前两层非浮力源 | `rhs, prev, older` | 预测时间节点 $s=2/3$ 的源，历史按可用层数读取 |
| 已接受涡量代表的逐壁投影迹 | `hist(:,:,1)` | 乘 $1-s$，从第二步开始加入已知项 |
| 启动平方根系数 $B$ | `hist(:,:,2)` | 首步乘 $\sqrt s-s$，后续乘 $c_n s(s-1)/2$ |
| 上次闭合的预条件误差 | `defect` | 只生成下次 GMRES 初值 |
| 算子工作区 | `vol, line, fmm, wall` | 当前树、扩散参数和步长对应的热核、泊松及壁面数据 |

这里有三种时间历史。`prev/older` 决定非线性源，`hist` 决定物理壁面输入，`defect` 决定迭代初值。修改前两种会改变离散方程，修改最后一种主要影响求解成本。`q` 第一维是 64 个叶内节点，第二维按树盒编号分配，运算选活动叶。`bar` 每分段有 8 个节点，壁面历史每面板也有 8 个节点，但二者所在的坐标轴不同。

### 7.3 首步与校正怎样串联 {#s7.3}

令 $n$ 从 0 开始，程序的循环序号 $i=n+1$。初始 $L_0=0$，指三个不含浮力的源，涡量总源仍有浮力。第一轮用 $L_c=L_0$，构造临时温度和涡量，闭合壁面、恢复速度并计算临时步末源 $L_{\rm trial}$。第二轮令 $L_c=(L_0+2L_{\rm trial})/3$，使用**相同步初值**重新推进。第一步两轮的已知壁面密度均为 $B(\sqrt s-s)$。上一轮迭代结果可供下一轮热启动，但不能被当成已接受的步初壁面密度。

第二步预测可用 $L_1,L_0$，校正时还用暂定的 $L_2$。以后才有三层向后外推所需的数据。设每步额外校正次数为 $c$，非水平匀质情形的前两步 $c=\max(1,\texttt{corrector})$，以后 $c=\texttt{corrector}$。每步共执行 $1+c$ 轮。

### 7.4 常规步的完整伪代码 {#s7.4}

以下 `H` 表示黑箱的正滞后热作用，`Finish` 在步初传播上加 $3h/4$ 加权的 $h/3$ 传播以及[式（3.4）](#eq-3.4)的二阶法向修正。`Close` 包含[第 6 章](#ch6)的右端构造、GMRES 和最后一次全树泊松求值。暂略已单独优化的静水分支。

???+ note "算法伪代码"

    ```text
    初始化树、温度、静止速度、平均流和初始源
    重复初始壁面分辨率检查，直到树稳定
    建立热与泊松工作区、面板和预条件子，计算 B

    对 i = 1, ..., Nt，令 n = i - 1
        从当前温度计算扭矩 Tn，令 Fω,n = Lω,n + Tn
        Aω = Hd(h) [Fⁿ + (h/4) Fω,n]
        Aθ = H1(h) [θⁿ + (h/4) Lθ,n]
        hot = H1(2h/3) θⁿ
        对 j = 0, ..., c
            依第 3 章的预测或校正公式取得 Lc
            θ试 = Finish(Aθ, Lθ,n, Lθ,c)，校正上下壁零温度迹
            θc = hot + (2h/3) H1(h/3) [(Lθ,n + Lθ,c)/2]
            校正 θc 的壁值，再由 θc 计算 Tc
            F体 = Finish(Aω, Fω,n, Lω,c + Tc)
            平均流试 = 一维 Radau 热推进(平均流ⁿ, L平均,n, L平均,c)
            (F试, ψ二维) = Close(F体, 壁面历史, 本步序号)
            从 F试 计算一维修正，叠加平均流试，重构速度
            L试 = 由 F试、θ试、平均流试、修正与速度计算非浮力源
        将 prev 移到 older（若可用），rhs 移到 prev，L试 移到 rhs
        接受最后一轮的 F试、θ试、平均流试
        若到检查步且树改变，执行第 7.5 节的转移并重新闭合
        从最终叶盒涡量提取壁面迹，逐壁去均值，保存到 hist(:,:,1)
        计算诊断量，按需输出观测场
    ```

若所有初值项都没有水平波数且没有高斯包络，`x_invariant` 判为水平匀质。此时 $\partial_x\theta=0$，静止解的速度源为零。程序跳过中间温度、浮力扭矩和非线性求值，不强制首两步加校正，也不做演化期换树检查。是否采用此分支来自输入函数的结构。

### 7.5 换树后为什么要再解一次 {#s7.5}

程序在 $i< N_t$ 且 $i\bmod4=1$ 的非静水步检查网格，即第 1、5、9、13……步。检查未改变拓扑时立刻返回。若拓扑改变，设旧、新树分别为 $o,p$，$T_{p\leftarrow o}$ 是体场转移。旧树的已闭合代表场为 $F_o=F_{{\rm known},o}+R_{*,o}x_o$。已知 $C_oK_o F_o\simeq0$ 并不推出

$$
C_pK_p T_{p\leftarrow o}F_o=0.
$$

理由是壁面节点、迹投影、源多项式投影和热层求积矩阵都可能改变。新树重新计算历史壁面贡献，因此只转移 $F_{\rm vol}$，若把旧的全响应也转移过去再加一遍双层势，就会重复计入旧壁面输入。

???+ note "算法伪代码"

    ```text
    新树 ← 根据最终状态与被截断源项提出变更，完成平衡
    若拓扑未变，返回
    转移一维平均流，重建诱导分段
    转移 F体、最终温度、prev 和可用的 older，重新施加温度迹
    在新树重建泊松、受迫热传播和平均流工作区
    重建壁面面板，转移两组 hist 和 defect，更新预条件子
    用新树上的 F体 和同一步编号再执行 Close
    重新计算零均值修正、速度和当前非浮力源 rhs
    ```

此过程没有把时间向前推第二次。`hist(:,:,1)` 在它完成后才从最终代表场读取。设 $\gamma_h$ 是叶多项式的逐壁外推，则下一步用 $\mathsf E\mathsf T\gamma_h F^{n+1}$。求解向量 $x$ 描述输入密度，$\gamma_h F$ 是对扩散结果的多项式取迹。有限分辨率下，尤其换树后，二者不必相同。

??? note "源码定位"
    `rb_vs_solver.f90:87–166` 为时间循环，`rb_vs_solver.f90:270–315` 为换树处理，`rb_vs_wall.f90:37–86` 在建壁时转移历史及热启动数据。

### 7.6 调用次数与一次实算核对 {#s7.6}

对一般二维步，循环外有两次步初传播与一次中间温度自由传播，循环内每轮有步末温度、中间温度源及体积涡量三次传播。按 `apply_heat` 层级计数，

<div id="eq-7.1" markdown="1">
$$
N_{\rm heat}=3+3(1+c),\qquad N_{\rm close}=1+c+\mathbf 1_{\rm changed}.
\tag{7.1}
$$
</div>

每次闭合有一次右端泊松求值，若 $\beta=\|b_h\|_2>0$ 则需一次初始残差，之后每个 Krylov 步再做一次。若迭代 $k$ 步，该次的稀疏次数为 $1+\mathbf1_{\beta>0}+k$，另有一次全树求值。初始化求值单计。一维平均流矩阵乘法不计入二维热传播，后端若把一次热传播拆成多段也不改变上述接口计数。

#### 可复核实例 · focus_quarter

使用项目现有优化构建 `build/opt/Tree-VS.exe`，输入取自 `build/sanity/focus_quarter40.001_12`。$\mathrm{Ra}=1.28\times10^8,\ d=1.2,\ T_f=10^{-5},\ N_t=12$，树容差 $10^{-3}$，热容差 $10^{-8}$，层级 3 至 12，泊松精度档 3，`corrector=0`。本次关闭场输出。初温为 $7.276241005061288\sin(\pi z)$ 乘中心 $(0.25,0.007)$、标准差 $0.003$ 的周期距离高斯。

<figure id="timeline" class="tree-vs-figure">
<figcaption><b>图 7.1</b>　12 个物理步内的 17 次壁面闭合</figcaption>
<div class="tree-vs-graphic">
<svg viewBox="0 0 782 205" role="img" aria-label="每步预测一次，第1、2步各校正一次，第1、5、9步换树后重解">
<g font-size="16" text-anchor="end"><text x="124" y="49">物理步</text><text x="124" y="92">预测</text><text x="124" y="132">校正</text><text x="124" y="172">换树重解</text></g>
<g id="stepgrid"></g>
</svg>
</div>
<p>每个实心格代表一次闭合。第 1 步有三次，第 2、5、9 步各有两次，其余八步各一次。</p>
</figure>

| 接受时刻 | 叶盒 | 下壁 / 上壁面板 | 壁自由度 | 本步分裂 / 合并 |
|---|---:|---:|---:|---:|
| 初始化 | 148 | 26 / 8 | 270 | 0 / 0 |
| 第 1 步 | 208 | 46 / 8 | 430 | 20 / 0 |
| 第 5 步 | 226 | 52 / 8 | 478 | 10 / 4 |
| 第 9 步 | 262 | 64 / 8 | 574 | 12 / 0 |
| 第 12 步 | 262 | 64 / 8 | 574 | 0 / 0 |

- 叶盒数由 $148+3(20+10-4+12)=262$ 核对，末步壁自由度为 $8(64+8)-2=574$。
- 热传播次数为 $12\times6+2\times3=78$，日志记录涡量 26 次、温度 52 次。
- 壁面闭合次数为 $12+2+3=17$。其中 2 次迭代一步，15 次迭代两步，合计 $2+30=32$ 次迭代。17 个右端都非零，故稀疏求值 $17+17+32=66$ 次。
- 全树求值 $17+2=19$ 次，其中 2 次用于初始壁面加密。日志 `poisson 19 66 2` 中最后的 2 已包含在 19 中。总泊松求值 $19+66=85$ 次。

该例核对的是调用关系。其他物理参数、步数或容差下，建树次数和迭代次数会发生变化。

### 7.7 哪些约束在何处检查 {#s7.7}

| 检查 | 所用对象 | 能说明什么 |
|---|---|---|
| GMRES 残差 | $b_h-A_hx$ | 投影壁面系统的代数求解程度 |
| 全树复核 | $C_hK_hF^{n+1}$ | 完整源求值后、拼接前的投影滑移 |
| 固壁速度 | 拼接后 $u_h,w_h$ 的壁面迹 | 实际进入非线性项的速度是否满足无滑移 |
| 幂等差 | 对同一代表场再投影所得修正差 | 投影重复性 |
| 散度与法向跳跃 | 叶内速度多项式、细边迹减限制后的粗边迹 | 局部质量守恒与界面通量匹配 |

`diagnose_tree` 按节点统计，打开观测时 `certify_state` 还会逐叶计算 Chebyshev 系数界。对迹差 $e(\xi)=\sum a_iT_i(\xi)$，有 $|e(\xi)|\le\sum|a_i|$，故可检查整条边，包含两端。对散度用二维系数绝对值和，并带上 $2/h_b$。这些量检查离散残差，不能替代与独立参考解的场误差比较。

### 7.8 动能和热量应该守恒到什么程度 {#s7.8}

定义 $\langle f,g\rangle=\int_Dfg\,dX$，$\mathscr K=\frac12\int_D|\boldsymbol u|^2\,dX$，$\mathscr H=\int_D\theta\,dX$。用速度点乘扰动动量方程。对流项为 $\nabla\cdot(\boldsymbol u|\boldsymbol u|^2/2)$，压力项为 $-\nabla\cdot(p\boldsymbol u)$，因为 $\nabla\cdot\boldsymbol u=0$。积分后周期边相消，固壁通量为零。黏性项逐分量分部积分，边界项由 $\boldsymbol u=0$ 消失。因此

<div id="eq-7.2" markdown="1">
$$
\frac{d\mathscr K}{dt}=\mathrm{Ra}\,d\,\langle w,\theta\rangle
-d\int_D\left(|\nabla u|^2+|\nabla w|^2\right)dX .
\tag{7.2}
$$
</div>

对温度扰动方程积分，输运项净通量为零，$\int_Dw\,dX=\int_0^1\bar w\,dz=0$，故仅留下 $\int_0^1[\theta_z(x,1)-\theta_z(x,0)]\,dx$。以向上为正，定义 $Nu_j=-\int_0^1T_z(x,j)\,dx=1-\int_0^1\theta_z(x,j)\,dx$。相减得

<div id="eq-7.3" markdown="1">
$$
\frac{d\mathscr H}{dt}=Nu_0-Nu_1 .
\tag{7.3}
$$
</div>

把[式（7.2）](#eq-7.2)或（7.3）右端记作 $P(t)$，相应储量记作 $E$。可计算 $E^{n+1}-E^n-\mathcal I_{[t_n,t_{n+1}]}P$，其中 $\mathcal I$ 是选用的时间求积规则。若用等步长连续三个输出点检查双步收支，Simpson 近似为 $h(P_n+4P_{n+1}+P_{n+2})/3$。得到的差包含时间求积、推进、空间投影及换树误差。动能与扰动总热量在受迫系统里都可能变化，单看储量是否恒定没有判别力。

全程误差的归一化也会影响判断。记 $W=\mathrm{Ra}\,d\,\langle w,\theta\rangle$，$D_v=d\|\nabla\boldsymbol u\|_2^2$，$Q=Nu_0-Nu_1$，$\mathcal I$ 为复合 Simpson 求积，$\Delta$ 表示终值减初值。`scripts/tables.py:250–304` 使用

$$
\varepsilon_K=\frac{|\Delta\mathscr K+\mathcal I D_v-\mathcal I W|}
{\max(|\Delta\mathscr K|,\mathcal I(|W|),\mathcal I D_v)},\qquad
\varepsilon_H=\frac{|\Delta\mathscr H-\mathcal I Q|}
{\max(|\Delta\mathscr H|,\mathcal I(|Q|))} .
$$

零分母按零处理。这个归一化避免大量浮力输入和黏性损耗相互抵消时仅用很小的动能净变化作分母。程序的该项后处理要求等步长且步数为偶数。

### 7.9 线性复杂度需要哪些附加条件 {#s7.9}

记 $N$ 为活动叶数，$S$ 为诱导段数，$m_b=8N_b,\ m_t=8N_t^{\rm wall}$ 为两壁未降维节点数，$L$ 为实际面板到叶的连接数，$U$ 为独立几何数。这里上壁面板数特写作 $N_t^{\rm wall}$，以区别于时间步数。设 $J$ 是所有叶覆盖的诱导段个数之和，$\ell_{\max}$ 是最深层级。

| 环节 | 直接从实现读出的代价 | 需要留意的条件 |
|---|---|---|
| 逐叶固定阶运算 | 每轮 $O(N)$ | 局部阶数保持不变 |
| 诱导段与平均流 | 端点标记 $O(N+2^{\ell_{\max}})$，逐叶查找及限制 $O(N\log S+J)$，两张一维稠密热矩阵存储与作用 $O(S^2)$ | 局部深层加密时 $S$ 常较小，不能由 2:1 平衡直接推出 $S^2=O(N)$ |
| 热双层势 | 使用已有表一次为 $O(L)$，存储 $O(L+U)$ | 每种几何有四张固定尺寸表。建连接时逐个筛选面板，复用几何也有查找成本 |
| 热与泊松黑箱 | 固定精度按线性调用模型估计 | 真实常数还取决于掩码、热滞后和树形 |
| 同壁预条件构建 | 单壁 $m_j\times m_j$ 数组先装配后分层压缩 | 矩阵初始化和峰值存储已有二次项，压缩秩及稠密回退决定分解成本 |
| 迭代求解 | $k$ 次算子和预条件作用，另有 $O(k^2m)$ 正交化 | $k$ 受精度、预条件质量和工况影响 |

`make_partition` 每次都要处理最深层标记；`prepare_mean` 的矩阵维数是 $8S$；`rb_fast_blocks.f90:444–473` 先分配单壁方阵再调用分层分解。已有实现能以较少次数调用线性树算子。要把这一点提升为全算法逐步 $O(N)$ 定理，还须控制表的建立、平均流、分层求解、迭代步数及重网格频率。尤其当细化沿壁集中时，壁节点数可能与叶数同阶。

### 7.10 证据范围与尚待验证的问题 {#s7.10}

本版对照 `build/opt/manifest.json` 检查了其中 45 项本地源文件记录及 14 项二进制记录的 SHA-256，并运行已有优化构建中的四个专项检查。下表是本次运行的输出摘录。

| 测试程序 | 选取的核查量 | 结果 |
|---|---|---|
| `rb_check_tree_velocity` | 394 叶，散度、法向跳跃、壁面速度 | $3.32\times10^{-11}$、$6.68\times10^{-14}$、$6.82\times10^{-16}$ |
| `rb_check_mean_flow` | 平均流扩散误差、应力导数误差 | $1.35\times10^{-14}$、$2.16\times10^{-11}$ |
| `rb_check_wall_panels` | 254 个壁自由度，重建两次后的累计最大投影残差分量 | $2.85\times10^{-15}$ |
| `check_wall_kernel` | 周期核对 41 个平移项的差、方向还原对显式矩阵的差 | $4.68\times10^{-16}$、$0$ |

四项测试均通过。它们覆盖具体网格与数据。以下三件事仍需另外论证。

1. **离散可解性。** [第 2.7 节](#s2.7)的能量唯一性与[式（3.11）](#eq-3.11)的正性均不能直接给出 $C_hK_hR_*$ 在任意树和步长下的最小奇异值下界。小规模时可逐列组装该矩阵，扫描步长和壁面分辨率。
2. **全局收敛阶。** Radau 的局部余项不包含启动正则性、解壁面系统时的误差放大以及换树误差。应把固定树时间细化、固定细时间步的空间细化和相同物理时刻的换树前后差分别记录。
3. **粗化与物理积分。** 保留下来的低阶离散模态和物理面积积分是不同的线性泛函。若研究要求逐次严格守恒，应另行检查合并前后各目标矩，并同时记录再次闭合带来的变化。

## 附录 A　符号与源码索引 {#chA}

按“物理量 → 离散状态 → 调用位置”查找。时间序号 $n$ 从零开始，程序循环变量 `step` 或 `i` 从一开始。文中[式（2.7）](#eq-2.7)、[式（2.8）](#eq-2.8)与原报告同号，其余编号以本文为准。

### A.1 符号与约定 {#sA.1}

| 符号 | 数学含义 | 代码中的对应物 |
|---|---|---|
| $d=\mathrm{Pr},\,h,\,s=\tau/h$ | 黏性扩散系数、步长、步内时间比例 | `pr, dt` 与时间核局部变量 `s` |
| $\zeta,\ \omega,\ \bar u$ | 总涡量、零均值涡量、平均水平流 | 总涡量由代表场和一维量恢复，平均流存入 `bar` |
| $F,\ \chi,\ \omega_h=F+\chi$ | [第 4 章](#ch4)的代表场、零均值修正、波动涡量 | `q(:,:,1), lift` |
| $\theta,\ \psi_{\rm 2D},\ \boldsymbol u$ | 温度扰动、未叠加一维提升的泊松势、恢复速度 | `q(:,:,2), psi, vel` |
| $\mu=-g$ | 报告外法向密度与本文壁值的换算 | `close_wall` 的 `mu` 按 $g$ 的方向 |
| $g^n,\ B,\ g_*$ | 本步左端历史、启动系数、本步右端待求壁值 | `hist(:,:,1), hist(:,:,2), mu` |
| $\mathsf T,\mathsf E$ | 面板原始节点到正交坐标及其逆向还原 | `to_dof, from_dof` |
| $C_h,\ K_h,\ R_*$ | 正交壁迹、带源投影的泊松逆、待求密度的热层映射 | `wall_trace, poisson, panel_potential` |
| $A_h,\ P_h,\ b_h$ | 残差算子、右预条件矩阵、已知滑移的相反数 | `close_wall` 内的乘积、`solve_block` 与 `b` |

[第 6 章](#ch6)条带核的局部变量 $d,t$ 表示两个方向的距离。第 5、6 章 $N_t$ 表示上壁面板数，[第 7 章](#ch7)的 $N_t$ 表示时间步数。[式（3.9）](#eq-3.9)中的 $R^{(2)}$ 仅固定了第二个时间形函数，[第 5 章](#ch5)后的 $R_*$ 还包含壁面坐标还原和空间求积。

### A.2 从公式到程序 {#sA.2}

| 问题 | 源码入口 | 正文 |
|---|---|---|
| 哪些量在步初传播，哪些需要校正 | `rb_vs_solver.f90` · `run_vs / interpolate_load` | [第 3.2 节](#s3.2)、[第 7.4 节](#s7.4) |
| 体积热传播的近壁修正 | `rb_vs_heat.f90` · `prepare_volume / volume_finish` | [第 3.4 节](#s3.4) |
| 启动系数、历史列与待求列 | `rb_vs_wall.f90` · `initial_density / close_wall` | [第 3.5 节](#s3.5)至[第 3.8 节](#s3.8) |
| 投影和过采样 | `rb_vs_cheb.f90` · `mass_projection / project16` | [第 4.1 节](#s4.1)、[第 4.9 节](#s4.9) |
| 平均投影与原函数 | `rb_profiles.f90` · `project_zero / stream_lift` | [第 4.3 节](#s4.3)至[第 4.5 节](#s4.5) |
| 悬挂边限制与速度恢复 | `rb_compatible.f90` · `match_faces / tree_velocity` | [第 4.7 节](#s4.7)、[第 4.8 节](#s4.8) |
| 非线性与换树 | `rb_vs_transport.f90`、`rb_vs_mesh.f90` | [第 4.9 节](#s4.9)、[第 4.10 节](#s4.10) |
| 时间形函数与面板积分 | `rb_wall_panels.f90` · `layer_table / panel_potential` | [第 5.6 节](#s5.6)至[第 5.9 节](#s5.9) |
| 近远场与分裂预条件 | `rb_fast_blocks.f90`、`rb_wall_blocks.f90`、`rb_hierarchical.f90` | [第 6.4 节](#s6.4)至[第 6.9 节](#s6.9) |
| 代数约束与积分收支 | `rb_invariants.f90`、`rb_vs_transport.f90`、`scripts/tables.py` | [第 7.7 节](#s7.7)、[第 7.8 节](#s7.8) |

### A.3 与原报告对读时需要留意的细节 {#sA.3}

- **两壁常数。** 波动流函数上下壁都为零，合入平均流的总流函数在上壁取净流量。见[第 1.3 节](#s1.3)与[第 4.5 节](#s4.5)。
- **端点密度。** 正交系统求得的右端值和下步重新读取的多项式迹有不同的计算路径。见[第 3.8 节](#s3.8)。
- **界面数据。** 共形边与顶点有指定的数据提供者，悬挂位置再由粗边覆盖。见[第 4.7 节](#s4.7)。
- **粗化。** `project_children` 保留重采样后的低阶模态，物理积分是否保持须单独核对。见[第 4.10 节](#s4.10)。
- **几何复用。** 壁面热层连接的 `setup_links` 比较几何四元组。快速预条件模块另有缓存。复用机制与查找复杂度应分别分析。见[第 5.9 节](#s5.9)与[第 6.6 节](#s6.6)。
- **算子调用。** 单次闭合、一次时间步和一次换树的调用数不同。见[第 7.6 节](#s7.6)。报告中的有限算例迭代次数和加速比不构成最坏情形保证。
