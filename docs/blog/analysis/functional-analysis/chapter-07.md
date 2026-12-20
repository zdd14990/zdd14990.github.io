---
title: 第七章：无界自伴算子的构造、Stone 定理与调和分析
date: 2026-10-04
updated: 2026-12-20
description: 利用图投影构造正自伴算子 T*T、极分解与 Laplacian，以伴随稠定证明抽象梯度可闭与 Friedrichs 扩张，建立紧支连续向量积分、Stone 定理、群不变核心、指数族稠密性、平均遍历定理与 Bochner 定理。
hide:
  - navigation
categories:
  - 分析
  - 泛函分析
tags:
  - functional-analysis
  - spectral-theory
  - fourier-analysis
  - course
---

# 第七章：无界自伴算子的构造、Stone 定理与调和分析 { #chapter-07 }

第六章说明只有**自伴**算子才能进入谱定理，但面对偏微分算子 $-\Delta$ 或连续时间演化群 $U(t)$，自伴定义域究竟从何而来？本章给出两条系统的生成路线：一条是**变分/几何路线**，通过闭算子的图投影 $\Pi_T$ 构造正自伴算子 $T^*T$ 与抽象梯度的 Friedrichs 扩张，直接落地为开集上的 Dirichlet 与 Neumann Laplacian；另一条是**演化/调和分析路线**，用 Stone 定理建立强连续酉群与强交换自伴生成元的一一对应，把微分算子本质自伴性、指数族稠密性、平均遍历定理与 Bochner 定理串联成一体。

## 1. 正算子、图投影、极分解与 Laplacian（§7.1） { #topic-7-1-1 }

!!! note "本章考纲范围与复习主线"

    - **总体要求**：考纲说明本章旨在展示前六章理论的具体应用，**对大定理主要考查能否熟练运用结论，对证明细节的要求有明确精简**：
      1. **§7.1（非常核心）**：掌握 $T$ 闭稠定 $\implies T^*T$ 正自伴且 $D(T^*T)$ 是 $D(T)$ 的核心，理解讲义**通过图投影 $\Pi_T$ 及其有界伴随 $\Pi_T^*$（此处体现 Riesz–Fréchet 定理！）来证明的思路**，掌握极分解与 Dirichlet/Neumann Laplacian 构造；
      2. **§7.2**：知道“任意正 Hermitian 算子存在正自伴扩张，构造方法是抽象梯度算子”，理解**利用“可闭 $\iff$ 伴随稠定”三行证明抽象梯度可闭的简洁思想**，掌握 §7.2.2 开头的 **Friedrichs 扩张定义（定义 7.2.6）**（具体证明细节及 §7.2.2 其余内容不考）；
      3. **§7.A.1**：只需掌握如何用有界长方体上的 **Riemann 和**定义紧支集连续向量值函数 $f\in C_c(\mathbb R^N,H)$ 的积分及基本性质（§7.A.2–7.A.4 Bochner 积分不考）；
      4. **§7.3（Stone 定理）**：结论必会；证明上**必会正向（由 $T_\bullet$ 构造强连续酉表示）**、**逆向第 2 步抽象卷积**（平滑与近似恒等逼近）、知道逆向第 3 步原型是 $\mathbb R$ 上 $-i\,\mathrm d/\mathrm dx$ 本质自伴，以及完成最后一步的 **定理 7.3.13 中 (1)$\iff$(4) 的等价性**；
      5. **§7.4**：只需掌握 **定理 7.4.7**（Fourier 变换 $L^1\to C_0$ 的 $*$-同态基本性质）；
      6. **§7.6**：掌握“$e^{it\cdot T_\bullet}$ 下不变的稠密子域是核心”这一**结论及其对微分算子本质自伴性的应用**（证明不考）；
      7. **§7.7**：掌握 **§7.7.1 有限 Borel 测度下 $\operatorname{Span}\{e_t\}$ 在 $L^2(\mathbb R^N,\mu)$ 中稠密**（推荐掌握简短直接的**函数论证法**，掌握后可跳过 §7.5）及唯一例外必考点 **命题 7.7.9（可对角化算子的本质自伴性与函数演算）**；
      8. **波浪线重点题**：**Problem 7.9（连续平均遍历定理）** 与 **Problem 7.10（Bochner 定理）**。
    - **免考延伸**：§7.2.2 余部、§7.5（若已会 $e_t$ 稠密性的其他证法）、§7.7.2–7.7.3 余部、§7.8（$L^2$ Fourier 理论）、§7.9（算子扰动 Kato–Rellich）及 §7.A.2–7.A.4 不在期末考试范围内，收束于 §8 折叠框。

!!! definition "定义与判据：无界正算子与满射自伴判据（定义 7.1.1, 命题 7.1.2, 引理 7.10.3）"

    设 $A:H\supset D(A)\to H$ 稠密定义。称 $A$ 为**正算子**（$A\ge 0$），若对一切 $\xi\in D(A)$ 有 $\langle\xi,A\xi\rangle\ge 0$（在复 Hilbert 空间上，在 $D(A)$ 内用极化公式立知正算子自动是对称/Hermitian 算子！）。若存在 $c\in\mathbb R$ 使 $A+cI\ge 0$，称 $A$ **下有界**。

    - **对称满射即自伴（引理 7.10.3）**：若稠定对称算子 $S$ 满足 **$\operatorname{Ran}S=H$**，则 **$S$ 自动自伴**！（证明仅三行：任取 $y\in D(S^*)$，由满射取 $x\in D(S)$ 使 $Sx=S^*y$；因 $S\subseteq S^*$，有 $y-x\in\ker S^*=(\operatorname{Ran}S)^\perp=H^\perp=\{0\}$，故 $y=x\in D(S)$，$S^*=S$。）
    - **正自伴满射判据（命题 7.1.2）**：固定任意 $\lambda>0$，以下三条等价：

      $$
      A\text{ 正且自伴}\iff A\text{ 自伴且 }\operatorname{Sp}(A)\subseteq[0,\infty)\iff A\ge 0\text{ 且 }\operatorname{Ran}(\lambda I+A)=H!
      $$

      （证明：自伴时由第六章谱积分得前两条等价，且 $(\lambda+x)^{-1}$ 在 $[0,\infty)$ 上有界给出 $\lambda I+A$ 满射；反之若 $A\ge 0$ 且 $\lambda I+A$ 满射，因 $\lambda I+A$ 对称且满射，由引理 7.10.3 立知 $\lambda I+A$ 自伴，减去有界自伴 $\lambda I$（Problem 6.1(2)）即得 $A$ 自伴！）

对于有界算子 $T\in\mathcal L(H,K)$，$T^*T$ 显然正自伴；对于**无界闭稠定算子** $T:H\supset D(T)\to K$，单靠公式甚至看不出 $D(T^*T)=\{\xi\in D(T):T\xi\in D(T^*)\}$ 里有没有非零向量！下面这个定理是整章构造自伴 Laplacian 的基石：

!!! theorem "定理：闭算子产生正自伴的 $T^*T$ 与核心性质（定义 7.1.6, 定理 7.1.7）"

    设 $T:H\supset D(T)\to K$ **稠密定义且闭**。定义复合算子 $T^*T$（$D(T^*T)=\{\xi\in D(T):T\xi\in D(T^*)\}$）。则：

    1. **$T^*T$ 是 $H$ 上的正自伴算子**（特别地，$D(T^*T)$ 在 $H$ 中稠密），且 $(I+T^*T)^{-1}\in\mathcal L(H)$ 满足 $\|(I+T^*T)^{-1}\|\le 1$；
    2. **$D(T^*T)$ 是 $T$ 的核心（core）**，即 $D(T^*T)$ 在图范数 $\|\xi\|_T=\sqrt{\|\xi\|^2+\|T\xi\|^2}$ 下在 $D(T)$ 中稠密！

??? proof "证明思路（重点理解讲义的图投影 $\Pi_T$ 几何法及其与双线性型 Riesz–Fréchet 定理的对应）"

    因为 $T$ 是闭算子，其图 $G(T)=\{\xi\oplus T\xi:\xi\in D(T)\}\subset H\oplus K$ 本身就是一个完备的 **Hilbert 空间**！考虑把图向量投回第一分量的**图投影算子**：

    $$
    \Pi_T:G(T)\longrightarrow H,\qquad \Pi_T(\xi\oplus T\xi):=\xi.
    $$

    显然 $\Pi_T$ 线性、单射、有界（$\|\Pi_T(\xi\oplus T\xi)\|_H^2=\|\xi\|^2\le\|\xi\|^2+\|T\xi\|^2=\|\xi\oplus T\xi\|_{G(T)}^2$，即 $\|\Pi_T\|\le 1$），且像集 $\operatorname{Ran}\Pi_T=D(T)$ 在 $H$ 中稠密。

    - **关键点（考纲点名洞察：Riesz–Fréchet 定理藏在哪里？）**：因为 $G(T)$ 和 $H$ 都是 Hilbert 空间且 $\Pi_T\in\mathcal L(G(T),H)$ 有界，第三章定理 3.5.6 保证 $\Pi_T$ **存在处处定义的有界伴随算子 $\Pi_T^*\in\mathcal L(H,G(T))$**——而“有界算子存在处处定义的有界伴随”这件事本身正是 **Riesz–Fréchet 表示定理**的推论（且与之等价）！
    - 由有界算子核像正交关系：$\Pi_T$ 值域稠密 $\implies\ker\Pi_T^*=\{0\}$（$\Pi_T^*$ 单射）；$\Pi_T$ 单射 $\implies\overline{\operatorname{Ran}\Pi_T^*}=(\ker\Pi_T)^\perp=G(T)$（**$\operatorname{Ran}\Pi_T^*$ 在图空间 $G(T)$ 中稠密**！）。
    - 计算 $\Pi_T^*y$ 是什么：对任意 $y\in H$，设 $\Pi_T^*y=u\oplus Tu\in G(T)$（其中 $u=\Pi_T(\Pi_T^*y)\in D(T)$）。对一切图向量 $\xi\oplus T\xi\in G(T)$，伴随恒等式 $\langle\xi\oplus T\xi,\Pi_T^*y\rangle_{G(T)}=\langle\Pi_T(\xi\oplus T\xi),y\rangle_H$ 展开正是：

      $$
      \langle\xi,u\rangle_H+\langle T\xi,Tu\rangle_K=\langle\xi,y\rangle_H\qquad(\forall\xi\in D(T))\quad\Longleftrightarrow\quad
      \langle T\xi,Tu\rangle_K=\langle\xi,y-u\rangle_H!
      $$

      按 $T^*$ 的定义，右式一字不差表明 **$Tu\in D(T^*)$ 且 $T^*(Tu)=y-u$**，即 **$u\in D(T^*T)$ 且 $(I+T^*T)u=y$**！（讲义中亦等价记无界双射 $\Psi=\Pi_T^{-1}:D(T)\to G(T)$，用伴随运算写出 $\Psi^*\Psi=I+T^*T$ 与 $(I+T^*T)^{-1}=\Pi_T\Pi_T^*$。）
    - **一步双收**：
      1. 对任意 $y\in H$ 都找到了 $u=\Pi_T\Pi_T^*y\in D(T^*T)$ 使 $(I+T^*T)u=y$，故 **$I+T^*T$ 满射**！又对 $\xi\in D(T^*T)$ 有 $\langle\xi,T^*T\xi\rangle=\|T\xi\|^2\ge 0$（先由满射知 $D(T^*T)=\operatorname{Ran}(\Pi_T\Pi_T^*)$：因为 $\Pi_T\Pi_T^*$ 自伴且 $\ker(\Pi_T\Pi_T^*)=\ker\Pi_T^*=\{0\}$，故 **$D(T^*T)$ 在 $H$ 中稠密**！），由命题 7.1.2（取 $\lambda=1$）立得 **$T^*T$ 正自伴**！
      2. 图映射 $\xi\mapsto\xi\oplus T\xi$ 把 $D(T^*T)=\operatorname{Ran}(\Pi_T\Pi_T^*)$ 精确映为 $\operatorname{Ran}\Pi_T^*\subset G(T)$，而上面已证 $\operatorname{Ran}\Pi_T^*$ 在 $G(T)$ 中稠密，这正是说 **$D(T^*T)$ 在图范数下在 $D(T)$ 中稠密，即 $D(T^*T)$ 是 $T$ 的核心**！

    *(与他书双线性型证法的对照)*：许多 PDE 教材把 $V=(D(T),\langle\cdot,\cdot\rangle_T)$ 当作 Hilbert 空间，直接对有界泛函 $\xi\mapsto\langle\xi,y\rangle_H$ 用 Riesz–Fréchet 定理解变分方程 $\langle\xi,u\rangle+\langle T\xi,Tu\rangle=\langle\xi,y\rangle$。对比上面两行算式可见，变分法解出的 $u$ 恰等于 $\Pi_T\Pi_T^*y$，两种视角通过 $\Pi_T^*$ 完全等价！

有了 $T^*T$ 正自伴与核心性质，无界闭算子的**极分解**和开集上的两种自伴 **Laplacian** 迎刃而解：

!!! theorem "定理：闭算子的极分解与 Dirichlet / Neumann Laplacian（定理 7.1.11, 定义 7.1.12, 注 7.1.13）"

    1. **极分解（定理 7.1.11）**：设 $T:H\supset D(T)\to K$ 稠密定义且闭，定义其模算子为正自伴平方根 $|T|:=(T^*T)^{1/2}$。则 **$D(T)=D(|T|)$**，对一切 $\xi\in D(T)$ 有 $\|T\xi\|=\||T|\xi\|$（从而两者图内积完全相同），且存在**唯一**的以 $\overline{\operatorname{Ran}|T|}$ 为源空间的部分等距算子 $U\in\mathcal L(H,K)$（第五章 $\dagger$ 题 5.2），使得

       $$
       T=U|T|.
       $$

    2. **Dirichlet 与 Neumann Laplacian（定义 7.1.12, 注 7.1.13）**：设 $\Omega\subset\mathbb R^N$ 为非空开集。沿用第六章 §2.2 的闭梯度 $G=\overline{\nabla_0}:L^2(\Omega)\supset H_0^1(\Omega)\to L^2(\Omega)^N$ 与闭散度 $D=\overline{\operatorname{div}_0}:L^2(\Omega)^N\to L^2(\Omega)$（注意 $D^*=(\operatorname{div}_0)^*$ 也是稠密定义的闭算子，定义域为 $H^1(\Omega)$，$D^*u=-\nabla u$）。定义

       $$
       -\Delta_D:=G^*G,\qquad -\Delta_N:=D D^*=(D^*)^* D^*.
       $$

       由定理 7.1.7，**$-\Delta_D$ 与 $-\Delta_N$ 均为 $L^2(\Omega)$ 上的正自伴算子**（即 $\Delta_D,\Delta_N$ 负自伴），在 $C_c^\infty(\Omega)$ 上均作用为 $-\sum_{j=1}^N\partial_j^2$；且由极分解 (1) 知它们正平方根的定义域精确恢复两个一阶 Sobolev 能量空间：

       $$
       D\big(\sqrt{-\Delta_D}\big)=D(G)=H_0^1(\Omega),\qquad D\big(\sqrt{-\Delta_N}\big)=D(D^*)=H^1(\Omega)!
       $$

??? proof "极分解证明"

    令 $B=|T|=(T^*T)^{1/2}$。由第六章无界 Borel 演算复合与幂等式，$B^2=T^*T$，且在 $B$ 的乘法模型中一眼看出 $\{x\in L^2:(1+x^4)|x|^0\implies x^2\xi\in L^2\}$（或有界谱截断 $\mathbf 1_{[0,n]}(B)$）是 $B$ 的核心，即 $D(T^*T)=D(B^2)$ 同时是闭算子 $T$（定理 7.1.7）和闭算子 $B$ 的**共同核心**！在这个共同核心 $D(T^*T)$ 上，

    $$
    \|B\xi\|^2=\langle B\xi,B\xi\rangle=\langle\xi,B^2\xi\rangle=\langle\xi,T^*T\xi\rangle=\|T\xi\|^2.
    $$

    因此 $T$ 与 $B$ 在 $D(T^*T)$ 上的图范数完全恒等！既然 $D(T)$ 和 $D(B)$ 分别是 $D(T^*T)$ 对同一个图范数的完备闭包，必有 $D(T)=D(B)$ 且在全定义域上 $\|T\xi\|=\|B\xi\|$。于是映射 $B\xi\mapsto T\xi$（$\xi\in D(B)$）良定义且线性等距，唯一延拓到 $\overline{\operatorname{Ran}B}$ 并在 $(\operatorname{Ran}B)^\perp$ 上取 $0$，即得唯一源空间为 $\overline{\operatorname{Ran}B}$ 的部分等距 $U\in\mathcal L(H,K)$ 满足 $T=UB$。

## 2. 抽象梯度可闭性与 Friedrichs 扩张（§7.2） { #topic-7-2-1 }

第六章看到并非每个对称算子都有自伴扩张（如半直线上的 $-i\,\mathrm d/\mathrm dx$ 亏指数为 $(1,0)$）。但若对称算子 $A$ **是正算子（或下有界算子）**，它**永远**存在一个保持同样下界的典范正自伴扩张——**Friedrichs 扩张**！考纲只要求掌握其构造思想、**抽象梯度可闭的三行伴随稠定证明**以及定义 7.2.6。

!!! theorem "定义与定理：抽象梯度算子、三行可闭性证明与 Friedrichs 扩张（§7.2.1–定义 7.2.6）"

    设 $A:H\supset D(A)\to H$ 是稠密定义的**正（对称）无界算子**（$\langle\xi,A\xi\rangle\ge 0,\ \forall\xi\in D(A)$）。

    1. **抽象梯度的定义与存在性（定义 7.2.1, 引理 7.2.2, 定理 7.2.5）**：称取值于某 Hilbert 空间 $K$ 的算子 $T:H\supset D(T)\to K$ 为 $A$ 的一个**抽象梯度算子**，若 $D(T)=D(A)$ 且对一切 $\xi,\eta\in D(A)$ 满足

       $$
       \langle T\xi,T\eta\rangle_K=\langle\xi,A\eta\rangle_H\qquad\text{（等价于在初始域条件下 }A\subseteq T^*T\text{，进而 }A=T^*T|_{D(A)}\text{）}.
       $$

       **存在性构造**：在 $D(A)$ 上取正半双线性形式 $\omega_A(\xi,\eta):=\langle\xi,A\eta\rangle_H$，由第三章练习 3.2.2 商掉零空间 $\mathcal N=\{\xi\in D(A):\langle\xi,A\xi\rangle=0\}$ 并取 Hilbert 完备化 $K:=\overline{D(A)/\mathcal N}$（Problem 3.2），令 $T\xi:=\xi+\mathcal N\in K$ 即是一个抽象梯度！
    2. **抽象梯度必可闭（命题 7.2.3，考纲点名欣赏的三行证法）**：$A$ 的**任意**抽象梯度算子 $T:H\supset D(A)\to K$ 都可闭！
    3. **Friedrichs 扩张定义（定义 7.2.6）**：设 $T$ 是 $A$ 的任一抽象梯度算子（可闭，闭包 $\overline T$ 闭稠定）。由定理 7.1.7，

       $$
       A_F:=(\overline T)^*\overline T
       $$

       是 $H$ 上的**正自伴算子**，满足 $A\subseteq A_F$，且与抽象梯度 $T$ 的具体选取无关（任意两个抽象梯度由部分等距 $S=UT$ 相连，使 $(\overline S)^*\overline S=(\overline T)^*U^*U\overline T=(\overline T)^*\overline T$）。称 $A_F$ 为正算子 $A$ 的 **Friedrichs 扩张**（例如开集 $\Omega$ 上初始算子 $-\Delta|_{C_c^\infty(\Omega)}$ 以 $\nabla_0$ 为具体梯度，其 Friedrichs 扩张正是 Dirichlet Laplacian $-\Delta_D=G^*G$！）。

??? proof "命题 7.2.3 的讲义三行证明（利用“可闭 $\iff$ 伴随稠定”，无需追踪收敛序列！）"

    设 $T:H\supset D(A)\to K$ 是 $A$ 的抽象梯度算子。按第六章定理 6.6.9，要证 $T$ 可闭，只需证伴随算子定义域 **$D(T^*)$ 在 $K$ 中稠密**：

    1. 对任意 $\eta\in D(T)=D(A)$，由抽象梯度恒等式，对一切 $\xi\in D(T)$ 有 $\langle T\eta,T\xi\rangle_K=\langle A\eta,\xi\rangle_H$；按伴随定义，这说明 $T\eta\in D(T^*)$（且 $T^*(T\eta)=A\eta$），故 **$\operatorname{Ran}T\subseteq D(T^*)$**！
    2. 由第六章命题 6.6.11（核像正交），**$(\operatorname{Ran}T)^\perp=\ker T^*\subseteq D(T^*)$**！
    3. 因为 $D(T^*)$ 是线性子空间，它同时包含 $\operatorname{Ran}T$ 与 $(\operatorname{Ran}T)^\perp$，从而包含和空间 $\operatorname{Ran}T+(\operatorname{Ran}T)^\perp$。而在 Hilbert 空间 $K$ 中，$\overline{\operatorname{Ran}T+(\operatorname{Ran}T)^\perp}=\overline{\operatorname{Ran}T}\oplus(\operatorname{Ran}T)^\perp=K$！

    故 $D(T^*)$ 在 $K$ 中稠密，由定理 6.6.9 立得 $T$ 可闭！（对比许多教材在形式完备化空间中追踪 $\xi_n\to 0,\ T\xi_n\to v$ 的 Cauchy 列论证，此证法将可闭性归结为两行集合包含，干净利落。）

## 3. 紧支集连续向量值函数的 Riemann 积分（§7.A.1） { #topic-7-A-1 }

在接下来证明 Stone 定理的抽象卷积、卷积代数表示以及连续平均遍历定理时，都要对形如 $t\mapsto\varphi(t)U(t)\xi$ 的 Hilbert 空间值连续函数积分。考纲明确指出：**只需掌握 §7.A.1 中用有界长方体上的 Riemann 和定义 $f\in C_c(\mathbb R^N,H)$ 的积分及基本性质就足够了**（无需动用 §7.A.2–7.A.4 的抽象 Bochner 可测性理论）。

!!! theorem "定义与命题：紧支集连续向量函数 $C_c(\mathbb R^N,H)$ 的 Riemann 积分及性质（§7.A.1）"

    设 $H,K$ 为 Hilbert 空间，$f\in C_c(\mathbb R^N,H)$（连续且支集 $\operatorname{supp}f$ 紧）。取包含 $\operatorname{supp}f$ 的闭长方体 $Q=\prod_{k=1}^N[a_k,b_k]\subset\mathbb R^N$。对 $Q$ 的长方体网格分割 $\mathcal P=\{Q_j\}$（记最大边长网格直径 $|\mathcal P|=\max_j\operatorname{diam}(Q_j)$，体积 $|Q_j|=m(Q_j)$）及样本点 $x_j\in Q_j$，构造向量值 Riemann 和

    $$
    S(f;\mathcal P,\{x_j\}):=\sum_j f(x_j)\,|Q_j|\in H.
    $$

    1. **存在唯一性**：当 $|\mathcal P|\to 0$ 时，$S(f;\mathcal P,\{x_j\})$ 在 $H$ 的范数下收敛于与外包长方体 $Q$ 及样本点无关的唯一向量，定义为 $\int_{\mathbb R^N}f(x)\,\mathrm{d}x\in H$。
    2. **基本性质（全部由有限 Riemann 和取极限直接继承）**：
       - **线性与平移不变性**：关于 $f$ 线性，且 $\int_{\mathbb R^N}f(x-y)\,\mathrm{d}x=\int_{\mathbb R^N}f(x)\,\mathrm{d}x$；
       - **范数三角不等式**：

         $$
         \left\|\int_{\mathbb R^N}f(x)\,\mathrm{d}x\right\|_H\le \int_{\mathbb R^N}\|f(x)\|_H\,\mathrm{d}x;
         $$

       - **与有界算子（特别内积泛函）交换**：对任意 $B\in\mathcal L(H,K)$（及 $\eta\in H$），

         $$
         B\left(\int_{\mathbb R^N}f(x)\,\mathrm{d}x\right)=\int_{\mathbb R^N}B\big(f(x)\big)\,\mathrm{d}x,\qquad
         \left\langle\eta,\int_{\mathbb R^N}f(x)\,\mathrm{d}x\right\rangle=\int_{\mathbb R^N}\langle\eta,f(x)\rangle\,\mathrm{d}x;
         $$

       - **$C_c$ 控制收敛**：若 $(f_n)\subset C_c(\mathbb R^N,H)$ 逐点收敛于 $f\in C_c(\mathbb R^N,H)$ 且存在 $g\in L^1(\mathbb R^N)$ 使 $\|f_n(x)\|_H\le g(x)$，则 $\|\int f_n-\int f\|_H\le\int\|f_n-f\|_H\to 0$。

??? proof "证明"

    **(1)** 因 $f$ 连续且紧支集，它在紧集 $Q$ 上**一致连续**：任给 $\varepsilon>0$，存在 $\delta>0$ 使 $|x-y|<\delta\implies\|f(x)-f(y)\|_H<\varepsilon/|Q|$。对任意两个直径 $|\mathcal P_1|,|\mathcal P_2|<\delta$ 的分割，取它们的公共加细分割 $\mathcal P=\mathcal P_1\vee\mathcal P_2=\{R_\alpha\}$。由于每一块 $Q_j$ 的体积等于所含细块体积之和 $|Q_j|=\sum_{R_\alpha\subset Q_j}|R_\alpha|$，且对 $R_\alpha\subset Q_j$ 及样本点 $y_\alpha\in R_\alpha,\ x_j\in Q_j$ 有 $|x_j-y_\alpha|\le\operatorname{diam}(Q_j)<\delta$，三角不等式直接给出

    $$
    \big\|S(f;\mathcal P_1)-S(f;\mathcal P)\big\|_H\le\sum_j\sum_{R_\alpha\subset Q_j}\|f(x_j)-f(y_\alpha)\|_H\,|R_\alpha|<\frac{\varepsilon}{|Q|}\sum_\alpha|R_\alpha|=\varepsilon.
    $$

    对 $\mathcal P_2$ 同理，故 $\|S(f;\mathcal P_1)-S(f;\mathcal P_2)\|_H<2\varepsilon$！在完备空间 $H$ 中，这表明当 $|\mathcal P|\to 0$ 时 Riemann 和构成 Cauchy 网，极限唯一存在；加大长方体 $Q$ 只在 $\operatorname{supp}f$ 外添零项，不改变极限。

    **(2)** 对每个有限 Riemann 和，三角不等式给出 $\|\sum_j f(x_j)|Q_j|\|_H\le\sum_j\|f(x_j)\|_H|Q_j|$；当 $|\mathcal P|\to 0$ 时，左端按 $H$ 范数趋于 $\|\int f\|_H$，右端是标量连续函数 $x\mapsto\|f(x)\|_H\in C_c(\mathbb R^N,\mathbb R)$ 的普通标量 Riemann 和，趋于 $\int_{\mathbb R^N}\|f(x)\|_H\,\mathrm{d}x$！有界线性算子 $B$ 与内积连续，可直接搬进有限和再取极限 $B(\lim\sum f(x_j)|Q_j|)=\lim\sum B(f(x_j))|Q_j|$。控制收敛只需对标量可测函数列 $\|f_n(x)-f(x)\|_H\le 2g(x)\in L^1$ 用第一章标量 Lebesgue 控制收敛定理，配合已证范数界 $\|\int(f_n-f)\|_H\le\int\|f_n-f\|_H\to 0$ 一步即得。（有界区间 $[a,b]$ 上的连续向量函数 $t\mapsto U(t)\xi$ 在 $[a,b]$ 上的 Riemann 积分 $\int_a^b U(t)\xi\,\mathrm{d}t$ 完全同理。）

## 4. Stone 定理、抽象卷积与强交换群判据（§7.3） { #topic-7-3-1 }

在量子力学与演化 PDE 中，时间演化 $U(t)$ 是保持概率/能量范数的单参数强连续酉群（$U(t+s)=U(t)U(s)$，$U(0)=I$，且对每个 $\xi\in H$，$t\mapsto U(t)\xi$ 范数连续）。**Stone 定理**断言：强连续 $\mathbb R^N$-酉表示与 $N$ 个强交换无界自伴生成元一一对应。

!!! theorem "定理：Stone 定理及强交换酉群判据（定理 7.3.3, 引理 7.3.8–7.3.10, 定理 7.3.13）"

    1. **Stone 一一对应（定理 7.3.3）**：Hilbert 空间 $H$ 上 $\mathbb R^N$ 的强连续酉表示 $U:\mathbb R^N\to\mathcal L(H)$ 与 $H$ 上 $N$ 个两两强交换的自伴算子组 $T_\bullet=(T_1,\ldots,T_N)$ 通过联合 Borel 函数演算一一对应：

       $$
       U(t)=e^{it\cdot T_\bullet}=e^{i(t_1 T_1+\cdots+t_N T_N)}\qquad(t=(t_1,\ldots,t_N)\in\mathbb R^N).
       $$

       其中第 $j$ 个**无穷小生成元** $T_j$ 的定义域与作用由原点处的范数导数唯一确定：

       $$
       D(T_j)=\left\{\xi\in H:\lim_{s\to 0}\frac{U(s e_j)\xi-\xi}{s}\text{ 在 }H\text{ 中存在}\right\},\qquad iT_j\xi=\lim_{s\to 0}\frac{U(s e_j)\xi-\xi}{s}.
       $$

    2. **强交换与酉群交换的等价性（定理 7.3.13 的 (1)$\iff$(4)，考纲指定掌握）**：对两个无界自伴算子 $T_1,T_2$，

       $$
       T_1,T_2\text{ 强交换}\quad\Longleftrightarrow\quad \forall t,s\in\mathbb R,\ e^{itT_1}e^{isT_2}=e^{isT_2}e^{itT_1}.
       $$

??? proof "考纲要求掌握的核心证明环节（正向完整证明 + 逆向抽象卷积 + 定理 7.3.13 (1)$\iff$(4)）"

    **一、正向证明：给定强交换自伴算子组 $T_\bullet$，构造强连续酉表示（必会！）**

    对每个 $t\in\mathbb R^N$，函数 $e_t(x)=e^{it\cdot x}\in\mathrm{Bor}_b(\mathbb R^N)$ 满足 $|e_t(x)|=1$、$e_0(x)=1$、$e_{t+s}(x)=e_t(x)e_s(x)$、$\overline{e_t(x)}=e_{-t}(x)$。由第六章联合 Borel 函数演算的有界部分是含幺星代数同态，令 $U(t):=e_t(T_\bullet)$，立刻得到 $U(0)=I$、$U(t+s)=U(t)U(s)$、$U(t)^*=U(-t)=U(t)^{-1}$（每个 $U(t)$ 是酉算子）。
    **验证强连续性**（谱理论核心技术）：固定任意 $\xi\in H$，记其有限正 Borel 向量谱测度为 $\mu_\xi$（总质量 $\|\xi\|^2<\infty$）。当 $t\to s$ 时，

    $$
    \big\|(U(t)-U(s))\xi\big\|^2=\int_{\mathbb R^N}\big|e^{it\cdot x}-e^{is\cdot x}\big|^2\,\mathrm{d}\mu_\xi(x).
    $$

    被积函数随 $t\to s$ 逐点趋于 $0$，且具有可积常数控制界 $|e^{it\cdot x}-e^{is\cdot x}|^2\le 4\in L^1(\mu_\xi)$！由 Lebesgue 控制收敛定理，右端积分趋于 $0$，强连续性得证。
    *(附差商恢复生成元，引理 7.3.9)*：若 $\xi\in D(T_j)$（即 $\int x_j^2\,\mathrm{d}\mu_\xi<\infty$），因 $\left|\frac{e^{isx_j}-1}{s}\right|\le|x_j|\in L^2(\mu_\xi)$ 且逐点趋于 $ix_j$，控制收敛给出 $\big\|\frac{U(se_j)\xi-\xi}{s}-iT_j\xi\big\|^2=\int\big|\frac{e^{isx_j}-1}{s}-ix_j\big|^2\,\mathrm{d}\mu_\xi\to 0$；反之若差商范数极限存在，则差商范数在 $s\to 0$ 时有界，Fatou 引理给出 $\int|x_j|^2\,\mathrm{d}\mu_\xi\le\liminf_{s\to 0}\int\big|\frac{e^{isx_j}-1}{s}\big|^2\,\mathrm{d}\mu_\xi<\infty\implies\xi\in D(T_j)$。这也证明了生成元唯一。

    ---

    **二、逆向证明重点（一维单参数群 $U(t)$，引理 7.3.10）：第 2 步抽象卷积与第 3 步实轴原型**

    按差商极限定义算子 $T$（对称性由 $\langle\frac{U(t)-I}{it}\eta,\xi\rangle=\langle\eta,\frac{U(-t)-I}{-it}U(t)\xi\rangle\to\langle\eta,T\xi\rangle$ 立得）。但任意向量 $\xi$ 的轨道 $t\mapsto U(t)\xi$ 只连续、未必可微！怎样证明 $D(T)$ 稠密？**用抽象卷积（Gårding 平滑向量）**：

    - **第 2 步：抽象卷积提升光滑性与近似恒等逼近（考纲必考！）**：
      对任意 $\xi\in H$ 与光滑紧支集核 $h\in C_c^\infty(\mathbb R)$，用 §3（§7.A.1）的紧支连续向量 Riemann 积分定义抽象卷积向量

      $$
      \xi_h:=\int_{\mathbb R}h(s)U(s)\xi\,\mathrm{d}s\in H.
      $$

      1. *卷积把不可微轨道上的导数转移到光滑核 $h$ 上（提升光滑性）*：利用群律 $U(t)U(s)=U(s+t)$ 及 §7.A.1 有界算子与平移不变性，作变量替换 $y=s+t$：

         $$
         U(t)\xi_h=\int_{\mathbb R}h(s)U(s+t)\xi\,\mathrm{d}s=\int_{\mathbb R}h(y-t)U(y)\xi\,\mathrm{d}y.
         $$

         于是差商为

         $$
         \frac{U(t)\xi_h-\xi_h}{t}=\int_{\mathbb R}\frac{h(y-t)-h(y)}{t}\,U(y)\xi\,\mathrm{d}y.
         $$

         当 $|t|\le 1$ 时，$h(y-t)-h(y)$ 支撑在固定紧集 $\operatorname{supp}h+[-1,1]$ 内，且由微分中值定理一致收敛于 $-h'(y)$：$\sup_{y\in\mathbb R}\big|\frac{h(y-t)-h(y)}{t}+h'(y)\big|\to 0$（$t\to 0$）！由 §7.A.1 的范数不等式，上式在 $H$ 范数下收敛于 $-\int_{\mathbb R}h'(y)U(y)\xi\,\mathrm{d}y=-\xi_{h'}$。因此 **$\xi_h\in D(T)$ 且 $T\xi_h=i\xi_{h'}$**！同时 $U(t)\xi_h=\xi_{h(\cdot-t)}$ 说明平滑空间 $D_0=\operatorname{Span}\{\xi_h:\xi\in H,h\in C_c^\infty(\mathbb R)\}\subseteq D(T)$ 对酉群 $U(t)$ 不变。
      2. *近似恒等核逼近原向量（证明 $D_0$ 与 $D(T)$ 稠密）*：取非负光滑函数 $h\in C_c^\infty(\mathbb R)$ 满足 $h\ge 0$、$\operatorname{supp}h\subset[-1,1]$、$\int_{\mathbb R}h(s)\,\mathrm{d}s=1$，缩放定义近似恒等族 $h_\varepsilon(s):=\varepsilon^{-1}h(s/\varepsilon)$（$\varepsilon>0$，支撑在 $[-\varepsilon,\varepsilon]$ 内且积分为 $1$）。利用 $\xi=\int_{\mathbb R}h_\varepsilon(s)\xi\,\mathrm{d}s$ 及 §7.A.1 范数界：

         $$
         \|\xi_{h_\varepsilon}-\xi\|=\left\|\int_{-\varepsilon}^{\varepsilon}h_\varepsilon(s)\big(U(s)\xi-\xi\big)\,\mathrm{d}s\right\|
         \le \sup_{|s|\le\varepsilon}\|U(s)\xi-\xi\|\cdot\int_{-\varepsilon}^{\varepsilon}h_\varepsilon(s)\,\mathrm{d}s=\sup_{|s|\le\varepsilon}\|U(s)\xi-\xi\|\longrightarrow 0\quad(\varepsilon\downarrow 0)
         $$

         （由 $U(s)\xi$ 在 $s=0$ 处的强连续性！）。故 $D_0$（从而 $D(T)$）在 $H$ 中稠密！
    - **第 3 步原型提示（一般证明免考，须知全实轴原型）**：在平移正则表示 $(U(t)f)(x)=f(x+t)$ 于 $L^2(\mathbb R)$ 中，生成元恰是 $\mathbb R$ 上的导数算子 $i\,\mathrm d/\mathrm dx$（或反向平移下的 $-i\,\mathrm d/\mathrm dx$）。证明一般生成元 $T$ 本质自伴时，对亏向量 $v\in\ker(T^*\mp iI)$ 考察有界函数 $F(t)=\langle v,U(t)\eta\rangle$（$\eta\in D_0$），它满足常微分方程 $F'(t)=\mp F(t)$，解为 $C e^{\mp t}$；而在**整条实轴 $\mathbb R$** 上 $|F(t)|\le\|v\|\|\eta\|$ 有界，迫使 $C=0$！这与第六章 **Problem 6.5** 中“$e^{\mp x}$ 在全实轴 $\mathbb R$ 上不平方可积导致 $-i\,\mathrm d/\mathrm dx$ 亏指标为 $(0,0)$、本质自伴”是同一个数学原型！

    ---

    **三、定理 7.3.13 中 (1)$\iff$(4) 的直接证明（必会！）**

    - **(1)$\Rightarrow$(4)**：若 $T_1,T_2$ 强交换，第六章定理 6.10.8 保证它们的任意有界复 Borel 函数演算相互伴随交换，特别取有界指数函数立得 $e^{itT_1}e^{isT_2}=e^{isT_2}e^{itT_1}$。
    - **(4)$\Rightarrow$(1)**：设对一切 $t,s\in\mathbb R$ 有 $e^{itT_1}e^{isT_2}=e^{isT_2}e^{itT_1}$。先固定一个 $t\in\mathbb R$，令酉算子 $V:=e^{itT_1}$。因 $V$ 与整个酉群 $e^{isT_2}$ 交换，对任意 $\xi\in D(T_2)$，将有界算子 $V$ 作用在 $T_2$ 的定义差商上：

      $$
      \lim_{s\to 0}\frac{e^{isT_2}(V\xi)-V\xi}{s}=\lim_{s\to 0}V\left(\frac{e^{isT_2}\xi-\xi}{s}\right)=V(iT_2\xi),
      $$

      这说明 $V(D(T_2))\subseteq D(T_2)$（对 $V^{-1}=e^{-itT_1}$ 同理得 $V(D(T_2))=D(T_2)$）且 **$V T_2=T_2 V$**（命题 7.3.12）！
      由第六章命题 6.10.7（酉算子与自伴算子交换 $\iff$ 与其 Cayley 变换交换），立得 $e^{itT_1}U_{T_2}=U_{T_2}e^{itT_1}$（对一切 $t\in\mathbb R$ 成立）！
      现在把酉算子换成 $W:=U_{T_2}$：既然 $W$ 与整个第一酉群 $e^{itT_1}$ 交换，对 $T_1$ 的差商再用一次完全相同的推导，得 $U_{T_2}T_1=T_1 U_{T_2}$，再由命题 6.10.7 化为 **$U_{T_2}U_{T_1}=U_{T_1}U_{T_2}$**，即 $T_1,T_2$ 强交换！

## 5. 卷积星代数、Fourier 同态与群不变核心定理（§7.4, §7.6） { #topic-7-4-2 }

<span id="topic-7-6-1"></span>

### 5.1 可积函数卷积星代数与定理 7.4.7

在 $L^1(\mathbb R^N,m)$ 上配备卷积 $(f*g)(x)=\int_{\mathbb R^N}f(x-y)g(y)\,\mathrm{d}y$（满足 $\|f*g\|_1\le\|f\|_1\|g\|_1$）与对合 **$f^\dagger(x):=\overline{f(-x)}$**，构成交换星代数（$C_c(\mathbb R^N)$ 是其星子代数）。考纲指出 §7.4 只需掌握下面这一定理：

!!! theorem "定理：Fourier 变换作为 $L^1(\mathbb R^N)\to C_0(\mathbb R^N)$ 的单射稠密像 $*$-同态（定理 7.4.7）"

    对 $f\in L^1(\mathbb R^N,m)$，定义（未归一化）Fourier 变换 $\widehat f(t):=\int_{\mathbb R^N}f(x)e^{-it\cdot x}\,\mathrm{d}x$（$t\in\mathbb R^N$）。则映射 $\mathcal F_1:f\mapsto\widehat f$ 是从卷积星代数 $L^1(\mathbb R^N)$ 到逐点乘法一致范数星代数 $C_0(\mathbb R^N)$（星运算为逐点复共轭）的有界 $*$-代数同态，满足：

    1. **压缩估计与 Riemann–Lebesgue 引理**：$\widehat f\in C_0(\mathbb R^N)$，且 $\|\widehat f\|_\infty\le\|f\|_1$；
    2. **保卷积与保星**：$\widehat{f*g}=\widehat f\cdot\widehat g$，$\widehat{f^\dagger}=\overline{\widehat f}$；
    3. **像集一致稠密（定理 7.4.8）**：$\widehat{C_c(\mathbb R^N)}$（从而 $\widehat{L^1(\mathbb R^N)}$）在 $(C_0(\mathbb R^N),\|\cdot\|_\infty)$ 中**一致稠密**；
    4. **单射性 / 唯一性（引理 7.4.10）**：若 $f\in L^1(\mathbb R^N)$ 满足 $\widehat f=0$，则 $f=0$ a.e.。（逆号变换 $\check f(t)=\int f(x)e^{it\cdot x}\,\mathrm{d}x=\widehat f(-t)$ 具有完全相同的四条性质。）

??? proof "证明要点"

    **(1)–(2)** $|\widehat f(t)|\le\|f\|_1$ 且控制收敛给出连续性；长方体示性函数的显式积分为 $\prod_{j=1}^N\frac{e^{-it_j a_j}-e^{-it_j b_j}}{it_j}\in C_0(\mathbb R^N)$，长方体阶梯函数在 $L^1$ 中稠密，由 $\|\widehat f-\widehat s\|_\infty\le\|f-s\|_1$ 传递到 $C_0(\mathbb R^N)$（一致极限闭）。Fubini 换元直接给出 $\widehat{f*g}=\widehat f\widehat g$ 与 $\widehat{f^\dagger}=\overline{\widehat f}$。

    **(3)** 因 $C_c(\mathbb R^N)$ 对卷积和 $\dagger$ 封闭，$\mathcal B:=\widehat{C_c(\mathbb R^N)}$ 是 $C_0(\mathbb R^N)$ 的星子代数。对任意 $t_0\in\mathbb R^N$，取非零非负 $h\in C_c(\mathbb R^N)$ 令 $f(x)=e^{it_0\cdot x}h(x)\in C_c(\mathbb R^N)$，则 $\widehat f(t_0)=\int h>0$（无公共零点）；对 $s\ne t$，连续函数 $e^{-is\cdot x}-e^{-it\cdot x}$ 不恒为零，乘紧支集光滑截断得 $\widehat f(s)\ne\widehat f(t)$（分离点）。由**第一章局部紧 Stone–Weierstrass 定理（定理 1.5.13）**，$\widehat{C_c(\mathbb R^N)}$ 在 $C_0(\mathbb R^N)$ 中一致稠密！

    **(4)** 若 $\widehat f=0$，对一切 $g\in C_c(\mathbb R^N)$ 由 Fubini 配对恒等式 $\int\widehat f(t)g(t)\,\mathrm{d}t=\int f(x)\widehat g(x)\,\mathrm{d}x$ 得 $\int f\,\widehat g=0$；由 (3) 的一致稠密性及 $|\int f\varphi|\le\|f\|_1\|\varphi\|_\infty$ 得对一切 $\varphi\in C_0(\mathbb R^N)$（特别一切 $\varphi\in C_c(\mathbb R^N)$）有 $\int f\varphi=0$，故复 Radon 测度 $f\,\mathrm dm=0$，即 $f=0$ a.e.。

### 5.2 群不变稠密子空间必为核心及其对微分算子的应用（§7.6）

考纲规定：**§7.6 的定理结论及其在 $C_c^\infty$ 微分算子本质自伴性中的应用非常重要，定理本身的证明不在考试范围内**。务必熟练掌握如何调用它判断本质自伴性！

!!! theorem "定理：酉群不变核心定理及常系数微分算子的本质自伴性（定理 7.6.2, 推论 7.6.7–7.6.9）"

    1. **群不变核心判据（定理 7.6.2，会用结论）**：设 $U(t)=e^{it\cdot T_\bullet}$（$t\in\mathbb R^N$）是由强交换自伴算子组 $T_\bullet=(T_1,\ldots,T_N)$ 生成的强连续酉表示，$f:\mathbb R^N\to\mathbb R$ 是实值 Borel 函数（故 $A:=f(T_\bullet)$ 自伴）。若线性子空间 $D_0\subseteq D(f(T_\bullet))$ 满足：
       - $D_0$ **在全空间 $H$ 中范数稠密**；
       - $D_0$ **在酉群下不变**：对一切 $t\in\mathbb R^N$ 有 $U(t)(D_0)\subseteq D_0$，
       则 **$D_0$ 必是自伴算子 $f(T_\bullet)$ 的核心（core）**，等价地说，限制算子 **$f(T_\bullet)|_{D_0}$ 本质自伴，且其闭包就是 $f(T_\bullet)$**！
    2. **直接推论（$\mathbb R^N$ 上微分算子的本质自伴性）**：在 $H=L^2(\mathbb R^N,m)$ 上考虑平移强连续酉群 $(U(t)u)(x):=u(x-t)$：
       - $D_0=C_c^\infty(\mathbb R^N)$（或 Schwartz 空间 $\mathcal S(\mathbb R^N)$）在 $L^2(\mathbb R^N)$ 中稠密，且显然**对一切空间平移 $U(t)$ 不变**！
       - 平移群在 $C_c^\infty(\mathbb R^N)$ 上的差商生成元作用为 $i\partial_{x_j}$（若改取 $(U_+(t)u)(x)=u(x+t)$ 则生成元为动量算子 $P_j=-i\partial_{x_j}$）。由 (1) 取 $f(x)=x_j$ 立知：**每个 $-i\partial_{x_j}$ 在 $C_c^\infty(\mathbb R^N)$ 上本质自伴**，它们的自伴闭包 $P_1,\ldots,P_N$ 强交换；
       - 进一步对**任意实系数多元多项式** $p\in\mathbb R[x_1,\ldots,x_N]$，实微分算子 **$p(-i\partial_{x_1},\ldots,-i\partial_{x_N})$ 在 $C_c^\infty(\mathbb R^N)$ 上本质自伴**，其唯一自伴闭包恰为联合函数演算 $p(P_1,\ldots,P_N)$！特别取 $p(x)=|x|^2$ 知 $-\Delta|_{C_c^\infty(\mathbb R^N)}$ 本质自伴，从而在全空间 $\mathbb R^N$ 上 $-\Delta_D=-\Delta_N=\overline{-\Delta|_{C_c^\infty(\mathbb R^N)}}$ 且 $H_0^1(\mathbb R^N)=H^1(\mathbb R^N)$。

    *(定理 7.6.2 证明思想一句话备查，免考)*：要证 $D_0$ 是自伴 $A=f(T_\bullet)$ 的核心，等价于证 $((A+iI)D_0)^\perp=:K=\{0\}$；因 $D_0$ 群不变且 $A$ 与群交换，$K$ 对 $U(t)$ 不变，从而对生成元的全部有界 Borel 演算（特别是谱截断 $E_n=\mathbf 1_{\{|f|\le n\}}(T_\bullet)$）不变；对 $v\in K$，$E_n v\in K\cap D(A)$，在 $K\cap D(A)$ 上 $A^*(E_n v)=A(E_n v)=i E_n v$，而自伴算子 $A$ 无虚特征值 $i$，故 $E_n v=0$，令 $n\to\infty$ 得 $v=\lim_n E_n v=0$。

## 6. 指数函数族的稠密性与可对角化算子（§7.7.1, 命题 7.7.9） { #topic-7-7-1 }

考纲对 §7.7 有两条非常明确的指示：

1. **§7.7.1 的核心结论**：当 $\mu$ 是 $\mathbb R^N$ 上**有限正 Borel 测度**时，指数函数族 $e_t(x)=e^{it\cdot x}$（$t\in\mathbb R^N$）的线性张成在 $L^2(\mathbb R^N,\mu)$ 中稠密。讲义原证法走了 §7.5 的表示论，而**考纲强烈鼓励直接写出简短干净的偏函数论证明**（一旦掌握此证法，§7.5 即可视为免考！）。
2. **§7.7.2–7.7.3 唯一必考例外：命题 7.7.9**（具有完备正交特征基的对称算子本质自伴及其闭包的函数演算）。

!!! theorem "命题：有限 Borel 测度下指数函数族在 $L^2(\mathbb R^N,\mu)$ 中稠密（命题 7.7.1）"

    设 $\mu$ 是 $\mathbb R^N$ 上的**有限**正 Borel 测度（$\mu(\mathbb R^N)<\infty$）。令 $e_t(x):=e^{it\cdot x}$（$t,x\in\mathbb R^N$），则 $\operatorname{Span}\{e_t:t\in\mathbb R^N\}$ 在 $L^2(\mathbb R^N,\mu)$ 中范数稠密。

??? proof "简短完整的函数论证明（考纲鼓励的博资考标准写法，仅用定理 7.4.7 与 Fubini）"

    因 $\mu(\mathbb R^N)<\infty$ 且 $|e_t(x)|=1$，显然一切 $e_t\in L^2(\mathbb R^N,\mu)$。按第三章正交补稠密判据（推论 3.4.9），只需证：若 $h\in L^2(\mathbb R^N,\mu)$ 对**所有** $t\in\mathbb R^N$ 满足 $\langle h,e_t\rangle_{L^2(\mu)}=0$，则必有 $h=0$（于 $L^2(\mu)$）。

    1. **由 Cauchy–Schwarz 得绝对可积**：因 $1\in L^2(\mu)$，有 $\int_{\mathbb R^N}|h(x)|\,\mathrm{d}\mu(x)\le\|h\|_{L^2(\mu)}\,\mu(\mathbb R^N)^{1/2}<\infty$，即 $h\in L^1(\mathbb R^N,\mu)$。按左共轭右线性内积约定，正交条件写开为

       $$
       \int_{\mathbb R^N}\overline{h(x)}\,e^{it\cdot x}\,\mathrm{d}\mu(x)=0\qquad(\forall t\in\mathbb R^N).
       $$

    2. **与任意 $g\in L^1(\mathbb R^N,m)$ 积分并用 Fubini 换序**：任取 $g\in L^1(\mathbb R^N,m)$。在乘积空间 $(\mathbb R^N,\mu)\times(\mathbb R^N,m)$（两个 $\sigma$-有限测度！）上，被积函数满足 $\iint |g(t)\overline{h(x)}e^{it\cdot x}|\,\mathrm{d}\mu(x)\,\mathrm{d}t=\|g\|_{L^1(m)}\|h\|_{L^1(\mu)}<\infty$。由第一章 **Fubini 定理**交换积分次序（记逆号 Fourier 变换 $\check g(x)=\int_{\mathbb R^N}g(t)e^{it\cdot x}\,\mathrm{d}t=\widehat g(-x)$）：

       $$
       \int_{\mathbb R^N}\overline{h(x)}\,\check g(x)\,\mathrm{d}\mu(x)
       =\int_{\mathbb R^N}g(t)\left(\int_{\mathbb R^N}\overline{h(x)}\,e^{it\cdot x}\,\mathrm{d}\mu(x)\right)\mathrm{d}t
       =\int_{\mathbb R^N}g(t)\cdot 0\,\mathrm{d}t=0!
       $$

    3. **用定理 7.4.7 的 $C_0$ 稠密性与 $C_c$ 在 $L^2(\mu)$ 稠密收尾**：由**定理 7.4.7**，当 $g$ 遍历 $L^1(\mathbb R^N,m)$ 时，$\check g$ 在 $(C_0(\mathbb R^N),\|\cdot\|_\infty)$ 中**一致稠密**！对任意 $\varphi\in C_c(\mathbb R^N)\subset C_0(\mathbb R^N)$，取 $g_n\in L^1(\mathbb R^N,m)$ 使 $\|\check g_n-\varphi\|_\infty\to 0$，则

       $$
       \left|\int_{\mathbb R^N}\overline{h(x)}\,\varphi(x)\,\mathrm{d}\mu(x)\right|
       =\left|\int_{\mathbb R^N}\overline{h(x)}\big(\varphi(x)-\check g_n(x)\big)\,\mathrm{d}\mu(x)\right|
       \le \|h\|_{L^1(\mu)}\,\|\varphi-\check g_n\|_\infty\longrightarrow 0,
       $$

       故对**一切** $\varphi\in C_c(\mathbb R^N)$ 都有 $\langle h,\varphi\rangle_{L^2(\mu)}=\int_{\mathbb R^N}\overline{h(x)}\varphi(x)\,\mathrm{d}\mu(x)=0$。最后，$\mathbb R^N$ 是第二可数 LCH 空间，有限正 Borel 测度 $\mu$ 自动是 Radon 测度（定理 1.7.8），故 **$C_c(\mathbb R^N)$ 在 $L^2(\mathbb R^N,\mu)$ 中范数稠密**（定理 1.7.10），从而 $h\in(C_c(\mathbb R^N))^\perp=\{0\}$，即 $h=0$！

    *(对照讲义 §7.5 表示论证法)*：在 $L^2(\mathbb R^N,\mu)$ 上考虑调制酉表示 $(U(t)f)(x)=e^{it\cdot x}f(x)$，其生成元为坐标乘法 $M_{x_\bullet}$。闭子空间 $K=\overline{\operatorname{Span}}\{e_t\cdot 1\}$ 对一切 $U(t)$ 不变，由 §7.5 定理 7.5.4 知 $K$ 对 $M_{x_\bullet}$ 的一切有界 Borel 函数演算 $M_\psi$（$\psi\in\mathrm{Bor}_b(\mathbb R^N)$）不变；既然常值函数 $1=e_0\in K$，就有 $\mathrm{Bor}_b(\mathbb R^N)=M_{\mathrm{Bor}_b}\cdot 1\subseteq K$，而在有限测度空间上有界 Borel 函数在 $L^2(\mu)$ 中稠密，故 $K=L^2(\mathbb R^N,\mu)$。两种证法底层的钥匙都是定理 7.4.7 的 $L^1\to C_0$ 稠密同态！

!!! theorem "命题：具有完备正交特征基的对称算子本质自伴及对角函数演算（命题 7.7.9，考纲必考！）"

    设 $T:H\supset D(T)\to H$ 是稠密定义的对称（Hermitian）算子。假设 $D(T)$ 中包含 $H$ 的一组**标准正交基** $(e_i)_{i\in I}$，且每个 $e_i$ 都是 $T$ 的特征向量：$Te_i=\lambda_i e_i$（因 $T$ 对称，必有 $\lambda_i\in\mathbb R$）。则：

    1. **$T$ 本质自伴**（事实上限制在有限线性张成 $\operatorname{Span}\{e_i:i\in I\}$ 上就已经本质自伴！）；
    2. 对自伴闭包 $\overline T$ 及任意有限复值 Borel 函数 $f\in\mathrm{Bor}(\mathbb R)$，其无界 Borel 函数演算精确按特征值对角作用：

       $$
       D\big(f(\overline T)\big)=\left\{\xi\in H:\sum_{i\in I}|f(\lambda_i)|^2\,|\langle e_i,\xi\rangle|^2<\infty\right\},\qquad
       f(\overline T)\xi=\sum_{i\in I}f(\lambda_i)\langle e_i,\xi\rangle\,e_i,
       $$

       特别地，每个 $e_i\in D(f(\overline T))$ 且 $f(\overline T)e_i=f(\lambda_i)e_i$，谱为特征值集的闭包 $\operatorname{Sp}(\overline T)=\overline{\{\lambda_i:i\in I\}}$。

??? proof "完整证明（极简且实用，圆周 Fourier 级数、谐振子与紧预解式算子通用）"

    **(1) 证 $T$ 本质自伴（检验亏空间为零）**：
    任取亏向量 $\eta\in\ker(T^*\mp iI)$，即 $T^*\eta=\pm i\eta$。对标准正交基中的每一个 $e_i\in D(T)$，利用伴随定义与 $Te_i=\lambda_i e_i$（$\lambda_i\in\mathbb R$）：

    $$
    \lambda_i\langle e_i,\eta\rangle=\langle\lambda_i e_i,\eta\rangle=\langle Te_i,\eta\rangle=\langle e_i,T^*\eta\rangle=\pm i\langle e_i,\eta\rangle
    \quad\Longrightarrow\quad (\lambda_i\mp i)\langle e_i,\eta\rangle=0!
    $$

    因为 $\lambda_i\in\mathbb R$，永远有 $\lambda_i\mp i\ne 0$，故对**一切** $i\in I$ 都有 $\langle e_i,\eta\rangle=0$！因 $(e_i)_{i\in I}$ 是 $H$ 的标准正交基，立得 $\eta=0$。于是 $\ker(T^*-iI)=\ker(T^*+iI)=\{0\}$，由第六章推论 6.7.9 知 $T$ 本质自伴！

    **(2) 用坐标酉同构直接化为离散测度空间上的乘法算子**：
    由第三章定理 3.4.6，标准正交基给出酉同构 $\Phi:H\xrightarrow{\sim}\ell^2(I)=L^2(I,\#)$，$\Phi\xi=(\langle e_i,\xi\rangle)_{i\in I}$（将 $e_i$ 映为单点基 $\delta_i$）。在 $L^2(I,\#)$ 上考察实值函数 $\lambda:i\mapsto\lambda_i$ 的最大定义域乘法算子 $M_\lambda$：由第六章定理 6.2.14，$M_\lambda$ **自伴**，且在稠密有限支集子空间 $C_c(I)=\Phi(\operatorname{Span}\{e_i\})$ 上与 $\Phi T\Phi^{-1}$ 相等！
    换回 $H$，自伴算子 $S:=\Phi^{-1}M_\lambda\Phi$ 在 $\operatorname{Span}\{e_i\}$ 上与 $T$ 一致；对任意 $\xi\in D(T)$ 与 $e_i$，$\langle e_i,T\xi\rangle=\langle Te_i,\xi\rangle=\lambda_i\langle e_i,\xi\rangle$，故 $\sum_i|\lambda_i\langle e_i,\xi\rangle|^2=\sum_i|\langle e_i,T\xi\rangle|^2=\|T\xi\|^2<\infty$，说明 $T\subseteq S$。既然 $T$ 本质自伴，其**唯一**自伴扩张必为闭包 $\overline T$，故 **$\overline T=S=\Phi^{-1}M_\lambda\Phi$**！
    最后直接调用第六章定理 6.10.2（乘法模型的函数演算公式 $f(M_\lambda)=M_{f\circ\lambda}$），经酉同构 $\Phi$ 搬回 $H$ 即得定义域平方可和条件与对角展开式 $f(\overline T)\xi=\sum_{i\in I}f(\lambda_i)\langle e_i,\xi\rangle e_i$！

## 7. 波浪线核心题与往年真题演练（题 7.9、题 7.10 与 2025F T6） { #section-7 }

<span id="topic-7-10-1"></span>

!!! problem "定理与习题 1（波浪线重点，讲义 Problem 7.9）：连续时间 von Neumann 平均遍历定理"

    设 $U:\mathbb R\to\mathcal L(H)$ 是 $\mathbb R$ 在 $H$ 上的强连续酉表示，其唯一自伴生成元为 $T$（即 $U(t)=e^{itT}$）。

    1. 令群不动点子空间 $\mathcal K:=\{\xi\in H:\forall t\in\mathbb R,\ U(t)\xi=\xi\}$。证明 $\mathcal K=\ker T$。
    2. 对每个 $\lambda>0$，定义有界连续（从而有界 Borel）函数

       $$
       f_\lambda(x):=\begin{cases}1,&x=0,\\ \dfrac{e^{i\lambda x}-1}{i\lambda x},&x\ne 0.\end{cases}
       $$

       证明对每个 $\xi\in H$，有向量积分恒等式 $f_\lambda(T)\xi=\dfrac{1}{\lambda}\displaystyle\int_0^\lambda U(t)\xi\,\mathrm{d}t$。
    3. 设 $E\in\mathcal L(H)$ 是到闭子空间 $\mathcal K=\ker T$ 的正交投影。证明在强算子拓扑（$\mathrm{SOT}$）下有

       $$
       \lim_{\lambda\to+\infty}\frac{1}{\lambda}\int_0^\lambda U(t)\,\mathrm{d}t=E.
       $$

    *（考纲说明：掌握本题的做法后，可以直接跳过第五章 §5.9 的离散等距版本！）*

??? proof "完整分步解答"

    **(1)** 若 $\xi\in\mathcal K$，对一切 $s\ne 0$ 差商 $\frac{U(s)\xi-\xi}{s}=0\to 0$，由 Stone 定理的差商刻画（引理 7.3.9）知 $\xi\in D(T)$ 且 $iT\xi=0\implies\xi\in\ker T$。反之若 $\xi\in\ker T$，由单点谱投影刻画（第五/六章命题 5.8.8），$\mathbf 1_{\{0\}}(T)$ 是到 $\ker T$ 的正交投影，故 $\xi$ 的向量谱测度 $\mu_\xi$ 支撑在单点 $\{0\}$ 上；对任意 $t\in\mathbb R$，

    $$
    \|U(t)\xi-\xi\|^2=\int_{\mathbb R}|e^{itx}-1|^2\,\mathrm{d}\mu_\xi(x)=|e^{it\cdot 0}-1|^2\,\mu_\xi(\{0\})=0,
    $$

    故 $U(t)\xi=\xi$（$\forall t\in\mathbb R$），即 $\mathcal K=\ker T$。

    **(2)** 注意对一切 $x\in\mathbb R$（无论 $x=0$ 还是 $x\ne 0$），初等积分恒有 $f_\lambda(x)=\frac{1}{\lambda}\int_0^\lambda e^{itx}\,\mathrm{d}t$。对任意 $\xi,\eta\in H$，一方面由极化后的谱测度积分（或在 $T$ 的乘法模型 $H\simeq\bigoplus_\alpha L^2(\mathbb R,\mu_\alpha)$ 下用 Fubini），

    $$
    \langle\eta,f_\lambda(T)\xi\rangle=\sum_\alpha\int_{\mathbb R}\overline{\eta_\alpha(x)}\left(\frac{1}{\lambda}\int_0^\lambda e^{itx}\,\mathrm{d}t\right)\xi_\alpha(x)\,\mathrm{d}\mu_\alpha(x).
    $$

    因为 $|e^{itx}|=1$ 且 $\sum_\alpha\int|\overline{\eta_\alpha}\xi_\alpha|\,\mathrm{d}\mu_\alpha\le\|\eta\|\|\xi\|<\infty$，$[0,\lambda]$ 为有限区间，由第一章 **Fubini 定理**交换 $\mathrm dt$ 与 $\mathrm d\mu_\alpha(x)$ 的积分次序，再用 §3（§7.A.1）连续向量函数 Riemann 积分与内积可交换的性质：

    $$
    \langle\eta,f_\lambda(T)\xi\rangle
    =\frac{1}{\lambda}\int_0^\lambda\left(\sum_\alpha\int_{\mathbb R}\overline{\eta_\alpha(x)}e^{itx}\xi_\alpha(x)\,\mathrm{d}\mu_\alpha(x)\right)\mathrm{d}t
    =\frac{1}{\lambda}\int_0^\lambda\langle\eta,U(t)\xi\rangle\,\mathrm{d}t
    =\left\langle\eta,\frac{1}{\lambda}\int_0^\lambda U(t)\xi\,\mathrm{d}t\right\rangle.
    $$

    上式对一切 $\eta\in H$ 成立，故 $f_\lambda(T)\xi=\frac{1}{\lambda}\int_0^\lambda U(t)\xi\,\mathrm{d}t$。

    **(3)** 考察函数族 $(f_\lambda)_{\lambda>0}$ 在 $\mathbb R$ 上的收敛性：

    - **一致有界**：由 $f_\lambda(x)=\frac{1}{\lambda}\int_0^\lambda e^{itx}\,\mathrm{d}t$ 立得 $|f_\lambda(x)|\le 1$（$\forall x\in\mathbb R,\ \lambda>0$）；
    - **逐点极限**：当 $x=0$ 时 $f_\lambda(0)\equiv 1$；当 $x\ne 0$ 时 $|f_\lambda(x)|\le\frac{2}{\lambda|x|}\to 0$（$\lambda\to+\infty$）。故在 $\mathbb R$ 上逐点有 **$\lim_{\lambda\to+\infty}f_\lambda(x)=\mathbf 1_{\{0\}}(x)$**！

    对任意 $\xi\in H$，因向量谱测度 $\mu_\xi$ 有限且 $|f_\lambda-\mathbf 1_{\{0\}}|^2\le 4$，由 Lebesgue 控制收敛定理（对任意趋于 $+\infty$ 的序列 $\lambda_n$ 适用），

    $$
    \left\|\frac{1}{\lambda}\int_0^\lambda U(t)\xi\,\mathrm{d}t-\mathbf 1_{\{0\}}(T)\xi\right\|^2
    =\big\|\big(f_\lambda(T)-\mathbf 1_{\{0\}}(T)\big)\xi\big\|^2
    =\int_{\mathbb R}\big|f_\lambda(x)-\mathbf 1_{\{0\}}(x)\big|^2\,\mathrm{d}\mu_\xi(x)\longrightarrow 0\quad(\lambda\to+\infty).
    $$

    最后，单点谱投影 $\mathbf 1_{\{0\}}(T)$ 恰是到 $\ker(T-0I)=\ker T=\mathcal K$ 的正交投影 $E$，故 $\frac{1}{\lambda}\int_0^\lambda U(t)\,\mathrm{d}t\xrightarrow{\mathrm{SOT}}E$！

!!! problem "定理与习题 2（波浪线重点，讲义 Problem 7.10）：Bochner 定理（连续三角矩问题）"

    对 $\mathbb R^N$ 上的有限正 Borel 测度 $\mu$，记其 Fourier 变换为 $\widehat\mu(t):=\int_{\mathbb R^N}e^{-it\cdot x}\,\mathrm{d}\mu(x)$（有界连续函数）。称函数 $\gamma:\mathbb R^N\to\mathbb C$ **正定**，若对任意有限点组 $t_1,\ldots,t_m\in\mathbb R^N$ 与复数 $c_1,\ldots,c_m\in\mathbb C$，有

    $$
    \sum_{j,k=1}^m\overline{c_j}\,\gamma(t_j-t_k)\,c_k\ge 0.
    $$

    证明下列两条等价，且满足条件时 $\gamma$ 自动在 $\mathbb R^N$ 上**处处一致连续**，代表测度 $\mu$ 唯一：

    1. 存在 $\mathbb R^N$ 上有限正 Borel 测度 $\mu$，使得 $\widehat\mu=\gamma$；
    2. 函数 $\gamma$ 正定，且**在原点 $0\in\mathbb R^N$ 处连续**。

??? proof "完整证明（第四章 GNS 构造 + 本章 Stone 定理的连续三角矩主线）"

    **$(1)\Rightarrow(2)$ 与唯一性**：若 $\gamma(t)=\int_{\mathbb R^N}e^{-it\cdot x}\,\mathrm{d}\mu(x)$，由控制收敛定理知 $\gamma$ 在 $\mathbb R^N$ 上处处连续（特别在 $0$ 处连续），且

    $$
    \sum_{j,k=1}^m\overline{c_j}\,\gamma(t_j-t_k)\,c_k=\int_{\mathbb R^N}\left|\sum_{j=1}^m c_j e^{-it_j\cdot x}\right|^2\mathrm{d}\mu(x)\ge 0.
    $$

    **唯一性**：若两个有限正 Borel 测度满足 $\widehat\mu_1=\widehat\mu_2$，对差 $\nu=\mu_1-\mu_2$ 与任意 $g\in L^1(\mathbb R^N,m)$ 作 Fubini 换序得 $\int_{\mathbb R^N}\widehat g(x)\,\mathrm{d}\nu(x)=\int_{\mathbb R^N}g(t)\widehat\nu(t)\,\mathrm{d}t=0$，由**定理 7.4.7** $\widehat{L^1}$ 在 $C_0(\mathbb R^N)$ 中一致稠密及有限全变差控制知对一切 $\varphi\in C_c(\mathbb R^N)$ 有 $\int\varphi\,\mathrm{d}\mu_1=\int\varphi\,\mathrm{d}\mu_2$，由第一章 Riesz–Markov 唯一性得 $\mu_1=\mu_2$。

    **$(2)\Rightarrow(1)$（GNS 构造 $\to$ 强连续酉表示 $\to$ Stone 定理）**：

    - **第一步（三角指数代数线性无关与 GNS 构造）**：在 $\mathbb R^N$ 上考虑指数函数有限线性张成代数 $\mathcal A:=\operatorname{Span}\{e_t:t\in\mathbb R^N\}$（其中 $e_t(x)=e^{it\cdot x}$，$e_t e_s=e_{t+s}$，单位元 $e_0=1$，点态共轭星运算 $e_t^*=e_{-t}$）。
      *先核实不同频率 $t_1,\ldots,t_n\in\mathbb R^N$ 对应的 $e_{t_1},\ldots,e_{t_n}$ 线性无关*：若 $\sum_{k=1}^n a_k e_{t_k}\equiv 0$，对固定的 $j$，因 $\widehat{C_c(\mathbb R^N)}$ 在 $C_0(\mathbb R^N)$ 中一致稠密（定理 7.4.7 / 7.4.8），可选 $f\in C_c(\mathbb R^N)\subset L^1(\mathbb R^N)$ 使 $\widehat f(-t_j)\ne 0$ 而对其余 $k\ne j$ 接近 $0$（或直接用 Urysohn 在 $-t_j$ 处取 $1$、其余 $-t_k$ 处取 $0$ 的 $C_c$ 函数逼近；亦可用平滑平移差消除其余频率），与 $f$ 在 $\mathbb R^N$ 上积分得 $\sum_{k=1}^n a_k\widehat f(-t_k)=0\implies a_j=0$！
      因此线性泛函

      $$
      \Lambda:\mathcal A\longrightarrow\mathbb C,\qquad \Lambda(e_t):=\gamma(-t)\quad(t\in\mathbb R^N)
      $$

      良定义！对任意 $g=\sum_{k=1}^m c_k e_{t_k}\in\mathcal A$，计算

      $$
      \Lambda(g^*g)=\sum_{j,k=1}^m\overline{c_j}c_k\Lambda(e_{t_k-t_j})=\sum_{j,k=1}^m\overline{c_j}\,\gamma(t_j-t_k)\,c_k\ge 0!
      $$

      故 $\Lambda$ 满足**第四章 Problem 4.1（GNS 构造）**的全部条件，给出内积空间 $V=\mathcal A/\mathcal N$、预酉表示 $\pi:\mathcal A\to\operatorname{Lin}(V)$ 与循环向量 $\Omega=[e_0]\in V$（$\|\Omega\|^2=\gamma(0)$），满足 $\langle\Omega,\pi(e_t)\Omega\rangle=\Lambda(e_t)=\gamma(-t)$。
    - **第二步（由原点连续性推出 Hilbert 完备化上的酉表示强连续！）**：取 $V$ 的 Hilbert 完备化 $\mathcal H=\overline V$。对每个 $a\in\mathbb R^N$，因 $e_a^* e_a=e_{-a}e_a=e_0=1$，$\pi(e_a)$ 在 $V$ 上是双射等距（逆为 $\pi(e_{-a})$），唯一连续延拓为 $\mathcal H$ 上的**酉算子** $U(a)\in\mathcal L(\mathcal H)$，且满足群律 $U(a+b)=U(a)U(b),\ U(0)=I$。
      *验证 $a\mapsto U(a)$ 强连续*：因 $\|U(a)\|=1$ 一致有界且群同态把任意点连续归结为 $a\to 0$ 处连续，由第二章命题 2.4.5 只需在张成稠密子集 $\{[e_t]:t\in\mathbb R^N\}$ 上检验 $U(a)[e_t]\to[e_t]$（$a\to 0$）。直接展开内积平方：

      $$
      \big\|U(a)[e_t]-[e_t]\big\|^2
      =\big\|[e_{t+a}]-[e_t]\big\|^2
      =\Lambda(e_0)+\Lambda(e_0)-\Lambda(e_{-a})-\Lambda(e_a)
      =2\gamma(0)-\gamma(a)-\gamma(-a).
      $$

      因为 $\gamma$ **在 $0$ 处连续**，当 $a\to 0$ 时 $\gamma(a)\to\gamma(0)$ 且 $\gamma(-a)\to\gamma(0)$（顺便由 Hermitian 性知 $\gamma(-a)=\overline{\gamma(a)}$，上式即 $2\operatorname{Re}(\gamma(0)-\gamma(a))$，这也顺带证明了 $\gamma$ 在全空间一致连续：$\big|\gamma(t+a)-\gamma(t)\big|=\big|\langle\Omega,U(-t)(U(-a)-I)\Omega\rangle\big|\le\|\Omega\|\,\|(U(-a)-I)\Omega\|\to 0$！），故 $\|U(a)[e_t]-[e_t]\|\to 0$，$U$ 是 $\mathbb R^N$ 的**强连续酉表示**！
    - **第三步（调用 Stone 定理读出测度）**：由 **Stone 定理（定理 7.3.3）**，存在强交换自伴生成元 $T_1,\ldots,T_N$ 使 $U(a)=e^{ia\cdot T_\bullet}$。取向量 $\Omega\in\mathcal H$ 的联合向量谱测度 $\mu:=\mu_\Omega$（$\mathbb R^N$ 上总质量为 $\|\Omega\|^2=\gamma(0)$ 的有限正 Borel 测度），对任意 $t\in\mathbb R^N$ 代入 $a=-t$：

      $$
      \gamma(t)=\Lambda(e_{-t})=\langle\Omega,\pi(e_{-t})\Omega\rangle=\langle\Omega,U(-t)\Omega\rangle=\langle\Omega,e^{-it\cdot T_\bullet}\Omega\rangle=\int_{\mathbb R^N}e^{-it\cdot x}\,\mathrm{d}\mu_\Omega(x)=\widehat\mu(t),
      $$

      证毕！（对比第五章 Problem 5.6 可见：离散环面没有拓扑连续性要求，而连续群 $\mathbb R^N$ 上若删去“在 $0$ 处连续”，如指示函数 $\mathbf 1_{\{0\}}(t)$ 正定却不连续，对应不可测/非强连续表示，无法来自有限 Borel 测度！）

!!! problem "习题 3（2025 秋季期末真题 T6，22 分压轴大题）：高维挖掉有限点集后的本质自伴性 vs 一维挖点分裂"

    设 $E\subset\mathbb R^N$ 是非空**有限子集**。在 $L^2(\mathbb R^N,m)$ 上定义无界算子 $T=-i\frac{\partial}{\partial x_1}$，初始定义域为 $D(T)=C_c^\infty(\mathbb R^N\setminus E)$。对任意实系数单变量多项式 $p\in\mathbb R[t]$，按常规微分多项式定义 $p(T)$，$D(p(T))=C_c^\infty(\mathbb R^N\setminus E)$。

    1. 当维数 **$N>1$** 时，证明 $p(T)$ 在 $C_c^\infty(\mathbb R^N\setminus E)$ 上**本质自伴**。
    2. 当维数 **$N=1$** 且 $E=\{0\}$ 时，证明 $T$（取 $p(t)=t$）**不是**本质自伴算子，但**存在自伴扩张**。

??? proof "解（综合第六章 Problem 6.5 与本章 §5.2 群不变核心定理的绝佳示范）"

    **(1) $N>1$ 情形（用横向截断把 $C_c^\infty(\mathbb R^N)$ 逼近进 $C_c^\infty(\mathbb R^N\setminus E)$ 的闭包！）**：
    已知在全空间定义域 $D_{\text{full}}:=C_c^\infty(\mathbb R^N)$ 上，由本章 **§5.2 推论 7.6.8（群不变核心定理）**，算子 $S:=p(-i\partial_{x_1})|_{C_c^\infty(\mathbb R^N)}$ **本质自伴**！显然 $p(T)=S|_{C_c^\infty(\mathbb R^N\setminus E)}\subseteq S\subseteq\overline S$，故 $p(T)$ 可闭且 $\overline{p(T)}\subseteq\overline S$。要证 $\overline{p(T)}=\overline S$（从而自伴），**只需证明每个测试函数 $u\in C_c^\infty(\mathbb R^N)$ 都属于 $\overline{p(T)}$ 的定义域（即存在 $\varphi_n\in C_c^\infty(\mathbb R^N\setminus E)$ 使 $\|\varphi_n-u\|_2\to 0$ 且 $\|p(-i\partial_{x_1})\varphi_n-p(-i\partial_{x_1})u\|_2\to 0$）**！

    **神来之笔（利用 $N\ge 2$ 有横向坐标 $x'=(x_2,\ldots,x_N)\in\mathbb R^{N-1}$，对 $x_1$ 求导完全不碰只依赖 $x'$ 的截断函数！）**：
    设有限集 $E=\{a^{(1)},\ldots,a^{(m)}\}$，记它们在后 $N-1$ 个横向坐标上的投影点集为 $E'=\{b^{(1)},\ldots,b^{(m)}\}\subset\mathbb R^{N-1}$。取光滑径向截断函数 $\chi\in C^\infty(\mathbb R^{N-1})$，使 $\chi(y)=0$（$|y|\le 1$）、$\chi(y)=1$（$|y|\ge 2$）、$0\le\chi\le 1$。对 $k\in\mathbb Z_+$，构造**仅依赖后 $N-1$ 个变量 $x'=(x_2,\ldots,x_N)$** 的挖柱截断函数：

    $$
    \eta_k(x_1,x'):=\prod_{r=1}^m \chi\big(k(x'-b^{(r)})\big).
    $$

    对任意给定的 $u\in C_c^\infty(\mathbb R^N)$，令 $u_k(x):=\eta_k(x)u(x)$：

    - 因 $\eta_k$ 在包含每个点 $a^{(r)}$ 的开圆柱 $\{|x'-b^{(r)}|<1/k\}$ 上恒为零，$\operatorname{supp}u_k\subseteq\operatorname{supp}u\setminus\bigcup_{r=1}^m\{|x'-b^{(r)}|<1/k\}$ 是与 $E$ 距离严格大于 $0$ 的紧集，故 **$u_k\in C_c^\infty(\mathbb R^N\setminus E)=D(p(T))$**！
    - **关键交换性**：因为 $\eta_k$ **与第一个变量 $x_1$ 完全无关**（$\partial_{x_1}\eta_k\equiv 0$），算子 $p(-i\partial_{x_1})$ 可以直接穿过 $\eta_k$：

      $$
      p(-i\partial_{x_1})u_k = \eta_k\cdot p(-i\partial_{x_1})u!
      $$

    - 当 $k\to\infty$ 时，$|\eta_k|\le 1$，且 $\eta_k(x_1,x')\to 1$ 在有限条一维直线 $\mathbb R\times E'$ 之外处处成立；因 $N-1\ge 1$，有限条直线 $\mathbb R\times E'$ 在 $\mathbb R^N$ 中的 **$N$ 维 Lebesgue 测度为零**！由控制收敛定理，同时有 $\|u_k-u\|_2=\|(\eta_k-1)u\|_2\to 0$ 以及 $\|p(T)u_k-Su\|_2=\|(\eta_k-1)Su\|_2\to 0$！

    故 $S\subseteq\overline{p(T)}$，取闭包得 $\overline{p(T)}=\overline S$ 自伴，即 $p(T)$ 本质自伴！（注：即便对所有变量的一般微分算子，当维数足够高时也可用细球截断控导数范数；但本题只含 $\partial_{x_1}$，用横向柱截断连一阶导数爆破都没有，对**任意高次多项式 $p$** 和一切 $N\ge 2$ 零误差通杀！）

    **(2) $N=1,\ E=\{0\}$ 情形（直和拆成左、右两条半直线，调用第六章 Problem 6.5！）**：
    当 $N=1,E=\{0\}$ 时，$\mathbb R\setminus\{0\}=(-\infty,0)\sqcup(0,+\infty)$，紧支集函数自动拆成左右两段不交紧支集函数之和：$C_c^\infty(\mathbb R\setminus\{0\})=C_c^\infty(-\infty,0)\oplus C_c^\infty(0,+\infty)$。在正交直和分解 $L^2(\mathbb R)=L^2(-\infty,0)\oplus L^2(0,+\infty)$ 下，算子 $T$ 精确分解为两半直线上初始动量算子的直和 $T=T_-\oplus T_+$，从而伴随与亏空间也逐分量直和分解：$T^*=T_-^*\oplus T_+^*$！
    直接代入**第六章波浪线题 Problem 6.5**：

    - 在左半直线 $I_-=(-\infty,0)$（$a=-\infty,\ b=0<+\infty$）上：$N_+(T_-)=\{0\}$，$N_-(T_-)=\operatorname{Span}\{e^x\mathbf 1_{(-\infty,0)}\}$，亏指数为 **$(0,1)$**；
    - 在右半直线 $I_+=(0,+\infty)$（$a=0>-\infty,\ b=+\infty$）上：$N_+(T_+)=\operatorname{Span}\{e^{-x}\mathbf 1_{(0,+\infty)}\}$，$N_-(T_+)=\{0\}$，亏指数为 **$(1,0)$**！

    将两分量亏空间直和相加，得 $T$ 的总亏空间与总亏指数为：

    $$
    N_+(T)=\operatorname{Span}\big\{e^{-x}\mathbf 1_{(0,+\infty)}\big\},\quad
    N_-(T)=\operatorname{Span}\big\{e^{x}\mathbf 1_{(-\infty,0)}\big\}\quad\Longrightarrow\quad
    (n_+,n_-)=(0+1,\,1+0)=(1,1)!
    $$

    因为 $(n_+,n_-)=(1,1)\ne(0,0)$，**$T$ 不是本质自伴算子**；又因为 **$n_+=1=n_-$ 相等**，由第六章 von Neumann 自伴扩张定理，**$T$ 存在自伴扩张**（恰有一族由相位 $u(0^+)=e^{i\theta}u(0^-)$ 参数化的自伴跃变连接条件，其中 $\theta=0$ 即恢复全实轴上的连续自伴动量算子！）。

## 8. 延伸阅读（非期末考纲）：Plancherel 理论、Kato–Rellich 扰动与 Bochner 积分 { #section-8 }

??? note "延伸阅读 A：Friedrichs 扩张核域判据（§7.2.2 余部）、表示论子空间（§7.5）与指数矩解析向量（§7.7.2–7.7.3）"

    <span id="topic-7-5-1"></span>

    - **Friedrichs 扩张的唯一核域刻画（定理 7.2.9）**：在正算子 $A$ 的所有正自伴扩张 $B$ 中，$B=A_F$ 当且仅当 $D(A)$ 是能量平方根算子 $\sqrt B$ 的核心（即原定义域在能量图范数下稠密）。当 $A+cI\ge 0$ 下有界时，平移定义 $A_F:=(A+cI)_F-cI$ 与常数 $c$ 的选取无关（定义 7.2.15）。
    - **酉表示不变子空间与函数演算交换（定理 7.5.2, 7.5.4）**：对强连续酉表示 $U(t)=e^{it\cdot T_\bullet}$ 与 $f\in L^1(\mathbb R^N)$，积分算子 $\int_{\mathbb R^N}f(t)U(-t)\,\mathrm{d}t=\widehat f(T_\bullet)$；由此闭子空间对全部 $U(t)$ 不变 $\iff$ 对全部有界 Borel 联合演算 $g(T_\bullet)$ 不变。
    - **指数矩与多项式稠密 / Gaussian 稠密（定理 7.7.4, 推论 7.7.7）**：若有限正测度 $\mu$ 具有某正半径的指数矩 $\int e^{r\sum|x_j|}\,\mathrm{d}\mu<\infty$，则与全体多项式正交的 $h\in L^2(\mu)$ 使 $F(z)=\int\overline h(x)e^{iz\cdot x}\,\mathrm{d}\mu(x)$ 在带状域 $|\operatorname{Im}z_j|<r/2$ 全纯且在原点各阶偏导全为零，故 $F\equiv 0$，由命题 7.7.1 得 $h=0$，即**多项式在 $L^2(\mu)$ 中稠密**。将其用于 Gaussian 测度 $e^{-|x|^2}\,\mathrm{d}x$ 并作乘法酉变换，立得 **Gaussian 多项式空间 $\mathcal S_0=\operatorname{Span}\{x^\alpha e^{-|x|^2/2}\}$ 在 $L^2(\mathbb R^N,m)$ 中稠密**。

??? note "延伸阅读 B：Fourier 变换的 $L^2$ Plancherel 理论（§7.8）与 Kato–Rellich 相对有界扰动（§7.9）"

    <span id="topic-7-8-1"></span><span id="topic-7-9-1"></span>

    - **$L^2(\mathbb R^N)$ Plancherel 定理（定理 7.8.4–7.8.5）**：在 Schwartz 速降空间 $\mathcal S(\mathbb R^N)$ 上，酉归一化变换 $(\mathcal F f)(t)=(2\pi)^{-N/2}\int_{\mathbb R^N}f(x)e^{-it\cdot x}\,\mathrm{d}x$ 将 Gaussian 多项式 $x^\alpha e^{-|x|^2/2}$ 映为 $i^{|\alpha|}\partial^\alpha(e^{-|x|^2/2})$，在稠密子空间 $\mathcal S_0$ 上保内积且满射，从而唯一延拓为 $L^2(\mathbb R^N,m)$ 上的**酉算子** $\mathcal F$（$\mathcal F^2 f(x)=f(-x),\ \mathcal F^4=I$），并把动量算子组 $P_j=\overline{-i\partial_j|_{C_c^\infty}}$ 同时酉对角化为频率空间上的最大定义域坐标乘法 $M_{t_j}$。
    - **Kato–Rellich 定理（定理 7.9.6）**：称 $B$ 为 **$A$-相对有界**，若 $D(A)\subseteq D(B)$ 且存在 $\alpha,\beta\ge 0$ 使 $\|B\xi\|\le\alpha\|A\xi\|+\beta\|\xi\|$（$\forall\xi\in D(A)$）。若 $A$ 自伴、$B$ 对称，且**相对界 $\alpha<1$**，则对充分大的实数 $y>0$，由 $\|A(A\pm iyI)^{-1}\|\le 1$ 与 $\|(A\pm iyI)^{-1}\|\le y^{-1}$ 得 $\|B(A\pm iyI)^{-1}\|\le\alpha+\beta/y<1$；Neumann 级数使 $A+B\pm iyI=\big(I+B(A\pm iyI)^{-1}\big)(A\pm iyI)$ 满射，从而 **$A+B$ 在同一定义域 $D(A)$ 上自伴**（且与 $A$ 有等价图范数和相同核心）。在维数 $N\le 3$ 下，Sobolev 嵌入 $\|f\|_\infty\le\varepsilon\|\Delta f\|_2+C_\varepsilon\|f\|_2$ 使实势 $V\in L^2(\mathbb R^N)+L^\infty(\mathbb R^N)$ 对 $-\Delta$ 具有任意小相对界 $\varepsilon\to 0$，故 Schrödinger 算子 $-\Delta+V$ 在 $H^2(\mathbb R^N)$ 上自伴且下有界（定理 7.9.11）。

??? note "延伸阅读 C：可分值域与一般测度空间上的 Bochner 向量值积分（§7.A.2–7.A.4）"

    对一般测度空间 $(X,\mu)$ 上的映射 $f:X\to H$，当 $H$ 不可分时，弱可测（每个 $\langle\eta,f\rangle$ 可测）不蕴含 Borel 可测，两个 Borel 可测映射之和也未必可测。限制在**值域 $f(X)$ 可分**的前提下，弱可测与 Borel 可测等价（命题 7.A.1，用可分闭子空间单位球内可数稠密向量取上确界表示 $\|f(x)-v\|$）；若再满足 $\int_X\|f(x)\|_H\,\mathrm{d}\mu(x)<\infty$，称 $f$ **Bochner 可积**。此时共轭线性配对 $\eta\mapsto\int_X\langle\eta,f(x)\rangle\,\mathrm{d}\mu(x)$ 有界（范数至多 $\int\|f\|\,\mathrm{d}\mu$），由 Riesz–Fréchet 定理唯一确定积分向量 $\int_X f\,\mathrm{d}\mu\in H$（定理 7.A.10），并满足第一可数指标网下的向量控制收敛定理与积分号下求导法则（定理 7.A.11–7.A.12）。

[返回目录](index.md){ .md-button }
