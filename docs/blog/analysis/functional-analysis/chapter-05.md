---
title: 第五章：有界自伴与正规算子的谱理论
date: 2026-10-04
updated: 2026-12-20
description: 建立正交投影与闭子空间对应、正规正泛函、有界自伴与伴随交换正规算子的 Borel 函数演算及唯一性、平均遍历定理、乘法算子谱定理与 Carathéodory–Toeplitz 定理。
hide:
  - navigation
categories:
  - 分析
  - 泛函分析
tags:
  - functional-analysis
  - spectral-theory
  - operator-theory
  - course
---

# 第五章：有界自伴与正规算子的谱理论 { #chapter-05 }

有限维自伴矩阵总能按特征向量正交对角化，但 $L^2([0,1])$ 上的坐标乘法 $(Tf)(x)=xf(x)$ 没有任何非零特征向量。无穷维谱理论用两套等价语言取代对角矩阵：一套是**Borel 函数演算**，用函数的收敛性控制算子的收敛性；另一套是**乘法算子谱定理**，通过循环分解把伴随交换的正规算子组同时酉化为 $\bigoplus_\alpha L^2(X,\mu_\alpha)$ 上的函数乘法。

## 1. 正交投影、闭子空间与部分等距（§5.2 与 † 题 5.2） { #topic-5-2-1 }

!!! note "本章考纲范围与复习主线"

    - **核心考纲**：**§5.2**（投影与闭子空间的保序/正交对应，不含节末单调投影网）、**§5.3.2**（正规正泛函）、**§5.5**（定理 5.5.17 单个有界自伴算子的 Borel 函数演算，核心是“用函数收敛控制算子收敛”）、**§5.7**（多个伴随交换有界正规算子的 Borel 函数演算与唯一性）、**§5.8**（由唯一性推复合法则与去变量法则、联合谱与特征值的刻画及区别）、**§5.9**（平均遍历定理的**酉算子情形**）、**§5.10**（乘法算子版本谱定理的两步证明与本质值域联合谱刻画），以及 **$\dagger$ 题 5.2（部分等距）** 与 **波浪线题 5.6（Carathéodory–Toeplitz 定理）**。
    - **免考延伸**：§5.1、§5.2 末单调投影网、§5.3 其余小节、§5.4、§5.5.1 与 §5.5.5（投影值 Stieltjes 积分形式的 Riesz 谱定理仅作动机，不考）、§5.6 以及 §5.11 单生成元编码均不在期末范围内，收束于 §7 折叠框。

谱理论之所以能把测度论和 Hilbert 空间几何连接起来，是因为有界 Borel 函数中的示性函数 $\mathbf 1_E$ 在函数演算下恰好变成**正交投影**，从而把谱集的子集翻译成 Hilbert 空间的闭线性子空间。

!!! theorem "定理：正交投影与闭子空间的保序、正交对应（定理 5.2.3–推论 5.2.6）"

    设 $H$ 是 Hilbert 空间。称 $P\in\mathcal L(H)$ 为**投影算子**（正交投影），若 $P^2=P=P^*$。映射 $P\mapsto\operatorname{Ran}P$ 给出 $H$ 上全体投影算子与全体闭线性子空间之间的一一对应，且对任意投影 $P,Q\in\mathcal L(H)$：

    1. **保序等价刻画（定理 5.2.4）**：以下五条等价：

       $$
       \operatorname{Ran}P\subseteq\operatorname{Ran}Q
       \iff QP=P
       \iff PQ=P
       \iff P\le Q
       \iff \forall\xi\in H,\ \|P\xi\|\le\|Q\xi\|.
       $$

       当 $P\le Q$ 时，$Q-P$ 也是投影算子，且 $\operatorname{Ran}(Q-P)=\operatorname{Ran}Q\cap(\operatorname{Ran}P)^\perp$（推论 5.2.6）。
    2. **正交等价刻画（推论 5.2.5）**：以下四条等价：

       $$
       \operatorname{Ran}P\perp\operatorname{Ran}Q
       \iff QP=0
       \iff PQ=0
       \iff P+Q\le I.
       $$

       此时 $P+Q$ 是投影算子，且 $\operatorname{Ran}(P+Q)=\operatorname{Ran}P\oplus\operatorname{Ran}Q$。
    3. **交换投影的乘积**：若 $PQ=QP$，则 $PQ$ 也是投影算子，且 $\operatorname{Ran}(PQ)=\operatorname{Ran}P\cap\operatorname{Ran}Q$（特别地，$\operatorname{Ran}(PQ)$ 是闭子空间）。

??? proof "证明"

    由 $P^2=P$ 知 $\operatorname{Ran}P=\ker(I-P)$ 是闭子空间，且 $\langle P\zeta,\xi-P\xi\rangle=\langle\zeta,P(I-P)\xi\rangle=0$，故 $P$ 正是第三章定理 3.4.7 到 $\operatorname{Ran}P$ 的正交投影。

    **(1)** $\operatorname{Ran}P\subseteq\operatorname{Ran}Q\iff$ 对每个 $P\xi$ 有 $Q(P\xi)=P\xi\iff QP=P$；两侧取伴随（因 $P^*=P,Q^*=Q$）得 $\iff PQ=P$。若 $QP=P=PQ$，则 $(Q-P)^2=Q-QP-PQ+P=Q-P=(Q-P)^*$，故 $Q-P$ 是投影，从而 $\langle\xi,(Q-P)\xi\rangle=\|(Q-P)\xi\|^2\ge 0$，即 $P\le Q$；且因 $\|P\xi\|^2=\langle\xi,P\xi\rangle$，正算子序 $P\le Q$ 与范数不等式 $\|P\xi\|\le\|Q\xi\|$ 完全等价。最后若 $\|P\xi\|\le\|Q\xi\|$，则 $\ker Q\subseteq\ker P$，取正交补即得 $\operatorname{Ran}P=(\ker P)^\perp\subseteq(\ker Q)^\perp=\operatorname{Ran}Q$。至于 $\operatorname{Ran}(Q-P)$：若 $\xi\in\operatorname{Ran}Q\cap\ker P$，则 $(Q-P)\xi=\xi-0=\xi$；反之 $\eta=(Q-P)\zeta$ 满足 $Q\eta=(Q-QP)\zeta=\eta$ 且 $P\eta=(PQ-P)\zeta=0$。

    **(2)** $\operatorname{Ran}P\perp\operatorname{Ran}Q\iff\forall\xi,\eta,\ \langle Q\eta,P\xi\rangle=\langle\eta,QP\xi\rangle=0\iff QP=0\iff PQ=(QP)^*=0$。此时 $(P+Q)^2=P+Q$ 为投影，自然满足 $P+Q\le I$；反之若 $P+Q\le I$，即 $P\le I-Q$，由 (1) 得 $\operatorname{Ran}P\subseteq\operatorname{Ran}(I-Q)=\ker Q=(\operatorname{Ran}Q)^\perp$。

    **(3)** 若 $PQ=QP$，则 $(PQ)^2=P^2Q^2=PQ$ 且 $(PQ)^*=Q^*P^*=QP=PQ$，故 $PQ$ 是投影。显然 $\operatorname{Ran}(PQ)\subseteq\operatorname{Ran}P$ 且 $\operatorname{Ran}(PQ)=\operatorname{Ran}(QP)\subseteq\operatorname{Ran}Q$；反之若 $\xi\in\operatorname{Ran}P\cap\operatorname{Ran}Q$，则 $PQ\xi=P\xi=\xi\in\operatorname{Ran}(PQ)$。

!!! warning "两个不交换投影的真题考点：乘积值域未必闭 vs 对称夹心 $PQP$"

    当 $PQ\ne QP$ 时，$PQ$ 不是投影算子，往年期末真题专门从正反两面考查了不交换投影：

    1. **$\operatorname{Ran}(EF)$ 可以不是闭子空间（2026 春季期末真题 T4）**：在无穷维可分 Hilbert 空间 $\mathcal K$（如 $\ell^2(\mathbb Z_+)$）上取一个**稠密定义但非处处定义的无界闭算子** $A$，例如对角算子 $(Ax)_n=nx_n$，$D(A)=\{x\in\ell^2:\sum_{n=1}^\infty n^2|x_n|^2<\infty\}$。在直和空间 $H=\mathcal K\oplus\mathcal K$ 上，$A$ 的图 $G(A)=\{(x,Ax):x\in D(A)\}$ 是闭子空间，$M=\mathcal K\oplus\{0\}$ 也是闭子空间。令 $F=P_{G(A)}$、$E=P_M$（第一分量投影 $E(x,y)=(x,0)$）。因 $G(A)$ 是整个 $H$ 中向量的投影来源，$\operatorname{Ran}F=G(A)$，故

       $$
       \operatorname{Ran}(EF)=E(\operatorname{Ran}F)=E(G(A))=\{(x,0):x\in D(A)\}=D(A)\oplus\{0\}.
       $$

       由于 $D(A)$ 在 $\mathcal K$ 中稠密却不等于 $\mathcal K$，$D(A)\oplus\{0\}$ 在 $\mathcal K\oplus\{0\}$ 中稠密且真包含于其中，**绝不是闭子空间**！
    2. **对称夹心 $T=PQP$ 仍满足 $0\le T\le I$ 且 $\ker(I-PQP)=\operatorname{Ran}P\cap\operatorname{Ran}Q$（2025 秋季期末真题 T3(2)）**：无需假设 $P,Q$ 交换，由于 $(PQP)^*=PQP$ 自伴，且对任意 $\xi\in H$ 有

       $$
       \langle\xi,PQP\xi\rangle=\langle P\xi,Q(P\xi)\rangle=\|QP\xi\|^2\in[0,\|P\xi\|^2]\subseteq[0,\|\xi\|^2],
       $$

       故 $0\le PQP\le I$。进一步，若 $PQP\xi=\xi$，将上式与 $\langle\xi,PQP\xi\rangle=\|\xi\|^2$ 对照，迫使两步不等号同时取等：$\|QP\xi\|=\|P\xi\|=\|\xi\|$！由正交分解勾股定理，$\|P\xi\|=\|\xi\|\implies\|(I-P)\xi\|^2=\|\xi\|^2-\|P\xi\|^2=0\implies\xi\in\operatorname{Ran}P$；再由 $\|Q(P\xi)\|=\|P\xi\|$ 同理得 $\xi=P\xi\in\operatorname{Ran}Q$。反之若 $\xi\in\operatorname{Ran}P\cap\operatorname{Ran}Q$，显然 $PQP\xi=\xi$。因此 $\ker(I-PQP)=\operatorname{Ran}P\cap\operatorname{Ran}Q$（结合 §6 习题 1 可证 $(PQP)^n\xrightarrow{\mathrm{SOT}}P_{\operatorname{Ran}P\cap\operatorname{Ran}Q}$，即交替投影法收敛！）。

把酉算子的等距性局部化到一个闭子空间上（在正交补上取零），就得到第七章极分解不可缺少的**部分等距算子**：

!!! problem "定理与习题（† 讲义 Problem 5.2）：部分等距算子的四条等价刻画"

    设 $\Phi\in\mathcal L(\mathcal H,\mathcal K)$。证明下列四条等价：

    1. 存在闭线性子空间 $V\subset\mathcal H,\ W\subset\mathcal K$，使 $\Phi|_V:V\to W$ 是酉映射，且 $\Phi|_{V^\perp}=0$；
    2. 存在闭线性子空间 $V'\subset\mathcal H,\ W'\subset\mathcal K$，使 $\Phi^*|_{W'}:W'\to V'$ 是酉映射，且 $\Phi^*|_{(W')^\perp}=0$；
    3. $\Phi^*\Phi$ 是 $\mathcal H$ 上的投影算子；
    4. $\Phi\Phi^*$ 是 $\mathcal K$ 上的投影算子。

    且当上述条件成立时，子空间唯一确定为

    $$
    \operatorname{Ran}(\Phi^*\Phi)=(\ker\Phi)^\perp=V=V',\qquad \operatorname{Ran}(\Phi\Phi^*)=\operatorname{Ran}\Phi=W=W'.
    $$

    满足这些条件的 $\Phi$ 称为**部分等距算子（partial isometry）**，$V$ 称为**源空间**（$\Phi^*\Phi=P_V$ 为源投影），$W$ 称为**目标空间**（$\Phi\Phi^*=P_W$ 为目标投影）。

??? proof "证明"

    **$(1)\Rightarrow(2)$ 与 $(1)\Rightarrow(3)$**：设 (1) 对闭子空间 $V,W$ 成立。显然 $\ker\Phi=V^\perp$，$\operatorname{Ran}\Phi=W$。对任意 $\eta=\eta_W+\eta_{W^\perp}\in W\oplus W^\perp$ 与 $\xi=\xi_V+\xi_{V^\perp}\in V\oplus V^\perp$，

    $$
    \langle\Phi^*\eta,\xi\rangle=\langle\eta_W+\eta_{W^\perp},\Phi\xi_V\rangle=\langle\eta_W,\Phi|_V\xi_V\rangle_W=\langle(\Phi|_V)^{-1}\eta_W,\xi_V\rangle_V=\langle(\Phi|_V)^{-1}\eta_W,\xi\rangle,
    $$

    其中用到 $(\Phi|_V)^*=(\Phi|_V)^{-1}:W\to V$ 是酉映射。故 $\Phi^*|_{(W)^\perp}=0$ 且 $\Phi^*|_W=(\Phi|_V)^{-1}:W\xrightarrow{\sim}V$ 是酉映射，取 $V'=V,W'=W$ 即得 (2)。进一步，对 $\xi=\xi_V+\xi_{V^\perp}$ 有 $\Phi^*\Phi\xi=\Phi^*(\Phi|_V\xi_V)=(\Phi|_V)^{-1}(\Phi|_V\xi_V)=\xi_V=P_V\xi$，故 $\Phi^*\Phi=P_V$ 是投影算子且 $\operatorname{Ran}(\Phi^*\Phi)=V$，证得 (3)。

    由 $\Phi^{**}=\Phi$ 的对称性，将上述论证用于 $\Phi^*$ 立即得到 $(2)\Rightarrow(1)$、$(2)\Rightarrow(4)$ 且 $\Phi\Phi^*=P_{W'}$，从而 $V=(\ker\Phi)^\perp=V'$，$W=\operatorname{Ran}\Phi=W'$。

    **$(3)\Rightarrow(1)$（同理 $(4)\Rightarrow(2)$）**：设 $P:=\Phi^*\Phi$ 是投影算子（$P^2=P=P^*$），令闭子空间 $V:=\operatorname{Ran}P$。

    - 对任意 $\xi\in V^\perp=\ker P$，有 $\|\Phi\xi\|^2=\langle\xi,\Phi^*\Phi\xi\rangle=\langle\xi,P\xi\rangle=0\implies\Phi\xi=0$，即 $\Phi|_{V^\perp}=0$；
    - 对任意 $\xi\in V=\operatorname{Ran}P$（即 $P\xi=\xi$），有 $\|\Phi\xi\|^2=\langle\xi,P\xi\rangle=\|\xi\|^2$，即 $\Phi|_V$ 是线性等距！因 $V$ 完备，等距像 $W:=\Phi(V)$ 在 $\mathcal K$ 中完备从而是闭子空间，且 $\Phi|_V:V\to W$ 为满射等距（酉映射），证得 (1)。将 $\Phi$ 换为 $\Phi^*$ 即由 (4) 得 (2)。

## 2. 正规正泛函与单个有界自伴算子的 Borel 函数演算 { #topic-5-3-1 }

### 2.1 正规正泛函：从连续函数到有界 Borel 函数的标量桥梁

对紧集 $X$（如 $[-r,r]$ 或 $\mathbb C^N$ 中的紧集），多项式一致逼近只能到达连续函数代数 $C(X)$，而谱投影 $\mathbf 1_E(T)$ 需要有界 Borel 函数代数 $\mathrm{Bor}_b(X)$。在标量泛函层面，把 $C(X)$ 唯一推到 $\mathrm{Bor}_b(X)$ 的条件是保持有界非负递增序列的极限（即单调收敛定理的抽象化）。

!!! definition "定义：正规正泛函（定义 5.3.1）"

    设 $X$ 是拓扑空间。含幺星代数 $\mathrm{Bor}_b(X)$ 上的正线性泛函 $\Lambda:\mathrm{Bor}_b(X)\to\mathbb C$（$f\ge 0\implies\Lambda(f)\ge 0$）称为**正规的（normal）**，若对 $\mathrm{Bor}_b(X)$ 中任意点态单调递增且一致有界的非负函数列 $0\le f_n\uparrow f\in\mathrm{Bor}_b(X)$，都有

    $$
    \lim_{n\to\infty}\Lambda(f_n)=\Lambda(f).
    $$

!!! theorem "定理：正规正泛函与有限 Borel 测度及稠密星子代数延拓（§5.3.2：5.3.2–5.3.5）"

    1. **与测度一一对应（命题 5.3.2）**：在任意可测空间 $X$ 上，$\Lambda_\mu(f)=\int_X f\,\mathrm{d}\mu$（逆映射 $\mu(E)=\Lambda(\mathbf 1_E)$）给出有限正 Borel 测度 $\mu$ 与 $\mathrm{Bor}_b(X)$ 上正规正泛函之间的一一对应。（例如推前测度 $\Phi_*\mu$ 对应正规正泛函 $g\mapsto\int_X(g\circ\Phi)\,\mathrm{d}\mu$，例 5.3.3。）
    2. **从紧空间连续函数与分离点星子代数唯一延拓（定理 5.3.4, 推论 5.3.5）**：设 $X$ 是**第二可数紧 Hausdorff 空间**，$A\subset C(X)$ 是含幺、共轭封闭（星子代数）且分离点的子代数。则限制映射

       $$
       \big\{\mathrm{Bor}_b(X)\text{ 上的正规正泛函}\big\}\xrightarrow{\ \sim\ }\big\{C(X)\text{ 上的正泛函}\big\}\xrightarrow{\ \sim\ }\big\{A\text{ 上的正泛函}\big\}
       $$

       均为保持非负线性组合的一一对应。

??? proof "证明"

    **(1)** 给定有限正测度 $\mu$，单调收敛定理保证 $\Lambda_\mu$ 正规。反之给定正规正泛函 $\Lambda$，令 $\mu(E):=\Lambda(\mathbf 1_E)\in[0,\Lambda(1)]$。对两两不交 Borel 集列 $(E_k)_{k=1}^\infty$，部分和示性函数 $\sum_{k=1}^n\mathbf 1_{E_k}\uparrow\mathbf 1_{\bigcup_{k=1}^\infty E_k}$，由线性性与正规性立得可数可加性 $\mu(\bigcup_{k=1}^\infty E_k)=\sum_{k=1}^\infty\mu(E_k)$。于是 $\Lambda$ 与 $\int\cdot\,\mathrm{d}\mu$ 在可测简单函数上相等；每个非负有界 Borel 函数 $f$ 可被简单函数列 $0\le s_n\uparrow f$ 逐点单调递增逼近，两边同时取正规/单调极限即在非负函数上相等，再拆实虚部与正负部推广到整个 $\mathrm{Bor}_b(X)$。

    **(2)** 由第一章 Stone–Weierstrass 定理，$A$ 在 $C(X)$ 中一致稠密，且 $C(X)$ 中每个非负函数 $f\ge 0$ 均可写成 $(\sqrt f)^*\sqrt f$。由**第四章命题 4.5.1 与定理 4.5.2**，$A$ 上的正泛函自动一致范数有界且唯一保正延拓到 $C(X)$。再对 $C(X)$ 上的正泛函调用第一章 Riesz–Markov 定理（定理 1.7.6），得到唯一的有限正 Radon 测度 $\mu$；由于 **$X$ 是第二可数紧 Hausdorff 空间**，第一章定理 1.7.8 保证 $X$ 上有限正 Borel 测度与有限正 Radon 测度完全相同！结合 (1) 即得与 $\mathrm{Bor}_b(X)$ 上正规正泛函的一一对应。（注 5.3.6：在非第二可数紧/LCH 空间上，需将“正规”替换为“由有限 Radon 测度积分表示”，记为 Radon 正泛函；本课程在第二可数空间上两者等价。）

### 2.2 用函数的收敛性控制算子的收敛性：定理 5.5.17 { #topic-5-5-1 }

现在将 §2.1 的标量泛函延拓升级为**算子值含幺 $*$-同态**延拓。考纲一再强调这部分的灵魂技术：**用函数的收敛性控制算子的收敛性**——函数的一致收敛控制算子范数收敛，函数在全体有限 Radon 测度下的 $L^2$ 收敛（或有界逐点序列收敛）控制算子的 $\mathrm{SOT}/\mathrm{SOT}^*$ 收敛！

!!! definition "定义：含幺星代数的正规酉表示与普遍 $L^2$ 拓扑（§5.5.3–5.5.10）"

    设 $X$ 是第二可数紧（或 LCH）空间，$H$ 是 Hilbert 空间。

    1. 含幺星代数 $B\subset\ell^\infty(X)$ 的**酉表示**（即完备有界预酉表示）是满足 $\pi(1)=I$、$\pi(fg)=\pi(f)\pi(g)$、$\pi(\overline f)=\pi(f)^*$ 的线性映射 $\pi:B\to\mathcal L(H)$。若对点态非负 $f\in B$ 恒有 $\pi(f)\ge 0$，称 $\pi$ 为**正表示**（当 $B=C(X)$ 或 $\mathrm{Bor}_b(X)$ 时，$f\ge 0\implies f=|g|^2\implies\pi(f)=\pi(g)^*\pi(g)\ge 0$ 自动为正；且正性由 $0\le|f|^2\le\|f\|_\infty^2 1$ 直接给出 **$\|\pi(f)\|\le\|f\|_\infty$**，命题 5.5.6 & 5.5.16）。
    2. $\mathrm{Bor}_b(X)$ 的酉表示 $\pi$ 称为**正规的（normal）**，若对每个 $\xi\in H$，对角标量正泛函 $\Lambda_\xi(f):=\langle\xi,\pi(f)\xi\rangle$ 是正规正泛函（即存在唯一有限正 Borel/Radon 测度 $\mu_\xi$，称为**向量谱测度**，使 $\langle\xi,\pi(f)\xi\rangle=\int_X f\,\mathrm{d}\mu_\xi$）。
    3. $\mathrm{Bor}_b(X)$ 上的**普遍 $L^2$ 拓扑（universal $L^2$ topology）**由全体有限正 Radon 测度 $\mu$ 对应的半范数族 $f\mapsto\|f\|_{L^2(\mu)}$ 共同诱导：网 $f_\alpha\to f$ 普遍 $L^2$ 收敛 $\iff$ 对**每一个**有限正 Radon 测度 $\mu$ 都有 $\int_X|f_\alpha-f|^2\,\mathrm{d}\mu\to 0$。

为什么普遍 $L^2$ 拓扑如此好用？因为在正规酉表示 $\pi$ 下，对每个固定向量 $\xi\in H$，一句话计算：

$$
\|(\pi(f_\alpha)-\pi(f))\xi\|^2
=\langle\xi,\pi(\overline{f_\alpha-f})\pi(f_\alpha-f)\xi\rangle
=\langle\xi,\pi(|f_\alpha-f|^2)\xi\rangle
=\int_X|f_\alpha-f|^2\,\mathrm{d}\mu_\xi!
$$

因此：**$f_\alpha\to f$ 普遍 $L^2$ 收敛（特别地，一致有界函数列 $f_n\to f$ 逐点收敛，由控制收敛定理）立即推出 $\pi(f_\alpha)\xrightarrow{\mathrm{SOT}^*}\pi(f)$**（命题 5.5.15，对 $\overline{f_\alpha}\to\overline f$ 再用一次即得伴随也强收敛）！

!!! theorem "定理：算子值矩定理与单个有界自伴算子的 Borel 函数演算（定理 5.5.13, 定理 5.5.17）"

    1. **算子值延拓定理（定理 5.5.13）**：设 $X$ 是第二可数紧 Hausdorff 空间，$A\subset C(X)$ 是含幺、共轭封闭且分离点的星子代数。则 $A$ 的每个**正**酉表示 $\pi:A\to\mathcal L(H)$ 都**唯一**延拓为 $\mathrm{Bor}_b(X)$ 的正规酉表示 $\widehat\pi:\mathrm{Bor}_b(X)\to\mathcal L(H)$。
    2. **单个有界自伴算子的 Borel 函数演算（定理 5.5.17，考纲核心目标）**：设 $T\in\mathcal L(H)$ 自伴（$T=T^*$），且 $\|T\|\le r$。令 $X=[-r,r]$，坐标函数记作 $x(t)=t$。则存在**唯一**的正规酉表示

       $$
       \pi_T:\mathrm{Bor}_b([-r,r])\longrightarrow\mathcal L(H),\qquad f\longmapsto f(T):=\pi_T(f),
       $$

       满足坐标像条件 **$\pi_T(x)=T$**。将 $\pi_T$ 限制到 $C([-r,r])$ 即给出连续函数演算，满足 $\|f(T)\|\le\sup_{t\in[-r,r]}|f(t)|$。

??? proof "完整证明（体现函数收敛控制算子收敛的三步机制）"

    **先证定理 5.5.13（从稠密函数代数 $A$ 到 $\mathrm{Bor}_b(X)$）**：

    - **第一步（Lusin–Stone–Weierstrass 有界普遍 $L^2$ 稠密引理 5.5.12）**：任给 $f\in\mathrm{Bor}_b(X)$（设 $\|f\|_\infty\le 1$），对任意有限个有限正 Radon 测度 $\mu_1,\ldots,\mu_m$，令其和测度为 $\nu=\sum_{j=1}^m\mu_j$。由第一章 Lusin 定理与 Tietze 延拓（及复圆盘径向投影），存在 $\|h\|_\infty\le 1$ 的 $h\in C(X)$ 使 $\int_X|h-f|^2\,\mathrm{d}\nu<\varepsilon$；再由 Stone–Weierstrass 取 $a\in A$ 一致逼近 $h$ 并除以 $\max(1,\|a\|_\infty)$，即得 $\|a\|_\infty\le 1$ 的 $a\in A$ 同时在各 $L^2(\mu_j)$ 中逼近 $f$。按有限测度集与 $\varepsilon$ 组成有向集，即得一致有界网 $(a_\alpha)\subset A$（$\|a_\alpha\|_\infty\le\|f\|_\infty$）普遍 $L^2$ 收敛于 $f$。
    - **第二步（标量延拓 + 极化恢复算子）**：对每个 $\xi\in H$，$a\mapsto\langle\xi,\pi(a)\xi\rangle$ 是 $A$ 上的正泛函（总质量 $\|\xi\|^2$），由推论 5.3.5 唯一延拓为 $\mathrm{Bor}_b(X)$ 上的正规正泛函 $\Lambda_\xi(f)=\int_X f\,\mathrm{d}\mu_\xi$，满足 $|\Lambda_\xi(f)|\le\|f\|_\infty\|\xi\|^2$。对 $f\in\mathrm{Bor}_b(X)$ 用极化公式定义 $\Phi(\eta,f,\xi):=\frac14\sum_{k=0}^3 i^k\Lambda_{i^k\eta+\xi}(f)$。取第一步中的网 $a_\alpha\to f$ 普遍 $L^2$ 收敛（特别在 $\mu_{i^k\eta+\xi}$ 下收敛），则 $\langle\eta,\pi(a_\alpha)\xi\rangle=\frac14\sum_{k=0}^3 i^k\Lambda_{i^k\eta+\xi}(a_\alpha)\to\Phi(\eta,f,\xi)$。极限保留对 $\eta$ 共轭线性、对 $\xi$ 线性，且 $|\Phi(\eta,f,\xi)|\le\|f\|_\infty\|\eta\|\|\xi\|$（在 $a_\alpha$ 上有 $|\langle\eta,\pi(a_\alpha)\xi\rangle|\le\|a_\alpha\|_\infty\|\eta\|\|\xi\|\le\|f\|_\infty\|\eta\|\|\xi\|$，取极限即得！）。由第三章有界形式表示定理 3.5.5，唯一存在 $\widehat\pi(f)\in\mathcal L(H)$ 使 $\langle\eta,\widehat\pi(f)\xi\rangle=\Phi(\eta,f,\xi)$，且我们顺带证出了 **$a_\alpha\to f$ 普遍 $L^2$ 收敛 $\implies \pi(a_\alpha)\xrightarrow{\mathrm{WOT}}\widehat\pi(f)$**！
    - **第三步（验证保星与保乘法——分两次固定因子的 WOT 极限）**：
      - *保星*：若 $f\ge 0$，对每个 $\xi$ 有 $\langle\xi,\widehat\pi(f)\xi\rangle=\Lambda_\xi(f)\ge 0$，故 $\widehat\pi(f)$ 自伴；对一般复函数拆 $f=\operatorname{Re}f+i\operatorname{Im}f$（而 $\operatorname{Re}f,\operatorname{Im}f$ 又拆成非负正负部之差），线性组合立得 $\widehat\pi(\overline f)=\widehat\pi(f)^*$。
      - *保乘法*：任取 $f,g\in\mathrm{Bor}_b(X)$，取一致有界网 $a_\alpha\to f,\ b_\beta\to g$ 普遍 $L^2$ 收敛。先固定一个 $b_\beta\in A$（有界函数），乘法使 $a_\alpha b_\beta\to f b_\beta$ 仍普遍 $L^2$ 收敛，故 $\pi(a_\alpha b_\beta)\xrightarrow{\mathrm{WOT}}\widehat\pi(f b_\beta)$；另一方面 $\pi(a_\alpha b_\beta)=\pi(a_\alpha)\pi(b_\beta)$，而**第三章已证 WOT 对右乘固定算子 $\pi(b_\beta)$ 连续**（引理 5.5.14），故 $\pi(a_\alpha)\pi(b_\beta)\xrightarrow{\mathrm{WOT}}\widehat\pi(f)\pi(b_\beta)$，比对极限得 $\widehat\pi(fb_\beta)=\widehat\pi(f)\pi(b_\beta)$。再令 $b_\beta\to g$ 普遍 $L^2$ 收敛，同法利用**左乘固定算子 $\widehat\pi(f)$ 的 WOT 连续性**，得 $\widehat\pi(fg)=\lim_\beta\widehat\pi(fb_\beta)=\widehat\pi(f)\widehat\pi(g)$！
      - *唯一性*：任何正规酉延拓在每个 $\xi$ 上的对角泛函都与 $\Lambda_\xi$ 在 $A$ 上重合，由推论 5.3.5 在 $\mathrm{Bor}_b(X)$ 上必恒等于 $\Lambda_\xi$，极化恒等式保证算子处处唯一。

    **再证定理 5.5.17（验证多项式演算在 $[-r,r]$ 上是正酉表示）**：
    取 $X=[-r,r]$，$A=\mathbb C[x]|_{[-r,r]}$。定义代数同态 $\pi_0(p):=p(T)=\sum_{k=0}^n c_k T^k$。因 $T=T^*$，$\pi_0$ 是含幺星表示。**唯一非平凡的步骤是证明 $\pi_0$ 在 $[-r,r]$ 上是正表示**（即若多项式 $p$ 在 $[-r,r]$ 上满足 $p(t)\ge 0$，必有 $p(T)\ge 0$）：
    取 $H$ 的一组标准正交基，对每个有限子集 $F$ 令 $P_F$ 为有限秩正交投影，压缩算子 $T_F:=P_F T P_F$。因 $T_F$ 自伴且 $\|T_F\|\le\|T\|\le r$，将 $H=P_F H\oplus(P_F H)^\perp$ 分块：$T_F$ 在有限维空间 $P_F H$ 上是范数不超过 $r$ 的有限维 Hermitian 矩阵，特征值 $\lambda_j$ 全部落在 $[-r,r]$ 内，对角化立得 $p(T_F|_{P_F H})=\sum_j p(\lambda_j)E_j\ge 0$；在正交补 $(P_F H)^\perp$ 上 $T_F$ 为零，故 $p(T_F)|_{(P_F H)^\perp}=p(0)I\ge 0$（因 $0\in[-r,r]\implies p(0)\ge 0$）！从而对每个有限 $F$ 都有 $\langle\xi,p(T_F)\xi\rangle\ge 0$。
    由**第三章练习 2（推论 3.7.15）**，$T_F\xrightarrow{\mathrm{SOT}}T$ 且一致有界 $\|T_F\|\le r$，多项式演算保持一致有界强收敛：$p(T_F)\xrightarrow{\mathrm{SOT}}p(T)$！取极限即得 $\langle\xi,p(T)\xi\rangle=\lim_F\langle\xi,p(T_F)\xi\rangle\ge 0$。

    至此 $\pi_0$ 是 $A\subset C([-r,r])$ 的正酉表示，直接套用定理 5.5.13 即得唯一正规酉表示 $\pi_T:\mathrm{Bor}_b([-r,r])\to\mathcal L(H)$。任何满足 $\pi(x)=T$ 的正规酉表示在多项式代数 $A$ 上必等于 $\pi_0$，由延拓唯一性必等于 $\pi_T$。

## 3. 多个有界正规算子的联合 Borel 演算、唯一性与联合谱 { #topic-5-7-1 }

### 3.1 伴随交换正规算子组的 Borel 函数演算（§5.7）

一个有界算子 $T\in\mathcal L(H)$ 正规（$T^*T=TT^*$），当且仅当其实部 $A=\frac{T+T^*}{2}$ 与虚部 $B=\frac{T-T^*}{2i}$ 是两个**相互交换的有界自伴算子**（$AB=BA$，$T=A+iB$）。要对多个有界正规算子 $T_1,\ldots,T_N$ 同时建立联合函数演算 $f(T_1,\ldots,T_N)$，只要求 $[T_j,T_k]=0$ 在一般情形下不够直接拆分实虚部（Fuglede 定理虽可推，但本讲义采用更直接的定义）：需要这 $2N$ 个实虚部自伴算子两两交换，即**伴随交换**。

!!! definition "定义：伴随交换与酉算子特例（定义 5.7.5, 例 5.7.8）"

    称 $S,T\in\mathcal L(H)$ **伴随交换（adjoint-commuting）**，若 $ST=TS$ **且** $S^*T=TS^*$（取伴随后自动也有 $ST^*=T^*S$ 与 $S^*T^*=T^*S^*$）。

    **重要特例（例 5.7.8，第六章强交换的基础）**：**若 $U\in\mathcal L(H)$ 是酉算子，$T\in\mathcal L(H)$ 任意，则 $U$ 与 $T$ 交换当且仅当它们伴随交换**！证明仅一行：$UT=TU\implies T=U^{-1}TU$，两端左右乘 $U^{-1}$ 得 $TU^{-1}=U^{-1}T$，而酉算子 $U^{-1}=U^*$，故 $TU^*=U^*T$。

!!! theorem "引理：交换自伴算子的 Borel 演算保持交换性（引理 5.7.3）"

    若 $A,B\in\mathcal L(H)$ 是两个相互交换的有界自伴算子（$AB=BA$），则对任意 $f,g\in\mathrm{Bor}_b(\mathbb R)$，$f(A)$ 与 $g(B)$ 伴随交换。

??? proof "证明（再次展示“函数收敛控制算子收敛”）"

    先固定 $B$：由 $AB=BA$ 归纳知对一切多项式 $p$ 有 $p(A)B=Bp(A)$。任给 $f\in\mathrm{Bor}_b([-r,r])$（$r\ge\|A\|$），由引理 5.5.12 取一致有界多项式网 $p_\alpha\to f$ 普遍 $L^2$ 收敛，则 $p_\alpha(A)\xrightarrow{\mathrm{SOT}}f(A)$；因左乘或右乘固定有界算子 $B$ 保持 $\mathrm{SOT}$ 收敛，在 $p_\alpha(A)B=Bp_\alpha(A)$ 中取强极限即得 **$f(A)B=Bf(A)$**。

    现在固定已得的有界算子 $C:=f(A)$（注意 $\overline f(A)=f(A)^*$ 也与 $B$ 交换），把 $B$ 的角色与刚才的 $A$ 对调：由 $BC=CB$ 推出多项式 $p(B)C=Cp(B)$，再取普遍 $L^2$ 强极限立得 $g(B)f(A)=f(A)g(B)$（对 $\overline f$ 同理得伴随交换）。

!!! theorem "定理：伴随交换有界正规算子组的 Borel 函数演算与唯一性（定理 5.7.4, 定理 5.7.13）"

    1. **表示的支集（定义 5.7.9, 命题 5.7.12）**：对第二可数空间 $X$ 上 $\mathrm{Bor}_b(X)$ 的正规酉表示 $\pi$，其**支集**定义为闭集

       $$
       \operatorname{supp}\pi:=\big\{x\in X:\text{对 }x\text{ 的每个开邻域 }U,\ \pi(\mathbf 1_U)\ne 0\big\}.
       $$

       由第二可数 Lindelöf 覆盖性，$\pi(\mathbf 1_{X\setminus\operatorname{supp}\pi})=0$，即函数在 $\operatorname{supp}\pi$ 之外的取值完全不影响 $\pi(f)$。当 $\operatorname{supp}\pi$ 是紧集时，称 $\pi$ **具有紧支集**；此时对任意无界但在紧集上有界的连续函数（如坐标函数 $z_j:\mathbb C^N\to\mathbb C$），记 $\pi(z_j):=\pi(z_j\mathbf 1_K)$（对任意紧集 $K\supset\operatorname{supp}\pi$ 均给出同一算子）。
    2. **联合正规 Borel 演算与唯一性（定理 5.7.13）**：设 $T_1,\ldots,T_N\in\mathcal L(H)$ 是两两**伴随交换的有界正规算子**。则存在**唯一**具有紧支集的正规酉表示

       $$
       \pi_{T_\bullet}:\mathrm{Bor}_b(\mathbb C^N)\longrightarrow\mathcal L(H),\qquad f\longmapsto f(T_1,\ldots,T_N),
       $$

       满足各坐标像条件 **$\pi_{T_\bullet}(z_j)=T_j$**（$j=1,\ldots,N$）。

??? proof "证明"

    **存在性**：将每个正规算子拆为实虚部 $T_j=A_j+iB_j$（$A_j=\frac{T_j+T_j^*}{2},\ B_j=\frac{T_j-T_j^*}{2i}$ 自伴）。正规性与两两伴随交换保证这 $2N$ 个有界自伴算子 $(A_1,B_1,\ldots,A_N,B_N)$ 两两交换！取 $R\ge\max_j(\|A_j\|,\|B_j\|)$。在紧超立方体 $[-R,R]^{2N}$ 上考虑多元多项式代数 $P$：为证多元多项式代换在 $[-R,R]^{2N}$ 上是**正表示**，将每个 $A_j,B_j$ 在单算子演算下用简单阶梯函数一致逼近：$A_j^{(n)}=\sum_k c_{jk}E_{jk}$；由引理 5.7.3，这 $2N$ 组投影彼此全部交换，细分乘积 $P_\gamma$ 构成两两正交且和为 $I$ 的投影族，使立方体上非负多项式 $p\ge 0$ 满足 $p(A_\bullet^{(n)},B_\bullet^{(n)})=\sum_\gamma p(c_\gamma)P_\gamma\ge 0$，取算子范数极限即得 $p(A_\bullet,B_\bullet)\ge 0$。由定理 5.5.13 唯一延拓为 $\mathrm{Bor}_b([-R,R]^{2N})$ 上的正规酉表示 $\pi_0$（定理 5.7.4）。再通过实线性同胚 $\Phi:\mathbb R^{2N}\xrightarrow{\sim}\mathbb C^N$，$(a_\bullet,b_\bullet)\mapsto(a_1+ib_1,\ldots,a_N+ib_N)$ 定义 $\pi_{T_\bullet}(f):=\pi_0\big((f\circ\Phi)|_{[-R,R]^{2N}}\big)$，其支集包含于紧集 $\Phi([-R,R]^{2N})$，且 $\pi_{T_\bullet}(z_j)=\pi_0(a_j+ib_j)=A_j+iB_j=T_j$。

    **唯一性（考纲重点核查项）**：设 $\pi':\mathrm{Bor}_b(\mathbb C^N)\to\mathcal L(H)$ 是任一具有紧支集 $K'$ 且满足 $\pi'(z_j)=T_j$ 的正规酉表示。取充分大的 $R$ 使紧集 $K'\cup\operatorname{supp}\pi_{T_\bullet}\subset\Phi([-R,R]^{2N})=:K$。**利用 $\pi'$ 是 $*$-表示（保共轭变伴随）**，在紧集 $K$ 上有

    $$
    \pi'(\overline z_j)=\pi'(z_j)^*=T_j^*,\quad\Longrightarrow\quad
    \pi'(\operatorname{Re}z_j)=\frac{T_j+T_j^*}{2}=A_j,\quad \pi'(\operatorname{Im}z_j)=\frac{T_j-T_j^*}{2i}=B_j!
    $$

    因此 $\pi'$ 与 $\pi_{T_\bullet}$ 限制到紧集 $K$ 后，在分离 $K$ 中所有点的含幺星子代数 $\mathbb C[z_1,\overline z_1,\ldots,z_N,\overline z_N]|_K=\mathbb C[\operatorname{Re}z_\bullet,\operatorname{Im}z_\bullet]|_K\subset C(K)$ 上完全相等！由定理 5.5.13 在紧空间 $K$ 上的唯一性，两者在 $\mathrm{Bor}_b(K)$ 上相等；又两者在 $\mathbb C^N\setminus K$ 上的示性函数像均为 $0$，故在全部 $\mathrm{Bor}_b(\mathbb C^N)$ 上恒等。

### 3.2 唯一性的威力：复合法则、去变量法则与联合谱（§5.8） { #topic-5-8-1 }

考纲特别指出：**Borel 函数演算的唯一性条件之所以重要，是因为复合法则、去变量法则以及乘法算子的函数演算公式几乎全靠“构造另一个表示并核对唯一性条件”一步证出**，无需重新做繁琐的多项式逼近！

!!! definition "定义：联合谱 $\operatorname{Sp}(T_1,\ldots,T_N)$（定义 5.8.1）"

    伴随交换有界正规算子组 $T_\bullet=(T_1,\ldots,T_N)$ 的**联合谱**定义为联合 Borel 演算 $\pi_{T_\bullet}$ 的紧支集：

    $$
    \operatorname{Sp}(T_1,\ldots,T_N):=\operatorname{supp}\pi_{T_\bullet}
    =\big\{\lambda\in\mathbb C^N:\text{对 }\lambda\text{ 在 }\mathbb C^N\text{ 中的每个开邻域 }U,\ \mathbf 1_U(T_1,\ldots,T_N)\ne 0\big\}.
    $$

    它是 $\mathbb C^N$ 中的紧集（当 $H\ne\{0\}$ 时非空，因为 $\mathbf 1_{\mathbb C^N}(T_\bullet)=I\ne 0$），且对一切 $f\in\mathrm{Bor}_b(\mathbb C^N)$ 有 **$\|f(T_\bullet)\|\le\sup_{\lambda\in\operatorname{Sp}(T_\bullet)}|f(\lambda)|$**（命题 5.8.4）。

!!! theorem "定理：Borel 函数演算的复合法则与去变量法则（定理 5.8.6, 推论 5.8.7）"

    设 $T_\bullet=(T_1,\ldots,T_N)$ 是伴随交换的有界正规算子组。

    1. **复合法则（定理 5.8.6）**：设 $g_1,\ldots,g_L\in\mathrm{Bor}_b(\mathbb C^N)$，令 $S_j:=g_j(T_\bullet)$（$j=1,\ldots,L$）。则 $S_1,\ldots,S_L$ 也是两两伴随交换的有界正规算子，且对任意 $f\in\mathrm{Bor}_b(\mathbb C^L)$，

       $$
       f\big(g_1(T_\bullet),\ldots,g_L(T_\bullet)\big)=\big(f\circ(g_1,\ldots,g_L)\big)(T_\bullet).
       $$

       （注意：引理 5.7.3 现在直接成为本定理对投影/单变量函数复合的特例！）
    2. **去变量法则（推论 5.8.7）**：若 $1\le L\le N$，且 $h\in\mathrm{Bor}_b(\mathbb C^L)$，令 $\widetilde h(z_1,\ldots,z_N):=h(z_1,\ldots,z_L)$，则

       $$
       \widetilde h(T_1,\ldots,T_N)=h(T_1,\ldots,T_L).
       $$

??? proof "证明（标准“唯一性”模板，第六章无界情形同样照此办理）"

    **(1)** 因 $\mathrm{Bor}_b(\mathbb C^N)$ 是交换星代数且 $\pi_{T_\bullet}$ 是星同态，像算子 $S_j=g_j(T_\bullet)$ 显然两两伴随交换且正规。记映射 $G=(g_1,\ldots,g_L):\mathbb C^N\to\mathbb C^L$，因各 $g_j$ 有界，$G(\mathbb C^N)$ 的闭包 $K_0:=\overline{G(\mathbb C^N)}\subset\mathbb C^L$ 是**紧集**。

    现在定义一个候选映射 $\rho:\mathrm{Bor}_b(\mathbb C^L)\to\mathcal L(H)$ 为 $\rho(f):=(f\circ G)(T_\bullet)$。逐条核对定理 5.7.13 的唯一性条件：

    - **含幺星表示**：复合映射 $f\mapsto f\circ G$ 是 $\mathrm{Bor}_b(\mathbb C^L)\to\mathrm{Bor}_b(\mathbb C^N)$ 的含幺星代数同态，与 $\pi_{T_\bullet}$ 复合后仍是含幺星表示；
    - **正规性**：若 $0\le f_n\uparrow f$ 于 $\mathbb C^L$，则逐点亦有 $0\le f_n\circ G\uparrow f\circ G$ 于 $\mathbb C^N$，由 $\pi_{T_\bullet}$ 的正规性得 $\langle\xi,\rho(f_n)\xi\rangle\uparrow\langle\xi,\rho(f)\xi\rangle$；
    - **紧支集**：因 $\mathbf 1_{\mathbb C^L\setminus K_0}\circ G=0$，有 $\rho(\mathbf 1_{\mathbb C^L\setminus K_0})=0$，故 $\operatorname{supp}\rho\subseteq K_0$ 紧；
    - **坐标像**：在紧集 $K_0$ 上限制第 $j$ 个坐标函数 $w_j$，有 $(w_j\mathbf 1_{K_0})\circ G=w_j\circ G=g_j$，故 $\rho(w_j)=g_j(T_\bullet)=S_j$！

    由定理 5.7.13 的**唯一性**，必有 $\rho=\pi_{S_\bullet}$，即 $\rho(f)=f(S_1,\ldots,S_L)$！

    **(2)** 取紧集 $K=\operatorname{Sp}(T_1,\ldots,T_N)$，在 (1) 中令 $g_j(z)=z_j\mathbf 1_K(z)$（$1\le j\le L$）。因 $z_j$ 与 $g_j$ 在支集 $K$ 上相等，有 $g_j(T_\bullet)=T_j$；而在支集 $K$ 上 $(h\circ(g_1,\ldots,g_L))|_K=\widetilde h|_K$，代入 (1) 立得 $h(T_1,\ldots,T_L)=\widetilde h(T_1,\ldots,T_N)$。

!!! theorem "定理：（联合）谱与（联合）特征值的刻画及重要性质（§5.8.8–5.8.18）"

    设 $T_\bullet=(T_1,\ldots,T_N)$ 是伴随交换的有界正规算子组：

    1. **联合特征值与单点谱投影（命题 5.8.8）**：对 $\lambda=(\lambda_1,\ldots,\lambda_N)\in\mathbb C^N$，单点示性函数的演算 **$\mathbf 1_{\{\lambda\}}(T_\bullet)$ 恰是到共同特征子空间 $\bigcap_{j=1}^N\ker(T_j-\lambda_j I)$ 的正交投影**。因此 $\lambda$ 是联合特征值当且仅当 $\mathbf 1_{\{\lambda\}}(T_\bullet)\ne 0$（明显强于属于联合谱所需的“每个开邻域 $U\ni\lambda$ 有 $\mathbf 1_U(T_\bullet)\ne 0$”）。
    2. **联合谱等价于联合近似特征值（定理 5.8.11, 练习 5.8.12）**：$\lambda\in\operatorname{Sp}(T_\bullet)$ 当且仅当存在单位向量列 $(\xi_n)\subset H$（$\|\xi_n\|=1$），使对每个 $j=1,\ldots,N$ 都有 $\|(T_j-\lambda_j I)\xi_n\|\to 0$。
    3. **单算子谱一致性（练习 5.8.18）**：当 $N=1$（单个有界正规算子 $T$）时，支集定义的谱 $\operatorname{Sp}(T)$ 与预解集补集定义的代数谱 $\sigma(T)=\{\lambda\in\mathbb C:T-\lambda I\text{ 无有界双侧逆}\}$ 完全重合！
    4. **正规算子类型与谱位置（命题 5.8.14–5.8.16）**：对有界正规算子 $T$：
       - $T$ 自伴（$T=T^*$）$\iff \operatorname{Sp}(T)\subset\mathbb R$；
       - $T$ 正（$T\ge 0$）$\iff \operatorname{Sp}(T)\subset[0,\infty)$；
       - $T$ 酉（$T^*T=TT^*=I$）$\iff \operatorname{Sp}(T)\subset\mathbb T=\{z\in\mathbb C:|z|=1\}$。
    5. **乘积包含（命题 5.8.9）**：$\operatorname{Sp}(T_1,\ldots,T_N)\subseteq\operatorname{Sp}(T_1)\times\cdots\times\operatorname{Sp}(T_N)$（一般严格包含，如 $T_1=T_2$ 时联合谱落在对角线 $\{(\lambda,\lambda)\}$ 上）。

??? proof "证明"

    **(1)** 令投影 $E=\mathbf 1_{\{\lambda\}}(T_\bullet)$。因 $(z_j-\lambda_j)\mathbf 1_{\{\lambda\}}(z)\equiv 0$，由去变量与乘法同态得 $(T_j-\lambda_j I)E=0$，故 $\operatorname{Ran}E\subseteq\bigcap_{j=1}^N\ker(T_j-\lambda_j I)$。反之设 $\xi$ 属于右端交集，则

    $$
    0=\sum_{j=1}^N\|(T_j-\lambda_j I)\xi\|^2=\int_{\mathbb C^N}\sum_{j=1}^N|z_j-\lambda_j|^2\,\mathrm{d}\mu_\xi(z).
    $$

    被积函数在 $\mathbb C^N\setminus\{\lambda\}$ 上严格大于 $0$，迫使 $\mu_\xi(\mathbb C^N\setminus\{\lambda\})=0$，于是 $\|(I-E)\xi\|^2=\int\mathbf 1_{\mathbb C^N\setminus\{\lambda\}}\,\mathrm{d}\mu_\xi=0\implies\xi=E\xi\in\operatorname{Ran}E$。

    **(2)** 若 $\lambda\in\operatorname{Sp}(T_\bullet)$，对每个 $n\in\mathbb Z_+$，开球 $B(\lambda,1/n)$ 满足 $\mathbf 1_{B(\lambda,1/n)}(T_\bullet)\ne 0$，从其投影像中取单位向量 $\xi_n$，则 $\sum_{j=1}^N\|(T_j-\lambda_j I)\xi_n\|^2=\int_{B(\lambda,1/n)}|z-\lambda|^2\,\mathrm{d}\mu_{\xi_n}\le n^{-2}\to 0$。反之若 $\lambda\notin\operatorname{Sp}(T_\bullet)$，因联合谱紧，令 $d=\operatorname{dist}(\lambda,\operatorname{Sp}(T_\bullet))>0$，则对一切 $\xi\in H$ 有 $\sum_{j=1}^N\|(T_j-\lambda_j I)\xi\|^2=\int_{\operatorname{Sp}(T_\bullet)}|z-\lambda|^2\,\mathrm{d}\mu_\xi\ge d^2\|\xi\|^2$，不可能有联合近似特征向量。

    **(3)** 当 $N=1$ 时，若 $\lambda\notin\operatorname{Sp}(T)$，函数 $r(z)=(z-\lambda)^{-1}\mathbf 1_{\operatorname{Sp}(T)}(z)$ 在 $\operatorname{Sp}(T)$ 上有界 Borel，故 $r(T)(T-\lambda I)=(T-\lambda I)r(T)=\mathbf 1_{\operatorname{Sp}(T)}(T)=I$，即 $\lambda\notin\sigma(T)$；反之若 $\lambda\in\operatorname{Sp}(T)$，(2) 给出的近似特征向量列 $\|(T-\lambda I)\xi_n\|\to 0$（$\|\xi_n\|=1$）排除有界逆存在，故 $\lambda\in\sigma(T)$。

    **(4)** 由 $\|(T-T^*)\xi\|^2=\int|z-\overline z|^2\,\mathrm{d}\mu_\xi$、$\langle\xi,T\xi\rangle=\int z\,\mathrm{d}\mu_\xi$ 及 $\|(T^*T-I)\xi\|^2=\int(|z|^2-1)^2\,\mathrm{d}\mu_\xi$（配合近似特征向量或邻域投影非零）立即得出。

!!! warning "连续谱映射定理 vs Borel 函数不保谱映射等式"

    对**连续**函数 $f\in C(\operatorname{Sp}(T_\bullet))$，恒有精确谱映射定理 **$\operatorname{Sp}(f(T_\bullet))=f(\operatorname{Sp}(T_\bullet))$** 及范数等式 **$\|f(T_\bullet)\|=\max_{\lambda\in\operatorname{Sp}(T_\bullet)}|f(\lambda)|$**。

    但对**不连续的有界 Borel 函数**，一般只有包含关系 $\operatorname{Sp}(f(T_\bullet))\subseteq\overline{f(\operatorname{Sp}(T_\bullet))}$，**绝不能直接写等号**！最简反例：在 $L^2([0,1],m)$ 上取坐标乘法 $T=M_x$，则 $\operatorname{Sp}(T)=[0,1]$；取单点示性函数 $f=\mathbf 1_{\{0\}}$，因 $0$ 不是 $M_x$ 的特征值（单点 Lebesgue 测度为零），由命题 5.8.8 知 $f(T)=\mathbf 1_{\{0\}}(M_x)=0$，故 $\operatorname{Sp}(f(T))=\{0\}$，而点态像集却是 $f(\operatorname{Sp}(T))=f([0,1])=\{0,1\}\ne\{0\}$！

## 4. 平均遍历定理（§5.9 酉算子谱证法） { #topic-5-9-1 }

考纲指出：对于 §5.9 的 von Neumann 平均遍历定理，作为谱理论的运用练习，**掌握对酉算子 $U$ 如何用 Borel 函数演算证明即可**（若同时掌握第七章波浪线题 Problem 7.9 的连续时间版本，两者方法完全同构）。

!!! theorem "定理：von Neumann 平均遍历定理（定理 5.9.1）"

    设 $U\in\mathcal L(H)$ 是酉算子（更一般地，等距算子 $U^*U=I$）。令 $P_{\ker(I-U)}$ 为到不动点闭子空间 $\ker(I-U)=\{\xi\in H:U\xi=\xi\}$ 的正交投影，则遍历平均在强算子拓扑（$\mathrm{SOT}$）下收敛：

    $$
    \frac{1}{n}\sum_{k=0}^{n-1}U^k\xrightarrow{\ \mathrm{SOT}\ }P_{\ker(I-U)}\qquad(n\to\infty).
    $$

??? proof "证明（重点掌握酉算子的三行谱理论证法）"

    **酉算子情形（$U^*U=UU^*=I$，考纲要求掌握）**：
    由命题 5.8.16，$U$ 是正规算子且 $\operatorname{Sp}(U)\subseteq\mathbb T=\{z\in\mathbb C:|z|=1\}$。在 $\mathbb T$ 上定义有界 Borel 函数列

    $$
    f_n(z):=\frac{1}{n}\sum_{k=0}^{n-1}z^k\qquad(z\in\mathbb T,\ n\in\mathbb Z_+).
    $$

    - **一致有界**：对一切 $z\in\mathbb T$ 和 $n\ge 1$，$|f_n(z)|\le\frac1n\sum_{k=0}^{n-1}|z|^k=1$；
    - **逐点极限**：当 $z=1$ 时 $f_n(1)=1$；当 $z\in\mathbb T\setminus\{1\}$ 时，等比求和给出 $|f_n(z)|=\left|\frac{1-z^n}{n(1-z)}\right|\le\frac{2}{n|1-z|}\to 0$（$n\to\infty$）。故在 $\mathbb T$ 上逐点有 **$f_n(z)\to\mathbf 1_{\{1\}}(z)$**！

    对每个 $\xi\in H$，由控制收敛定理，$\int_{\mathbb T}|f_n(z)-\mathbf 1_{\{1\}}(z)|^2\,\mathrm{d}\mu_\xi(z)\to 0$，即普遍 $L^2$ 收敛给出 **$f_n(U)\xrightarrow{\mathrm{SOT}}\mathbf 1_{\{1\}}(U)$**（命题 5.8.5）。最后由**命题 5.8.8**（单点谱投影刻画），**$\mathbf 1_{\{1\}}(U)$ 恰是到 $\ker(U-I)=\ker(I-U)$ 的正交投影 $P_{\ker(I-U)}$**，证毕！

    *(补充：一般等距算子 $U^*U=I$ 的初等分解证法)*：不借谱定理时，注意到等距算子满足 $U\xi=\xi\iff\|U\xi-\xi\|^2=2\|\xi\|^2-2\operatorname{Re}\langle\xi,U\xi\rangle=0\iff\langle\xi,U\xi\rangle=\|\xi\|^2\iff U^*\xi=\xi$，故 $\ker(I-U)=\ker(I-U^*)=(\operatorname{Ran}(I-U))^\perp$，从而正交直和分解 $H=\ker(I-U)\oplus\overline{\operatorname{Ran}(I-U)}$ 成立。记 $A_n=\frac1n\sum_{k=0}^{n-1}U^k$（$\|A_n\|\le 1$ 一致有界）：在 $\ker(I-U)$ 上 $A_n\xi=\xi$；在形如 $\eta=(I-U)\zeta$ 的向量上望远镜相消 $\|A_n(I-U)\zeta\|=\frac1n\|\zeta-U^n\zeta\|\le\frac{2}{n}\|\zeta\|\to 0$，由第二章命题 2.4.5（一致有界 + 稠密测试集）延拓到闭包 $\overline{\operatorname{Ran}(I-U)}$ 上强趋于 $0$，合起来即 $A_n\xrightarrow{\mathrm{SOT}}P_{\ker(I-U)}$。

## 5. 乘法算子版本谱定理与联合谱的本质值域刻画（§5.10） { #topic-5-10-1 }

考纲点明了乘法算子版本谱定理异常清晰的**两步证明框架**：

1. **代数分解**：$\mathrm{Bor}_b(X)$ 的任意酉表示都能正交直和分解为一族**循环子表示**；
2. **测度实现**：$\mathrm{Bor}_b(X)$ 的任意**正规循环表示**都酉等价于某个有限正 Borel 测度空间 $L^2(X,\mu)$ 上的函数乘法表示 $f\mapsto M_f$！

而且考纲推荐在推导联合谱和特征值性质时，优先用乘法算子模型来思考——直观且几乎退化成一个基础测度论练习。

!!! theorem "定理：乘法算子版本的联合谱定理（命题 5.10.16, 命题 5.10.19, 定理 5.10.22–5.10.23）"

    1. **循环分解与 $L^2$ 模型**：设 $X$ 是可测空间，$(\pi,H)$ 是 $\mathrm{Bor}_b(X)$ 的正规酉表示（不要求 $H$ 可分）。则 $H$ 可分解为相互正交的闭 $\pi$-不变循环子空间直和 $H=\bigoplus_{\alpha\in\mathcal I}H_\alpha$；在每个循环块 $H_\alpha=\overline{\pi(\mathrm{Bor}_b(X))\psi_\alpha}$ 上，令有限正 Borel 测度 $\mu_\alpha(E):=\langle\psi_\alpha,\pi(\mathbf 1_E)\psi_\alpha\rangle$，映射 $\pi(f)\psi_\alpha\mapsto f$ 唯一延拓为酉同构 $\Phi_\alpha:H_\alpha\xrightarrow{\sim}L^2(X,\mu_\alpha)$，将 $\pi(f)|_{H_\alpha}$ 变成乘法算子 $M_f$。
    2. **伴随交换有界正规算子组的乘法模型（定理 5.10.22）**：设 $T_1,\ldots,T_N\in\mathcal L(H)$ 是伴随交换的有界正规算子组，令紧集 $X=\operatorname{Sp}(T_1,\ldots,T_N)\subset\mathbb C^N$。则存在一族 $X$ 上的有限正 Borel 测度 $(\mu_\alpha)_{\alpha\in\mathcal I}$ 及酉算子

       $$
       \Phi:H\xrightarrow{\ \sim\ }\bigoplus_{\alpha\in\mathcal I}L^2(X,\mu_\alpha),
       $$

       使得对每个 $j=1,\ldots,N$ 及一切 $g\in\mathrm{Bor}_b(\mathbb C^N)$，同时有

       $$
       \Phi\,T_j\,\Phi^{-1}=\bigoplus_{\alpha\in\mathcal I}M_{z_j},\qquad
       \Phi\,g(T_1,\ldots,T_N)\,\Phi^{-1}=\bigoplus_{\alpha\in\mathcal I}M_{g|_X}.
       $$

    3. **一般乘法模型的函数演算（定理 5.10.23）**：反之，在任意测度族空间 $\mathcal H=\bigoplus_{\alpha\in\mathcal I}L^2(\Omega,\nu_\alpha)$ 上，给定有界可测函数 $f_1,\ldots,f_N\in\mathrm{Bor}_b(\Omega)$，令 $T_j=\bigoplus_\alpha M_{f_j}$，则 $T_1,\ldots,T_N$ 是伴随交换的有界正规算子，且由唯一性立得 **$g(T_1,\ldots,T_N)=\bigoplus_\alpha M_{g\circ(f_1,\ldots,f_N)}$**；对 $\xi=(\xi_\alpha)\in\mathcal H$，其向量谱测度为推前级数 $\mathrm d\mu_\xi=\sum_\alpha(f_\bullet)_*(|\xi_\alpha|^2\,\mathrm d\nu_\alpha)$（练习 5.10.25）。

??? proof "两步核心证明"

    **第一步（Zorn 引理取循环直和分解，命题 5.10.16）**：因为 $\mathrm{Bor}_b(X)$ 是星代数，若闭子空间 $K\subset H$ 对 $\pi$ 不变，则对任意 $\eta\in K^\perp,\ \xi\in K,\ a\in\mathrm{Bor}_b(X)$ 有 $\langle\xi,\pi(a)\eta\rangle=\langle\pi(\overline a)\xi,\eta\rangle=0$，故 **$K^\perp$ 也对 $\pi$ 不变**。由 Zorn 引理取两两正交的非零循环闭不变子空间的极大族 $\{H_\alpha\}_{\alpha\in\mathcal I}$。令 $M=\bigoplus_{\alpha\in\mathcal I}H_\alpha$，则 $M^\perp$ 仍对 $\pi$ 不变；倘若 $M^\perp\ne\{0\}$，任取非零向量 $\psi\in M^\perp$，闭子空间 $H_\psi:=\overline{\pi(\mathrm{Bor}_b(X))\psi}\subset M^\perp$ 就是一个与所有 $H_\alpha$ 正交的非零循环子空间（因 $\psi=I\psi=\pi(1)\psi\in H_\psi$），与极大性矛盾！故 $H=\bigoplus_\alpha H_\alpha$。

    **第二步（单个循环块实现为 $L^2(X,\mu)$，命题 5.10.19）**：设 $H_0=\overline{\pi(\mathrm{Bor}_b(X))\psi}$ 循环，令有限正测度 $\mu(E)=\langle\psi,\pi(\mathbf 1_E)\psi\rangle$（正规性保证可数可加，且对一切 $h\in\mathrm{Bor}_b(X)$ 有 $\langle\psi,\pi(h)\psi\rangle=\int_X h\,\mathrm{d}\mu$）。在稠密子空间 $\pi(\mathrm{Bor}_b(X))\psi$ 上定义 $\Phi_0(\pi(f)\psi):=f\in L^2(X,\mu)$：因

    $$
    \langle\pi(f)\psi,\pi(g)\psi\rangle_{H_0}=\langle\psi,\pi(\overline f g)\psi\rangle=\int_X\overline f g\,\mathrm{d}\mu=\langle f,g\rangle_{L^2(\mu)},
    $$

    这与第四章 GNS 唯一性证明完全一样——内积相等同时保证 $\Phi_0$ 在 $L^2(\mu)$ 等价类意义下**良定义**且**线性等距**！像集包含全体有界 Borel 函数（特别含简单函数），在 $L^2(X,\mu)$ 中稠密；定义域在完备空间 $H_0$ 中稠密，故 $\Phi_0$ 唯一延拓为酉同构 $\Phi:H_0\xrightarrow{\sim}L^2(X,\mu)$。在稠密集上 $\Phi\pi(a)(\pi(f)\psi)=\Phi(\pi(af)\psi)=af=M_a\Phi(\pi(f)\psi)$，由有界算子连续性延拓到全空间即得 $\Phi\pi(a)\Phi^{-1}=M_a$。把定理 5.7.13 得到的 $\pi_{T_\bullet}$ 代入第一、二步即得 (2)；(3) 直接检验 $g\mapsto\bigoplus_\alpha M_{g\circ f_\bullet}$ 满足定理 5.7.13 的紧支集正规酉表示条件，由唯一性立得。

在乘法模型下，如何直接算出算子组的**联合谱**、**范数**和**联合特征值**？这是考卷计算题（如 2026S T2）最常用的直接公式：

!!! theorem "定理：乘法算子模型的联合谱（本质值域）与联合特征值公式（练习 5.10.26, 例 5.10.27）"

    设 $(\Omega,\nu_\alpha)$（$\alpha\in\mathcal I$）是一族 $\sigma$-有限测度空间（考纲允许默认所有测度 $\sigma$-有限），$f_\bullet=(f_1,\ldots,f_N):\Omega\to\mathbb C^N$ 有界可测（此公式在第六章对任意有限值可测无界函数同样成立！），$T_j=\bigoplus_{\alpha\in\mathcal I}M_{f_j}$ 作用在 $\mathcal H=\bigoplus_{\alpha\in\mathcal I}L^2(\Omega,\nu_\alpha)$ 上。

    1. **本质值域定义**：映射 $f_\bullet$ 关于测度 $\nu_\alpha$ 的**本质值域**定义为闭集

       $$
       \operatorname{Rng}_{\mathrm{ess}}(f_\bullet,\nu_\alpha):=\big\{\lambda\in\mathbb C^N:\text{对 }\lambda\text{ 的每个开邻域 }U,\ \nu_\alpha\big(f_\bullet^{-1}(U)\big)>0\big\}
       =\operatorname{supp}\big((f_\bullet)_*\nu_\alpha\big).
       $$

    2. **联合谱公式（练习 5.10.26）**：

       $$
       \operatorname{Sp}(T_1,\ldots,T_N)=\overline{\bigcup_{\alpha\in\mathcal I}\operatorname{Rng}_{\mathrm{ess}}(f_\bullet,\nu_\alpha)}.
       $$

       特别地，当 $\Omega\subset\mathbb C^N$ 且 $f_j=z_j$ 为坐标函数时，$\operatorname{Sp}(\bigoplus_\alpha M_{z_\bullet})=\overline{\bigcup_\alpha\operatorname{supp}\nu_\alpha}$；单个乘法算子的算子范数为本质上确界上界 $\|T_1\|=\sup_\alpha\|f_1\|_{L^\infty(\nu_\alpha)}$。
    3. **联合特征值公式**：$\lambda\in\mathbb C^N$ 是 $T_\bullet$ 的联合特征值，**当且仅当存在至少一个分量指标 $\alpha\in\mathcal I$，使得单点原像具有严格正测度**：

       $$
       \nu_\alpha\big(f_\bullet^{-1}(\{\lambda\})\big)=\nu_\alpha\big(\{\omega\in\Omega:f_1(\omega)=\lambda_1,\ldots,f_N(\omega)=\lambda_N\}\big)>0!
       $$

??? proof "证明（简短测度论练习）"

    对任意开集 $U\subset\mathbb C^N$，由定理 5.10.23 知谱投影为 $\mathbf 1_U(T_\bullet)=\bigoplus_\alpha M_{\mathbf 1_U\circ f_\bullet}=\bigoplus_\alpha M_{\mathbf 1_{f_\bullet^{-1}(U)}}$。

    **关键观察**：在 $\sigma$-有限测度空间 $(\Omega,\nu_\alpha)$ 上，乘法投影 $M_{\mathbf 1_E}\ne 0$ 于 $L^2(\Omega,\nu_\alpha)$ **当且仅当** $\nu_\alpha(E)>0$！（若 $\nu_\alpha(E)=0$，则 $\mathbf 1_E\xi=0$ a.e.；若 $\nu_\alpha(E)>0$，由 $\sigma$-有限性存在有限正测度子集 $E_0\subset E,\ 0<\nu_\alpha(E_0)<\infty$，此时 $\mathbf 1_{E_0}\in L^2(\nu_\alpha)$ 非零且 $M_{\mathbf 1_E}\mathbf 1_{E_0}=\mathbf 1_{E_0}\ne 0$。）

    - 把 $E=f_\bullet^{-1}(\{\lambda\})$ 代入上述观察，并调用命题 5.8.8（$\lambda$ 是联合特征值 $\iff \mathbf 1_{\{\lambda\}}(T_\bullet)\ne 0$），立刻得到 (3)！
    - 把 $E=f_\bullet^{-1}(U)$ 代入联合谱定义：$\lambda\in\operatorname{Sp}(T_\bullet)\iff$ 对每个开邻域 $U\ni\lambda$ 存在某个 $\alpha$ 使 $\nu_\alpha(f_\bullet^{-1}(U))>0$。
      - 若对某个 $\alpha$ 有 $\lambda\in\operatorname{Rng}_{\mathrm{ess}}(f_\bullet,\nu_\alpha)$，则该 $\alpha$ 对一切邻域 $U\ni\lambda$ 给出正测度，故 $\lambda\in\operatorname{Sp}(T_\bullet)$；因 $\operatorname{Sp}(T_\bullet)$ 是闭集，得 $\overline{\bigcup_\alpha\operatorname{Rng}_{\mathrm{ess}}(f_\bullet,\nu_\alpha)}\subseteq\operatorname{Sp}(T_\bullet)$。
      - 反之若 $\lambda$ 不在左端闭包中，则存在开邻域 $U\ni\lambda$ 与一切 $\operatorname{Rng}_{\mathrm{ess}}(f_\bullet,\nu_\alpha)$ 不交；对每个固定 $\alpha$，$U$ 中每一点都有一个 $\nu_\alpha\circ f_\bullet^{-1}$-零测开邻域，由 $\mathbb C^N$ 第二可数性（可数子覆盖）知 $\nu_\alpha(f_\bullet^{-1}(U))=0$ 对**所有** $\alpha$ 成立！于是 $\mathbf 1_U(T_\bullet)=0$，即 $\lambda\notin\operatorname{Sp}(T_\bullet)$，证得 (2)。

!!! example "混合测度直和空间的谱与特征值计算（讲义例 5.10.27）"

    在 $\mathcal H=L^2([0,3),m_1+\delta_2)\oplus L^2((2,4),m_1)$ 上（$m_1$ 为一维 Lebesgue 测度，$\delta_2$ 为点 $2$ 处的 Dirac 测度）考虑坐标乘法 $T=M_x$：

    - 第一分量的测度支集为 $[0,3]$，第二分量的测度支集为 $[2,4]$，故由联合谱公式得 **$\operatorname{Sp}(T)=[0,3]\cup[2,4]=[0,4]$**；
    - 对单点 $\{\lambda\}$，$m_1(\{\lambda\})=0$，只有当 $\lambda=2$ 时第一分量测度 $(m_1+\delta_2)(\{2\})=\delta_2(\{2\})=1>0$。因此 **$T$ 唯一的特征值是 $\lambda=2$**，特征子空间为一维空间 $\operatorname{Span}\{\mathbf 1_{\{2\}}\oplus 0\}$（注意在测度 $m_1+\delta_2$ 下，单点示性函数 $\mathbf 1_{\{2\}}$ 的范数为 $1$，不等于零等价类！）。

## 6. 波浪线核心题与往年真题演练 { #section-6 }

!!! problem "定理与习题 1（波浪线重点，讲义 Problem 5.6）：Carathéodory–Toeplitz 定理（离散三角矩问题）"

    设 $c_\bullet=(c_n)_{n\in\mathbb Z^N}$ 是一族复数。在 $N$ 维环面 $\mathbb T^N=\{(z_1,\ldots,z_N)\in\mathbb C^N:|z_1|=\cdots=|z_N|=1\}$ 上，有限正 Borel 测度 $\mu$ 的 Fourier 系数定义为 $\widehat\mu(n):=\int_{\mathbb T^N}z^{-n}\,\mathrm{d}\mu(z)$（其中多重指标记号 $z^{-n}:=z_1^{-n_1}\cdots z_N^{-n_N}$）。证明下列两条等价：

    1. 存在 $\mathbb T^N$ 上（唯一）的有限正 Borel 测度 $\mu$，使得对一切 $n\in\mathbb Z^N$ 有 $\widehat\mu(n)=c_n$；
    2. 序列 $c_\bullet$ **正定**，即 Toeplitz 型无穷矩阵 $C(m,n):=c_{m-n}$（$m,n\in\mathbb Z^N$）半正定：对任意有限支集函数 $a:\mathbb Z^N\to\mathbb C$，

       $$
       \sum_{m,n\in\mathbb Z^N}\overline{a(m)}\,c_{m-n}\,a(n)\ge 0.
       $$

??? proof "完整证明（第四章 GNS 构造 + 本章联合正规谱定理的典范结合）"

    **$(1)\Rightarrow(2)$（必要性与唯一性）**：若 $c_n=\int_{\mathbb T^N}z^{-n}\,\mathrm{d}\mu(z)$，则对任意有限支集系数 $a(n)$，

    $$
    \sum_{m,n}\overline{a(m)}\,c_{m-n}\,a(n)
    =\int_{\mathbb T^N}\sum_{m,n}\overline{a(m)}\,z^{-(m-n)}\,a(n)\,\mathrm{d}\mu(z)
    =\int_{\mathbb T^N}\left|\sum_{n\in\mathbb Z^N}a(n)z^n\right|^2\mathrm{d}\mu(z)\ge 0.
    $$

    又因三角多项式代数 $\mathcal A=\operatorname{Span}\{z^n:n\in\mathbb Z^N\}$ 含常数 $1$、对复共轭封闭（在 $\mathbb T^N$ 上 $\overline{z^n}=z^{-n}\in\mathcal A$）且分离 $\mathbb T^N$ 的点，由 Stone–Weierstrass 定理在 $C(\mathbb T^N)$ 中一致稠密，故满足 $\widehat\mu=c_\bullet$ 的有限测度若存在必唯一。

    **$(2)\Rightarrow(1)$（充分性：GNS 构造 $\to$ 交换酉算子 $\to$ 联合谱测度）**：

    - **第一步（在 Laurent 多项式星代数上运行 GNS 构造）**：令 $\mathcal A=\mathbb C[z_1,z_1^{-1},\ldots,z_N,z_N^{-1}]\subset C(\mathbb T^N)$ 为 $\mathbb T^N$ 上的三角（Laurent）多项式代数。因 $\{z^n:n\in\mathbb Z^N\}$ 在 $\mathbb T^N$ 上线性无关（由圆周积分正交性 $\int_{\mathbb T^N}z^{n-m}\,\frac{\mathrm d\theta}{(2\pi)^N}=\delta_{nm}$ 立见），它是 $\mathcal A$ 的一组线性基；其上的星运算为点态复共轭 $(z^n)^*=z^{-n}$。定义线性泛函

      $$
      \Lambda:\mathcal A\longrightarrow\mathbb C,\qquad \Lambda(z^{-n}):=c_n\quad(n\in\mathbb Z^N).
      $$

      对任意元素 $f(z)=\sum_{n}a(n)z^n\in\mathcal A$（有限和），计算

      $$
      \Lambda(f^*f)=\Lambda\left(\sum_{m,n}\overline{a(m)}a(n)z^{n-m}\right)=\sum_{m,n}\overline{a(m)}\,\Lambda\big(z^{-(m-n)}\big)\,a(n)=\sum_{m,n}\overline{a(m)}\,c_{m-n}\,a(n)\ge 0!
      $$

      因此 $\Lambda$ 满足**第四章 Problem 4.1（GNS 构造）**的全部条件！GNS 构造给出内积空间 $V=\mathcal A/\mathcal N$、预酉表示 $\pi:\mathcal A\to\operatorname{Lin}(V)$ 与循环向量 $\Omega=[1]\in V$，满足 $\langle\Omega,\pi(g)\Omega\rangle=\Lambda(g)$（$\forall g\in\mathcal A$）。
    - **第二步（延拓到 Hilbert 完备化得伴随交换酉算子组）**：取 $V$ 的 Hilbert 完备化 $\mathcal H=\overline V$（Problem 3.2）。对每个坐标生成元 $z_j$（$1\le j\le N$），在 $\mathcal A$ 中有 $z_j^* z_j=z_j z_j^*=1$。由 $\pi$ 是预酉表示，对一切 $\xi\in V$，

      $$
      \|\pi(z_j)\xi\|^2=\langle\pi(z_j)\xi,\pi(z_j)\xi\rangle=\langle\xi,\pi(z_j^*z_j)\xi\rangle=\langle\xi,\pi(1)\xi\rangle=\|\xi\|^2,
      $$

      且 $\pi(z_j^{-1})=\pi(z_j^*)$ 是 $\pi(z_j)$ 在 $V$ 上的双侧逆！因此每个 $\pi(z_j):V\to V$ 都是**满射线性等距（酉映射）**，由第二章定理 2.4.2 唯一连续延拓为完备空间 $\mathcal H$ 上的**酉算子** $U_j\in\mathcal L(\mathcal H)$，其逆 $U_j^{-1}=U_j^*$ 恰是 $\pi(z_j^{-1})$ 的延拓。因 $\mathcal A$ 交换，在稠密子空间 $V$ 上 $\pi(z_j)\pi(z_k)=\pi(z_k)\pi(z_j)$，连续延拓得 $U_j U_k=U_k U_j$；由 **例 5.7.8（酉算子交换即伴随交换）**，$U_1,\ldots,U_N$ 是 $\mathcal H$ 上两两**伴随交换的酉（从而正规）算子**！
    - **第三步（调用联合正规谱定理读出测度）**：对 $(U_1,\ldots,U_N)$ 应用定理 5.7.13 的联合 Borel 函数演算。因每个 $U_j$ 酉，由命题 5.8.16 与命题 5.8.9，联合谱满足

      $$
      \operatorname{Sp}(U_1,\ldots,U_N)\subseteq\operatorname{Sp}(U_1)\times\cdots\times\operatorname{Sp}(U_N)\subseteq\mathbb T^N!
      $$

      取向量 $\Omega\in V\subset\mathcal H$ 对应的向量谱测度 $\mu:=\mu_\Omega$，它是支撑在 $\operatorname{Sp}(U_\bullet)\subseteq\mathbb T^N$ 上的有限正 Borel 测度。对任意多重指标 $n=(n_1,\ldots,n_N)\in\mathbb Z^N$，函数 $z\mapsto z^{-n}$ 在 $\mathbb T^N$ 上有界连续，按星同态性质（注意 $U_j^{-1}=U_j^*$）有 $(z^{-n})(U_\bullet)=U_1^{-n_1}\cdots U_N^{-n_N}$，它在 $\Omega\in V$ 上的作用恰为 $\pi(z^{-n})\Omega$。故

      $$
      \widehat\mu(n)=\int_{\mathbb T^N}z^{-n}\,\mathrm{d}\mu_\Omega(z)
      =\langle\Omega,(z^{-n})(U_\bullet)\Omega\rangle
      =\langle\Omega,\pi(z^{-n})\Omega\rangle
      =\Lambda(z^{-n})=c_n,
      $$

      证毕！

!!! problem "习题 2（2025 秋季期末真题 T3）：正压缩算子的幂极限与不交换交替投影"

    设 $H$ 为 Hilbert 空间，$T\in\mathcal L(H)$ 满足 $0\le T\le I$（即 $T\ge 0$ 且 $I-T\ge 0$）。

    1. 用 Borel 函数演算证明：当 $n\to\infty$ 时，$T^n$ 在强算子拓扑（$\mathrm{SOT}$）下收敛于到 $\ker(I-T)$ 的正交投影。
    2. 设 $P,Q\in\mathcal L(H)$ 为任意两个投影算子（不假设交换），令 $T=PQP$。证明 $T^n\xrightarrow{\mathrm{SOT}}P_{\operatorname{Ran}P\cap\operatorname{Ran}Q}$。

??? proof "解"

    **(1)** 因 $T\ge 0$，在复 Hilbert 空间上 $T$ 自动自伴，且由 $0\le T\le I$（即 $T\ge 0$ 与 $I-T\ge 0$）及命题 5.8.14 知 $\operatorname{Sp}(T)\subseteq[0,1]$。在 $[0,1]$ 上考察函数列 $f_n(t)=t^n$：它满足一致界 $|f_n(t)|\le 1$，且在 $[0,1]$ 上逐点收敛于单点示性函数 $\mathbf 1_{\{1\}}(t)$。由控制收敛定理，对每个 $\xi\in H$ 有 $\|(T^n-\mathbf 1_{\{1\}}(T))\xi\|^2=\int_{[0,1]}|t^n-\mathbf 1_{\{1\}}(t)|^2\,\mathrm{d}\mu_\xi(t)\to 0$，即 $T^n\xrightarrow{\mathrm{SOT}}\mathbf 1_{\{1\}}(T)$。再由命题 5.8.8，$\mathbf 1_{\{1\}}(T)$ 恰是到 $\ker(T-I)=\ker(I-T)$ 的正交投影！

    **(2)** 在本章 §1 中已直接验证 $T=PQP$ 满足 $0\le PQP\le I$ 且 $\ker(I-PQP)=\operatorname{Ran}P\cap\operatorname{Ran}Q$。将此 $T$ 直接代入第 (1) 问，立得 $(PQP)^n\xrightarrow{\mathrm{SOT}}P_{\operatorname{Ran}P\cap\operatorname{Ran}Q}$。

!!! problem "习题 3（2025 秋季期末真题 T4）：算子范数收敛下的连续函数演算与紧函数族一致收敛"

    设 $-\infty<a<b<+\infty$，序列 $(T_n)_{n\ge 1}\subset\mathcal L(H)$ 满足 $aI\le T_n\le bI$，$T\in\mathcal L(H)$ 自伴且 $\lim_{n\to\infty}\|T_n-T\|=0$。

    1. 对每个固定 $f\in C([a,b],\mathbb R)$，证明 $\lim_{n\to\infty}\|f(T_n)-f(T)\|=0$。
    2. 设 $\mathcal A\subset C^1([a,b],\mathbb R)$ 关于 $C^1$-范数 $\|f\|_{C^1}:=\|f\|_\infty+\|f'\|_\infty$ 有界。证明一致收敛：

       $$
       \lim_{n\to\infty}\sup_{f\in\mathcal A}\|f(T_n)-f(T)\|=0.
       $$

??? proof "解"

    首先由 $aI\le T_n\le bI$ 及 $\langle\xi,T_n\xi\rangle\to\langle\xi,T\xi\rangle$ 知 $aI\le T\le bI$，故全体 $T_n$ 与 $T$ 的谱都包含在同一个紧区间 $[a,b]$ 内，且算子范数有共同上界 $M:=\max(|a|,|b|)$（即 $\|T_n\|\le M,\ \|T\|\le M$）。

    **(1)** 先对任意多项式 $p(t)=\sum_{k=0}^d c_k t^k$ 验证：当 $k\ge 1$ 时，望远镜分解 $T_n^k-T^k=\sum_{j=0}^{k-1}T_n^j(T_n-T)T^{k-1-j}$ 给出 $\|T_n^k-T^k\|\le k M^{k-1}\|T_n-T\|\to 0$，线性组合得 $\|p(T_n)-p(T)\|\to 0$。
    对一般 $f\in C([a,b],\mathbb R)$ 与任意 $\varepsilon>0$，由 Weierstrass 定理选实多项式 $p$ 使 $\sup_{t\in[a,b]}|f(t)-p(t)|<\varepsilon/3$。对所有 $n$ 和极限 $T$，谱均在 $[a,b]$ 内，命题 5.8.4 的一致范数估计同时给出 $\|f(T_n)-p(T_n)\|\le\|f-p\|_{C([a,b])}<\varepsilon/3$ 与 $\|p(T)-f(T)\|<\varepsilon/3$！于是

    $$
    \|f(T_n)-f(T)\|\le \|f(T_n)-p(T_n)\|+\|p(T_n)-p(T)\|+\|p(T)-f(T)\|<\frac{2\varepsilon}{3}+\|p(T_n)-p(T)\|.
    $$

    固定多项式 $p$ 后，当 $n$ 充分大时中间项小于 $\varepsilon/3$，故 $\|f(T_n)-f(T)\|\to 0$。

    **(2)** 设对一切 $f\in\mathcal A$ 有 $\|f\|_\infty+\|f'\|_\infty\le C$。则 $\mathcal A$ 在 $[a,b]$ 上一致有界（$\|f\|_\infty\le C$），且由微分中值定理 $|f(x)-f(y)|\le\|f'\|_\infty|x-y|\le C|x-y|$ 知 $\mathcal A$ **等度连续**。由第一章 **Arzelà–Ascoli 定理**，$\mathcal A$ 在 $(C([a,b],\mathbb R),\|\cdot\|_\infty)$ 中**相对紧（全有界）**！
    任给 $\varepsilon>0$，取 $\mathcal A$ 在一致范数下的**有限 $(\varepsilon/3)$-网** $f_1,\ldots,f_m\in\mathcal A$：对任意 $f\in\mathcal A$，存在某个 $j\in\{1,\ldots,m\}$ 使 $\|f-f_j\|_{C([a,b])}<\varepsilon/3$。再次对差函数 $f-f_j$ 用命题 5.8.4，得

    $$
    \|f(T_n)-f(T)\|\le \|(f-f_j)(T_n)\|+\|f_j(T_n)-f_j(T)\|+\|(f_j-f)(T)\|
    <\frac{2\varepsilon}{3}+\max_{1\le j\le m}\|f_j(T_n)-f_j(T)\|.
    $$

    右端只涉及**有限个**固定的连续函数 $f_1,\ldots,f_m$！对每个 $j$ 应用第 (1) 问，取共同的 $N_0$ 使 $n\ge N_0$ 时 $\max_{1\le j\le m}\|f_j(T_n)-f_j(T)\|<\varepsilon/3$，再对 $f\in\mathcal A$ 取上确界即得 $\sup_{f\in\mathcal A}\|f(T_n)-f(T)\|\le\varepsilon$。

## 7. 延伸阅读（非期末考纲）：单调投影网、Riesz 谱族积分与单生成元编码 { #section-7 }

??? note "延伸阅读 A：单调投影网极限与投影值 Stieltjes 积分形式的 Riesz 谱定理（§5.1, §5.2 末, §5.4, §5.5.1）"

    <span id="topic-5-1-1"></span><span id="topic-5-4-3"></span>

    - **递增/递减投影网（定理 5.2.7–推论 5.2.8，仅第八章附录 §8.A 用到）**：若投影网 $(E_\alpha)$ 单调递增（$\alpha\preceq\beta\implies E_\alpha\le E_\beta$），令闭子空间 $M=\overline{\bigcup_\alpha\operatorname{Ran}E_\alpha}$，$E=P_M$，则在 $\bigcup_\alpha\operatorname{Ran}E_\alpha$ 上最终 $E_\alpha\xi=\xi$，在 $M^\perp$ 上恒为零，由 $\|E_\alpha\|\le 1$ 稠密延拓得 $E_\alpha\xrightarrow{\mathrm{SOT}}E$。取余投影 $I-E_\alpha$ 知递减投影网强收敛于到 $\bigcap_\alpha\operatorname{Ran}E_\alpha$ 的正交投影。
    - **右连续谱族与投影值 Stieltjes 积分（定理 5.4.4, §5.5.1）**：对自伴 $T$（$\|T\|\le r$），在建立 Borel 演算后令 $E(\lambda):=\mathbf 1_{[-r,\lambda]}(T)$，它是递增且 $\mathrm{SOT}$-右连续（$\mu\downarrow\lambda\implies E(\mu)\xrightarrow{\mathrm{SOT}}E(\lambda)$）的投影族。对 $f\in C([-r,r])$，带标记分割和 $\sum_{j=1}^m f(\xi_j)(E(a_j)-E(a_{j-1}))+f(-r)E(-r)$ 因区间增量投影两两正交满足 $\|\sum c_j P_j\|\le\max|c_j|$，当分割加细时在算子范数下收敛于 $f(T)=:\int_{[-r,r]}f(\lambda)\,\mathrm dE(\lambda)$。考纲说明此形式仅作 Borel 函数演算的历史动机，本身不作为考点。

??? note "延伸阅读 B：可分空间交换 von Neumann 代数的单生成元编码（§5.11）"

    <span id="topic-5-11-1"></span>

    在可分 Hilbert 空间 $H$ 上，有限或可数个两两交换的有界自伴算子 $(T_k)$ 总是**同一个**有界自伴算子 $S$ 的有界实 Borel 函数 $T_k=f_k(S)$（von Neumann 1931，定理 5.11.5）。核心构造是将各 $T_k$ 的有理端点谱投影排成一列交换投影 $E_0,E_1,E_2,\ldots$，用三进制快速衰减级数将它们编码进单个正算子 $S=\sum_{m=0}^\infty 3^{-m}E_m$：因尾和 $0\le 3^n\sum_{m>n}3^{-m}E_m\le\frac12 I$ 不足以跨过阈值 $1$，可由阈值指示函数 $E_n=\mathbf 1_{[1,\infty)}(3^n S_n)$ 逐位解码还原每一个 $E_n$，从而生成同一个 $\mathrm{SOT}^*$-闭星代数 $W^*(\{S\})$。

[返回目录](index.md){ .md-button }
