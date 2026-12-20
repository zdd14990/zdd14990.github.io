---
title: 第八章：紧算子、谱分解与 Fredholm 择一定理
date: 2026-10-04
updated: 2026-12-20
description: 建立单位球弱转强判据与全连续形式、紧区间平方可积核与连续核紧算子、紧自伴谱分解、非零近似特征值定理、紧三角矩阵与不变子空间链，以及 Banach 空间上的 Fredholm 择一定理。
hide:
  - navigation
categories:
  - 分析
  - 泛函分析
tags:
  - functional-analysis
  - compact-operators
  - operator-theory
  - course
---

# 第八章：紧算子、谱分解与 Fredholm 择一定理 { #chapter-08 }

一般有界算子的谱可以填满整块连续区域，单射算子也远未必满射；而**紧算子**把有界集压缩成范数相对紧集（在 Hilbert 空间中等价于把弱收敛变成范数收敛），在无穷维空间里最大化地恢复了有限维矩阵的核心性质：紧自伴算子可以按正交特征向量完全对角化，一般 Banach 空间上的非零扰动 $K-\lambda I$（$\lambda\ne 0$）满足“单射、满射、有界可逆三者等价”的 **Fredholm 择一定理**。

## 1. 全连续形式、单位球弱转强判据与平方可积核（§8.2） { #topic-8-2-1 }

!!! note "本章考纲范围与复习主线"

    - **核心考纲**：**§8.2–§8.7 是紧算子理论的主体必考内容**，具体取舍如下：
      1. **§8.2.3**：**引理 8.2.11（闭单位球上弱收敛推范数收敛的判别法则）**非常重要，它保证全连续半双线性型与全连续算子等价；（注：§8.2.3 中“全连续双线性型能被其有限矩阵截断按范数逼近”的结论与证明不考）；
      2. **§8.2.4**：只需掌握**紧区间 $[a,b]$ 上 Lebesgue 测度**情形下平方可积核 $K\in L^2([a,b]^2)$ 积分算子的全连续/紧性证明；
      3. **§8.3–§8.4**：紧自伴算子的 Hilbert–Schmidt 谱分解、紧算子有限秩逼近与范数闭性、$K$ 紧 $\iff K^*$ 紧、Hilbert 空间弱转强刻画（含 2026S 真题 $T^2$ 紧判别）；
      4. **§8.5**：**只需掌握定理 8.5.4 及其证明**（“紧算子的非零特征值与非零近似特征值相同”，Fredholm 定理证明的关键一步）；
      5. **§8.6–§8.7**：紧三角矩阵（对角元趋零）、Riesz 引理与严格递增/递减闭不变子空间链、Banach 空间上的 **Fredholm 择一定理**；
      6. **波浪线重点题**：**Problem 8.1（紧算子与有界算子复合仍紧）** 与 **Problem 8.4（紧空间上连续核积分算子 $C(Y)\to C(X)$ 的紧性）**。
    - **免考延伸**：§8.1（积分方程动机）、§8.2.3 有限矩阵截断逼近、§8.8（无界算子紧预解式）、§8.9（Rellich 紧嵌入与椭圆 PDE）、§8.A（紧正规算子复对角化）均不在期末考试范围内，收束于 §6 折叠框（注意区分节号 §8.1 免考与习题号 **Problem 8.1 必考**！）。

讲义从半双线性形式在弱紧单位球上的连续性切入，这让紧自伴算子的极值特征向量存在性变得水到渠成。

!!! definition "定义：全连续半双线性形式与有限秩形式（§8.2.1–8.2.6）"

    设 $H,K$ 为 Hilbert 空间，记它们的闭单位球（赋予第三章弱拓扑）分别为 $B_H,B_K$。

    1. 半双线性形式 $\omega:K\times H\to\mathbb C$ 称为**全连续的（completely continuous）**，若限制映射 $\omega|_{B_K\times B_H}:B_K\times B_H\to\mathbb C$ 关于两侧弱拓扑的乘积拓扑**联合连续**（即每当球内同指标网 $\eta_\alpha\rightharpoonup\eta$ 且 $\xi_\alpha\rightharpoonup\xi$，必有 $\omega(\eta_\alpha,\xi_\alpha)\to\omega(\eta,\xi)$）。
       - 因 $B_K\times B_H$ 弱紧（定理 3.7.5 + Tychonoff），其上连续函数必有界，故全连续形式自动是有界形式（$\|\omega\|<\infty$），且在弱紧球 $B_K\times B_H$ 上达到模的最大值！
       - 交换变量加复共轭连续，故 **$\omega$ 全连续 $\iff$ 伴随形式 $\omega^*$ 全连续**（命题 8.2.3）；
       - 算子范数收敛 $\omega_n\to\omega$ 意味着在 $B_K\times B_H$ 上**一致收敛**，紧空间上连续函数的一致极限仍连续，故**全连续形式空间是算子范数闭子空间**（定理 8.2.6）。
    2. 形如 $\omega(\eta,\xi)=\sum_{j=1}^m\langle\eta,\psi_j\rangle_K\langle\phi_j,\xi\rangle_H$ 的形式称为**有限秩形式**。因每个单向量内积 $\eta\mapsto\langle\eta,\psi_j\rangle$ 按定义弱连续，**一切有限秩形式均全连续**，从而**一切可由有限秩形式按范数逼近的形式均全连续**（定理 8.2.5, 推论 8.2.8）。

要把“形式在 $B_K\times B_H$ 上联合弱连续”翻译成“对应算子 $T$ 把弱收敛网映成**范数**收敛网”，桥梁就是考纲点名必会的**引理 8.2.11**：

!!! theorem "引理：闭单位球上弱配对收敛推范数收敛的判别法则（引理 8.2.11，考纲核心！）"

    设 $K$ 是 Hilbert 空间，$(\phi_\alpha)$ 是闭单位球 $B_K=\overline B_K(0,1)$ 中的向量网，$\phi\in B_K$。则以下两条等价：

    1. **范数收敛**：$\lim_\alpha\|\phi_\alpha-\phi\|=0$；
    2. **对任意可变弱收敛网配对收敛**：对 $B_K$ 中**每一个**同有向指标集的弱收敛网 $\xi_\alpha\rightharpoonup\xi$（$\xi_\alpha,\xi\in B_K$），都有

       $$
       \lim_\alpha\langle\phi_\alpha,\xi_\alpha\rangle=\langle\phi,\xi\rangle.
       $$

??? proof "证明（两步选测试网，简短必背！）"

    **$(1)\Rightarrow(2)$**：若 $\|\phi_\alpha-\phi\|\to 0$ 且 $\xi_\alpha\rightharpoonup\xi$（$\|\xi_\alpha\|\le 1$），拆两项：

    $$
    \big|\langle\phi_\alpha,\xi_\alpha\rangle-\langle\phi,\xi\rangle\big|
    \le \big|\langle\phi_\alpha-\phi,\xi_\alpha\rangle\big|+\big|\langle\phi,\xi_\alpha-\xi\rangle\big|
    \le \|\phi_\alpha-\phi\|\cdot 1 + \big|\langle\phi,\xi_\alpha-\xi\rangle\big|\longrightarrow 0+0=0.
    $$

    **$(2)\Rightarrow(1)$**：设 (2) 成立，分两次巧妙选取 $B_K$ 中的弱收敛测试网 $(\xi_\alpha)$：

    - **第一次选常值测试网（证弱收敛 $\phi_\alpha\rightharpoonup\phi$）**：对任意固定的单位球向量 $\psi\in B_K$，常值网 $\xi_\alpha\equiv\psi$ 显然弱收敛于 $\psi$。代入 (2) 得 $\langle\phi_\alpha,\psi\rangle\to\langle\phi,\psi\rangle$；通过缩放推广到一切 $\psi\in K$，取共轭即得 **$\phi_\alpha\rightharpoonup\phi$**！
    - **第二次选自身作测试网（证范数收敛 $\|\phi_\alpha\|\to\|\phi\|$）**：刚才第一步刚刚证出了 $(\phi_\alpha)\subset B_K$ 本身就是一个弱收敛于 $\phi\in B_K$ 的同指标网！于是合法地取 **$\xi_\alpha:=\phi_\alpha$**（弱收敛于 $\xi=\phi$）代入 (2)，立刻得到

      $$
      \lim_\alpha\|\phi_\alpha\|^2=\lim_\alpha\langle\phi_\alpha,\phi_\alpha\rangle=\langle\phi,\phi\rangle=\|\phi\|^2!
      $$

    既有弱收敛 $\phi_\alpha\rightharpoonup\phi$，又有长度收敛 $\|\phi_\alpha\|\to\|\phi\|$，由第三章命题 3.7.3（$\|\phi_\alpha-\phi\|^2=\|\phi_\alpha\|^2+\|\phi\|^2-2\operatorname{Re}\langle\phi,\phi_\alpha\rangle\to 0$）立得范数收敛 $\|\phi_\alpha-\phi\|\to 0$！

!!! theorem "定理：紧区间 Lebesgue 测度下平方可积核（Hilbert–Schmidt 核）的全连续性（§8.2.4 考纲指定情形）"

    设 $I=[a,b]$ 是有界闭区间，$m$ 为 Lebesgue 测度，$K\in L^2(I\times I,m\times m)$。则在 $H=L^2(I,m)$ 上，积分半双线性形式与积分算子

    $$
    \omega_K(g,f):=\iint_{I\times I}\overline{g(x)}\,K(x,y)\,f(y)\,\mathrm{d}x\,\mathrm{d}y,\qquad
    (T_K f)(x):=\int_a^b K(x,y)f(y)\,\mathrm{d}y
    $$

    有界且满足 $\|T_K\|=\|\omega_K\|\le\|K\|_{L^2(I\times I)}$，并且 $\omega_K$ 是**全连续形式**（等价于 §2 中 $T_K$ 是 $L^2(I,m)$ 上的**紧算子**）。

??? proof "证明（紧区间乘积正交基有限秩逼近，课堂讲授版本）"

    **第一步（算子范数被核的 $L^2$ 范数控制）**：对任意 $f,g\in L^2(I,m)$，函数 $(x,y)\mapsto\overline{g(x)}f(y)$ 在 $I\times I$ 上的 $L^2$ 范数为 $\|g\|_2\|f\|_2$。在二维正方形 $I\times I$ 上应用 Cauchy–Schwarz 不等式（及 Fubini 定理）：

    $$
    |\omega_K(g,f)|\le \left(\iint_{I\times I}|K(x,y)|^2\,\mathrm{d}x\,\mathrm{d}y\right)^{1/2}\left(\iint_{I\times I}|g(x)|^2|f(y)|^2\,\mathrm{d}x\,\mathrm{d}y\right)^{1/2}
    =\|K\|_{L^2(I\times I)}\,\|g\|_2\,\|f\|_2.
    $$

    故 $\omega_K$（及 $T_K$）有界且 $\|T_K\|=\|\omega_K\|\le\|K\|_{L^2(I\times I)}$。（由 Fubini 知对几乎所有 $x\in I$，$K(x,\cdot)\in L^2(I)$，积分 $(T_K f)(x)$ 几乎处处绝对收敛且 $\|T_K f\|_2\le\|K\|_2\|f\|_2$。）

    **第二步（乘积标准正交基截断化为有限秩算子的范数极限）**：取可分空间 $L^2(I,m)$ 的一组可数标准正交基 $(e_n)_{n=1}^\infty$（例如周期指数基 $(b-a)^{-1/2}e^{2\pi i n(x-a)/(b-a)}$，$n\in\mathbb Z$）。则乘积族 $E_{j,k}(x,y):=e_j(x)\overline{e_k(y)}$ 是 $L^2(I\times I)$ 的**标准正交基**：

    - 标准正交性由 Fubini 直接分解内积得到；
    - 完备性：若 $F\in L^2(I\times I)$ 与所有 $e_j(x)\overline{e_k(y)}$ 正交，固定 $j$ 对 $x$ 先积分（或用三角多项式在连续核 $C(I\times I)$ 中一致稠密，而 $C(I\times I)$ 在紧正方形 $L^2(I\times I)$ 中范数稠密！）即知 $\operatorname{Span}\{e_j(x)\overline{e_k(y)}\}$ 在 $L^2(I\times I)$ 中稠密！

    将 $K\in L^2(I\times I)$ 按乘积正交基展开，取前 $N$ 阶有限截断核 $K_N(x,y):=\sum_{j,k=1}^N c_{jk}e_j(x)\overline{e_k(y)}$（其中 $c_{jk}=\langle E_{j,k},K\rangle_{L^2(I^2)}$），则 $\|K-K_N\|_{L^2(I\times I)}\to 0$（$N\to\infty$）。对每个固定的 $N$，

    $$
    (T_{K_N}f)(x)=\sum_{j,k=1}^N c_{jk}\langle e_k,f\rangle_{L^2(I)}\,e_j(x)
    $$

    的值域落在 $\operatorname{Span}\{e_1,\ldots,e_N\}$ 内，是**有限秩算子**（对应有限秩形式 $\omega_{K_N}$）！再对差核 $K-K_N$ 应用第一步的范数估计：

    $$
    \|\omega_K-\omega_{K_N}\|=\|T_K-T_{K_N}\|\le \|K-K_N\|_{L^2(I\times I)}\longrightarrow 0\quad(N\to\infty).
    $$

    有限秩形式全连续，全连续形式对算子范数极限封闭（定理 8.2.6），故 $\omega_K$ 全连续（$T_K$ 紧）！

## 2. 紧自伴算子谱分解、紧算子判别与波浪线题 8.1、8.4（§8.3–8.4） { #topic-8-3-1 }

<span id="topic-8-4-1"></span>

### 2.1 紧算子的定义、Hilbert 空间三等价与伴随双向紧性

!!! definition "定义：一般赋范空间间的紧算子与 Hilbert 空间全连续映射（定义 8.4.1, 定义 8.4.4）"

    1. **紧算子（Banach / 赋范空间通用定义）**：设 $V,W$ 为赋范空间。线性映射 $T:V\to W$ 称为**紧算子（compact operator）**，若闭单位球像 $T(\overline B_V(0,1))$ 在 $W$ 的范数拓扑下**相对紧**（即闭包 $\overline{T(\overline B_V(0,1))}$ 紧；在度量空间 $W$ 中等价于：**$V$ 中任意有界序列 $(v_n)$ 的像序列 $(Tv_n)$ 在 $W$ 中都有范数收敛子列**）。相对紧集必有界，故紧算子自动是有界线性算子（$T\in\mathcal L(V,W)$）。
    2. **全连续算子（Hilbert 空间）**：对 Hilbert 空间 $H,K$，线性映射 $T:H\to K$ 称为**全连续的**，若限制映射 $T|_{B_H}:(B_H,\text{weak})\to(K,\|\cdot\|)$ 连续（即对 $B_H$ 中任意弱收敛网 $\xi_\alpha\rightharpoonup\xi$，均有 $\|T\xi_\alpha-T\xi\|\to 0$；对可分约化后等价于把任意有界弱收敛**序列**映为范数收敛序列）。

!!! theorem "定理：Hilbert 空间紧算子的三条等价刻画、范数闭性与伴随双向紧性（§8.4.3–8.4.17）"

    1. **Hilbert 空间三等价（命题 8.4.3, 定理 8.4.7）**：对线性映射 $T:H\to K$（$H,K$ 为 Hilbert 空间），以下三条等价：

       $$
       T\text{ 是紧算子}\quad\Longleftrightarrow\quad T\text{ 全连续（球上弱收敛变范数收敛）}\quad\Longleftrightarrow\quad \omega_T(\eta,\xi)=\langle\eta,T\xi\rangle\text{ 是全连续形式}!
       $$

       特别地，若 $(e_n)$ 是 $H$ 中任意标准正交序列（因 Bessel 不等式必有 $e_n\rightharpoonup 0$），**紧算子 $T$ 必满足 $\|Te_n\|\to 0$**！
    2. **一般赋范空间的有限秩与范数闭性（定理 8.4.13, 定理 8.4.15）**：赋范空间之间的任意有界有限秩算子（$\dim\operatorname{Ran}T<\infty$）都是紧算子；当**靶空间 $W$ 完备**时，$\mathcal L(V,W)$ 中紧算子子空间在算子范数下是**闭子空间**（紧算子列的算子范数极限仍紧；特别地，可由有限秩算子按算子范数逼近的算子必紧，而在 Hilbert 空间靶下紧算子也必可由有限秩算子范数逼近：$P_M T\to T$）。
    3. **伴随算子的双向紧性（推论 8.4.8 完整双向版）**：对 Hilbert 空间之间的 $T\in\mathcal L(H,K)$，

       $$
       T\text{ 是紧算子}\quad\Longleftrightarrow\quad T^*\text{ 是紧算子}!
       $$

??? proof "证明"

    **(1)**

    - *$T$ 全连续 $\iff\omega_T$ 全连续*：若 $T$ 全连续，当球内 $\eta_\alpha\rightharpoonup\eta,\ \xi_\alpha\rightharpoonup\xi$ 时，$|\langle\eta_\alpha,T\xi_\alpha\rangle-\langle\eta,T\xi\rangle|\le\|\eta_\alpha\|\|T\xi_\alpha-T\xi\|+|\langle\eta_\alpha-\eta,T\xi\rangle|\to 0$。**反向正是引理 8.2.11 的用武之地**：设 $\omega_T$ 全连续（特别地 $\|T\|=\|\omega_T\|<\infty$，不妨缩放设 $\|T\|\le 1$），任给 $B_H$ 中弱收敛网 $\xi_\alpha\rightharpoonup\xi$，令 $\phi_\alpha:=T\xi_\alpha\in B_K,\ \phi:=T\xi\in B_K$；对 $B_K$ 中**任意**同指标弱收敛测试网 $\eta_\alpha\rightharpoonup\eta$，由 $\omega_T$ 联合弱连续有 $\langle\phi_\alpha,\eta_\alpha\rangle=\overline{\omega_T(\eta_\alpha,\xi_\alpha)}\to\overline{\omega_T(\eta,\xi)}=\langle\phi,\eta\rangle$，直接套用**引理 8.2.11** 立得 $\|T\xi_\alpha-T\xi\|=\|\phi_\alpha-\phi\|\to 0$！
    - *$T$ 全连续 $\iff T$ 紧*：全连续映射将弱紧集 $B_H$ 连续映成 $(K,\|\cdot\|)$ 中的**紧集** $T(B_H)$，自然相对紧。反之设 $T$ 紧，若存在球内 $\xi_\alpha\rightharpoonup\xi$ 使 $\|T\xi_\alpha-T\xi\|\nrightarrow 0$，可抽子网使 $\|T\xi_{\alpha_\beta}-T\xi\|\ge\varepsilon_0>0$，再由紧性从该子网抽范数收敛子网 $T\xi_{\alpha_{\beta_\gamma}}\to\psi$；但有界算子弱到弱连续（$\langle w,T\xi_{\alpha_{\beta_\gamma}}\rangle=\langle T^*w,\xi_{\alpha_{\beta_\gamma}}\rangle\to\langle T^*w,\xi\rangle=\langle w,T\xi\rangle$），弱极限唯一迫使 $\psi=T\xi$，与距离 $\ge\varepsilon_0$ 矛盾！

    **(2)** 有限秩算子将单位球映入有限维空间 $\operatorname{Ran}T$ 的有界集，由有限维 Heine–Borel 定理相对紧。设靶空间 $W$ 完备，紧算子列 $\|T_n-T\|\to 0$：任给 $\varepsilon>0$，取 $n$ 使 $\|T_n-T\|<\varepsilon/3$，因 $T_n(B_V)$ 全有界，取其有限 $(\varepsilon/3)$-网 $\{T_n v_1,\ldots,T_n v_m\}$；则对任意 $v\in B_V$，选 $\|T_n v-T_n v_j\|<\varepsilon/3$，有 $\|Tv-Tv_j\|\le\|(T-T_n)v\|+\|T_n v-T_n v_j\|+\|(T_n-T)v_j\|<\varepsilon$，故 $T(B_V)$ 全有界，在完备度量空间 $W$ 中全有界即相对紧！
    （Hilbert 靶下反之：紧算子 $T(B_H)$ 有有限 $\varepsilon$-网，令 $P_M$ 投影到该有限网张成的有限维子空间 $M$，则对一切 $v\in B_H$ 有 $\|(T-P_M T)v\|=\operatorname{dist}(Tv,M)<\varepsilon$，故有限秩算子 $P_M T$ 范数逼近 $T$。）

    **(3) 伴随双向紧性**：

    - $\Rightarrow$：若 $T$ 紧，由 (1) 知 $\omega_T$ 全连续，由命题 8.2.3 知伴随形式 $\omega_{T^*}=\omega_T^*$ 全连续，再由 (1) 知 $T^*$ 紧！
    - $\Leftarrow$：若 $T^*$ 紧，将刚证的正向结论用于 $T^*$，知 $(T^*)^*$ 紧；而在 Hilbert 空间中 **$(T^*)^*=T$**，故 $T$ 紧！

### 2.2 紧自伴算子的 Hilbert–Schmidt 谱分解（§8.3）

!!! theorem "定理：紧自伴算子的谱分解定理（定理 8.3.1）"

    设 $H$ 是 Hilbert 空间，$T\in\mathcal L(H)$。则 **$T$ 紧且自伴**，当且仅当存在 $H$ 的一组标准正交基 $\{e_n\}_{n\in\mathcal J}\cup\{f_\beta\}_{\beta\in\mathcal B}$（其中非零特征指标集 $\mathcal J$ **至多可数**：有限或 $\mathcal J=\mathbb Z_+$），以及非零实特征值列 $(\lambda_n)_{n\in\mathcal J}\subset\mathbb R\setminus\{0\}$，满足：

    1. $Te_n=\lambda_n e_n$（$n\in\mathcal J$），$Tf_\beta=0$（$\beta\in\mathcal B$，即 $\{f_\beta\}$ 是 $\ker T$ 的标准正交基，$\ker T$ 允许无限维）；
    2. 每个非零特征值的几何重数有限；若 $\mathcal J=\mathbb Z_+$ 无限，则必有 **$\lim_{n\to\infty}\lambda_n=0$**；
    3. 对一切 $\xi\in H$，算子展开式按算子范数（当 $\mathcal J$ 无限时部分和 $\sum_{n=1}^N\lambda_n\langle e_n,\cdot\rangle e_n\xrightarrow{\text{Norm}}T$）收敛：

       $$
       T\xi=\sum_{n\in\mathcal J}\lambda_n\langle e_n,\xi\rangle\,e_n.
       $$

??? proof "证明（弱紧单位球极值法 + 递归正交约化）"

    **$\Leftarrow$**：有限和 $T_N=\sum_{n=1}^N\lambda_n\langle e_n,\cdot\rangle e_n$ 自伴且有限秩（紧），而 $\|T-T_N\|=\sup_{n>N}|\lambda_n|\to 0$，由范数闭性知 $T$ 紧且自伴。

    **$\Rightarrow$**：若 $T=0$ 取 $\mathcal J=\varnothing$ 及 $H$ 的任意正交基即可。设 $T\ne 0$，因 $T$ 自伴，$\|T\|=\sup_{\|\xi\|\le 1}|\langle\xi,T\xi\rangle|>0$。全连续实函数 $\xi\mapsto|\langle\xi,T\xi\rangle|$ 在弱紧集 $B_H$ 上达到最大值 $\|T\|$于某点 $e_1\in B_H$；由 $|\langle e_1,Te_1\rangle|=\|T\|>0$ 配合 $|\langle e_1,Te_1\rangle|\le\|T\|\|e_1\|^2$ 迫使 $\|e_1\|=1$！记 $\lambda_1:=\langle e_1,Te_1\rangle\in\{\pm\|T\|\}$：

    - 若 $\lambda_1=\|T\|>0$，则算子 $\lambda_1 I-T$ 是**正算子**（对一切 $\eta$，$\langle\eta,(\lambda_1 I-T)\eta\rangle=\|T\|\|\eta\|^2-\langle\eta,T\eta\rangle\ge 0$），且在 $e_1$ 处二次型 $\langle e_1,(\lambda_1 I-T)e_1\rangle=0$！由第三章正形式零空间刻画（推论 3.1.10），$e_1$ 与一切向量关于该正形式正交，即 $\langle\psi,(\lambda_1 I-T)e_1\rangle=0$（$\forall\psi$），故 **$Te_1=\lambda_1 e_1$**！（若 $\lambda_1=-\|T\|<0$，对 $T-\lambda_1 I\ge 0$ 完全同理。）

    由于 $T$ 自伴，正交补 $H_1:=\{e_1\}^\perp$ 对 $T$ 不变，$T|_{H_1}$ 仍紧自伴。递归在正交补上重复上述极值步骤：若有限步后在 $H_m$ 上 $T|_{H_m}=0$ 则终止；否则得到无穷标准正交特征向量列 $(e_n)_{n=1}^\infty$，满足 $|\lambda_1|\ge|\lambda_2|\ge\cdots>0$ 且在 $H_n=\{e_1,\ldots,e_n\}^\perp$ 上 $\|T|_{H_n}\|=|\lambda_{n+1}|$。
    因为 $(e_n)_{n=1}^\infty$ 标准正交，必有 $e_n\rightharpoonup 0$；由 $T$ 全连续得 **$|\lambda_n|=\|Te_n\|\to 0$**！于是对任意 $\xi\in(\operatorname{Span}\{e_n:n\ge 1\})^\perp=\bigcap_{n\ge 1}H_n$，有 $\|T\xi\|\le\|T|_{H_n}\|\|\xi\|=|\lambda_{n+1}|\|\xi\|\to 0\implies T\xi=0$，即正交补恰为 $\ker T$，在 $\ker T$ 中补上一组正交基 $\{f_\beta\}$ 即得全空间正交基与范数展开！

### 2.3 波浪线核心题：Problem 8.1、Problem 8.4 与 2026S 紧性真题

!!! problem "定理与习题 1（波浪线必考，讲义 Problem 8.1）：紧算子的双边理想性质"

    1. 设 $U,V,W,X$ 为赋范空间，$T:V\to W$ 为紧算子，$A\in\mathcal L(W,X)$ 与 $B\in\mathcal L(U,V)$ 为有界线性算子。证明复合算子 $ATB:U\to X$ 是紧算子。
    2. 设 $U,V,W,X$ 均为 Hilbert 空间。仅利用“球上弱收敛变范数收敛（全连续性）”直接证明 $ATB$ 全连续。

??? proof "证明"

    **(1) 度量空间有界序列抽子列证法（通用且最直接）**：
    任取 $U$ 中的有界序列 $(u_n)$（设 $\|u_n\|_U\le M$）。因 $B$ 有界，$\|Bu_n\|_V\le\|B\|M$，故 $(Bu_n)$ 是 $V$ 中的有界序列。因 $T:V\to W$ 是紧算子，序列 $(T(Bu_n))$ 在 $W$ 中存在范数收敛子列：$TBu_{n_k}\to w\in W$（$k\to\infty$）。再因 $A:W\to X$ 有界（连续），作用 $A$ 保持范数收敛：$ATBu_{n_k}=A(TBu_{n_k})\to Aw\in X$！故 $(ATBu_n)$ 有收敛子列，$ATB$ 紧。（网证法同理：$B(B_U)$ 有界 $\implies T(B(B_U))$ 相对紧，连续映射 $A$ 将紧集 $\overline{T(B(B_U))}$ 映为紧集，其包含 $ATB(B_U)$，故闭包紧。）

    **(2) Hilbert 空间全连续证法**：
    不妨设 $A\ne 0,\ B\ne 0$。任取闭单位球 $B_U$ 中的弱收敛网 $u_\alpha\rightharpoonup u\in B_U$：

    - 首先，有界算子 $B:U\to V$ 是**弱到弱连续**的（命题 8.4.2：对一切 $v\in V$，$\langle v,Bu_\alpha\rangle_V=\langle B^*v,u_\alpha\rangle_U\to\langle B^*v,u\rangle_U=\langle v,Bu\rangle_V$），故 $\frac{1}{\|B\|}Bu_\alpha\rightharpoonup\frac{1}{\|B\|}Bu$ 是在闭单位球 $B_V$ 内弱收敛的网！
    - 其次，因 $T:V\to W$ 全连续，它把 $B_V$ 上的弱收敛变成 $W$ 上的**范数收敛**：$\big\|T(\tfrac{1}{\|B\|}Bu_\alpha)-T(\tfrac{1}{\|B\|}Bu)\big\|_W\to 0$，乘回常数 $\|B\|$ 即 $\|TBu_\alpha-TBu\|_W\to 0$；
    - 最后，有界算子 $A:W\to X$ 范数连续：$\|ATBu_\alpha-ATBu\|_X\le\|A\|\,\|TBu_\alpha-TBu\|_W\to 0$！故 $ATB$ 全连续。

!!! problem "定理与习题 2（波浪线必考，讲义 Problem 8.4）：紧空间上连续核积分算子 $C(Y)\to C(X)$ 的紧性"

    设 $X,Y$ 是**紧 Hausdorff 空间**，$\nu$ 是 $Y$ 上的有限正（或复）Borel 测度，$K\in C(X\times Y)$ 是乘积空间上的连续核（$C(X),C(Y)$ 均配一致范数 $\|\cdot\|_\infty$）。定义线性映射

    $$
    (Tf)(x):=\int_Y K(x,y)f(y)\,\mathrm{d}\nu(y)\qquad(f\in C(Y),\ x\in X).
    $$

    证明：对每个 $f\in C(Y)$ 确实有 $Tf\in C(X)$，且 $T:C(Y)\to C(X)$ 是**紧算子**（请掌握讲义提示的两种独立证法：Stone–Weierstrass 有限秩逼近法与 Arzelà–Ascoli 法！）。

??? proof "完整解答（两种经典证法，考场任选其一或互验）"

    *(注：原题印刷误写积分下标 $\int_X$，被积变量 $y\in Y$ 关于 $Y$ 上的测度 $\nu$ 积分应为 $\int_Y K(x,y)f(y)\,\mathrm{d}\nu(y)$。)*

    **方法一：Stone–Weierstrass 分离变量有限秩逼近法（最短、最不容易漏拓扑细节！）**

    在紧 Hausdorff 空间 $X\times Y$ 上，考察由分离变量连续函数张成的子集

    $$
    \mathcal A:=\operatorname{Span}\big\{g(x)h(y):g\in C(X),\ h\in C(Y)\big\}\subset C(X\times Y).
    $$

    容易核对 $\mathcal A$ 是 $C(X\times Y)$ 的含幺星子代数（含常数 $1(x)1(y)=1$，乘法 $(g_1h_1)(g_2h_2)=(g_1g_2)(h_1h_2)\in\mathcal A$，复共轭 $\overline{gh}=\overline g\,\overline h\in\mathcal A$），且**分离 $X\times Y$ 的点**：若 $(x_1,y_1)\ne(x_2,y_2)$，当 $x_1\ne x_2$ 时由紧 Hausdorff 空间 Urysohn 引理取 $g\in C(X)$ 使 $g(x_1)\ne g(x_2)$，配 $h\equiv 1$ 即可分离；$y_1\ne y_2$ 同理。
    由第一章 **Stone–Weierstrass 定理**，$\mathcal A$ 在 $(C(X\times Y),\|\cdot\|_\infty)$ 中**一致稠密**！
    于是存在序列 $K_n(x,y)=\sum_{j=1}^{m_n}g_{n,j}(x)h_{n,j}(y)\in\mathcal A$，使 $\|K-K_n\|_{C(X\times Y)}\to 0$（$n\to\infty$）。

    1. **先顺带证出 $Tf\in C(X)$**：对每个 $K_n$，$(T_{K_n}f)(x)=\sum_{j=1}^{m_n}\big(\int_Y h_{n,j}(y)f(y)\,\mathrm{d}\nu(y)\big)g_{n,j}(x)\in\operatorname{Span}\{g_{n,1},\ldots,g_{n,m_n}\}\subset C(X)$！而且对任意 $x\in X$，

       $$
       \big|(Tf)(x)-(T_{K_n}f)(x)\big|\le\int_Y|K(x,y)-K_n(x,y)|\,|f(y)|\,\mathrm{d}|\nu|(y)\le \|K-K_n\|_\infty\,|\nu|(Y)\,\|f\|_\infty.
       $$

       这说明连续函数列 $T_{K_n}f\in C(X)$ 在 $X$ 上**一致收敛**于 $Tf$，故 $Tf\in C(X)$！
    2. **同时证出 $T$ 是紧算子**：上面最后一行的估计对 $\|f\|_\infty\le 1$ 取上确界，正是算子范数收敛

       $$
       \|T-T_{K_n}\|_{\mathcal L(C(Y),C(X))}\le |\nu|(Y)\,\|K-K_n\|_{C(X\times Y)}\longrightarrow 0\quad(n\to\infty)!
       $$

       每个 $T_{K_n}:C(Y)\to C(X)$ 有界且值域包含在有限维空间 $\operatorname{Span}\{g_{n,1},\ldots,g_{n,m_n}\}$ 中，是**有限秩算子**（从而紧，定理 8.4.13）；靶空间 $(C(X),\|\cdot\|_\infty)$ 是完备的 Banach 空间，由紧算子的算子范数闭性（定理 8.4.15），$T$ 是紧算子！

    ---

    **方法二：Arzelà–Ascoli 等度连续法**

    1. **紧空间管状引理给出关于 $x$ 的一致等度连续性**：任给 $\varepsilon>0$，对固定 $x_0\in X$ 和每个 $y\in Y$，由 $K$ 在 $(x_0,y)$ 处连续，存在开邻域 $U_y\times V_y\ni(x_0,y)$ 使 $(x,y')\in U_y\times V_y$ 时 $|K(x,y')-K(x_0,y)|<\varepsilon/(2|\nu|(Y)+1)$。固定 $x_0$，紧空间 $Y$ 被 $\{V_y\}_{y\in Y}$ 覆盖，抽出有限子覆盖 $V_{y_1},\ldots,V_{y_r}$，令 $x_0$ 的开邻域 $U(x_0):=\bigcap_{i=1}^r U_{y_i}$。则对**一切 $x\in U(x_0)$ 和一切 $y\in Y$**（设 $y\in V_{y_i}$），三角不等式给出

       $$
       |K(x,y)-K(x_0,y)|\le|K(x,y)-K(x_0,y_i)|+|K(x_0,y_i)-K(x_0,y)|<\frac{\varepsilon}{|\nu|(Y)+1}!
       $$

    2. **良定义与等度连续**：对闭单位球 $\mathcal F=\{f\in C(Y):\|f\|_\infty\le 1\}$ 中**任意** $f$ 及一切 $x\in U(x_0)$，

       $$
       |(Tf)(x)-(Tf)(x_0)|\le\int_Y|K(x,y)-K(x_0,y)|\,|f(y)|\,\mathrm{d}|\nu|(y)<\varepsilon.
       $$

       这既对单个 $f$ 证明了 $Tf\in C(X)$，更因邻域 $U(x_0)$ 与 $f\in\mathcal F$ 无关而证明了单位球像族 $T(\mathcal F)\subset C(X)$ **在每点 $x_0\in X$ 处等度连续**！
    3. **一致有界**：对一切 $f\in\mathcal F$，$\|Tf\|_\infty\le\|K\|_\infty|\nu|(Y)<\infty$。由第一章紧 Hausdorff 空间上的 **Arzelà–Ascoli 定理（定理 1.4.37）**，$T(\mathcal F)$ 在 $C(X)$ 中相对紧，故 $T$ 是紧算子。

!!! problem "习题 3（2026 春季期末真题 T3 与 T2(5)）：$T^2$ 紧能否推出 $T$ 紧？"

    设 $H$ 是无穷维可分 Hilbert 空间，$T\in\mathcal L(H)$。

    1. 若已知 $T^2$ 是紧算子，$T$ 是否必然是紧算子？证明或举出反例。
    2. 若已知 $T^2$ 是紧算子**且 $T^*=T$（自伴）**，$T$ 是否必然是紧算子？给出证明。
    3. 回到第六章 §6 习题 1（2026S T2(5)）：$R(\xi,a)=\big(0,\,(-\frac{n^2+n}{1+2n^2}a_n)_{n\ge 1}\big)$ 是否为紧算子？

??? proof "解"

    **(1) 不一定！反例（幂零无穷秩分块移位算子）**：
    因 $H$ 无穷维可分，将其正交直和拆为两个无穷维闭子空间 $H\simeq\mathcal K\oplus\mathcal K$（例如奇偶指标拆 $\ell^2$）。定义有界算子

    $$
    T:\mathcal K\oplus\mathcal K\longrightarrow\mathcal K\oplus\mathcal K,\qquad T(x,y):=(y,0).
    $$

    则 $T^2(x,y)=T(y,0)=(0,0)$，即 **$T^2=0$ 是零算子（有限秩，显然紧）**！但在第二分量 $\mathcal K$ 中取无穷标准正交列 $(e_n)_{n=1}^\infty$，单位向量列 $(0,e_n)\rightharpoonup 0$，其像却是 $\|T(0,e_n)\|=\|(e_n,0)\|=\|e_n\|=1\nrightarrow 0$（像序列两两距离 $\sqrt 2$，无收敛子列），故 **$T$ 不是紧算子**！

    **(2) 当 $T=T^*$ 自伴时，必然紧！（一行全连续证明）**：
    要证 $T$ 紧，按定理 8.4.7 只需证 $T$ 全连续：任取闭单位球 $B_H$ 中的弱收敛网（或可分空间上的有界弱收敛序列）$x_\alpha\rightharpoonup x$，令 $y_\alpha:=x_\alpha-x$，则 $\|y_\alpha\|\le 2$ 且 $y_\alpha\rightharpoonup 0$。因 $T^2$ 是紧算子（全连续），必有 **$\|T^2 y_\alpha\|\to 0$**！利用 $T^*=T$ 与 Cauchy–Schwarz 不等式：

    $$
    \|T x_\alpha-T x\|^2=\|T y_\alpha\|^2=\langle y_\alpha,T^*T y_\alpha\rangle=\langle y_\alpha,T^2 y_\alpha\rangle\le \|y_\alpha\|\,\|T^2 y_\alpha\|\le 2\|T^2 y_\alpha\|\longrightarrow 0!
    $$

    故 $\|Tx_\alpha-Tx\|\to 0$，$T$ 全连续，从而 $T$ 是紧算子！（注：对正规算子 $T^*T=TT^*$ 亦可用紧谱或极分解证明；对自伴算子上面这一行内积恒等式最简捷。）

    **(3) 2026S T2(5) 判定 $R$ 非紧**：
    在 $\mathcal H=L^2(\mathbb R_+,m)\oplus\ell^2(\mathbb Z_+)$ 中取离散分量的标准正交序列 $u_n:=(0,e_n)$（$n\in\mathbb Z_+$），则 $u_n\rightharpoonup 0$。然而

    $$
    \|R u_n\|=\left|-\frac{n^2+n}{1+2n^2}\right|\,\|e_n\|=\frac{n^2+n}{1+2n^2}\longrightarrow\frac12\ne 0\qquad(n\to\infty)!
    $$

    紧算子必须将弱收敛于 $0$ 的序列映为范数收敛于 $0$ 的序列（或直看像序列 $(Ru_n)$ 两两正交且范数趋于 $1/2$，$\|Ru_n-Ru_m\|^2=\|Ru_n\|^2+\|Ru_m\|^2\to\frac12>0$，无收敛子列），故 **$R$ 不是紧算子**。

## 3. 非零近似特征值、紧三角矩阵与不变子空间链（§8.5–8.6） { #topic-8-5-3 }

<span id="topic-8-6-3"></span>

从本节起进入**一般赋范/Banach 空间 $V$ 上非自伴紧算子**的谱理论。考纲对 §8.5 只要求掌握下面这一个定理及其证明：

!!! theorem "定理：紧算子的非零近似特征值必为特征值（定理 8.5.4，考纲必会定理与证明！）"

    设 $V$ 是赋范空间（**甚至无需假设 $V$ 完备**），$T\in\mathcal L(V)$ 是紧算子，$\lambda\in\mathbb F\setminus\{0\}$（**$\lambda\ne 0$ 必不可少**）。则 $\lambda$ 是 $T$ 的**近似特征值**（即存在单位向量列 $\|v_n\|=1$ 使 $\|(T-\lambda I)v_n\|\to 0$），**当且仅当** $\lambda$ 是 $T$ 的**特征值**（存在非零向量 $v\in V$ 使 $Tv=\lambda v$）。

    **直接推论（单射推正下界）**：若 $\lambda\ne 0$ 且 $T-\lambda I$ **单射**（$\ker(T-\lambda I)=\{0\}$），则必存在常数 $c>0$ 使对一切 $v\in V$ 有 **$\|(T-\lambda I)v\|\ge c\|v\|$**（当 $V$ 完备时，结合第三章下界判据立得 $\operatorname{Ran}(T-\lambda I)$ 是闭子空间）！

??? proof "证明（考纲必会，三行代数反解原序列！）"

    特征值取常值单位特征向量列显然是近似特征值。

    **反证近似特征值 $\Rightarrow$ 特征值**：设存在单位向量序列 $(v_n)\subset V$（$\|v_n\|=1$）满足 $r_n:=(T-\lambda I)v_n\to 0$（$n\to\infty$）。

    1. 因 $(v_n)$ 有界且 $T$ 是紧算子，可抽取子列 $(v_{n_k})$ 使像列在 $V$ 中范数收敛：**$Tv_{n_k}\longrightarrow w\in V$**（$k\to\infty$）。
    2. **利用 $\lambda\ne 0$ 反解输入子列 $v_{n_k}$**：

       $$
       v_{n_k}=\frac{1}{\lambda}\big(Tv_{n_k}-(T-\lambda I)v_{n_k}\big)=\frac{1}{\lambda}(Tv_{n_k}-r_{n_k})\longrightarrow \frac{1}{\lambda}(w-0)=:v\in V!
       $$

    3. 因 $\|v_{n_k}\|=1$，范数连续给出 $\|v\|=1$（特别地 **$v\ne 0$**！）；再由有界算子 $T$ 连续，对 $Tv_{n_k}$ 取极限得 $Tv=\lim_k Tv_{n_k}=w=\lambda v$，故 $\lambda$ 是 $T$ 的特征值！

    *(推论证明)*：若不存在正下界 $c>0$，则对每个 $n$ 存在单位向量 $\|v_n\|=1$ 使 $\|(T-\lambda I)v_n\|<1/n\to 0$，即 $\lambda$ 是非零近似特征值，由刚证结论知 $\lambda$ 是特征值，与 $\ker(T-\lambda I)=\{0\}$ 矛盾！（注：当 $\lambda=0$ 时反解除以 $\lambda$ 失效，例如 $\ell^2$ 上紧算子 $Te_n=e_n/n$ 以 $0$ 为近似特征值却单射。）

在证明一般 Banach 空间上的 Fredholm 择一定理前，讲义 §8.6 先观察了一个非常直观的矩阵原型：**$\ell^2(\mathbb Z_+)$ 上的紧上三角（或下三角）矩阵算子 $T$，其对角元必然趋于零（$a_{nn}\to 0$）**！

- 为什么？在标准基 $(e_n)$ 下，若 $T$ 上三角（$Te_n=\sum_{k=1}^n a_{kn}e_k$），记前 $n$ 个基张成的有限维不变子空间为 $V_n=\operatorname{Span}\{e_1,\ldots,e_n\}$，则严格递增链 $V_0=\{0\}\subsetneq V_1\subsetneq V_2\subsetneq\cdots$ 满足 **$(T-a_{nn}I)V_n\subseteq V_{n-1}$**！在 Hilbert 空间中，$e_n\in V_n\perp V_{n-1}$ 标准正交弱趋于 $0$，紧性使 $\|Te_n\|\to 0$，而 $Te_n-a_{nn}e_n\in V_{n-1}\perp e_n$ 由勾股定理给出 $|a_{nn}|\le\|Te_n\|\to 0$（例 8.6.1；下三角矩阵取伴随化为上三角或看递减尾空间链 $W_n=\overline{\operatorname{Span}}\{e_k:k\ge n\}$ 满足 $(T-a_{nn}I)W_n\subseteq W_{n+1}$，同样得 $a_{nn}\to 0$，例 8.6.2）。

在没有内积的一般赋范空间 $V$ 中，不能取精确正交向量 $e_n\perp V_{n-1}$；**Riesz 引理**提供的“近似正交向量”完美替代了正交基：

!!! theorem "定理：Riesz 引理与紧算子的递增/递减闭子空间链定理（§8.6.3–8.6.10）"

    1. **Riesz 引理（定理 8.6.5）**：设 $U\subsetneq V$ 是赋范空间 $V$ 的**真闭线性子空间**。对任意 $0<\varepsilon<1$（常用 $\varepsilon=1/2$），存在单位向量 $e\in V$（$\|e\|=1$；若指定 $\psi\notin U$ 还可选在陪集张成 $\operatorname{Span}(\{\psi\}\cup U)$ 内），使得

       $$
       \operatorname{dist}(e,U):=\inf_{u\in U}\|e-u\|\ge 1-\varepsilon\qquad\Big(\text{取 }\varepsilon=\tfrac12\text{ 时 }\operatorname{dist}(e,U)\ge\tfrac12\Big).
       $$

    2. **严格递增闭链定理（定理 8.6.3）**：设 $T\in\mathcal L(V)$ 是紧算子，闭线性子空间列**严格递增** $V_0\subsetneq V_1\subsetneq V_2\subsetneq\cdots$，标量列 $(\lambda_n)_{n\ge 1}$ 满足 **$(T-\lambda_n I)V_n\subseteq V_{n-1}$**（$\forall n\ge 1$），则必有 **$\lim_{n\to\infty}\lambda_n=0$**！
    3. **严格递减闭链定理（定理 8.6.7）**：设 $T\in\mathcal L(V)$ 是紧算子，闭线性子空间列**严格递减** $W_1\supsetneq W_2\supsetneq W_3\supsetneq\cdots$，标量列 $(\lambda_n)_{n\ge 1}$ 满足 **$(T-\lambda_n I)W_n\subseteq W_{n+1}$**（$\forall n\ge 1$），则必有 **$\lim_{n\to\infty}\lambda_n=0$**！
    4. **常非零参数下闭链必在有限步稳定（推论 8.6.9–8.6.10）**：特别地，若固定常数 **$\lambda\ne 0$**，满足 $(T-\lambda I)V_n\subseteq V_{n-1}$ 的递增闭子空间链 $V_0\subseteq V_1\subseteq\cdots$，以及满足 $(T-\lambda I)W_n\subseteq W_{n+1}$ 的递减闭子空间链 $W_1\supseteq W_2\supseteq\cdots$，**都不可能无限次严格跳跃，必须在某有限指标 $N$ 后恒等稳定**！

??? proof "证明（考纲经典技巧）"

    **(1) Riesz 引理**：任取 $\psi\in V\setminus U$。因 $U$ 是**闭集**且 $\psi\notin U$，距离 $d:=\operatorname{dist}(\psi,U)>0$。因 $\frac{d}{1-\varepsilon}>d=\inf_{u\in U}\|\psi-u\|$，按集合下确界定义存在 $u_0\in U$ 使 $0<\|\psi-u_0\|\le\frac{d}{1-\varepsilon}$。令单位向量 $e:=\frac{\psi-u_0}{\|\psi-u_0\|}$：对一切 $u\in U$，因 $u_0+\|\psi-u_0\|u\in U$，有

    $$
    \|e-u\|=\frac{\|\psi-(u_0+\|\psi-u_0\|u)\|}{\|\psi-u_0\|}\ge\frac{d}{d/(1-\varepsilon)}=1-\varepsilon!
    $$

    **(2) 严格递增链**：对每个 $n\ge 1$，因 $V_{n-1}\subsetneq V_n$ 是真闭子空间，应用 Riesz 引理（$\varepsilon=1/2$）选单位向量 $e_n\in V_n$（$\|e_n\|=1$）使 $\operatorname{dist}(e_n,V_{n-1})\ge 1/2$。对任意 **$m<n$**，重写像之差：

    $$
    Te_n-Te_m=\lambda_n e_n + \underbrace{(T-\lambda_n I)e_n}_{\in V_{n-1}} - \underbrace{\big((T-\lambda_m I)e_m+\lambda_m e_m\big)}_{\in V_{m-1}+V_m=V_m\subseteq V_{n-1}}.
    $$

    除首项 $\lambda_n e_n$ 外，后面两项因 $m\le n-1$ **全都落在 $V_{n-1}$ 中**！故当 $\lambda_n\ne 0$ 时提出 $|\lambda_n|$：

    $$
    \|Te_n-Te_m\|=|\lambda_n|\,\big\|e_n-\lambda_n^{-1}v_{n,m}\big\|\ge |\lambda_n|\,\operatorname{dist}(e_n,V_{n-1})\ge\frac{|\lambda_n|}{2}\qquad(\forall m<n)!
    $$

    倘若 $\lambda_n\nrightarrow 0$，则存在子列 $|\lambda_{n_k}|\ge\delta>0$，对一切 $j<k$ 有 $\|Te_{n_k}-Te_{n_j}\|\ge\delta/2>0$，导致有界序列 $(e_{n_k})$ 的像列没有任何 Cauchy 子列，与 $T$ 紧矛盾！

    **(3) 严格递减链**：对每个 $n\ge 1$，因 $W_{n+1}\subsetneq W_n$ 真闭，选 $\|e_n\|=1,\ e_n\in W_n$ 使 $\operatorname{dist}(e_n,W_{n+1})\ge 1/2$。这次对 **$n<m$**（注意下标大小反过来！），

    $$
    Te_n-Te_m=\lambda_n e_n + \underbrace{(T-\lambda_n I)e_n}_{\in W_{n+1}} - \underbrace{\big((T-\lambda_m I)e_m+\lambda_m e_m\big)}_{\in W_{m+1}+W_m=W_m\subseteq W_{n+1}},
    $$

    后两项因 $m\ge n+1$ **全都落在 $W_{n+1}$ 中**！同样得到 $\|Te_n-Te_m\|\ge|\lambda_n|/2$（$\forall n<m$），若 $\lambda_n\nrightarrow 0$ 则 $|\lambda_{n_k}|\ge\delta>0$ 使 $k<l$ 时 $\|Te_{n_k}-Te_{n_l}\|\ge\delta/2$，与 $T$ 紧矛盾！

    **(4)** 若常值 $\lambda_n\equiv\lambda\ne 0$ 的闭链出现无穷多次严格包含，抽出全体严格包含下标成子链仍满足同一条件，由 (2) 或 (3) 迫使 $\lambda=0$，矛盾！

## 4. Banach 空间上的 Fredholm 择一定理与谱结构（§8.7） { #topic-8-7-1 }

<span id="topic-8-10-1"></span>

把定理 8.5.4（单射推正下界，配合完备性保证各阶像闭）和 §3 的核链、像链有限步稳定拼在一起，立即证出 Banach 空间上的 **Fredholm 择一定理**！

!!! theorem "定理：Banach 空间上的 Fredholm 择一定理与紧算子谱定理（§8.7.2–8.7.8, Problem 8.8）"

    设 $V$ 是 **Banach 空间**（完备！），$T\in\mathcal L(V)$ 是**紧算子**，$\lambda\in\mathbb F\setminus\{0\}$（**$\lambda\ne 0$**）。令 $A:=T-\lambda I$。则：

    1. **Fredholm 二择一（定理 8.7.2）**：以下三条等价：

       $$
       T-\lambda I\text{ 单射（}\ker(T-\lambda I)=\{0\}\text{）}
       \ \Longleftrightarrow\ 
       T-\lambda I\text{ 双射且有界可逆（}\lambda\notin\sigma(T)\text{）}
       \ \Longleftrightarrow\ 
       T-\lambda I\text{ 满射（}\operatorname{Ran}(T-\lambda I)=V\text{）}!
       $$

       用线性方程 $(T-\lambda I)u=f$ 表述：要么齐次方程 $(T-\lambda I)u=0$ 只有零解，此时对**任意**右端 $f\in V$ 方程都有唯一解 $u=(T-\lambda I)^{-1}f$ 且解连续依赖 $f$；要么齐次方程有非零解（即 $\lambda$ 是特征值）。
    2. **核有限维与链稳定（命题 8.7.3, 命题 8.7.5）**：对每个 $n\in\mathbb Z_+$，广义特征子空间 $\ker(T-\lambda I)^n$ 都是**有限维闭子空间**，且递增核链在某有限阶 $n_0$ 后稳定：$\ker A^{n_0}=\ker A^{n_0+1}=\cdots$。（特别地，无穷维赋范空间的恒等算子 $I$ 不紧，即**赋范空间有限维 $\iff$ 闭单位球范数紧**，推论 8.7.6。）
    3. **值域永远闭（一般 Banach 空间不假定单射，Problem 8.8；Hilbert 空间正交可解条件）**：不论 $T-\lambda I$ 是否单射，**值域 $\operatorname{Ran}(T-\lambda I)$ 永远是 Banach 空间 $V$ 的闭线性子空间**！特别地，当 $V=H$ 是 Hilbert 空间时，由第三章核像正交与值域闭性立得精确可解充要条件：

       $$
       (T-\lambda I)u=f\text{ 有解}\quad\Longleftrightarrow\quad f\in\operatorname{Ran}(T-\lambda I)=\big(\ker(T^*-\overline\lambda I)\big)^\perp!
       $$

    4. **紧算子非零谱的离散结构（定理 8.7.2, 命题 8.7.8）**：$T$ 的**每一个非零谱点都是有限重特征值**；非零特征值在 $\mathbb F\setminus\{0\}$ 中没有任何聚点（对任意 $r>0$，$\{\mu\in\sigma(T):|\mu|\ge r\}$ 是有限集），因此 $\sigma(T)$ 至多可数，若有无穷多个不同特征值则必收敛于 $0$（当 $\dim V=\infty$ 时必有 $0\in\sigma(T)$）。

??? proof "完整证明（无须有限秩逼近，直通任意 Banach 空间！）"

    **先证 (2)（核链稳定与有限维）**：

    - *核链稳定*：闭子空间链 $K_n:=\ker A^n$（$n\ge 0$，$K_0=\{0\}$）递增，且满足 $(T-\lambda I)K_n=A(K_n)\subseteq K_{n-1}$。因 $\lambda\ne 0$，由 §3 推论 8.6.9，核链必在某步达到 $K_{n_0}=K_{n_0+1}$；此后若 $v\in K_{n_0+2}$，则 $Av\in K_{n_0+1}=K_{n_0}\implies v\in K_{n_0+1}=K_{n_0}$，归纳知自 $n_0$ 起恒定。
    - *核有限维*：在闭子空间 $K_1=\ker(T-\lambda I)$ 上，$T|_{K_1}=\lambda I_{K_1}$；因 $T$ 紧且 $\lambda\ne 0$，$K_1$ 的闭单位球 $\overline B_{K_1}=\lambda^{-1}T(\overline B_{K_1})$ 紧！倘若 $\dim K_1=\infty$，用 Riesz 引理递归选单位向量 $e_k\in K_1$ 使 $\operatorname{dist}(e_k,\operatorname{Span}\{e_1,\ldots,e_{k-1}\})\ge 1/2$，则 $\|e_k-e_j\|\ge 1/2$ 无收敛子列，矛盾，故 $\dim K_1<\infty$（这同时证了推论 8.7.6）。对高阶幂展开二项式 $A^n=(T-\lambda I)^n=T\widetilde B+(-\lambda)^n I$（其中 $\widetilde B\in\mathcal L(V)$），由 **Problem 8.1** 知 $T\widetilde B$ 仍是紧算子，且 $(-\lambda)^n\ne 0$，故 $\ker A^n=\ker\big(T\widetilde B-(-\lambda)^n(-1)^{n-1}I\big)$ 归结为 $n=1$ 的情形，同样有限维！

    **再证 (1)（Fredholm 三等价）**：可逆显然同时蕴含单射与满射。

    - **单射 $\Rightarrow$ 满射且有界可逆**：设 $\ker A=\{0\}$。
      1. 由**定理 8.5.4 的推论**，单射迫使存在正下界 $c>0$ 使 **$\|Av\|\ge c\|v\|$**（$\forall v\in V$）！
      2. **先证各阶像 $W_n:=A^n(V)$ 全是闭子空间**：因为**$V$ 是完备的 Banach 空间**，第三章的下界判据保证 $W_1=A(V)$ 是 $V$ 的闭子空间，从而 $W_1$ 自身也是完备的 Banach 空间；将 $A|_{W_1}$ 作用在完备空间 $W_1$ 上，仍满足同一下界 $\|Aw\|\ge c\|w\|$，归纳立知每一个 $W_n=A^n(V)$ 都是闭子空间！
      3. 递减闭子空间链 $V=W_0\supseteq W_1\supseteq W_2\supseteq\cdots$ 满足 $(T-\lambda I)W_n=A(W_n)=W_{n+1}$。因 $\lambda\ne 0$，由 §3 推论 8.6.10，像链必在某有限步稳定：**$A^m(V)=A^{m+1}(V)$**！
      4. 由 $A$ **单射**消去前 $m$ 次 $A$：任取 $v\in V$，$A^m v\in A^m(V)=A^{m+1}(V)$，故存在 $u\in V$ 使 $A^m v=A^{m+1}u=A^m(Au)$；因 $A$ 单射，$A^m$ 也单射，立得 **$v=Au\in\operatorname{Ran}A$**！故 $A$ 满射（$\operatorname{Ran}A=V$），再结合第一步的正下界 $\|Av\|\ge c\|v\|$，逆算子 $A^{-1}\in\mathcal L(V)$ 处处有界（$\|A^{-1}\|\le c^{-1}$）！
    - **满射 $\Rightarrow$ 单射**：设 $\operatorname{Ran}A=V$。倘若 $\ker A\ne\{0\}$，取 $0\ne v_1\in\ker A$；因 $A$ 满射，可递归选原像列 $Av_{k+1}=v_k$（$k=1,2,\ldots$）。归纳知 $A^{k}v_k=A^{k-1}v_{k-1}=\cdots=Av_1=0$ 而 $A^{k-1}v_k=v_1\ne 0$，这意味着 **$v_k\in\ker A^k\setminus\ker A^{k-1}$**，核链 $\ker A^k$ 无限严格递增，与 (2) 中已证的“核链有限步稳定”直接矛盾！故必有 $\ker A=\{0\}$。

    **证 (3)（一般情形下 $\operatorname{Ran}(T-\lambda I)$ 闭）**：
    记闭子空间 $N:=\ker A$，考察商 Banach 空间 $V/N$（配商范数 $\|[v]\|=\operatorname{dist}(v,N)$，因 $V$ 完备且 $N$ 闭，$V/N$ 完备：对绝对可和列 $\sum\|[w_k]\|<\infty$ 选代表 $\|w_k\|<\|[w_k]\|+2^{-k}$ 在 $V$ 中求和即可，引理 8.10.1）。诱导映射 $\widehat A:V/N\to V$，$\widehat A([v]):=Av$ 单射且有界，**其值域恰等于 $\operatorname{Ran}A$**。
    我断言 $\widehat A$ 有正下界 $\|\widehat A([v])\|\ge c\|[v]\|$：否则存在 $\|[v_n]\|=1$ 使 $\|Av_n\|\to 0$；按商范数定义选代表元 $v_n$ 使 $1\le\|v_n\|<2$（有界！）。因 $T$ 紧，抽子列使 $Tv_{n_k}\to w\in V$，再用 $\lambda\ne 0$ 反解 $v_{n_k}=\lambda^{-1}(Tv_{n_k}-Av_{n_k})\to\lambda^{-1}w=:v\in V$！由连续性得 $Av=\lim_k Av_{n_k}=0\implies v\in N$，从而 $\|[v_{n_k}]\|\le\|v_{n_k}-v\|\to 0$，与 $\|[v_{n_k}]\|=1$ 矛盾！既然完备空间 $V/N$ 上的有界算子 $\widehat A$ 有正下界，第三章下界判据立得 $\operatorname{Ran}A=\operatorname{Ran}\widehat A$ 在 $V$ 中闭！

    **证 (4)（非零谱无非零聚点）**：由 (1) 知非零谱点全是非零特征值。倘若存在互不相同的特征值列 $(\lambda_n)$ 满足 $|\lambda_n|\ge r>0$，取对应特征向量 $Tv_n=\lambda_n v_n$（$v_n\ne 0$）。不同特征值的特征向量必线性无关（引理 8.7.9：对 $\sum_{j=1}^n c_j v_j=0$ 作用 $T-\lambda_n I$ 归纳即得），故有限维闭子空间列 $V_n:=\operatorname{Span}\{v_1,\ldots,v_n\}$ **严格递增**，且因 $(T-\lambda_n I)v_n=0$、$(T-\lambda_n I)v_j=(\lambda_j-\lambda_n)v_j\in V_{n-1}$（$j<n$），满足 $(T-\lambda_n I)V_n\subseteq V_{n-1}$！由定理 8.6.3 迫使 $\lambda_n\to 0$，与 $|\lambda_n|\ge r>0$ 矛盾！

## 5. 重点习题与真题演练 { #section-5 }

!!! problem "习题 1（衔接第六章扩张与紧算子理想性，2025 秋季期末真题 T5）：有限亏指数下自伴扩张预解式之差为有限秩"

    设 $T$ 是 Hilbert 空间 $H$ 上具有**有限亏指数**（$n_+=n_-=d<\infty$）的对称算子，$A_1,A_2$ 是 $T$ 的任意两个自伴扩张。证明：对任意非实数 $z\in\mathbb C\setminus\mathbb R$（例如 $z=-i$），两个预解式之差

    $$
    (A_1+iI)^{-1}-(A_2+iI)^{-1}
    $$

    是秩不超过 $d$ 的**有限秩算子**（从而是紧算子）！由此说明：若 $T$ 有一个自伴扩张在 $z=-i$ 处的预解式是紧算子，则 $T$ 的**每一个**自伴扩张的预解式都是紧算子。

??? proof "解（完全只用第六章 §3 与本章 Problem 8.1 / 定理 8.4.13，无需免考的 §8.8！）"

    不妨以闭包 $\overline T$ 代替 $T$（$A_1,A_2$ 自伴必闭，故 $\overline T\subseteq A_1,\ \overline T\subseteq A_2$，且亏指数仍为 $n_+=n_-=d<\infty$）。
    在 $z=-i$ 处，因 $\overline T$ 闭对称，$M:=\operatorname{Ran}(\overline T+iI)$ 是 $H$ 的闭子空间，其正交补正是正亏空间 $N_+=\operatorname{Ran}(\overline T+iI)^\perp$，维数 **$\dim N_+=n_+=d<\infty$**！
    将 $H$ 正交分解为 $H=M\oplus N_+$：

    - 对任意 $y\in M=\operatorname{Ran}(\overline T+iI)$，存在 $x\in D(\overline T)$ 使 $y=(\overline T+iI)x$。因为 $\overline T\subseteq A_1$ 且 $\overline T\subseteq A_2$，同时有 $(A_1+iI)x=y$ 与 $(A_2+iI)x=y$，两端分别取预解式得 $(A_1+iI)^{-1}y=x=(A_2+iI)^{-1}y$！
    - 这说明有界算子 $F:=(A_1+iI)^{-1}-(A_2+iI)^{-1}\in\mathcal L(H)$ **在闭子空间 $M$ 上恒等于 $0$**！

    于是对任意 $\eta=\eta_M+\eta_{N_+}\in M\oplus N_+$，恒有 $F\eta=F(\eta_{N_+})\in F(N_+)$，即 $\operatorname{Ran}F=F(N_+)$。由于 $\dim N_+=d<\infty$，必有 $\dim\operatorname{Ran}F\le d<\infty$，即 **$F$ 是有界有限秩算子（从而是紧算子，定理 8.4.13）**！
    因此若 $(A_1+iI)^{-1}$ 是紧算子，则 $(A_2+iI)^{-1}=(A_1+iI)^{-1}-F$ 作为两个紧算子之差也是紧算子！（注：对任意其他预解点 $w\in\rho(A_2)$，预解恒等式 $R(w,A_2)=R(-i,A_2)\big[I+(-i-w)R(w,A_2)\big]$ 配合 **Problem 8.1** 紧算子右乘有界算子仍紧，立知 $A_2$ 在一切预解点处的预解式皆紧！）

!!! problem "习题 2：对角算子紧性的充要条件与非自伴 Fredholm 可解条件辨析"

    1. 在 $\ell^2(\mathbb Z_+)$ 上，对有界复数列 $(a_n)_{n\ge 1}$ 定义对角算子 $K(x_n)=(a_n x_n)$。证明：$K$ 是紧算子 $\iff \lim_{n\to\infty}a_n=0$。
    2. 在 $\mathbb C^2$ 上取 $K=\begin{pmatrix}1&1\\0&0\end{pmatrix}$。求方程 $(K-I)u=f$ 有解的充要条件，并对比 $\ker(K-I)$ 与 $\ker(K^*-I)$，检验可解条件正交于哪一个核。

??? proof "解"

    **(1)** $\Leftarrow$：若 $a_n\to 0$，前 $N$ 项截断有限秩算子 $K_N(x_n)=(a_1 x_1,\ldots,a_N x_N,0,\ldots)$ 满足 $\|K-K_N\|=\sup_{n>N}|a_n|\to 0$，由范数闭性知 $K$ 紧。$\Rightarrow$：若 $K$ 紧，因标准正交基 $e_n\rightharpoonup 0$，全连续性给出 $|a_n|=\|Ke_n\|\to 0$。

    **(2)** $K-I=\begin{pmatrix}0&1\\0&-1\end{pmatrix}$，值域由向量 $(1,-1)^T$ 一维张成，故 $(K-I)u=f=(f_1,f_2)^T$ 有解当且仅当 **$f_1+f_2=0$**。此时原算子核 $\ker(K-I)=\operatorname{Span}\{(1,0)^T\}$，而伴随矩阵 $K^*-I=\begin{pmatrix}0&0\\1&-1\end{pmatrix}$ 的核为 $\ker(K^*-I)=\operatorname{Span}\{(1,1)^T\}$！可解条件 $f_1+f_2=\langle(1,1)^T,(f_1,f_2)^T\rangle=0$ 精确检验的是 **$f\perp\ker(K^*-I)$（伴随核）**，而非原核 $\ker(K-I)$！

## 6. 延伸阅读（非期末考纲）：双线性型有限截断逼近、紧预解式、Rellich 紧嵌入与紧正规对角化 { #section-6 }

??? note "延伸阅读 A：全连续形式的有限矩阵截断逼近（§8.2.3 命题 8.2.9–8.2.10）与紧正规谱定理（§8.A）"

    <span id="topic-8-A-1"></span>

    - **有限矩阵截断范数逼近（定理 8.2.9）**：相对于 $K,H$ 的标准正交基，令有限投影截断形式 $\omega_{I,J}(\eta,\xi)=\omega(P_I\eta,Q_J\xi)$；因 $P_I^*\xrightarrow{\mathrm{SOT}}I_K,\ Q_J^*\xrightarrow{\mathrm{SOT}}I_H$ 且一致有界，弱紧反证法可证 $\omega$ 全连续 $\iff \|\omega-\omega_{I,J}\|\to 0$（从而在 Hilbert 空间中紧算子恰等于有限秩算子的算子范数闭包）。
    - **紧正规算子的复特征值正交对角化（定理 8.A.2）**：将定理 8.3.1 从自伴推广到紧正规算子 $T^*T=TT^*$：其非零谱点由定理 8.5.4 全为特征值，不同特征值对应的特征子空间 $\operatorname{Ran}\mathbf 1_{\{\lambda\}}(T)$ 两两正交，且正规性使 $H=\ker T\oplus\bigoplus_{\lambda\in\sigma(T)\setminus\{0\}}\ker(T-\lambda I)$，取各块正交基即得复特征值展开 $T\xi=\sum_n\lambda_n\langle e_n,\xi\rangle e_n$（$\lambda_n\in\mathbb C\setminus\{0\},\ \lambda_n\to 0$）。

??? note "延伸阅读 B：无界算子的紧预解式（§8.8）、Rellich 紧嵌入与椭圆边值问题（§8.9）"

    <span id="topic-8-8-1"></span><span id="topic-8-9-1"></span>

    - **紧预解式与紧图投影（定理 8.8.5, 8.8.7, 8.8.10）**：对预解集 $\rho(T)\ne\varnothing$ 的闭无界算子 $T$，存在某个 $z\in\rho(T)$ 使 $(zI-T)^{-1}$ 紧 $\iff$ 对一切 $z\in\rho(T)$ 预解式皆紧 $\iff$ 图投影 $\Pi_T:G(T)\to H$（即图范数空间 $(D(T),\|\cdot\|_T)\hookrightarrow H$ 的嵌入）是紧算子（注意：必须先确认 $\rho(T)\ne\varnothing$！如 $(0,1)$ 上不加边界条件的 $-i\,\mathrm d/\mathrm dx|_{H^1(0,1)}$ 图嵌入虽紧，但 $\rho(T)=\varnothing$）。对正自伴算子 $A\ge 0$，$A$ 有紧预解式（即 $(I+A)^{-1}$ 紧）$\iff H$ 有完备标准正交特征基 $Ae_n=\lambda_n e_n$（$\lambda_n\ge 0$，无限维时 $\lambda_n\to+\infty$）；对闭稠定 $T$，$\Pi_T$ 紧 $\iff T^*T$ 有紧预解式。
    - **有界开集上的 Rellich 紧嵌入与 Poincaré 不等式（定理 8.9.1, 8.9.5）**：若 $\Omega\subset\mathbb R^N$ 是**有界开集**（无需任何边界光滑性），将 $u\in H_0^1(\Omega)$ 零延拓到大立方体环面 $[-R,R]^N$ 上：一方面沿第一坐标积分用 Cauchy–Schwarz 得 **Poincaré 不等式** $\|u\|_2\le 2R\|\nabla u\|_2$（使 $-\Delta_D\ge(4R^2)^{-1}I$ 严格正且可逆）；另一方面环面 Fourier 系数满足 $\sum_{k\in\mathbb Z^N}(1+|k|^2)|c_k|^2\le C\|u\|_{H^1}^2$，高频尾和 $\sum_{|k|>M}|c_k|^2\le C(1+M^2)^{-1}\|u\|_{H^1}^2$ 一致趋零，证明嵌入 $H_0^1(\Omega)\hookrightarrow L^2(\Omega)$（即闭梯度 $G$ 的图投影 $\Pi_G$）是有限秩投影的算子范数极限，从而是**紧算子**！由此有界开集上的 Dirichlet Laplacian $-\Delta_D=G^*G$ 自动具有紧逆 $(-\Delta_D)^{-1}$ 和趋于 $+\infty$ 的正离散特征值谱。

[返回目录](index.md){ .md-button }
