---
title: 第三章：内积空间与 Hilbert 空间
date: 2026-10-04
updated: 2026-12-20
description: 建立正半双线性形式与商内积、正交投影与 Parseval 判据、Riesz–Fréchet 表示、Lax–Milgram 定理、有界无穷矩阵，以及范数、SOT*、SOT、WOT 四种算子拓扑的乘法与多项式保持条件。
hide:
  - navigation
categories:
  - 分析
  - 泛函分析
tags:
  - functional-analysis
  - hilbert-space
  - operator-theory
  - course
---

# 第三章：内积空间与 Hilbert 空间 { #chapter-03 }

范数只能衡量误差的大小，而最小二乘逼近、Fourier 展开与谱分解还需要“正交方向”这一几何结构。内积把角度与勾股定理引入无穷维空间，完备性保证最佳逼近和无穷正交级数在空间内收敛，有界算子上的四种收敛拓扑（Norm、$\mathrm{SOT}^*$、$\mathrm{SOT}$、$\mathrm{WOT}$）则成为第五至七章构建函数演算的基本语言。

## 1. 半双线性形式、极化与商内积 { #topic-3-1-1 }

!!! note "本章考纲范围与复习主线"

    - **核心考纲**：**本章几乎全部内容均为后续各章反复调用的必考基础**，包括 §3.1–3.4（左共轭右线性内积、极化公式、半正定型 Cauchy–Schwarz 与零空间商、Bessel/Parseval 与正交基、闭子空间正交投影与双正交补）、§3.5（Riesz–Fréchet 表示、有界形式与算子对应、伴随与核像正交、下界推闭值域、Lax–Milgram 强制性、Neumann 级数）、§3.6（有界无穷矩阵与乘法结合律）、**§3.7（重中之重：Norm、$\mathrm{SOT}^*$、$\mathrm{SOT}$、$\mathrm{WOT}$ 哪些能被算子乘法及多项式演算保持、需要什么一致有界条件，以及移位算子反例）**，外加正文引用的 **$\dagger$ 题 3.2（Hilbert 完备化）** 与 **$\dagger$ 题 3.3（正交基等势）**。
    - **免考说明**：§3.5.4 中预解式 $(zI-T)^{-1}$ 在 $|z|>\|T\|$ 上的全纯性**不作考试要求**（只需掌握 Neumann 级数展开与存在有界性）。

全书固定采用**第一变量共轭线性、第二变量线性**的复内积约定。在第四章矩问题与 GNS 构造中，代数正泛函给出的是可能退化的**正半双线性形式**；因此必须在不假设非退化的前提下建立极化公式与 Cauchy–Schwarz 不等式，再商掉零范数子空间。

!!! definition "定义：半双线性形式、Hermitian 形式与正形式（§3.1.1–3.1.8）"

    设 $V,W$ 为复向量空间。映射 $\omega:V\times W\to\mathbb C$ 称为**半双线性形式**，若对第一变量共轭线性、对第二变量线性：

    $$
    \omega(a\xi_1+b\xi_2,\eta)=\overline a\,\omega(\xi_1,\eta)+\overline b\,\omega(\xi_2,\eta),\qquad
    \omega(\xi,a\eta_1+b\eta_2)=a\,\omega(\xi,\eta_1)+b\,\omega(\xi,\eta_2).
    $$

    定义其伴随形式 $\omega^*:W\times V\to\mathbb C$ 为 $\omega^*(\eta,\xi):=\overline{\omega(\xi,\eta)}$。当 $V=W$ 时，令二次型 $q_\omega(\xi):=\omega(\xi,\xi)$：

    - 若 $\omega^*=\omega$（即 $\omega(\eta,\xi)=\overline{\omega(\xi,\eta)}$），称 $\omega$ 为 **Hermitian 形式**；
    - 若对一切 $\xi\in V$ 有 $\omega(\xi,\xi)\ge 0$，称 $\omega$ 为**正（半定）形式**，记作 $\omega\ge 0$，并记半范数 $\|\xi\|_\omega:=\sqrt{\omega(\xi,\xi)}$；
    - 对两个 Hermitian 形式，定义偏序 $\omega_1\le\omega_2:\iff \forall\xi\in V,\ \omega_1(\xi,\xi)\le\omega_2(\xi,\xi)$。

!!! theorem "命题：复极化恒等式与 Hermitian 判据（命题 3.1.6）"

    任意复半双线性形式 $\omega:V\times V\to\mathbb C$ 完全由其二次型 $q_\omega(\xi)=\omega(\xi,\xi)$ 决定，满足**极化恒等式**：

    $$
    \omega(\xi,\eta)=\frac14\sum_{k=0}^3 i^k\,q_\omega(i^k\xi+\eta)
    =\frac14\Big[q_\omega(\xi+\eta)-q_\omega(\xi-\eta)+i\,q_\omega(i\xi+\eta)-i\,q_\omega(-i\xi+\eta)\Big].
    $$

    注：若改以 $\xi+i^k\eta$ 书写，按左共轭右线性约定等价于

    $$
    \omega(\xi,\eta)=\frac14\Big[q_\omega(\xi+\eta)-q_\omega(\xi-\eta)-i\,q_\omega(\xi+i\eta)+i\,q_\omega(\xi-i\eta)\Big].
    $$

    由此立得：**复半双线性形式 $\omega$ 是 Hermitian 形式，当且仅当对一切 $\xi\in V$ 都有 $\omega(\xi,\xi)\in\mathbb R$**。特别地，复空间上的正形式自动是 Hermitian 形式。

??? proof "证明"

    展开 $q_\omega(i^k\xi+\eta)=\omega(i^k\xi+\eta,i^k\xi+\eta)=q_\omega(\xi)+q_\omega(\eta)+(-i)^k\omega(\xi,\eta)+i^k\omega(\eta,\xi)$，乘以 $i^k$ 对 $k=0,1,2,3$ 求和，因 $\sum_{k=0}^3 i^k=\sum_{k=0}^3 i^{2k}=0$，只剩下 $4\omega(\xi,\eta)$。

    若 $\omega$ Hermitian，则 $\omega(\xi,\xi)=\overline{\omega(\xi,\xi)}\in\mathbb R$。反之若 $q_\omega(\xi)\in\mathbb R$ 恒成立，则 $q_{\omega^*}(\xi)=\overline{q_\omega(\xi)}=q_\omega(\xi)$，由极化恒等式得 $\omega^*=\omega$。（注意：实向量空间上反对称矩阵满足 $\langle\xi,A\xi\rangle=0$，因此“对角值全实推对称”是复空间极化特有的性质！）

!!! theorem "定理：正半定形式的 Cauchy–Schwarz 不等式与商内积（定理 3.1.9–3.1.11, 练习 3.2.2）"

    设 $\omega:V\times V\to\mathbb C$ 是正形式（**允许退化**）。则：

    1. **Cauchy–Schwarz 不等式**：对任意 $\xi,\eta\in V$，

       $$
       |\omega(\xi,\eta)|\le \|\xi\|_\omega\,\|\eta\|_\omega.
       $$

    2. **零空间正交刻画**：零范数集 $\mathcal N:=\{\xi\in V:\|\xi\|_\omega=0\}=\{\xi\in V:\forall\psi\in V,\ \omega(\xi,\psi)=0\}$ 是线性子空间，且 $\|\cdot\|_\omega$ 是 $V$ 上的半范数。
    3. **商空间内积（练习 3.2.2）**：在商空间 $V/\mathcal N$ 上，公式

       $$
       \langle \xi+\mathcal N,\eta+\mathcal N\rangle:=\omega(\xi,\eta)
       $$

       良定义且构成一个（非退化的）**内积**。

??? proof "证明"

    **(1)** 若 $\|\eta\|_\omega>0$，取 $t=-\omega(\eta,\xi)/\|\eta\|_\omega^2$，展开 $0\le\omega(\xi+t\eta,\xi+t\eta)=\|\xi\|_\omega^2-|\omega(\xi,\eta)|^2/\|\eta\|_\omega^2$ 即得。若 $\|\eta\|_\omega=0$，对任意 $t\in\mathbb C$ 有 $0\le\omega(\xi+t\eta,\xi+t\eta)=\|\xi\|_\omega^2+2\operatorname{Re}(t\,\omega(\xi,\eta))$；倘若 $\omega(\xi,\eta)\ne 0$，选相位使 $t\,\omega(\xi,\eta)=-R<0$ 并令 $R\to+\infty$ 即得矛盾，故 $\omega(\xi,\eta)=0$，不等式两侧皆为零。

    **(2)** 由 (1)，$\|\xi\|_\omega=0\implies\forall\psi,\ |\omega(\xi,\psi)|\le 0\implies\omega(\xi,\psi)=0$；反向取 $\psi=\xi$ 即得。右端是全体共轭线性映射 $\xi\mapsto\omega(\xi,\psi)$ 之核的交，故 $\mathcal N$ 为线性子空间。此外 $\|\xi+\eta\|_\omega^2=\|\xi\|_\omega^2+\|\eta\|_\omega^2+2\operatorname{Re}\omega(\xi,\eta)\le(\|\xi\|_\omega+\|\eta\|_\omega)^2$，开方得三角不等式。

    **(3)** 若 $\xi-\xi'\in\mathcal N$ 且 $\eta-\eta'\in\mathcal N$，由 (2) 及 Hermitian 性，

    $$
    \omega(\xi,\eta)-\omega(\xi',\eta')=\omega(\xi-\xi',\eta)+\overline{\omega(\eta-\eta',\xi')}=0+0=0,
    $$

    故商形式不依赖代表元。半双线性性与非负性直接由 $\omega$ 继承；若 $\langle\xi+\mathcal N,\xi+\mathcal N\rangle=\|\xi\|_\omega^2=0$，则 $\xi\in\mathcal N$，即 $\xi+\mathcal N=0_{V/\mathcal N}$，非退化性成立。

### 内积空间的几何与有界形式估计 { #topic-3-2-1 }

非退化的正半双线性形式称为**内积**，记作 $\langle\xi,\eta\rangle$，配备内积的空间 $(V,\langle\cdot,\cdot\rangle)$ 称为**内积空间**（预 Hilbert 空间），完备的内积空间称为 **Hilbert 空间**。内积诱导的范数 $\|\xi\|=\sqrt{\langle\xi,\xi\rangle}$ 恒满足**平行四边形恒等式**：

$$
\|\xi+\eta\|^2+\|\xi-\eta\|^2=2\|\xi\|^2+2\|\eta\|^2.
$$

由此可判别哪些范数不来自内积（例如 $\ell^p$ 当 $p\ne 2$ 时取 $e_1,e_2$ 代入两侧不等）。对线性映射 $U:V\to W$，极化恒等式保证“保范数 $\|U\xi\|=\|\xi\|$”等价于“保内积 $\langle U\xi,U\eta\rangle=\langle\xi,\eta\rangle$”；**满射的线性等距映射**称为**酉映射（unitary map）**。

有时为了把共轭线性变量转成线性变量，会引入**共轭空间** $\overline V$（定义 3.2.7）：元素记作 $\overline\xi$，标量乘法规定为 $a\overline\xi=\overline{\overline a\xi}$，内积为 $\langle\overline\xi,\overline\eta\rangle_{\overline V}=\overline{\langle\xi,\eta\rangle_V}$。于是 $V\times W$ 上的有界半双线性形式空间 $\operatorname{Ses}(V\mid W)$ 恰可等距等同于有界双线性映射空间 $\mathcal L(\overline V\times W,\mathbb C)$，其范数为 $\|\omega\|=\sup_{\|\xi\|\le 1,\|\eta\|\le 1}|\omega(\xi,\eta)|$。

!!! theorem "命题：二次型控制半双线性形式的范数（命题 3.2.12）"

    设 $\omega:V\times V\to\mathbb C$ 是半双线性形式（无需假设 Hermitian）。若对一切 $\xi\in V$ 有 $|\omega(\xi,\xi)|\le M\|\xi\|^2$，则 $\omega$ 有界且 $\|\omega\|\le 4M$。（当 $\omega$ 自伴/Hermitian 时，第五章谱理论可将该常数收紧为 $\|\omega\|=M$；但在尚未建立谱理论前，$4M$ 足以先证明正性控制有界性，例如第四章 Hausdorff 矩问题中 $0\le T\le I\implies\|T\|\le 4$。）

??? proof "证明"

    对任意 $\|\xi\|\le 1,\ \|\eta\|\le 1$ 及 $k=0,1,2,3$，有 $\|i^k\xi+\eta\|\le\|\xi\|+\|\eta\|\le 2$，故 $|q_\omega(i^k\xi+\eta)|\le M\|i^k\xi+\eta\|^2\le 4M$。代入命题 3.1.6 的极化恒等式，四项取绝对值平均即得 $|\omega(\xi,\eta)|\le\frac14\cdot 4\cdot 4M=4M$。

## 2. 正交展开、Parseval 判据与闭子空间投影 { #topic-3-3-1 }

### 2.1 标准正交族、Bessel 不等式与 Parseval 判据

设 $(e_i)_{i\in I}$ 是内积空间 $V$ 中的**标准正交族**（$\langle e_i,e_j\rangle=\delta_{ij}$，指标集 $I$ 可以不可数）。对任意有限子集 $F\subset I$，定义有限正交投影

$$
P_F\xi:=\sum_{i\in F}\langle e_i,\xi\rangle e_i.
$$

直接验证 $\langle e_k,\xi-P_F\xi\rangle=0$（$\forall k\in F$），即余项 $\xi-P_F\xi$ 与 $\operatorname{Span}\{e_i:i\in F\}$ 正交。由勾股恒等式（$\alpha\perp\beta\implies\|\alpha+\beta\|^2=\|\alpha\|^2+\|\beta\|^2$）：

- 对该有限维子空间中任意向量 $u=\sum_{i\in F}\lambda_i e_i$，有 $\|\xi-u\|^2=\|\xi-P_F\xi\|^2+\sum_{i\in F}|\langle e_i,\xi\rangle-\lambda_i|^2$，故 **$P_F\xi$ 是该有限维张成子空间中唯一的最佳逼近元**（命题 3.3.11），并且任意有限维子空间在内积空间中自动是闭子空间（推论 3.3.19，因它是 $\ker(I-P_F)$）。
- 取 $u=P_F\xi$ 并对全体有限子集 $F\subset I$ 取上确界，立刻得到**Bessel 不等式**（推论 3.3.7）：

  $$
  \sum_{i\in I}|\langle e_i,\xi\rangle|^2:=\sup_{F\subset I\text{ 有限}}\sum_{i\in F}|\langle e_i,\xi\rangle|^2\le\|\xi\|^2.
  $$

  特别地，因 $\{i\in I:|\langle e_i,\xi\rangle|\ge 1/n\}$ 对每个 $n\in\mathbb Z_+$ 至多有 $n^2\|\xi\|^2$ 个元素，**每个向量 $\xi$ 在任意（哪怕不可数的）标准正交族下至多只有可数个非零内积系数**。

!!! definition "定义：标准正交基（定义 3.3.21）"

    内积空间 $V$ 中的标准正交族 $(e_i)_{i\in I}$，若其有限线性张成 $\operatorname{Span}\{e_i:i\in I\}$ **在 $V$ 中范数稠密**，则称为 $V$ 的一组**标准正交基**（Hilbert 正交基，注意区别于仅允许有限和的代数 Hamel 基）。

!!! theorem "定理：正交展开与 Parseval 恒等式（定理 3.3.24–3.3.26）"

    设 $(e_i)_{i\in I}$ 是内积空间 $V$ 的标准正交基。则对任意 $\xi,\eta\in V$：

    1. **无序范数展开**：按有限子集包含有向集，$\xi=\lim_{F}P_F\xi=\sum_{i\in I}\langle e_i,\xi\rangle e_i$ 在 $V$ 的范数下收敛；
    2. **Parseval 恒等式**：

       $$
       \langle\xi,\eta\rangle=\sum_{i\in I}\langle\xi,e_i\rangle\langle e_i,\eta\rangle,\qquad
       \|\xi\|^2=\sum_{i\in I}|\langle e_i,\xi\rangle|^2;
       $$

    3. 坐标映射 $\xi\mapsto(\langle e_i,\xi\rangle)_{i\in I}$ 是 $V\to\ell^2(I)$ 的线性等距嵌入，且像集稠密（此三步**不依赖 $V$ 完备**；当 $V$ 是 Hilbert 空间时，该映射满射，给出酉同构 $V\simeq\ell^2(I)$）。

??? proof "证明"

    任给 $\varepsilon>0$，由稠密性存在有限集 $F_0\subset I$ 及线性组合 $u\in\operatorname{Span}\{e_i:i\in F_0\}$ 使 $\|\xi-u\|<\varepsilon$。对一切 $F\supset F_0$，因 $u\in\operatorname{Span}\{e_i:i\in F\}$，由有限正交投影的最佳逼近性得

    $$
    \|\xi-P_F\xi\|\le\|\xi-u\|<\varepsilon,
    $$

    这直接证明 $\lim_F P_F\xi=\xi$！对 $\langle\xi,P_F\eta\rangle=\sum_{i\in F}\langle\xi,e_i\rangle\langle e_i,\eta\rangle$ 取 $F$ 的网极限即得广义 Parseval 等式，取 $\eta=\xi$ 得范数等式。因像集包含全体有限支集序列 $C_c(I)$，在 $\ell^2(I)$ 中稠密。

!!! note "Parseval 可以反过来判别正交基（作业高频技巧）"

    对任意标准正交族 $(e_j)$ 与有限 $F$，记 $P_Fx=\sum_{j\in F}\langle e_j,x\rangle e_j$，勾股恒等式给出

    $$
    \|x-P_Fx\|^2=\|x\|^2-\sum_{j\in F}|\langle e_j,x\rangle|^2 .
    $$

    对 $F$ 取下确界，Parseval 的缺口 $\|x\|^2-\sum_j|\langle e_j,x\rangle|^2$ 恰是 $x$ 到 $\operatorname{Span}\{e_j\}$ 的距离平方。因此 **Parseval 对某个向量 $x$ 成立当且仅当 $x\in\overline{\operatorname{Span}}\{e_j\}$**，这一步甚至不需要空间完备。特别地，标准正交族是正交基当且仅当 Parseval 对所有向量成立；而且**只需在一个张成稠密的测试集合上检验 Parseval**，因为闭子空间 $\overline{\operatorname{Span}}\{e_j\}$ 包含该测试集后必等于全空间。

    例如（HW2 题 3）：$L^2([0,1])$ 中的标准正交列 $(e_n)$ 是正交基，**当且仅当**对所有 $x\in[0,1]$ 有 $\sum_n\big|\int_0^x e_n(t)\,\mathrm{d}t\big|^2=x$——这正是 Parseval 等式对示性函数 $\mathbf 1_{[0,x]}$ 的检验，而阶梯函数在 $L^2([0,1])$ 中稠密。

### 2.2 完备性、正交投影定理与双正交补 { #topic-3-4-1 }

!!! theorem "定理：Hilbert 空间的等价刻画与正交基存在性（定理 3.4.1–3.4.6）"

    对内积空间 $H$，以下三条等价：

    1. $H$ 完备（即 $H$ 是 Hilbert 空间）；
    2. 对 $H$ 中任意标准正交族 $(e_i)_{i\in I}$ 与任意 $(a_i)\in\ell^2(I)$，无序级数 $\sum_{i\in I}a_i e_i$ 在 $H$ 中范数收敛；
    3. $H$ 与某个 $\ell^2(X)$ 酉同构。

    此外，每个 Hilbert 空间都存在标准正交基；$H$ 可分当且仅当其标准正交基至多可数。

??? proof "证明"

    $(1)\Rightarrow(2)$：对有限集 $F,G\subset I$，$\|\sum_{i\in F}a_ie_i-\sum_{i\in G}a_ie_i\|^2=\sum_{i\in F\triangle G}|a_i|^2$。因 $(a_i)\in\ell^2(I)$，部分和构成 $H$ 中 Cauchy 网，完备性保证极限存在。

    $(2)\Rightarrow(3)$：用 Zorn 引理在 $H$ 中取极大标准正交族 $(e_x)_{x\in X}$。对任意 $\xi\in H$，Bessel 不等式给出 $(\langle e_x,\xi\rangle)\in\ell^2(X)$，由 (2) 令 $\eta=\sum_{x\in X}\langle e_x,\xi\rangle e_x\in H$。对每个 $x_0$ 有 $\langle e_{x_0},\xi-\eta\rangle=0$；若 $\xi-\eta\ne 0$，将其归一化后并入 $(e_x)$ 与极大性矛盾，故 $\xi=\eta$，$(e_x)$ 是正交基，且 (2) 同时保证坐标映射 $H\to\ell^2(X)$ 满射，从而酉同构。

    $(3)\Rightarrow(1)$：第二章命题 2.4.10 已证 $\ell^2(X)$ 完备，酉同构传递完备性。最后，若基至多可数，有理复系数有限组合构成可数稠密集；反之若 $H$ 可分，因不同标准正交向量间距恒为 $\sqrt 2$，开球 $B(e_x,\sqrt 2/2)$ 两两不交，每个开球至少含可数稠密集中的一点，故基必至多可数。

!!! theorem "定理：闭子空间正交投影定理与双正交补（定理 3.4.7–推论 3.4.9）"

    设 $U$ 是 Hilbert 空间 $H$ 的**闭线性子空间**。则对每个 $\xi\in H$，存在唯一的正交分解

    $$
    \xi=P_U\xi + (\xi-P_U\xi),\qquad P_U\xi\in U,\quad \xi-P_U\xi\in U^\perp,
    $$

    其中 $P_U\xi$ 是 $U$ 中距离 $\xi$ 唯一的最近点。映射 $P_U:H\to H$ 线性有界，满足 $P_U^2=P_U=P_U^*$，非零时 $\|P_U\|=1$，且 $H=U\oplus U^\perp$。

    由此对 $H$ 中**任意**线性子空间 $E\subset H$（无需假设闭），恒有：

    $$
    (E^\perp)^\perp=\overline E;\qquad \overline E=H\iff E^\perp=\{0\}.
    $$

??? proof "证明"

    令 $d=\inf_{u\in U}\|\xi-u\|$，取极小化序列 $u_n\in U$ 使 $\|\xi-u_n\|\to d$。对 $\xi-u_n$ 与 $\xi-u_m$ 用平行四边形恒等式：

    $$
    \|u_n-u_m\|^2=2\|\xi-u_n\|^2+2\|\xi-u_m\|^2-4\left\|\xi-\frac{u_n+u_m}{2}\right\|^2
    \le 2\|\xi-u_n\|^2+2\|\xi-u_m\|^2-4d^2\longrightarrow 0,
    $$

    其中关键用到凸中点 $(u_n+u_m)/2\in U$。故 $(u_n)$ 是 Cauchy 列；$H$ 的完备性与 $U$ 的闭性共同保证极限 $u=\lim_n u_n\in U$ 存在且 $\|\xi-u\|=d$。

    对任意 $v\in U$ 与 $t\in\mathbb R$，展开 $d^2\le\|\xi-u-tv\|^2=d^2-2t\operatorname{Re}\langle v,\xi-u\rangle+t^2\|v\|^2$，在 $t=0$ 处一阶导为零得 $\operatorname{Re}\langle v,\xi-u\rangle=0$；将 $v$ 换为 $iv$ 得虚部亦为零，故 $\xi-u\in U^\perp$。若 $\xi=u_1+w_1=u_2+w_2$，则 $u_1-u_2=w_2-w_1\in U\cap U^\perp=\{0\}$，唯一性给出 $P_U$ 线性。又 $\langle\eta,P_U\xi\rangle=\langle P_U\eta+(I-P_U)\eta,P_U\xi\rangle=\langle P_U\eta,P_U\xi\rangle=\langle P_U\eta,\xi\rangle$，故 $P_U^*=P_U$。

    最后对任意线性子空间 $E$，内积连续性给出 $E^\perp=(\overline E)^\perp$。对闭子空间 $U=\overline E$，任取 $\xi\in U^{\perp\perp}$，分解 $\xi=u+w$（$u\in U,w\in U^\perp$），则 $0=\langle w,\xi\rangle=\|w\|^2\implies\xi=u\in U$，故 $(E^\perp)^\perp=(\overline E)^{\perp\perp}=\overline E$。

## 3. Riesz 表示、伴随算子与 Lax–Milgram 定理 { #topic-3-5-1 }

### 3.1 Riesz–Fréchet 表示、伴随与核像正交

!!! theorem "定理：Riesz–Fréchet 表示定理与有界形式对应（定理 3.5.3–3.5.6）"

    设 $H,K$ 为 Hilbert 空间：

    1. **泛函表示**：对每个有界线性泛函 $\varphi\in H^*$，存在唯一的向量 $h\in H$，使

       $$
       \varphi(\xi)=\langle h,\xi\rangle\quad(\forall\xi\in H),\qquad \|\varphi\|_{H^*}=\|h\|_H.
       $$

       映射 $h\mapsto\langle h,\cdot\rangle$ 是 $H\to H^*$ 的**共轭线性**满射等距（若写成共轭空间上的 $\Phi:H\to(\overline H)^*$，$\Phi(h)(\overline w)=\langle w,h\rangle$，则是线性等距同构；且内积空间满足该满射性质当且仅当它完备）。
    2. **有界半双线性形式与算子等价**：映射 $T\mapsto \omega_T$（其中 $\omega_T(\eta,\xi):=\langle\eta,T\xi\rangle_K$）给出 $\mathcal L(H,K)\xrightarrow{\sim}\operatorname{Ses}(K\mid H)$ 的线性等距同构（$\|T\|=\|\omega_T\|$）。
    3. **伴随算子**：每个 $T\in\mathcal L(H,K)$ 唯一确定有界伴随算子 $T^*\in\mathcal L(K,H)$，满足

       $$
       \langle\eta,T\xi\rangle_K=\langle T^*\eta,\xi\rangle_H\qquad(\forall\xi\in H,\ \eta\in K),
       $$

       且 $(T^*)^*=T$，$(ST)^*=T^*S^*$，$\|T^*\|=\|T\|$，以及 **$C^*$-恒等式** $\|T^*T\|=\|T\|^2$。

??? proof "证明"

    **(1)** 唯一性与等距性由 Cauchy–Schwarz 及代 $\xi=h/\|h\|$ 立得。证满射：若 $\varphi=0$ 取 $h=0$；若 $\varphi\ne 0$，则 $M=\ker\varphi$ 是真闭子空间，由定理 3.4.7 知 $M^\perp\ne\{0\}$，取单位向量 $q\in M^\perp$。对任意 $\xi\in H$，$\xi-\frac{\varphi(\xi)}{\varphi(q)}q\in\ker\varphi=M$，与 $q$ 作内积得 $\langle q,\xi\rangle=\frac{\varphi(\xi)}{\varphi(q)}$，故取 $h=\overline{\varphi(q)}\,q$ 即满足 $\varphi(\xi)=\langle h,\xi\rangle$。（亦可用正交基展开 $h=\sum_i\overline{\varphi(e_i)}e_i$ 证明。）

    **(2)–(3)** 给定有界半双线性形式 $\omega\in\operatorname{Ses}(K\mid H)$，固定 $\xi\in H$ 后，$\eta\mapsto\overline{\omega(\eta,\xi)}$ 是 $K$ 上的有界线性泛函，由 (1) 唯一存在 $T\xi\in K$ 使 $\overline{\omega(\eta,\xi)}=\langle T\xi,\eta\rangle_K$，取共轭即 $\omega(\eta,\xi)=\langle\eta,T\xi\rangle_K$。第二变量线性性与表示唯一性给出 $T$ 线性，且 $\|T\xi\|=\sup_{\|\eta\|\le 1}|\langle\eta,T\xi\rangle|\le\|\omega\|\|\xi\|$。反向取 $\eta=T\xi/\|T\xi\|$ 知 $\|\omega_T\|=\|T\|$。将此结论用于伴随形式 $\omega_T^*(\xi,\eta)=\overline{\langle\eta,T\xi\rangle}=\langle T\xi,\eta\rangle$ 即得唯一伴随 $T^*$。

    对 $C^*$-恒等式：一方面 $\|T^*T\|\le\|T^*\|\|T\|=\|T\|^2$；另一方面对任意 $\|\xi\|\le 1$，$\|T\xi\|^2=\langle\xi,T^*T\xi\rangle\le\|T^*T\|\|\xi\|^2\le\|T^*T\|$，取上确界得 $\|T\|^2\le\|T^*T\|$。

!!! definition "定义：自伴、正、正规、等距与酉算子（§3.5.8–3.5.11）"

    设 $T\in\mathcal L(H)$：

    - **自伴算子**：$T=T^*$（等价于对一切 $\xi\in H$，$\langle\xi,T\xi\rangle\in\mathbb R$）。此时 $\|T\|=\sup_{\|\xi\|\le 1}|\langle\xi,T\xi\rangle|$，从而对自伴 $A$ 有 **$\|A\|\le a\iff -aI\le A\le aI$**（例 3.5.11）。
    - **正算子**：$\langle\xi,T\xi\rangle\ge 0$（$\forall\xi\in H$），记作 $T\ge 0$（在复 Hilbert 空间上 $T\ge 0$ 自动蕴含 $T=T^*$；任意 $A\in\mathcal L(H,K)$ 均满足 $A^*A\ge 0$）。自伴算子偏序定义为 $A\le B:\iff B-A\ge 0$。
    - **正规算子**：$T^*T=TT^*$（等价于 $\|T\xi\|=\|T^*\xi\|$ 对一切 $\xi$ 成立）。
    - **等距与酉算子**：$V^*V=I_H$ 称 $V$ 为等距算子；$U^*U=I_H$ 且 $UU^*=I_K$（即满射等距）称 $U$ 为酉算子。例如 $\ell^2(\mathbb N)$ 上的单边右移 $S(x_0,x_1,\ldots)=(0,x_0,x_1,\ldots)$ 满足 $S^*S=I$ 但 $SS^*=I-P_{e_0}\ne I$，是等距而非酉算子。

!!! theorem "命题：伴随算子的核像正交关系"

    对任意 $T\in\mathcal L(H,K)$，恒有

    $$
    (\operatorname{Ran}T)^\perp=\ker T^*,\qquad
    \overline{\operatorname{Ran}T}=(\ker T^*)^\perp,\qquad
    (\operatorname{Ran}T^*)^\perp=\ker T,\qquad
    \overline{\operatorname{Ran}T^*}=(\ker T)^\perp.
    $$

    特别地，**$\operatorname{Ran}T$ 在 $K$ 中稠密当且仅当 $T^*$ 单射**。

??? proof "证明"

    对 $\eta\in K$，$\eta\in(\operatorname{Ran}T)^\perp\iff \forall\xi\in H,\ \langle\eta,T\xi\rangle=0\iff\forall\xi\in H,\ \langle T^*\eta,\xi\rangle=0\iff T^*\eta=0\iff\eta\in\ker T^*$。对第一式两侧取正交补，调用推论 3.4.8 的双正交补公式 $((\operatorname{Ran}T)^\perp)^\perp=\overline{\operatorname{Ran}T}$，即得第二式。将 $T$ 替换为 $T^*$ 并用 $T^{**}=T$ 得后两式。注意 $\operatorname{Ran}T$ 本身未必闭，第二式左端的闭包符号绝不可漏写！

### 3.2 下界闭值域判据、Lax–Milgram 定理与预解级数

刚才看到 $\ker T^*=\{0\}$ 只能保证 $\operatorname{Ran}T$ **稠密**；要想推出 $T$ 真正**满射**（$\operatorname{Ran}T=K$），还需要证明 $\operatorname{Ran}T$ **是闭集**。下面这条下界判据与 Lax–Milgram 强制性定理是证明值域闭和算子可逆的标准武器：

!!! theorem "定理：下界保证闭值域与 Lax–Milgram 强制性定理"

    1. **下界判据**：设 $H$ 是 Hilbert 空间（或 Banach 空间），$K$ 是赋范空间，$T\in\mathcal L(H,K)$。若存在常数 $c>0$ 使对一切 $\xi\in H$ 有

       $$
       \|T\xi\|\ge c\|\xi\|,
       $$

       则 $T$ 单射，**值域 $\operatorname{Ran}T$ 在 $K$ 中是闭子空间**，且逆映射 $T^{-1}:\operatorname{Ran}T\to H$ 有界，$\|T^{-1}\|\le c^{-1}$。
    2. **Lax–Milgram 定理**：设 $H$ 是 Hilbert 空间，$a:H\times H\to\mathbb C$ 是有界半双线性形式（$|a(\xi,\eta)|\le M\|\xi\|\|\eta\|$），且满足**强制性（coercivity）**：存在 $c>0$ 使

       $$
       \operatorname{Re}a(\xi,\xi)\ge c\|\xi\|^2\quad(\forall\xi\in H)\qquad\text{（或更一般地 }|a(\xi,\xi)|\ge c\|\xi\|^2\text{）}.
       $$

       设 $T\in\mathcal L(H)$ 是满足 $a(\xi,\eta)=\langle\xi,T\eta\rangle$ 的唯一有界算子，则 $T$ 是双射且有界可逆，$\|T^{-1}\|\le c^{-1}$。等价地，对每个有界线性泛函 $\varphi\in H^*$，变分方程 $a(\xi,u)=\overline{\varphi(\xi)}$（或线性写法 $a(u,\xi)=\varphi(\xi)$，对一切 $\xi\in H$）存在唯一解 $u\in H$，且 $\|u\|\le c^{-1}\|\varphi\|$。

??? proof "证明"

    **(1)** $\|T\xi\|=0\implies c\|\xi\|\le 0\implies\xi=0$，故 $T$ 单射。设序列 $y_n=T\xi_n\in\operatorname{Ran}T$ 在 $K$ 中收敛于 $y$。则 $(y_n)$ 是 Cauchy 列，下界估计给出

    $$
    \|\xi_n-\xi_m\|\le c^{-1}\|T(\xi_n-\xi_m)\|=c^{-1}\|y_n-y_m\|\longrightarrow 0,
    $$

    故 $(\xi_n)$ 是**完备定义域 $H$** 中的 Cauchy 列！于是存在 $\xi\in H$ 使 $\xi_n\to\xi$，由 $T$ 连续得 $y=\lim_n T\xi_n=T\xi\in\operatorname{Ran}T$，故 $\operatorname{Ran}T$ 闭，且 $\|T^{-1}(T\xi)\|=\|\xi\|\le c^{-1}\|T\xi\|$。

    **(2)** 对一切 $\xi\in H$，由 Cauchy–Schwarz 与强制性，

    $$
    c\|\xi\|^2\le \operatorname{Re}\langle\xi,T\xi\rangle\le |\langle\xi,T\xi\rangle|\le \|\xi\|\,\|T\xi\|,
    $$

    消去 $\|\xi\|$ 知 **$\|T\xi\|\ge c\|\xi\|$**；同时因 $|\langle\xi,T^*\xi\rangle|=|\overline{\langle\xi,T\xi\rangle}|\ge c\|\xi\|^2$，对伴随算子同样有 **$\|T^*\xi\|\ge c\|\xi\|$**！

    由 (1)，$T$ 的下界给出 $T$ 单射且 $\operatorname{Ran}T$ **闭**；$T^*$ 的下界给出 $T^*$ 单射（$\ker T^*=\{0\}$），故 $\operatorname{Ran}T=\overline{\operatorname{Ran}T}=(\ker T^*)^\perp=H$，即 $T$ **满射**！于是 $T$ 双射且 $\|T^{-1}\|\le c^{-1}$。给定 $\varphi\in H^*$，由 Riesz–Fréchet 定理写成 $\varphi(\xi)=\langle\xi,f\rangle$（共轭线性泛函）或 $\langle f,\xi\rangle$，令 $u=T^{-1}f$（或 $(T^*)^{-1}f$）即得唯一变分解与稳定估计。

!!! theorem "推论：有界算子预解式的 Neumann 级数展开（推论 3.5.16）"

    设 $H$ 是 Hilbert 空间（或任意 Banach 空间），$T\in\mathcal L(H)$。当复数 $|z|>\|T\|$ 时，$zI-T$ 双射且有界可逆，其预解式由算子范数绝对收敛的几何级数给出：

    $$
    (zI-T)^{-1}=\sum_{n=0}^\infty z^{-n-1}T^n,\qquad \|(zI-T)^{-1}\|\le\frac{1}{|z|-\|T\|}.
    $$

    （**考纲提示**：讲义 §3.5.4 还验证了每个矩阵元 $z\mapsto\langle\eta,(zI-T)^{-1}\xi\rangle$ 在 $|z|>\|T\|$ 上全纯；考纲已明确 $(zI-T)^{-1}$ 的全纯性**不作考试要求**。）

??? proof "证明"

    因 $\|T\|\le |z|r$（其中 $r=\|T\|/|z|<1$），通项范数满足 $\|z^{-n-1}T^n\|\le |z|^{-1}r^n$，级数在完备空间 $\mathcal L(H)$（第二章推论 2.4.9）中按算子范数绝对收敛于某有界算子 $R(z)$，范数不超过 $\sum_{n=0}^\infty|z|^{-1}r^n=(|z|-\|T\|)^{-1}$。部分和 $S_N=\sum_{n=0}^N z^{-n-1}T^n$ 满足 $(zI-T)S_N=S_N(zI-T)=I-(T/z)^{N+1}$；因 $\|(T/z)^{N+1}\|\le r^{N+1}\to 0$，由算子乘法范数连续性令 $N\to\infty$ 得双侧逆等式 $(zI-T)R(z)=R(z)(zI-T)=I$。

## 4. 无穷有界矩阵与乘法结合律 { #topic-3-6-1 }

相对于两侧的标准正交基 $(e_x)_{x\in X}$ 与 $(f_y)_{y\in Y}$，有界算子 $T\in\mathcal L(H_Y,H_X)$ 的矩阵元定义为 $[T](x,y):=\langle e_x,Tf_y\rangle$。但反过来，随便写一个无穷矩阵（哪怕每行每列都平方可和，例如 $\operatorname{diag}(1,2,3,\ldots)$）**并不自动对应有界算子**。

!!! theorem "定理：有界无穷矩阵表示定理（§3.6.1–3.6.4）"

    称 $X\times Y$ 标量阵列 $A=(A(x,y))$ 为**有界矩阵**，若有限支集测试上的范数

    $$
    \|A\|:=\sup\left\{\left|\sum_{x\in X,y\in Y}\overline{\xi(x)}\,A(x,y)\,\eta(y)\right|:\xi\in C_c(X),\ \eta\in C_c(Y),\ \|\xi\|_2\le 1,\ \|\eta\|_2\le 1\right\}<\infty.
    $$

    1. 矩阵化映射 $T\mapsto[T]$ 给出 $\mathcal L(\ell^2(Y),\ell^2(X))$ 到全体 $X\times Y$ 有界矩阵空间的线性等距同构。
    2. 对有界矩阵 $A$（$X\times Y$）与 $B$（$Y\times Z$），矩阵乘积

       $$
       (AB)(x,z):=\sum_{y\in Y}A(x,y)B(y,z)
       $$

       对每个 $(x,z)$ 绝对收敛，且恰等于对应复合算子的矩阵 $[T_A T_B]$，因而满足 $\|AB\|\le\|A\|\|B\|$ 与**矩阵乘法结合律 $(AB)C=A(BC)$**。

??? proof "证明"

    **(1)** 因 $C_c(X),C_c(Y)$ 分别在 $\ell^2(X),\ell^2(Y)$ 中范数稠密，由第二章定理 2.4.2（多线性稠密延拓），$C_c(X)\times C_c(Y)$ 上范数为 $\|A\|$ 的有界半双线性形式唯一保范数延拓到 $\ell^2(X)\times\ell^2(Y)$，再由定理 3.5.5 唯一对应 $\ell^2(Y)\to\ell^2(X)$ 的有界算子 $T_A$，且 $\|T_A\|=\|A\|$。

    **(2)** 在 $\ell^2(Y)$ 中，列向量 $B(\cdot,z)=T_B\delta_z\in\ell^2(Y)$，行共轭向量 $\overline{A(x,\cdot)}=T_A^*\delta_x\in\ell^2(Y)$。由 Parseval 恒等式，

    $$
    [T_A T_B](x,z)=\langle\delta_x,T_A T_B\delta_z\rangle=\langle T_A^*\delta_x,T_B\delta_z\rangle_{\ell^2(Y)}
    =\sum_{y\in Y}A(x,y)B(y,z),
    $$

    级数由 Cauchy–Schwarz 绝对收敛。由于算子复合天然满足结合律 $(T_A T_B)T_C=T_A(T_B T_C)$，取 $(x,w)$ 矩阵元立得

    $$
    \sum_{z}\left(\sum_{y}A(x,y)B(y,z)\right)C(z,w)
    =\sum_{y}A(x,y)\left(\sum_{z}B(y,z)C(z,w)\right).
    $$

    **值得深思的一点（例 3.7.12）**：上面这个无穷重和换序并**不是**靠二重绝对可和（Tonelli/Fubini）白拿的——有界矩阵三重积的绝对值二重和 $\sum_{y,z}|A(x,y)B(y,z)C(z,w)|$ 完全可能发散！它之所以能合法交换求和次序，本质是因为有限投影 $P_F\to I$ 按下面 §5 的强算子拓扑（SOT）收敛，而命题 3.7.11 保证了算子复合在 SOT 下的两种迭代极限相等：$\lim_G\lim_F\langle\delta_x,T_A P_F T_B P_G T_C\delta_w\rangle=\lim_F\lim_G\langle\delta_x,T_A P_F T_B P_G T_C\delta_w\rangle$。

取单点坐标向量测试可得 $|a_{ij}|\le\|T\|$，所以有界矩阵的元素必一致有界；反之一般不成立（元素全为 $1$ 的无穷矩阵无界）。但对**带状矩阵**（只有有限条对角线非零），元素一致有界已经足够：每条偏移对角线 $a_{i,i+k}$ 单独构成的形式由 Cauchy–Schwarz 满足

$$
\Big|\sum_i\overline{y_i}\,a_{i,i+k}\,x_{i+k}\Big|\le\sup_i|a_{i,i+k}|\,\|x\|_2\|y\|_2 ,
$$

再对有限条对角线用三角不等式求和即可。例如对称三对角 Jacobi 矩阵（主对角线 $b_n$，次对角线 $a_n$）定义 $\ell^2(\mathbb N)$ 上的有界算子**当且仅当** $\sup_n|a_n|<\infty$ 且 $\sup_n|b_n|<\infty$，此时 $\|J\|\le\sup_n|b_n|+2\sup_n|a_n|$。

## 5. 向量的弱收敛与四种算子拓扑（考纲核心） { #topic-3-7-1 }

### 5.1 Hilbert 空间向量的弱收敛

由 Riesz–Fréchet 同构 $H\simeq(\overline H)^*$，Hilbert 空间 $H$ 上的弱拓扑与弱-\* 拓扑重合：网 $\xi_\alpha\rightharpoonup\xi$（弱收敛）当且仅当对一切 $\eta\in H$ 有 $\langle\eta,\xi_\alpha\rangle\to\langle\eta,\xi\rangle$。由 Banach–Alaoglu 定理立得 **$H$ 的闭单位球在弱拓扑下紧**（定理 3.7.5；$H$ 可分时弱序列紧）。

!!! theorem "命题：向量弱收敛转范数收敛的 Radon–Riesz 判据（命题 3.7.3）"

    设内积空间中网 $\xi_\alpha\rightharpoonup\xi$。则 $\|\xi\|\le\liminf_\alpha\|\xi_\alpha\|$，并且

    $$
    \|\xi_\alpha-\xi\|\to 0\quad\Longleftrightarrow\quad \|\xi_\alpha\|\to\|\xi\|.
    $$

??? proof "证明"

    下半连续性由测试 $\eta=\xi/\|\xi\|$（$\xi\ne 0$ 时）直接得到。展开内积平方：

    $$
    \|\xi_\alpha-\xi\|^2=\|\xi_\alpha\|^2+\|\xi\|^2-2\operatorname{Re}\langle\xi,\xi_\alpha\rangle.
    $$

    在已知 $\langle\xi,\xi_\alpha\rangle\to\|\xi\|^2$ 的前提下，右端趋于 $\|\xi\|^2+\|\xi\|^2-2\|\xi\|^2=0$ 当且仅当 $\|\xi_\alpha\|\to\|\xi\|$。这一等式在第八章紧算子理论（引理 8.2.11）中将再次发挥关键作用。

### 5.2 四种算子拓扑：Norm、SOT\*、SOT 与 WOT

考纲在 §3.7 特别强调：**必须彻底弄清范数拓扑、强-\* 拓扑（$\mathrm{SOT}^*$）、强算子拓扑（$\mathrm{SOT}$）和弱算子拓扑（$\mathrm{WOT}$）中，哪些收敛能被算子取伴随、算子乘法以及多项式函数演算保持，分别需要什么附加条件。**

!!! definition "定义：四种算子收敛拓扑（定义 3.7.6, 定义 5.11.1）"

    设 $(T_\alpha)$ 是 $\mathcal L(H,K)$ 中的算子网，$T\in\mathcal L(H,K)$：

    1. **算子范数收敛（Norm）**：$\|T_\alpha-T\|\to 0$（在单位球 $\xi$ 上一致收敛）；
    2. **强-\* 算子收敛（$\mathrm{SOT}^*$）**：对一切 $\xi\in H$ 有 $\|(T_\alpha-T)\xi\|\to 0$，**且**对一切 $\eta\in K$ 有 $\|(T_\alpha^*-T^*)\eta\|\to 0$（即 $T_\alpha\xrightarrow{\mathrm{SOT}}T$ 且 $T_\alpha^*\xrightarrow{\mathrm{SOT}}T^*$）；
    3. **强算子收敛（$\mathrm{SOT}$）**：对一切 $\xi\in H$ 有 $\|(T_\alpha-T)\xi\|\to 0$；
    4. **弱算子收敛（$\mathrm{WOT}$）**：对一切 $\xi\in H,\ \eta\in K$ 有 $\langle\eta,(T_\alpha-T)\xi\rangle\to 0$（等价于对应半双线性形式的逐点收敛）。

    四种拓扑严格由强到弱：

    $$
    \text{Norm}\ \Longrightarrow\ \mathrm{SOT}^*\ \Longrightarrow\ \mathrm{SOT}\ \Longrightarrow\ \mathrm{WOT}.
    $$

    当整族 $T_\alpha$ 与 $T$ 都是**自伴算子**时，$\mathrm{SOT}^*$ 与 $\mathrm{SOT}$ 完全等价。此外，在**一致有界**条件 $\sup_\alpha\|T_\alpha\|\le C<\infty$ 下，检验 $\mathrm{SOT}$ 只需在稠密张成集 $\xi\in E$ 上检验 $\|T_\alpha\xi-T\xi\|\to 0$；检验 $\mathrm{WOT}$ 只需在两侧稠密张成集 $\xi\in E_1,\eta\in E_2$ 上检验 $\langle\eta,T_\alpha\xi\rangle\to\langle\eta,T\xi\rangle$（第二章命题 2.4.5）。

先看一张一目了然的总对照表，再逐条给出严格证明与移位算子反例：

| 运算 / 性质 | 算子范数 (Norm) | 强-\* ($\mathrm{SOT}^*$) | 强算子 ($\mathrm{SOT}$) | 弱算子 ($\mathrm{WOT}$) |
| --- | --- | --- | --- | --- |
| **取伴随 $T_\alpha\mapsto T_\alpha^*$** | **无条件保持** | **无条件保持**（按定义对称） | **不保持**（右移 $S$: $(S^*)^n\to 0$ 而 $S^n\nrightarrow 0$） | **无条件保持**（$\langle\xi,T_\alpha^*\eta\rangle=\overline{\langle\eta,T_\alpha\xi\rangle}$） |
| **单侧乘法 $AT_\alpha,\ T_\alpha B$**（固定另一因子） | **无条件保持** | **无条件保持** | **无条件保持** | **无条件保持**（WOT 乘法**分变量连续**） |
| **双侧联合乘法 $T_\alpha S_\alpha\to TS$** | **无条件保持** | 需**双侧一致有界** $\sup\|T_\alpha\|,\sup\|S_\alpha\|<\infty$ | 需**左因子一致有界** $\sup_\alpha\|T_\alpha\|<\infty$ | **即使一致有界也不保持**（$(S^*)^n S^n=I$） |
| **代数多项式 $p(T_\alpha)\to p(T)$** | **无条件保持** | 需**一致有界** $\sup_\alpha\|T_\alpha\|<\infty$ | 需**一致有界** $\sup_\alpha\|T_\alpha\|<\infty$ | **即使自伴且一致有界也不保持**（$(S^n+(S^*)^n)^2$） |
| **含伴随星多项式 $p(T_\alpha,T_\alpha^*)\to p(T,T^*)$** | **无条件保持** | 需**一致有界** $\sup_\alpha\|T_\alpha\|<\infty$ | **一般不保持**（除非 $T_\alpha$ 自伴退化回 $\mathrm{SOT}^*$） | **不保持** |

!!! theorem "定理：算子复合与多项式演算在 SOT、SOT* 与 WOT 下的保持定理（§3.7.10–3.7.15）"

    1. **SOT 迭代极限（无需一致有界，命题 3.7.10–3.7.11）**：若 $T_\alpha\xrightarrow{\mathrm{SOT}}T$ 且 $S_\beta\xrightarrow{\mathrm{SOT}}S$，则对每个 $u$，两种先后取极限的迭代极限满足 $\lim_\alpha\lim_\beta T_\alpha S_\beta u=\lim_\beta\lim_\alpha T_\alpha S_\beta u=TSu$（此条不声称乘积网 $(T_\alpha S_\beta)_{(\alpha,\beta)}$ 联合收敛）。
    2. **SOT 联合乘法（左因子一致有界，定理 3.7.13–3.7.14）**：若 $T_\alpha\xrightarrow{\mathrm{SOT}}T$，$S_\beta\xrightarrow{\mathrm{SOT}}S$，且**左因子一致有界** $\sup_\alpha\|T_\alpha\|=C<\infty$，则乘积网 $T_\alpha S_\beta\xrightarrow{\mathrm{SOT}}TS$（共用同一指标时对角网 $T_\alpha S_\alpha\xrightarrow{\mathrm{SOT}}TS$）。归纳地，若 $T^j_\alpha\xrightarrow{\mathrm{SOT}}T^j$（$j=1,\ldots,k$）且 $j\ge 2$ 的左因子均一致有界，则 $T^k_\alpha\cdots T^1_\alpha\xrightarrow{\mathrm{SOT}}T^k\cdots T^1$。
    3. **多项式与星多项式演算（推论 3.7.15）**：
       - 若 $T_\alpha\xrightarrow{\mathrm{SOT}}T$ 且 **$\sup_\alpha\|T_\alpha\|<\infty$**，则对任意单变量复多项式 $p(z)$（或有限个交换变量的代数多项式），有 $p(T_\alpha)\xrightarrow{\mathrm{SOT}}p(T)$；
       - 若 $T_\alpha\xrightarrow{\mathrm{SOT}^*}T$ 且 **$\sup_\alpha\|T_\alpha\|<\infty$**，则对任意含伴随的非交换星多项式 $p(z,\bar z)$（如 $T_\alpha^* T_\alpha^2$），均有 $p(T_\alpha,T_\alpha^*)\xrightarrow{\mathrm{SOT}^*}p(T,T^*)$。
    4. **WOT 的保持边界**：
       - $T_\alpha\xrightarrow{\mathrm{WOT}}T\iff T_\alpha^*\xrightarrow{\mathrm{WOT}}T^*$；
       - 固定有界算子 $A,B$ 时，$T_\alpha\xrightarrow{\mathrm{WOT}}T\implies AT_\alpha B\xrightarrow{\mathrm{WOT}}ATB$（分变量连续）；
       - 混合收敛：若 $T_\alpha^*\xrightarrow{\mathrm{SOT}}T^*$ 且 $S_\alpha\xrightarrow{\mathrm{WOT}}S$ 并有 $\sup_\alpha\|S_\alpha\|<\infty$（或交换为 $T_\alpha\xrightarrow{\mathrm{WOT}}T$，$\sup_\alpha\|T_\alpha\|<\infty$ 且 $S_\alpha\xrightarrow{\mathrm{SOT}}S$），则 $T_\alpha S_\alpha\xrightarrow{\mathrm{WOT}}TS$。

??? proof "证明"

    **(1)** 固定 $\alpha$，因单个 $T_\alpha$ 有界连续，$\lim_\beta T_\alpha(S_\beta u)=T_\alpha(Su)$，再对 $\alpha$ 用 SOT 得 $TSu$；反序先固定 $\beta$ 用 SOT 得 $\lim_\alpha T_\alpha(S_\beta u)=T(S_\beta u)$，再用有界 $T$ 连续性得 $TSu$。

    **(2)** 对任意 $\xi$，作核心两项拆分：

    $$
    \|(T_\alpha S_\beta-TS)\xi\|
    \le \|T_\alpha(S_\beta\xi-S\xi)\|+\|(T_\alpha-T)(S\xi)\|
    \le C\|(S_\beta-S)\xi\|+\|(T_\alpha-T)(S\xi)\|.
    $$

    右端第一项仅依赖 $\beta$ 且趋于 $0$，第二项是对固定向量 $S\xi$ 的强算子误差，仅依赖 $\alpha$ 且趋于 $0$，故在乘积有向集（及 $\alpha=\beta$ 的对角有向集）上趋于 $0$。注意最右端因子 $S_\beta$ 只作用在固定向量 $\xi$ 上，所以 $S_\beta$ 本身不需假设一致有界（若索引是序列，第十章一致有界原理会自动给出 $\sup_n\|T_n\|<\infty$；但对**一般有向网**如有限秩投影网或函数逼近网，**一致范数界必须显式验证**！）。

    **(3)** 对 $T_\alpha^n$ 取 $k=n$ 个相同算子网代入 (2) 得 $T_\alpha^n\xrightarrow{\mathrm{SOT}}T^n$，线性组合即得 $p(T_\alpha)\xrightarrow{\mathrm{SOT}}p(T)$。当 $T_\alpha\xrightarrow{\mathrm{SOT}^*}T$ 且 $\sup_\alpha\|T_\alpha\|\le C$ 时，也有 $\sup_\alpha\|T_\alpha^*\|=\sup_\alpha\|T_\alpha\|\le C$，故任意由 $T_\alpha$ 与 $T_\alpha^*$ 排成的有限单词及其伴随单词均满足 (2) 的所有因子一致有界与 SOT 收敛条件，从而保持 $\mathrm{SOT}^*$ 收敛。

    **(4)** $\langle\eta,AT_\alpha B\xi\rangle=\langle A^*\eta,T_\alpha(B\xi)\rangle\to\langle A^*\eta,TB\xi\rangle=\langle\eta,ATB\xi\rangle$。混合情形：

    $$
    |\langle\eta,(T_\alpha S_\alpha-TS)\xi\rangle|
    =|\langle T_\alpha^*\eta,S_\alpha\xi\rangle-\langle T^*\eta,S\xi\rangle|
    \le \|T_\alpha^*\eta-T^*\eta\|\,\|S_\alpha\xi\|+|\langle T^*\eta,(S_\alpha-S)\xi\rangle|\longrightarrow 0.
    $$

!!! example "必记标准反例链：截断投影与单边右移算子 $S$"

    在 $\ell^2(\mathbb N)$（标准基 $e_0,e_1,e_2,\ldots$）上，一套例子就能把上面表格中的所有“不保持”全部击穿：

    1. **$\mathrm{SOT}^*\nRightarrow\text{Norm}$**：前 $n$ 项正交投影 $P_n=P_n^*$ 满足 $\|(I-P_n)x\|_2^2=\sum_{k=n}^\infty|x_k|^2\to 0$，故 $P_n\xrightarrow{\mathrm{SOT}^*}I$；但 $\|(I-P_n)e_n\|=1\implies\|I-P_n\|=1\nrightarrow 0$。
    2. **$\mathrm{SOT}$ 不保伴随（$\mathrm{SOT}\nRightarrow\mathrm{SOT}^*$）且 $\mathrm{WOT}\nRightarrow\mathrm{SOT}$**：令 $S$ 为单边右移 $Se_k=e_{k+1}$，其伴随为左移 $S^*e_0=0,\ S^*e_k=e_{k-1}$（$k\ge 1$）。对任意 $x\in\ell^2(\mathbb N)$：
       - $\|(S^*)^n x\|_2^2=\sum_{k=n}^\infty|x_k|^2\to 0$，故 **$(S^*)^n\xrightarrow{\mathrm{SOT}}0$**；
       - 但 $S^n$ 是等距算子，$\|S^n x\|_2=\|x\|_2$，故对非零 $x$，$S^n$ **不按 $\mathrm{SOT}$ 收敛于 $0$**（说明 $\mathrm{SOT}$ 取伴随会丢掉强收敛！）；
       - 然而因 $(S^*)^n\xrightarrow{\mathrm{SOT}}0\implies(S^*)^n\xrightarrow{\mathrm{WOT}}0$，而 $\mathrm{WOT}$ 保持伴随，立得 **$S^n\xrightarrow{\mathrm{WOT}}0$**！
    3. **$\mathrm{WOT}$ 即使一致有界也不保联合乘法**：上面已有 $S^n\xrightarrow{\mathrm{WOT}}0$ 且 $(S^*)^n\xrightarrow{\mathrm{WOT}}0$，两者范数恒为 $1$，但它们的乘积 **$(S^*)^n S^n=I$ 不按 $\mathrm{WOT}$ 收敛于 $0$**！
    4. **$\mathrm{WOT}$ 即使对一致有界自伴算子列也不保平方 $p(T)=T^2$**：令自伴算子列

       $$
       A_n:=S^n+(S^*)^n,\qquad A_n^*=A_n,\quad \|A_n\|\le 2.
       $$

       则 $A_n\xrightarrow{\mathrm{WOT}}0$。但计算 $A_n^2$ 在 $e_0$ 处的对角矩阵元：因 $(S^*)^n e_0=0$，有 $A_n e_0=S^n e_0=e_n$，从而

       $$
       \langle e_0,A_n^2 e_0\rangle=\|A_n e_0\|^2=\|e_n\|^2=1\nrightarrow 0!
       $$

       故 $A_n^2$ **不按 $\mathrm{WOT}$ 收敛于 $0$**。这就是为什么第五章用多项式逼近建谱理论时，**必须依赖 $\mathrm{SOT}$ / $\mathrm{SOT}^*$ 或范数收敛，绝不能只用 $\mathrm{WOT}$ 收敛推乘法同态性**。

## 6. 完备化与正交基基数（† 题 3.2 与 3.3） { #topic-3-8-1 }

讲义正文中直接引用了两道带 $\dagger$ 的第三章习题：第四章 GNS 构造和第五章循环空间要把预内积空间嵌入其 Hilbert 完备化（Problem 3.2），第六章亏指标要比较闭子空间的 Hilbert 维数即正交基基数是否良定义（Problem 3.3）。

!!! problem "习题 A（† 讲义 Problem 3.2）：内积空间的 Hilbert 完备化存在性与唯一性"

    设 $V$ 是内积空间。证明：

    1. **存在性**：存在 Hilbert 空间 $\mathcal H$ 及线性等距映射 $\iota:V\to\mathcal H$，使 $\iota(V)$ 在 $\mathcal H$ 中范数稠密；
    2. **唯一性**：若 $(\mathcal H',\iota')$ 是另一组满足同条件的 Hilbert 完备化，则存在唯一的酉算子 $U:\mathcal H\to\mathcal H'$ 使 $U\circ\iota=\iota'$。

??? proof "证明"

    **(1) 存在性（Cauchy 列商空间构造，亦可借 Riesz 嵌入 $(\overline V)^*$ 的闭包构造）**：
    方法一（直接嵌入对偶空间，最简短）：考虑定理 3.5.3 中的 Riesz 线性等距嵌入 $\Phi:V\to(\overline V)^*$，$\Phi(\xi)(\overline w)=\langle w,\xi\rangle$。由第二章推论 2.4.11，连续对偶 $(\overline V)^*$ 是完备的 Banach 空间，故像集的范数闭包 $\mathcal H:=\overline{\Phi(V)}\subset(\overline V)^*$ 完备。在稠密子空间 $\Phi(V)$ 上搬运内积 $\langle\Phi(\xi),\Phi(\eta)\rangle:=\langle\xi,\eta\rangle_V$；由于该内积在 $\Phi(V)\times\Phi(V)$ 上范数有界（$|\langle\Phi\xi,\Phi\eta\rangle|\le\|\Phi\xi\|\|\Phi\eta\|$），由第二章定理 2.4.2 唯一连续延拓为 $\mathcal H\times\mathcal H$ 上的半双线性形式，取极限保留正性与 $\|\psi\|_{\mathcal H}^2=\langle\psi,\psi\rangle$（非退化），故 $\mathcal H$ 是 Hilbert 空间，$\iota=\Phi$ 即为所求。

    （方法二：令 $\widetilde V$ 为 $V$ 中全体 Cauchy 列空间，模去零极限序列子空间 $\mathcal N=\{(x_n):\|x_n\|\to 0\}$，在 $\mathcal H=\widetilde V/\mathcal N$ 上定义 $\langle[(x_n)],[(y_n)]\rangle=\lim_{n\to\infty}\langle x_n,y_n\rangle_V$——由 $|\langle x_n,y_n\rangle-\langle x_m,y_m\rangle|\le\|x_n\|\|y_n-y_m\|+\|x_n-x_m\|\|y_m\|$ 知标量列是 $\mathbb C$ 中 Cauchy 列，良定义且正定；常值列嵌入 $\iota(v)=[(v)]$ 稠密且通过对角选取验证 $\mathcal H$ 完备。）

    **(2) 唯一性**：在稠密子空间 $E=\iota(V)\subset\mathcal H$ 上，因 $\iota$ 单射，定义线性映射 $U_0:\iota(V)\to\mathcal H'$ 为 $U_0(\iota(v)):=\iota'(v)$。对任意 $v\in V$，$\|U_0(\iota(v))\|_{\mathcal H'}=\|\iota'(v)\|_{\mathcal H'}=\|v\|_V=\|\iota(v)\|_{\mathcal H}$，故 $U_0$ 线性等距（范数为 $1$）。因靶空间 $\mathcal H'$ 完备，由第二章定理 2.4.2，$U_0$ 唯一连续延拓为 $U\in\mathcal L(\mathcal H,\mathcal H')$，极限保持 $\|U\xi\|=\|\xi\|$（从而极化保持内积）。同理反方向延拓 $\iota'(v)\mapsto\iota(v)$ 得等距 $W\in\mathcal L(\mathcal H',\mathcal H)$；$W U$ 与 $I_{\mathcal H}$ 在稠密的 $\iota(V)$ 上恒等，$U W$ 与 $I_{\mathcal H'}$ 在稠密的 $\iota'(V)$ 上恒等，故 $W=U^{-1}$，$U$ 是唯一满足 $U\circ\iota=\iota'$ 的酉同构。

!!! problem "习题 B（† 讲义 Problem 3.3）：Hilbert 空间任意两组标准正交基等势"

    设 $(e_i)_{i\in I}$ 与 $(f_j)_{j\in J}$ 是同一 Hilbert 空间 $H$ 的两组标准正交基。证明指标集 $I$ 与 $J$ 基数相等（$|I|=|J|$），从而 Hilbert 维数 $\dim_{\text{Hilb}}H:=|I|$ 良定义。

??? proof "证明"

    **情形 1：其中一组有限（不妨设 $|I|=n<\infty$）。**
    此时 $H=\overline{\operatorname{Span}}\{e_1,\ldots,e_n\}=\operatorname{Span}\{e_1,\ldots,e_n\}$（推论 3.3.19 有限维子空间自动闭）是 $n$ 维线性空间。另一组标准正交基 $(f_j)_{j\in J}$ 线性无关且张成稠密（在有限维空间中闭张成即代数张成），故 $(f_j)$ 也是 $H$ 的代数 Hamel 基；由线性代数基维数唯一性知 $|J|=n=|I|$。

    **情形 2：两组均为无限集（$|I|\ge\aleph_0,\ |J|\ge\aleph_0$）。**
    对每个 $i\in I$，定义支撑集

    $$
    J_i:=\{j\in J:\langle f_j,e_i\rangle\ne 0\}.
    $$

    由对向量 $e_i$ 应用标准正交族 $(f_j)_{j\in J}$ 的 Bessel 不等式（推论 3.3.7），**每个 $J_i$ 至多可数**（$|J_i|\le\aleph_0$）。另一方面，我断言 $J=\bigcup_{i\in I}J_i$：事实上，若存在某个 $j_0\in J\setminus\bigcup_{i\in I}J_i$，则对一切 $i\in I$ 都有 $\langle f_{j_0},e_i\rangle=0$，即 $f_{j_0}\in(\operatorname{Span}\{e_i:i\in I\})^\perp=H^\perp=\{0\}$，与 $\|f_{j_0}\|=1$ 矛盾！

    于是由无限基数算术（因 $|I|\ge\aleph_0$），

    $$
    |J|=\left|\bigcup_{i\in I}J_i\right|\le |I|\cdot\aleph_0=|I|.
    $$

    完全对称地交换 $I$ 与 $J$ 的角色，得 $|I|\le |J|$。由 Cantor–Bernstein–Schröder 定理，$|I|=|J|$。

## 7. 课后巩固练习 { #section-7 }

!!! problem "练习 1：零均值约束下的最佳 $L^2$ 逼近"

    在 $L^2([0,1])$ 中，求任意函数 $f$ 在常值函数子空间上的正交投影，并据此求满足约束 $\int_0^1 u(x)\,\mathrm{d}x=0$ 且使 $\|f-u\|_2$ 最小的函数 $u$。

??? proof "解"

    常值函数空间由单位向量 $e_0(x)\equiv 1$ 一维张成，故正交投影为均值函数 $P_{e_0}f=\langle e_0,f\rangle e_0=\left(\int_0^1 f(t)\,\mathrm{d}t\right)\mathbf 1$。约束空间 $M=\{u\in L^2([0,1]):\int_0^1 u=0\}=(\operatorname{Span}\{e_0\})^\perp$ 恰是其正交补，到 $M$ 的正交投影为 $I-P_{e_0}$，因此唯一最佳逼近为 $u(x)=f(x)-\int_0^1 f(t)\,\mathrm{d}t$。

!!! problem "练习 2（衔接第五章逼近原型，例 3.7.17）：有限维压缩的多项式强收敛"

    设 $H$ 是 Hilbert 空间，$(e_i)_{i\in I}$ 是标准正交基。对有限集 $F\subset I$，令 $P_F$ 为到 $\operatorname{Span}\{e_i:i\in F\}$ 的正交投影，并对 $T\in\mathcal L(H)$ 令有限秩压缩 $T_F:=P_F T P_F$。证明对任意二元星多项式 $p(z,\bar z)$，均有 $p(T_F,T_F^*)\xrightarrow{\mathrm{SOT}^*}p(T,T^*)$（按有限子集网 $F$）。

??? proof "解"

    由定理 3.3.24，对一切 $\xi\in H$ 有 $P_F\xi\to\xi$，且 $P_F^*=P_F$，$\|P_F\|\le 1$，故 $P_F\xrightarrow{\mathrm{SOT}^*}I$ 且一致有界。又常数网 $T\xrightarrow{\mathrm{SOT}^*}T$，由定理 3.7.14（一致有界 $\mathrm{SOT}^*$ 保持乘法），三因子乘积 $T_F=P_F T P_F\xrightarrow{\mathrm{SOT}^*}I\cdot T\cdot I=T$，且一致有界 $\|T_F\|\le\|P_F\|\|T\|\|P_F\|\le\|T\|$。再套用推论 3.7.15 的星多项式版本，立得 $p(T_F,T_F^*)\xrightarrow{\mathrm{SOT}^*}p(T,T^*)$。第五章证明多项式演算估计 $\|p(T)\|\le\max_{[-\|T\|,\|T\|]}|p|$（对自伴 $T$）正是直接建立在这一步有限秩压缩强收敛之上！

[返回目录](index.md){ .md-button }
