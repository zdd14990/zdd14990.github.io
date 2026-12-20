---
title: 第二章：赋范空间与对偶空间
date: 2026-10-04
updated: 2026-12-20
description: 以有界多线性估计与稠密延拓为基础，建立算子空间完备性、Banach–Alaoglu 弱-* 紧性，以及序列空间对偶与有界集弱-* 坐标判据。
hide:
  - navigation
categories:
  - 分析
  - 泛函分析
tags:
  - functional-analysis
  - duality
  - weak-convergence
  - course
---

# 第二章：赋范空间与对偶空间 { #chapter-02 }

在无穷维空间中，范数拓扑足够强，能保证代数运算和积分算子的连续性，却也让闭单位球失去了紧性；弱-\* 拓扑退一步只观察每个测试向量上的配对值，换回了有界集上的紧性。本章连接这两端的桥梁只有一条：**统一范数界加上稠密测试子集上的收敛，足以把局部信息唯一延拓到全空间**。

## 1. 半范数、赋范空间与有界多线性映射 { #topic-2-3-1 }

!!! note "本章考纲范围与复习主线"

    - **核心考纲**：**§2.3**（半范数商空间、有界多线性映射与局部 Lipschitz 估计）、**§2.4**（稠密子空间延拓、定理 2.4.6 稠密测试集构造极限、算子空间与 $\ell^p(X,W)$ 及对偶空间 $V^*$ 的完备性）、**§2.6**（弱-\* 拓扑、稠密测试判据、Banach–Alaoglu 定理与可分前对偶闭单位球可度量化）、**§2.8**（**两项必会证明**：为何 $1<p\le\infty$ 时 $\ell^p(X)\simeq(\ell^q(X))^*$，以及为何 $\ell^p$ 有界集上弱-\* 收敛等价于逐点收敛）。
    - **免考延伸**：原讲义 §2.1（变分与初等动机）、§2.2（经典 Fourier 与区间初等弱-\* 例）、§2.5（多线性柯里化）、§2.7（$L^p$ 弱-\* 累积判据与 Lusin 有界逼近）、§2.9（Helly 选择定理与 Stieltjes 极限）、§2.10（有限原子测度逼近）不在期末考试范围内，统一收束于本章 §5 折叠框供查阅。

在线性空间上测量误差时，像 $L^p$ 函数按点态定义的积分范数最初只是半范数（零测集上非零的函数积分为零）。商去零半范数子空间，是把退化度量变成真正范数的标准步骤；第三章与第四章 GNS 构造对半正定内积也会做完全平行的商空间操作。

!!! definition "定义：半范数、范数与 Banach 空间（§2.3.1, §2.3.5）"

    设 $V$ 是 $\mathbb F$（$\mathbb R$ 或 $\mathbb C$）上的向量空间。映射 $\|\cdot\|:V\to[0,\infty)$ 称为**半范数**，若对任意 $a\in\mathbb F$ 与 $u,v\in V$ 满足：

    $$
    \|av\|=|a|\,\|v\|,\qquad \|u+v\|\le\|u\|+\|v\|.
    $$

    若进一步由 $\|v\|=0$ 可推出 $v=0$，则称为**范数**。完备的赋范空间（即每个关于距离 $d(u,v)=\|u-v\|$ 的 Cauchy 列都在空间内收敛）称为 **Banach 空间**。

!!! theorem "命题：商去半范数的零空间（命题 2.3.4）"

    设 $\|\cdot\|$ 是 $V$ 上的半范数，则零空间 $V_0=\{v\in V:\|v\|=0\}$ 是线性子空间，且商空间 $V/V_0$ 上由

    $$
    \|v+V_0\|:=\|v\|
    $$

    唯一良定义出一个范数。

??? proof "证明"

    若 $u,v\in V_0$，由齐次性与三角不等式有 $\|au\|=|a|\|u\|=0$ 及 $0\le\|u+v\|\le\|u\|+\|v\|=0$，故 $V_0$ 是线性子空间。若 $v-w\in V_0$，则 $\|v\|\le\|w\|+\|v-w\|=\|w\|$，交换 $v,w$ 得 $\|v\|=\|w\|$，说明商映射良定义。齐次性与三角不等式直接继承自 $V$，而 $\|v+V_0\|=0\iff v\in V_0\iff v+V_0=0_{V/V_0}$，故为范数。

线性结构把“连续性”这一拓扑概念简化成了代数缩放估计：只要在原点附近被挡住，就能靠齐次性推到全空间。对多线性映射（如算子复合、双线性配对），需要每个变量各提供一个范数因子。

!!! definition "定义：有界多线性映射与连续对偶（§2.3.6–2.3.7）"

    设 $V_1,\ldots,V_N,W$ 为赋范空间。固定其余变量后对每个变量都线性的映射 $T:V_1\times\cdots\times V_N\to W$ 称为 $N$-重**多线性映射**。定义其算子范数为

    $$
    \|T\|:=\sup_{\|v_1\|\le 1,\ldots,\|v_N\|\le 1}\|T(v_1,\ldots,v_N)\|.
    $$

    当 $\|T\|<\infty$ 时称 $T$ **有界**，等价于对一切 $(v_1,\ldots,v_N)$ 有

    $$
    \|T(v_1,\ldots,v_N)\|\le \|T\|\prod_{j=1}^N\|v_j\|.
    $$

    全体有界多线性映射记为 $\mathcal L(V_1\times\cdots\times V_N,W)$。当 $N=1$ 时记为有界线性算子空间 $\mathcal L(V,W)$，$\mathcal L(V):=\mathcal L(V,V)$；连续线性对偶空间定义为 $V^*:=\mathcal L(V,\mathbb F)$。

!!! theorem "命题：多线性映射连续性与有界性的等价刻画（命题 2.3.10）"

    对多线性映射 $T:V_1\times\cdots\times V_N\to W$，以下五条等价：

    1. $T$ 在 $V_1\times\cdots\times V_N$ 上处处（联合）连续；
    2. $T$ 在原点 $(0,\ldots,0)$ 处连续；
    3. $T$ 有界（$\|T\|<\infty$）；
    4. $T$ 在每个有界乘积球 $\overline B_{V_1}(0,R)\times\cdots\times\overline B_{V_N}(0,R)$ 上 Lipschitz 连续；
    5. $T$ 在单位乘积球上 Lipschitz 连续。

    特别地，当有界时，在半径 $R$ 的闭球乘积上对任意 $u_\bullet,v_\bullet$ 有望远镜估计：

    $$
    \|T(u_1,\ldots,u_N)-T(v_1,\ldots,v_N)\|
    \le \|T\|\,R^{N-1}\sum_{j=1}^N\|u_j-v_j\|.
    $$

??? proof "证明"

    $(1)\Rightarrow(2)$ 与 $(4)\Rightarrow(5)\Rightarrow(2)$ 显然。

    $(2)\Rightarrow(3)$：由原点处连续，存在 $\delta>0$，使当各 $\|z_j\|\le\delta$ 时 $\|T(z_1,\ldots,z_N)\|\le 1$。若某个 $v_j=0$，多线性性使 $T(v_\bullet)=0$，不等式自动成立；若各 $v_j\ne 0$，代入 $z_j=\delta v_j/\|v_j\|$，由多线性齐次性提出系数即得 $\|T(v_\bullet)\|\le \delta^{-N}\prod_{j=1}^N\|v_j\|$，故 $\|T\|\le\delta^{-N}<\infty$。

    $(3)\Rightarrow(4)\Rightarrow(1)$：设各 $\|u_j\|\le R,\ \|v_j\|\le R$。逐个替换变量作望远镜拆分：

    $$
    T(u_1,\ldots,u_N)-T(v_1,\ldots,v_N)
    =\sum_{j=1}^N T(v_1,\ldots,v_{j-1},u_j-v_j,u_{j+1},\ldots,u_N).
    $$

    对第 $j$ 项应用多线性界，其余 $N-1$ 个变量的范数均不超过 $R$，直接得到 $\|T\|R^{N-1}\sum_{j=1}^N\|u_j-v_j\|$。该估计同时给出有界球上的 Lipschitz 性与全空间每一点处的联合连续性。

!!! theorem "推论：有界线性算子的核是闭子空间（推论 2.3.11）"

    若 $T\in\mathcal L(V,W)$，则 $\ker T=\{v\in V:Tv=0\}$ 是 $V$ 的闭线性子空间。

??? proof "证明"

    线性性保证 $\ker T$ 为线性子空间；因 $T$ 连续，$\ker T=T^{-1}(\{0\})$ 是单点闭集 $\{0\}$ 的原像（或由 $v_\alpha\in\ker T,\ v_\alpha\to v\implies Tv=\lim_\alpha Tv_\alpha=0$），故为闭集。

!!! example "算子是否有界取决于空间所配的范数"

    求导算子 $D:u\mapsto u'$ 作为 $C^1([0,1])\to C([0,1])$（定义域配范数 $\|u\|_{C^1}=\|u\|_\infty+\|u'\|_\infty$）是有界算子，$\|Du\|_\infty\le \|u\|_{C^1}$；但若定义域改配一致范数 $\|\cdot\|_\infty$，取 $u_n(x)=\sin(nx)$，则 $\|u_n\|_\infty=1$ 而 $\|Du_n\|_\infty=n\to\infty$，$D$ 无界。脱离空间范数空谈“微分算子连续或不连续”没有意义。

## 2. 稠密子空间延拓与算子空间的完备性 { #topic-2-4-2 }

在分析中构造算子或泛函（如 Fourier 变换、函数演算、Sobolev 迹）时，通常只在容易算的稠密子空间（如 $C_c^\infty$、有限支集序列、多项式）上直接写出表达式。何时能唯一搬到全空间？答案：**稠密性负责唯一性与保范数，目标空间的完备性负责极限存在**，而定义域空间本身不必完备。

做多线性延拓时，先留意一个看似不起眼却在估计半径 $R$ 时必不可少的小事实：

!!! note "闭球稠密性（注 2.4.1）"

    若线性子空间 $U\subset V$ 在 $V$ 中稠密，则对任意半径 $R>0$，$U$ 中的闭球 $\overline B_U(0,R)=\{u\in U:\|u\|\le R\}$ 在 $\overline B_V(0,R)$ 中稠密。事实上，任取 $v\in\overline B_V(0,R)$，先取 $u_n\in U$ 使 $u_n\to v$；若 $\|u_n\|>R$，令 $\widetilde u_n=\frac{R}{\|u_n\|}u_n\in\overline B_U(0,R)$，因 $\lim_n\max(1,\|u_n\|/R)=1$，仍有 $\widetilde u_n\to v$。这保证多线性望远镜估计中的逼近点可以始终锁在同一个半径 $R$ 的球内。

!!! theorem "定理：稠密子空间上的多线性延拓（定理 2.4.2 与推论 2.4.3）"

    设 $U_j\subset V_j$（$j=1,\ldots,N$）是稠密线性子空间，且**靶空间 $W$ 是 Banach 空间**。则限制映射

    $$
    \mathcal L(V_1\times\cdots\times V_N,W)\longrightarrow \mathcal L(U_1\times\cdots\times U_N,W),\qquad \widetilde T\longmapsto \widetilde T|_{U_1\times\cdots\times U_N}
    $$

    是线性等距同构。特别地，取 $N=1,\ W=\mathbb F$，任意稠密子空间 $U\subset V$ 满足 $V^*\simeq U^*$（线性等距同构）。

??? proof "证明"

    给定 $T\in\mathcal L(U_1\times\cdots\times U_N,W)$。任取 $v_\bullet=(v_1,\ldots,v_N)\in V_1\times\cdots\times V_N$，令 $R=\max_j\|v_j\|+1$。由闭球稠密性（注 2.4.1），可选序列 $u_{j,n}\in\overline B_{U_j}(0,R)$ 使 $u_{j,n}\to v_j$。由命题 2.3.10 的望远镜估计，

    $$
    \|T(u_{1,n},\ldots,u_{N,n})-T(u_{1,m},\ldots,u_{N,m})\|
    \le \|T\|\,R^{N-1}\sum_{j=1}^N\|u_{j,n}-u_{j,m}\|\longrightarrow 0\quad(n,m\to\infty),
    $$

    故 $(T(u_{\bullet,n}))$ 是 $W$ 中的 Cauchy 列。因 $W$ 完备，极限 $\widetilde T(v_\bullet):=\lim_{n\to\infty}T(u_{\bullet,n})\in W$ 存在；若另取一组逼近列 $u'_{j,n}\to v_j$，交错合并或再用一次望远镜估计可知极限与逼近列选取无关。

    对多线性等式和范数界 $\|T(u_{\bullet,n})\|\le\|T\|\prod_j\|u_{j,n}\|$ 取 $n\to\infty$ 极限，即得 $\widetilde T$ 多线性且 $\|\widetilde T\|\le\|T\|$；又因 $\widetilde T$ 在 $U_\bullet$ 上还原 $T$，反向不等式 $\|T\|\le\|\widetilde T\|$ 显然成立，故 $\|\widetilde T\|=\|T\|$。连续映射在稠密子集 $U_1\times\cdots\times U_N$ 上取值相同则处处相等，给出唯一性。

同样的一步望远镜估计，还能用来判断一族**一致有界**的算子网何时逐点收敛：

!!! theorem "定理：一致有界多线性映射网的稠密测试判据（命题 2.4.5 与定理 2.4.6）"

    设子集 $E_j\subset V_j$ 的线性张成 $\operatorname{Span}E_j$ 在 $V_j$ 中稠密（$j=1,\ldots,N$），网 $(T_\alpha)\subset\mathcal L(V_1\times\cdots\times V_N,W)$ **一致有界**：$\sup_\alpha\|T_\alpha\|=C<\infty$。

    1. **判定已知极限**：若 $T\in\mathcal L(V_1\times\cdots\times V_N,W)$，且对所有 $(e_1,\ldots,e_N)\in E_1\times\cdots\times E_N$ 有 $T_\alpha(e_\bullet)\to T(e_\bullet)$，则对全空间一切 $v_\bullet\in V_1\times\cdots\times V_N$ 都有 $T_\alpha(v_\bullet)\to T(v_\bullet)$。
    2. **构造未知极限**：若**靶空间 $W$ 完备**，且对每个 $(e_1,\ldots,e_N)\in E_1\times\cdots\times E_N$ 极限 $\lim_\alpha T_\alpha(e_\bullet)$ 在 $W$ 中存在，则存在唯一的 $T\in\mathcal L(V_1\times\cdots\times V_N,W)$ 使 $T_\alpha\to T$ 在全空间逐点成立，且算子范数满足下半连续估计

    $$
    \|T\|\le\liminf_\alpha\|T_\alpha\|.
    $$

??? proof "证明"

    **(1)** 由多线性性，逐点收敛从 $E_1\times\cdots\times E_N$ 自动扩展到稠密线性子空间乘积 $U_1\times\cdots\times U_N$（其中 $U_j=\operatorname{Span}E_j$）。固定任意 $v_\bullet$，取 $R=\max_j\|v_j\|+1$。任给 $\varepsilon>0$，由注 2.4.1 可选 $u_j\in\overline B_{U_j}(0,R)$ 使

    $$
    (C+\|T\|)R^{N-1}\sum_{j=1}^N\|v_j-u_j\|<\frac{\varepsilon}{2}.
    $$

    固定这组 $u_\bullet$，拆三角形并用望远镜估计：

    $$
    \|T_\alpha(v_\bullet)-T(v_\bullet)\|
    \le \|T_\alpha(v_\bullet)-T_\alpha(u_\bullet)\|+\|T_\alpha(u_\bullet)-T(u_\bullet)\|+\|T(u_\bullet)-T(v_\bullet)\|
    <\frac{\varepsilon}{2}+\|T_\alpha(u_\bullet)-T(u_\bullet)\|.
    $$

    因 $u_\bullet\in U_\bullet$，当 $\alpha$ 充分大时后一项也小于 $\varepsilon/2$，故 $T_\alpha(v_\bullet)\to T(v_\bullet)$。

    **(2)** 先在 $U_1\times\cdots\times U_N$ 上定义 $S(u_\bullet)=\lim_\alpha T_\alpha(u_\bullet)$。原网中的多线性等式保证该极限存在、与线性组合表示方式无关且多线性；对任意单位球向量及共尾指标取极限得 $\|S(u_\bullet)\|\le (\liminf_\alpha\|T_\alpha\|)\prod_j\|u_j\|$。因 $W$ 完备，定理 2.4.2 将 $S$ 保范数唯一延拓为全空间上的 $T$，满足 $\|T\|=\|S\|\le\liminf_\alpha\|T_\alpha\|$，再代入 (1) 即得全空间逐点收敛。

!!! theorem "定理：算子空间、向量序列空间与对偶空间的完备性（§2.4.8–2.4.11）"

    设靶空间 $W$ 是 Banach 空间，则：

    1. 多线性算子空间 $\mathcal L(V_1\times\cdots\times V_N,W)$ 在算子范数下是 Banach 空间（无需 $V_j$ 完备）；
    2. 特别地，任意赋范空间 $V$ 的连续对偶 $V^*=\mathcal L(V,\mathbb F)$ **永远是 Banach 空间**；
    3. 任意指标集 $X$ 上的向量值序列空间 $\ell^p(X,W)$（$1\le p\le\infty$，$p<\infty$ 按有限子集无序和定义 $\|f\|_p=(\sum_{x\in X}\|f(x)\|^p)^{1/p}$）均是 Banach 空间。

??? proof "证明"

    **(1)–(2)** 设 $(T_n)$ 是 $\mathcal L(V_1\times\cdots\times V_N,W)$ 中的算子范数 Cauchy 列。对每个 $v_\bullet$，$\|T_n(v_\bullet)-T_m(v_\bullet)\|\le\|T_n-T_m\|\prod_j\|v_j\|$，故 $(T_n(v_\bullet))$ 是完备空间 $W$ 中的 Cauchy 列，定义逐点极限 $T(v_\bullet)=\lim_n T_n(v_\bullet)$。多线性性由逐点极限保持。任给 $\varepsilon>0$，取 $N_0$ 使 $n,m\ge N_0$ 时 $\|T_n-T_m\|\le\varepsilon$；对任意 $\|v_j\|\le 1$，在 $\|T_n(v_\bullet)-T_m(v_\bullet)\|\le\varepsilon$ 中令 $m\to\infty$，得 $\|T_n(v_\bullet)-T(v_\bullet)\|\le\varepsilon$。对单位乘积球取上确界，知 $T-T_n$ 有界（从而 $T$ 有界）且 $\|T_n-T\|\le\varepsilon$，算子范数收敛成立。取 $N=1,W=\mathbb F$ 即得 $V^*$ 完备。

    **(3)** 设 $(f_n)$ 是 $\ell^p(X,W)$ 的 Cauchy 列。因单点坐标满足 $\|f_n(x)-f_m(x)\|\le\|f_n-f_m\|_p$，由 $W$ 完备得逐坐标极限 $f(x)=\lim_n f_n(x)$。对 $p<\infty$ 及任意有限子集 $F\subset X$，当 $n,m\ge N_0$ 时 $\sum_{x\in F}\|f_n(x)-f_m(x)\|^p\le\varepsilon^p$；先在有限和内令 $m\to\infty$，再对全体有限集 $F$ 取上确界，得 $\|f_n-f\|_p\le\varepsilon$ 且 $f=f_n-(f_n-f)\in\ell^p(X,W)$。$p=\infty$ 时将有限和换成坐标上确界即可。

!!! note "完备性与有限维/无穷维分水岭"

    - **靶空间完备 vs 定义域完备**：本章延拓定理与算子空间完备性只要求**靶空间**完备；定义域完备的作用要到闭值域估计（第三章）、无界闭算子（第六章）和 Baire 纲定理（第十章）才会显现。
    - **有限维 vs 无穷维球紧性**：有限维空间与 $\mathbb F^d$ 同构，所有范数等价且闭单位球紧；但在任意无穷维赋范空间中，第八章 §4 将证明的 **Riesz 引理**可构造两两距离大于 $1/2$ 的单位向量列，导致闭单位球在范数拓扑下**绝不可能紧**。这正是下面引入弱-\* 拓扑的根本原因。

## 3. 弱-\* 拓扑、紧性与可度量化 { #topic-2-6-1 }

既然无穷维对偶球在算子范数下不紧，我们把收敛要求减弱为“在原空间每个固定向量上的数值配对都收敛”。

!!! definition "定义：弱-\* 拓扑 $\sigma(V^*,V)$（定义 2.6.1）"

    设 $V$ 为赋范空间。通过单射 $\varphi\mapsto (\varphi(v))_{v\in V}\in\mathbb F^V$ 从乘积空间诱导到 $V^*$ 上的子空间拓扑称为**弱-\* 拓扑**，记作 $\sigma(V^*,V)$。它是使全体求值映射 $\varphi\mapsto\varphi(v)$（$v\in V$）连续的最弱拓扑，也是 Hausdorff 拓扑。

    网 $(\varphi_\alpha)\subset V^*$ **弱-\* 收敛**于 $\varphi\in V^*$（记作 $\varphi_\alpha\overset{*}{\rightharpoonup}\varphi$），当且仅当对**每一个** $v\in V$ 都有 $\varphi_\alpha(v)\to\varphi(v)$。

将定理 2.4.6 专门用于 $N=1, W=\mathbb F$，立刻得到弱-\* 收敛最常用的“一致有界 + 稠密测试”法则，以及范数的弱-\* 下半连续性：

!!! theorem "定理：弱-\* 收敛的稠密测试判据与范数下半连续性（定理 2.6.2, 命题 2.6.4）"

    1. **稠密测试判据**：设 $E\subset V$ 的线性张成在 $V$ 中稠密，且泛函网 $(\varphi_\alpha)\subset V^*$ 满足**一致范数界** $\sup_\alpha\|\varphi_\alpha\|=C<\infty$。则 $(\varphi_\alpha)$ 在 $V^*$ 中弱-\* 收敛当且仅当对每个 $e\in E$ 数值极限 $\lim_\alpha\varphi_\alpha(e)$ 存在；此时极限泛函 $\varphi\in V^*$ 由在 $E$ 上的极限值唯一确定。
    2. **范数弱-\* 下半连续性**：若 $\varphi_\alpha\overset{*}{\rightharpoonup}\varphi$，则

    $$
    \|\varphi\|\le\liminf_\alpha\|\varphi_\alpha\|.
    $$

    特别地，每个闭球 $\overline B_{V^*}(0,R)=\bigcap_{v\in V}\{\varphi\in V^*:|\varphi(v)|\le R\|v\|\}$ 都是弱-\* 闭集。

??? proof "证明"

    **(1)** 直接由定理 2.4.6 取 $N=1,W=\mathbb F$ 得到。必须注意：若去掉一致范数界 $\sup_\alpha\|\varphi_\alpha\|<\infty$，仅凭稠密子集上逐点收敛无法推出全空间弱-\* 收敛（例如 $\ell^2$ 中 $\varphi_n=n e_n$ 在一切有限支集序列上最终为 $0$，但在 $v=\sum_{k=1}^\infty k^{-1}e_k\in\ell^2$ 上 $\varphi_n(v)=1\nrightarrow 0$）。

    **(2)** 对任意 $\|v\|\le 1$，$|\varphi(v)|=\lim_\alpha|\varphi_\alpha(v)|\le\liminf_\alpha\|\varphi_\alpha\|$，再对 $\|v\|\le 1$ 取上确界即得 $\|\varphi\|\le\liminf_\alpha\|\varphi_\alpha\|$。

!!! note "稠密子空间诱导的弱-\* 拓扑（注 2.6.3）"

    若 $U\subset V$ 是稠密线性子空间，推论 2.4.3 给出等距同构 $V^*\simeq U^*$。由定理 2.6.2(1)，在**任意有界球** $\overline B_{V^*}(0,R)$ 上，$\sigma(V^*,V)$ 与只用 $U$ 测试的 $\sigma(V^*,U)$ 诱导**完全相同**的拓扑；但在无界的全空间 $V^*$ 上，$\sigma(V^*,U)$ 严格弱于 $\sigma(V^*,V)$。

!!! theorem "定理：Banach–Alaoglu 定理（定理 2.6.5）"

    任意赋范空间 $V$（无需完备）的对偶闭单位球 $\overline B_{V^*}(0,1)=\{\varphi\in V^*:\|\varphi\|\le 1\}$ 在弱-\* 拓扑 $\sigma(V^*,V)$ 下是紧 Hausdorff 空间。

??? proof "证明"

    对每个 $v\in V$，令紧圆盘 $D_v=\{z\in\mathbb F:|z|\le\|v\|\}$。由第一章 Tychonoff 定理，乘积空间 $P=\prod_{v\in V}D_v$ 是紧 Hausdorff 空间。

    映射 $\Phi:\overline B_{V^*}(0,1)\to P$，$\Phi(\varphi)=(\varphi(v))_{v\in V}$ 是到其像集上的同胚（弱-\* 拓扑正是由乘积拓扑诱导）。像集 $\Phi(\overline B_{V^*}(0,1))$ 恰由所有满足闭代数约束的坐标族 $z=(z_v)_{v\in V}\in P$ 组成：

    $$
    z_{u+w}-z_u-z_w=0,\qquad z_{au}-a z_u=0\qquad(\forall u,w\in V,\ a\in\mathbb F).
    $$

    因单坐标投射 $z\mapsto z_v$ 连续，每个等式都定义 $P$ 中的闭集，它们关于全部 $(u,w,a)$ 的交集仍是紧空间 $P$ 的闭子集，从而紧。故 $\overline B_{V^*}(0,1)$ 弱-\* 紧。

一般 Banach–Alaoglu 定理在不可分空间上只能保证有界泛函网存在弱-\* 收敛**子网**；一旦原空间 $V$ 可分，闭单位球上的弱-\* 拓扑就能用显式度量刻画，恢复序列紧性：

!!! theorem "命题：可分空间对偶闭单位球的弱-\* 可度量化（命题 2.6.6）"

    设赋范空间 $V$ 可分，$(v_j)_{j=1}^\infty$ 是 $V$ 中的可数稠密子集。则在闭单位球 $B^*=\overline B_{V^*}(0,1)$ 上，公式

    $$
    d(\varphi,\psi):=\sum_{j=1}^\infty 2^{-j}\frac{|(\varphi-\psi)(v_j)|}{1+|(\varphi-\psi)(v_j)|}
    $$

    定义一个度量，且该度量诱导的拓扑恰与弱-\* 拓扑 $\sigma(V^*,V)|_{B^*}$ 一致。因此 $(B^*,\text{weak-*})$ 第二可数且**序列紧**（每个有界泛函列都有弱-\* 收敛子列）。

??? proof "证明"

    级数每项不超过 $2^{-j}$，一致收敛；对称性与三角不等式由单调凹函数 $t\mapsto t/(1+t)$ 保证。若 $d(\varphi,\psi)=0$，则 $\varphi,\psi$ 在稠密集 $\{v_j\}$ 上相等，连续性给出 $\varphi=\psi$，故 $d$ 是度量。

    在 $B^*$ 上，$d(\varphi_\alpha,\varphi)\to 0$ 当且仅当对每个 $j$ 有 $\varphi_\alpha(v_j)\to\varphi(v_j)$（正向逐项比较第 $j$ 项；反向先取大 $J$ 使尾和 $\sum_{j>J}2^{-j}<\varepsilon/2$，再控前 $J$ 项）。因 $\sup_\alpha\|\varphi_\alpha\|\le 1$ 且 $\{v_j\}$ 在 $V$ 中稠密，由定理 2.6.2(1) 知“每个 $v_j$ 上收敛”等价于“全空间 $V$ 上弱-\* 收敛”。故 $d$ 诱导 $B^*$ 上的弱-\* 拓扑。紧度量空间自动第二可数且列紧（亦可在 $\{v_j\}$ 上直接用 Cantor 对角线法抽子列而不依赖选择公理版的 Tychonoff 定理）。

## 4. 序列空间对偶与弱-\* 坐标判据（§2.8） { #topic-2-8-1 }

本节的两个结论与证明是考纲点名必须独立写出的核心内容：

1. **为什么当 $1<p\le\infty$（$1/p+1/q=1$）时，总有 $\ell^p(X)\simeq (\ell^q(X))^*$？**（注意方向：把 $\ell^p$ 放在对偶侧，这样直接涵盖 **$p=\infty,\ q=1$**，即 $\ell^\infty\simeq(\ell^1)^*$，而排除了 $p=1,\ q=\infty$！）
2. **为什么当 $1<p\le\infty$ 时，$\ell^p(X)$ 有界集上的弱-\* 收敛与逐点（逐坐标）收敛等价？**

设 $X$ 是任意非空指标集（赋予离散拓扑后，紧集就是有限集，$C_c(X)$ 恰为全体有限支集标量函数）。所有关键差别都凝结在下面这一条稠密性上：

!!! theorem "命题：有限支集函数在 $\ell^q(X)$ 中的范数稠密性（命题 2.8.1）"

    对任意集合 $X$，有限支集函数空间 $C_c(X)$ 在 $\ell^q(X)$ 中范数稠密**当且仅当 $1\le q<\infty$**（对应共轭指数 **$1<p\le\infty$**）。当 $q=\infty$（且 $X$ 无限）时，$C_c(X)$ 在 $\ell^\infty(X)$ 中的范数闭包只是无穷远趋零函数空间 $c_0(X)\subsetneq\ell^\infty(X)$。

??? proof "证明"

    当 $1\le q<\infty$ 时，设 $g\in\ell^q(X)$，则 $\sum_{x\in X}|g(x)|^q=\sup_{F\subset X\text{ 有限}}\sum_{x\in F}|g(x)|^q<\infty$。任给 $\varepsilon>0$，存在有限集 $F_0\subset X$ 使 $\sum_{x\notin F_0}|g(x)|^q<\varepsilon^q$，于是 $g\mathbf 1_{F_0}\in C_c(X)$ 满足 $\|g-g\mathbf 1_{F_0}\|_q<\varepsilon$。

    当 $q=\infty$ 且 $X$ 无限时，常值函数 $\mathbf 1_X\in\ell^\infty(X)$ 与任意有限支集函数 $h\in C_c(X)$ 在 $X\setminus\operatorname{supp}h$ 上相差 $1$，故 $\|\mathbf 1_X-h\|_\infty\ge 1$，绝不可能范数稠密。

!!! theorem "定理：任意指标集上的对偶同构 $\ell^p(X)\simeq(\ell^q(X))^*$（命题 2.8.3, 定理 2.8.7）"

    设 $1\le p\le\infty$，$1/p+1/q=1$。定义双线性配对映射 $\Psi:\ell^p(X)\to (\ell^q(X))^*$ 为

    $$
    (\Psi f)(g):=\sum_{x\in X}f(x)g(x),\qquad f\in\ell^p(X),\ g\in\ell^q(X).
    $$

    1. 对一切 $1\le p\le\infty$，$\Psi$ 都是**线性等距嵌入**（$\|\Psi f\|_{(\ell^q)^*}=\|f\|_p$）。
    2. 当且仅当 **$1<p\le\infty$**（即 **$1\le q<\infty$**，或者 $X$ 有限）时，$\Psi$ 是满射，从而给出线性等距同构

    $$
    \ell^p(X)\simeq (\ell^q(X))^*\qquad(1<p\le\infty).
    $$

??? proof "证明（考纲必会核心步骤）"

    **第一步：证明等距性 $\|\Psi f\|=\|f\|_p$（对一切 $1\le p\le\infty$ 成立）。**
    由 Hölder 不等式，$|(\Psi f)(g)|\le\sum_{x\in X}|f(x)g(x)|\le\|f\|_p\|g\|_q$，故 $\Psi f\in(\ell^q(X))^*$ 且 $\|\Psi f\|\le\|f\|_p$。反过来验证对偶范数达到 $\|f\|_p$（不妨设 $f\ne 0$）：

    - 若 $1<p<\infty$：任取有限子集 $F\subset X$ 使 $f|_F\ne 0$，在 $F$ 上取相位抵消测试向量

      $$
      g_F(x)=\begin{cases}\overline{f(x)}\,|f(x)|^{p-2}\,\|f\mathbf 1_F\|_p^{1-p}, & x\in F\text{ 且 }f(x)\ne 0,\\ 0, & \text{其他}.\end{cases}
      $$

      直接计算知 $\|g_F\|_q^q=\|f\mathbf 1_F\|_p^{-q(p-1)}\sum_{x\in F}|f(x)|^{(p-1)q}=1$（因 $(p-1)q=p$），且 $(\Psi f)(g_F)=\|f\mathbf 1_F\|_p$。对全体有限集 $F$ 取上确界得 $\|\Psi f\|\ge\|f\|_p$。
    - 若 $p=\infty$（$q=1$）：对任意 $x_0\in X$，取单点示性测试 $g=\operatorname{sgn}(\overline{f(x_0)})\mathbf 1_{\{x_0\}}\in\ell^1(X)$（$\|g\|_1\le 1$），得 $\|\Psi f\|\ge|(\Psi f)(g)|=|f(x_0)|$；对 $x_0\in X$ 取上确界得 $\|\Psi f\|\ge\|f\|_\infty$。
    - 若 $p=1$（$q=\infty$）：对任意有限集 $F\subset X$，取 $g_F(x)=\operatorname{sgn}(\overline{f(x)})\mathbf 1_F(x)$（$\|g_F\|_\infty\le 1$），得 $\|\Psi f\|\ge\sum_{x\in F}|f(x)|$，取上确界得 $\|\Psi f\|\ge\|f\|_1$。

    **第二步：当 $1<p\le\infty$（即 $1\le q<\infty$）时证明满射性。**
    任给有界线性泛函 $\varphi\in(\ell^q(X))^*$，用单点基向量 $\delta_x=\mathbf 1_{\{x\}}\in\ell^q(X)$ 读出候选坐标函数：

    $$
    f(x):=\varphi(\delta_x),\qquad x\in X.
    $$

    先证 $f\in\ell^p(X)$ 且 $\|f\|_p\le\|\varphi\|$：对任意有限子集 $F\subset X$ 及任意支撑在 $F$ 上的测试向量 $g=\sum_{x\in F}g(x)\delta_x$，由 $\varphi$ 线性性有 $\varphi(g)=\sum_{x\in F}f(x)g(x)$。将第一步中构造的范数为 $1$ 的有限支集测试向量 $g_F\in\ell^q(X)$（对 $1<p<\infty$）或单点 $\delta_{x_0}$（对 $p=\infty,q=1$）代入 $|\varphi(g)|\le\|\varphi\|\|g\|_q$，立刻得到 $\|f\mathbf 1_F\|_p\le\|\varphi\|$（或 $|f(x_0)|\le\|\varphi\|$）。对有限集 $F$（或点 $x_0$）取上确界，即得 $f\in\ell^p(X)$ 且 $\|f\|_p\le\|\varphi\|$。

    最后证 $\varphi=\Psi f$：对一切有限支集函数 $g\in C_c(X)$，有限线性组合已给出 $\varphi(g)=(\Psi f)(g)$。因为 **$1\le q<\infty$**，命题 2.8.1 保证 **$C_c(X)$ 在 $\ell^q(X)$ 中范数稠密**；两个连续线性泛函 $\varphi$ 与 $\Psi f$ 在稠密子空间上相等，故在全空间 $\ell^q(X)$ 上恒等！（若 $p=1,q=\infty$ 且 $X$ 无限，$C_c(X)$ 在 $\ell^\infty(X)$ 中不稠密，满射在最后一步失效；第九章 Hahn–Banach 定理可构造在 $c_0(X)$ 上恒为零却非零的 $(\ell^\infty)^*$ 泛函。）

借助同构 $\Psi:\ell^p(X)\xrightarrow{\sim}(\ell^q(X))^*$（$1<p\le\infty$），我们将 $(\ell^q(X))^*$ 上的弱-\* 拓扑拉回到 $\ell^p(X)$ 上（定义 2.8.4）：$f_\alpha\overset{*}{\rightharpoonup}f$ 当且仅当对一切 $g\in\ell^q(X)$ 有 $\sum_{x\in X}f_\alpha(x)g(x)\to\sum_{x\in X}f(x)g(x)$。

!!! theorem "定理：$\ell^p$ 有界集上的弱-\* 收敛等价于逐点收敛（定理 2.8.5, 命题 2.8.6）"

    设 **$1<p\le\infty$**，$X$ 为任意集合，网 $(f_\alpha)\subset\ell^p(X)$ **一致有界**：$\sup_\alpha\|f_\alpha\|_p=C<\infty$。则：

    1. $(f_\alpha)$ 在 $\ell^p(X)\simeq(\ell^q(X))^*$ 中弱-\* 收敛，**当且仅当**它在 $X$ 的每一点处逐点收敛（即对每个 $x\in X$，$\lim_\alpha f_\alpha(x)=:f(x)$ 存在）；此时逐点极限函数 $f$ 自动属于 $\ell^p(X)$，满足 $\|f\|_p\le\liminf_\alpha\|f_\alpha\|_p$，且 $f_\alpha\overset{*}{\rightharpoonup}f$。
    2. $C_c(X)$ 的 $\ell^p$ 闭单位球在 $\ell^p(X)$ 的闭单位球中弱-\* 稠密（具体由有限截断网 $f\mathbf 1_F$ 给出；当 $p=\infty$ 时，尽管 $\|f-f\mathbf 1_F\|_\infty$ 未必趋零，仍有 $f\mathbf 1_F\overset{*}{\rightharpoonup}f$）。

??? proof "证明（考纲必会核心步骤）"

    **(1) $\Rightarrow$（弱-\* 收敛推逐点收敛）**：对任意固定的 $x\in X$，单点示性函数 $\delta_x=\mathbf 1_{\{x\}}$ 满足 $\|\delta_x\|_q=1$，属于前对偶空间 $\ell^q(X)$。用 $\delta_x$ 测试弱-\* 收敛，即得 $f_\alpha(x)=(\Psi f_\alpha)(\delta_x)\to(\Psi f)(\delta_x)=f(x)$。

    **$\Leftarrow$（一致有界 + 逐点收敛推弱-\* 收敛）**：设对每个 $x\in X$ 都有 $f_\alpha(x)\to f(x)$。

    - **法一（直接调定理 2.6.2 稠密测试判据）**：因 $1<p\le\infty$，共轭指数满足 **$1\le q<\infty$**，故单点基族 $E=\{\delta_x:x\in X\}$ 的线性张成 $C_c(X)$ **在 $\ell^q(X)$ 中范数稠密**（命题 2.8.1）。又 $\|\Psi f_\alpha\|=\|f_\alpha\|_p\le C$ 一致有界，且在每个 $\delta_x\in E$ 上 $(\Psi f_\alpha)(\delta_x)=f_\alpha(x)$ 收敛，由定理 2.6.2 知 $(\Psi f_\alpha)$ 在 $(\ell^q(X))^*$ 中弱-\* 收敛于某个 $\varphi$，由定理 2.8.7 写成 $\varphi=\Psi f$（$f\in\ell^p(X)$），在 $\delta_x$ 上取值比对知该 $f(x)$ 恰为逐点极限，且 $\|f\|_p=\|\varphi\|\le\liminf_\alpha\|f_\alpha\|_p$。
    - **法二（手写三项 $\varepsilon/3$ 估计，考场自包含写法）**：对任意有限集 $F\subset X$，当 $p<\infty$ 时在有限和上取极限得 $\sum_{x\in F}|f(x)|^p=\lim_\alpha\sum_{x\in F}|f_\alpha(x)|^p\le\liminf_\alpha\|f_\alpha\|_p^p\le C^p$，对 $F$ 取上确界得 $f\in\ell^p(X)$ 且 $\|f\|_p\le\liminf_\alpha\|f_\alpha\|_p\le C$（$p=\infty$ 逐点取绝对值上确界同理）。任给测试向量 $g\in\ell^q(X)$ 与 $\varepsilon>0$，因 $1\le q<\infty$，可选有限集 $F\subset X$ 使 $\|g-g\mathbf 1_F\|_q<\varepsilon/(4C+1)$。于是

      $$
      \left|\sum_{x\in X}(f_\alpha(x)-f(x))g(x)\right|
      \le \sum_{x\in F}|f_\alpha(x)-f(x)|\,|g(x)| + \|f_\alpha-f\|_p\,\|g-g\mathbf 1_F\|_q
      < \sum_{x\in F}|f_\alpha(x)-f(x)|\,|g(x)| + \frac{\varepsilon}{2}.
      $$

      固定有限集 $F$ 后，第一项只是有限和，由逐点收敛知 $\alpha$ 充分大时小于 $\varepsilon/2$，证毕。

    **(2)** 对 $\|f\|_p\le 1$，按有限子集包含有向集取截断网 $f_F=f\mathbf 1_F\in C_c(X)$，则 $\|f_F\|_p\le\|f\|_p\le 1$ 且在每一点 $x$ 处当 $F\supset\{x\}$ 后恒有 $f_F(x)=f(x)$，由 (1) 立得 $f_F\overset{*}{\rightharpoonup}f$。

!!! warning "两个高频易错点：为什么要求有界？为什么 $\ell^1$ 对偶侧要看清前对偶？"

    1. **无界集上逐点收敛推不出弱-\* 收敛**：在 $\ell^2(\mathbb Z_+)$ 中取 $f_n=n e_n$，对每个坐标 $k$ 都有 $f_n(k)\to 0$，但对 $g=(k^{-1})_{k\ge 1}\in\ell^2$ 有 $\sum_k f_n(k)g(k)=1\nrightarrow 0$。
    2. **$p=1$ 的差别**：$\ell^1(\mathbb Z_+)$ **不是** $(\ell^\infty)^*$，而是 $(c_0)^*$（因 $C_c(\mathbb Z_+)$ 在 $c_0$ 中范数稠密）。因此在 $\ell^1$ 有界集上，逐点收敛等价于关于前对偶 $c_0$ 的 $\sigma(\ell^1,c_0)$ 弱-\* 收敛，但**不等价于**关于对偶 $\ell^\infty$ 的弱收敛 $\sigma(\ell^1,\ell^\infty)$：标准基 $e_n\in\ell^1$ 逐坐标趋零，与常值序列 $\mathbf 1\in\ell^\infty$ 配对却恒为 $1$！

## 5. 延伸阅读（非期末考纲）：双线性柯里化、积分空间对偶与测度的弱-\* 极限 { #section-5 }

以下小节对应原讲义 §2.2、§2.5、§2.7、§2.9 与 §2.10，不在期末考试范围内；折叠保留其核心定理与证明要点，便于与实分析、概率弱收敛及第四章有限截断矩逼近对照。

??? note "延伸阅读 A：区间初等弱-* 判据与多线性柯里化（§2.2, §2.5）"

    <span id="topic-2-2-1"></span><span id="topic-2-5-1"></span>

    - **多线性映射的柯里化（命题 2.5.1–推论 2.5.3）**：固定前 $M$ 个变量将 $T\in\mathcal L(U_1\times\cdots\times U_M\times V_1\times\cdots\times V_N,W)$ 映为 $[u_\bullet\mapsto T(u_\bullet,\cdot)]$，给出到 $\mathcal L(U_1\times\cdots\times U_M,\mathcal L(V_1\times\cdots\times V_N,W))$ 的线性等距同构。特别地，双线性型满足 $\mathcal L(U\times V,\mathbb F)\simeq\mathcal L(U,V^*)$；当 $V=(V_*)^*$ 具有前对偶时，$\mathcal L(V\times V_*,\mathbb F)\simeq\mathcal L(V)$（注意第三章 Hilbert 空间内积是**半双线性**型，多一个共轭）。
    - **区间原函数弱-\* 判据（定理 2.2.8）**：当 $1<p\le\infty$ 时，$[a,b]$ 上一致 $L^p$ 有界列 $(f_n)$ 在 $L^p([a,b])\simeq(L^q([a,b]))^*$ 中弱-\* 收敛，当且仅当对每个 $x\in[a,b]$ 原函数 $\int_a^x f_n\,dm$ 收敛；因为 $\{\mathbf 1_{[a,x]}:x\in[a,b]\}$ 的线性张成（阶梯函数）在 $L^q([a,b])$（$1\le q<\infty$）中范数稠密，可直接套用定理 2.6.2。

??? note "延伸阅读 B：$L^p$ 空间的弱-* 收敛与连续函数有界逼近（§2.7）"

    <span id="topic-2-7-1"></span>

    设 $(X,\mu)$ $\sigma$-有限，$1<p\le\infty$，$1/p+1/q=1$（由第一章定理 1.6.16，$L^p(\mu)\simeq(L^q(\mu))^*$）：

    - **有限测度实直线累积判据（定理 2.7.1）**：若 $\mu$ 是 $\mathbb R$ 上有限 Borel 测度，一致 $L^p$ 有界网 $(f_\alpha)$ 弱-\* 收敛 $\iff$ 对一切 $x\in\mathbb R$，$\int_{(-\infty,x]}f_\alpha\,\mathrm{d}\mu$ 收敛（半直线示性函数之差张成区间阶梯函数，在 $L^q(\mu)$ 中稠密）。
    - **有界几乎处处收敛序列推弱-\* 收敛（定理 2.7.2）**：一致 $L^p$ 有界**序列** $(f_n)$ 若 $f_n\to f$ a.e.，则 $f\in L^p$ 且 $f_n\overset{*}{\rightharpoonup}f$。证明在有限测度集 $E$ 上令 $A_n=\{x\in E:|f_n-f|\ge\varepsilon\}$，由 a.e. 收敛得 $\mu(A_n)\to 0$，再用 Hölder 不等式 $\int_E|f_n-f|\le\varepsilon\mu(E)+2C\mu(A_n)^{1/q}\to\varepsilon\mu(E)$（此处关键需要 $q<\infty$，故 $p=1$ 时失效，如 $n\mathbf 1_{(0,1/n)}$；且不能把序列随意换成网）。
    - **Lusin 有界逼近（定理 2.7.4–推论 2.7.5）**：在 LCH 空间的 $\sigma$-有限 Radon 测度下，$C_c(X)$ 的 $L^p$ 闭单位球在 $L^p(X,\mu)$ 闭单位球中弱-\* 稠密（$p<\infty$ 为范数稠密；$p=\infty$ 时用 Lusin 定理与 Tietze 延拓构造 $\|u_\alpha\|_\infty\le 1$ 的 $u_\alpha\in C_c(X)$ 在有限个 $L^1$ 测试上逼近，再由定理 2.6.2 得 $\sigma(L^\infty,L^1)$ 弱-\* 逼近）。由此可证 $\phi\in L^1(X,\mu)$ 在 $C_0(X)$ 上诱导的积分泛函范数恰为 $\|\phi\|_1$。

??? note "延伸阅读 C：Helly 选择定理、Stieltjes 极限与有限原子测度逼近（§2.9, §2.10）"

    <span id="topic-2-9-1"></span><span id="topic-2-10-1"></span>

    - **Helly 选择定理（定理 2.9.3）**：实区间 $I$ 上任意一致有界非负单调函数网都有逐点收敛子网（Tychonoff 乘积紧性）；对序列则先在可数稠密点集与端点处作 Cantor 对角线抽取，由单调夹逼得在候选单调函数全体内部连续点处收敛，再对其至多可数个跳跃间断点作第二次对角抽取，即得全区间逐点收敛子列。
    - **Stieltjes 测度的弱-\* 收敛（定理 2.9.6）**：一致有界单调 $\rho_\alpha$ 满足 $\mathrm d\rho_\alpha\overset{*}{\rightharpoonup}\mathrm d\rho$（对 $C_c(I)$ 测试），当且仅当存在有界常数族 $\kappa_\alpha$（左端点 $a\in I$ 时须取 $\kappa_\alpha=0$）使 $\rho_\alpha+\kappa_\alpha$ 在 $\rho$ 的内部连续点处收敛于 $\rho$，且当右端点 $b\in I$ 时在 $b$ 处也收敛（单点跳跃处如 $\delta_{1/n}\overset{*}{\rightharpoonup}\delta_0$ 在 $0$ 点允许分布函数不收敛；非紧空间上如 $\mathbb R$ 上的 $\delta_n\overset{*}{\rightharpoonup}0$ 于 $C_0(\mathbb R)^*$ 还可能发生无穷远处的质量逃逸）。
    - **有限原子测度的弱-\* 稠密性（定理 2.10.5）**：在 LCH 空间 $X$ 上，有限 Dirac 线性组合 $\sum_j c_j\delta_{x_j}$ 的全变差闭单位球在有限 Radon 测度空间闭单位球中弱-\* 稠密（正测度可保正系数）：对有限个 $g_i\in C_c(X)$，将其共同紧支集划分为各 $g_i$ 振荡小于 $\delta$ 的有限个不交 Borel 块 $A_j$，每块取一点 $x_j$ 令 $\nu=\sum_j\mu(A_j)\delta_{x_j}$，即有 $\|\nu\|\le\sum_j|\mu(A_j)|\le\|\mu\|$ 且测试误差不超过 $\delta\|\mu\|$。

## 6. 重点习题与真题演练 { #section-6 }

!!! problem "习题 1（2025 秋季期末真题 T1）：平移算子在 $L^p(\mathbb R)$ 中的弱收敛"

    设 $1<p<\infty$，$f\in L^p(\mathbb R,m)$（$m$ 为 Lebesgue 测度）。对 $s\in\mathbb R$ 定义平移 $(\tau_s f)(x)=f(x-s)$。仅用稠密子空间逼近与 Hölder 不等式（不依赖免考的 §2.7），证明当 $|s|\to\infty$ 时，$\tau_s f$ 在 $L^p(\mathbb R)\simeq (L^q(\mathbb R))^*$ 中弱-\*（等价于弱）收敛到 $0$。

??? proof "解"

    设 $1/p+1/q=1$。因 $1<p<\infty$，两个指数均满足 **$1<p<\infty,\ 1<q<\infty$**，故紧支集连续函数空间 $C_c(\mathbb R)$ 既在 $L^p(\mathbb R)$ 中范数稠密，也在前对偶空间 $L^q(\mathbb R)$ 中范数稠密（第一章定理 1.7.10）。

    **方法一（调用定理 2.6.2 稠密测试判据）**：平移保持 Lebesgue 测度，故 $\|\tau_s f\|_p=\|f\|_p$ 对一切 $s\in\mathbb R$ **一致有界**。按定理 2.6.2，只需对稠密测试集 $C_c(\mathbb R)$ 中的每个 $g_0\in C_c(\mathbb R)$ 验证 $\lim_{|s|\to\infty}\int_{\mathbb R}(\tau_s f)(x)g_0(x)\,\mathrm{d}x=0$。
    任给 $\varepsilon>0$，取 $f_0\in C_c(\mathbb R)$ 使 $\|f-f_0\|_p<\varepsilon/(\|g_0\|_q+1)$。因 $f_0,g_0$ 均有紧支集，设 $\operatorname{supp}f_0,\operatorname{supp}g_0\subset[-R,R]$；则当 $|s|>2R$ 时，$\operatorname{supp}(\tau_s f_0)\cap\operatorname{supp}g_0=\varnothing$，从而 $\int_{\mathbb R}(\tau_s f_0)g_0\,\mathrm{d}x=0$。此时由 Hölder 不等式与平移等距性，

    $$
    \left|\int_{\mathbb R}(\tau_s f)g_0\,\mathrm{d}x\right|
    =\left|\int_{\mathbb R}\tau_s(f-f_0)\,g_0\,\mathrm{d}x\right|
    \le \|\tau_s(f-f_0)\|_p\,\|g_0\|_q
    =\|f-f_0\|_p\,\|g_0\|_q<\varepsilon.
    $$

    故在稠密测试集 $C_c(\mathbb R)$ 上配对趋于 $0$，由一致有界性得全空间 $L^q(\mathbb R)$ 上配对趋于 $0$。

    **方法二（不引定理 2.6.2，一步写出双边逼近不等式）**：对任意 $g\in L^q(\mathbb R)$ 与 $\varepsilon>0$，先选 $g_0\in C_c(\mathbb R)$ 使 $\|g-g_0\|_q<\frac{\varepsilon}{2(\|f\|_p+1)}$，再针对已固定的 $g_0$ 选 $f_0\in C_c(\mathbb R)$ 使 $\|f-f_0\|_p<\frac{\varepsilon}{2(\|g_0\|_q+1)}$。当 $|s|$ 大于两紧支集直径和时 $\int(\tau_s f_0)g_0=0$，故

    $$
    \left|\int_{\mathbb R}(\tau_s f)g\,\mathrm{d}x\right|
    \le \|g-g_0\|_q\|\tau_s f\|_p + \|g_0\|_q\|\tau_s f-\tau_s f_0\|_p + \left|\int_{\mathbb R}(\tau_s f_0)g_0\,\mathrm{d}x\right|
    < \frac{\varepsilon}{2}+\frac{\varepsilon}{2}+0=\varepsilon.
    $$

    （注：若 $p=1$，常值函数 $1\in L^\infty$ 满足 $\int(\tau_s f)\cdot 1=\int f$ 不随 $s$ 变化，结论不成立；若 $p=\infty$，常值 $f=1$ 平移不变，对非零积分为 $1$ 的 $g\in L^1$ 也不趋于 $0$——这正体现双侧 $C_c$ 范数稠密性 $1<p,q<\infty$ 的作用。）

!!! problem "习题 2：$\ell^\infty\simeq(\ell^1)^*$ 中的弱-\* 收敛与范数下半连续严格不等号"

    在 $\ell^\infty(\mathbb Z_+)\simeq(\ell^1(\mathbb Z_+))^*$ 中，证明标准单位向量列 $(e_n)_{n=1}^\infty$ 弱-\* 收敛于 $0$，但不在 $\ell^\infty$ 范数下收敛，并验证范数弱-\* 下半连续性在此处取严格不等号。

??? proof "解"

    因 $\|e_n\|_\infty=1$ 一致有界，且对每个固定坐标 $k\in\mathbb Z_+$，当 $n>k$ 时 $e_n(k)=0\to 0$，由定理 2.8.5（取 $p=\infty,q=1$）立知 $e_n\overset{*}{\rightharpoonup}0$（亦可直接对任意 $a\in\ell^1(\mathbb Z_+)$ 写 $(e_n,a)=a_n\to 0$）。然而 $\|e_n-0\|_\infty=1\nrightarrow 0$，且 $\|0\|_\infty=0<1=\liminf_{n\to\infty}\|e_n\|_\infty$，质量在无穷远坐标处消散。

!!! problem "习题 3：靶空间不完备时稠密延拓定理为何失效"

    证明赋范空间 $U=(C([0,1]),\|\cdot\|_2)$ 不完备，并构造一个从稠密子空间 $U\subset L^2([0,1])$ 到不完备靶空间 $U$ 的有界线性映射，使它无法连续延拓到整个 $L^2([0,1])$。

??? proof "解"

    对 $n\ge 2$，令连续分段线性函数 $u_n(x)$ 在 $[0,\tfrac12-\tfrac1n]$ 上取 $0$、在 $[\tfrac12,1]$ 上取 $1$、中间线性连接。则 $\|u_n-\mathbf 1_{[1/2,1]}\|_2^2=\int_{1/2-1/n}^{1/2}(nx-\tfrac n2+1)^2\,\mathrm{d}x=\frac{1}{3n}\to 0$，故 $(u_n)$ 是 $U$ 中的 $L^2$-Cauchy 列。若存在 $g\in C([0,1])$ 使 $\|u_n-g\|_2\to 0$，则 $g=\mathbf 1_{[1/2,1]}$ a.e.；连续性迫使 $g$ 在 $[0,1/2)$ 恒为 $0$、在 $(1/2,1]$ 恒为 $1$，在 $x=1/2$ 处矛盾，故 $U$ 不完备。

    现在考虑恒等映射 $\mathrm{id}_U:U\to U$，其算子范数为 $1$，$U$ 在 $V=L^2([0,1])$ 中稠密。若 $\mathrm{id}_U$ 能延拓为 $\widetilde T\in\mathcal L(L^2([0,1]),U)$，令 $g=\widetilde T(\mathbf 1_{[1/2,1]})\in C([0,1])$，由连续性应有 $\|u_n-g\|_2=\|\widetilde T(u_n)-\widetilde T(\mathbf 1_{[1/2,1]})\|_2\le\|\widetilde T\|\|u_n-\mathbf 1_{[1/2,1]}\|_2\to 0$，与上面已证矛盾！这直观展示了定理 2.4.2 中“靶空间完备”不可省略。

[返回目录](index.md){ .md-button }
