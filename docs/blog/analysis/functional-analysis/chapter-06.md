---
title: 第六章：无界算子、自伴扩张与谱定理
date: 2026-10-04
updated: 2026-12-20
description: 建立无界算子的定义域四则运算、伴随与闭性、Cayley 变换与 von Neumann 亏指数扩张理论、一维动量算子亏空间分析，以及强交换无界自伴算子的乘法谱定理与 Borel 函数演算。
hide:
  - navigation
categories:
  - 分析
  - 泛函分析
tags:
  - functional-analysis
  - unbounded-operators
  - spectral-theory
  - course
---

# 第六章：无界算子、自伴扩张与谱定理 { #chapter-06 }

在 $L^2$ 空间中，位置乘法 $u(x)\mapsto xu(x)$ 与微分表达式 $-i\,\mathrm d/\mathrm dx$ 都不可能既定义在全空间上又有界；更关键的是，同一个微分表达式配上不同的边界条件，会变成谱结构截然不同的算子。处理无界算子的铁律只有一条：**定义域是算子不可分割的一部分，任何包含、取等、取伴随与函数演算都必须先核对定义域**。

## 1. 无界算子的定义域运算与最大乘法算子（§6.2） { #topic-6-2-1 }

!!! note "本章考纲范围与复习主线"

    - **核心考纲**：**§6.2**（无界算子四则运算的包含与**取等条件**，特别是乘法算子 $M_f+M_g,M_fM_g,(M_f)^n,(M_f)^{-1}$ 与 $(M_f)^*=M_{\overline f}$，可抄在半开卷 A4 纸上备查）、**§6.3–6.7**（Hermite 算子 Cayley 变换、闭算子与伴随、亏空间与 von Neumann 自伴扩张；§6.6.3 仅需关注一阶 Sobolev 空间 $H^1$ 与 $H_0^1$）、**§6.8 的结论**（有界开区间上 $H^1,H_0^1$ 与 $-i\,\mathrm d/\mathrm dx$ 的伴随及扩张边界条件，证明过程免考）、**§6.9–6.10**（强交换无界自伴算子的乘法谱定理、Borel 函数演算与联合谱；§6.10.2 强交换等价判据只需掌握服务于第七章 Stone 定理的部分），外加 **$\dagger$ 题 6.1（和与积的伴随）**、**波浪线题 6.5（一维微分算子亏指标计算）** 与 **$\dagger$ 题 6.12（联合近似特征值）**。
    - **免考延伸**：§6.1、§6.6.3 高阶 Sobolev 空间、§6.8 的证明细节（含波浪线提及的替代证法题 6.6 的证明过程）、§6.11（实结构配对亏空间）不在期末考试范围内。

讲义中说“$T:H\to K$ 是**无界算子**”，指的是定义在**稠密线性子空间** $D(T)\subseteq H$ 上的线性映射（不预设有界，但允许实际有界的特例）；若不要求定义域稠密，讲义记为 **n.d.d.（not necessarily densely defined）无界算子**。扩张关系 $S\subseteq T$ 指 $D(S)\subseteq D(T)$ 且 $T|_{D(S)}=S$；**证明算子相等 $S=T$ 必须双向证明 $S\subseteq T$ 与 $T\subseteq S$（即先核对 $D(S)=D(T)$）**！

!!! definition "定义：无界算子的四则运算与无界逆（§6.2.1–6.2.8, §6.2.21–6.2.25）"

    对 n.d.d. 算子 $A,B:H\to K$ 与 $C,D:M\to H$：

    - **和与数乘**：$D(A+B):=D(A)\cap D(B)$，$(A+B)\xi=A\xi+B\xi$；$D(\lambda A):=D(A)$，$(\lambda A)\xi=\lambda(A\xi)$（**注意 $\lambda=0$ 时 $0\cdot A$ 的定义域仍是 $D(A)$，除非 $D(A)=H$，否则 $0\cdot A\subsetneq 0_H$**！）。
    - **复合**：$D(AC):=\{\xi\in D(C):C\xi\in D(A)\}$，$(AC)\xi=A(C\xi)$。
    - **结合律与分配律（命题 6.2.6–6.2.8）**：加法结合律 $(A+B)+E=A+(B+E)$ 与复合结合律 $(AB)C=A(BC)$ 严格取**等号**；右分配律 **$(A+B)C=AC+BC$ 取等号**（两侧域同为 $\{\xi\in D(C):C\xi\in D(A)\cap D(B)\}$），但左分配律一般**只有包含关系**：

      $$
      A(C+D)\supseteq AC+AD\qquad\text{（当 }A\text{ 处处定义即 }D(A)=H\text{ 时取等号）},
      $$

      因为 $C\xi$ 与 $D\xi$ 可能各自不在 $D(A)$ 中，相加抵消后 $C\xi+D\xi$ 却落入 $D(A)$！
    - **无界逆与有界逆**：若 $A$ 单射，无界逆 $A^{-1}:\operatorname{Ran}A\to H$ 的定义域为 $D(A^{-1}):=\operatorname{Ran}A$，$\operatorname{Ran}(A^{-1})=D(A)$；若 $A,C$ 均单射，则 $AC$ 单射且 **$(AC)^{-1}=C^{-1}A^{-1}$ 严格取等号**（命题 6.2.22）。写“**$A^{-1}\in\mathcal L(K,H)$**”（定义 6.2.25）特指 $A$ 单射、**满射（$\operatorname{Ran}A=K$）**且逆算子有界！

考纲特别强调：乘法算子的四则运算取等条件直接对应无界自伴算子函数演算的性质，也是真题（如 2026S T1, T2）的直接题源。

!!! theorem "定理：最大乘法算子的稠密性、伴随与四则运算取等判据（§6.2.14–6.2.24, 2026S 真题 T1）"

    设 $(X,\mu)$ 是 $\sigma$-有限测度空间（直和空间 $\bigoplus_\alpha L^2(X,\mu_\alpha)$ 逐块同理），$f,g:X\to\mathbb C$ 是有限值可测函数。在 $H=L^2(X,\mu)$ 上定义**最大定义域乘法算子**：

    $$
    D(M_f):=\big\{\xi\in L^2(X,\mu):f\xi\in L^2(X,\mu)\big\},\qquad M_f\xi:=f\xi.
    $$

    1. **稠密定义与伴随公式（定义 6.2.14，2026S T1 必会定义证明）**：$D(M_f)$ 在 $L^2(X,\mu)$ 中稠密，且按伴随算子定义严格有

       $$
       (M_f)^*=M_{\overline f}.
       $$

       特别地，$M_f$ 自伴当且仅当 $f$ 几乎处处取实值。
    2. **加法的包含与取等（练习 6.2.18）**：$M_f+M_g\subseteq M_{f+g}$；取等号 $M_f+M_g=M_{f+g}$ 当且仅当 $D(M_{f+g})\subseteq D(M_f)\cap D(M_g)$。特别地，**当 $f$ 或 $g$ 本质有界（$\in L^\infty(\mu)$）时取等号**。（反例：$g=-f$ 无界时，$D(M_f+M_{-f})=D(M_f)\subsetneq H=D(M_0)$。）
    3. **乘法的包含与取等（注 6.2.17）**：$M_f M_g\subseteq M_{fg}$；取等号 $M_f M_g=M_{fg}$ 当且仅当 $D(M_{fg})\subseteq D(M_g)$。特别地，**当右因子 $g$ 本质有界（$g\in L^\infty(\mu)$）时取等号**（若仅左因子 $f\in L^\infty$ 则未必取等，如 $f=0$、$g$ 无界时 $M_0 M_g=0|_{D(M_g)}\subsetneq M_0$！）。
    4. **幂与无界逆的精确等式（命题 6.2.19, 例 6.2.23–6.2.24）**：
       - 对一切 $n\in\mathbb N$，**$(M_f)^n=M_{f^n}$ 恒取等号**（无需有界假设）；
       - $M_f$ 单射当且仅当零点集零测 **$\mu(\{x\in X:f(x)=0\})=0$**；此时定义在全空间 a.e. 有限的可测倒数 $1/f$ 满足 **$(M_f)^{-1}=M_{1/f}$ 恒取等号**！

??? proof "完整证明（重点看 (1) 用截断与单调收敛双向证 $(M_f)^*=M_{\overline f}$）"

    **(1)（2026S T1 标准答法）**：

    - *$D(M_f)$ 稠密*：对任意 $\xi\in L^2(X,\mu)$，令有界水平截断集 $E_n:=\{x\in X:|f(x)|\le n\}$（$n\in\mathbb Z_+$），取 $\xi_n:=\mathbf 1_{E_n}\xi$。因 $|f\xi_n|\le n|\xi|\in L^2(\mu)$，有 $\xi_n\in D(M_f)$；又 $f$ 处处有限值使 $E_n\uparrow X$，从而 $|\xi-\xi_n|^2=\mathbf 1_{X\setminus E_n}|\xi|^2\downarrow 0$，由控制收敛定理得 $\|\xi-\xi_n\|_2\to 0$，故 $D(M_f)$ 稠密。
    - *证 $M_{\overline f}\subseteq (M_f)^*$*：任取 $\eta\in D(M_{\overline f})$（即 $\overline f\eta\in L^2$）。对一切 $\xi\in D(M_f)$，由 Cauchy–Schwarz 知 $\overline\eta(f\xi)=\overline{(\overline f\eta)}\xi\in L^1(\mu)$，且

      $$
      \langle\eta,M_f\xi\rangle=\int_X\overline\eta\,(f\xi)\,\mathrm{d}\mu=\int_X\overline{(\overline f\eta)}\,\xi\,\mathrm{d}\mu=\langle M_{\overline f}\eta,\xi\rangle.
      $$

      按伴随定义（见 §2 定义 6.6.6），这说明 $\eta\in D((M_f)^*)$ 且 $(M_f)^*\eta=M_{\overline f}\eta$。
    - *证 $(M_f)^*\subseteq M_{\overline f}$*：任取 $\eta\in D((M_f)^*)$，记 $\psi:=(M_f)^*\eta\in L^2(X,\mu)$，则对一切 $\xi\in D(M_f)$ 有 $\langle\eta,f\xi\rangle=\langle\psi,\xi\rangle$。对每个固定的 $n\in\mathbb Z_+$，取截断测试向量

      $$
      \xi_n:=\mathbf 1_{E_n}\,(\overline f\eta-\psi).
      $$

      先核实 $\xi_n\in D(M_f)$：在 $E_n=\{|f|\le n\}$ 上，$|\overline f\eta|\le n|\eta|\in L^2(\mu)$ 且 $\psi\in L^2(\mu)$，故 $\xi_n\in L^2(\mu)$，再乘以 $f$ 后 $|f\xi_n|\le n|\xi_n|\in L^2(\mu)$，确实 $\xi_n\in D(M_f)$！将 $\xi_n$ 代入伴随等式 $\int_X\overline\eta f\xi_n\,\mathrm{d}\mu=\int_X\overline\psi\xi_n\,\mathrm{d}\mu$，移项合并得

      $$
      \int_{E_n}|\overline f\eta-\psi|^2\,\mathrm{d}\mu=\int_X\overline{(\overline f\eta-\psi)}\,\mathbf 1_{E_n}(\overline f\eta-\psi)\,\mathrm{d}\mu=0!
      $$

      故在每个 $E_n$ 上 $\overline f\eta=\psi$ a.e.；因 $X=\bigcup_{n=1}^\infty E_n$ 为可数并，得在全空间 $X$ 上 **$\overline f\eta=\psi$ a.e.**（亦可由单调收敛 $\int_X|\overline f\eta|^2\,\mathrm{d}\mu=\lim_n\int_{E_n}|\psi|^2\,\mathrm{d}\mu\le\|\psi\|_2^2<\infty$）。既然 $\psi\in L^2(X,\mu)$，便有 $\overline f\eta\in L^2(X,\mu)$，即 $\eta\in D(M_{\overline f})$ 且 $(M_f)^*\eta=\psi=M_{\overline f}\eta$。（注：$\sigma$-有限性用于保证零测集可测度判别；在无界算子中，$(X,\mu)$ 哪怕不 $\sigma$-有限，因 $\eta,\psi\in L^2$ 的支集自动 $\sigma$-有限，同样成立。）

    **(2)–(3)** 点态作用显然一致，比较定义域即可：$D(M_f+M_g)=D(M_f)\cap D(M_g)\subseteq D(M_{f+g})$；若 $g\in L^\infty$，则 $(f+g)\xi\in L^2$ 与 $g\xi\in L^2$ 相减得 $f\xi\in L^2$，反向包含成立。乘法 $D(M_fM_g)=\{\xi\in L^2:g\xi\in L^2\text{ 且 }fg\xi\in L^2\}=D(M_g)\cap D(M_{fg})\subseteq D(M_{fg})$，故取等当且仅当 $D(M_{fg})\subseteq D(M_g)$（$g\in L^\infty$ 时 $D(M_g)=H$，自然成立）。

    **(4)** 幂：当 $n\ge 1$ 时，若 $\xi\in D(M_{f^n})$（即 $\xi\in L^2$ 且 $f^n\xi\in L^2$），利用逐点初等不等式（分 $|f(x)|\le 1$ 与 $|f(x)|>1$ 两类立见）：

    $$
    |f(x)|^{2k}|\xi(x)|^2\le \big(1+|f(x)|^{2n}\big)|\xi(x)|^2\qquad(0\le k\le n),
    $$

    积分知一切中间幂 $f^k\xi\in L^2$（$1\le k\le n$），归纳落入 $D((M_f)^n)$，故 $(M_f)^n=M_{f^n}$。
    逆：若 $\mu(\{f=0\})>0$，由 $\sigma$-有限性取有限正测度子集 $A\subset\{f=0\}$，则 $0\ne\mathbf 1_A\in\ker M_f$；反之若 $\mu(\{f=0\})=0$，则 $f\xi=0\implies\xi=0$ a.e.，$M_f$ 单射。此时 $\eta\in\operatorname{Ran}M_f\iff\exists\xi\in L^2,\ f\xi=\eta\iff \eta/f\in L^2\iff\eta\in D(M_{1/f})$，且两侧均将 $\eta$ 映为 $\eta/f$，故 $(M_f)^{-1}=M_{1/f}$。

## 2. 伴随算子、图闭性与对称性（§6.4, §6.6 与 † 题 6.1） { #topic-6-4-1 }

### 2.1 图、闭算子、核心与伴随算子的正交几何 { #topic-6-6-1 }

无界算子不连续，但若把输入与输出捆成一对图向量 $(\xi,T\xi)\in H\oplus K$，只要图是闭子空间，取极限后算子关系就不会散架。

!!! definition "定义：算子的图、闭算子、可闭算子、核心与伴随算子（§6.4.1–6.4.9, §6.6.6, §6.6.15）"

    1. **图与图内积**：算子 $T:H\supset D(T)\to K$ 的**图**为线性子空间 $G(T):=\{\xi\oplus T\xi:\xi\in D(T)\}\subset H\oplus K$。在 $D(T)$ 上引入**图内积** $\langle\xi,\eta\rangle_T:=\langle\xi,\eta\rangle_H+\langle T\xi,T\eta\rangle_K$（图范数 $\|\xi\|_T=\sqrt{\|\xi\|^2+\|T\xi\|^2}$），则 $\xi\mapsto\xi\oplus T\xi$ 是 $(D(T),\|\cdot\|_T)\to G(T)$ 的酉映射。
    2. **闭与可闭**：若 $G(T)$ 在 $H\oplus K$ 中闭（等价于 $(D(T),\|\cdot\|_T)$ 完备；也等价于：**每当 $\xi_n\in D(T),\ \xi_n\to\xi,\ T\xi_n\to\eta$，必有 $\xi\in D(T)$ 且 $T\xi=\eta$**），称 $T$ 为**闭算子**。若闭包 $\overline{G(T)}$ 仍是某个算子的图（等价于不含非零竖直点 $0\oplus\eta$，即**每当 $\xi_n\in D(T),\ \xi_n\to 0,\ T\xi_n\to\eta$，必有 $\eta=0$**），称 $T$ **可闭**，该最小闭扩张记为**闭包 $\overline T$**（$G(\overline T)=\overline{G(T)}$）。
    3. **核心（core）**：线性子空间 $D_0\subseteq D(T)$ 若在图范数 $\|\cdot\|_T$ 下在 $D(T)$ 中稠密（对闭 $T$ 等价于 $\overline{T|_{D_0}}=T$），称 $D_0$ 为 $T$ 的**核心**（或核域）。
    4. **伴随算子 $T^*$（要求 $D(T)$ 稠密！）**：设 $D(T)$ 在 $H$ 中稠密。定义 $T^*:K\supset D(T^*)\to H$ 的定义域为

       $$
       D(T^*):=\big\{\eta\in K:\exists\psi\in H,\ \forall\xi\in D(T),\ \langle\eta,T\xi\rangle_K=\langle\psi,\xi\rangle_H\big\}
       =\big\{\eta\in K:\xi\mapsto\langle\eta,T\xi\rangle_K\text{ 关于 }\|\xi\|_H\text{ 有界}\big\},
       $$

       并令 $T^*\eta:=\psi$（因 $D(T)$ 稠密，$\psi$ 唯一，且由 Riesz–Fréchet 定理上面两种定义域写法完全等价）。注意：**$S\subseteq T$（且 $D(S)$ 稠密）推出反向包含 $T^*\subseteq S^*$**（注 6.6.8）。

引入酉旋转算子 $J:H\oplus K\to K\oplus H$，$J(\xi\oplus\phi):=i\phi\oplus(-i\xi)$（满足 $J^*=J^{-1}$），伴随算子的图恰是一个正交补：

$$
G(T^*)=(J G(T))^\perp!
$$

因为 $\eta\oplus\psi\perp iT\xi\oplus(-i\xi)\iff -i\langle\eta,T\xi\rangle+i\langle\psi,\xi\rangle=0\iff\langle\eta,T\xi\rangle=\langle\psi,\xi\rangle$。用这一个几何等式就能一口气推出伴随与可闭性的全部核心定理（第七章抽象梯度可闭性也将直接用它）：

!!! theorem "定理：可闭性等价于伴随稠定、双伴随闭包与核像关系（定理 6.6.9–命题 6.6.12）"

    设 $T:H\supset D(T)\to K$ 稠密定义：

    1. **$T^*$ 永远是闭算子**（即使 $T$ 不可闭，$D(T^*)$ 甚至可以只有 $\{0\}$）；
    2. **$T$ 可闭 $\iff D(T^*)$ 在 $K$ 中稠密**！当 $T$ 可闭时，

       $$
       \overline T=T^{**}:=(T^*)^*,\qquad (\overline T)^*=T^*;
       $$

    3. **核像正交**：恒有 $\ker T^*=(\operatorname{Ran}T)^\perp$（从而 $\overline{\operatorname{Ran}T}=(\ker T^*)^\perp$）；若 $T$ 闭，对调 $T$ 与 $T^*$ 还有 $\ker T=(\operatorname{Ran}T^*)^\perp$（特别地，闭算子的核必为闭子空间）；
    4. **闭单射逆与伴随交换**：若 $T$ 闭、单射且 $\operatorname{Ran}T$ 在 $K$ 中稠密，则 $T^*$ 也单射且值域稠密，且 **$(T^*)^{-1}=(T^{-1})^*$**。

??? proof "证明"

    **(1)–(2)** $G(T^*)=(JG(T))^\perp$ 作为正交补必为闭子空间，故 $T^*$ 闭；且因 $(\overline{JG(T)})^\perp=(JG(T))^\perp$，若 $T$ 可闭则 $G((\overline T)^*)=(JG(\overline T))^\perp=(J\overline{G(T)})^\perp=(JG(T))^\perp=G(T^*)$。
    再看何时 $\overline{G(T)}$ 不含非零竖直点：因 $J$ 酉且 $J^{-1}=J$（按对应直和方向），双正交补定理 3.4.8 给出

    $$
    \overline{G(T)}=\big((G(T))^\perp\big)^\perp=J\big((JG(T))^\perp\big)^\perp=J\big(G(T^*)^\perp\big)=\big\{(J G(T^*))^\perp\big\}\text{ 的对应关系}.
    $$

    具体验算竖直点：$0\oplus\phi\in\overline{G(T)}=(J^{-1}G(T^*))^\perp\iff$ 对一切 $\eta\in D(T^*)$，$0\oplus\phi\perp (-iT^*\eta)\oplus i\eta\iff\forall\eta\in D(T^*),\ \langle\phi,\eta\rangle=0\iff\phi\in D(T^*)^\perp$！
    因此 **$\overline{G(T)}$ 无非零竖直点（即 $T$ 可闭）当且仅当 $D(T^*)^\perp=\{0\}$，即 $D(T^*)$ 稠密**！一旦 $D(T^*)$ 稠密，$T^{**}$ 良定义，且 $G(T^{**})=(JG(T^*))^\perp=(J^2 G(T))^{\perp\perp}=G(T)^{\perp\perp}=\overline{G(T)}=G(\overline T)$，即 $\overline T=T^{**}$。

    **(3)–(4)** $\eta\in\ker T^*\iff\forall\xi\in D(T),\ \langle\eta,T\xi\rangle=\langle 0,\xi\rangle=0\iff\eta\in(\operatorname{Ran}T)^\perp$。闭时 $T=T^{**}$ 代入即得 $\ker T=(\operatorname{Ran}T^*)^\perp$。坐标交换映射 $r(\xi\oplus\phi)=\phi\oplus\xi$ 酉且与 $J$ 反交换（$rJ=-Jr$），故 $G((T^{-1})^*)=(J r G(T))^\perp=(r JG(T))^\perp=r((JG(T))^\perp)=r G(T^*)=G((T^*)^{-1})$。

现在解决讲义带 $\dagger$ 引用的 **Problem 6.1**（和与积的伴随包含及取等条件）：

!!! problem "定理与习题（† 讲义 Problem 6.1）：无界算子和与复合的伴随及取等条件"

    设 $A,B:H\to K$ 与 $C:M\to H$ 为稠密定义无界算子，且假设 $A+B:H\to K$ 与 $AC:M\to K$ 均**稠密定义**。

    1. 证明作为 n.d.d. 无界算子，恒有包含关系：

       $$
       (A+B)^*\supseteq A^*+B^*,\qquad (AC)^*\supseteq C^*A^*.
       $$

    2. 证明：若**左项/左因子 $A\in\mathcal L(H,K)$**（即 $A$ 在 $H$ 上处处定义且有界），则两式均取**等号**：

       $$
       (A+B)^*=A^*+B^*,\qquad (AC)^*=C^*A^*.
       $$

       （思考：在 $(AC)^*$ 中若改为右因子 $C\in\mathcal L(M,H)$，等号还成立吗？）

??? proof "证明与反例"

    **(1)**

    - *加法*：任取 $\eta\in D(A^*+B^*)=D(A^*)\cap D(B^*)$。对任意 $\xi\in D(A+B)=D(A)\cap D(B)$，

      $$
      \langle\eta,(A+B)\xi\rangle=\langle\eta,A\xi\rangle+\langle\eta,B\xi\rangle=\langle A^*\eta,\xi\rangle+\langle B^*\eta,\xi\rangle=\langle(A^*+B^*)\eta,\xi\rangle,
      $$

      故 $\eta\in D((A+B)^*)$ 且 $(A+B)^*\eta=(A^*+B^*)\eta$，即 $A^*+B^*\subseteq(A+B)^*$。
    - *乘法*：任取 $\eta\in D(C^*A^*)$，这意味着 $\eta\in D(A^*)$ 且 $A^*\eta\in D(C^*)$。对任意 $\xi\in D(AC)$（即 $\xi\in D(C)$ 且 $C\xi\in D(A)$），分两步移动伴随：

      $$
      \langle\eta,AC\xi\rangle=\langle\eta,A(C\xi)\rangle=\langle A^*\eta,C\xi\rangle=\langle C^*(A^*\eta),\xi\rangle,
      $$

      故 $\eta\in D((AC)^*)$ 且 $(AC)^*\eta=C^*A^*\eta$，即 $C^*A^*\subseteq(AC)^*$。

    **(2) 设 $A\in\mathcal L(H,K)$（处处定义且有界，从而 $A^*\in\mathcal L(K,H)$ 亦处处定义且有界）**：

    - *证 $(A+B)^*\subseteq A^*+B^*$*：因 $D(A)=H$，$D(A+B)=H\cap D(B)=D(B)$；因 $D(A^*)=K$，$D(A^*+B^*)=K\cap D(B^*)=D(B^*)$。任取 $\eta\in D((A+B)^*)$，则对**所有** $\xi\in D(B)=D(A+B)$，

      $$
      \langle\eta,B\xi\rangle=\langle\eta,(A+B)\xi\rangle-\langle\eta,A\xi\rangle=\langle(A+B)^*\eta,\xi\rangle-\langle A^*\eta,\xi\rangle=\big\langle(A+B)^*\eta-A^*\eta,\xi\big\rangle!
      $$

      这直接说明 $\eta\in D(B^*)=D(A^*+B^*)$ 且 $B^*\eta=(A+B)^*\eta-A^*\eta$，移项即 $(A+B)^*\eta=(A^*+B^*)\eta$。
    - *证 $(AC)^*\subseteq C^*A^*$*：因 $D(A)=H$，任何 $\xi\in D(C)$ 自动满足 $C\xi\in H=D(A)$，故 **$D(AC)=D(C)$**！任取 $\eta\in D((AC)^*)$，首先因 $D(A^*)=K$ 自动有 $\eta\in D(A^*)$；其次对**所有** $\xi\in D(C)=D(AC)$，利用有界算子 $A$ 的伴随恒等式：

      $$
      \langle A^*\eta,C\xi\rangle=\langle\eta,A(C\xi)\rangle=\langle\eta,(AC)\xi\rangle=\langle(AC)^*\eta,\xi\rangle!
      $$

      按 $C^*$ 的定义，这表明 $A^*\eta\in D(C^*)$（从而 $\eta\in D(C^*A^*)$）且 $C^*(A^*\eta)=(AC)^*\eta$，证毕！
    - *易错警示（右因子有界不能保证 $(AC)^*=C^*A^*$）*：取无界自伴算子 $A$（$D(A)\subsetneq H$），取右因子为零算子 $C=0\in\mathcal L(H)$。此时 $C\xi=0\in D(A)$ 对一切 $\xi\in H$ 成立，故 $AC=0_H$（处处定义的零算子），$(AC)^*=0_H$（定义域为全空间 $H$）；然而 $C^*A^*=0\cdot A^*$ 的定义域却是 $D(A^*)=D(A)\subsetneq H$，两者定义域不相等！务必记住：**乘积伴随取等要求左因子处处有界**。

### 2.2 一阶 Sobolev 空间的算子定义（§6.6.3）

考纲说明 §6.6.3 只需关注一阶 Sobolev 空间 $H^1$ 与 $H_0^1$（高阶可忽略）。在本讲义中，它们直接由梯度与散度算子的闭包和伴随定义，与第七章构造 Dirichlet/Neumann Laplacian 无缝衔接：

!!! definition "定义：开集上的初始梯度、散度与 $H_0^1(\Omega),H^1(\Omega)$（§6.6.13–例 6.6.16）"

    设 $\Omega\subset\mathbb R^N$ 为非空开集。

    1. 定义初始梯度 $\nabla_0:L^2(\Omega)\supset C_c^\infty(\Omega)\to L^2(\Omega)^N$，$\nabla_0 f=(\partial_1 f,\ldots,\partial_N f)$；初始散度 $\operatorname{div}_0:L^2(\Omega)^N\supset C_c^\infty(\Omega)^N\to L^2(\Omega)$，$\operatorname{div}_0(g_1,\ldots,g_N)=\sum_{j=1}^N\partial_j g_j$。
    2. 紧支集光滑函数分部积分无边界项，给出 $\langle g,\nabla_0 f\rangle=\langle-\operatorname{div}_0 g,f\rangle$，故 $(\nabla_0)^*\supseteq-\operatorname{div}_0$ 且 $(\operatorname{div}_0)^*\supseteq-\nabla_0$。既然两者的伴随算子定义域都包含稠密子空间 $C_c^\infty$，由定理 6.6.9 知 **$\nabla_0$ 与 $\operatorname{div}_0$ 均可闭**！
    3. 记闭包 $G:=\overline{\nabla_0}$，$D:=\overline{\operatorname{div}_0}$（则 $G^*=(\nabla_0)^*$，$D^*=(\operatorname{div}_0)^*$），定义一阶 Sobolev 空间：

       $$
       H_0^1(\Omega):=D(\overline{\nabla_0})=D(G),\qquad H^1(\Omega):=D\big((\operatorname{div}_0)^*\big)=D(D^*).
       $$

       即 $u\in H^1(\Omega)$ 当且仅当 $u\in L^2(\Omega)$ 且存在弱梯度 $v\in L^2(\Omega)^N$（此时 $-D^*u=v$）使对一切测试向量场 $\phi\in C_c^\infty(\Omega)^N$ 有 $\int_\Omega\overline{\operatorname{div}\phi}\,u=-\int_\Omega\overline\phi\cdot v$；而 $H_0^1(\Omega)$ 正是 $C_c^\infty(\Omega)$ 在 $H^1$-图范数 $\|u\|_{H^1}=\sqrt{\|u\|_2^2+\|\nabla u\|_2^2}$ 下的闭包（带齐次边界条件，$H_0^1(\Omega)\subseteq H^1(\Omega)$）。

## 3. 对称算子、Cayley 变换与 von Neumann 扩张理论（§6.3, §6.5, §6.7） { #topic-6-3-1 }

<span id="topic-6-5-1"></span><span id="topic-6-7-1"></span>

!!! definition "定义：对称（Hermitian）、自伴与本质自伴算子（§6.2.11, §6.7.1）"

    设 $T:H\supset D(T)\to H$ **稠密定义**：

    - **对称算子（亦称 Hermitian 算子）**：对一切 $\xi,\eta\in D(T)$ 有 $\langle\eta,T\xi\rangle=\langle T\eta,\xi\rangle$，等价于 **$T\subseteq T^*$**。（因 $D(T^*)\supseteq D(T)$ 稠密，**每个对称算子自动可闭**，且闭包 $\overline T=T^{**}\subseteq T^*=(\overline T)^*$ 仍对称！）
    - **自伴算子**：**$T=T^*$**（不仅在 $D(T)$ 上对称，而且 $D(T^*)=D(T)$；自伴算子自动是闭算子）。
    - **本质自伴算子**：闭包 $\overline T$ 自伴，即 **$\overline T=T^*$**（等价于 $T^*=T^{**}$）。本质自伴算子有**唯一**的自伴扩张（即其闭包 $\overline T$，因为若 $S=S^*\supseteq T$，闭性给 $\overline T\subseteq S=S^*\subseteq(\overline T)^*=\overline T\implies S=\overline T$，推论 6.7.10）。

把无界对称算子化归为有界等距/酉算子的神奇坐标变换是 Möbius 分式变换 $t\mapsto\frac{t-i}{t+i}$（将实轴 $\mathbb R$ 双射到挖去 $1$ 的单位圆周 $\mathbb T\setminus\{1\}$），在算子层面就是 **Cayley 变换**：

!!! theorem "定理：Cayley 变换、亏空间分解与 von Neumann 自伴扩张定理（§6.3.2–6.3.5, §6.5.1, §6.7.6–6.7.11）"

    设 $T:H\supset D(T)\to H$ 是稠定对称算子：

    1. **等距分解与 Cayley 变换**：因 $\langle\xi,T\xi\rangle\in\mathbb R$，对一切 $\xi\in D(T)$ 有勾股恒等式

       $$
       \|(T\pm iI)\xi\|^2=\|T\xi\|^2+\|\xi\|^2=\|\xi\|_T^2!
       $$

       故 $T\pm iI$ 单射，且 **$T$ 闭 $\iff\operatorname{Ran}(T+iI)$ 闭 $\iff\operatorname{Ran}(T-iI)$ 闭**。定义 **Cayley 变换**

       $$
       U_T:=(T-iI)(T+iI)^{-1}:\operatorname{Ran}(T+iI)\longrightarrow\operatorname{Ran}(T-iI),\qquad (T+iI)\xi\longmapsto(T-iI)\xi.
       $$

       则 $U_T$ 是两子空间之间的**满射线性等距**，满足 $\operatorname{Ran}(U_T-I)=D(T)$ 稠密（从而 **$\ker(U_T-I)=\{0\}$**，$1$ 绝不是 $U_T$ 的特征值！），逆变换为 $T=i(I+U_T)(I-U_T)^{-1}$。且扩张关系一一保序：$T\subseteq\widetilde T\iff U_T\subseteq U_{\widetilde T}$。
    2. **自伴与本质自伴的满射/稠密判据（推论 6.7.8–6.7.9）**：
       - **$T$ 自伴** $\iff \operatorname{Ran}(T+iI)=\operatorname{Ran}(T-iI)=H \iff U_T\in\mathcal L(H)$ 是全空间上的**酉算子**；
       - **$T$ 本质自伴** $\iff \operatorname{Ran}(T+iI)$ 与 $\operatorname{Ran}(T-iI)$ **均在 $H$ 中稠密** $\iff \ker(T^*-iI)=\ker(T^*+iI)=\{0\}$。
    3. **亏空间、von Neumann 伴随域分解与自伴扩张充要条件**：定义正、负**亏空间**与**亏指数**（Hilbert 维数基数）：

       $$
       N_+:=\operatorname{Ran}(T+iI)^\perp=\ker(T^*-iI),\qquad
       N_-:=\operatorname{Ran}(T-iI)^\perp=\ker(T^*+iI),\qquad
       n_\pm:=\dim_{\text{Hilb}}N_\pm
       $$

       （注意 $T$ 与 $\overline T$ 的伴随同为 $T^*$，故亏空间和亏指数不变）。当 $T$ **闭对称**时：
       - 在 $T^*$ 的图内积 $\langle u,v\rangle_{T^*}=\langle u,v\rangle+\langle T^*u,T^*v\rangle$ 下，有**三块正交直和分解（定理 6.7.6）**：

         $$
         D(T^*)=D(T)\oplus_{T^*} N_+\oplus_{T^*} N_-,\qquad T^*(x+u_+ + u_-)=Tx+i u_+ - i u_-;
         $$

       - **$T$（或未闭的对称算子）在 $H$ 上存在自伴扩张，当且仅当两个亏指数相等：$n_+=n_-$**！此时 $T$ 的全体自伴扩张与满射酉映射 $W:N_+\xrightarrow{\sim}N_-$ 一一对应（补全 Cayley 变换为全空间酉算子 $U_W=U_{\overline T}\oplus W$），扩张定义域为 $D(T_W)=D(\overline T)\dot+\{(I-W)u_+:u_+\in N_+\}$。

??? proof "证明要点"

    **(1)–(2)** 展开 $\|(T\pm iI)\xi\|^2=\|T\xi\|^2+\|\xi\|^2\pm 2\operatorname{Re}(i\langle T\xi,\xi\rangle)=\|T\xi\|^2+\|\xi\|^2$（因 $\langle T\xi,\xi\rangle\in\mathbb R$）。由此 $(T\pm iI): (D(T),\|\cdot\|_T)\to\operatorname{Ran}(T\pm iI)$ 是满射等距，一边完备（$T$ 闭）当且仅当另一边完备（值域在 $H$ 中闭）。又 $(U_T-I)(T+iI)\xi=(T-iI)\xi-(T+iI)\xi=-2i\xi$，故 $\operatorname{Ran}(U_T-I)=D(T)$ 稠密；若 $U_T\eta=\eta$，等距保内积给出对一切 $\zeta\in D(U_T)$ 有 $\langle\eta,(U_T-I)\zeta\rangle=\langle U_T\eta,U_T\zeta\rangle-\langle\eta,\zeta\rangle=0$，稠密性迫使 $\eta=0$。
    若 $\operatorname{Ran}(T\pm iI)=H$，则 $T$ 闭，且对任意 $y\in D(T^*)$，由 $\operatorname{Ran}(T-iI)=H$ 可取 $x\in D(T)$ 使 $(T-iI)x=(T^*-iI)y$；因 $T\subseteq T^*$，得 $y-x\in\ker(T^*-iI)=\operatorname{Ran}(T+iI)^\perp=H^\perp=\{0\}$，故 $y=x\in D(T)$，$T=T^*$！反之若 $T=T^*$，对称算子无非实特征值（引理 6.3.1）使 $\ker(T^*\mp iI)=\ker(T\mp iI)=\{0\}$，故闭子空间 $\operatorname{Ran}(T\pm iI)$ 稠密，必等于 $H$。对未闭 $T$ 用 $\operatorname{Ran}(\overline T\pm iI)=\overline{\operatorname{Ran}(T\pm iI)}$ 即得本质自伴稠密判据。

    **(3)** 设 $T$ 闭对称。在图内积下，先验算正交性：对 $x\in D(T),\ u_\pm\in N_\pm$（$T^*u_\pm=\pm i u_\pm$），有

    $$
    \langle u_\pm,x\rangle_{T^*}=\langle u_\pm,x\rangle+\langle\pm i u_\pm,Tx\rangle=\langle u_\pm,(I\mp iT)x\rangle=\mp i\langle u_\pm,(T\pm iI)x\rangle=0
    $$

    （因 $u_\pm\perp\operatorname{Ran}(T\pm iI)$！），且 $\langle u_+,u_-\rangle_{T^*}=\langle u_+,u_-\rangle+\langle iu_+,-iu_-\rangle=\langle u_+,u_-\rangle-\langle u_+,u_-\rangle=0$！
    再验算满分解：任取 $y\in D(T^*)$，按正交直和 $H=\operatorname{Ran}(T+iI)\oplus N_+$ 将 $(T^*+iI)y$ 拆为 $(T+iI)x+v_+$（$x\in D(T),v_+\in N_+$）。令 $u_+:=\frac{1}{2i}v_+\in N_+$，注意 $(T^*+iI)u_+=2iu_+=v_+$，故 $u_-:=y-x-u_+$ 满足 $(T^*+iI)u_-=(T^*+iI)y-(T+iI)x-v_+=0$，即 $u_-\in\ker(T^*+iI)=N_-$，从而 $y=x+u_++u_-$！

    最后，由 Cayley 扩张分类（定理 6.5.1），闭对称扩张 $\widetilde T\supseteq T$ 等价于在正交补之间拼上部分等距 $U_{\widetilde T}=U_T\oplus W$（$W:D(W)\subseteq N_+\to N_-$ 等距）；$\widetilde T$ 自伴当且仅当 $U_{\widetilde T}$ 是 $H$ 上满射酉算子，当且仅当 $W:N_+\to N_-$ 是满射酉映射，由第三章 Problem 3.3 当且仅当 $\dim_{\text{Hilb}}N_+=\dim_{\text{Hilb}}N_-$（即 $n_+=n_-$）。

## 4. 一维区间与实轴上的动量算子（§6.8 结论与波浪线题 6.5） { #topic-6-8-1 }

<span id="section-5"></span>

考纲明确规定：**§6.8 的证明过程（及 Problem 6.6 的替代证法）不考，但 §6.8 的刻画结论极其重要**，因为必须直接用它做 **波浪线必考题 Problem 6.5**（分析不同区间上微分算子的亏空间与亏指标），并且 $\mathbb R$ 上 $-i\,\mathrm d/\mathrm dx$ 本质自伴是第七章 Stone 定理的核心原型！

!!! theorem "定理：有界开区间上 $H^1(a,b),H_0^1(a,b)$ 与 $-i\,\mathrm d/\mathrm dx$ 自伴扩张的完整刻画（§6.8 结论，必记）"

    设 $-\infty<a<b<+\infty$，$I=(a,b)$。在 $L^2(I,m)$ 上定义初始动量算子 $T_0=-i\frac{\mathrm d}{\mathrm dx}$，$D(T_0)=C_c^\infty(I)$，记其闭包为 $T=\overline{T_0}$。记 $AC(\overline I)$ 为闭区间 $[a,b]$ 上的绝对连续复值函数空间。则：

    1. **伴随域 $H^1(I)$ 与闭包域 $H_0^1(I)$ 的函数论刻画（定理 6.8.5）**：

       $$
       D(T^*)=H^1(I)=\big\{f\in AC([a,b]):f'\in L^2(I,m)\big\},\qquad T^*f=-if'\ \text{（a.e.）};
       $$

       $$
       D(T)=H_0^1(I)=\big\{f\in AC([a,b]):f'\in L^2(I,m)\text{ 且 }f(a)=f(b)=0\big\}.
       $$

       （即 $H^1(a,b)$ 中每个等价类有唯一的绝对连续代表元 $f(x)=f(a)+\int_a^x f'(t)\,\mathrm{d}t$，端点迹 $f(a),f(b)$ 良定义且关于 $H^1$ 范数连续。）
    2. **有界区间的亏空间与边界形式（命题 6.8.3, 定理 6.8.6）**：

       $$
       N_+=\ker(T^*-iI)=\operatorname{Span}\{e^{-x}\},\qquad N_-=\ker(T^*+iI)=\operatorname{Span}\{e^x\},
       $$

       亏指数为 **$(n_+,n_-)=(1,1)$**。对一切 $f,g\in H^1(I)$，分部积分给出边界形式（按左共轭右线性内积统一顺序）：

       $$
       \langle f,T^*g\rangle-\langle T^*f,g\rangle=-i\big(\overline{f(b)}g(b)-\overline{f(a)}g(a)\big).
       $$

    3. **全体自伴扩张的相位周期边界条件（定理 6.8.6）**：$T_0$ 的全部自伴扩张与单位圆参数 $e^{i\theta}\in\mathbb T$（$\theta\in[0,2\pi)$）一一对应，给出为 $T_\theta f=-if'$，

       $$
       D(T_\theta)=\big\{f\in H^1(a,b):f(b)=e^{i\theta}f(a)\big\}.
       $$

    *(证明思路速览，考纲免考过程)*：先用零导数分布引理（若 $\int_a^b\overline f g'=0,\ \forall g\in C_c^\infty(I)$，对零均值 $h$ 取原函数知 $f$ a.e. 为常数；Problem 6.6 可推广至高阶导数 $(S^\nu)^*$）解出 $\ker(T^*\mp iI)=\operatorname{Span}\{e^{\mp x}\}$；再对 $f_n\in C_c^\infty(I)$ 在图范数下取极限 $F(x)=\int_a^x iTf$ 得 $H_0^1(I)$ 刻画，结合 $H^1(I)=H_0^1(I)\oplus\operatorname{Span}\{e^{-x}\}\oplus\operatorname{Span}\{e^x\}$ 得 $H^1(I)$ 刻画；最后由边界形式消失条件 $|f(b)|=|f(a)|$ 定出一维边界关系 $f(b)=e^{i\theta}f(a)$。

现在用 §6.8 的有界区间结论直接解出 **波浪线必考题 Problem 6.5**（包含半直线与全实轴）：

!!! problem "定理与习题（波浪线必考，讲义 Problem 6.5）：任意开区间 $I=(a,b)\subseteq\mathbb R$ 上 $-i\,\mathrm d/\mathrm dx$ 的亏指标与本质自伴性"

    设 $I=(a,b)$，其中允许无界端点 $-\infty\le a<b\le+\infty$。在 $L^2(I,m)$ 上令 $T_0=-i\frac{\mathrm d}{\mathrm dx}$，$D(T_0)=C_c^\infty(I)$，闭包 $T=\overline{T_0}$。

    1. 证明两个亏空间精确为：

       $$
       N_+=\ker(T^*-iI)=\begin{cases}\operatorname{Span}\{e^{-x}\}, & a>-\infty,\\ \{0\}, & a=-\infty,\end{cases}\qquad
       N_-=\ker(T^*+iI)=\begin{cases}\operatorname{Span}\{e^x\}, & b<+\infty,\\ \{0\}, & b=+\infty.\end{cases}
       $$

    2. 由此写出四类区间的亏指标与自伴扩张存在性：
       - 有界开区间 $(a,b)$（$-\infty<a<b<+\infty$）：$(n_+,n_-)=(1,1)$，有一族参数为 $\mathbb T$ 的自伴扩张；
       - 右半直线 $(0,+\infty)$：$(n_+,n_-)=(1,0)$，极大对称，**没有任何自伴扩张**！（左半直线 $(-\infty,0)$ 同理为 $(0,1)$，无自伴扩张）；
       - 全实轴 $\mathbb R=(-\infty,+\infty)$：**$(n_+,n_-)=(0,0)$**，从而 **$T_0$ 在 $C_c^\infty(\mathbb R)$ 上本质自伴**，且 $H^1(\mathbb R)=H_0^1(\mathbb R)$！

??? proof "完整证明（局域化到有界子区间 + 检查无穷远 $L^2$ 可积性）"

    **(1)** 任取 $f\in\ker(T^*\mp iI)\subset L^2(I,m)$，则对一切测试函数 $\varphi\in C_c^\infty(I)$，有

    $$
    \langle f,-i\varphi'\rangle_{L^2(I)}=\langle T^*f,\varphi\rangle_{L^2(I)}=\langle\pm if,\varphi\rangle_{L^2(I)}=-\langle f,\mp i\varphi\rangle_{L^2(I)},
    $$

    即对每个有界开子区间 $J=(c,d)\Subset I$ 及一切 $\varphi\in C_c^\infty(J)\subset C_c^\infty(I)$，限制函数 $f|_J\in L^2(J,m)$ 满足有界区间 $J$ 上伴随算子的亏方程 $(T_J^*\mp iI)(f|_J)=0$！
    直接应用有界区间 $J$ 上的 §6.8 结论（定理 6.8.5 / 命题 6.8.3），在每个有界子区间 $J\Subset I$ 上存在常数 $C_J\in\mathbb C$ 使 $f(x)=C_J e^{\mp x}$ a.e. 于 $J$。取递增有界开子区间列 $J_k\uparrow I$，在重叠区间 $J_k$ 上比对非零函数 $e^{\mp x}$ 知常数 $C_{J_k}\equiv C$ 与 $k$ 无关！因此存在**全局常数** $C\in\mathbb C$ 使在全区间 $I$ 上 $f(x)=C e^{\mp x}$ a.e.。

    最后也是最关键的一步：**检查候选解 $e^{\mp x}$ 何时属于全空间 $L^2(I,m)$，并在属于 $L^2(I,m)$ 时验证它确实属于 $D(T^*)$**：

    - **对 $N_+=\ker(T^*-iI)$（候选解 $e^{-x}$）**：积分 $\int_a^b|e^{-x}|^2\,\mathrm{d}x=\int_a^b e^{-2x}\,\mathrm{d}x$：
      - 在右端 $x\to+\infty$ 处 $e^{-2x}$ 指数衰减，永远可积；
      - 在左端 $x\to a^+$ 处，当且仅当 **$a>-\infty$** 时 $\int_a^b e^{-2x}\,\mathrm{d}x\le\frac12 e^{-2a}<\infty$，此时 $e^{-x}\in L^2(I)$，且对任意 $\varphi\in C_c^\infty(I)$（在 $\varphi$ 的紧支集外为零）分部积分给出 $\langle e^{-x},-i\varphi'\rangle=\langle ie^{-x},\varphi\rangle$，故 $e^{-x}\in\ker(T^*-iI)$，$N_+=\operatorname{Span}\{e^{-x}\}$；当 **$a=-\infty$** 时 $\int_{-\infty}^b e^{-2x}\,\mathrm{d}x=+\infty$，非零倍数均不属于 $L^2(I)$，故被迫 $C=0$，$N_+=\{0\}$！
    - **对 $N_-=\ker(T^*+iI)$（候选解 $e^x$）**：对称地，$\int_a^b e^{2x}\,\mathrm{d}x$ 在左端 $x\to-\infty$ 指数衰减可积，在右端当且仅当 **$b<+\infty$** 时有限，故 $b<+\infty$ 时 $N_-=\operatorname{Span}\{e^x\}$，而 $b=+\infty$ 时 $N_-=\{0\}$。

    **(2)**

    - 当 $I=(0,+\infty)$（$a=0>-\infty,\ b=+\infty$）时，$N_+=\operatorname{Span}\{e^{-x}\}$（$n_+=1$），$N_-=\{0\}$（$n_-=0$）。因 $n_+\ne n_-$，由 von Neumann 扩张定理知 $T$（从而 $T_0$）**没有任何自伴扩张**（物理上对应半直线上向右运动的波无边界反射而向左进入边界的能量无法守恒匹配）。
    - 当 $I=\mathbb R$（$a=-\infty,\ b=+\infty$）时，$N_+=N_-=\{0\}$，即 **$(n_+,n_-)=(0,0)$**！由 von Neumann 定义域分解定理 6.7.6，$H^1(\mathbb R)=D(T^*)=D(T)\oplus\{0\}\oplus\{0\}=H_0^1(\mathbb R)$，即 $\overline{T_0}=T=T^*$ 自伴，**$-i\,\mathrm d/\mathrm dx$ 在 $C_c^\infty(\mathbb R)$ 上本质自伴**！

## 5. 强交换无界自伴算子的谱定理与 Borel 函数演算（§6.9–6.10, † 题 6.12） { #topic-6-9-1 }

### 5.1 强交换、挖点环面与乘法算子谱定理

对两个无界自伴算子 $A,B$，即使在一个稠密公共子空间 $D_0$ 上成立 $AB\xi=BA\xi$，也**不足以**保证它们的谱投影交换（Nelson 反例）。正确的交换概念必须通过它们的有界酉 Cayley 变换（等价于谱投影或酉群）来定义。

!!! definition "定义：无界自伴算子的强交换与核心等价链（定义 6.9.1, 定理 6.10.8）"

    设 $T_1,T_2$ 是 $H$ 上的（无界）自伴算子，其酉 Cayley 变换为 $U_j=(T_j-iI)(T_j+iI)^{-1}\in\mathcal L(H)$。称 $T_1,T_2$ **强交换（strongly commuting）**，若 **$U_1 U_2=U_2 U_1$**。

    **服务于第七章 Stone 定理的等价链（命题 6.10.7–定理 6.10.8）**：

    1. 先看**有界酉算子 $V\in\mathcal L(H)$ 与无界自伴算子 $T$ 交换**（记作 $VT=TV$，注意作为无界算子等式包含 $VD(T)=D(T)$；等价于半包含 $VT\subseteq TV$，因为两端对伴随或用 $V^{-1}$ 即可补回反向）：
       **$VT=TV \iff V U_T = U_T V$**！（证明：若 $VT=TV$，则 $V(T\pm iI)=(T\pm iI)V$，将满射双射 $(T+iI)$ 取逆右乘得 $V(T+iI)^{-1}=(T+iI)^{-1}V$，再与 $V(T-iI)=(T-iI)V$ 组合即 $V U_T=U_T V$；反之若 $VU_T=U_TV$，则 $V$ 保持 $D(T)=\operatorname{Ran}(U_T-I)$ 且在逆 Cayley 公式 $T=i(I+U_T)(I-U_T)^{-1}$ 上直接交换。）
    2. 由此立得：**$T_1,T_2$ 强交换（$U_1U_2=U_2U_1$）$\iff U_1 T_2=T_2 U_1 \iff$ 对一切有界 Borel 函数 $f,g\in\mathrm{Bor}_b(\mathbb R)$，$f(T_1)$ 与 $g(T_2)$ 伴随交换**（特别地，蕴含 $e^{itT_1}e^{isT_2}=e^{isT_2}e^{itT_1}$，第七章定理 7.3.13 再用积分把酉群交换导回预解式/Cayley 变换交换）。当 $T_1,T_2$ 本身有界时，强交换与普通乘法交换 $T_1T_2=T_2T_1$ 完全一致（命题 6.10.4）。

!!! theorem "定理：强交换无界自伴算子组的乘法算子版本谱定理（定理 6.9.4）"

    设 $T_1,\ldots,T_N$ 是 $H$ 上两两强交换的无界自伴算子。则存在 $\mathbb R^N$ 上的一族有限正 Borel 测度 $(\mu_\alpha)_{\alpha\in\mathcal I}$ 及酉算子

    $$
    \Phi:H\xrightarrow{\ \sim\ }\bigoplus_{\alpha\in\mathcal I}L^2(\mathbb R^N,\mu_\alpha),
    $$

    使得对每个 $j=1,\ldots,N$，**连同最大乘法定义域在内**严格成立

    $$
    \Phi\,T_j\,\Phi^{-1}=\bigoplus_{\alpha\in\mathcal I}M_{x_j},
    $$

    其中 $x_j:\mathbb R^N\to\mathbb R$ 是第 $j$ 个坐标函数。

??? proof "证明思想与考纲必答题眼（为何 Cayley 模型能从 $\mathbb T$ 缩小到 $\mathbb T\setminus\{1\}$？）"

    1. **有界化到环面 $\mathbb T^N$**：强交换意味着 $N$ 个酉 Cayley 变换 $U_j=(T_j-iI)(T_j+iI)^{-1}$ 两两交换；由**第五章例 5.7.8**（酉算子交换即伴随交换），$U_1,\ldots,U_N$ 是两两伴随交换的有界正规算子，且联合谱包含在 $\mathbb T^N$ 中。由第五章乘法算子谱定理（定理 5.10.22），存在 $\mathbb T^N$ 上有限正 Borel 测度族 $(\nu_\alpha)$ 及酉同构 $H\simeq\bigoplus_\alpha L^2(\mathbb T^N,\nu_\alpha)$，将每个 $U_j$ 变成环面坐标乘法 $\bigoplus_\alpha M_{u_j}$。
    2. **考纲必知关键一步：挖去超平面 $\{u_j=1\}$**：
       由 §3 的 Cayley 变换性质，每个 $U_j$ 都满足 **$\ker(U_j-I)=\{0\}$，即 $1$ 不是 $U_j$ 的特征值**！
       在乘法模型 $\bigoplus_\alpha L^2(\mathbb T^N,\nu_\alpha)$ 中，根据第五章单点谱投影/特征值判据（命题 5.8.8 / 练习 5.10.26），$1$ 不是 $M_{u_j}$ 的特征值**等价于对每一个 $\alpha$，集合 $\{u\in\mathbb T^N:u_j=1\}$ 的测度为零**：$\nu_\alpha(\{u_j=1\})=0$！
       因此，并集 $Z:=\bigcup_{j=1}^N\{u\in\mathbb T^N:u_j=1\}$ 对所有 $\nu_\alpha$ 都是**零测集**！从底空间 $\mathbb T^N$ 中删去零测集 $Z$ 丝毫不改变 $L^2$ 空间，即 $L^2(\mathbb T^N,\nu_\alpha)=L^2((\mathbb T\setminus\{1\})^N,\nu_\alpha)$，各 $U_j$ 自然限制为 $(\mathbb T\setminus\{1\})^N$ 上的坐标乘法 $M_{u_j}$。
       *(极其重要的区分：$\nu_\alpha(\{u_j=1\})=0$ 只说明 $1$ 不是 $U_j$ 的**特征值**（无点质量），**绝不排除 $1\in\operatorname{Sp}(U_j)$**！事实上，由于逆变换 $t=i\frac{1+u}{1-u}$ 在 $u\to 1$ 时爆破为无穷，**$T_j$ 无界当且仅当 $1\in\operatorname{Sp}(U_j)$**（即测度 $\nu_\alpha$ 在 $1$ 的任意小去心邻域内都有正质量）！)*
    3. **坐标变换拉回 $\mathbb R^N$**：双射 Borel 同胚 $\psi:\mathbb R^N\xrightarrow{\sim}(\mathbb T\setminus\{1\})^N$，$\psi(x_1,\ldots,x_N)=\big(\frac{x_1-i}{x_1+i},\ldots,\frac{x_N-i}{x_N+i}\big)$（逆映射 $x_j=i\frac{1+u_j}{1-u_j}$）诱导推前测度 $\mu_\alpha:=(\psi^{-1})_*\nu_\alpha$ 与换元酉同构 $L^2((\mathbb T\setminus\{1\})^N,\nu_\alpha)\xrightarrow{\sim}L^2(\mathbb R^N,\mu_\alpha)$（引理 6.9.3）。在该酉同构下，$U_j=M_{u_j}$ 变为 $M_{(x_j-i)/(x_j+i)}$，它恰好是最大定义域自伴实乘法算子 $\bigoplus_\alpha M_{x_j}$ 的 Cayley 变换；由 Cayley 对应唯一性（定理 6.3.5），原算子 $T_j$ 连同定义域在内必对应 $\bigoplus_\alpha M_{x_j}$！

### 5.2 无界 Borel 函数演算、唯一性应用与定义域陷阱（§6.10, §6.12） { #topic-6-10-1 }

<span id="topic-6-12-1"></span>

在定理 6.9.4 的乘法模型 $H\simeq\bigoplus_\alpha L^2(\mathbb R^N,\mu_\alpha)$ 下，对**任意有限复值 Borel 函数** $f\in\mathrm{Bor}(\mathbb R^N)$（不再要求有界！），可以直接令 $f(T_1,\ldots,T_N)$ 对应最大定义域乘法算子 $\bigoplus_\alpha M_f$。怎样脱离具体的循环分解给出它的内蕴唯一刻画？

!!! theorem "定理：无界 Borel 函数演算与唯一性（定理 6.10.1–推论 6.10.6）"

    设 $T_\bullet=(T_1,\ldots,T_N)$ 是 $H$ 上强交换的自伴算子组，其 Cayley 变换为 $U_j=(T_j-iI)(T_j+iI)^{-1}$。

    1. **内蕴刻画与唯一性（定理 6.10.1）**：存在唯一的映射 $f\mapsto f(T_\bullet)$（从全体有限复值 Borel 函数空间 $\mathrm{Bor}(\mathbb R^N)$ 到 $H$ 上稠密定义闭算子），满足：
       - **有界部分正规**：限制到有界 Borel 函数 $\mathrm{Bor}_b(\mathbb R^N)$ 上是一个**正规酉表示**（对每个 $\xi\in H$ 唯一确定 $\mathbb R^N$ 上总质量为 $\|\xi\|^2$ 的有限正 Borel 向量谱测度 $\mu_\xi(E):=\langle\xi,\mathbf 1_E(T_\bullet)\xi\rangle$），且将各 Cayley 函数 $c_j(x)=\frac{x_j-i}{x_j+i}$ 送到 **$c_j(T_\bullet)=U_j$**；
       - **无界部分平方可积定义域与配对**：对任意 $f\in\mathrm{Bor}(\mathbb R^N)$，

         $$
         D\big(f(T_\bullet)\big)=\left\{\xi\in H:\int_{\mathbb R^N}|f(x)|^2\,\mathrm{d}\mu_\xi(x)<\infty\right\},
         $$

         且对一切 $\xi\in D(f(T_\bullet))$ 有 $\|f(T_\bullet)\xi\|^2=\int_{\mathbb R^N}|f|^2\,\mathrm{d}\mu_\xi$ 与 $\langle\xi,f(T_\bullet)\xi\rangle=\int_{\mathbb R^N}f\,\mathrm{d}\mu_\xi$（极化确定全部矩阵元，或由有界水平截断 $f_n=f\mathbf 1_{\{|f|\le n\}}$ 强极限 $f(T_\bullet)\xi=\lim_{n\to\infty}f_n(T_\bullet)\xi$ 唯一给出）。
    2. **由唯一性直接导出的四大实用法则**（全部连同最大定义域严格取**等号**！）：
       - **伴随与正规性**：$\big(f(T_\bullet)\big)^*=\overline f(T_\bullet)$；特别地，实值 Borel 函数 $f$ 给出自伴算子 $f(T_\bullet)$，且 $x_j(T_\bullet)=T_j$；
       - **一般乘法模型的演算（定理 6.10.2）**：在 $\bigoplus_\alpha L^2(\Omega,\nu_\alpha)$ 上，实可测函数族 $f_1,\ldots,f_N$ 给出的最大乘法算子 $M_{f_1},\ldots,M_{f_N}$ 强交换且自伴，对任意 $g\in\mathrm{Bor}(\mathbb R^N)$ 有 **$g(M_{f_1},\ldots,M_{f_N})=M_{g\circ(f_1,\ldots,f_N)}$**；
       - **复合法则与去变量法则（定理 6.10.5–6.10.6）**：若 $g_1,\ldots,g_L\in\mathrm{Bor}(\mathbb R^N,\mathbb R)$，则 $S_j=g_j(T_\bullet)$ 强交换且自伴，对任意 $f\in\mathrm{Bor}(\mathbb R^L)$ 有 **$f(g_1(T_\bullet),\ldots,g_L(T_\bullet))=(f\circ(g_1,\ldots,g_L))(T_\bullet)$**；只依赖前 $L$ 个变量的函数满足 $h(T_1,\ldots,T_L)=\widetilde h(T_1,\ldots,T_N)$；
       - **与 §1 乘法算子四则运算的完全对应（练习 6.10.3）**：$f(T_\bullet)+g(T_\bullet)\subseteq(f+g)(T_\bullet)$（当 $f$ 或 $g$ 在 $\operatorname{Sp}(T_\bullet)$ 上有界时取等），$f(T_\bullet)g(T_\bullet)\subseteq(fg)(T_\bullet)$（当 $g$ 在 $\operatorname{Sp}(T_\bullet)$ 上有界时取等）；对单个自伴算子 $T$ 及 $n\in\mathbb N$，**$T^n=x^n(T)$** 恒取等号；当 $\ker T=\{0\}$（即 $\mathbf 1_{\{0\}}(T)=0$）时，**$T^{-1}=x^{-1}(T)$**（规定 $0^{-1}=0$）恒取等号！

??? proof "唯一性机制说明（考纲理解要点）"

    考纲说明：无界 Borel 函数演算的唯一性表述无需死记硬背，重点是理解**为何上面这组条件既能保证唯一性，又在证明 $g(M_{f_\bullet})=M_{g\circ f_\bullet}$ 与复合法则时极其好用**：
    首先看有界部分：把 $\mathbb R^N$ 嵌入紧化空间 $\overline{\mathbb R}^N=(\mathbb R\cup\{\infty\})^N\simeq\mathbb T^N$（在 $\overline{\mathbb R}^N\setminus\mathbb R^N$ 上令表示为零延拓），在 $\overline{\mathbb R}^N$ 上有界连续函数族 $c_j(x)=\frac{x_j-i}{x_j+i}$（无穷远取 $1$）及其共轭生成分离点的含幺星子代数；由第五章定理 5.5.13，正规性与 $c_j\mapsto U_j$ 唯一锁定了整个有界表示 $\mathrm{Bor}_b(\mathbb R^N)\to\mathcal L(H)$，从而**唯一锁定了每个向量 $\xi$ 的谱测度 $\mu_\xi$**！一旦 $\mu_\xi$ 唯一确定，无界函数 $f$ 的定义域 $\{\xi:\int|f|^2\,\mathrm{d}\mu_\xi<\infty\}$ 就唯一确定，对角配对公式 $\langle\xi,f(T_\bullet)\xi\rangle=\int f\,\mathrm{d}\mu_\xi$ 经极化又唯一确定该定义域上的算子作用。

    用它证 $g(M_{f_\bullet})=M_{g\circ f_\bullet}$ 时：只需令候选映射 $\rho(g):=M_{g\circ f_\bullet}$，一眼看出有界部分正规、$c_j(M_{f_\bullet})=M_{(f_j-i)/(f_j+i)}=U_{M_{f_j}}$，且向量谱测度 $\mathrm d\mu_\xi=\sum_\alpha(f_\bullet)_*(|\xi_\alpha|^2\,\mathrm d\nu_\alpha)$ 的换元积分公式 $\int_{\mathbb R^N}|g|^2\,\mathrm{d}\mu_\xi=\sum_\alpha\int_\Omega|g\circ f_\bullet|^2|\xi_\alpha|^2\,\mathrm{d}\nu_\alpha$ 恰好就是右端最大乘法算子 $M_{g\circ f_\bullet}$ 的定义域与范数公式——唯一性一步收工！

!!! theorem "定理与习题（† 讲义 Problem 6.12, 定理 6.10.10, 定理 6.12.5）：无界联合谱、近似特征值与预解估计"

    设 $T_\bullet=(T_1,\ldots,T_N)$ 是 $H$ 上强交换的自伴算子组。其**联合谱**定义为有界部分正规表示的支集 $\operatorname{Sp}(T_\bullet):=\big\{\lambda\in\mathbb R^N:\forall\text{开邻域 }U\ni\lambda,\ \mathbf 1_U(T_\bullet)\ne 0\big\}$（$\mathbb R^N$ 中闭集，无界算子时非紧）。

    1. **乘法模型计算公式（定理 6.10.10）**：在 $\sigma$-有限测度族 $\bigoplus_\alpha L^2(\Omega,\nu_\alpha)$ 上，对实可测函数 $f_1,\ldots,f_N$，仍有本质值域公式 **$\operatorname{Sp}(\bigoplus_\alpha M_{f_\bullet})=\overline{\bigcup_\alpha\operatorname{Rng}_{\mathrm{ess}}(f_\bullet,\nu_\alpha)}$**；联合特征值条件仍为 $\exists\alpha,\ \nu_\alpha(f_\bullet^{-1}(\{\lambda\}))>0$。
    2. **联合谱等价于联合近似特征值（† Problem 6.12）**：对 $\lambda=(\lambda_1,\ldots,\lambda_N)\in\mathbb C^N$，$\lambda\in\operatorname{Sp}(T_\bullet)$（特别蕴含 $\lambda\in\mathbb R^N$）**当且仅当**存在公共定义域 $\bigcap_{j=1}^N D(T_j)$ 中的单位向量序列 $(\xi_n)$（$\|\xi_n\|=1$），使得对每个 $j=1,\ldots,N$ 都有 $\lim_{n\to\infty}\|(T_j-\lambda_j I)\xi_n\|=0$（等价于 $\sum_{j=1}^N\|(T_j-\lambda_j I)\xi_n\|^2\to 0$）。
    3. **单算子谱与预解估计（注 6.10.13, 定理 6.12.5）**：对单个自伴算子 $T$，$\operatorname{Sp}(T)=\sigma(T):=\{\lambda\in\mathbb C:(\lambda I-T)^{-1}\notin\mathcal L(H)\}$；特别地，对任意非实数 $\lambda\in\mathbb C\setminus\mathbb R$，$\lambda\notin\operatorname{Sp}(T)$，预解式 $(\lambda I-T)^{-1}=(\lambda-x)^{-1}(T)\in\mathcal L(H)$ 处处定义且满足核心上界

       $$
       \big\|(\lambda I-T)^{-1}\big\|\le\frac{1}{\operatorname{dist}(\lambda,\operatorname{Sp}(T))}\le\frac{1}{|\operatorname{Im}\lambda|}.
       $$

??? proof "Problem 6.12 与定理 6.12.5 的证明"

    **证 Problem 6.12**：

    - $\Rightarrow$：设 $\lambda\in\operatorname{Sp}(T_\bullet)\subset\mathbb R^N$。对每个 $n\in\mathbb Z_+$，开球 $U_n=\{x\in\mathbb R^N:|x-\lambda|<1/n\}$ 的谱投影 $E_n=\mathbf 1_{U_n}(T_\bullet)\ne 0$，取单位向量 $\xi_n\in\operatorname{Ran}E_n$（$\|\xi_n\|=1$，其谱测度 $\mu_{\xi_n}$ 支撑在有界球 $U_n$ 内！）。因为在有界球 $U_n$ 上每个无界坐标函数 $|x_j|\le|\lambda_j|+1/n$ 有界，立即有 $\int_{\mathbb R^N}|x_j|^2\,\mathrm{d}\mu_{\xi_n}<\infty$，即 **$\xi_n\in\bigcap_{j=1}^N D(T_j)$**！且

      $$
      \sum_{j=1}^N\|(T_j-\lambda_j I)\xi_n\|^2=\int_{U_n}\sum_{j=1}^N|x_j-\lambda_j|^2\,\mathrm{d}\mu_{\xi_n}(x)\le\frac{1}{n^2}\|\xi_n\|^2=\frac{1}{n^2}\longrightarrow 0,
      $$

      这等价于每一项 $\|(T_j-\lambda_j I)\xi_n\|\to 0$。
    - $\Leftarrow$：设 $\lambda\in\mathbb C^N\setminus\operatorname{Sp}(T_\bullet)$。因为 $\operatorname{Sp}(T_\bullet)\subset\mathbb R^N$ 是 $\mathbb C^N$ 中的闭集，点 $\lambda$ 到闭集 $\operatorname{Sp}(T_\bullet)$ 的欧氏距离 $d:=\inf_{x\in\operatorname{Sp}(T_\bullet)}\big(\sum_{j=1}^N|x_j-\lambda_j|^2\big)^{1/2}>0$（若某个 $\lambda_j\notin\mathbb R$，仅虚部就贡献 $d\ge|\operatorname{Im}\lambda_j|>0$；若 $\lambda\in\mathbb R^N\setminus\operatorname{Sp}(T_\bullet)$，闭集外点距离亦严格正）。对任意 $\xi\in\bigcap_{j=1}^N D(T_j)$，向量谱测度 $\mu_\xi$ 在 $\mathbb R^N\setminus\operatorname{Sp}(T_\bullet)$ 上为零，故

      $$
      \sum_{j=1}^N\|(T_j-\lambda_j I)\xi\|^2=\int_{\operatorname{Sp}(T_\bullet)}\sum_{j=1}^N|x_j-\lambda_j|^2\,\mathrm{d}\mu_\xi(x)\ge d^2\|\xi\|^2,
      $$

      排除联合近似特征向量的存在。

    **证定理 6.12.5**：若 $\lambda\notin\operatorname{Sp}(T)$，令 $d=\operatorname{dist}(\lambda,\operatorname{Sp}(T))>0$，在 $\operatorname{Sp}(T)$ 上有界 Borel 函数 $r(x)=(\lambda-x)^{-1}$ 满足 $|r(x)|\le d^{-1}$ 且 $|x r(x)|=|\lambda r(x)-1|\le|\lambda|d^{-1}+1$ 亦有界！故 $r(T)\in\mathcal L(H)$，$\|r(T)\|\le d^{-1}$，$\operatorname{Ran}r(T)\subseteq D(T)$，且由无界与有界函数复合等式得 $(\lambda I-T)r(T)=I_H$ 及在 $D(T)$ 上 $r(T)(\lambda I-T)=I_{D(T)}$，即 $(\lambda I-T)^{-1}=r(T)\in\mathcal L(H)$。反之若 $\lambda\in\operatorname{Sp}(T)$，Problem 6.12 给出的单位向量列 $\|(\lambda I-T)\xi_n\|\to 0$ 使任何有界算子 $A$ 满足 $A(\lambda I-T)\xi_n\to 0\ne\xi_n$，不可能有处处定义有界逆。

## 6. 往年真题综合演练与免考延伸 { #section-6 }

!!! problem "习题 1（2026 春季期末真题 T2 节选，40 分大题核心）：无界函数演算与逐项代数运算的定义域真包含"

    在 $\mathcal H=L^2(\mathbb R_+,m)\oplus\ell^2(\mathbb Z_+)$ 上定义两个最大定义域乘法型无界算子：

    $$
    A(\xi,a):=\big(x\xi,\,(n a_n)_{n\ge 1}\big),\qquad B(\xi,a):=\big(x^2\xi,\,(-n a_n)_{n\ge 1}\big).
    $$

    1. 将 $A,B$ 实现为同一个测度空间上的实乘法算子，据此证明 $A,B$ 是强交换自伴算子，并直接写出联合谱 $\operatorname{Sp}(A,B)$。
    2. 令二元函数 $h(s,t)=t-s^2$，设 $C:=h(A,B)$ 为联合 Borel 函数演算给出的算子。分别求出 $D(C)$ 与逐项相减算子 $D(B-A^2)$，并证明严格包含关系 **$B-A^2\subsetneq C$**（即 $D(B-A^2)\subsetneq D(C)$）。
    3. 令 $r(s,t)=\dfrac{t-s^2}{1+2s^2}$，$R:=r(A,B)$。证明 $R\in\mathcal L(\mathcal H)$ 并写出 $\operatorname{Sp}(R)$（关于 $R$ 是否为紧算子的第 (5) 问见第八章 §2）。

??? proof "解"

    **(1)** 在不交并可测空间 $\Omega=\mathbb R_+\sqcup\mathbb Z_+$ 上配 $\sigma$-有限测度 $\nu=m\sqcup\#$（$\#$ 为 $\mathbb Z_+$ 上的计数测度），则自然有酉同构 $\mathcal H\simeq L^2(\Omega,\nu)$。定义两个实值可测函数

    $$
    f(\omega)=\begin{cases}x,&\omega=x\in\mathbb R_+,\\ n,&\omega=n\in\mathbb Z_+,\end{cases}\qquad
    g(\omega)=\begin{cases}x^2,&\omega=x\in\mathbb R_+,\\ -n,&\omega=n\in\mathbb Z_+.\end{cases}
    $$

    则 $A,B$ 恰为 $L^2(\Omega,\nu)$ 上的最大定义域实乘法算子 $M_f,M_g$！由定理 6.10.2，$A,B$ 是**强交换自伴算子**。
    由定理 6.10.10（本质值域公式）：在连续部分 $(\mathbb R_+,m)$ 上，$(f,g)(x)=(x,x^2)$ 的本质值域为抛物线右支 $\{(x,x^2):x\ge 0\}$；在离散部分 $(\mathbb Z_+,\#)$ 上每个单点测度为 $1>0$，本质值域为离散点集 $\{(n,-n):n\in\mathbb Z_+\}$，该集无有限聚点，并集已闭。故

    $$
    \operatorname{Sp}(A,B)=\big\{(x,x^2):x\ge 0\big\}\cup\big\{(n,-n):n\in\mathbb Z_+\big\}.
    $$

    **(2)（定义域相消放大效应——无界算子最经典的考题！）**：

    - 先算联合演算 $C=h(A,B)$：由定理 6.10.2，$C=M_{h\circ(f,g)}$。计算复合乘子 $(h\circ(f,g))(\omega)=g(\omega)-f(\omega)^2$：
      - 在 $\mathbb R_+$ 上：**$x^2-x^2\equiv 0$**（完全相消为零！）；
      - 在 $\mathbb Z_+$ 上：$-n-n^2=-(n^2+n)$。
      因此 $C(\xi,a)=\big(0,\,(-(n^2+n)a_n)_{n\ge 1}\big)$，其最大乘法定义域对第一分量 $\xi\in L^2(\mathbb R_+)$ **没有任何额外限制**：

      $$
      D(C)=L^2(\mathbb R_+,m)\oplus\left\{a\in\ell^2(\mathbb Z_+):\sum_{n=1}^\infty(n^2+n)^2|a_n|^2<\infty\right\}.
      $$

    - 再算代数差 $B-A^2$：由命题 6.2.19，$A^2=M_{f^2}$，故 $D(B-A^2)=D(B)\cap D(A^2)$。无论在 $D(B)$ 还是 $D(A^2)$ 中，第一分量都要求 **$x^2\xi\in L^2(\mathbb R_+,m)$**！而在离散分量上，$|n|\le n^2\le n^2+n\le 2n^2$，故 $\sum n^2|a_n|^2<\infty$ 且 $\sum n^4|a_n|^2<\infty\iff\sum(n^2+n)^2|a_n|^2<\infty$。于是

      $$
      D(B-A^2)=\big\{\xi\in L^2(\mathbb R_+,m):x^2\xi\in L^2(\mathbb R_+,m)\big\}\oplus\left\{a\in\ell^2(\mathbb Z_+):\sum_{n=1}^\infty(n^2+n)^2|a_n|^2<\infty\right\}.
      $$

    取 $\xi_0(x)=(1+x)^{-1}\in L^2(\mathbb R_+,m)$，显然 $x^2\xi_0(x)\notin L^2(\mathbb R_+,m)$，故 $(\xi_0,0)\in D(C)\setminus D(B-A^2)$！而在 $D(B-A^2)$ 上两者作用相同，因此严格有 $D(B-A^2)\subsetneq D(C)$ 及 $B-A^2\subsetneq C$。

    **(3)** 复合乘子 $(r\circ(f,g))(\omega)$ 在 $\mathbb R_+$ 上恒为 $0$，在 $\mathbb Z_+$ 上取有界数列 $\lambda_n:=-\frac{n^2+n}{1+2n^2}$（满足 $|\lambda_n|\le 1$，例如 $n=1$ 时 $-\frac23$，且 $\lim_{n\to\infty}\lambda_n=-\frac12$）。因乘子在 $\Omega$ 上有界，$R=M_{r\circ(f,g)}\in\mathcal L(\mathcal H)$！连续分量贡献特征值 $0$，离散分量贡献特征值 $\{-\frac{n^2+n}{1+2n^2}:n\in\mathbb Z_+\}$ 及其聚点 $-\frac12$，故

    $$
    \operatorname{Sp}(R)=\{0\}\cup\left\{-\frac{n^2+n}{1+2n^2}:n\in\mathbb Z_+\right\}\cup\left\{-\frac12\right\}.
    $$

!!! problem "习题 2（2025 秋季期末真题 T2）：分数幂定义域包含与任意小相对界估计"

    设 $T$ 是 $H$ 上的正自伴算子（即 $T=T^*\ge 0$，$\operatorname{Sp}(T)\subseteq[0,\infty)$），$0\le r<1$（其中 $T^r:=x^r(T)$）。证明 $D(T)\subseteq D(T^r)$，且对任意给定的 $a>0$，存在 $b>0$ 使得对一切 $\xi\in D(T)$ 成立

    $$
    \|T^r\xi\|^2\le a^2\|T\xi\|^2+b^2\|\xi\|^2.
    $$

??? proof "解"

    因 $T$ 正自伴，其谱测度 $\mu_\xi$ 对每个 $\xi\in H$ 支撑在 $\operatorname{Sp}(T)\subseteq[0,\infty)$ 上。

    - 若 $r=0$，则 $T^0=I$，$D(T^0)=H\supseteq D(T)$，任给 $a>0$ 直接取 $b=1$ 即有 $\|\xi\|^2\le a^2\|T\xi\|^2+\|\xi\|^2$。
    - 若 $0<r<1$，考察实变量 $x\ge 0$ 上的非负函数 $x^{2r}$ 与 $a^2 x^2$（固定任意 $a>0$）。因为指数 $2r<2$，当 $x\to+\infty$ 时 $\lim_{x\to+\infty}(x^{2r}-a^2 x^2)=-\infty$，而在连续闭区间上连续函数有上界（亦可用带权 Young 不等式 $x^{2r}=(a^{2r}x^{2r})\cdot a^{-2r}\le r(a^2 x^2)+(1-r)a^{-2r/(1-r)}$），故存在常数 $b>0$（例如 $b=(1-r)^{1/2}a^{-r/(1-r)}>0$），使得在**全部 $x\in[0,\infty)$ 上逐点成立标量不等式**：

      $$
      x^{2r}\le a^2 x^2 + b^2\qquad(\forall x\ge 0)!
      $$

    现在任取 $\xi\in D(T)$。按无界 Borel 函数演算的定义域公式（定理 6.10.1），$\xi\in D(T)$ 意味着 $\int_{[0,\infty)}x^2\,\mathrm{d}\mu_\xi(x)=\|T\xi\|^2<\infty$。对上述标量不等式关于正测度 $\mu_\xi$ 积分：

    $$
    \int_{[0,\infty)}x^{2r}\,\mathrm{d}\mu_\xi(x)\le a^2\int_{[0,\infty)}x^2\,\mathrm{d}\mu_\xi(x)+b^2\int_{[0,\infty)}1\,\mathrm{d}\mu_\xi(x)=a^2\|T\xi\|^2+b^2\|\xi\|^2<\infty!
    $$

    积分有限首先证明了 $\xi\in D(T^r)$（即 $D(T)\subseteq D(T^r)$），其次左端恰等于 $\|T^r\xi\|^2$，不等式同步证毕。

??? note "延伸阅读（非期末考纲）：实结构配对亏空间（§6.11）与强预解式收敛（§6.12.6–6.12.7）"

    <span id="topic-6-11-1"></span>

    - **实结构（反酉共轭对合）自动保证 $n_+=n_-$（定理 6.11.1）**：若 $H$ 上存在反酉算子 $C$（共轭线性满射且 $\langle C\xi,C\eta\rangle=\overline{\langle\xi,\eta\rangle}$）满足 $C^2=I$，$C(D(T))\subseteq D(T)$ 且在 $D(T)$ 上 $TC=CT$（例如 $L^2(\Omega)$ 上实系数对称微分算子如 $-\Delta+V(x)$ 配逐点复共轭 $(Cf)(x)=\overline{f(x)}$，或第四章实矩 Hamburger 问题在多项式上的系数共轭），则因反线性把 $+i$ 变为 $-i$，有 $C(T+iI)=(T-iI)C$，从而 $C$ 将正亏空间 $N_+$ 反酉双射到负亏空间 $N_-$，故 $n_+=n_-$，**必然存在自伴扩张**。
    - **强预解式收敛（定义 6.12.6–推论 6.12.7）**：自伴算子网 $T_\alpha$ 称为**强预解式收敛**于自伴算子 $T$，若 $U_{T_\alpha}\xrightarrow{\mathrm{SOT}}U_T$（等价于在某个/一切非实数 $z\in\mathbb C\setminus\mathbb R$ 处 $(zI-T_\alpha)^{-1}\xrightarrow{\mathrm{SOT}}(zI-T)^{-1}$）。利用 $(zI-t)^{-1}$ 及其共轭生成的星子代数在 $C_0(\mathbb R)$ 中一致稠密，强预解式收敛自动推出对一切有界连续函数 $f\in C_b(\mathbb R)$ 有 $f(T_\alpha)\xrightarrow{\mathrm{SOT}^*}f(T)$。

[返回目录](index.md){ .md-button }
