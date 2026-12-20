---
title: 第零章：泛函分析的主线与记号
date: 2026-10-04
updated: 2026-12-20
description: 从变分、矩问题与积分方程出发梳理课程主线，并统一复内积、算子拓扑与无界算子定义域的记号约定。
hide:
  - navigation
categories:
  - 分析
  - 泛函分析
tags:
  - functional-analysis
  - course
---

# 第零章：泛函分析的主线与记号 { #chapter-00 }

在线性代数中求解 $Ax=b$ 时，未知量是有限维向量；而在微分方程、傅里叶分析与矩问题中，未知量是一整个函数或测度。把函数放进无穷维线性空间只是第一步，真正决定分析成败的是给空间和算子选定合适的范数、拓扑与定义域，使逼近和取极限有据可循。

## 1. 为什么只有线性结构还不够 { #section-1 }

函数列 $u_n$ 逐点收敛到 $u$，并不能自动保证积分或导数收敛：

$$
\int u_n\nrightarrow\int u,\qquad u_n'\nrightarrow u'.
$$

在无穷维空间里，不同的范数衡量完全不同的误差尺度；同一线性映射在一种范数下连续，换一种范数就可能无界。

!!! example "同一组函数上的两种误差尺度"

    在 $C([0,1])$ 上比较一致范数与 $L^2$ 范数：

    $$
    \|u\|_\infty=\max_{x\in[0,1]}|u(x)|,\qquad
    \|u\|_2=\left(\int_0^1|u(x)|^2\,\mathrm{d}x\right)^{1/2}.
    $$

    前者控制每一点的最大偏差，后者只控制均方误差。高度保持为 $1$、底宽缩向 $0$ 的窄尖峰具有趋于 $0$ 的 $L^2$ 范数，点值泛函 $u\mapsto u(0)$ 在 $\|\cdot\|_\infty$ 下连续，在 $\|\cdot\|_2$ 下却不连续。

## 2. 三个问题出发点 { #section-2 }

### 2.1 变分与弱收敛：为什么需要泛函与弱-\* 拓扑 { #section-2-1 }

考虑能量泛函

$$
J(u)=\frac12\int_0^1|u'|^2\,\mathrm{d}x-\int_0^1 f u\,\mathrm{d}x.
$$

对实值函数沿测试方向 $v$ 求一阶变分，得到

$$
\left.\frac{\mathrm{d}}{\mathrm{d}t}J(u+tv)\right|_{t=0}
=\int_0^1 u'v'\,\mathrm{d}x-\int_0^1 fv\,\mathrm{d}x.
$$

固定 $u$ 后，右端关于测试向量 $v$ 是线性映射。无穷维空间的闭单位球在范数拓扑下不再紧（Riesz 引理），有界近似解列未必有范数收敛子列；退一步只要求“在每个测试向量上的配对值收敛”，便引出对偶空间与弱-\* 紧性（第二章 Banach–Alaoglu 定理）。

### 2.2 矩问题与 GNS 构造：怎样从代数正性走到谱测度 { #section-2-2 }

若已知未知正测度 $\mu$ 的各阶矩 $c_n=\int x^n\,\mathrm{d}\mu(x)$（$n\in\mathbb N$），就知道了它在多项式代数 $\mathbb C[x]$ 上的线性泛函

$$
\Lambda\left(\sum_{k=0}^N a_k x^k\right)=\sum_{k=0}^N a_k c_k.
$$

怎样的数列 $(c_n)$ 来自某个正测度？课程的核心路线不是局限于一维多项式的初等逼近，而是第四章的 **GNS 构造**：只要含幺 $*$-代数上的线性泛函满足正性 $\Lambda(a^*a)\ge 0$，就能商去零范数左理想构造内积空间，把代数乘法实现为对称算子或酉算子，再交给第五至七章的谱定理一次性还原代表测度。这条路线同时打通了多项式矩问题、离散三角矩问题（Carathéodory–Toeplitz 定理）与连续三角矩问题（Bochner 定理）。

### 2.3 算子方程与微分算子：为什么谱理论必须处理连续谱与定义域 { #section-2-3 }

对积分方程 $u-\lambda Ku=f$，当 $K$ 是紧自伴算子时，第八章的紧谱定理仍能像有限维矩阵那样按正交特征向量展开。但在 $L^2([0,1])$ 上的坐标乘法 $(Tf)(x)=xf(x)$ 没有任何非零特征向量，谱却是整个区间 $[0,1]$；而在有界区间或实轴上研究动量算子 $-i\,\mathrm d/\mathrm dx$ 和 Laplacian $-\Delta$ 时，算子无界，边界条件直接进入定义域，差一个边界条件就会在“对称但非自伴”“本质自伴”与“有无穷多自伴扩张”之间切换（第六、七章）。

## 3. 贯穿第 2–8 章的三项核心技术 { #section-3 }

复习与解题时，几乎所有大定理的证明都在反复组合以下三步：

| 核心技术 | 典型定理与章节 | 关键核查条件 |
| --- | --- | --- |
| **一致有界 + 稠密测试集延拓** | 稠密线性/多线性延拓（§2.4）、$\ell^p$ 有界集弱-\* 坐标判据（§2.8）、强连续酉群检验（§7.3） | 靶空间是否完备？算子族或泛函族是否有**一致范数界**？ |
| **用函数的收敛性控制算子的收敛性** | 有界/无界 Borel 函数演算（§5.5, §5.7, §6.10）、平均遍历定理（§5.9, 题 7.9） | 一致收敛给算子范数收敛；一致有界逐点收敛在向量谱测度下给 SOT/SOT\* 收敛；算子乘法在 SOT 下须控左因子一致有界（§3.7） |
| **用图与正交补处理无界定义域** | 闭算子与伴随、Cayley 变换与亏空间（§6.3–6.7）、图投影 $\Pi_T$ 证 $T^*T$ 自伴与抽象梯度可闭（§7.1–7.2） | 包含关系 $S\subseteq T$ 是否补齐了双向定义域验证？伴随算子定义域 $D(T^*)$ 是否稠密？ |

## 4. 全篇记号约定（对齐讲义与考卷） { #section-4 }

为了便于对照课程原版讲义、作业与往年期末真题，全套笔记统一采用以下记号，并在首次出现处注明讲义同义写法：

!!! definition "数集、标量域与常见函数空间"

    - 自然数集含零：$\mathbb N=\{0,1,2,\ldots\}$；正整数集记作 $\mathbb Z_+=\{1,2,\ldots\}$；非负实数记作 $\mathbb R_+=[0,\infty)$；单位圆周记作 $\mathbb T=\{z\in\mathbb C:|z|=1\}$。
    - 除特别声明为实空间（如凸集实分离或 $C([a,b],\mathbb R)$）外，默认标量域 $\mathbb F=\mathbb C$。
    - $m$ 常表示 $\mathbb R^N$ 或区间上的 Lebesgue 测度。$C_c(X)$、$C_0(X)$、$C_b(X)$ 分别表示局部紧 Hausdorff（LCH）空间 $X$ 上的紧支集连续函数、无穷远趋零连续函数与有界连续函数空间；$\mathrm{Bor}_b(X)$ 表示 $X$ 上的有界 Borel 可测函数代数。
    - $C_c^\infty(\Omega)$ 表示开集 $\Omega\subset\mathbb R^N$ 上的紧支集光滑复值函数空间；在离散空间 $X$ 上，$C_c(X)$ 恰为有限支集函数空间。

!!! definition "复内积约定：第一变量共轭线性，第二变量线性（物理约定）"

    全篇与归斌老师讲义一致，复半双线性形式与内积采用**左共轭线性、右线性**：

    $$
    \langle \alpha x+\beta y,z\rangle
    =\overline\alpha\langle x,z\rangle+\overline\beta\langle y,z\rangle,\qquad
    \langle x,\alpha y+\beta z\rangle
    =\alpha\langle x,y\rangle+\beta\langle x,z\rangle.
    $$

    讲义与考卷中常写作竖线记号 $\langle x\mid y\rangle$，本笔记中 $\langle x,y\rangle$ 与 $\langle x\mid y\rangle$ 含义完全相同。在此约定下：

    - $L^2(X,\mu)$ 的内积为 $\langle f,g\rangle=\int_X \overline{f(x)}\,g(x)\,\mathrm{d}\mu(x)$；
    - 标准正交基展开系数写作 $x=\sum_j \langle e_j,x\rangle e_j$（或讲义写法 $\sum_j e_j\langle e_j\mid x\rangle$）；
    - Hilbert 空间 Riesz–Fréchet 表示将 $y\in H$ 对应为有界线性泛函 $x\mapsto\langle y,x\rangle$（映射 $y\mapsto\langle y,\cdot\rangle$ 共轭线性等距）；
    - 算子伴随关系为 $\langle y,Tx\rangle=\langle T^*y,x\rangle$（等价于 $\langle Tx,y\rangle=\langle x,T^*y\rangle$）；
    - Banach 空间与对偶空间的**双线性**配对写作 $\varphi(x)$ 或显式标明下标 $\langle \varphi,x\rangle_{X^*,X}$，不与共轭线性的 Hilbert 内积混用。

!!! definition "有界算子、无界算子与谱记号"

    - **有界算子空间**：赋范空间之间的有界线性算子空间记为 $\mathcal L(X,Y)$（亦记作 $\mathcal B(X,Y)$，原讲义花体 $\mathfrak L(H)$），简写 $\mathcal L(H)=\mathcal L(H,H)$；连续对偶空间为 $X^*=\mathcal L(X,\mathbb F)$。
    - **算子拓扑**：$\mathcal L(H)$ 上的算子范数拓扑、强-\* 算子拓扑、强算子拓扑、弱算子拓扑分别简记为 Norm、$\mathrm{SOT}^*$、$\mathrm{SOT}$、$\mathrm{WOT}$。
    - **无界算子默认约定**：在第 6–8 章及期末考卷中，凡未声明 $T\in\mathcal L(H)$ 时，说“对称算子（Hermitian 算子）”“自伴算子”“正算子”**均默认允许无界算子**。定义域记为 $D(T)$（原讲义记 $\mathcal D(T)$），核与值域记为 $\ker T$（或 $\operatorname{Ker}T$）与 $\operatorname{Ran}T$（原讲义记 $\operatorname{Rng}T$）。$S\subseteq T$ 表示图包含，即 $D(S)\subseteq D(T)$ 且 $T|_{D(S)}=S$。
    - **投影与谱**：Hilbert 空间中未加修饰的“投影算子（projection）”均指**正交投影**（$P^2=P=P^*$）。单个算子的谱记作 $\sigma(T)$ 或 $\operatorname{Sp}(T)$，交换算子组 $T_\bullet=(T_1,\ldots,T_N)$ 的联合谱统一记作 $\operatorname{Sp}(T_\bullet)$。

## 5. 阅读与自检方法 { #section-5 }

手写证明时，养成逐项核对三个问题的习惯：

1. **对象是否良定义**：商空间上的映射是否不依赖代表元？无界算子复合或相减后，输入向量是否真的落在目标算子的定义域内？
2. **估计是否具有一致常数**：交换两重极限或从稠密子集延拓到全空间时，算子范数上界是否独立于逼近指标？
3. **极限是否留在要求的空间中**：目标空间是否完备？子空间是否闭？弱-\* 极限或 WOT 极限是否被误当成了范数极限或保持乘法的极限？

!!! problem "热身练习：点值泛函为什么不能被 $L^2$ 范数控制"

    在 $C([0,1])$ 上构造连续函数列 $u_n$，使 $u_n(0)=1$ 而 $\|u_n\|_2\to 0$，由此证明点值泛函 $\delta_0(u)=u(0)$ 关于 $L^2$ 范数无界，不能连续延拓到 $L^2([0,1])$。

??? proof "解"

    对 $n\in\mathbb Z_+$ 取分段线性函数 $u_n(x)=\max\{1-nx,0\}$。显然 $u_n\in C([0,1])$，$u_n(0)=1$，且

    $$
    \|u_n\|_2^2=\int_0^{1/n}(1-nx)^2\,\mathrm{d}x=\frac{1}{3n}\longrightarrow 0\quad(n\to\infty).
    $$

    若存在常数 $C>0$ 使 $|u(0)|\le C\|u\|_2$ 对所有 $u\in C([0,1])$ 成立，代入 $u_n$ 即得 $1\le C/\sqrt{3n}$，令 $n\to\infty$ 矛盾。这说明一维区间上要使点值泛函连续，空间范数必须同时控制导数（例如第六章引入的 $H^1(0,1)$ 图范数）。

[返回目录](index.md){ .md-button }
