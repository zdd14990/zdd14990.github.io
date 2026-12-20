---
title: 第四章：矩问题、正泛函延拓与 GNS 构造
date: 2026-10-04
updated: 2026-12-20
description: 从多项式矩问题的 Hankel 矩阵正性出发，建立正线性泛函的有界延拓定理与一般含幺 *-代数的 GNS 构造，打通各类矩问题向谱理论的归约主线。
hide:
  - navigation
categories:
  - 分析
  - 泛函分析
tags:
  - functional-analysis
  - moment-problem
  - spectral-theory
  - course
---

# 第四章：矩问题、正泛函延拓与 GNS 构造 { #chapter-04 }

给定一串实数 $c_0,c_1,c_2,\ldots$，何时存在正 Borel 测度 $\mu$ 使 $c_n=\int x^n\,\mathrm{d}\mu(x)$？如果只盯着一维多项式的初等行列式，矩问题看起来像孤立的古典技巧；一旦抽象为含幺 $*$-代数上的 **GNS（Gelfand–Naimark–Segal）构造**，代数上的正线性泛函就会自动长出一个内积空间与一族对称或酉算子，把多项式矩问题与离散、连续三角矩问题统一归约为第五至七章的谱定理。

## 1. 多项式矩问题与 Hankel 矩阵（§4.2） { #topic-4-2-2 }

!!! note "本章考纲范围与复习主线"

    - **核心考纲**：
      1. **§4.2 中的 Hankel 矩阵 $H$ 与 $H'$**：作为 GNS 构造在多项式代数 $\mathbb C[x]$ 上的原型例子；
      2. **§4.5 中的命题 4.5.1 与定理 4.5.2**：含幺星子代数上正线性泛函的自动有界性与保正连续延拓（第五章构造谱函数演算时直接调用）；
      3. **§4.6 习题章节（波浪线与 $\dagger$ 双重重点，Problem 4.1）**：一般含幺 $*$-代数上的 **GNS 构造存在性与唯一性完整证明**，以及**如何通过 GNS 构造将多项式矩问题转化为谱理论问题求解**，并串联第五章 **Carathéodory–Toeplitz 定理**（离散三角矩）与第七章 **Bochner 定理**（连续三角矩）。
    - **免考延伸**：§4.1（Stieltjes 变换动机）、§4.2 中通过有限维压缩 $E_n T E_n$ 与 Helly 选择逼近求解矩问题的初等路线、§4.3（正交多项式与 Jacobi 三对角矩阵）、§4.4（Padé 逼近与连分式）以及 §4.5 余部不在期末考试范围内，收束于本章 §5 折叠框供查阅。

设 $I$ 为实轴上的闭区间 $\mathbb R$、$[0,\infty)$ 或 $[0,1]$。给定实数列 $(c_n)_{n\in\mathbb N}$，寻找支撑在 $I$ 上的有限正 Borel 测度 $\mu$（使全部 $|x|^n$ 对 $\mu$ 可积），满足

$$
c_n=\int_I x^n\,\mathrm{d}\mu(x)\qquad(n=0,1,2,\ldots).
$$

按支撑集 $I$ 分别为 $\mathbb R$、$[0,\infty)$、$[0,1]$，依次称为 **Hamburger**、**Stieltjes** 与 **Hausdorff 矩问题**。

在复系数多项式空间 $\mathbb C[x]$ 上，矩序列唯一确定一个线性泛函

$$
\Lambda:\mathbb C[x]\longrightarrow\mathbb C,\qquad \Lambda\left(\sum_{n=0}^N a_n x^n\right):=\sum_{n=0}^N a_n c_n.
$$

假如 $\Lambda$ 真由某个支撑在 $I$ 上的正测度 $\mu$ 积分给出，那么对任意多项式 $p(x)=\sum_{n=0}^N a_n x^n$，非负函数 $|p(x)|^2=\overline{p(x)}p(x)$ 在 $I$ 上的积分必然非负；若 $I=[0,\infty)$，乘上 $x\ge 0$ 后 $x|p(x)|^2$ 的积分也非负；若 $I=[0,1]$，乘上 $1-x\ge 0$ 后 $(1-x)|p(x)|^2$ 的积分同样非负。把这三条要求按单项式基 $1,x,x^2,\ldots$ 展开，就得到 **Hankel 矩阵**。

!!! definition "定义：无穷矩阵的正性与 Hankel 矩阵 $H,H'$（§4.2.4, §4.2.6）"

    1. 无穷矩阵 $A=(A(m,n))_{m,n\ge 0}$ 与 $\mathbb C[x]$ 上的半双线性形式 $\omega_A(x^m,x^n):=A(m,n)$ 一一对应。称 $A$ **半正定**（记作 $A\ge 0$），若对一切有限复系数 $(a_0,\ldots,a_N)$ 都有

       $$
       \sum_{m,n=0}^N \overline{a_m}\,A(m,n)\,a_n\ge 0
       $$

       （等价于每个左上角 $(N+1)\times(N+1)$ 有限截断子矩阵半正定）；若非零系数向量总使上式严格大于 $0$，称 $A$ **正定**（$A>0$）。
    2. 对实数列 $(c_n)_{n\ge 0}$，定义**Hankel 矩阵** $H$ 与**移位 Hankel 矩阵** $H'$ 为

       $$
       H:=(c_{m+n})_{m,n\ge 0}=\begin{pmatrix}c_0&c_1&c_2&\cdots\\c_1&c_2&c_3&\cdots\\c_2&c_3&c_4&\cdots\\\vdots&\vdots&\vdots&\ddots\end{pmatrix},\qquad
       H':=(c_{m+n+1})_{m,n\ge 0}=\begin{pmatrix}c_1&c_2&c_3&\cdots\\c_2&c_3&c_4&\cdots\\c_3&c_4&c_5&\cdots\\\vdots&\vdots&\vdots&\ddots\end{pmatrix}.
       $$

    对任意实轴上的点 $x\in\mathbb R$ 及 $p(x)=\sum_{m=0}^N a_m x^m,\ q(x)=\sum_{n=0}^N b_n x^n$，定义多项式在实轴限制意义下的共轭多项式 $p^*(x):=\sum_{m=0}^N \overline{a_m}x^m$（它在实数 $x$ 处取值恰为 $\overline{p(x)}$）。于是三种矩阵二次型恰好对应：

    $$
    \sum_{m,n}\overline{a_m}c_{m+n}a_n=\Lambda(p^*p),\quad
    \sum_{m,n}\overline{a_m}c_{m+n+1}a_n=\Lambda(x\,p^*p),\quad
    \sum_{m,n}\overline{a_m}(c_{m+n}-c_{m+n+1})a_n=\Lambda((1-x)\,p^*p).
    $$

!!! theorem "定理：三类多项式矩问题可解的充要条件与商空间乘法算子（§4.2.8–4.2.10）"

    1. **必要条件与充要刻画**：实矩序列 $(c_n)_{n\ge 0}$ 来自支撑在 $I$ 上的有限正 Borel 测度 $\mu$，当且仅当满足下表中的矩阵正性条件：

       | 矩问题名称 | 测度支撑集 $I$ | 矩阵正性充要条件 | 解的唯一性 |
       | --- | --- | --- | --- |
       | **Hamburger 矩问题** | $\mathbb R$ | $H\ge 0$ | 未必唯一（不定矩问题，见第九章） |
       | **Stieltjes 矩问题** | $[0,\infty)$ | $H\ge 0$ 且 $H'\ge 0$ | 未必唯一 |
       | **Hausdorff 矩问题** | $[0,1]$ | $H\ge 0$，$H'\ge 0$ 且 $H-H'\ge 0$ | **唯一**（多项式在 $C([0,1])$ 一致稠密） |

       且当代表测度 $\mu$ 存在时，$H>0$（严格正定）当且仅当 $\operatorname{supp}\mu$ 是无限集。
    2. **多项式商空间上的对称乘法算子（定理 4.2.10）**：设 $H\ge 0$。在 $\mathbb C[x]$ 上定义正半双线性形式 $\langle f,g\rangle:=\Lambda(f^*g)$，零空间为 $\mathcal N=\{f\in\mathbb C[x]:\Lambda(f^*f)=0\}$。则在商内积空间 $V=\mathbb C[x]/\mathcal N$ 上，乘以坐标 $x$ 的映射

       $$
       T:V\longrightarrow V,\qquad T(f+\mathcal N):=xf+\mathcal N
       $$

       **良定义**（不依赖代表元）、线性且对称（$\langle\xi,T\eta\rangle=\langle T\xi,\eta\rangle$）。令单位元陪集 $\Omega:=1+\mathcal N\in V$，则对一切 $n\in\mathbb N$ 有

       $$
       c_n=\langle\Omega,T^n\Omega\rangle,\qquad \langle f+\mathcal N,T(g+\mathcal N)\rangle\text{ 的系数矩阵恰为 }H'.
       $$

??? proof "必要性与定理 4.2.10 的证明（充分性的谱理论证法见 §4）"

    **必要性**：前面已验证对任意多项式 $p$，$\Lambda(p^*p)=\int_I|p(x)|^2\,\mathrm{d}\mu(x)\ge 0$；当 $I\subset[0,\infty)$ 时 $\Lambda(xp^*p)=\int_I x|p(x)|^2\,\mathrm{d}\mu\ge 0$；当 $I=[0,1]$ 时另有 $\Lambda((1-x)p^*p)=\int_0^1(1-x)|p(x)|^2\,\mathrm{d}\mu\ge 0$。若 $\operatorname{supp}\mu$ 有限（设含点 $x_1,\ldots,x_k$），非零多项式 $p(x)=\prod_{j=1}^k(x-x_j)$ 在 $\operatorname{supp}\mu$ 上恒为零，使 $\Lambda(p^*p)=0$，$H$ 退化；反之若 $\operatorname{supp}\mu$ 无限，任何非零多项式至多有限个零点，必在支集某点 $x_0$ 处 $|p(x_0)|>0$，由连续性与支集定义（$x_0$ 的每个开邻域测度严格正）得 $\int|p|^2\,\mathrm{d}\mu>0$，故 $H>0$。紧区间 $[0,1]$ 上若两正测度矩全同，由 Weierstrass 定理多项式在 $C([0,1])$ 中一致稠密，两测度对一切连续函数积分相同，由第一章 Riesz–Markov 唯一性必相等。

    **定理 4.2.10（$T$ 的良定义与对称性）**：要证 $T(f+\mathcal N)=xf+\mathcal N$ 良定义，只需证 $f\in\mathcal N\implies xf\in\mathcal N$。设 $f\in\mathcal N$，即 $\|f\|^2=\Lambda(f^*f)=0$。由第三章推论 3.1.10（正半定形式的零范数向量与一切向量正交），对**任意**多项式 $g\in\mathbb C[x]$ 均有 $\langle f,g\rangle=\Lambda(f^*g)=0$。特别取 $g=x^2 f\in\mathbb C[x]$，并注意 $(xf)^*(xf)=x^2 f^*f=f^*(x^2 f)$，立得

    $$
    \|xf\|^2=\Lambda\big((xf)^*(xf)\big)=\Lambda\big(f^*(x^2 f)\big)=\langle f,x^2 f\rangle=0!
    $$

    因此 $x\mathcal N\subset\mathcal N$，$T$ 良定义且线性。最后对任意 $f,g\in\mathbb C[x]$，因 $x^*=x$，

    $$
    \langle f+\mathcal N,T(g+\mathcal N)\rangle=\Lambda(f^*(xg))=\Lambda((xf)^*g)=\langle T(f+\mathcal N),g+\mathcal N\rangle,
    $$

    故 $T$ 是内积空间 $V$ 上的对称算子，且 $\langle\Omega,T^n\Omega\rangle=\langle 1+\mathcal N,x^n+\mathcal N\rangle=\Lambda(1^*\cdot x^n)=c_n$。

## 2. 稠密含幺星子代数上的正线性泛函延拓（§4.5） { #topic-4-5-1 }

在第五章建立连续函数演算与谱测度时，经常先在一个稠密的含幺星子代数 $A\subset\ell^\infty(X,\mathbb C)$（例如紧集上的多项式代数或三角多项式代数）上构造一个**正线性泛函** $\Lambda$。第二章的稠密延拓定理需要事先知道“$\Lambda$ 关于一致范数有界”；而下面这两个命题说明：**在含幺函数代数上，“正性”自动蕴含“一致范数有界性”**，并且在一致闭包上能保持正性！

!!! theorem "命题：含幺函数星子代数上的正泛函自动有界（命题 4.5.1）"

    设 $X$ 为非空集合，$A\subset\ell^\infty(X,\mathbb F)$（配一致范数 $\|f\|_\infty=\sup_{x\in X}|f(x)|$ 与点态共轭星运算 $f^*=\overline f$）是包含常值函数 $1$ 的含幺星子代数。若线性映射 $\Lambda:A\to\mathbb F$ 在点态非负函数上非负（即 $f\in A,\ f\ge 0\implies\Lambda(f)\ge 0$），则 $\Lambda$ 有界，且

    $$
    \|\Lambda\|=\Lambda(1).
    $$

??? proof "证明"

    **第一步（实值元素）**：设 $h\in A$ 为实值函数（$h^*=h$）。首先对任意点态非负 $g\in A$，因 $\Lambda(g)\ge 0$，必有 $\Lambda(g)\in\mathbb R$；对一般实值 $h$，由 $-\|h\|_\infty 1\le h\le\|h\|_\infty 1$ 知 $h+\|h\|_\infty 1\ge 0$ 且 $\|h\|_\infty 1-h\ge 0$。对这两个非负元素应用 $\Lambda$ 的正性，知 $\Lambda(h)=\Lambda(h+\|h\|_\infty 1)-\|h\|_\infty\Lambda(1)\in\mathbb R$，并且

    $$
    -\|h\|_\infty\Lambda(1)\le \Lambda(h)\le \|h\|_\infty\Lambda(1)\quad\Longrightarrow\quad |\Lambda(h)|\le\Lambda(1)\,\|h\|_\infty.
    $$

    **第二步（复值元素，两种简洁证法）**：

    - **法一（旋转相位取实部）**：对任意 $f\in A$，取模为 $1$ 的复数 $z\in\mathbb C$（$|z|=1$）使 $z\Lambda(f)=|\Lambda(f)|$。因 $A$ 是星子代数，$\operatorname{Re}(zf)=\frac12(zf+\overline z f^*)\in A$ 是实值函数，且 $\|\operatorname{Re}(zf)\|_\infty\le\|zf\|_\infty=\|f\|_\infty$；又 $\operatorname{Im}(zf)=\frac{1}{2i}(zf-\overline z f^*)\in A$ 也是实值函数，由第一步知 $\Lambda(\operatorname{Im}(zf))\in\mathbb R$。故

      $$
      |\Lambda(f)|=\operatorname{Re}(z\Lambda(f))=\Lambda(\operatorname{Re}(zf))\le \Lambda(1)\,\|\operatorname{Re}(zf)\|_\infty\le \Lambda(1)\,\|f\|_\infty.
      $$

    - **法二（直接用第三章正形式 Cauchy–Schwarz，两行完成）**：注意 $f\in A\implies f^*f=|f|^2\ge 0\implies\Lambda(f^*f)\ge 0$，故 $(g,f)\mapsto\Lambda(g^*f)$ 是 $A$ 上的正半双线性形式！由定理 3.1.9 及 $0\le\|f\|_\infty^2 1-f^*f$，

      $$
      |\Lambda(f)|^2=|\Lambda(1^* f)|^2\le \Lambda(1^*1)\,\Lambda(f^*f)\le \Lambda(1)\cdot \Lambda(\|f\|_\infty^2 1)=\Lambda(1)^2\|f\|_\infty^2.
      $$

    两种证法均给出 $\|\Lambda\|\le\Lambda(1)$；再代入单位向量 $\|1\|_\infty=1$ 得 $\|\Lambda\|\ge\Lambda(1)$，故 $\|\Lambda\|=\Lambda(1)$。

!!! theorem "定理：正线性泛函向一致闭包的保正连续延拓（定理 4.5.2）"

    设 $A\subset\ell^\infty(X,\mathbb F)$ 是含幺星子代数，$\overline A\subset\ell^\infty(X,\mathbb F)$ 是其一致范数闭包。假设 $\overline A$ 中**每个点态非负函数 $f\ge 0$ 都能写成平方形式 $f=g^*g$**（其中 $g\in\overline A$，例如 $\overline A=C(K)$ 中非负连续函数的算术平方根 $\sqrt f\in C(K)$）。

    则限制映射 $\widetilde\Lambda\mapsto\widetilde\Lambda|_A$ 给出 $\overline A$ 上全体正线性泛函与 $A$ 上全体正线性泛函之间的一一对应，保持非负线性组合且保持范数 $\|\widetilde\Lambda\|=\|\Lambda\|=\Lambda(1)$。

??? proof "证明"

    给定 $A$ 上的正线性泛函 $\Lambda$，由命题 4.5.1 知 $\Lambda$ 关于一致范数有界且 $\|\Lambda\|=\Lambda(1)$。因靶空间 $\mathbb F$ 完备，由第二章定理 2.4.2，$\Lambda$ 唯一保范数连续延拓为有界线性泛函 $\widetilde\Lambda:\overline A\to\mathbb F$。

    只需验证 $\widetilde\Lambda$ 在 $\overline A$ 上仍然**保正性**（注意：一般点态非负函数 $f\in\overline A$ 未必能被 $A$ 中**非负**函数直接一致逼近，例如含负小振荡的多项式逼近非负连续函数，这就是为什么要用平方分解 $f=g^*g$！）：任取 $f\in\overline A,\ f\ge 0$，按假设写 $f=g^*g$（$g\in\overline A$），取序列 $g_n\in A$ 使 $\|g_n-g\|_\infty\to 0$。由一致范数下乘法与共轭的连续性，$\|g_n^* g_n-f\|_\infty=\||g_n|^2-|g|^2\|_\infty\to 0$。因为每个 $g_n^* g_n=|g_n|^2\in A$ 在 $X$ 上点态非负，有 $\Lambda(g_n^* g_n)\ge 0$；由 $\widetilde\Lambda$ 连续取极限即得

    $$
    \widetilde\Lambda(f)=\lim_{n\to\infty}\Lambda(g_n^* g_n)\ge 0.
    $$

    反向限制显然仍为正泛函，唯一性保证两方向互逆且保持锥结构。

## 3. GNS 构造及其唯一性（§4.6 波浪线 / † 核心：Problem 4.1） { #section-3 }

现在把 §1 中多项式商空间 $\mathbb C[x]/\mathcal N$ 的构造推广到**任意含幺 $*$-代数**（不必交换！）。这是考纲用波浪线单独划出、在正文中也带 $\dagger$ 引用的全书枢纽。

!!! definition "定义：含幺 $*$-代数、代数正泛函与预酉表示（§4.6, 定义 5.5.3）"

    1. **含幺 $*$-代数**：具有乘法单位元 $1_{\mathcal A}$ 的复结合代数 $\mathcal A$，配备一个**对合（involution）** $x\mapsto x^*$，对一切 $x,y\in\mathcal A$ 与 $a,b\in\mathbb C$ 满足：

       $$
       (ax+by)^*=\overline a\,x^*+\overline b\,y^*,\qquad (xy)^*=y^*x^*,\qquad (x^*)^*=x.
       $$

       （由此自动有 $1_{\mathcal A}^*=1_{\mathcal A}$：因为对任意 $y$，$1^* y=(y^* 1)^*=y^{**}=y$ 且 $y 1^*=(1 y^*)^*=y$。）
    2. **正线性泛函**：线性映射 $\Lambda:\mathcal A\to\mathbb C$，若对一切 $x\in\mathcal A$ 满足 **$\Lambda(x^*x)\ge 0$**，称为 $\mathcal A$ 上的（代数）正线性泛函。
    3. **预酉表示（pre-unitary representation）**：二元组 $(\pi,V)$，其中 $V$ 是内积空间，$\pi:\mathcal A\to\operatorname{Lin}(V)$ 是到 $V$ 上全体（未必有界的）线性算子空间的线性映射，对一切 $x,y\in\mathcal A$ 与 $\xi,\eta\in V$ 满足：

       $$
       \pi(xy)=\pi(x)\pi(y),\qquad \pi(1_{\mathcal A})=\mathrm{id}_V,\qquad \langle\eta,\pi(x)\xi\rangle_V=\langle\pi(x^*)\eta,\xi\rangle_V.
       $$

       若存在向量 $\Omega\in V$ 使 $\pi(\mathcal A)\Omega:=\{\pi(f)\Omega:f\in\mathcal A\}=V$，称 $\Omega$ 为 $(\pi,V)$ 的（代数）**循环向量**。

!!! theorem "定理：GNS 构造的存在性与酉唯一性（波浪线 / † 讲义 Problem 4.1）"

    设 $\mathcal A$ 是含幺 $*$-代数，$\Lambda:\mathcal A\to\mathbb C$ 是满足 $\Lambda(x^*x)\ge 0$（$\forall x\in\mathcal A$）的线性映射。在 $\mathcal A\times\mathcal A$ 上定义半双线性形式

    $$
    \langle x,y\rangle:=\Lambda(x^*y).
    $$

    1. **商空间与左理想**：$\langle\cdot,\cdot\rangle$ 是正半双线性形式；零范数子空间 $\mathcal N=\{g\in\mathcal A:\Lambda(g^*g)=0\}$ 是 $\mathcal A$ 的**左理想**（$f\in\mathcal A,g\in\mathcal N\implies fg\in\mathcal N$）。因此在配备商内积的商空间 $V=\mathcal A/\mathcal N$ 上，左乘映射

       $$
       \pi:\mathcal A\longrightarrow\operatorname{Lin}(V),\qquad \pi(f)(g+\mathcal N):=fg+\mathcal N
       $$

       良定义且关于 $f$ 线性。
    2. **预酉表示与循环向量**：令 $\Omega:=1_{\mathcal A}+\mathcal N\in V$，则 $(\pi,V)$ 是 $\mathcal A$ 的预酉表示，且满足

       $$
       \pi(\mathcal A)\Omega=V,\qquad \|\Omega\|^2=\Lambda(1_{\mathcal A}),\qquad \langle\Omega,\pi(f)\Omega\rangle=\Lambda(f)\quad(\forall f\in\mathcal A).
       $$

    3. **唯一性（直至唯一酉等价）**：若 $(\pi',V')$ 是 $\mathcal A$ 在另一内积空间 $V'$ 上的预酉表示，且 $\Omega'\in V'$ 同样满足 $\pi'(\mathcal A)\Omega'=V'$ 与 $\langle\Omega',\pi'(f)\Omega'\rangle_{V'}=\Lambda(f)$（$\forall f\in\mathcal A$，特别取 $f=1_{\mathcal A}$ 自动含 $\|\Omega'\|^2=\Lambda(1_{\mathcal A})$），则存在**唯一的酉映射** $\Phi:V\to V'$，使得

       $$
       \Phi\Omega=\Omega',\qquad \Phi\pi(f)=\pi'(f)\Phi\quad(\forall f\in\mathcal A).
       $$

??? proof "完整分步证明（考纲必会）"

    先核实 $\langle x,y\rangle=\Lambda(x^*y)$ 是正半双线性形式：对 $y$ 线性显然；对 $x$ 有 $\langle ax_1+bx_2,y\rangle=\Lambda((\overline a x_1^*+\overline b x_2^*)y)=\overline a\langle x_1,y\rangle+\overline b\langle x_2,y\rangle$；正性为 $\langle x,x\rangle=\Lambda(x^*x)\ge 0$。故第三章定理 3.1.9–3.1.10 与练习 3.2.2 全部适用，$V=\mathcal A/\mathcal N$ 获得非退化商内积 $\langle x+\mathcal N,y+\mathcal N\rangle=\Lambda(x^*y)$。

    **证明 (1)（核心一步：证 $\mathcal N$ 是左理想）**：
    任取 $f\in\mathcal A$ 与 $g\in\mathcal N$。利用 $(fg)^*(fg)=g^* f^* f g=g^*(f^*fg)$，将范数平方改写回以 $g$ 为第一变量的形式配对：

    $$
    \|fg\|^2=\Lambda\big((fg)^*(fg)\big)=\Lambda\big(g^*(f^*fg)\big)=\langle g,\,f^*fg\rangle.
    $$

    由推论 3.1.10（正半定形式中 $\|g\|=0\implies g$ 与 $\mathcal A$ 中**一切**元素正交），上式右端 $\langle g,f^*fg\rangle=0$，故 $fg\in\mathcal N$！
    于是若 $g+\mathcal N=g'+\mathcal N$（即 $g-g'\in\mathcal N$），则 $fg-fg'=f(g-g')\in\mathcal N$，表明 $\pi(f)(g+\mathcal N)=fg+\mathcal N$ 与代表元选取无关。代数结合律与分配律直接给出每个 $\pi(f)\in\operatorname{Lin}(V)$ 且 $f\mapsto\pi(f)$ 线性。

    **证明 (2)**：记陪集 $[g]=g+\mathcal N$，$\Omega=[1_{\mathcal A}]$。对任意 $x,y,g,h\in\mathcal A$：

    - **保乘法与保单位**：$\pi(xy)[g]=[xyg]=\pi(x)[yg]=\pi(x)\pi(y)[g]$，$\pi(1_{\mathcal A})[g]=[1_{\mathcal A}g]=[g]$；
    - **星运算变形式伴随**：利用 $(x^*h)^*=h^*(x^*)^*=h^*x$，

      $$
      \langle [h],\pi(x)[g]\rangle=\Lambda(h^*(xg))=\Lambda\big((x^*h)^*g\big)=\langle \pi(x^*)[h],[g]\rangle;
      $$

    - **循环性与泛函还原**：因 $\pi(f)\Omega=[f\cdot 1_{\mathcal A}]=[f]$，当 $f$ 遍历 $\mathcal A$ 时 $\pi(f)\Omega$ 遍历整个商空间 $V$；又 $1_{\mathcal A}^*=1_{\mathcal A}$，故 $\langle\Omega,\pi(f)\Omega\rangle=\Lambda(1_{\mathcal A}^* f)=\Lambda(f)$，取 $f=1_{\mathcal A}$ 得 $\|\Omega\|^2=\Lambda(1_{\mathcal A})$。

    **证明 (3)（在循环生成集上用内积相等同步证良定义与等距）**：
    若满足交织条件的映射 $\Phi:V\to V'$ 存在，则对任意 $\pi(f)\Omega\in V$ 必有 $\Phi(\pi(f)\Omega)=\pi'(f)\Phi\Omega=\pi'(f)\Omega'$。因为 $\pi(\mathcal A)\Omega=V$，这首先证明了 $\Phi$ 若存在则**唯一**，同时也告诉我们只能按 $\Phi(\pi(f)\Omega):=\pi'(f)\Omega'$ 来定义 $\Phi$。

    关键计算两侧内积：对任意 $f,g\in\mathcal A$，利用 $(\pi',V')$ 的预酉表示性质，

    $$
    \langle\pi'(f)\Omega',\pi'(g)\Omega'\rangle_{V'}
    =\langle\Omega',\pi'(f^*)\pi'(g)\Omega'\rangle_{V'}
    =\langle\Omega',\pi'(f^*g)\Omega'\rangle_{V'}
    =\Lambda(f^*g)
    =\langle\pi(f)\Omega,\pi(g)\Omega\rangle_V.\qquad(\ast)
    $$

    - **良定义**：若 $\pi(f)\Omega=\pi(g)\Omega$，即 $\|\pi(f-g)\Omega\|_V^2=0$，在 $(\ast)$ 中对 $f-g$ 取范数得 $\|\pi'(f)\Omega'-\pi'(g)\Omega'\|_{V'}^2=\|\pi'(f-g)\Omega'\|_{V'}^2=\|\pi(f-g)\Omega\|_V^2=0$；因 $V'$ 是非退化内积空间，故 $\pi'(f)\Omega'=\pi'(g)\Omega'$，$\Phi$ 良定义！
    - **线性、等距与满射**：$\Phi(a\pi(f)\Omega+b\pi(g)\Omega)=\Phi(\pi(af+bg)\Omega)=\pi'(af+bg)\Omega'=a\Phi(\pi(f)\Omega)+b\Phi(\pi(g)\Omega)$；$(\ast)$ 式恰为保内积 $\langle\Phi\xi,\Phi\eta\rangle_{V'}=\langle\xi,\eta\rangle_V$；而 $\Phi(V)=\pi'(\mathcal A)\Omega'=V'$ 满射，故 $\Phi$ 是酉映射。
    - **交织条件验证**：$\Phi\Omega=\Phi(\pi(1_{\mathcal A})\Omega)=\pi'(1_{\mathcal A})\Omega'=\Omega'$；对任意 $\xi=\pi(g)\Omega\in V$，$\Phi\pi(f)\xi=\Phi(\pi(fg)\Omega)=\pi'(fg)\Omega'=\pi'(f)\pi'(g)\Omega'=\pi'(f)\Phi\xi$，故 $\Phi\pi(f)=\pi'(f)\Phi$。

!!! note "Hankel 矩阵正是 $\mathbb C[x]$ 上 GNS 构造的矩阵（注 4.6.1）"

    将 Problem 4.1 取 $\mathcal A=\mathbb C[x]$（规定星运算为系数取共轭 $p^*(x)=\sum\overline{a_n}x^n$，故 $x^*=x$），线性泛函 $\Lambda(x^n)=c_n$：

    - 条件“$\Lambda$ 是正线性泛函（$\Lambda(p^*p)\ge 0$）”**一字不差就是 Hankel 矩阵半正定 $H\ge 0$**（因为单项式基 $(x^n)_{n\ge 0}$ 的 Gram 矩阵 $\langle x^m,x^n\rangle=\Lambda(x^{m+n})=c_{m+n}$ 就是 $H$）；
    - GNS 预酉表示中的生成算子 $T=\pi(x)$ 满足 $\pi(x)^*=\pi(x^*)=\pi(x)$（即定理 4.2.10 的对称乘法算子），而 $T$ 的二次型配对矩阵 $\langle x^m,\pi(x)x^n\rangle=\Lambda(x^{m+n+1})=c_{m+n+1}$ **恰为移位 Hankel 矩阵 $H'$**！

## 4. 用 GNS 构造把各类矩问题转化为谱理论问题（考纲主线串联） { #section-4 }

考纲明确要求：**不需要掌握 §4.2 有限截断逼近法，但必须清楚如何用 GNS 构造把多项式矩问题转化为谱理论问题求解，并理解它如何与第五章 Carathéodory–Toeplitz 定理（离散三角矩）和第七章 Bochner 定理（连续三角矩）统一在同一框架下。**

取 GNS 内积空间 $V=\mathcal A/\mathcal N$ 的 Hilbert 完备化 $\mathcal H:=\overline V$（第三章 $\dagger$ 题 3.2）。$V$ 是 $\mathcal H$ 的稠密线性子空间，循环向量 $\Omega=[1_{\mathcal A}]\in V\subset\mathcal H$。从 $(\pi,V,\Omega)$ 到代表测度 $\mu$ 的落脚点只有三步：**① 用正性把代数生成元 $\pi(f)$ 实现或扩张为 $\mathcal H$ 上的自伴/酉算子；② 调用对应版本的谱定理取得 $\Omega$ 的向量谱测度 $\mu_\Omega$；③ 用 $c=\langle\Omega,\pi(f)\Omega\rangle$ 读出矩积分等式。**

### 4.1 三类多项式矩问题的 GNS + 谱理论解法

在 $\mathcal A=\mathbb C[x]$ 上由 $H\ge 0$ 执行 GNS 构造，得到 $\mathcal H=\overline V$ 的稠密子空间 $V=\mathbb C[x]/\mathcal N$ 上的对称算子 $T=\pi(x)$（定义域 $D(T)=V$），满足 $c_n=\langle\Omega,T^n\Omega\rangle$：

1. **Hausdorff 矩问题（$I=[0,1]$，$H\ge 0,\ H'\ge 0,\ H-H'\ge 0$）$\longrightarrow$ 第五章有界自伴算子谱定理**：
   - 由 $H'\ge 0$ 与 $H-H'\ge 0$，对一切 $\xi=[p]\in V$ 有

     $$
     0\le \langle\xi,T\xi\rangle=\Lambda(x\,p^*p)\le \Lambda(p^*p)=\|\xi\|^2,
     $$

     即形式偏序 $0\le\omega_T\le\langle\cdot,\cdot\rangle$。
   - **由正性直接推出 $T$ 有界**：对任意单位向量 $\xi,\eta\in V$，选 $|z|=1$ 使 $|\langle\eta,T\xi\rangle|=\operatorname{Re}\langle z\eta,T\xi\rangle$；由实极化展开与 $0\le\langle u,Tu\rangle\le\|u\|^2$，

     $$
     |\langle\eta,T\xi\rangle|=\frac14\Big(\langle\xi+z\eta,T(\xi+z\eta)\rangle-\langle\xi-z\eta,T(\xi-z\eta)\rangle\Big)
     \le\frac14\|\xi+z\eta\|^2\le 1
     $$

     （直接调命题 3.2.12 亦立得 $\|T\|\le 4<\infty$）。在 $T\xi\ne 0$ 时取 $\eta=T\xi/\|T\xi\|\in V$ 即得 $\|T\xi\|\le\|\xi\|$！
   - 由第二章定理 2.4.2，$T$ 唯一连续延拓为完备空间 $\mathcal H$ 上的**有界自伴算子** $\overline T\in\mathcal L(\mathcal H)$，且保持 $0\le\overline T\le I$。由第五章有界自伴算子的 Borel 函数演算（定理 5.5.17 与 §5.8），$\overline T$ 的谱满足 $\sigma(\overline T)\subset[0,1]$，向量 $\Omega$ 对应 $[0,1]$ 上唯一有限正 Borel 测度 $\mu_\Omega$（总质量 $\mu_\Omega([0,1])=\|\Omega\|^2=c_0$），使得对一切多项式（进而在 $[0,1]$ 上的连续/有界 Borel 函数）成立 $\langle\Omega,f(\overline T)\Omega\rangle=\int_0^1 f(x)\,\mathrm{d}\mu_\Omega(x)$。取 $f(x)=x^n$，注意在 $V$ 上 $\overline T^n\Omega=T^n\Omega$，立得

     $$
     c_n=\langle\Omega,\overline T^n\Omega\rangle=\int_{[0,1]}x^n\,\mathrm{d}\mu_\Omega(x)\qquad(\forall n\in\mathbb N).
     $$

2. **Stieltjes 矩问题（$I=[0,\infty)$，$H\ge 0,\ H'\ge 0$）$\longrightarrow$ 第七章 Friedrichs 扩张 + 第六章无界谱定理**：
   - 此时 $T=\pi(x)$（$D(T)=V$）是 $\mathcal H$ 上稠密定义的无界对称算子，且由 $H'\ge 0$ 知 $\langle[p],T[p]\rangle=\Lambda(x\,p^*p)\ge 0$，即 **$T$ 是正 Hermitian 算子**！
   - 由第七章 §7.2（抽象梯度与定义 7.2.6），**任意稠定正 Hermitian 算子必存在正自伴扩张**——取其 Friedrichs 扩张 $\widetilde T:=T_F\supseteq T$，它是 $\mathcal H$ 上的正自伴算子，故谱满足 $\operatorname{Sp}(\widetilde T)\subset[0,\infty)$（命题 7.1.2）。
   - 因为 $T(V)\subset V\subset D(\widetilde T)$，归纳知对一切 $k\in\mathbb N$ 均有 $\Omega\in V\subset D(\widetilde T^k)$ 且 $\widetilde T^k\Omega=T^k\Omega$。调用第六章无界自伴算子的 Borel 函数演算（定理 6.10.1），向量谱测度 $\mu_\Omega$ 支撑在 $\operatorname{Sp}(\widetilde T)\subset[0,\infty)$ 上；因 $\Omega\in D(\widetilde T^k)=D(x^k(\widetilde T))$，平方可积域条件自动给出 $\int_{[0,\infty)}|x|^{2k}\,\mathrm{d}\mu_\Omega=\|\widetilde T^k\Omega\|^2=c_{2k}<\infty$（从而由 Cauchy–Schwarz 一切 $|x|^n$ 对 $\mu_\Omega$ 可积），配对公式直接给出

     $$
     c_n=\langle\Omega,\widetilde T^n\Omega\rangle=\int_{[0,\infty)}x^n\,\mathrm{d}\mu_\Omega(x)\qquad(\forall n\in\mathbb N).
     $$

3. **Hamburger 矩问题（$I=\mathbb R$，仅 $H\ge 0$）$\longrightarrow$ 第六章 von Neumann 自伴扩张 + 无界谱定理**：
   - 此时 $T=\pi(x)$（$D(T)=V$）是稠定对称算子，不再有半下界，因此需要第六章 §6.5 的亏指数判据来保证 $T$ 在 $\mathcal H$ 内存在自伴扩张。
   - **实矩序列提供天然的复共轭对称（实结构）**：在 $V=\mathbb C[x]/\mathcal N$ 上定义系数共轭映射 $J([p]):=[p^*]$。因为矩 $c_n\in\mathbb R$，对一切多项式 $p$ 有 $\Lambda((p^*)^* p^*)=\Lambda(p p^*)=\Lambda(p^*p)$，即 $\|Jp\|=\|p\|$！故 $J$ 唯一延拓为 $\mathcal H$ 上的反酉对合（$\langle J\xi,J\eta\rangle=\overline{\langle\xi,\eta\rangle}$，$J^2=I$），且因 $x^*=x$ 在 $V$ 上满足 $JT=TJ$。取伴随知 $J$ 把正亏空间 $N_+=\ker(T^*-iI)$ 反酉双射到负亏空间 $N_-=\ker(T^*+iI)$，从而**亏指数必然相等：$n_+=n_-$**！
   - 由第六章 von Neumann 扩张定理，$T$ 必存在自伴扩张 $\widetilde T=\widetilde T^*\supseteq T$（当 $n_+=n_-=0$ 时 $T$ 本质自伴，扩张唯一；当 $n_+=n_->0$ 时存在一族不同的自伴扩张，对应不定矩问题的多解性）。对任一自伴扩张 $\widetilde T$ 取 $\Omega$ 在 $\mathbb R$ 上的向量谱测度 $\mu_\Omega$，与 Stieltjes 情形完全相同地得到 $\int_{\mathbb R}|x|^n\,\mathrm{d}\mu_\Omega<\infty$ 及 $c_n=\int_{\mathbb R}x^n\,\mathrm{d}\mu_\Omega(x)$。

### 4.2 五类矩问题的“GNS 到谱定理”全景对照表

把第五章 Problem 5.6 与第七章 Problem 7.10 并排放在一起，就能看清整门课是如何用同一套 GNS 机器统一处理离散与连续调和分析的：

| 矩问题 / 定理 | 含幺 $*$-代数 $\mathcal A$ 与对合 | 正泛函 $\Lambda$ 与正性条件 | GNS 完备化 $\mathcal H$ 上的算子 | 调用的谱理论工具 | 还原的代表测度 $\mu_\Omega$ |
| --- | --- | --- | --- | --- | --- |
| **Hausdorff 矩问题** | $\mathbb C[x]$，$x^*=x$ | $\Lambda(x^n)=c_n$；$H,H',H-H'\ge 0$ | 有界自伴 $0\le\overline{\pi(x)}\le I$ | 第五章有界自伴 Borel 演算 | $[0,1]$ 上唯一正测度，$c_n=\int_0^1 x^n\,\mathrm{d}\mu_\Omega$ |
| **Stieltjes 矩问题** | $\mathbb C[x]$，$x^*=x$ | $\Lambda(x^n)=c_n$；$H,H'\ge 0$ | 稠定正对称 $T=\pi(x)\ge 0$ | 第七章 Friedrichs 扩张 $T_F$ + 第六章无界演算 | $[0,\infty)$ 上正测度，$c_n=\int_0^\infty x^n\,\mathrm{d}\mu_\Omega$ |
| **Hamburger 矩问题** | $\mathbb C[x]$，$x^*=x$ | $\Lambda(x^n)=c_n$；$H\ge 0$ | 稠定对称 $T=\pi(x)$（共轭对合保 $n_+=n_-$） | 第六章 von Neumann 自伴扩张 + 无界演算 | $\mathbb R$ 上正测度，$c_n=\int_{\mathbb R} x^n\,\mathrm{d}\mu_\Omega$ |
| **离散三角矩（Carathéodory–Toeplitz，题 5.6）** | $\mathbb T^N$ 上 Laurent 多项式 $\mathbb C[z_1^{\pm 1},\ldots,z_N^{\pm 1}]$，$z_j^*=z_j^{-1}$ | $\Lambda(z^{-n})=c_n$（$n\in\mathbb Z^N$）；Toeplitz 正定 $\sum_{j,k}\overline{a_j}c_{n_k-n_j}a_k\ge 0$ | $N$ 个相互（伴随）交换的**酉算子** $U_j=\overline{\pi(z_j)}$（因 $z_j^* z_j=1\implies\|\pi(z_j)\xi\|=\|\xi\|$） | 第五章多个有界正规算子的联合 Borel 演算（$\operatorname{Sp}(U_\bullet)\subset\mathbb T^N$） | $\mathbb T^N$ 上唯一有限正测度，$c_n=\int_{\mathbb T^N}z^{-n}\,\mathrm{d}\mu_\Omega(z)$ |
| **连续三角矩（Bochner 定理，题 7.10）** | $\mathbb R^N$ 群代数有限形式和 $\operatorname{Span}\{e_t:t\in\mathbb R^N\}$，$e_t e_s=e_{t+s},e_t^*=e_{-t}$ | $\Lambda(e_t)=\gamma(-t)$（或 $\gamma(t)$）；$\gamma$ 正定**且在 $0$ 点连续** | $\mathbb R^N$ 的**强连续酉表示** $U(t)=\overline{\pi(e_t)}$（$0$ 点连续 $\implies\|U(t)\xi-\xi\|\to 0$） | 第七章 **Stone 定理** $U(t)=e^{it\cdot T_\bullet}$ + 第六章联合无界谱测度 | $\mathbb R^N$ 上唯一有限正测度，$\gamma(t)=\int_{\mathbb R^N}e^{-it\cdot x}\,\mathrm{d}\mu_\Omega(x)$ |

## 5. 延伸阅读（非期末考纲）：有限维压缩逼近、正交多项式、Jacobi 矩阵与连分式 { #section-5 }

原讲义 §4.1–§4.4 在尚未建立第五、六章无穷维谱定理之前，给出了一条只用**有限维自伴矩阵对角化 + Helly 弱-\* 紧性 + 偶数高阶矩控尾**的古典构造性路线，并由此导出 Gaussian 求积、Jacobi 三对角矩阵、Padé 有理逼近和连分式。这些内容不在期末考试范围内，折叠保留如下。

??? note "延伸阅读 A：有限维压缩 $T_n=E_n T E_n|_{V_n}$、$2n+1$ 阶矩匹配与高阶矩控尾（§4.1, §4.2.5–4.2.7）"

    <span id="topic-4-1-1"></span>

    设 $H\ge 0$，$V=\mathbb C[x]/\mathcal N$，$T=[x\cdot]$，$\Omega=[1]$。令有限维 Krylov 循环截断空间 $V_n:=\operatorname{Span}\{\Omega,T\Omega,\ldots,T^n\Omega\}$，$E_n$ 为到 $V_n$ 的有限维正交投影，压缩算子 $T_n:=E_n T|_{V_n}:V_n\to V_n$ 是有限维自伴算子。

    - **匹配前 $2n+1$ 阶矩（定义 4.2.15，Gaussian 求积精度根源）**：因 $T^j\Omega\in V_j\subset V_n$（$j\le n$），归纳知 $T_n^j\Omega=T^j\Omega$（$0\le j\le n$），且 $T_n^{n+1}\Omega=E_n T^{n+1}\Omega$。对任意 $0\le m\le 2n+1$，拆写 $m=a+b$（$a\le n,\ b\le n+1$），利用 $T,T_n$ 对称及 $T^a\Omega\in V_n$ 吸收投影 $E_n$：

      $$
      c_{n,m}:=\langle\Omega,T_n^m\Omega\rangle=\langle T_n^a\Omega,T_n^b\Omega\rangle=\langle T^a\Omega,T^b\Omega\rangle=c_m\qquad(0\le m\le 2n+1)!
      $$

    - **有限原子测度与高阶矩尾部控制（命题 4.2.17–定理 4.2.19）**：将有限维自伴矩阵 $T_n=\sum_j\lambda_{n,j}P_{n,j}$ 对角化，令 $\mu_n=\sum_j\|P_{n,j}\Omega\|^2\delta_{\lambda_{n,j}}$（当 $H'\ge 0$ 时 $\lambda_{n,j}\ge 0$；再有 $H-H'\ge 0$ 时 $\lambda_{n,j}\in[0,1]$），则 $\mu_n$ 精确匹配前 $2n+1$ 阶矩。由 Helly 选择定理（或 $C_0(I)^*$ 弱-\* 列紧性）抽弱-\* 收敛子列 $\mu_{n_k}\overset{*}{\rightharpoonup}\mu$。在无界区间 $\mathbb R$ 或 $[0,\infty)$ 上，为防止质量逃逸并让无界测试函数 $x^m$ 通过极限，任取偶数 $2r>m$：当 $2n_k+1\ge 2r$ 时 $\int|x|^{2r}\,\mathrm{d}\mu_{n_k}=c_{2r}$，故一致尾界

      $$
      \int_{|x|>R}|x|^m\,\mathrm{d}\mu_{n_k}\le R^{m-2r}\int_{|x|>R}|x|^{2r}\,\mathrm{d}\mu_{n_k}\le c_{2r}R^{m-2r}\longrightarrow 0\quad(R\to\infty)
      $$

      对一切大 $k$ 和极限测度 $\mu$ 统一成立，先在紧支集截断上取 $k\to\infty$ 再令 $R\to\infty$ 即恢复 $c_m=\int_I x^m\,\mathrm{d}\mu$。

??? note "延伸阅读 B：正交多项式三项递推、Jacobi 矩阵、Padé 逼近与连分式（§4.3, §4.4, 定理 4.5.3）"

    <span id="topic-4-3-1"></span><span id="topic-4-4-1"></span>

    设 $c_0=1$ 且 $H>0$。对 $1,x,x^2,\ldots$ 作首项系数为正的 Gram–Schmidt 标准正交化得 $(p_n)_{n\ge 0}$（$p_0=1$）：

    - **三项递推与 Jacobi 矩阵（定理 4.3.8）**：因 $\deg(xp_j)=j+1\le n-1$（当 $j\le n-2$ 时），对称性给出 $\langle p_j,xp_n\rangle=\langle xp_j,p_n\rangle=0$，故 $xp_n$ 只含相邻三项：

      $$
      xp_n=a_n p_{n+1}+b_n p_n+a_{n-1}p_{n-1}\qquad(a_n>0,\ b_n\in\mathbb R,\ p_{-1}=0).
      $$

      在基 $(p_n)$ 下，乘法算子 $T$ 的矩阵恰为实对称三对角 **Jacobi 矩阵** $J$（主对角 $b_n$，次对角 $a_n$），且有限压缩的特征多项式 $\det(zI-J_{[0,n]})=(a_0\cdots a_n)p_{n+1}(z)$ 正是首一正交多项式（定理 4.3.5, 推论 4.3.11）。
    - **Padé 逼近与有限连分式（定理 4.2.20, 4.3.12, 4.4.1）**：有限压缩的 Stieltjes 变换 $F_n(z)=\langle\Omega,(zI-T_n)^{-1}\Omega\rangle=\int(z-x)^{-1}\,\mathrm{d}\mu_n(x)$ 在 $|z|$ 充分大时展开为 $\sum_{m=0}^{2n+1}c_m z^{-m-1}+O(z^{-2n-3})$，匹配前 $2n+2$ 个 Laurent 系数（有理商 $q_n(z)/p_{n+1}(z)$）。对 $zI-J_{[0,n]}$ 的首行首列逐层取 Schur 补 $F_n(z)=\big(z-b_0-a_0^2 F_{n-1}^+(z)\big)^{-1}$，立即展开为截断 Jacobi 连分式：

      $$
      F_n(z)=\cfrac{1}{z-b_0-\cfrac{a_0^2}{z-b_1-\cfrac{a_1^2}{\ddots-\cfrac{a_{n-1}^2}{z-b_n}}}}.
      $$

    - **紧区间 Riesz 表示的矩证法（定理 4.5.3）**：对 $C([0,1])$ 上的任意正线性泛函 $\Lambda$，令 $c_n=\Lambda(x^n)$ 自动满足 Hausdorff 三个正矩阵条件，取得 $[0,1]$ 上正测度 $\mu$ 在多项式上与 $\Lambda$ 一致，再由命题 4.5.1（$|\Lambda(f)|\le\Lambda(1)\|f\|_\infty$）及 Weierstrass 稠密性唯一延拓到全部 $C([0,1])$。

## 6. 重点习题演练 { #section-6 }

!!! problem "习题 1：GNS 商空间有限维时的退化矩问题"

    设实矩序列 $(c_n)_{n\ge 0}$ 满足 $H\ge 0$，但在多项式代数上的 GNS 零空间 $\mathcal N=\{p\in\mathbb C[x]:\Lambda(p^*p)=0\}\ne\{0\}$ 非平凡。证明商空间 $V=\mathbb C[x]/\mathcal N$ 是有限维 Hilbert 空间，$T=\pi(x)$ 是其上的有限维自伴算子，并说明此时代表测度 $\mu$ 必然是有限个点质量的线性组合且唯一。

??? proof "解"

    取 $\mathcal N$ 中次数最低的首一非零多项式 $p_0(x)$，设 $\deg p_0=d\ge 0$（若 $d=0$ 则 $1\in\mathcal N\implies c_0=0\implies V=\{0\},\ \mu=0$；以下设 $d\ge 1$）。对任意多项式 $f\in\mathbb C[x]$，作带余除法 $f(x)=q(x)p_0(x)+r(x)$，其中 $\deg r<d$。由 Problem 4.1(1)，$\mathcal N$ 是 $\mathbb C[x]$ 的（左）理想，故 $q p_0\in\mathcal N$，从而 $f+\mathcal N=r+\mathcal N$！这说明 $V$ 由 $\{[1],[x],\ldots,[x^{d-1}]\}$ 张成，又因 $\mathcal N$ 中无次数低于 $d$ 的非零多项式，这 $d$ 个元素线性无关，故 $\dim V=d<\infty$。

    有限维内积空间自动完备（$V=\mathcal H$），其上处处定义的对称算子 $T=\pi(x)$ 自动是有界自伴矩阵。由有限维谱定理，$T=\sum_{j=1}^k\lambda_j P_j$（$\lambda_j\in\mathbb R$ 互异），令 $\mu=\sum_{j=1}^k\|P_j\Omega\|^2\delta_{\lambda_j}$，即有 $c_n=\langle\Omega,T^n\Omega\rangle=\int x^n\,\mathrm{d}\mu$。若 $\nu$ 是任意满足同一矩序列的正测度，则 $\int|p_0(x)|^2\,\mathrm{d}\nu=\Lambda(p_0^*p_0)=0$，迫使 $\nu$ 只能支撑在 $p_0$ 的至多 $d$ 个实根集 $\{r_1,\ldots,r_m\}$ 上，成为有限原子测度 $\sum_{i=1}^m w_i\delta_{r_i}$；前 $m$ 阶矩构成非奇异 Vandermonde 线性方程组，唯一确定各权重 $w_i$，故 $\nu=\mu$ 唯一。

!!! problem "习题 2：前两阶矩的方差不等式与退化判别"

    设归一化实矩满足 $c_0=1$ 且 $H\ge 0$。用 $2\times 2$ Hankel 子矩阵证明 $c_2\ge c_1^2$，并由此及 GNS 零空间确定取等号 $c_2=c_1^2$ 时的全部矩 $c_n$ 与唯一代表测度。

??? proof "解"

    $H\ge 0$ 蕴含左上 $2\times 2$ 截断矩阵 $H_1=\begin{pmatrix}1&c_1\\c_1&c_2\end{pmatrix}\ge 0$，行列式 $\det H_1=c_2-c_1^2\ge 0$，即 $c_2\ge c_1^2$。当 $c_2=c_1^2$ 时，一次多项式 $p_0(x)=x-c_1$ 满足

    $$
    \|[x-c_1]\|^2=\Lambda\big((x-c_1)^2\big)=c_2-2c_1^2+c_1^2=0,
    $$

    故 $x-c_1\in\mathcal N$！由 $\mathcal N$ 是理想，对一切 $n\ge 1$ 都有 $x^{n-1}(x-c_1)=x^n-c_1 x^{n-1}\in\mathcal N$，与 $\Omega=[1]$ 作内积得 $c_n-c_1 c_{n-1}=\langle\Omega,[x^n-c_1 x^{n-1}]\rangle=0$，归纳得 $c_n=c_1^n$（$\forall n\ge 0$），商空间 $\dim V=1$，$T=c_1 I$，唯一代表测度为单点质量 $\mu=\delta_{c_1}$。

!!! problem "习题 3：为什么仅有弱-\* 收敛不足以保存无界幂函数矩"

    在 $[0,\infty)$ 上令正测度列 $\mu_n=\left(1-\frac1n\right)\delta_0+\frac1n\delta_n$（$n\ge 1$）。求 $(\mu_n)$ 在 $C_0([0,\infty))^*$ 中的弱-\* 极限 $\mu$，比较 $\int x\,\mathrm{d}\mu_n$ 与 $\int x\,\mathrm{d}\mu$，并指出逃逸发生的原因。

??? proof "解"

    对任意 $f\in C_0([0,\infty))$，因 $\lim_{x\to\infty}f(x)=0$，有 $\int f\,\mathrm{d}\mu_n=(1-\tfrac1n)f(0)+\tfrac1n f(n)\to f(0)=\int f\,\mathrm{d}\delta_0$，故 $\mu_n\overset{*}{\rightharpoonup}\mu=\delta_0$。然而对每个 $n$，一阶矩恒为 $\int_{[0,\infty)}x\,\mathrm{d}\mu_n=0+\frac1n\cdot n=1$，而极限测度的一阶矩却是 $\int_{[0,\infty)}x\,\mathrm{d}\delta_0=0\ne 1$！原因是测试函数 $x$ 无界，不属于 $C_0([0,\infty))$；此时二阶矩 $\int x^2\,\mathrm{d}\mu_n=n\to\infty$ 无一致上界，无穷远处宽度 $n$ 乘以质量 $1/n$ 仍贡献了不消失的一阶矩。

[返回目录](index.md){ .md-button }
