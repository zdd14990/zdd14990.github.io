---
title: "目标裁剪的自适应镜像快速高斯变换算子（MOI-FGT）"
title_en: "Target-Clipped Adaptive Method-of-Images Fast Gauss Transform Operator (MOI-FGT)"
date: 2026-12-06
updated: 2026-12-15
render_macros: false
description: "针对二维通道水平周期、上下固壁零 Dirichlet 混合边界热方程，结合源端四象限奇偶合成、目标象限裁剪、多通道自适应判据与工作区缓冲池，在单次自适应 BoxFGT 内核中完成推进，并记录四项源码缺陷的数学分析与修复验证。"
standfirst_zh: "针对水平周期、上下固壁零温条件下的二维通道无源热传导问题，在单次自适应 BoxFGT 内核中结合源端四象限奇偶合成、目标象限掩码与镜像奇偶系数同步，配合按通道自适应阈值、持久化工作区缓冲池与同核宽多场批量传播，并给出四项源码缺陷的数学分析与回归验证。"
standfirst_en: "A single-call target-clipped adaptive BoxFGT operator for 2D channel heat equations with periodic horizontal and homogeneous Dirichlet wall boundary conditions, combining four-quadrant source parity synthesis, 25% target-quadrant clipping, channel-wise adaptive criteria, workspace pooling, and multi-field batch propagation alongside four source-audit fixes."
category_en: "Applied Mathematics"
bilingual: true
zdd_assets:
  - bilingual
hide:
  - navigation
categories:
  - 应用数学
  - Rayleigh–Bénard
tags:
  - fgt
  - method-of-images
  - heat-equation
  - adaptive-mesh
  - chebyshev
---
# 目标裁剪的自适应镜像快速高斯变换算子（MOI-FGT）

<!-- zdd-lang:zh -->

## 1. 问题描述 {#zh-sec-1}

### 1.1 无源齐次热传导初边值问题 {#zh-sec-1-1}

考虑二维通道区域 $D = [0,1) \times [0,1]$ 上的无源齐次热方程：

$$
\begin{cases}
\partial_t u(x,z,t) = d\,\Delta u(x,z,t), & (x,z)\in D,\; t > 0, \\[4pt]
u(x+1,z,t) = u(x,z,t), & z\in[0,1],\; t > 0, \\[4pt]
u(x,0,t) = u(x,1,t) = 0, & x\in[0,1),\; t > 0, \\[4pt]
u(x,z,0) = v(x,z), & (x,z)\in D,
\end{cases}
$$

其中 $d > 0$ 为常数扩散率，水平方向 $x$ 为 $1$-周期边界，上下固壁 $z=0,1$ 为零温（齐次 Dirichlet）边界。

初值场 $v$ 定义在自适应 2:1 平衡物理四叉树 $T_{\text{in}}$ 上，每个叶盒存放 $8\times 8$ 个 Chebyshev 节点的温度值。给定时间步长 $s > 0$ 与容差参数 $\varepsilon \in [10^{-15},1)$，单步热传播算子

$$
u(\cdot, s) = H(s)v := e^{ds\Delta_D} v
$$

生成 $t=s$ 时刻的平衡四叉树 $T_{\text{out}}$ 及其叶盒上的节点温度 $u$。程序按通道设置阈值，结合谱尾、壁面、独立探针和合并残差决定网格。第 2.3 节说明这些判据，第 4、6 节给出采样误差。

直接套用自由空间或双周期 BoxFGT [1–4] 求解这一混合边界问题，主要多出两块开销：

1. 计算域扩大四倍：标准 BoxFGT 只支持自由空间或全方向周期边界。要在 $z=0,1$ 施加零温条件，需将 $D=[0,1)\times[0,1]$ 沿 $z$ 作奇反射，再沿 $x$ 复制一倍以凑成正方形四叉树根盒，扩成边长 $L_0=2$ 的双周期超胞 $\tilde D=[0,2)^2$。若直接在 $\tilde D$ 上跑完整 BoxFGT（`MOI_FULL`），源叶与目标叶都是单胞物理树的 4 倍，实测耗时约为同分辨率单胞周期 FGT 的 $2.7\text{–}6.2$ 倍。
2. 外层探针反复重算：若把 BoxFGT 当作固定树黑盒（`ifnewtree=0`），靠外层“细分探针树 → 重跑 FGT → 检查插值残差”来搭自适应网格，工作树每改一次就得重跑一次 FGT（首轮达标时只需一次；网格未变时 `moi_outer_probe.f90` 通过 `same_mesh` 与 `fresh` 直接复用）。本文未单独采集外层探针方案的调用次数与耗时。

本文实现的自适应算子 `moi_adaptive`（单场入口 `adaptive_heat`、同核宽多场批量入口 `adaptive_heat_vec`，保留兼容封装 `moi_native`）从算法与内存结构两方面消除了上述冗余开销：

- 启用内核自带的单步自适应选树（`ifnewtree=1`），每步固定只调 1 次 FGT；
- 内核利用四象限奇偶对称性从物理象限合成镜像平面波系数，同时裁剪镜像目标。根盒合并仍需处理四个子盒，各阶段的工作量见第 5 节。
- 在 `moi_adaptive`、`boxfgt_target` 与 `tree_vol_coeffs_nd` 中采用持久化按需扩容工作区缓冲池与活跃盒区间紧凑遍历（$O(N_{\text{active}})$），避免按满四叉树容量重复分配与整块清零，并支持 `nd >= 1` 多通道共享建树与平面波遍历（2 的整数次幂 0-ULP 通道幅值均衡）。

综合上述优化后，常规近场与多级平面波分支下单步墙钟耗时较 `MOI_FULL` 节省 48.5%–68.8%，耗时倍数降至同分辨率单胞周期 FGT 的 1.10×–1.39×（多级平面波 L5 在 $\varepsilon=10^{-12}$ 下仅为 1.11×），宽核根 Fourier 分支亦由 6.17× 降至 2.10×（表 5.1）。

## 2. 算法原理与完整流程 {#zh-sec-2}

### 2.1 物理四叉树与分片 Chebyshev 表示 {#zh-sec-2-1}

物理域 $D=[0,1)\times[0,1]$ 用满足 **2:1 平衡约束**（含跨 $x=0/1$ 周期接缝及对角邻接）的四叉树 $T_{\text{phys}}$ 剖分。设叶盒 $b$ 位于第 $\ell$ 层、列号 $i\in\{1,\dots,2^\ell\}$、行号 $j\in\{1,\dots,2^\ell\}$，其边长与中心坐标为

$$
w_\ell = 2^{-\ell}, \qquad (c_x, c_z) = \left(\Big(i - \frac{1}{2}\Big)w_\ell,\; \Big(j - \frac{1}{2}\Big)w_\ell\right).
$$

每个物理叶盒存放 $K\times K$（$K=8$，共 $64$ 个）第一类 Chebyshev 零点上的温度值：

$$
s_m = \cos\frac{(17-2m)\pi}{16} \in (-1,1), \qquad x_m = c_x + \frac{w_\ell}{2}s_m, \qquad z_n = c_z + \frac{w_\ell}{2}s_n \qquad (m,n=1,\dots,8).
$$

盒内温度场由双七次张量积 Chebyshev 插值多项式表示。所有节点均位于开区间内部，不落在固壁 $z=0,1$ 或周期接缝 $x=0,1$ 上。

### 2.2 镜像奇延拓（MOI）与混合边界条件的等价性 {#zh-sec-2-2}

给定物理树 $T_{\text{phys}}$ 上的初值 $v(x,z)$，在双周期超胞 $\tilde D=[0,2)^2$ 的四个象限 $q = q_x + 2q_z \in \{0,1,2,3\}$（$q_x,q_z\in\{0,1\}$）上定义延拓场 $\tilde v(x,z)$：

$$
\tilde v(x,z) = \begin{cases}
v(x,z), & (x,z)\in[0,1)\times[0,1) \quad (q=0,\text{ 物理象限}), \\[4pt]
v(x-1,z), & (x,z)\in[1,2)\times[0,1) \quad (q=1,\text{ 水平周期复制}), \\[4pt]
-v(x,2-z), & (x,z)\in[0,1)\times[1,2) \quad (q=2,\text{ 关于 } z=1 \text{ 奇反射}), \\[4pt]
-v(x-1,2-z), & (x,z)\in[1,2)\times[1,2) \quad (q=3,\text{ 周期复制 + 奇反射}),
\end{cases}
$$

再将 $\tilde v$ 按周期 $(2,2)$ 延拓至全平面 $\mathbb{R}^2$。记高斯核宽参数为 $\delta=4ds$（自由空间热核在单个坐标方向上的方差为 $2ds=\delta/2$），超胞上的双周期热核为

$$
G_{\text{per},\delta}(x,z) = \frac{1}{\pi\delta}\sum_{m_x\in\mathbb{Z}}\sum_{m_z\in\mathbb{Z}} \exp\!\left(-\frac{(x-2m_x)^2+(z-2m_z)^2}{\delta}\right).
$$

超胞卷积 $\tilde u = G_{\text{per},\delta} *_{\tilde D} \tilde v$ 限制回 $D$ 就是原初边值问题的精确解：

- 当 $s\to 0^+$ 时，$G_{\text{per},4ds}$ 收敛为周期 Dirac 核，分片有界初值在 $L^2$ 意义下恢复，连续点处逐点恢复（若相邻叶盒交界面两侧迹不连续，界面点极限可能与单侧取值不同）；
- 平移不变性保证 $s>0$ 时 $\tilde u(x+1,z)=\tilde u(x,z)$；
- $\tilde v$ 关于 $z=0,1$ 奇对称而高斯核偶对称，积分后自然满足 $\tilde u(x,0)=\tilde u(x,1)=0$。

又因 Chebyshev 零点关于原点对称（$s_{9-n} = -s_n$），构造 $q\in\{2,3\}$ 象限的奇反射叶盒时无需多项式插值，只需沿 $z$ 方向倒序并取负号：

$$
\tilde v_{m,\,n}^{(e)} = -v_{m,\,9-n}^{(b)} \qquad (m,n=1,\dots,8).
$$

### 2.3 源端四象限奇偶合成、目标象限裁剪与镜像叶同步 {#zh-sec-2-3}

底层 BoxFGT 计算未归一化的双周期高斯卷积势，再除以 $\pi\delta$ 得到温度场：

$$
\Phi(\boldsymbol{x}) = \iint_{\tilde D} \sum_{\boldsymbol{m}\in\mathbb{Z}^2} \exp\!\left(-\frac{\lVert\boldsymbol{x}-\boldsymbol{y}-2\boldsymbol{m}\rVert^2}{\delta}\right)\tilde v(\boldsymbol{y})\,d\boldsymbol{y}, \qquad u(\boldsymbol{x}) = \frac{\Phi(\boldsymbol{x})}{\pi\delta}.
$$

内核按核宽 $\delta$ 和盒宽选择截断层 `npwlevel` 与展开阶数 `npw`。在周期树上，如果截断层落在树内的第 0 或第 1 层，就用根盒 Fourier 展开。窄核若满足 `npwlevel > 0` 且 `npwlevel >= nlevels`，则直接进入近场积分。这里 `nlevels` 包含预留细化层。其他情况下，程序只对标记 `ifpwexp=1` 的盒建立平面波展开，并对非空近邻列表直接积分。非均匀树上的一次调用可以只执行其中一种计算，也可以同时执行两种。

裁剪路径 `MOI_CLIP`（`boxfgt_target`）仅将超胞根盒与 $q=0$ 物理象限内的盒标记为目标盒（`itarget(ibox) = 1`），其余三个镜像象限置为 `0`，并同时裁剪源端与目标端冗余计算：

- 源端四象限奇偶对称合成（Steps 1–2）：BoxFGT 以各盒自身中心 $\boldsymbol{c}_B$ 为局部原点定义平面波或 Fourier 多极系数 $a_B(k_x, k_z)$（实源条件下仅存 $k_z \le 0$ 半谱）。设物理象限盒 $B^{(0)}$ 的中心为 $(c_x, c_z)$，其余三个象限对应盒 $B^{(1)}, B^{(2)}, B^{(3)}$ 的中心依次为 $(c_x+1, c_z)$、$(c_x, 2-c_z)$、$(c_x+1, 2-c_z)$。由于全局平移 $+1$ 与反射轴 $2-\cdot$ 已并入盒心坐标，任意叶盒及象限内祖先盒（$\tilde\ell \ge 1$）在零 Dirichlet 奇延拓下的盒心平面波系数满足零复乘恒等式

$$
a_{B^{(1)}}(k_x, k_z) = a_{B^{(0)}}(k_x, k_z), \qquad a_{B^{(2)}}(k_x, k_z) = a_{B^{(3)}}(k_x, k_z) = -a_{B^{(0)}}(k_x, -k_z) = -\overline{a_{B^{(0)}}(-k_x, k_z)}.
$$

  `MOI_CLIP` 在物理象限执行平面波形成和象限内部的向上合并，其余三个象限的系数由索引翻转与共轭关系生成。在根盒 Fourier 分支，四个象限还需各自向根盒传递一次。
- 目标端裁剪（Steps 3–6）。仅对标记为目标的盒执行远场平移、下行传递、叶求值与近场直接积分。表 5.2 分开列出初始近场与细化近场的计数。
- 叶盒系数同步（Steps 8–10）。在物理叶盒上执行正交多项式变换 `ortho_trans_nd`。镜像叶盒通过 `moi_sync_quad_leaves` 批量同步或由 `moi_image_leaf` 逐盒恢复。系数满足

$$
\tilde c_{k_x,k_z}^{(e)} = c_{k_x,k_z}^{(b_{\text{phys}})} \quad (q=1), \qquad \tilde c_{k_x,k_z}^{(e)} = (-1)^{k_z+1}c_{k_x,k_z}^{(b_{\text{phys}})} \quad (q=2,3).
$$

IEEE-754 浮点数取负只翻转符号位，尾数不变，因此镜像叶与物理原像的高阶尾指标逐位相等（0 ULP）。

Step 8 先判断物理叶盒是否需要细化，再同步镜像。Step 9 的 `vol_tree_coarsen_moi` 在每一层先为物理父盒计算合并判据，再为同层镜像复制系数与判定值。只有找不到原像或原像的判定值不可用时，才根据镜像父盒的四个子叶重新计算。拓扑变化后，Step 10 按需恢复双周期 2:1 平衡，最后提取 $q=0$ 子树。

#### 容差参数的实际含义 {#zh-sub-7}

在本文的二维周期镜像算子中，记 $Q_j$ 为第 $j$ 通道初始卷积势 $\Phi_j$ 在扩展树上的求积二范数，$V_j$ 为源节点绝对值的最大值。使用内核工作尺度，通道阈值为

$$
\tau_j=\max\left(\frac{\varepsilon Q_j}{2},\,128\,\epsilon_{\rm mach}\,\pi\delta\, V_j\right).
$$

第一项中的 $1/2$ 来自超胞面积的平方根倒数，第二项给出舍入误差下限。各项残差分别除以本通道阈值。阈值为零时仅零残差通过。细化判据 $R_{\rm ref}$ 取谱尾与适用的壁面、探针残差比的最大值。已经超限的盒可以提前结束检查。粗化判据 $R_{\rm merge}$ 还需检查合并前后的插值差，见第 7.1 节。通过条件为比值不超过 1。这些局部检查不能保证全域逐点误差，初值插值和核截断也会影响精度。

预留层数或局部表深度不足时，严格模式返回 ADAPTIVE_CAPACITY。第 4 节及表 5.1、5.2 报告严格模式结果。表 5.3 单独测量限层条件下的批处理吞吐量。

### 2.4 算法伪代码 {#zh-sec-2-4}

---

**Algorithm 2.1** 单步目标裁剪自适应 MOI-FGT 热核传播算法

---

&emsp;**procedure** $\mathrm{ADAPTIVE\_HEAT}(T_{\text{in}},\, v,\, d,\, s,\, \varepsilon,\, T_{\text{out}},\, u)$
&emsp;&emsp;$\triangleright$ **Input**: 周期 2:1 平衡物理树 $T_{\text{in}}$（最深层 $L$），初值 $v$，扩散率 $d>0$，步长 $s>0$，容差 $\varepsilon$
&emsp;&emsp;$\triangleright$ **Output**: 新平衡物理树 $T_{\text{out}}$，温度场 $u = e^{ds\Delta_D}v$
&emsp;&emsp;$\triangleright$ **Step 1** 构造镜像扩展树与目标掩码
&emsp;&emsp;在 $[0,2)^2$ 上建立扩展树 $\tilde T$，设最大层上限 $\tilde L \leftarrow L + 1 + L_{\text{extra}}$
&emsp;&emsp;对根盒及 $[0,1)^2$ 内盒置 $\chi(B) \leftarrow 1$，其余镜像盒置 $\chi(B) \leftarrow 0$
&emsp;&emsp;按水平周期复制与 $z$ 向奇反射填充四象限源值 $\tilde v$
&emsp;&emsp;$\triangleright$ **Step 2** 源端奇偶合成与目标裁剪 FGT 求值（整步仅调用 1 次内核）
&emsp;&emsp;在物理象限形成平面波并向上合并，按对称关系生成镜像系数。根盒 Fourier 分支再合并四象限。
&emsp;&emsp;仅对 $\chi(B) = 1$ 的目标盒执行 M2L、L2L、平面波求值与 `list1` 近场积分
&emsp;&emsp;对 $\chi(B) = 1$ 的叶盒作正交多项式变换，得到势值与系数 $(\Phi|_B,\, \tilde c|_B)$
&emsp;&emsp;按奇偶关系同步镜像叶盒的势与展开系数。
&emsp;&emsp;计算各通道阈值 $\tau_j$ 和各叶盒的 $R_{\rm ref}$。
&emsp;&emsp;$\triangleright$ **Step 3** 多波自适应细化
&emsp;&emsp;**if** 严格模式 **and** 在层数上限 $\tilde L$ 仍有叶盒满足 $R_{\rm ref}(B)>1$ **then**
&emsp;&emsp;&emsp;**return** `ADAPTIVE_CAPACITY`
&emsp;&emsp;**end if**
&emsp;&emsp;**while** 仍有待分裂叶盒（入队条件见算法 7.2） **do**
&emsp;&emsp;&emsp;第一遍（$\chi = 1$）：分裂物理叶盒并计算四子盒 $(\Phi,\, \tilde c)$
&emsp;&emsp;&emsp;第二遍（$\chi = 0$）：分裂对应镜像叶盒并按奇偶同步子盒数据
&emsp;&emsp;&emsp;检查子盒并按算法 7.2 更新队列。严格模式下容量耗尽即返回 `ADAPTIVE_CAPACITY`。
&emsp;&emsp;**end while**
&emsp;&emsp;$\triangleright$ **Step 4** 自底向上粗化与按需 2:1 平衡
&emsp;&emsp;**if** $\tilde L_{\text{active}} \ge 2$ **then**
&emsp;&emsp;&emsp;**for** $\tilde\ell = \tilde L_{\text{active}} - 1$ **downto** $1$ **do**
&emsp;&emsp;&emsp;&emsp;按算法 7.1 检查四个子盒均为叶盒的父盒 $P$。当 $R_{\rm merge}(P)\le 1$ 时合并。
&emsp;&emsp;&emsp;**end for**
&emsp;&emsp;**end if**
&emsp;&emsp;**if** $N_{\text{new}} + N_{\text{del}} > 0$ **and** $\tilde L_{\text{active}} \ge 2$ **then**
&emsp;&emsp;&emsp;在 $\tilde T$ 上执行双周期 2:1 平衡，对补分裂叶盒作多项式插值
&emsp;&emsp;**end if**
&emsp;&emsp;$\triangleright$ **Step 5** 抽取物理子树
&emsp;&emsp;提取 $[0,1)^2$ 象限子树作为 $T_{\text{out}}$，置 $u|_B \leftarrow (\pi\delta)^{-1}\Phi|_B$
&emsp;**end procedure**

---

## 3. 测试算例设计 {#zh-sec-3}

测试套件包含五组算例，分别检验计算耗时、混合边界精度、容差响应、多步耗散粗化与边界异常情况：

1. **四类计算分支与单胞 FGT 耗时基准**：取同时满足 $z=0,1$ 零 Dirichlet 与 $[0,1]$ 水平周期条件的精确解波包初值

$$
v_{\text{pkt}}(x,z) = \cos^8\!\big(\pi(x-0.375)\big)\big[\sin(2\pi z) + 0.25\sin(4\pi z)\big],
$$

   在相同物理网格下对比 `UNIT_PERIODIC`（1.00× 基准）、`MOI_FULL` 与 `MOI_CLIP` 在纯近场、多级平面波、最深层平面波、宽核根盒 Fourier 四种分支下的墙钟时间倍数与各阶段操作计数。
2. **混合边界与跨接缝链式推进**。奇次模连续推进两步，无中间重采样。临界测试取 eps=2.41e-11，第 1 步最接近阈值的指标比为 0.999555。另测试抛物初值和宽核奇次竖直模。
3. **容差扫描（$\varepsilon=10^{-3}\sim 10^{-12}$）**：在 `packet L5`（输入 `1024` 物理叶）上考察展开阶数 `npw`、粗化后物理叶数、稠密网格采样最大误差与单胞耗时倍数随 $\varepsilon$ 的变化。
4. **纯耗散多步演化自动粗化**：从局域高斯热羽流（初始 `2530` 物理叶，最深 L7）连续推进 10 步自由衰减及一步长时演化，记录网格粗化轨迹与单步耗时，逐步核查节点最大值与叶节点求积二范数不递增（容许 $10^{-12}$ 舍入裕度）。
5. **周期折叠与容量测试**。覆盖多波细化、未钳制触顶、单胞根叶、周期求值与多场批量传播。

## 4. 实验结果 I：数值正确性、周期性与零温壁边界验证 {#zh-sec-4}

**表 4.1** 裁剪前后物理树拓扑、节点差、对解析解的最大绝对误差与边界残差验证。

|算例|$\varepsilon$|FGT calls|物理叶：输入 → 输出|full / clip 节点最大差|对解析解的最大绝对误差（full / clip）|壁温残差 / 周期缝残差|
|---|---:|---:|---:|---:|---:|---:|
|跨接缝链，第 1 步|1e-10|1|352 → 844|2.78e-16|2.275e-12 / 2.275e-12|9.05e-13 / 8.51e-12|
|跨接缝链，第 2 步|1e-10|1|844 → 844|5.55e-16|1.710e-12 / 1.710e-12|9.02e-13 / 8.45e-12|
|跨接缝链，第 1 步|2.41e-11|1|352 → 1012|3.89e-16|1.733e-12 / 1.733e-12|1.73e-13 / 2.03e-12|
|跨接缝链，第 2 步|2.41e-11|1|1012 → 1012|4.44e-16|9.884e-13 / 9.884e-13|1.72e-13 / 2.02e-12|
|波包 L4（纯近场+加密）|1e-12|1|256 → 5458|0|2.659e-10 / 2.659e-10|1.59e-14 / 1.99e-13|
|波包 L5（多级平面波）|1e-12|1|1024 → 3484|5.55e-16|3.013e-13 / 3.013e-13|1.50e-14 / 2.53e-13|
|波包 L6（最深层平面波）|1e-12|1|4096 → 4096|1.67e-16|2.132e-14 / 2.132e-14|2.28e-15 / 4.28e-16|
|波包 L5（宽核根 Fourier）|1e-12|1|1024 → 1024|8.33e-17|6.217e-15 / 6.217e-15|4.27e-16 / 5.07e-16|
|零温壁边界层 $z(1-z)$|1e-12|1|1024 → 1216|2.22e-16|5.895e-14 / 5.895e-14|1.39e-14 / 5.55e-16|
|宽核奇次竖直模 $\sin(\pi z)$|1e-12|1|256 → 880|1.11e-16|1.018e-13 / 1.018e-13|9.73e-17 / 4.16e-16|
|二维非均匀局部斑（细化+粗化）|1e-10|1|346 → 5122|8.67e-18|见图 4.3|6.39e-15 / 7.25e-14|
|热斑加密至 L9|1e-10|1|1774 → 2632|6.94e-18|见图 4.3|6.43e-15 / 9.51e-14|

链式算例在叶盒节点比较，其余有解析解的算例取两组稠密采样网格中的最大误差。L4 波包给予 3 层额外空间，最大误差 2.659e-10。请求容差描述局部判据，初值插值误差仍可能占主导。

![图 4.1：波包采样误差、同容差下的下壁面温度剖面和八组 Clip 边界残差。A 中方框和圆点几乎重合。](../../../assets/moi-fgt-operator/figures/fig_correctness_bc_cn.png)

配对算例的物理叶盒集合一致，节点最大差为 5.55e-16。镜像指标最大差为 0.0。图 4.1B 固定抛物初值、L5 输入、h = 5e-4 和请求容差 1e-6。双周期的壁面残差为 2.423e-02，镜像裁剪为 6.872e-08。表 4.1 另列镜像裁剪在 1e-12 下的结果。

图 4.2 的三个算例都从 346 叶的初始树独立推进一步，采样间隔与位置相同。上排采用统一的反双曲正弦色标，刻度为温度实值，下排展示实际网格和叶盒层级。这里检验 Full 与 Clip 的一致性，连续初值的独立积分对照见图 4.3。

![图 4.2：二维非均匀初值随扩散尺度 $h=ds$ 的自适应加密与粗化网格演化。](../../../assets/moi-fgt-operator/figures/fig_adaptive_meshes_cn.png)

**热斑输入分辨率。** 对 h = 2e-5 的第一幅图，在 641 × 641 个点分别检验两种参考解。将程序实际接收的分片多项式逐叶直接积分，Clip 的最大采样误差为 3.382e-12。直接积分连续初值时，误差为 1.244e-01。两种参考解之差为 1.244e-01，表明主要误差已在初始采样时产生。

随后只对与热斑支撑圆盘相交的盒子加密，恢复 2∶1 平衡后重新采样，其他参数相同。加密至 L9 时输入有 1774 叶，最大采样误差降至 5.794e-11。连续参考解对背景模态作解析演化，对局部热斑作镜像高斯积分，逐轴从 224 点增加到 320 点后最大变化为 2.52e-14。此差值衡量求积稳定性。

![图 4.3：热斑横截面与六种输入网格下的最大采样误差。L9 与独立参考的曲线在图示尺度重合。](../../../assets/moi-fgt-operator/figures/fig_source_control_cn.png)

## 5. 实验结果 II：调用次数、单胞 FGT 时间倍数与操作数分解 {#zh-sec-5}

每批先预热一次，再在单线程下测量 3 至 6 次。四批交替运行各方法。表 5.1 的毫秒数取四个批均值的中位数，倍数与节省率由同批配对比值取中位数，直接对两列时间相除一般会得到不同结果。

非均匀算例于 2026-12-15 21:24:20 单独复测。两种模式均从 3 至 5 层初始树出发，h = 2e-5，容差 1e-10。严格模式预留 1、2、3 层都返回容量不足，预留 4 层得到 5122 个叶盒，最深 L9。此前预留一层、允许截停的对照仅有 880 叶，节省 57.2%，未计入主表。表 6.1 使用独立容差扫描，各取预热后三次耗时的中位数再求比。

### 5.1 相对 $1\times 1$ 单位周期胞 FGT 的耗时倍数 {#zh-sec-5-1}

**表 5.1** 四个波包及两种热斑输入的整步耗时。仅波包与单胞周期 FGT 共用解析解。

|计算分支与规模|每步 FGT calls|单胞周期 FGT 基准 (ms)|未裁剪 MOI Full (ms / 单胞倍数)|目标裁剪 MOI Clip (ms / 单胞倍数 [范围])|Clip 较 Full 节省|
|---|---:|---:|---:|---:|---:|
|纯近场 + 自适应加密（L4，$h=5\times 10^{-6}$）|1|85.90|253.63（2.74×）|125.56（1.39× [1.31×, 1.64×]）|48.5%|
|多级平面波下行（L5，$h=5\times 10^{-5}$）|1|214.14|757.96（3.49×）|249.02（1.11× [1.08×, 1.21×]）|67.5%|
|最深层平面波平移（L6，$h=5\times 10^{-6}$）|1|246.79|890.24（3.62×）|280.49（1.10× [1.05×, 1.24×]）|68.8%|
|宽核根盒 Fourier（L5，$h=0.02$）|1|7.83|48.06（6.17×）|16.40（2.10× [2.06×, 2.14×]）|65.8%|
|热斑原始输入树|1|—|348.19|160.08|50.6%|
|热斑加密至 L9|1|—|536.76|201.63|62.2%|

![图 5.1：A 的点和短须分别给出四批耗时均值的中位数和范围。B 列出同一非均匀树的实测计数，两图横轴均为对数轴。](../../../assets/moi-fgt-operator/figures/fig_fgt_cost_multiples_cn.png)

### 5.2 各阶段操作计数、工作区缓冲池与同核宽多场批量传播 {#zh-sec-5-2}

**表 5.2** 每次 FGT 的分项计数。五个平面波计数器记录初始平面波形成、M2M、M2L、L2L 和叶求值调用次数。初始近场计入实际处理的周期镜像，细化近场累计邻居列表长度。各列单位不同，不应相加估算浮点运算量。

|算例|延拓源叶数|源端形成 / 上行（Full → Clip）|初始近场 / 细化列表项（Full → Clip）|M2L / L2L / 叶求值（Full → Clip）|
|---|---:|---|---|---|
|波包 L4（纯近场+细化）|1024|0 / 0 → 0 / 0|9216 / 249696 → 2304 / 62424|0 / 0 / 0 → 0 / 0 / 0|
|波包 L5（多级平面波）|4096|4096 / 5120 → 1024 / 1280|0 / 0 → 0 / 0|2048 / 5120 / 4096 → 512 / 1280 / 1024|
|波包 L6（最深层平面波）|16384|16384 / 16384 → 4096 / 4096|0 / 0 → 0 / 0|32768 / 16384 / 16384 → 8192 / 4096 / 4096|
|波包 L5（宽核根 Fourier）|4096|4096 / 5460 → 1024 / 1368|0 / 0 → 0 / 0|0 / 5460 / 4096 → 0 / 1365 / 1024|
|二维非均匀（PW+近场混合，细化+粗化）|1384|1128 / 1024 → 282 / 256|2792 / 229184 → 698 / 57296|2328 / 1024 / 1128 → 582 / 256 / 282|
|热斑加密至 L9|7096|6816 / 8416 → 1704 / 2104|3456 / 3200 → 864 / 800|3016 / 8416 / 6816 → 754 / 2104 / 1704|

**表 5.3** 多场批处理吞吐量。在 L4 均匀输入上取 h = 2.5e-5，容差 1e-12，允许限层截停且不预留额外层。每项为 12 次测量的均值。

|批量通道数|执行方式|串行调用耗时 (ms)|批量向量化耗时 (ms)|实测加速比|
|---|---|---:|---:|---:|
|`nd = 2`|2 次独立 `adaptive_heat` vs 1 次 `adaptive_heat_vec`|9.18|4.29|2.14×|
|`nd = 4`|4 次独立 `adaptive_heat` vs 1 次 `adaptive_heat_vec`|12.46|4.96|2.51×|

图 5.1B 所用原始输入树的 7 项计数均降至原来的四分之一，整步实测节省 50.6%。根盒 Fourier 分支的 M2M 需合并四个象限，计数为 (5460 − 4) / 4 + 4 = 1368，略高于 5460 的四分之一。

## 6. 实验结果 III：容差扫描与平滑区自动粗化（$\varepsilon = 10^{-3} \sim 10^{-12}$） {#zh-sec-6}

在均匀网格波包算例（`packet L5`，输入 `1024` 物理叶，$h=5\times 10^{-5}$）上扫描四档请求容差 $\varepsilon$：

**表 6.1** 四档请求容差 $\varepsilon \in [10^{-12}, 10^{-3}]$ 下的谱阶数、自动粗化输出叶数与单胞耗时倍数。

|请求容差 $\varepsilon$|平面波数 `npw`|输出物理叶（修复前 → 修复后）|full/clip 节点最大差|实际误差 $E_{\text{clip}}$|单胞 FGT (ms)|MOI Full (ms / 倍数)|MOI Clip (ms / 倍数)|
|---:|---:|---:|---:|---:|---:|---:|---:|
|`1e-03`|20|1024 → 16|3.64e-16|8.406e-05|20.06|73.30（3.65×）|24.48（1.22×）|
|`1e-06`|30|1024 → 196|4.44e-16|1.957e-08|22.16|77.62（3.50×）|31.38（1.42×）|
|`1e-09`|66|1024 → 1012|5.55e-16|1.400e-11|75.07|217.54（2.90×）|69.00（0.92×）|
|`1e-12`|78|1024 → 3484|5.55e-16|3.013e-13|197.29|777.72（3.94×）|217.86（1.10×）|

四档容差下 Full 与 Clip 的物理网格一致，节点最大差为 5.55e-16。输入为 1024 个叶盒，输出可能增加或减少，具体取决于细化与粗化的共同作用。

## 7. 源码审查发现的问题与修复验证 {#zh-sec-7}

本节记录源码审查中定位的四处问题，逐一说明触发原因、相关定量关系、修复办法与回归测试结果。

### 7.1 问题一：无源耗散演化与粗容差下粗化阶段（Step 9）被跳过 {#zh-sec-7-1}

#### (1) 问题原因 {#zh-sub-17-1}

原 `vendor/fgt/src/bfgt/boxfgt_target.f` 第 1593–1594 行与 `boxfgt.f` 第 1518–1519 行写有两道门控：

```fortran
if (nnewboxes.eq.0) goto 5000
if (nnewboxes.lt.0.1d0*nboxes0) goto 4800
```

只有当本步发生细化、且新增盒数达到原总盒数 10% 时，程序才会进入 Step 9（`vol_tree_coarsen_moi` / `vol_tree_coarsen`）。无源热传导具有强耗散性，高频分量随时间指数衰减，多步推进中绝大多数步满足 `nnewboxes == 0`，程序直接跳至 `5000` 退出，初始加密网格因此一直保留无法粗化。

放开这两道门控后，源码审查与 `-fcheck=all` 运行时检查又暴露出三处连带越界缺陷：

1. 对照路径 `tree_vol_coeffs_nd.f:vol_tree_coarsen` 的层循环下界原为 `ilev = 0`，当长时耗散趋近零场时，会把超胞 $[0,2)^2$ 的 4 个第 1 层象限根盒继续合并回第 0 层超胞根盒，破坏四象限结构；
2. `tree_vol_coeffs_nd.f:3215` 在尾部列表为空（`nbloc = 0`）时仍访问 `iflag(0)`，触发数组下界越界；
3. `tree_vol_coeffs_nd.f:3093` 在单胞树粗化回单根叶（`nlevels = 0`）后仍进入 Step 10 访问 `laddr(1,2)` 越界。

历史归档中的退化现象：取中心 $(0.37,0.42)$、宽度参数 $s_0=5\times 10^{-4}$ 的高斯热羽流，初始网格含 `2530` 片物理叶（最深 L7），在 $\varepsilon=10^{-8}$ 下连续推进 10 步至 $t=3.95\times 10^{-2}$。修复前全部 10 步 `nnewboxes = 0, ndelboxes = 0`，物理叶数始终停在 **`2530` 叶（L7）**，10 步累计耗时 `1973.75 ms`（第 10 步仍需 `90.42 ms`）；表 6.1 的容差扫描在 $\varepsilon=10^{-3},10^{-6},10^{-9}$ 下输出叶数也全部停在 `1024`。

#### (2) 数学分析 {#zh-sub-18-2}

!!! theorem "命题 7.1（无源热半群的高频指数耗散）"
    设 $v\in L^2(D)$ 具有混合 Fourier–正弦展开

    $$
    v(x,z) = \sum_{k\in\mathbb{Z}}\sum_{m=1}^{\infty} \hat v_{k,m}\,e^{2\pi i k x}\sin(m\pi z), \qquad u(x,z,t) = (H(t)v)(x,z) = \sum_{k\in\mathbb{Z}}\sum_{m=1}^{\infty} \hat v_{k,m}\,e^{-\lambda_{k,m} d t}\,e^{2\pi i k x}\sin(m\pi z),
    $$

    其中特征值 $\lambda_{k,m} = 4\pi^2 k^2 + \pi^2 m^2 \ge \pi^2 > 0$。记一维 $K$ 点第一类 Chebyshev 零点插值算子的 Lebesgue 常数为 $\Lambda_K = \lVert I_K\rVert_{\infty\to\infty}$（$K=8$ 时 $\Lambda_8 = \frac{1}{8}\sum_{j=1}^8 \cot\frac{(2j-1)\pi}{32} \approx 2.287$ [5]）。则对任意 $t>0$，$u(\cdot,t)\in C^\infty(\overline{D})$，且在边长为 $w_\ell = 2^{-\ell}$ 的任一叶盒 $B$ 上，二维张量积 $K$ 点 Chebyshev 插值余项满足上界：

    $$
    \begin{aligned}
    \lVert u(\cdot,t) - \Pi_B^K u(\cdot,t)\rVert_{L^\infty(B)} &\le \frac{2(w_\ell / 4)^K}{K!}\left(\lVert \partial_x^K u(\cdot,t)\rVert_{L^\infty(B)} + \Lambda_K\,\lVert \partial_z^K u(\cdot,t)\rVert_{L^\infty(B)}\right) \\
    &\le \frac{2(w_\ell/4)^K}{K!}\sum_{k,m}\big((2\pi\lvert k\rvert)^K + \Lambda_K(m\pi)^K\big)\lvert\hat v_{k,m}\rvert\,e^{-\lambda_{k,m}dt}.
    \end{aligned}
    $$

???+ proof "证明"

    先看一维情形：对任意 $g\in C^K([-1,1])$，$K$ 点第一类 Chebyshev 零点插值满足余项界 $\lVert g - I_K g\rVert_\infty \le \frac{1}{2^{K-1}K!}\lVert g^{(K)}\rVert_\infty$ [5]。在边长 $w_\ell$ 的叶盒 $B = [c_x - w_\ell/2, c_x + w_\ell/2]\times[c_z - w_\ell/2, c_z + w_\ell/2]$ 上作仿射换元 $x = c_x + \frac{w_\ell}{2}\xi,\; z = c_z + \frac{w_\ell}{2}\zeta$，由链式法则得到缩放因子 $\frac{1}{2^{K-1}}(w_\ell/2)^K = 2(w_\ell/4)^K$。

    再将二维张量插值余项拆成两项：

    $$
    u - I_x^K I_z^K u = (u - I_x^K u) + I_x^K(u - I_z^K u).
    $$

    结合算子范数 $\lVert I_x^K\rVert_{\infty\to\infty} = \Lambda_K$，分别代入两个方向的一维余项界，即得命题中的第一条不等式；再对 Fourier–正弦级数逐项求导取模，即得第二条不等式。

    每个固定模态的衰减因子 $e^{-\lambda_{k,m}dt}$ 都随 $t$ 减小。当 $\lambda>K/(2dt)$ 时，$\lambda^{K/2}e^{-\lambda dt}$ 也随 $\lambda$ 减小。该估计描述全场模态的衰减，不能据此推断每个叶盒的局部指标或每一步的叶盒数都单调递减。

!!! theorem "命题 7.2（谱尾尺度与粗化的插值误差界）"
    对边长 $w_{\tilde\ell}=2^{1-\tilde\ell}$ 的超胞内父盒 $P$，令 $0\le k_x,k_z< K$。`tens_prod_get_rmask` 保留径向截断以外的模态及任一方向最高两个谱带的并集

    $$
    \mathcal T=\{(k_x,k_z)\mid (k_x+1)^2+(k_z+1)^2\ge K^2
    \ \text{或}\ \max(k_x,k_z)\ge K-2\}.
    $$

    $K=8$ 时，径向条件选出 23 项，两个方向的外带另补 6 项，故 $|\mathcal T|=29$，$r_{\rm sum}=\sqrt{29}$。

    1. **同组系数的谱尾尺度**。固定通道 $j$ 和父盒系数 $\tilde c$，令

    $$
    S_P=\frac{1}{r_{\rm sum}}\left(\sum_{(k_x,k_z)\in\mathcal T}|\tilde c_{k_x,k_z}|^2\right)^{1/2}.
    $$

       Step 8 采用 $\eta=1$，谱尾分量为 $(w_{\tilde\ell}/2)S_P=2^{-\tilde\ell}S_P$。Step 9 采用 $\eta=0$，谱尾分量为 $S_P$。由于 $\tilde\ell\ge1$，通过粗化谱尾检查的同一组系数，其细化谱尾至多为 $\tau_j/2$。这一迟滞关系只对谱尾成立。直接求值得到的系数也可能与四子叶插值得到的系数不同。

    2. **粗化误差界**。设 $\Phi_j^-$ 和 $\Phi_j^+$ 是同一次调用中 Step 9 前后的分片多项式势。假定精确算术、镜像对称成立，并且每个接受的合并都通过 `moi_merge_error` 对所有原始后代叶盒的复核。则物理域内有

    $$
    \left\|u_j^+-u_j^-\right\|_{L^2(D)}
    \le \left\|u_j^+-u_j^-\right\|_{L^\infty(D)}
    \le \frac{\Lambda_K^2\,\tau_j}{\pi\delta}.
    $$

       *证明*　程序先检查父盒谱尾和壁面残差，再将父盒多项式限制到子盒，逐通道比较节点值、边上采样值和四角值。若子盒已经合并过，`merged` 保留原子盒编号，程序沿这些编号递归检查。因此最终父盒在每个原始叶盒的全部 $K^2$ 个节点上与 $\Phi_j^-$ 的差都不超过 $\tau_j$。该差在每个原始叶盒上仍是双向次数不超过 $K-1$ 的多项式。张量插值算子范数至多为 $\Lambda_K^2$，将节点界延拓到整盒，再除以 $\pi\delta$ 并用 $|D|=1$ 即得结论。级联合并已经复核原始叶盒，无需再逐层累加。$\square$

    3. **镜像决策**。若镜像父盒命中同层物理原像且其 `score` 有效，程序直接复用该判定值。各象限由此作出相同的合并决定。

!!! remark "说明"
    该界只估计粗化引入的变化。Step 10 对平衡所需的新子盒做同次多项式限制，在精确算术下保持原多项式。初值表示、卷积和细化误差需要另行估计。

#### (3) 修复方案 {#zh-sub-19-3}

针对上述四处问题做了如下修改：

- 删除 `boxfgt_target.f` 与 `boxfgt.f` 中跳过 Step 9 的两条 `nnewboxes` 判断，只要存在可合并层（超胞 $\tilde L \ge 2$，单胞 $\tilde L \ge 1$）就执行自底向上粗化；
- 在 `vol_tree_coarsen` 中设置 `minclev = merge(1, 0, boxsize(0) > 1.5d0)`，防止超胞四象限根盒合并回第 0 层；
- Step 10 改为仅在 `(nnewboxes > 0 .or. ndelboxes > 0) .and. nlevels >= 2` 时调用，并在 `tree_vol_coeffs_nd.f` 的 `vol_tree_refine_boxes_flag(_interp)` 入口加上 `if (nbloc <= 0) return`。

---

**Algorithm 7.1** 两相奇偶同步粗化与按需 2:1 平衡（修复后 Steps 9–10）

---

&emsp;**procedure** $\mathrm{MOI\_COARSEN\_AND\_REBALANCE}(\tilde T,\, \Phi,\, \tilde c,\, \tau,\, N_{\text{new}})$
&emsp;&emsp;$\triangleright$ **Input** 细化后的扩展树 $\tilde T$（最深层 $\tilde L$），叶势与系数 $(\Phi,\tilde c)$，各通道阈值 $\tau=(\tau_j)$
&emsp;&emsp;$\triangleright$ **Output**: 完成级联粗化与周期 2:1 平衡的扩展树 $\tilde T$，删除盒计数 $N_{\text{del}}$
&emsp;&emsp;$\triangleright$ **Step 1** 自底向上两遍扫描可合并父盒
&emsp;&emsp;令 $\tilde\ell_{\min}\leftarrow 1$，$N_{\rm del}\leftarrow 0$。记录每次合并前的子盒编号。
&emsp;&emsp;**for** $\tilde\ell = \tilde L - 1$ **downto** $\tilde\ell_{\min}$ **do**
&emsp;&emsp;&emsp;**for** $\text{phase} = 1, 2$ **do**
&emsp;&emsp;&emsp;&emsp;**for** 第 $\tilde\ell$ 层满足 $(\chi(P)=1 \Leftrightarrow \text{phase}=1)$ 且四个子盒均为叶盒的父盒 $P$ **do**
&emsp;&emsp;&emsp;&emsp;&emsp;**if** 镜像父盒可匹配物理原像且原像判定值有效 **then**
&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;按奇偶关系复制 $(\Phi|_P,\tilde c|_P)$，复用原像的 $R_{\rm merge}$。
&emsp;&emsp;&emsp;&emsp;&emsp;**else**
&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;由四子叶插值得到 $\Phi|_P$，作正交变换得到 $\tilde c|_P$。
&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;取各通道谱尾与壁面残差比的最大值为 $R_{\rm merge}(P)$。
&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;若比值不超过 1，则用 `moi_merge_error` 递归检查后代叶盒并更新最大值。
&emsp;&emsp;&emsp;&emsp;&emsp;**end if**
&emsp;&emsp;&emsp;&emsp;&emsp;**if** $R_{\rm merge}(P)\le 1$ **then**
&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;标记删除四子盒 $(C_1,\dots,C_4)$，置 $\text{nchild}(P) \leftarrow 0$，$N_{\text{del}} \leftarrow N_{\text{del}} + 4$
&emsp;&emsp;&emsp;&emsp;&emsp;**end if**
&emsp;&emsp;&emsp;&emsp;**end for**
&emsp;&emsp;&emsp;**end for**
&emsp;&emsp;**end for**
&emsp;&emsp;$\triangleright$ **Step 2** 压缩树索引与按需周期 2:1 平衡
&emsp;&emsp;**if** $N_{\text{del}} > 0$ **then**
&emsp;&emsp;&emsp;调用 $\mathrm{VOL\_TREE\_REORG\_AFTER\_COARSEN}$ 压缩树数组并更新最深层 $\tilde L$
&emsp;&emsp;**end if**
&emsp;&emsp;**if** $(N_{\text{new}} > 0 \;\mathbf{or}\; N_{\text{del}} > 0)$ **and** $\tilde L \ge 2$ **then**
&emsp;&emsp;&emsp;按备份周期标志 `iperiod0` 重算同层近邻表，执行带空块保护的 2:1 平衡插值
&emsp;&emsp;**end if**
&emsp;**end procedure**

---

#### (4) 修复前后对比 {#zh-sub-20-4}

**表 7.1** 纯耗散多步演化（初始 `2530` 叶）修复前后的叶盒粗化轨迹与单步墙钟对比。

|扩散步 $n$|累计时间 $t_n$|修复前物理叶 (最深层)|修复后物理叶 (最深层)|本步扩展盒：新增 / 粗化删除|节点处对解析解的最大误差|Full/Clip 最大差|单步毫秒数（历史 → 当前）|
|---:|---:|---:|---:|---:|---:|---:|---:|
|1|0.00020|2530 (L7)|1081 (L7)|0 / 8016|1.155e-09|0.0e+00|192.01 → 99.94|
|2|0.00050|2530 (L7)|883 (L7)|16 / 1216|7.446e-10|7.0e-21|267.66 → 66.63|
|3|0.00100|2530 (L7)|619 (L7)|32 / 1536|6.470e-10|1.1e-18|215.59 → 47.04|
|4|0.00180|2530 (L7)|613 (L6)|128 / 176|2.244e-10|5.6e-17|171.71 → 34.97|
|5|0.00300|2530 (L7)|559 (L6)|160 / 464|4.289e-11|2.2e-16|264.47 → 43.79|
|6|0.00500|2530 (L7)|352 (L5)|0 / 1104|2.214e-11|2.2e-16|230.11 → 25.17|
|7|0.00850|2530 (L7)|349 (L5)|0 / 16|5.167e-12|5.6e-17|269.86 → 20.03|
|8|0.01450|2530 (L7)|253 (L5)|0 / 512|3.797e-12|8.3e-17|160.52 → 14.17|
|9|0.02450|2530 (L7)|196 (L4)|0 / 304|2.971e-12|5.6e-17|111.41 → 10.26|
|10|0.03950|2530 (L7)|172 (L4)|0 / 128|2.222e-12|3.5e-17|90.42 → 9.26|

![图 7.1：当前版本十步扩散的叶盒数和单步耗时。右图单独展示 L5 波包容差扫描。](../../../assets/moi-fgt-operator/figures/fig_audit_coarsening_cn.png)

10 步后叶数降至 172，当前累计耗时 371.26 ms，最终节点最大误差 2.222e-12。修复前的耗时摘自历史数据，运行环境存在差异，两批时间仅分别列示。

### 7.2 问题二：多波细化层计数错误、零预留层漏检与单胞根叶边界 {#zh-sec-7-2}

#### (1) 问题原因 {#zh-sub-22-1}

1. **`UNIT_PERIODIC` 单根叶被误拦**（`src/moi_adaptive.f90:107`）：对 `UNIT_PERIODIC` 输入单根叶树（`nlp = 0`）且 `extra_levels = 0` 时，`last = 0` 被原本针对 MOI 超胞的检查 `if (last < 1) return` 拦截，即便输入常数场 $v\equiv 1$ 也返回 `status = 2`（`ADAPTIVE_CAPACITY`）。
2. **`extra_levels = 0, clamp_level = .false.` 跳过顶层误差检查**（`boxfgt_target.f:1391`）：Step 8 初检循环原只遍历 `ilev = 0..nlevels-1`。当 `extra_levels = 0` 时，最深输入叶盒恰好位于 `ilev = nlevels`，误差检查被全部跳过；在 L2 粗网格上对高频波 $\cos(12\pi x)\sin(9\pi z)$ 请求 $\varepsilon=10^{-12}$ 仍返回 `status = 0`，节点最大误差达 `6.607e-03`。
3. **多波细化层计数每次加 2 与局部表阶数固定**（`boxfgt_target.f:1478, 1502, 705`）：原代码在父盒分裂时先令 `irefinelev(ibox) += 1`，紧接着又赋 `irefinelev(jbox) = irefinelev(ibox) + 1`，导致每细化 1 层计数增加 **2**（`0 → 2 → 4 → 6`）；叠加 `k .gt. imaxrefinelev(kdad)` 的差一偏置以及写死的局部表阶数 `mrefinelev = 3`，单步跨 4 波细化测试提前停在 L5 或发生偏移截断，误差达 `3.146e-01`。

#### (2) 数学分析 {#zh-sub-23-2}

!!! theorem "命题 7.3（细化波数估计与近场局部积分表的二进偏移索引）"

    1. **细化波数的预测**。第 7.1 节的谱尾集合含 $(6,0)$ 和 $(0,6)$，最低总次数为 6。对光滑场，计入半盒宽因子后，谱尾指标可能从七阶项开始。内核以 $K=8$ 为分母作启发式预测。对 $R_{\rm ref}(B_0)>1$ 的初始叶盒，预测值为

    $$
    M(B_0)=\left\lceil\frac{\log_2 R_{\rm ref}(B_0)}{K}\right\rceil.
    $$

       严格模式逐波复核实际指标。仅在显式设置 `clamp_level=.true.` 时，若已细化至少 $M(B_0)$ 波、壁面与探针检查通过且 $R_{\rm ref}\le4\cdot2^K$，才可提前停止该子盒的谱尾细化。达到树的层数上限时，限层模式还允许保留未通过检查的叶盒。
    2. 在近场 `list1` 直接积分中，设源叶 $B_s$ 边长为 $w_s = 2^{1-\tilde\ell_s}$，第 $k$ 代目标子盒 $B_t$ 边长为 $w_t = 2^{-r} w_s$。由输入树 2:1 平衡知初始层差 $\le 1$，经 $m_{\max}$ 波细化后跨层差满足 $-1 \le r \le m_{\max}+1$。由 $c_s = (i_s - \tfrac{1}{2})w_s$ 与 $c_t = (i_t - \tfrac{1}{2})2^{-r}w_s$，一维无量纲中心偏移满足

    $$
    \frac{c_t - c_s}{w_s} = \frac{(2i_t - 1) - 2^r(2i_s - 1)}{2^{r+1}} \in 2^{-(m_{\max}+2)}\mathbb{Z}.
    $$

       代码取步长与一维查表半宽分别为

    $$
    b_s = \frac{w_s}{2^{m_{\text{tab}}+2}}, \qquad N_{\text{tab}} = 2^{m_{\text{tab}}+1}(m_{\text{tab}}+3).
    $$

       取 $m=m_{\rm tab}\ge m_{\max}$，则按周期镜像调整后的中心差是 $b_s$ 的整数倍。初始相邻目标盒宽至多为 $2w_s$，与源盒的单轴中心距至多为 $1.5w_s$。其后代中心相对初始中心最多再偏移 $(1-2^{-m})w_s$。因此单轴偏移不超过 $(2.5-2^{-m})w_s\le (m+3)w_s/2=N_{\rm tab}b_s$。

#### (3) 修复方案 {#zh-sub-24-3}

- **单胞根叶**。`moi_adaptive` 允许 `UNIT_PERIODIC` 使用第 0 层单根叶，镜像扩展树至少保留第 1 层。`bfgt_local.f` 中的 `gnd_pghloc_per0` 处理单根叶的周期镜像近场积分。
- **按需延迟构建局部近场表**：Step 0 在根盒 Fourier 分支（`npwlevel == 0 .and. iperiod == 0`）完全跳过局部表分配；其余分支先按初始 2:1 平衡层差构建最小表 $m_{\text{tab}}^{(0)} = 0$（$N_{\text{tab}} = 6$）。仅当 Step 8 实测存在待细化叶盒且其近邻列表非空（$\mathrm{nlist1}(B_0) > 0$）时，才按最浅待细化层 $\tilde\ell_{\min,\text{ref}}$ 重建跨层局部表：

$$
m_{\text{tab}} = \min\!\big(6,\; \max(3,\; \tilde L - \tilde\ell_{\min,\text{ref}})\big).
$$

- **动态平面波池与容量返回守卫**：将跨波次子盒的平面波缓冲改为按需倍增池 `pwref`，避免在大 `max_boxes` 下一次性预分配十余 GB 内存；删去父盒层计数的重复自增；在未钳制模式下补齐顶层 `ilev = nlevels` 与波数触顶 `k >= mrefinelev` 的 `ADAPTIVE_CAPACITY` 返回检查。

---

**Algorithm 7.2** 延迟构建局部近场表与多波细化控制（修复后 Step 0 & Step 8）

---

&emsp;**procedure** $\mathrm{LAZY\_TAB\_MULTI\_WAVE\_REFINE}(\tilde T,\, \Phi,\, \tilde c,\, \tau,\, \tilde L,\, \text{clamp})$
&emsp;&emsp;$\triangleright$ **Input**: 扩展树 $\tilde T$（层上限 $\tilde L$），初值 $m_{\text{tab}} \leftarrow 0$（非根 Fourier 分支已预建 $N_{\text{tab}}=6$ 最小表）
&emsp;&emsp;$\triangleright$ **Output**: 状态码 $\mathrm{status} \in \{\mathrm{OK},\, \mathrm{CAPACITY}\}$ 及细化后的扩展树 $\tilde T$
&emsp;&emsp;$\triangleright$ **Step 1** 顶层未解析检查与初始细化队列标记
&emsp;&emsp;**if** 严格模式 **and** 第 $\tilde L$ 层存在叶盒 $R_{\rm ref}(B)>1$ **then**
&emsp;&emsp;&emsp;**return** $\mathrm{CAPACITY}$
&emsp;&emsp;**end if**
&emsp;&emsp;对 $\tilde\ell<\tilde L$ 且 $R_{\rm ref}(B_0)>1$ 的叶盒置 $\mathrm{refine}(B_0)\leftarrow 1$。
&emsp;&emsp;按命题 7.3 记录 $M(B_0)$ 和最浅待细化层 $\tilde\ell_{\min,\rm ref}$。
&emsp;&emsp;$\triangleright$ **Step 2** 更新细化波数上限并按需重建近场积分表
&emsp;&emsp;**if** 存在 $\mathrm{refine}(B_0)=1$ **then**
&emsp;&emsp;&emsp;$m_{\text{tab}} \leftarrow \min\!\big(6,\, \max(3,\, \tilde L - \tilde\ell_{\min,\text{ref}})\big)$
&emsp;&emsp;&emsp;**if** 存在满足 $\mathrm{refine}(B_0)=1$ 且 $\mathrm{nlist1}(B_0) > 0$ 的叶盒 $B_0$ **then**
&emsp;&emsp;&emsp;&emsp;按 $m_{\text{tab}}$ 重建局部表 $\mathrm{tab\_loc}[-N_{\text{tab}}:N_{\text{tab}}]$
&emsp;&emsp;&emsp;**end if**
&emsp;&emsp;**end if**
&emsp;&emsp;$\triangleright$ **Step 3** 逐波分裂与容量/钳制检查
&emsp;&emsp;**for** 队列中满足 $\mathrm{refine}(B)=1$ 的盒 $B$（按层先物理后镜像两遍遍历）**do**
&emsp;&emsp;&emsp;**if** $\text{level}(B) \ge \tilde L$ **or** $N_{\text{box}} + 4 > N_{\max}$ **then** **return** $\mathrm{CAPACITY}$ **end if**
&emsp;&emsp;&emsp;分裂生成四子盒 $C_1,\dots,C_4$（相对初始祖先 $B_0$ 的波深记为 $k$）
&emsp;&emsp;&emsp;计算各子盒的势、系数与 $R_{\rm ref}$，需要继续分裂的平面波展开存入 `pwref`。
&emsp;&emsp;&emsp;**for** 满足 $R_{\rm ref}(C_j)>1$ 的子盒 **do**
&emsp;&emsp;&emsp;&emsp;若满足命题 7.3 的提前停止条件，则跳过该子盒。
&emsp;&emsp;&emsp;&emsp;若达到层数上限，严格模式返回 $\mathrm{CAPACITY}$，限层模式记录壁面漏检并停止该子盒细化。
&emsp;&emsp;&emsp;&emsp;否则若 $k\ge m_{\rm tab}$，则返回 $\mathrm{CAPACITY}$。
&emsp;&emsp;&emsp;&emsp;将仍需细化的子盒入队。
&emsp;&emsp;&emsp;**end for**
&emsp;&emsp;**end for**
&emsp;&emsp;**return** $\mathrm{OK}$
&emsp;**end procedure**

---

#### (4) 修复前后对比 {#zh-sub-25-4}

**表 7.2** 边界与容量异常测试、零预留层返回码及单步跨 4–5 波细化结果。

|边界与容量测试算例|修复前状态 / 输出层 / 误差|修复后状态 / 输出层 / 误差|Full / Clip 节点差检查|测试结果|
|---|---|---|---|---|
|`UNIT_PERIODIC` 单根叶（`nlp=0, extra_levels=0`）|`status=2`（误拒）|`status=0`，误差 `3.977e-05`|—|支持根叶演进与 L1→L0 粗化|
|未解析高频波（`extra_levels=0, clamp=.false.`）|`status=0`，漏检误差 `6.607e-03`|`status=2`（返回容量不足）|≤ `1e-14`（另启限层）|消除顶层漏检|
|单次调用跨 4 波细化（`L1/L2 → L6`, $\varepsilon=10^{-12}$）|停在 L5，误差 `3.146e-01`|直达 **L6**，误差 **`1.286e-10`**|≤ `1e-14`|单次调用完成 4 波加密，误差为 $\varepsilon$ 的约 129 倍|
|单次调用跨 5 波细化（`L1/L2 → L7`, $\varepsilon=10^{-14}$）|旧版五波结果未归档|直达 **L7**，误差 **`8.993e-15`**|≤ `1e-14`|单次调用完成 5 波加密，误差为 $\varepsilon$ 的约 1 倍|
|多尺度树动态平面波池（`L2 壁，输入核心已达 L7`, `max_boxes=262144`）|预分配数十 GB 内存或 `m_tab` 溢出|直达 **L8**，误差 **`2.662e-13`**|≤ `1e-14`|紧凑池 `pwref` + 按需跨层表|
|宽核根 Fourier 偏心贴缝平衡（`npwlevel=0`, $x=1^-$ 细 / $x=0^+$ 粗）|`iperiod=0` 致跨外边界周期 2:1 失衡|`status=0`，输出 **3412** 平衡叶|≤ `1e-14`|Step 10 `iperiod0` 保周期平衡|
|未钳制波数触顶同步顶层（`L2, extra=3, clamp=.false.`）|`jlev==nlevels` 吞掉未收敛状态|`status=2`（返回 `CAPACITY`）|—|消除未钳制波数触顶漏检|

严格容量测试要求返回状态码 2。表中 Full / Clip 节点差列给出测试通过的上限，程序未输出该差值的具体大小。四波、五波、动态池与贴缝平衡算例显式启用限层模式。四波和五波的参考解将同一分片初值延拓至均匀 L6 后再推进，并在待测解的节点上比较。`wall_underresolved` 仅标记未通过的壁面检查，不能代表所有误差判据。

### 7.3 问题三：物理四叉树跨周期寻叶、边界浮点舍入与跨缝盒求值误差 {#zh-sec-7-3}

#### (1) 问题原因 {#zh-sub-27-1}

问题出在 `src/moi_tree.f90` 的 `tree_leaf_at`、`tree_eval_pt` 与 `tree_eval_box`（另在 `moi_cheb.f90` 补了未初始化调用检查），具体有三处：

1. **周期域外坐标未折叠**：水平方向为 $1$-周期半开区间 $[0,1)$，但原 `tree_leaf_at` 直接拿原始坐标 $x$ 与盒中心 $c_x$ 比较。传入 $x = -0.23,\; 1.17,\; 2.35$ 时，查询点落入首列或末列叶盒，在 $\lvert\xi\rvert = 2\lvert x - c_x\rvert/w_\ell \gg 1$ 处做 7 次多项式盒外外推；修复前在 L4 周期波 $(\cos 6\pi x + 0.4\sin 4\pi x)\sin(\pi z)$ 上的求值误差分别达 `6.757e+00`、`8.454e-01` 与 **`1.098e+06`**。
2. **微小负坐标取模舍入至右端点 `1.0`**：对 $x = -10^{-17}$，Fortran 内置 `modulo(x, 1.0_rk)` 计算 $x + 1.0$ 时因 $\lvert x\rvert \le 2^{-54}$ 而向上舍入为精确的 `1.0_rk`，若不做二次归零，结果不在 $[0,1)$ 内而落入最右列。
3. **跨接缝目标盒误走单叶快路径**：原 `tree_eval_box` 只要中心所在叶盒满足 `bw >= w*(1-1e-12)`，就对整盒 64 个节点直接用单叶 `matmul` 求值。当目标盒跨越 $x=0/1$ 周期接缝（例如 `cx=0.01, w=0.05`，左半节点位于 $[-0.0145, 0)$，按周期应取自最右列 $[0.9855,1)$）时，左半节点发生盒外外推，产生 `1.982e-06` 的误差。

#### (2) 数学分析 {#zh-sub-28-2}

!!! theorem "命题 7.4（Chebyshev 多项式盒外增长率与半开周期折叠算子）"

    1. **盒外外推放大率**：对盒外归一化坐标 $\lvert\xi\rvert > 1$，第一类 Chebyshev 多项式满足

    $$
    T_k(\xi) = \frac{1}{2}\left[\big(\xi + \sqrt{\xi^2 - 1}\big)^k + \big(\xi - \sqrt{\xi^2 - 1}\big)^k\right] \sim \frac{\operatorname{sgn}(\xi)^k}{2}(2\lvert\xi\rvert)^k \qquad (\lvert\xi\rvert \gg 1).
    $$

       在 L4 网格（$w_4 = 2^{-4} = 0.0625$，末列叶盒中心 $c_x = 0.96875$）上传入未折叠坐标 $x = 2.35$，有 $\xi = 2(2.35 - 0.96875)/0.0625 = 44.2$。对 $\cos 6\pi x$ 估算第 7 阶系数与单项外推幅值：

    $$
    T_7(44.2) \approx \frac{1}{2}(88.4)^7 \approx 2.11\times 10^{13}, \qquad \lvert c_7\rvert \approx \frac{(6\pi w_4/2)^7}{2^6\cdot 7!} \approx 7.6\times 10^{-8}, \qquad \lvert c_7 T_7(44.2)\rvert \approx 1.6\times 10^6,
    $$

       与历史记录的总误差 `1.098e+06` 处于同一量级（归档未记录该盒各阶系数的逐项数值）。
    2. **IEEE-754 双精度周期折叠**：双精度（$53$ 位尾数）在 $[1/2, 1)$ 内的相邻浮点数间距为 $2^{-53} \approx 1.11\times 10^{-16}$，小于 $1$ 的最大可表示数为 $1^- = 1 - 2^{-53}$。当 $x \in [-2^{-54}, 0)$ 时，$x + 1 \in [1 - 2^{-54}, 1)$ 按最近偶数舍入必得 `1.0`。定义两步折叠映射

    $$
    \mathcal{W}(x) = \begin{cases} 0, & \tilde x < 0 \text{ 或 } \tilde x \ge 1, \\[4pt] \tilde x, & \text{其他}, \end{cases} \qquad \tilde x := \operatorname{modulo}(x, 1.0),
    $$

       则对任意有限双精度数 $x$，恒有 $\mathcal{W}(x) \in [0, 1 - 2^{-53}] \subset [0,1)$。在实现允许的层深（扩展树不超过 19 层）内，寻叶定位到的叶盒必包含 $\mathcal{W}(x)$，归一化坐标 $\xi = 2(\mathcal{W}(x) - c_x)/w_\ell$ 在精确算术下属于 $[-1, 1]$（浮点减法与除法至多超出 $\pm 1$ 一个 ulp，不产生跨盒外推）。注：$\operatorname{modulo}(-0.0, 1.0)$ 可返回 `-0.0`，因 `-0.0 < 0` 为假故 $\mathcal W(-0.0) = -0.0$，在数值比较中与 `+0.0` 等价，不影响寻叶。
    3. **整盒求值快路径的适用条件与边界约定差异**：对中心 $(c_x,c_z)$、边长 $w$ 的目标盒，记其节点坐标范围为 $[x_1, x_K]\times[z_1, z_K]$，中心点所在闭叶盒为 $B_0 = [b_x - b_w/2, b_x + b_w/2]\times[b_z - b_w/2, b_z + b_w/2]$。代码仅在同时满足

    $$
    0 \le x_1,\quad x_K < 1,\quad 0 \le z_1,\quad z_K \le 1 \qquad\text{且}\qquad [x_1, x_K]\times[z_1, z_K] \subseteq B_0
    $$

       时才使用单叶矩阵乘法快路径，否则退回逐点折叠求值。需注意：内部共享面此处使用了闭区间包含检查，若目标盒节点恰好落在叶盒右边界或上边界上，快路径取左/下叶盒的值，而逐点 `tree_leaf_at` 按半开区间取右/上叶盒的值（例如 L1 均匀树左列取 0、右列取 1，目标盒中心 `(0.3774018399495962, 0.25)`、宽 `0.25` 的最右节点恰在 $x=0.5$，整盒求值得 0 而逐点求值得 1）。当输入场在叶盒交界面两侧迹不连续时两者结果不同；后续应将快路径统一改为半开区间判断。

#### (3) 修复方案 {#zh-sub-29-3}

---

**Algorithm 7.3** 周期坐标折叠与自适应四叉树盒求值算法（`moi_tree`）

---

&emsp;**procedure** $\mathrm{TREE\_EVAL\_BOX}(T,\, v,\, c_x,\, c_z,\, w,\, U_{\text{out}})$
&emsp;&emsp;$\triangleright$ **Input**: 物理四叉树 $T$ 及叶盒场 $v$，目标盒中心 $(c_x,c_z)$ 与宽度 $w$
&emsp;&emsp;$\triangleright$ **Output**: 目标盒 $K\times K$ Chebyshev 节点上的场值数组 $U_{\text{out}}$
&emsp;&emsp;$\triangleright$ **Step 1** 判断目标盒是否整体落在单一物理叶盒内部
&emsp;&emsp;$\mathbf{x} \leftarrow c_x + \frac{w}{2}\mathbf{s},\quad \mathbf{z} \leftarrow c_z + \frac{w}{2}\mathbf{s}$
&emsp;&emsp;$\text{inside} \leftarrow (x_1 \ge 0 \;\wedge\; x_K < 1 \;\wedge\; z_1 \ge 0 \;\wedge\; z_K \le 1)$
&emsp;&emsp;**if** $\text{inside}$ **then**
&emsp;&emsp;&emsp;$B_0 \leftarrow \mathrm{TREE\_LEAF\_AT}(T,\, c_x,\, c_z)$，读取叶盒中心与边长 $(b_x,\, b_z,\, b_w)$
&emsp;&emsp;&emsp;$\text{inside} \leftarrow \big([x_1,x_K] \subseteq [b_x - \tfrac{1}{2}b_w,\, b_x + \tfrac{1}{2}b_w] \;\wedge\; [z_1,z_K] \subseteq [b_z - \tfrac{1}{2}b_w,\, b_z + \tfrac{1}{2}b_w]\big)$
&emsp;&emsp;**end if**
&emsp;&emsp;$\triangleright$ **Step 2** 单叶张量积快路径或跨盒逐点折叠求值
&emsp;&emsp;**if** $\text{inside}$ **then**
&emsp;&emsp;&emsp;构造一维插值矩阵 $M_x,\, M_z$，计算 $U_{\text{out}} \leftarrow M_x\, V_{B_0}\, M_z^\top$
&emsp;&emsp;**else**
&emsp;&emsp;&emsp;**for** $j = 1, K$ **do**
&emsp;&emsp;&emsp;&emsp;$z_c \leftarrow \min(1,\, \max(0,\, z_j))$
&emsp;&emsp;&emsp;&emsp;**for** $i = 1, K$ **do**
&emsp;&emsp;&emsp;&emsp;&emsp;$x_w \leftarrow \mathcal{W}(x_i)$
&emsp;&emsp;&emsp;&emsp;&emsp;$(U_{\text{out}})_{i,j} \leftarrow \mathrm{TREE\_EVAL\_PT}(T,\, v,\, x_w,\, z_c)$
&emsp;&emsp;&emsp;&emsp;**end for**
&emsp;&emsp;&emsp;**end for**
&emsp;&emsp;**end if**
&emsp;**end procedure**

---

#### (4) 修复前后对比 {#zh-sub-30-4}

**表 7.3** 旧版 L4 故障记录与新版 L5 回归测试结果。

|几何求值测试项|旧版记录误差（L4）|新版采样最大误差（L5）|原查询与规范化查询的最大绝对差 $\max_{(x,z)}\lvert u(x,z)-u(\mathcal W(x),\mathrm{clip}(z,0,1))\rvert$|
|---|---:|---:|---:|
|多周期点求值（旧版 $x=2.35$ 单点 / 新版 36 点最大值）|`1.098e+06`|**`9.730e-12`**|**`0.000e+00`**|
|跨 $x=0/1$ 接缝盒求值 `tree_eval_box(cx=0.01, w=0.05)`|`1.982e-06`|**`9.262e-12`**|—|

注：新版点求值在 9 个横坐标与 4 个纵坐标组成的 36 个测试点上取最大误差。旧版记录在 L4 网格上测得，新版回归测试在 L5 网格上运行，两列网格层数不同，此处仅用于确认盒外外推故障已消除；严格同配置对比需在新版上补跑 L4 查询。

### 7.4 问题四：根盒 Fourier 分支切换（`npwlevel = 1 -> 0`）与 Step 10 周期平衡修复 {#zh-sec-7-4}

#### (1) 缺陷定位与修复 {#zh-sub-32-1}

在 `boxfgt_target.f` 与 `boxfgt.f` 中，周期超胞边长为 $L_0=2$。当 `nlevels >= 2` 时第 2 层的盒宽为 $w_2=0.5$。记高斯截断距离 $d_{\rm cut}=\sqrt{\delta\ln(1/\varepsilon)}$。当核宽超过临界值

$$
\delta > \delta_c := \frac{w_2^2}{\ln(1/\varepsilon)} = \frac{0.25}{\ln(1/\varepsilon)} \qquad \big(\varepsilon=10^{-12}\text{ 时 }\delta_c \approx 9.0478\times 10^{-3}\big),
$$

截断层落入 `npwlevel <= 1`。此时内核用 `iperiod0 = iperiod` 备份周期标志，再临时置 `iperiod = 0, npwlevel = 0`，改在超胞根盒上做周期 Fourier 级数展开（浅树按实际层数判定：`nlevels = 1` 时临界条件为 $d_{\text{cut}} \ge w_1$；`nlevels = 0` 单根叶另有 $d_{\text{cut}} > L_0/8$ 分支）。

**Step 10 跨外边界失衡问题**：原上游代码直到 Step 11 结束后才恢复 `iperiod = iperiod0`，导致 Step 10（`computecoll` 与 `vol_tree_fix_lr_interp`）误按自由空间 `iperiod = 0` 执行 2:1 平衡。当物理域右接缝 $x=1^-$ 附近保留细叶（$\tilde\ell \ge 5$）、而左接缝 $x=0^+$ 在 Step 9 粗化至 $\tilde\ell \le 3$ 时，自由空间平衡只跨超胞内部中线 $x=1$ 细分镜像象限 $q=1$，却漏掉了跨超胞外边界 $x = 0 \equiv 2$ 对物理象限 $q=0$ 的回绕细分，导致四象限失去对称、输出物理树违背周期 2:1 平衡。将 Step 10 的周期参数改为 `iperiod0` 后，偏心贴缝算例恢复周期 2:1 平衡，裁剪与未裁剪两路节点差为零。

#### (2) 数学分析 {#zh-sub-33-2}

!!! theorem "命题 7.5（切换点两侧核表示的等价性与接缝导数跃变分解）"

    1. **Poisson 求和恒等式**：二维 $2$-周期未归一化高斯核满足

    $$
    \sum_{\boldsymbol{m}\in\mathbb{Z}^2} e^{-\lVert\boldsymbol{x}-2\boldsymbol{m}\rVert^2/\delta} = \frac{\pi\delta}{4}\sum_{\boldsymbol{k}\in\mathbb{Z}^2} e^{-\frac{\pi^2\delta}{4}\lVert\boldsymbol{k}\rVert^2}\,e^{i\pi\boldsymbol{k}\cdot\boldsymbol{x}}.
    $$

       因此 `npwlevel = 2` 的多级平面波分支与 `npwlevel = 0` 的根盒 Fourier 分支逼近同一个周期核，截断误差各自取决于源点与目标点的实际距离及截断余项。
    2. **接缝导数跃变的上界分解**：设接缝两侧叶盒分别为 $B_-, B_+$，记精确解在盒 $B$ 上的张量插值为 $I_B u$，数值解与精确插值之差为多项式 $p_B = u_h - I_B u$。$N$ 次多项式在 $[-1,1]$ 上满足 Markov 不等式：

    $$
    \lVert p^{(m)}\rVert_{L^\infty([-1,1])} \le T_N^{(m)}(1)\,\lVert p\rVert_{L^\infty([-1,1])}, \qquad T_N^{(m)}(1) = \prod_{r=0}^{m-1}\frac{N^2 - r^2}{2r + 1}
    $$

       （$N=7$ 时 $m=0,1,2$ 对应常数为 $1,\,49,\,784$）。因精确解跨周期接缝光滑连续，对两侧叶盒分别用三角不等式可得 $m$ 阶横向导数跃变 $j_m(z)$ 的上界：

    $$
    j_m(z) \le \sum_{B\in\{B_-,B_+\}}\left[\left(\frac{2}{w_B}\right)^m T_7^{(m)}(1)\,\lVert p_B\rVert_\infty + \big\lVert\partial_x^m(I_B u - u)\big\rVert_\infty\right],
    $$

       其中第一项可由节点最大误差乘以二维 Lebesgue 常数 $\Lambda_8^2$ 控制，第二项取决于精确解在该盒宽度下的插值余项。

#### (3) 多尺度核宽扫描与重复调用测试设计 {#zh-sub-34-3}

`tests/adversarial_stress.f90` 取初值 $(\cos 6\pi x+0.4\sin 4\pi x)\sin(\pi z)$，均匀 L5 输入，扩展源叶在 L6，预留两层后 `nlevels = 8`。严格模式下取 `eps = 1e-12`，扫描 $\delta=4ds\in[4\times10^{-7},1]$ 的 8 档核宽。紧邻切换点的两档为 $\delta=9.00\times10^{-3}$（`npwlev=2`）和 $\delta=9.08\times10^{-3}$（`npwlev=0`）。

每档都要求 Full 与 Clip 输出总盒数相等、节点最大绝对差不超过 `1e-14`。程序先将输入场转到输出树上，再在同一组节点比较 Fejér 求积二范数与节点最大绝对值，两者的相对增长都不得超过 $10^{-13}$。另测固壁温度残差和接缝处的函数值、一阶与二阶水平导数跃变。重复调用测试固定 L4、$d=0.5$、$s=0.0004$、`eps = 1e-10` 和两层预留，先与 `moi_native` 对照，再连续调用 `MOI_CLIP` 80 次检查数值漂移。

#### (4) 测试结果 {#zh-sub-35-4}

**表 7.4** 八档核宽 $\delta \in [4\times 10^{-7}, 1.0]$ 下的节点最大误差、固壁残差与周期接缝导数跃变。

|参数空间区间与 $\delta = 4ds$|截断层 `npwlev`|平面波数 `npw`|输出物理叶|节点处对解析解的最大误差|固壁最大残差|跨缝跃变 $j_0$ / $j_1$ / $j_2$|
|---|---:|---:|---:|---:|---:|---:|
|极窄核纯近场（$\delta=4\times 10^{-7}$）|9|0|13348|1.075e-11|1.110e-16|4.00e-15 / 8.39e-09 / 8.05e-08|
|窄核纯近场（$\delta=2\times 10^{-5}$）|6|66|5380|2.969e-12|9.714e-17|4.11e-15 / 4.12e-10 / 1.85e-07|
|多级平面波（$\delta=8\times 10^{-4}$）|3|78|5332|1.663e-13|2.131e-15|4.22e-15 / 5.55e-10 / 1.88e-07|
|临界下侧多级平面波（$\delta=9.00\times 10^{-3} < \delta_c$）|2|54|4696|1.200e-13|3.147e-14|1.67e-14 / 2.77e-10 / 3.27e-07|
|临界上侧根 Fourier（$\delta=9.08\times 10^{-3} > \delta_c$）|0|73|4696|5.734e-14|2.782e-16|1.63e-14 / 2.82e-10 / 3.20e-07|
|中等根 Fourier（$\delta=3.60\times 10^{-2}$）|0|37|4072|5.190e-15|3.533e-17|2.29e-16 / 2.65e-11 / 2.19e-09|
|宽核根 Fourier（$\delta=2.00\times 10^{-1}$）|0|17|1024|3.546e-17|4.018e-20|1.23e-17 / 1.22e-15 / 7.33e-11|
|$O(1)$ 超宽核（$\delta=1.00$）|0|9|1|1.801e-18|1.400e-23|1.89e-19 / 9.76e-19 / 2.78e-16|

![图 7.2：核宽按档位等距排列，虚线分隔两种计算分支。纵轴直接使用记录值，未对小残差设置下限。](../../../assets/moi-fgt-operator/figures/fig_audit_regimes_cn.png)

八档中节点误差最大为 1.075e-11，壁面最大残差为 3.147e-14。程序还通过了 80 次重复调用、多场批处理与兼容入口的一致性测试。

## 8. 适用范围、复现方式与改进方向 {#zh-sec-8}

### 8.1 适用范围与参数限制 {#zh-sec-8-1}

- **控制方程与边界条件**：本算子求解二维通道 $[0,1)\times[0,1]$ 上的无源齐次热方程 $\partial_t u = d\,\Delta u$，边界条件固定为水平方向 $1$-周期、上下固壁零 Dirichlet。含外源或非线性项的初边值问题由下游求解器 `moi_fgt_forced` 调用本算子推进。
- 耗时范围：源端四象限奇偶平面波合成与目标裁剪启用后，常规近场与多级平面波步长下单步耗时约为同分辨率单胞周期 FGT 的 `1.10×–1.39×`，宽核根 Fourier 分支约为 `2.10×`；同核宽多场批量接口 `adaptive_heat_vec` 支持任意 `nd >= 1` 通道共享单次树遍历与平移表。
- **输入要求与容量限制**：扩展树最大层深上限为 19。输入物理树 `src` 必须满足含周期接缝的 2:1 平衡且节点值有限，否则返回 `ADAPTIVE_BAD_ARG = 1`。可选参数 `extra_levels`（默认 `1`）、`clamp_level`（默认 `.false.`）与 `max_boxes` 分别控制单步允许新增的最大层数、顶层截停方式与扩展盒总数上限。近场跨层局部积分表单次最多支持 `mrefinelev <= 6` 波细化；若设 `extra_levels >= 7`、`clamp_level = .false.` 且单步实际需要超过 6 波细化，算子返回 `ADAPTIVE_CAPACITY = 2`。旧接口 `moi_native` 完整保留，内部直接转调 `moi_adaptive`。

### 8.2 构建与复现命令 {#zh-sec-8-2}

在 `moi_fgt_operator/` 目录下（Windows x64 + MSYS2 UCRT64 `gfortran/gcc/ar` + Python 3）依次执行：

```powershell
python build.py --rebuild ; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
python adaptive_accept.py ; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
python native_accept.py   ; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
python run_report.py      ; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
python export_pdf.py      ; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
```

不带参数运行 `run_report.py` 会重跑当前实现的全部算例与计时、重新绘图并覆写 `data/current.json`（表中“修复前”列的数据取自 `adaptive_test.py` 内置的历史常数 `PREFIX_BASELINE`，不会重新测旧版代码）。`--text-only` 只读取现有归档生成 `reports/REPORT.md`，不改动 `data/current.json`。最后运行 `export_pdf.py` 导出 HTML 与 PDF。

**数据来源**　`data/current.json` 保留测量及制图信息，`data/strict_nonuniform.json` 保存限层试验和严格模式复测。`data/stage_counts.csv` 列出七项计数的字段来源，`data/paired_wall_ms.csv` 保存各批均值。壁面剖面与网格采样可分别在 `wall_profiles.csv` 和 `mesh_samples.npz` 查阅。

### 8.3 已知局限与改进方向 {#zh-sec-8-3}

稠密网格和有限个独立探针都无法排除任意高频输入引起的漏采样。历史对比还包含编译环境及多项实现变化。若需分离某项优化的耗时变化，应在同一构建环境中逐项对照。

## 9. 参考文献 {#zh-sec-9}

1. L. Greengard and J. Strain, "The fast Gauss transform," *SIAM Journal on Scientific and Statistical Computing*, vol. 12, no. 1, pp. 79–94, 1991.
2. L. Greengard and X. Sun, "A new version of the fast Gauss transform," *Documenta Mathematica*, Extra Volume ICM, vol. III, pp. 575–584, 1998.
3. J. Wang and L. Greengard, "An adaptive fast Gauss transform in two dimensions," *SIAM Journal on Scientific Computing*, vol. 40, no. 3, pp. A1274–A1300, 2018.
4. L. F. Greengard, S. Jiang, M. Rachh, and J. Wang, "A new version of the adaptive fast Gauss transform for discrete and continuous sources," *SIAM Review*, vol. 66, no. 2, pp. 287–315, 2024.
5. L. N. Trefethen, *Approximation Theory and Approximation Practice*, SIAM, Philadelphia, 2013.

<!-- zdd-lang:en -->

## 1. Problem Statement {#en-sec-1}

### 1.1 Homogeneous Heat Initial-Boundary Value Problem {#en-sec-1-1}

Consider the source-free homogeneous heat equation on the two-dimensional channel domain $D = [0,1) \times [0,1]$:

$$
\begin{cases}
\partial_t u(x,z,t) = d\,\Delta u(x,z,t), & (x,z)\in D,\; t > 0, \\[4pt]
u(x+1,z,t) = u(x,z,t), & z\in[0,1],\; t > 0, \\[4pt]
u(x,0,t) = u(x,1,t) = 0, & x\in[0,1),\; t > 0, \\[4pt]
u(x,z,0) = v(x,z), & (x,z)\in D,
\end{cases}
$$

where $d > 0$ is a constant diffusivity, the horizontal coordinate $x$ is $1$-periodic, and the horizontal walls $z=0,1$ carry homogeneous Dirichlet (isothermal zero-temperature) boundary conditions.

The initial field $v$ is given on an adaptive 2:1 level-restricted physical quadtree $T_{\text{in}}$, storing nodal temperatures at $8\times 8$ Chebyshev points on each leaf box. Given a step size $s > 0$ and a tolerance parameter $\varepsilon \in [10^{-15},1)$, the single-step heat propagation operator

$$
u(\cdot, s) = H(s)v := e^{ds\Delta_D} v
$$

returns a balanced physical quadtree $T_{\text{out}}$ at $t=s$ and temperatures $u$ on its leaf nodes. The solver uses separate thresholds for each channel when testing spectral tails, wall values, independent probes and merge residuals. Section 2.3 describes these tests. Sections 4 and 6 report sampled errors.

Applying a standard free-space or doubly periodic BoxFGT [1–4] directly to this mixed boundary problem introduces two sources of overhead:

1. **Domain size.** Odd reflection across the plates and a second copy along the periodic axis give a square supercell of side 2. For the four packet tests, Full uses four times the input leaves of the unit cell. Its median time ratios range from 2.74× to 6.17× (Table 5.1).
2. **Repeated evaluations in an outer probe loop**: Treating BoxFGT as a fixed-tree black box (`ifnewtree=0`) and adapting the mesh through an outer loop ("subdivide probe tree → rerun FGT → check interpolation residual") invokes a full FGT pass every time the working tree changes (only one call when the initial tree already suffices, and zero extra calls when `moi_outer_probe.f90` reuses a cached tree via `same_mesh` and `fresh`). Call counts and timings for the outer-probe wrapper were not benchmarked separately in this report.

The adaptive operator `moi_adaptive` (main entry point `adaptive_heat`, with backward-compatible wrapper `moi_native`) addresses both points:

- It enables the kernel's built-in single-step adaptive tree construction (`ifnewtree=1`), invoking **exactly 1 FGT call** per step;
- The kernel reconstructs image plane waves from physical coefficients by parity and conjugation. It restricts target evaluation to the physical quadrant and retains the four child contributions to the supercell root.

For the three near-field and plane-wave tests, Clip saves 48.5% to 68.8% of the step time relative to Full. Its cost is 1.10× to 1.39× the unit-cell time. In the root Fourier test, the multiples are 6.17× for Full and 2.10× for Clip (Table 5.1).

## 2. Algorithm Formulation and Workflow {#en-sec-2}

### 2.1 Physical Quadtree and Piecewise Chebyshev Representation {#en-sec-2-1}

The physical domain $D=[0,1)\times[0,1]$ is partitioned by a quadtree $T_{\text{phys}}$ satisfying the **2:1 balance constraint** (including across the periodic seam $x=0/1$ and across diagonal neighbors). A leaf box $b$ at level $\ell$ with column index $i\in\{1,\dots,2^\ell\}$ and row index $j\in\{1,\dots,2^\ell\}$ has side length and midpoint

$$
w_\ell = 2^{-\ell}, \qquad (c_x, c_z) = \left(\Big(i - \frac{1}{2}\Big)w_\ell,\; \Big(j - \frac{1}{2}\Big)w_\ell\right).
$$

Each physical leaf stores temperature values at the $K\times K$ ($K=8$, $64$ points per leaf) tensor-product Chebyshev zeros of the first kind:

$$
s_m = \cos\frac{(17-2m)\pi}{16} \in (-1,1), \qquad x_m = c_x + \frac{w_\ell}{2}s_m, \qquad z_n = c_z + \frac{w_\ell}{2}s_n \qquad (m,n=1,\dots,8).
$$

On each leaf, the temperature is represented by a bi-septic tensor-product Chebyshev interpolant. Every node lies strictly in the box interior; none sits on the walls $z=0,1$ or on the periodic seam $x=0,1$.

### 2.2 Method-of-Images Odd Extension (MOI) and Equivalence to Mixed Boundary Conditions {#en-sec-2-2}

Given $v(x,z)$ on $T_{\text{phys}}$, define the extended field $\tilde v(x,z)$ across the four quadrants $q = q_x + 2q_z \in \{0,1,2,3\}$ ($q_x,q_z\in\{0,1\}$) of the doubly periodic supercell $\tilde D=[0,2)^2$:

$$
\tilde v(x,z) = \begin{cases}
v(x,z), & (x,z)\in[0,1)\times[0,1) \quad (q=0,\text{ physical quadrant}), \\[4pt]
v(x-1,z), & (x,z)\in[1,2)\times[0,1) \quad (q=1,\text{ horizontal periodic copy}), \\[4pt]
-v(x,2-z), & (x,z)\in[0,1)\times[1,2) \quad (q=2,\text{ odd reflection across } z=1), \\[4pt]
-v(x-1,2-z), & (x,z)\in[1,2)\times[1,2) \quad (q=3,\text{ periodic copy + odd reflection}),
\end{cases}
$$

and extend $\tilde v$ $(2,2)$-periodically to $\mathbb{R}^2$. Writing $\delta=4ds$ for the Gaussian variance parameter (the 1D free-space heat kernel has variance $2ds=\delta/2$), the doubly periodic heat kernel on $\tilde D$ is

$$
G_{\text{per},\delta}(x,z) = \frac{1}{\pi\delta}\sum_{m_x\in\mathbb{Z}}\sum_{m_z\in\mathbb{Z}} \exp\!\left(-\frac{(x-2m_x)^2+(z-2m_z)^2}{\delta}\right).
$$

Restricting the supercell convolution $\tilde u = G_{\text{per},\delta} *_{\tilde D} \tilde v$ back to $D$ recovers the exact solution of the mixed IBVP:

- As $s\to 0^+$, $G_{\text{per},4ds}$ converges to the periodic Dirac comb, recovering piecewise-bounded initial data in $L^2$ and pointwise at every point of continuity (if traces jump across an inter-leaf interface, the limit at the interface need not match a one-sided value);
- Translation invariance together with $\tilde v(x+1,z)=\tilde v(x,z)$ gives $\tilde u(x+1,z)=\tilde u(x,z)$ for all $s>0$;
- Odd symmetry of $\tilde v$ across $z=0,1$ paired with the even Gaussian kernel enforces $\tilde u(x,0)=\tilde u(x,1)=0$ identically.

Because the Chebyshev zeros are symmetric about the origin ($s_{9-n} = -s_n$), populating odd-reflected leaves in quadrants $q\in\{2,3\}$ requires no polynomial interpolation—only reversing the $z$-index and negating:

$$
\tilde v_{m,\,n}^{(e)} = -v_{m,\,9-n}^{(b)} \qquad (m,n=1,\dots,8).
$$

### 2.3 Target-Quadrant Clipping and Image-Leaf Parity Synchronization {#en-sec-2-3}

The underlying BoxFGT evaluates the unnormalized doubly periodic Gaussian potential and divides by $\pi\delta$ to obtain the temperature:

$$
\Phi(\boldsymbol{x}) = \iint_{\tilde D} \sum_{\boldsymbol{m}\in\mathbb{Z}^2} \exp\!\left(-\frac{\lVert\boldsymbol{x}-\boldsymbol{y}-2\boldsymbol{m}\rVert^2}{\delta}\right)\tilde v(\boldsymbol{y})\,d\boldsymbol{y}, \qquad u(\boldsymbol{x}) = \frac{\Phi(\boldsymbol{x})}{\pi\delta}.
$$

The kernel selects a cutoff level `npwlevel` and an order `npw` from $\delta$ and the box widths. For periodic trees, a cutoff at level 0 or 1 within the tree selects the root Fourier expansion. For narrow kernels with `npwlevel > 0` and `npwlevel >= nlevels`, the kernel goes directly to near-field quadrature. The depth `nlevels` includes reserved levels. In the remaining cases the kernel forms plane waves on boxes with `ifpwexp=1` and integrates nonempty neighbor lists directly. A nonuniform tree can require either operation or both.

In the clipped path `MOI_CLIP` (`boxfgt_target`), only the supercell root box and boxes inside the $q=0$ physical quadrant are marked as targets (`itarget(ibox) = 1`), whereas boxes in the three image quadrants carry `0`:

- **Source synthesis (Steps 1–2).** On a symmetric extension the kernel forms and merges expansions within the physical quadrant. In box-centered coordinates, horizontal copies preserve the coefficients. Odd vertical reflection reverses $k_z$ and negates the coefficient. For real sources this gives

$$
a_{B^{(1)}}(k_x,k_z)=a_{B^{(0)}}(k_x,k_z),\qquad
a_{B^{(2)}}(k_x,k_z)=a_{B^{(3)}}(k_x,k_z)=-\overline{a_{B^{(0)}}(-k_x,k_z)}.
$$

  In the root Fourier regime each quadrant still contributes one translation to the root.
- **Target pruning (Steps 3–6).** The solver restricts M2L, L2L, plane-wave evaluation and near-field integration to marked targets. Table 5.2 records initial and refinement near fields separately.
- **Leaf coefficient synchronization (Steps 8–10).** Physical leaves undergo the polynomial transform `ortho_trans_nd`. The kernel copies image coefficients in batches with `moi_sync_quad_leaves` or individually with `moi_image_leaf`. The coefficients satisfy

$$
\tilde c_{k_x,k_z}^{(e)} = c_{k_x,k_z}^{(b_{\text{phys}})} \quad (q=1), \qquad \tilde c_{k_x,k_z}^{(e)} = (-1)^{k_z+1}c_{k_x,k_z}^{(b_{\text{phys}})} \quad (q=2,3).
$$

Because IEEE-754 negation flips only the sign bit while leaving the mantissa untouched, high-order tail indicators on image leaves match their physical preimages bit-for-bit (0 ULP).

Step 8 checks the physical leaves first and copies the refinement decisions to the images. At each level in Step 9, `vol_tree_coarsen_moi` computes a score for each physical parent and copies the coefficients and score to its images. If the matching parent or score is unavailable, the image parent is evaluated from its own children. Step 10 restores doubly periodic 2:1 balance when needed. The solver then extracts the $q=0$ subtree.

#### Practical Meaning of the Tolerance Parameter {#en-sub-7}

For the two-dimensional periodic image operator, let $Q_j$ be the quadrature norm of the initial potential $\Phi_j$ on the extended tree, and let $V_j$ be the largest absolute source sample in channel $j$. In the working scale of the kernel the threshold is

$$
\tau_j=\max\left(\frac{\varepsilon Q_j}{2},\,128\,\epsilon_{\rm mach}\,\pi\delta\, V_j\right).
$$

The factor $1/2$ is the inverse square root of the supercell area. The second term sets a roundoff floor. Each residual is divided by its own channel threshold. Only a zero residual passes a zero threshold. The refinement score $R_{\rm ref}$ is the largest ratio among the spectral tail and applicable wall and probe checks. A failed check permits an early exit. The coarsening score $R_{\rm merge}$ also checks interpolation differences as explained in Section 7.1. A score at most 1 passes. These local checks cannot certify global pointwise accuracy. Input interpolation and kernel truncation also affect the result.

Strict mode returns ADAPTIVE_CAPACITY if reserved levels or local table depth are insufficient. Section 4 and Tables 5.1–5.2 use strict mode. Table 5.3 is a separate capped-level throughput test.

### 2.4 Algorithm Pseudocode {#en-sec-2-4}

---

**Algorithm 2.1** Single-step target-clipped adaptive MOI-FGT heat propagation

---

&emsp;**procedure** $\mathrm{ADAPTIVE\_HEAT}(T_{\text{in}},\, v,\, d,\, s,\, \varepsilon,\, T_{\text{out}},\, u)$
&emsp;&emsp;$\triangleright$ **Input**: Periodic 2:1 balanced physical tree $T_{\text{in}}$ (finest level $L$), initial data $v$, diffusivity $d>0$, step $s>0$, tolerance $\varepsilon$
&emsp;&emsp;$\triangleright$ **Output**: Balanced physical tree $T_{\text{out}}$, temperature field $u = e^{ds\Delta_D}v$
&emsp;&emsp;$\triangleright$ **Step 1** Build mirror-extended tree and target mask
&emsp;&emsp;Construct extended tree $\tilde T$ on $[0,2)^2$ with level cap $\tilde L \leftarrow L + 1 + L_{\text{extra}}$
&emsp;&emsp;Set $\chi(B) \leftarrow 1$ on the root box and boxes in $[0,1)^2$, and $\chi(B) \leftarrow 0$ on image boxes
&emsp;&emsp;Populate four-quadrant source values $\tilde v$ by horizontal duplication and odd $z$-reflection
&emsp;&emsp;$\triangleright$ **Step 2** Target-clipped FGT evaluation (exactly 1 kernel call per step)
&emsp;&emsp;Form and merge plane waves in the physical quadrant, synthesize the images, and combine all four quadrants for the root Fourier branch.
&emsp;&emsp;Execute M2L, L2L, leaf PW evaluation, and `list1` near-field quadrature only on target boxes ($\chi(B) = 1$)
&emsp;&emsp;Apply orthogonal polynomial transforms on target leaves ($\chi(B) = 1$) to obtain $(\Phi|_B,\, \tilde c|_B)$
&emsp;&emsp;Synchronize image potentials and coefficients by parity.
&emsp;&emsp;Compute each $\tau_j$ and the refinement score $R_{\rm ref}$ on each leaf.
&emsp;&emsp;$\triangleright$ **Step 3** Multi-wave adaptive refinement
&emsp;&emsp;**if** strict mode **and** a leaf at the level cap $\tilde L$ has $R_{\rm ref}(B)>1$ **then**
&emsp;&emsp;&emsp;**return** `ADAPTIVE_CAPACITY`
&emsp;&emsp;**end if**
&emsp;&emsp;**while** the refinement queue in Algorithm 7.2 is nonempty **do**
&emsp;&emsp;&emsp;Pass 1 ($\chi = 1$): split physical leaves and evaluate $(\Phi,\, \tilde c)$ on their four children
&emsp;&emsp;&emsp;Pass 2 ($\chi = 0$): split matching image leaves and synchronize child data by parity
&emsp;&emsp;&emsp;Check the children and update the queue as in Algorithm 7.2. In strict mode, return `ADAPTIVE_CAPACITY` on exhaustion.
&emsp;&emsp;**end while**
&emsp;&emsp;$\triangleright$ **Step 4** Bottom-up coarsening and on-demand 2:1 balancing
&emsp;&emsp;**if** $\tilde L_{\text{active}} \ge 2$ **then**
&emsp;&emsp;&emsp;**for** $\tilde\ell = \tilde L_{\text{active}} - 1$ **downto** $1$ **do**
&emsp;&emsp;&emsp;&emsp;Check parents $P$ with four leaf children as in Algorithm 7.1. Merge when $R_{\rm merge}(P)\le 1$.
&emsp;&emsp;&emsp;**end for**
&emsp;&emsp;**end if**
&emsp;&emsp;**if** $N_{\text{new}} + N_{\text{del}} > 0$ **and** $\tilde L_{\text{active}} \ge 2$ **then**
&emsp;&emsp;&emsp;Enforce doubly periodic 2:1 balance on $\tilde T$ and interpolate newly split leaves
&emsp;&emsp;**end if**
&emsp;&emsp;$\triangleright$ **Step 5** Extract physical subtree
&emsp;&emsp;Extract the $[0,1)^2$ quadrant subtree as $T_{\text{out}}$ and set $u|_B \leftarrow (\pi\delta)^{-1}\Phi|_B$
&emsp;**end procedure**

---

## 3. Benchmark Suite Design {#en-sec-3}

Five groups of test problems examine computational cost, mixed-boundary accuracy, tolerance scaling, multi-step dissipative coarsening, and corner/capacity safeguards:

1. **Four computational regimes and unit-cell FGT timing baseline**: Using a smooth wave-packet initial condition that satisfies both homogeneous Dirichlet wall conditions at $z=0,1$ and $1$-periodicity in $x$,

$$
v_{\text{pkt}}(x,z) = \cos^8\!\big(\pi(x-0.375)\big)\big[\sin(2\pi z) + 0.25\sin(4\pi z)\big],
$$

   we compare `UNIT_PERIODIC` (1.00× baseline), `MOI_FULL`, and `MOI_CLIP` on identical physical meshes across pure near-field, multi-level plane-wave, finest-level plane-wave, and wide-kernel root Fourier regimes, recording wall-clock multiples and per-stage operation counts.
2. **Mixed boundaries and seam propagation**. Two successive steps without resampling test an odd mode. The near-threshold test uses eps=2.41e-11, giving a closest ratio of 0.999555 in step one. Other tests use a parabolic field and a wide-kernel odd mode.
3. **Tolerance sweep ($\varepsilon=10^{-3}\sim 10^{-12}$)**: On `packet L5` (`1024` input physical leaves), we track plane-wave order `npw`, post-coarsening leaf count, dense-grid maximum error, and wall-clock multiple over unit-cell FGT as $\varepsilon$ varies.
4. **Multi-step automatic coarsening under pure dissipation**: Starting from a localized Gaussian thermal plume (`2530` initial physical leaves, deepest level L7), we advance 10 free-decay steps plus one long-time step, recording mesh coarsening trajectories, per-step runtime, and discrete maximum / leaf-quadrature $L^2$-norm monotonicity (within $10^{-12}$ rounding slack).
5. **Periodicity and capacity tests** include multi-wave refinement, strict failure at capacity, single-leaf periodic inputs and batched fields.

## 4. Results I: Numerical Accuracy, Periodicity, and Zero-Temperature Wall Verification {#en-sec-4}

**Table 4.1** Physical tree topology, full/clip nodal difference, maximum absolute error against exact solutions, and boundary residuals.

|Case|$\varepsilon$|FGT calls|Physical leaves: in → out|Max node diff (full / clip)|Max abs. error vs. exact (full / clip)|Wall / seam residual|
|---|---:|---:|---:|---:|---:|---:|
|Cross-seam chain, step 1|1e-10|1|352 → 844|2.78e-16|2.275e-12 / 2.275e-12|9.05e-13 / 8.51e-12|
|Cross-seam chain, step 2|1e-10|1|844 → 844|5.55e-16|1.710e-12 / 1.710e-12|9.02e-13 / 8.45e-12|
|Cross-seam chain, step 1|2.41e-11|1|352 → 1012|3.89e-16|1.733e-12 / 1.733e-12|1.73e-13 / 2.03e-12|
|Cross-seam chain, step 2|2.41e-11|1|1012 → 1012|4.44e-16|9.884e-13 / 9.884e-13|1.72e-13 / 2.02e-12|
|Wave packet L4 (pure near-field + refine)|1e-12|1|256 → 5458|0|2.659e-10 / 2.659e-10|1.59e-14 / 1.99e-13|
|Wave packet L5 (multi-level plane wave)|1e-12|1|1024 → 3484|5.55e-16|3.013e-13 / 3.013e-13|1.50e-14 / 2.53e-13|
|Wave packet L6 (finest-level PW)|1e-12|1|4096 → 4096|1.67e-16|2.132e-14 / 2.132e-14|2.28e-15 / 4.28e-16|
|Wave packet L5 (wide-kernel root Fourier)|1e-12|1|1024 → 1024|8.33e-17|6.217e-15 / 6.217e-15|4.27e-16 / 5.07e-16|
|Isothermal wall boundary layer $z(1-z)$|1e-12|1|1024 → 1216|2.22e-16|5.895e-14 / 5.895e-14|1.39e-14 / 5.55e-16|
|Wide-kernel odd vertical mode $\sin(\pi z)$|1e-12|1|256 → 880|1.11e-16|1.018e-13 / 1.018e-13|9.73e-17 / 4.16e-16|
|2D non-uniform localized spot (refine + coarsen)|1e-10|1|346 → 5122|8.67e-18|See Fig. 4.3|6.39e-15 / 7.25e-14|
|Spot refined to L9|1e-10|1|1774 → 2632|6.94e-18|See Fig. 4.3|6.43e-15 / 9.51e-14|

The seam tests use output Chebyshev nodes. Other analytic tests take the maximum over two dense sampling grids. With three extra levels available, the sampled L4 packet error is 2.659e-10. Initial interpolation can dominate even for a tight kernel tolerance.

![Figure 4.1: Packet error, lower-wall profiles at matched tolerance and Clip residuals. The circle and square markers in A nearly coincide.](../../../assets/moi-fgt-operator/figures/fig_correctness_bc.png)

Paired runs agree on all physical leaf keys. The largest nodal difference is 5.55e-16. The largest mirror indicator difference is 0.0. Figure 4.1B uses the same parabolic input, L5 mesh, h = 5e-4 and tolerance 1e-6 for both runs. The wall residuals are 2.423e-02 with double periodicity and 6.872e-08 with Clip. Table 4.1 separately reports Clip at 1e-12.

Each panel in Figure 4.2 starts from the same 346-leaf input. The upper row uses a common inverse hyperbolic sine scale with ticks in temperature units. The lower row shows leaf levels. This comparison tests Full and Clip agreement. Figure 4.3 adds an independent test against the continuous input.

![Figure 4.2: Adaptive refinement and coarsening of a 2D non-uniform initial field across diffusion scales $h=ds$.](../../../assets/moi-fgt-operator/figures/fig_adaptive_meshes.png)

**Source resolution.** For h = 2e-5, two independent references were evaluated at 641 × 641 points. Direct integration of the actual piecewise polynomial input gives a maximum sampled Clip error of 3.382e-12. For the continuous initial condition the error is 1.244e-01. The two references differ by 1.244e-01, identifying the source discretization as the dominant error.

Only cells intersecting the support disk were refined before 2∶1 balancing and resampling. At L9, 1774 input leaves reduce the maximum sampled error to 5.794e-11. The continuous reference propagates the background mode analytically and integrates the spot with the image kernel. Increasing Gauss quadrature from 224 to 320 nodes per axis changes the sampled reference by at most 2.52e-14.

![Figure 4.3: Horizontal profile and maximum sampled error for six input meshes. L9 and the independent reference overlap at this scale.](../../../assets/moi-fgt-operator/figures/fig_source_control.png)

## 5. Results II: Call Counts, Unit-Cell FGT Cost Multiples, and Stage Operation Breakdown {#en-sec-5}

Each single-thread batch consists of one warm-up and 3–6 timed calls. Method order varies across the four batches. Milliseconds in Table 5.1 are medians of four batch means. Multiples and savings use within-batch ratios before taking the median, so they can differ from ratios of the reported times.

The nonuniform case was retested at 2026-12-15 21:24:20, with an L3–L5 input, h = 2e-5 and tolerance 1e-10. Both methods returned capacity errors with 1–3 extra levels. Four extra levels yielded 5122 leaves up to L9. The earlier capped control (880 leaves, 57.2% savings) is excluded. Table 6.1 divides medians from a separate three-call sweep after warm-up.

### 5.1 Wall-Clock Multiples Relative to $1\times 1$ Unit-Cell Periodic FGT {#en-sec-5-1}

**Table 5.1** Step times for four packets and two spot inputs. Only the packet tests share a reference solution with the unit-cell periodic FGT.

|Regime and problem size|FGT calls/step|Unit periodic FGT (ms)|Unclipped MOI Full (ms / mult.)|Target-clipped MOI Clip (ms / mult. [range])|Clip savings vs. Full|
|---|---:|---:|---:|---:|---:|
|Pure near-field + adaptive refinement (L4, $h=5\times 10^{-6}$)|1|85.90|253.63 (**2.74×**)|125.56 (**1.39×** [1.31×, 1.64×])|48.5%|
|Multi-level plane-wave downward pass (L5, $h=5\times 10^{-5}$)|1|214.14|757.96 (**3.49×**)|249.02 (**1.11×** [1.08×, 1.21×])|67.5%|
|Finest-level plane-wave translation (L6, $h=5\times 10^{-6}$)|1|246.79|890.24 (**3.62×**)|280.49 (**1.10×** [1.05×, 1.24×])|68.8%|
|Wide-kernel root-box Fourier (L5, $h=0.02$)|1|7.83|48.06 (**6.17×**)|16.40 (**2.10×** [2.06×, 2.14×])|65.8%|
|Original spot input|1|—|348.19|160.08|**50.6%**|
|Spot refined to L9|1|—|536.76|201.63|62.2%|

![Figure 5.1: A shows the median and the range of four batch means. B gives measured counts for one nonuniform tree. Both panels use logarithmic horizontal scales.](../../../assets/moi-fgt-operator/figures/fig_fgt_cost_multiples.png)

### 5.2 Per-Stage Operation Counts and Cost Breakdown {#en-sec-5-2}

**Table 5.2** Counts per FGT. Five counters track initial plane-wave formation, M2M, M2L, L2L and leaf evaluation calls. Initial near-field counts include processed periodic images. The refinement counter sums neighbor-list lengths. These counts have different units and cannot be added to estimate FLOPs.

|Case|Extended source leaves|Source PW formation / M2M (Full → Clip)|Initial / refined near field (Full → Clip)|M2L / L2L / leaf evaluation (Full → Clip)|
|---|---:|---:|---|---|
|Wave packet L4 (pure near-field + refine)|1024|0 / 0 → 0 / 0|9216 / 249696 → 2304 / 62424|0 / 0 / 0 → 0 / 0 / 0|
|Wave packet L5 (multi-level plane wave)|4096|4096 / 5120 → 1024 / 1280|0 / 0 → 0 / 0|2048 / 5120 / 4096 → 512 / 1280 / 1024|
|Wave packet L6 (finest-level PW)|16384|16384 / 16384 → 4096 / 4096|0 / 0 → 0 / 0|32768 / 16384 / 16384 → 8192 / 4096 / 4096|
|Wave packet L5 (wide-kernel root Fourier)|4096|4096 / 5460 → 1024 / 1368|0 / 0 → 0 / 0|0 / 5460 / 4096 → 0 / 1365 / 1024|
|2D non-uniform (mixed PW + near-field, refine + coarsen)|1384|1128 / 1024 → 282 / 256|2792 / 229184 → 698 / 57296|2328 / 1024 / 1128 → 582 / 256 / 282|
|Spot refined to L9|7096|6816 / 8416 → 1704 / 2104|3456 / 3200 → 864 / 800|3016 / 8416 / 6816 → 754 / 2104 / 1704|

For the original input tree in Figure 5.1B, Clip reduces all 7 recorded counts to one quarter of Full and saves 50.6% of step time. The Fourier root still receives four contributions. Its M2M count is (5460 − 4) / 4 + 4 = 1368, slightly above one quarter of 5460.

**Table 5.3** Batched throughput on a uniform L4 input at h = 2.5e-5 and tolerance 1e-12. The run allows clamping with zero extra levels. Each time is the mean of 12 repetitions.

|Channels|Independent scalar calls (ms)|Batched vector call (ms)|Speedup|
|---:|---:|---:|---:|
|2|9.18|4.29|2.14×|
|4|12.46|4.96|2.51×|

## 6. Results III: Tolerance Sweep and Smooth-Region Coarsening ($\varepsilon = 10^{-3} \sim 10^{-12}$) {#en-sec-6}

Scanning four tolerance levels $\varepsilon$ on the uniform-mesh wave packet (`packet L5`, `1024` input physical leaves, $h=5\times 10^{-5}$) yields Table 6.1:

**Table 6.1** Plane-wave order, post-coarsening physical leaf counts, and unit-cell cost multiples across $\varepsilon \in [10^{-12}, 10^{-3}]$.

|Requested $\varepsilon$|Plane-wave order `npw`|Output physical leaves (pre-fix → post-fix)|Max node diff (full/clip)|Measured error $E_{\text{clip}}$|Unit FGT (ms)|MOI Full (ms / mult.)|MOI Clip (ms / mult.)|
|---:|---:|---:|---:|---:|---:|---:|---:|
|`1e-03`|20|1024 → **16**|3.64e-16|8.406e-05|20.06|73.30 (3.65×)|24.48 (**1.22×**)|
|`1e-06`|30|1024 → **196**|4.44e-16|1.957e-08|22.16|77.62 (3.50×)|31.38 (**1.42×**)|
|`1e-09`|66|1024 → **1012**|5.55e-16|1.400e-11|75.07|217.54 (2.90×)|69.00 (**0.92×**)|
|`1e-12`|78|1024 → **3484**|5.55e-16|3.013e-13|197.29|777.72 (3.94×)|217.86 (**1.10×**)|

All four tolerances produce matching physical leaf sets for Full and Clip. The largest nodal difference is 5.55e-16. Refinement and coarsening together determine whether the final tree has more or fewer than the initial 1024 leaves.

## 7. Issues Identified During Code Audit and Verification of Fixes {#en-sec-7}

This section documents four defects uncovered during source-code audit, together with their root causes, quantitative analysis, fixes, and regression benchmarks.

### 7.1 Issue 1: Coarsening Stage (Step 9) Skipped Under Source-Free Dissipation and Loose Tolerances {#en-sec-7-1}

#### (1) Root Cause {#en-sub-17-1}

Lines 1593–1594 of `vendor/fgt/src/bfgt/boxfgt_target.f` and lines 1518–1519 of `boxfgt.f` originally guarded Step 9 behind two early exits:

```fortran
if (nnewboxes.eq.0) goto 5000
if (nnewboxes.lt.0.1d0*nboxes0) goto 4800
```

Step 9 (`vol_tree_coarsen_moi` / `vol_tree_coarsen`) ran only when refinement occurred in the same step and added at least 10% new boxes. Because source-free heat diffusion damps high wavenumbers exponentially, multi-step evolution satisfies `nnewboxes == 0` on nearly every step, jumping straight to `5000` and freezing the fine initial mesh indefinitely.

Removing those two guards exposed three latent out-of-bounds bugs under code inspection and `-fcheck=all`:

1. In the reference path `tree_vol_coeffs_nd.f:vol_tree_coarsen`, the level loop ran down to `ilev = 0`, which under long-time decay toward zero merged the four level-1 quadrant roots of $\tilde D=[0,2)^2$ into the level-0 supercell root, destroying the four-quadrant MOI partition;
2. `tree_vol_coeffs_nd.f:3215` indexed `iflag(0)` whenever a trailing block had `nbloc = 0`, triggering a lower-bound array violation;
3. `tree_vol_coeffs_nd.f:3093` entered Step 10 even after a unit-cell tree coarsened to a single root leaf (`nlevels = 0`), reading `laddr(1,2)` out of bounds.

The archived baseline documents stagnation when evolving a Gaussian thermal plume centered at $(0.37,0.42)$ with width $s_0=5\times 10^{-4}$ (`2530` initial physical leaves, deepest level L7) for 10 steps to $t=3.95\times 10^{-2}$ at $\varepsilon=10^{-8}$ previously produced `nnewboxes = 0, ndelboxes = 0` on all 10 steps, keeping **`2530` leaves (L7)** throughout with cumulative runtime `1973.75 ms` (`90.42 ms` on step 10); likewise, the tolerance sweep in Table 6.1 remained stuck at `1024` leaves for $\varepsilon=10^{-3},10^{-6},10^{-9}$.

#### (2) Mathematical Analysis {#en-sub-18-2}

!!! theorem "Proposition 7.1 (Exponential high-frequency damping of the homogeneous heat semigroup)"
    Let $v\in L^2(D)$ admit the mixed Fourier–sine expansion

    $$
    v(x,z) = \sum_{k\in\mathbb{Z}}\sum_{m=1}^{\infty} \hat v_{k,m}\,e^{2\pi i k x}\sin(m\pi z), \qquad u(x,z,t) = (H(t)v)(x,z) = \sum_{k\in\mathbb{Z}}\sum_{m=1}^{\infty} \hat v_{k,m}\,e^{-\lambda_{k,m} d t}\,e^{2\pi i k x}\sin(m\pi z),
    $$

    with eigenvalues $\lambda_{k,m} = 4\pi^2 k^2 + \pi^2 m^2 \ge \pi^2 > 0$. Let $\Lambda_K = \lVert I_K\rVert_{\infty\to\infty}$ denote the 1D $K$-point first-kind Chebyshev zero interpolation Lebesgue constant (for $K=8$, $\Lambda_8 = \frac{1}{8}\sum_{j=1}^8 \cot\frac{(2j-1)\pi}{32} \approx 2.287$ [5]). Then for every $t>0$, $u(\cdot,t)\in C^\infty(\overline{D})$, and on any leaf box $B$ of width $w_\ell = 2^{-\ell}$, the 2D tensor-product $K$-point Chebyshev interpolation remainder satisfies

    $$
    \begin{aligned}
    \lVert u(\cdot,t) - \Pi_B^K u(\cdot,t)\rVert_{L^\infty(B)} &\le \frac{2(w_\ell / 4)^K}{K!}\left(\lVert \partial_x^K u(\cdot,t)\rVert_{L^\infty(B)} + \Lambda_K\,\lVert \partial_z^K u(\cdot,t)\rVert_{L^\infty(B)}\right) \\
    &\le \frac{2(w_\ell/4)^K}{K!}\sum_{k,m}\big((2\pi\lvert k\rvert)^K + \Lambda_K(m\pi)^K\big)\lvert\hat v_{k,m}\rvert\,e^{-\lambda_{k,m}dt}.
    \end{aligned}
    $$

???+ proof "Proof"

    In one dimension, any $g\in C^K([-1,1])$ satisfies the $K$-point Chebyshev zero interpolation bound $\lVert g - I_K g\rVert_\infty \le \frac{1}{2^{K-1}K!}\lVert g^{(K)}\rVert_\infty$ [5]. Mapping $B = [c_x - w_\ell/2, c_x + w_\ell/2]\times[c_z - w_\ell/2, c_z + w_\ell/2]$ via $x = c_x + \frac{w_\ell}{2}\xi,\; z = c_z + \frac{w_\ell}{2}\zeta$ introduces the chain-rule scaling $\frac{1}{2^{K-1}}(w_\ell/2)^K = 2(w_\ell/4)^K$.

    Splitting the 2D tensor-product remainder as

    $$
    u - I_x^K I_z^K u = (u - I_x^K u) + I_x^K(u - I_z^K u)
    $$

    and using $\lVert I_x^K\rVert_{\infty\to\infty} = \Lambda_K$ yields the first inequality; differentiating the Fourier–sine series term by term and taking moduli gives the second.

    Each fixed mode decays as $e^{-\lambda_{k,m}dt}$. When $\lambda>K/(2dt)$, the factor $\lambda^{K/2}e^{-\lambda dt}$ also decreases with $\lambda$. This global estimate does not imply monotonic decay of each local indicator or of the leaf count.

!!! theorem "Proposition 7.2 (Spectral tail scaling and a coarsening error bound)"
    Consider a supercell parent $P$ of width $w_{\tilde\ell}=2^{1-\tilde\ell}$ with $0\le k_x,k_z< K$. The mask in `tens_prod_get_rmask` combines a radial cutoff with the two highest bands on either axis,

    $$
    \mathcal T=\{(k_x,k_z)\mid (k_x+1)^2+(k_z+1)^2\ge K^2
    \ \text{or}\ \max(k_x,k_z)\ge K-2\}.
    $$

    At $K=8$, the radial test selects 23 modes and the outer bands add 6, so $|\mathcal T|=29$ and $r_{\rm sum}=\sqrt{29}$.

    1. **Spectral tail scaling for fixed coefficients.** Fix channel $j$ and the parent coefficients $\tilde c$. Define

    $$
    S_P=\frac{1}{r_{\rm sum}}\left(\sum_{(k_x,k_z)\in\mathcal T}|\tilde c_{k_x,k_z}|^2\right)^{1/2}.
    $$

       Step 8 uses $\eta=1$, giving $(w_{\tilde\ell}/2)S_P=2^{-\tilde\ell}S_P$. Step 9 uses $\eta=0$, giving $S_P$. Since $\tilde\ell\ge1$, coefficients passing the coarsening tail test give a refinement tail at most $\tau_j/2$. This hysteresis applies only to the spectral term. Direct evaluation and interpolation from the four children can produce different coefficients.

    2. **Coarsening error bound.** Let $\Phi_j^-$ and $\Phi_j^+$ denote the piecewise polynomial potentials immediately before and after Step 9 in a single call. Assume exact arithmetic, mirror symmetry and successful checks by `moi_merge_error` on all original descendant leaves of each accepted merge. Then

    $$
    \left\|u_j^+-u_j^-\right\|_{L^2(D)}
    \le \left\|u_j^+-u_j^-\right\|_{L^\infty(D)}
    \le \frac{\Lambda_K^2\,\tau_j}{\pi\delta}.
    $$

       *Proof.* After the parent tail and wall tests pass, the kernel restricts the parent polynomial to each child and checks nodal values, samples on edges and the four corners in each channel. For previously merged children, `merged` retains the original child indices for a recursive check. Thus on every original leaf all $K^2$ nodal differences from $\Phi_j^-$ are bounded by $\tau_j$. The difference on that leaf is a polynomial of degree at most $K-1$ in each variable. Tensor interpolation extends the nodal bound to the whole leaf with factor $\Lambda_K^2$. Divide by $\pi\delta$ and use $|D|=1$. Checking the original leaves after a cascade avoids adding separate bounds for each level. $\square$

    3. **Image decisions.** When an image parent has a matching physical parent with a valid `score`, the kernel reuses that score. The quadrants therefore make the same merge decision.

!!! remark "Remark"
    This estimate covers the change due to coarsening alone. Step 10 restricts polynomials of the same degree to new children for balance and preserves the field in exact arithmetic. Input representation, convolution and refinement require separate error estimates.

#### (3) Fix {#en-sub-19-3}

Four surgical changes resolve these defects:

- Remove both `nnewboxes` early-exit guards in `boxfgt_target.f` and `boxfgt.f` so bottom-up coarsening executes whenever mergeable levels exist ($\tilde L \ge 2$ on the supercell, $\tilde L \ge 1$ on a unit cell);
- Set `minclev = merge(1, 0, boxsize(0) > 1.5d0)` in `vol_tree_coarsen` to prevent the four quadrant roots of $[0,2)^2$ from collapsing into level 0;
- Guard Step 10 behind `(nnewboxes > 0 .or. ndelboxes > 0) .and. nlevels >= 2`, and add `if (nbloc <= 0) return` at entry to `vol_tree_refine_boxes_flag(_interp)` in `tree_vol_coeffs_nd.f`.

---

**Algorithm 7.1** Two-pass parity-synchronized coarsening and on-demand 2:1 balancing (repaired Steps 9–10)

---

&emsp;**procedure** $\mathrm{MOI\_COARSEN\_AND\_REBALANCE}(\tilde T,\, \Phi,\, \tilde c,\, \tau,\, N_{\text{new}})$
&emsp;&emsp;$\triangleright$ **Input** Refined extended tree $\tilde T$ of depth $\tilde L$, leaf values and coefficients $(\Phi,\tilde c)$, channel thresholds $\tau=(\tau_j)$
&emsp;&emsp;$\triangleright$ **Output**: Cascaded-coarsened and periodically 2:1 balanced tree $\tilde T$, deleted-box count $N_{\text{del}}$
&emsp;&emsp;$\triangleright$ **Step 1** Bottom-up two-pass scan over mergeable parents
&emsp;&emsp;Set $\tilde\ell_{\min}\leftarrow 1$, $N_{\rm del}\leftarrow 0$. Retain the child indices for every merge.
&emsp;&emsp;**for** $\tilde\ell = \tilde L - 1$ **downto** $\tilde\ell_{\min}$ **do**
&emsp;&emsp;&emsp;**for** $\text{phase} = 1, 2$ **do**
&emsp;&emsp;&emsp;&emsp;**for** each level-$\tilde\ell$ parent $P$ with $(\chi(P)=1 \Leftrightarrow \text{phase}=1)$ and 4 leaf children **do**
&emsp;&emsp;&emsp;&emsp;&emsp;**if** the image parent has a matching physical parent with a valid score **then**
&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;Copy $(\Phi|_P,\tilde c|_P)$ by parity and reuse the physical $R_{\rm merge}$.
&emsp;&emsp;&emsp;&emsp;&emsp;**else**
&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;Interpolate $\Phi|_P$ from the four children and transform to obtain $\tilde c|_P$.
&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;Set $R_{\rm merge}(P)$ to the largest tail or wall ratio across channels.
&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;If the score is at most 1, update it recursively on descendants via `moi_merge_error`.
&emsp;&emsp;&emsp;&emsp;&emsp;**end if**
&emsp;&emsp;&emsp;&emsp;&emsp;**if** $R_{\rm merge}(P)\le 1$ **then**
&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;Mark $(C_1,\dots,C_4)$ for deletion, set $\text{nchild}(P) \leftarrow 0$, $N_{\text{del}} \leftarrow N_{\text{del}} + 4$
&emsp;&emsp;&emsp;&emsp;&emsp;**end if**
&emsp;&emsp;&emsp;&emsp;**end for**
&emsp;&emsp;&emsp;**end for**
&emsp;&emsp;**end for**
&emsp;&emsp;$\triangleright$ **Step 2** Compact tree arrays and enforce periodic 2:1 balance on demand
&emsp;&emsp;**if** $N_{\text{del}} > 0$ **then**
&emsp;&emsp;&emsp;Call $\mathrm{VOL\_TREE\_REORG\_AFTER\_COARSEN}$ to compact arrays and update $\tilde L$
&emsp;&emsp;**end if**
&emsp;&emsp;**if** $(N_{\text{new}} > 0 \;\mathbf{or}\; N_{\text{del}} > 0)$ **and** $\tilde L \ge 2$ **then**
&emsp;&emsp;&emsp;Rebuild colleague lists using saved `iperiod0` and run empty-block-safe 2:1 balance prolongation
&emsp;&emsp;**end if**
&emsp;**end procedure**

---

#### (4) Before-and-After Comparison {#en-sub-20-4}

**Table 7.1** Multi-step pure-dissipation leaf coarsening trajectory and per-step runtime (`2530` initial leaves).

|Step $n$|Time $t_n$|Pre-fix leaves (max lev)|Post-fix leaves (max lev)|Extended boxes: new / deleted|Max nodal error vs. exact|Full/Clip max diff|Step time in ms (archive → current)|
|---:|---:|---:|---:|---:|---:|---:|---:|
|1|0.00020|2530 (L7)|**1081** (L7)|0 / 8016|1.155e-09|0.0e+00|192.01 → 99.94|
|2|0.00050|2530 (L7)|**883** (L7)|16 / 1216|7.446e-10|7.0e-21|267.66 → 66.63|
|3|0.00100|2530 (L7)|**619** (L7)|32 / 1536|6.470e-10|1.1e-18|215.59 → 47.04|
|4|0.00180|2530 (L7)|**613** (L6)|128 / 176|2.244e-10|5.6e-17|171.71 → 34.97|
|5|0.00300|2530 (L7)|**559** (L6)|160 / 464|4.289e-11|2.2e-16|264.47 → 43.79|
|6|0.00500|2530 (L7)|**352** (L5)|0 / 1104|2.214e-11|2.2e-16|230.11 → 25.17|
|7|0.00850|2530 (L7)|**349** (L5)|0 / 16|5.167e-12|5.6e-17|269.86 → 20.03|
|8|0.01450|2530 (L7)|**253** (L5)|0 / 512|3.797e-12|8.3e-17|160.52 → 14.17|
|9|0.02450|2530 (L7)|**196** (L4)|0 / 304|2.971e-12|5.6e-17|111.41 → 10.26|
|10|0.03950|2530 (L7)|**172** (L4)|0 / 128|2.222e-12|3.5e-17|90.42 → 9.26|

![Figure 7.1: Leaf counts and time per step in the current ten-step diffusion run. C shows the separate L5 tolerance sweep.](../../../assets/moi-fgt-operator/figures/fig_audit_coarsening.png)

After ten steps the tree has 172 leaves. The cumulative time is 371.26 ms and the final nodal error is 2.222e-12. The pre-fix timings are historical and were obtained in a different environment. The two timing series are reported separately.

### 7.2 Issue 2: Multi-Wave Refinement Counter Double-Increment, Zero-Extra-Level Blind Spot, and Unit Root Leaf {#en-sec-7-2}

#### (1) Root Cause {#en-sub-22-1}

1. **False rejection of single-root-leaf `UNIT_PERIODIC`** (`src/moi_adaptive.f90:107`): On a single-leaf unit-cell tree (`nlp = 0`) with `extra_levels = 0`, `last = 0` tripped the MOI-supercell guard `if (last < 1) return`, returning `status = 2` (`ADAPTIVE_CAPACITY`) even on $v\equiv 1$.
2. **Skipped top-level error check when `extra_levels = 0, clamp_level = .false.`** (`boxfgt_target.f:1391`): The initial Step 8 loop traversed only `ilev = 0..nlevels-1`. When `extra_levels = 0`, the finest input leaves sit at `ilev = nlevels` and bypassed error checking altogether—returning `status = 0` with nodal error `6.607e-03` on $\cos(12\pi x)\sin(9\pi z)$ at L2 with $\varepsilon=10^{-12}$.
3. **Double-incremented wave counter and hard-coded local table depth** (`boxfgt_target.f:1478, 1502, 705`): Subdividing a parent incremented `irefinelev(ibox) += 1` before setting `irefinelev(jbox) = irefinelev(ibox) + 1`, advancing the wave counter by **2** per level (`0 → 2 → 4 → 6`); combined with an off-by-one test `k .gt. imaxrefinelev(kdad)` and hard-coded `mrefinelev = 3`, a 4-wave single-call refinement stalled at L5 or suffered table-index truncation with error `3.146e-01`.

#### (2) Mathematical Analysis {#en-sub-23-2}

!!! theorem "Proposition 7.3 (Refinement wave-count estimate and dyadic offset indexing of local near-field tables)"

    1. **Predicting the number of refinement waves.** The mask in Section 7.1 contains $(6,0)$ and $(0,6)$, so its lowest total degree is 6. For smooth fields the extra half-width factor allows a leading term of order seven. The kernel uses $K=8$ as a heuristic divisor. For an initial leaf with $R_{\rm ref}(B_0)>1$ the estimate is

    $$
    M(B_0)=\left\lceil\frac{\log_2 R_{\rm ref}(B_0)}{K}\right\rceil.
    $$

       Strict mode rechecks the actual score at every wave. Only with `clamp_level=.true.` can a child stop refining its spectral tail early after at least $M(B_0)$ waves, provided the wall and probe checks pass and $R_{\rm ref}\le4\cdot2^K$. At the tree depth limit this mode can also retain leaves with failed checks.
    2. In `list1` near-field quadrature between a source leaf $B_s$ of width $w_s = 2^{1-\tilde\ell_s}$ and a $k$-th generation target descendant $B_t$ of width $w_t = 2^{-r} w_s$, 2:1 balance of the input tree implies $-1 \le r \le m_{\max}+1$ after $m_{\max}$ refinement waves. Since $c_s = (i_s - \tfrac{1}{2})w_s$ and $c_t = (i_t - \tfrac{1}{2})2^{-r}w_s$, the dimensionless 1D center offset satisfies

    $$
    \frac{c_t - c_s}{w_s} = \frac{(2i_t - 1) - 2^r(2i_s - 1)}{2^{r+1}} \in 2^{-(m_{\max}+2)}\mathbb{Z}.
    $$

       The kernel sets grid spacing and 1D table half-span to

    $$
    b_s = \frac{w_s}{2^{m_{\text{tab}}+2}}, \qquad N_{\text{tab}} = 2^{m_{\text{tab}}+1}(m_{\text{tab}}+3).
    $$

       For $m=m_{\rm tab}\ge m_{\max}$ the center offset after periodic image adjustment is an integer multiple of $b_s$. An initial neighboring target has width at most $2w_s$, with center separation at most $1.5w_s$ on either axis. A descendant can move another $(1-2^{-m})w_s$ from that center. The resulting offset is bounded by $(2.5-2^{-m})w_s\le (m+3)w_s/2=N_{\rm tab}b_s$.

#### (3) Fix {#en-sub-24-3}

- **Unit-cell root leaf.** `moi_adaptive` accepts a level-0 root leaf for `UNIT_PERIODIC`. An image-extended tree retains at least level 1. The routine `gnd_pghloc_per0` in `bfgt_local.f` handles the periodic near field for a single root leaf.
- **On-demand lazy local near-field tables**: Skip local-table allocation entirely in Step 0 on the root-Fourier branch (`npwlevel == 0 .and. iperiod == 0`); in all other branches allocate only the minimal 2:1-balanced table $m_{\text{tab}}^{(0)} = 0$ ($N_{\text{tab}} = 6$). Rebuild the cross-level table from the shallowest refined level $\tilde\ell_{\min,\text{ref}}$ only if Step 8 flags at least one leaf with a non-empty neighbor list ($\mathrm{nlist1}(B_0) > 0$):

$$
m_{\text{tab}} = \min\!\big(6,\; \max(3,\; \tilde L - \tilde\ell_{\min,\text{ref}})\big).
$$

- **Dynamic plane-wave pool and capacity guards**: Replace static multi-gigabyte plane-wave buffers with an on-demand doubling pool `pwref`; remove the duplicate parent wave increment; and return `ADAPTIVE_CAPACITY` under `clamp_level = .false.` whenever `ilev = nlevels` is unresolved or `k >= mrefinelev`.

---

**Algorithm 7.2** Lazy local near-field table construction and multi-wave refinement control (repaired Step 0 & Step 8)

---

&emsp;**procedure** $\mathrm{LAZY\_TAB\_MULTI\_WAVE\_REFINE}(\tilde T,\, \Phi,\, \tilde c,\, \tau,\, \tilde L,\, \text{clamp})$
&emsp;&emsp;$\triangleright$ **Input**: Extended tree $\tilde T$ (level cap $\tilde L$), initial $m_{\text{tab}} \leftarrow 0$ (minimal $N_{\text{tab}}=6$ table prebuilt off root-Fourier)
&emsp;&emsp;$\triangleright$ **Output**: Status $\mathrm{status} \in \{\mathrm{OK},\, \mathrm{CAPACITY}\}$ and refined tree $\tilde T$
&emsp;&emsp;$\triangleright$ **Step 1** Top-level check and initial refinement queue marking
&emsp;&emsp;**if** strict mode **and** any leaf at level $\tilde L$ has $R_{\rm ref}(B)>1$ **then**
&emsp;&emsp;&emsp;**return** $\mathrm{CAPACITY}$
&emsp;&emsp;**end if**
&emsp;&emsp;Flag $\mathrm{refine}(B_0)\leftarrow 1$ for leaves with $\tilde\ell<\tilde L$ and $R_{\rm ref}(B_0)>1$.
&emsp;&emsp;Record $M(B_0)$ from Proposition 7.3 and the shallowest flagged level $\tilde\ell_{\min,\rm ref}$.
&emsp;&emsp;$\triangleright$ **Step 2** Update wave cap and rebuild local near-field table on demand
&emsp;&emsp;**if** any $\mathrm{refine}(B_0)=1$ **then**
&emsp;&emsp;&emsp;$m_{\text{tab}} \leftarrow \min\!\big(6,\, \max(3,\, \tilde L - \tilde\ell_{\min,\text{ref}})\big)$
&emsp;&emsp;&emsp;**if** any leaf $B_0$ satisfies $\mathrm{refine}(B_0)=1$ and $\mathrm{nlist1}(B_0) > 0$ **then**
&emsp;&emsp;&emsp;&emsp;Rebuild local quadrature table $\mathrm{tab\_loc}[-N_{\text{tab}}:N_{\text{tab}}]$ for $m_{\text{tab}}$
&emsp;&emsp;&emsp;**end if**
&emsp;&emsp;**end if**
&emsp;&emsp;$\triangleright$ **Step 3** Wave-by-wave subdivision with capacity and clamping checks
&emsp;&emsp;**for** queued boxes $B$ with $\mathrm{refine}(B)=1$ (level-by-level, physical pass before image pass) **do**
&emsp;&emsp;&emsp;**if** $\text{level}(B) \ge \tilde L$ **or** $N_{\text{box}} + 4 > N_{\max}$ **then** **return** $\mathrm{CAPACITY}$ **end if**
&emsp;&emsp;&emsp;Split $B$ into $C_1,\dots,C_4$ at wave depth $k$ relative to initial ancestor $B_0$
&emsp;&emsp;&emsp;Compute child potentials, coefficients and $R_{\rm ref}$. Save plane waves needed at the next split in `pwref`.
&emsp;&emsp;&emsp;**for** children with $R_{\rm ref}(C_j)>1$ **do**
&emsp;&emsp;&emsp;&emsp;Skip this child if the early stopping rule in Proposition 7.3 applies.
&emsp;&emsp;&emsp;&emsp;At the level cap, return $\mathrm{CAPACITY}$ in strict mode. In capped mode, flag any wall failure and stop this child.
&emsp;&emsp;&emsp;&emsp;Otherwise, if $k\ge m_{\rm tab}$, return $\mathrm{CAPACITY}$.
&emsp;&emsp;&emsp;&emsp;Queue each child still requiring refinement.
&emsp;&emsp;&emsp;**end for**
&emsp;&emsp;**end for**
&emsp;&emsp;**return** $\mathrm{OK}$
&emsp;**end procedure**

---

#### (4) Before-and-After Comparison {#en-sub-25-4}

**Table 7.2** Corner/capacity tests, zero-extra-level return codes, and 4–5-wave single-step refinement.

|Corner and capacity test|Pre-fix status / max level / error|Post-fix status / max level / error|Full / Clip nodal check|Result|
|---|---|---|---|---|
|`UNIT_PERIODIC` single root leaf (`nlp=0, extra_levels=0`)|`status=2` (falsely rejected)|`status=0`, error `3.977e-05`|—|Supports root-leaf evolution & L1→L0 coarsening|
|Unresolved high-freq wave (`extra_levels=0, clamp=.false.`)|`status=0`, silent error `6.607e-03`|`status=2` (`CAPACITY`)|≤ `1e-14` (capped run)|Eliminates silent top-level miss|
|Single-call 4-wave refinement (`L1/L2 → L6`, $\varepsilon=10^{-12}$)|Stalled at L5, error `3.146e-01`|Reaches **L6**, error **`1.286e-10`**|≤ `1e-14`|4-wave split in 1 call, error $\approx 129\varepsilon$|
|Single-call 5-wave refinement (`L1/L2 → L7`, $\varepsilon=10^{-14}$)|Not archived pre-fix|Reaches **L7**, error **`8.993e-15`**|≤ `1e-14`|5-wave split in 1 call, error $\approx 1\varepsilon$|
|Multiscale dynamic PW pool (`L2 wall, L7 core`, `max_boxes=262144`)|Multi-GB prealloc or `m_tab` overflow|Reaches **L8**, error **`2.662e-13`**|≤ `1e-14`|Compact `pwref` pool + lazy table|
|Root-Fourier off-center seam balance (`npwlevel=0`, fine $x=1^-$ / coarse $x=0^+$)|`iperiod=0` broke outer-boundary 2:1 balance|`status=0`, **3412** balanced leaves|≤ `1e-14`|Step 10 `iperiod0` preserves periodic balance|
|Unclamped wave-cap hit at top level (`L2, extra=3, clamp=.false.`)|`jlev==nlevels` swallowed unconverged state|`status=2` (`CAPACITY`)|—|Eliminates unclamped wave-cap miss|

Strict capacity tests require status 2. The Full / Clip column gives the tested upper bound. The driver did not print the exact difference. The four-wave, five-wave, dynamic pool and seam balance tests explicitly cap refinement. For the four-wave and five-wave tests the reference advances the same piecewise input prolonged to uniform L6. The comparison uses the output nodes of the tested solution. The flag `wall_underresolved` covers failed wall checks only.

### 7.3 Issue 3: Cross-Period Leaf Lookup, Endpoint Rounding, and Cross-Seam Box Evaluation Errors {#en-sec-7-3}

#### (1) Root Cause {#en-sub-27-1}

Three geometric defects were found in `tree_leaf_at`, `tree_eval_pt`, and `tree_eval_box` in `src/moi_tree.f90` (alongside an uninitialized-table guard added in `moi_cheb.f90`):

1. **Unwrapped out-of-period $x$ coordinates**: Although $x\in[0,1)$ is $1$-periodic, `tree_leaf_at` originally compared raw $x$ against box centers $c_x$. Queries at $x = -0.23,\; 1.17,\; 2.35$ landed in the first or last column of leaves and extrapolated degree-7 polynomials at $\lvert\xi\rvert = 2\lvert x - c_x\rvert/w_\ell \gg 1$, producing errors of `6.757e+00`, `8.454e-01`, and **`1.098e+06`** on $(\cos 6\pi x + 0.4\sin 4\pi x)\sin(\pi z)$ at L4.
2. **Tiny negative coordinates rounding to `1.0` under `modulo`**: For $x = -10^{-17}$ ($\lvert x\rvert \le 2^{-54}$), Fortran's `modulo(x, 1.0_rk)` evaluates $x + 1.0$ and rounds to exact `1.0_rk`, escaping $[0,1)$ into the rightmost leaf column unless re-clamped to `0.0_rk`.
3. **Cross-seam target boxes taking the single-leaf fast path**: `tree_eval_box` previously evaluated all 64 target nodes via a single-leaf `matmul` whenever the center leaf satisfied `bw >= w*(1-1e-12)`. For a target box straddling $x=0/1$ (e.g., `cx=0.01, w=0.05`, whose left nodes lie in $[-0.0145, 0)$ and belong periodically to $[0.9855,1)$), left-half nodes extrapolated outside the leaf with error `1.982e-06`.

#### (2) Mathematical Analysis {#en-sub-28-2}

!!! theorem "Proposition 7.4 (Out-of-box growth of Chebyshev polynomials and half-open periodic wrapping)"

    1. **Out-of-box extrapolation amplification**: For $\lvert\xi\rvert > 1$, the degree-$k$ Chebyshev polynomial grows as

    $$
    T_k(\xi) = \frac{1}{2}\left[\big(\xi + \sqrt{\xi^2 - 1}\big)^k + \big(\xi - \sqrt{\xi^2 - 1}\big)^k\right] \sim \frac{\operatorname{sgn}(\xi)^k}{2}(2\lvert\xi\rvert)^k \qquad (\lvert\xi\rvert \gg 1).
    $$

       On an L4 mesh ($w_4 = 2^{-4} = 0.0625$, last-column center $c_x = 0.96875$), an unwrapped query at $x = 2.35$ has $\xi = 2(2.35 - 0.96875)/0.0625 = 44.2$. Estimating the 7th Chebyshev mode of $\cos 6\pi x$ gives

    $$
    T_7(44.2) \approx \frac{1}{2}(88.4)^7 \approx 2.11\times 10^{13}, \qquad \lvert c_7\rvert \approx \frac{(6\pi w_4/2)^7}{2^6\cdot 7!} \approx 7.6\times 10^{-8}, \qquad \lvert c_7 T_7(44.2)\rvert \approx 1.6\times 10^6,
    $$

       matching the archived pre-fix error `1.098e+06` in order of magnitude (individual modal coefficients of that leaf were not archived).
    2. **IEEE-754 binary64 periodic wrapping**: Binary64 ($53$-bit significand) has spacing $2^{-53} \approx 1.11\times 10^{-16}$ on $[1/2, 1)$, with largest number below $1$ equal to $1^- = 1 - 2^{-53}$. Any $x \in [-2^{-54}, 0)$ rounds $x + 1$ to `1.0` under round-to-nearest-even. Defining the two-step wrap operator

    $$
    \mathcal{W}(x) = \begin{cases} 0, & \tilde x < 0 \text{ or } \tilde x \ge 1, \\[4pt] \tilde x, & \text{otherwise}, \end{cases} \qquad \tilde x := \operatorname{modulo}(x, 1.0),
    $$

       guarantees $\mathcal{W}(x) \in [0, 1 - 2^{-53}] \subset [0,1)$ for every finite double $x$. Within the 19-level tree cap, leaf lookup encloses $\mathcal{W}(x)$ with normalized coordinate $\xi = 2(\mathcal{W}(x) - c_x)/w_\ell \in [-1, 1]$ up to at most 1 ULP, eliminating cross-box extrapolation. Note that $\operatorname{modulo}(-0.0, 1.0)$ may return `-0.0`, which compares equal to `+0.0` and does not affect leaf lookup.
    3. **Fast-path containment check and interface tie-breaking**: For a target box of center $(c_x,c_z)$, width $w$, and node span $[x_1, x_K]\times[z_1, z_K]$ whose center falls in closed leaf $B_0 = [b_x - b_w/2, b_x + b_w/2]\times[b_z - b_w/2, b_z + b_w/2]$, the single-leaf `matmul` fast path runs only when

    $$
    0 \le x_1,\quad x_K < 1,\quad 0 \le z_1,\quad z_K \le 1 \qquad\text{and}\qquad [x_1, x_K]\times[z_1, z_K] \subseteq B_0;
    $$

       otherwise evaluation falls back to point-by-point wrapped lookup. Note a minor boundary-tie discrepancy: the fast path uses closed-interval containment on interior faces, whereas `tree_leaf_at` uses half-open intervals (e.g., on a discontinuous L1 field equal to 0 on $x<0.5$ and 1 on $x\ge 0.5$, a target box centered at `(0.3774018399495962, 0.25)` of width `0.25` places its rightmost node at $x=0.5$, yielding 0 via the fast path vs. 1 via pointwise lookup); aligning the fast path to half-open intervals is noted for cleanup.

#### (3) Fix {#en-sub-29-3}

---

**Algorithm 7.3** Periodic coordinate wrapping and adaptive quadtree box evaluation (`moi_tree`)

---

&emsp;**procedure** $\mathrm{TREE\_EVAL\_BOX}(T,\, v,\, c_x,\, c_z,\, w,\, U_{\text{out}})$
&emsp;&emsp;$\triangleright$ **Input**: Physical quadtree $T$, leaf field $v$, target box midpoint $(c_x,c_z)$ and width $w$
&emsp;&emsp;$\triangleright$ **Output**: Nodal array $U_{\text{out}}$ at the $K\times K$ Chebyshev points of the target box
&emsp;&emsp;$\triangleright$ **Step 1** Check whether the target box lies strictly inside a single physical leaf
&emsp;&emsp;$\mathbf{x} \leftarrow c_x + \frac{w}{2}\mathbf{s},\quad \mathbf{z} \leftarrow c_z + \frac{w}{2}\mathbf{s}$
&emsp;&emsp;$\text{inside} \leftarrow (x_1 \ge 0 \;\wedge\; x_K < 1 \;\wedge\; z_1 \ge 0 \;\wedge\; z_K \le 1)$
&emsp;&emsp;**if** $\text{inside}$ **then**
&emsp;&emsp;&emsp;$B_0 \leftarrow \mathrm{TREE\_LEAF\_AT}(T,\, c_x,\, c_z)$ with midpoint and width $(b_x,\, b_z,\, b_w)$
&emsp;&emsp;&emsp;$\text{inside} \leftarrow \big([x_1,x_K] \subseteq [b_x - \tfrac{1}{2}b_w,\, b_x + \tfrac{1}{2}b_w] \;\wedge\; [z_1,z_K] \subseteq [b_z - \tfrac{1}{2}b_w,\, b_z + \tfrac{1}{2}b_w]\big)$
&emsp;&emsp;**end if**
&emsp;&emsp;$\triangleright$ **Step 2** Single-leaf tensor-product fast path or pointwise wrapped evaluation
&emsp;&emsp;**if** $\text{inside}$ **then**
&emsp;&emsp;&emsp;Build 1D interpolation matrices $M_x,\, M_z$ and compute $U_{\text{out}} \leftarrow M_x\, V_{B_0}\, M_z^\top$
&emsp;&emsp;**else**
&emsp;&emsp;&emsp;**for** $j = 1, K$ **do**
&emsp;&emsp;&emsp;&emsp;$z_c \leftarrow \min(1,\, \max(0,\, z_j))$
&emsp;&emsp;&emsp;&emsp;**for** $i = 1, K$ **do**
&emsp;&emsp;&emsp;&emsp;&emsp;$x_w \leftarrow \mathcal{W}(x_i)$
&emsp;&emsp;&emsp;&emsp;&emsp;$(U_{\text{out}})_{i,j} \leftarrow \mathrm{TREE\_EVAL\_PT}(T,\, v,\, x_w,\, z_c)$
&emsp;&emsp;&emsp;&emsp;**end for**
&emsp;&emsp;&emsp;**end for**
&emsp;&emsp;**end if**
&emsp;**end procedure**

---

#### (4) Before-and-After Comparison {#en-sub-30-4}

**Table 7.3** Historical L4 failure records and post-fix L5 regression results.

|Geometric evaluation test|Pre-fix error (L4)|Post-fix max error (L5)|Max periodic-invariance discrepancy $\max_{(x,z)}\lvert u(x,z)-u(\mathcal W(x),\mathrm{clip}(z,0,1))\rvert$|
|---|---:|---:|---:|
|Multi-period point queries ($x=2.35$ single point pre-fix / 36-point max post-fix)|`1.098e+06`|**`9.730e-12`**|**`0.000e+00`**|
|Cross-seam box `tree_eval_box(cx=0.01, w=0.05)`|`1.982e-06`|**`9.262e-12`**|—|

Note: Post-fix point queries take the maximum over 36 points ($9\times 4$ coordinates) on an L5 mesh, whereas pre-fix numbers were recorded on L4; the comparison confirms elimination of out-of-box blow-up rather than a same-level error ratio.

### 7.4 Issue 4: Root-Box Fourier Branch Crossover (`npwlevel = 1 -> 0`) and Step 10 Periodic Balance Fix {#en-sec-7-4}

#### (1) Defect Localization and Fix {#en-sub-32-1}

In `boxfgt_target.f` and `boxfgt.f` the periodic supercell has side $L_0=2$. With `nlevels >= 2`, the level-2 width is $w_2=0.5$. Let $d_{\rm cut}=\sqrt{\delta\ln(1/\varepsilon)}$. For a kernel width above the threshold

$$
\delta > \delta_c := \frac{w_2^2}{\ln(1/\varepsilon)} = \frac{0.25}{\ln(1/\varepsilon)} \qquad \big(\delta_c \approx 9.0478\times 10^{-3}\text{ at }\varepsilon=10^{-12}\big),
$$

the cutoff reaches `npwlevel <= 1`. The kernel saves `iperiod0 = iperiod` and temporarily sets `iperiod = 0, npwlevel = 0` to evaluate a periodic Fourier series on the supercell root box (shallow trees branch at $d_{\text{cut}} \ge w_1$ for `nlevels = 1` and $d_{\text{cut}} > L_0/8$ for `nlevels = 0`).

**Outer-boundary 2:1 imbalance in Step 10**: Upstream code restored `iperiod = iperiod0` only after Step 11, causing Step 10 (`computecoll` and `vol_tree_fix_lr_interp`) to enforce 2:1 balance under free-space `iperiod = 0`. When fine leaves ($\tilde\ell \ge 5$) remained near the right physical seam $x=1^-$ while $x=0^+$ coarsened to $\tilde\ell \le 3$ in Step 9, free-space balancing refined quadrant $q=1$ across the interior line $x=1$ without wrapping across the supercell outer boundary $x = 0 \equiv 2$ into quadrant $q=0$, breaking four-quadrant symmetry and leaving $T_{\text{out}}$ unbalanced across the periodic seam. Passing `iperiod0` to Step 10 restores exact periodic 2:1 balance and zero full/clip nodal difference.

#### (2) Mathematical Analysis {#en-sub-33-2}

!!! theorem "Proposition 7.5 (Kernel equivalence across the branch crossover and seam derivative-jump bound)"

    1. **Poisson summation identity**: The 2D $2$-periodic unnormalized Gaussian kernel satisfies

    $$
    \sum_{\boldsymbol{m}\in\mathbb{Z}^2} e^{-\lVert\boldsymbol{x}-2\boldsymbol{m}\rVert^2/\delta} = \frac{\pi\delta}{4}\sum_{\boldsymbol{k}\in\mathbb{Z}^2} e^{-\frac{\pi^2\delta}{4}\lVert\boldsymbol{k}\rVert^2}\,e^{i\pi\boldsymbol{k}\cdot\boldsymbol{x}}.
    $$

       Hence the multi-level plane-wave branch (`npwlevel = 2`) and the root-box Fourier branch (`npwlevel = 0`) approximate the identical periodic kernel up to their respective truncation remainders.
    2. **Upper bound on seam derivative jumps**: Let $B_-, B_+$ be the leaf boxes abutting the periodic seam, $I_B u$ the exact tensor-product interpolant on $B$, and $p_B = u_h - I_B u$. Applying Markov's inequality for degree-$N$ polynomials on $[-1,1]$,

    $$
    \lVert p^{(m)}\rVert_{L^\infty([-1,1])} \le T_N^{(m)}(1)\,\lVert p\rVert_{L^\infty([-1,1])}, \qquad T_N^{(m)}(1) = \prod_{r=0}^{m-1}\frac{N^2 - r^2}{2r + 1}
    $$

       (equal to $1,\,49,\,784$ for $N=7$ and $m=0,1,2$), together with smoothness of $u$ across the seam, bounds the $m$-th horizontal derivative jump $j_m(z)$ by

    $$
    j_m(z) \le \sum_{B\in\{B_-,B_+\}}\left[\left(\frac{2}{w_B}\right)^m T_7^{(m)}(1)\,\lVert p_B\rVert_\infty + \big\lVert\partial_x^m(I_B u - u)\big\rVert_\infty\right],
    $$

       where $\lVert p_B\rVert_\infty$ is bounded by $\Lambda_8^2$ times the nodal error and the second term is the exact interpolation remainder on $B$.

#### (3) Multiscale Kernel-Width Sweep and Repeatability Test {#en-sub-34-3}

The driver `tests/adversarial_stress.f90` samples $(\cos 6\pi x+0.4\sin 4\pi x)\sin(\pi z)$ on a uniform L5 input. The extended source leaves are at L6 and two extra levels give `nlevels = 8`. The strict sweep uses `eps = 1e-12` at eight widths $\delta=4ds\in[4\times10^{-7},1]$. The two samples nearest the switch are $\delta=9.00\times10^{-3}$ (`npwlev=2`) and $\delta=9.08\times10^{-3}$ (`npwlev=0`).

For each width the driver requires equal total box counts for Full and Clip and a maximum nodal difference of at most `1e-14`. It transfers the input to the output tree before comparing the Fejér quadrature norm and maximum absolute value at identical nodes. Each permits a relative increase of $10^{-13}$. The test also measures wall residuals and jumps in the field and its first two horizontal derivatives at the seam. The repeatability test uses L4, $d=0.5$, $s=0.0004$, `eps = 1e-10` and two reserved levels. It compares the result with `moi_native` and checks 80 successive `MOI_CLIP` calls for drift.

#### (4) Results {#en-sub-35-4}

**Table 7.4** Maximum nodal error, wall residual, and cross-seam derivative jumps across $\delta \in [4\times 10^{-7}, 1.0]$.

|Regime and $\delta = 4ds$|Cutoff `npwlev`|PW order `npw`|Output leaves|Max nodal error vs. exact|Max wall residual|Seam jumps $j_0$ / $j_1$ / $j_2$|
|---|---:|---:|---:|---:|---:|---:|
|Ultra-narrow pure near-field ($\delta=4\times 10^{-7}$)|9|0|13348|1.075e-11|1.110e-16|4.00e-15 / 8.39e-09 / 8.05e-08|
|Narrow pure near-field ($\delta=2\times 10^{-5}$)|6|66|5380|2.969e-12|9.714e-17|4.11e-15 / 4.12e-10 / 1.85e-07|
|Multi-level plane wave ($\delta=8\times 10^{-4}$)|3|78|5332|1.663e-13|2.131e-15|4.22e-15 / 5.55e-10 / 1.88e-07|
|Sub-critical multi-level PW ($\delta=9.00\times 10^{-3} < \delta_c$)|2|54|4696|1.200e-13|3.147e-14|1.67e-14 / 2.77e-10 / 3.27e-07|
|Super-critical root Fourier ($\delta=9.08\times 10^{-3} > \delta_c$)|0|73|4696|5.734e-14|2.782e-16|1.63e-14 / 2.82e-10 / 3.20e-07|
|Moderate root Fourier ($\delta=3.60\times 10^{-2}$)|0|37|4072|5.190e-15|3.533e-17|2.29e-16 / 2.65e-11 / 2.19e-09|
|Wide root Fourier ($\delta=2.00\times 10^{-1}$)|0|17|1024|3.546e-17|4.018e-20|1.23e-17 / 1.22e-15 / 7.33e-11|
|$O(1)$ ultra-wide kernel ($\delta=1.00$)|0|9|1|1.801e-18|1.400e-23|1.89e-19 / 9.76e-19 / 2.78e-16|

![Figure 7.2: Kernel widths shown as ordered categories, with a divider between branches. The logarithmic scales use recorded values without a cutoff.](../../../assets/moi-fgt-operator/figures/fig_audit_regimes.png)

Across eight widths, the maximum nodal error is 1.075e-11 and the maximum wall residual is 3.147e-14. All 80 repeated calls and consistency checks for batched fields and the compatibility entry point passed.

## 8. Scope, Reproducibility, and Future Improvements {#en-sec-8}

### 8.1 Scope and Parameter Limits {#en-sec-8-1}

- **Governing PDE and boundary conditions**: Solves the homogeneous heat equation $\partial_t u = d\,\Delta u$ on $[0,1)\times[0,1]$ with $1$-periodic $x$ and homogeneous Dirichlet walls $z=0,1$. Forced and nonlinear problems are handled by the downstream solver `moi_fgt_forced`.
- The sampled per-step cost relative to the periodic baseline ranges from 1.10× to 1.39× in the near-field and multilevel cases. The paired wide-kernel median is 2.10×.
- **Input requirements and capacity caps**: Extended trees support up to 19 levels. Input physical tree `src` must be periodically 2:1 balanced with finite nodal values (`ADAPTIVE_BAD_ARG = 1` otherwise). Optional `extra_levels` (default `1`), `clamp_level` (default `.false.`), and `max_boxes` set per-step new-level headroom, top-level clamping, and total box capacity. Cross-level near-field tables support up to `mrefinelev <= 6` refinement waves per call (`ADAPTIVE_CAPACITY = 2` if `extra_levels >= 7`, `clamp_level = .false.`, and $>6$ waves are required). Legacy `moi_native` delegates directly to `moi_adaptive`.

### 8.2 Build and Reproduction Commands {#en-sec-8-2}

From `moi_fgt_operator/` (Windows x64 + MSYS2 UCRT64 `gfortran/gcc/ar` + Python 3):

```powershell
python build.py --rebuild ; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
python adaptive_accept.py ; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
python native_accept.py   ; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
python run_report.py      ; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
python write_report_en.py ; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
python export_pdf.py      ; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
python export_pdf.py reports/REPORT_EN.md ; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
```

Running `run_report.py` without flags reruns all benchmarks, regenerates figures, and overwrites `data/current.json` ("pre-fix" columns come from `PREFIX_BASELINE` in `adaptive_test.py`). `run_report.py --text-only` and `write_report_en.py` render `reports/REPORT.md` and `reports/REPORT_EN.md` directly from the existing archive without modifying `data/current.json`.

**Data sources.** `data/current.json` records measurement and rendering information. `strict_nonuniform.json` stores the strict-mode rerun and capacity probes. `stage_counts.csv` identifies the seven driver fields. `paired_wall_ms.csv` records the batch means. The wall profiles and mesh samples are stored in `wall_profiles.csv` and `mesh_samples.npz` in the same data directory.

### 8.3 Known Limitations and Future Directions {#en-sec-8-3}

Dense grids and finite probes may miss arbitrary high-frequency inputs. The historical comparisons include changes in the build environment and several algorithmic changes. A matched ablation would be needed to isolate any one optimization.

## 9. References {#en-sec-9}

1. L. Greengard and J. Strain, "The fast Gauss transform," *SIAM Journal on Scientific and Statistical Computing*, vol. 12, no. 1, pp. 79–94, 1991.
2. L. Greengard and X. Sun, "A new version of the fast Gauss transform," *Documenta Mathematica*, Extra Volume ICM, vol. III, pp. 575–584, 1998.
3. J. Wang and L. Greengard, "An adaptive fast Gauss transform in two dimensions," *SIAM Journal on Scientific Computing*, vol. 40, no. 3, pp. A1274–A1300, 2018.
4. L. F. Greengard, S. Jiang, M. Rachh, and J. Wang, "A new version of the adaptive fast Gauss transform for discrete and continuous sources," *SIAM Review*, vol. 66, no. 2, pp. 287–315, 2024.
5. L. N. Trefethen, *Approximation Theory and Approximation Practice*, SIAM, Philadelphia, 2013.
