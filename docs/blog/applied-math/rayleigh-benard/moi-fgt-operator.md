---
title: "目标裁剪的自适应镜像快速高斯变换算子（MOI-FGT）"
title_en: "Target-Clipped Adaptive Method-of-Images Fast Gauss Transform Operator (MOI-FGT)"
date: 2026-12-06
render_macros: false
description: "针对二维通道水平周期、上下固壁零 Dirichlet 混合边界热方程，在单次自适应 BoxFGT 内核中引入目标象限裁剪与奇偶系数同步，将目标端操作精确降至 1/4，并记录四项源码缺陷的数学分析与修复验证。"
standfirst_zh: "针对水平周期、上下固壁零温条件下的二维通道无源热传导问题，在单次自适应 BoxFGT 内核中引入目标象限掩码与镜像奇偶系数同步，将目标端五阶段操作数降至 1/4 且保持 0 ULP 一致性，并给出源码审查四项缺陷的定量分析与回归验证。"
standfirst_en: "A single-call target-clipped adaptive BoxFGT operator for 2D channel heat equations with periodic horizontal and homogeneous Dirichlet wall boundary conditions, reducing target-side operations to 25% with 0-ULP parity synchronization alongside four source-audit fixes."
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

生成 $t=s$ 时刻的新 2:1 平衡物理四叉树 $T_{\text{out}}$，并输出其全部叶盒上的 Chebyshev 节点温度 $u$。网格细化与粗化由与 $\varepsilon$ 成比例的高阶尾系数指标驱动；该指标与逐点误差的关系见第 2.3 节末及第 4、6 节。

直接套用自由空间或双周期 BoxFGT [1–4] 求解这一混合边界问题，主要多出两块开销：

1. **计算域扩大四倍**：标准 BoxFGT 只支持自由空间或全方向周期边界。要在 $z=0,1$ 施加零温条件，需将 $D=[0,1)\times[0,1]$ 沿 $z$ 作奇反射，再沿 $x$ 复制一倍以凑成正方形四叉树根盒，扩成边长 $L_0=2$ 的双周期超胞 $\tilde D=[0,2)^2$。若直接在 $\tilde D$ 上跑完整 BoxFGT（`MOI_FULL`），源叶与目标叶都是单胞物理树的 **4 倍**，实测耗时约为同分辨率单胞周期 FGT 的 $3.1\text{–}7.3$ 倍。
2. **外层探针反复重算**：若把 BoxFGT 当作固定树黑盒（`ifnewtree=0`），靠外层“细分探针树 → 重跑 FGT → 检查插值残差”来搭自适应网格，工作树每改一次就得重跑一次 FGT（首轮达标时只需一次；网格未变时 `moi_outer_probe.f90` 通过 `same_mesh` 与 `fresh` 直接复用）。本文未单独采集外层探针方案的调用次数与耗时。

本文实现的自适应算子 `moi_adaptive`（主入口 `adaptive_heat`，保留兼容封装 `moi_native`）做了两处改进：

- 直接启用内核自带的单步自适应选树（`ifnewtree=1`），每步固定只调 **1 次 FGT**；
- 在内核中加入目标象限掩码与奇偶系数同步，只对物理象限 $[0,1)^2$ 内的目标盒求值，将目标端操作减至 `MOI_FULL` 的 **1/4**。

目前代码仍保留超胞内的全部 4 份镜像源。这只是实现上的取舍，并非算法限制——BoxFGT 以各盒自身中心为原点展开，镜像盒系数本可由物理盒系数经奇偶变号与共轭翻转直接得到，盒间位移由现有的盒心平移算子完成（见第 8.3 节）。由于源端和扩展树网格整理尚未裁剪，整步墙钟耗时比 `MOI_FULL` 节省约 30%–39%（表 5.1）。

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

### 2.3 目标象限裁剪与镜像叶奇偶系数同步 {#zh-sec-2-3}

底层 BoxFGT 计算未归一化的双周期高斯卷积势，再除以 $\pi\delta$ 得到温度场：

$$
\Phi(\boldsymbol{x}) = \iint_{\tilde D} \sum_{\boldsymbol{m}\in\mathbb{Z}^2} \exp\!\left(-\frac{\lVert\boldsymbol{x}-\boldsymbol{y}-2\boldsymbol{m}\rVert^2}{\delta}\right)\tilde v(\boldsymbol{y})\,d\boldsymbol{y}, \qquad u(\boldsymbol{x}) = \frac{\Phi(\boldsymbol{x})}{\pi\delta}.
$$

内核先根据核宽 $\delta$ 与盒宽选出平面波截断层 `npwlevel`（第 0 层或第 1 层统一归入根盒 Fourier 级数分支），并确定展开阶数 `npw`。若 `npwlevel > 0` 且 `npwlevel >= nlevels`（`nlevels` 含预留细化层），程序在 `boxfgt_target.f:741` 直接跳至近场积分分支；否则只对满足 `ifpwexp=1` 的盒建立平面波展开，近场直接积分则按非空近邻列表执行。因此在非均匀树上，同一个非根分支可以只走近场、只走多级平面波，也可以同时包含两类计算。

裁剪路径 `MOI_CLIP`（`boxfgt_target`）仅将超胞根盒与 $q=0$ 物理象限内的盒标记为目标盒（`itarget(ibox) = 1`），其余三个镜像象限置为 `0`：

- **源端全保留（Steps 1–2）**：超胞内全部 $4N_{\text{leaf}}$ 片扩展源叶均参与传播。纯近场分支直接做高斯积分；含远场的分支在相应层形成源端平面波并向上合并（M2M）。
- **目标端裁剪 75%（Steps 3–6）**：M2L 平移、L2L 下行传递、叶盒平面波求值以及 `list1` 近场直接积分，均只对 `itarget == 1` 的盒执行。表 5.2 将近场积分拆为“初始叶”与“细化新增子盒”两项统计，共五类目标端操作；只要未裁剪路径计数非零，裁剪路径的操作数均精确降为 **$25\%$**。
- **奇偶系数同步与自适应选树（Steps 8–10）**：正交多项式变换 `ortho_trans_nd` 只在物理象限叶盒上执行，其余三个象限的叶盒通过 `moi_image_leaf` 按奇偶对称直接恢复展开系数：

$$
\tilde c_{k_x,k_z}^{(e)} = c_{k_x,k_z}^{(b_{\text{phys}})} \quad (q=1), \qquad \tilde c_{k_x,k_z}^{(e)} = (-1)^{k_z+1}c_{k_x,k_z}^{(b_{\text{phys}})} \quad (q=2,3).
$$

IEEE-754 浮点数取负只翻转符号位，尾数不变，因此镜像叶与物理原像的高阶尾指标逐位相等（0 ULP）。

Step 8 细化（$\eta=1$）与 Step 9 粗化（$\eta=0$，`vol_tree_coarsen_moi`）都分两遍走：第一遍算物理象限，第二遍向镜像象限同步。Step 9 若未查到同层物理原像，会回退为由镜像父盒自身的四个子叶插值并做正交变换；只要扩展树保持镜像对称，这一回退分支不会触发（目前未加计数器，后续可补统计或直接改为断言）。拓扑调整完毕后，对扩展树做双周期 2:1 平衡（Step 10），最后抽出 $q=0$ 象限子树输出 $(T_{\text{out}},u)$。

#### 容差参数的实际含义 {#zh-sub-7}

内核把细化与粗化的公共阈值定为

$$
\tau = \frac{1}{2}\varepsilon\,\lVert\Phi\rVert_{L^2(\tilde D)} = \pi\delta\varepsilon\,\lVert u\rVert_{L^2(D)},
$$

其中范数用叶盒节点求积近似。也就是说，$\varepsilon$ 控制的是相对物理域 $L^2$ 范数的高阶谱尾大小，并不是输出温度场的逐点误差上界。看第 4、6、7 节的误差表时要注意四件事：

1. **局部指标与全局误差差一个盒数因子**：细化指标 $E_B^{\text{refine}}$ 乘了盒半宽，量级对应单盒尾部的 $L^2(B)$ 范数；逐盒满足 $E_B^{\text{refine}} \le \tau$ 时，全树累加只能推出 $\sqrt{N_{\text{leaf}}}\,\tau$ 量级的全局界。
2. **细化与粗化指标差一个层尺度因子**：粗化指标 $E_P^{\text{coarsen}}$ 不乘盒半宽，相当于把细化阈值再收紧 $2^{-\tilde\ell}$ 倍（如第 7 层收紧到 $1/128$），在分裂与合并之间留出 $2^{\tilde\ell}$ 倍缓冲带；这一尺度差的理论依据本文未作推导。
3. **达到预测波数后放宽停分**：子盒细化达到预测波数后，只要 $E_{C}^{\text{refine}} \le 4\cdot 2^K\tau = 1024\tau$ 就不再继续分裂（沿用上游 `boxfgt_target.f:1657-1658` 的经验规则）。因此最终叶盒的尾指标可能高于 $\tau$；归档未记录输出叶盒的 $\max_B E_B/\tau$。
4. **初值离散误差不会随扩散消失**：热半群在 $L^\infty$ 上收缩，时间推进既不放大、也不消除输入树 $T_{\text{in}}$ 原有的初值插值误差。此外，下文各表均报告绝对最大误差（表 4.1 第 5–11 行与表 6.1 在稠密均匀网格上采样，表 4.1 前 4 行及第 7 节各表在输出叶盒 $8\times 8$ Chebyshev 节点上统计），不宜直接拿来与相对谱尾容差 $\varepsilon$ 比大小。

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
&emsp;&emsp;$\triangleright$ **Step 2** 目标裁剪 FGT 求值（整步仅调用 1 次内核）  
&emsp;&emsp;在平面波分支下，对全部四象限活跃源盒形成多极展开并向上合并（M2M）  
&emsp;&emsp;仅对 $\chi(B) = 1$ 的目标盒执行 M2L、L2L、平面波求值与 `list1` 近场积分  
&emsp;&emsp;对 $\chi(B) = 1$ 的叶盒作正交多项式变换，得到势值与系数 $(\Phi|_B,\, \tilde c|_B)$  
&emsp;&emsp;调用 $\mathrm{MOI\_IMAGE\_LEAF}$ 按奇偶符号同步 $\chi(B) = 0$ 的镜像叶盒（0 ULP）  
&emsp;&emsp;由叶节点求积估计范数，置 $\tau \leftarrow \frac{1}{2}\varepsilon\,\lVert\Phi\rVert_{L^2([0,2)^2)}$  
&emsp;&emsp;$\triangleright$ **Step 3** 多波自适应细化  
&emsp;&emsp;**if** 未开启层钳制 **and** 顶层 $\tilde L$ 存在叶盒 $E_B^{\text{refine}} > \tau$ **then**  
&emsp;&emsp;&emsp;**return** `ADAPTIVE_CAPACITY`  
&emsp;&emsp;**end if**  
&emsp;&emsp;**while** 当前波次存在待分裂叶盒 $E_B^{\text{refine}} > \tau$ **do**  
&emsp;&emsp;&emsp;第一遍（$\chi = 1$）：分裂物理叶盒并计算四子盒 $(\Phi,\, \tilde c)$  
&emsp;&emsp;&emsp;第二遍（$\chi = 0$）：分裂对应镜像叶盒并按奇偶同步子盒数据  
&emsp;&emsp;&emsp;对未达预测波数且 $E_C^{\text{refine}} > \tau$ 的子盒继续入队  
&emsp;&emsp;&emsp;对已达预测波数但 $E_C^{\text{refine}} > 4\cdot 2^K\tau$ 的子盒，在层高与盒数允许时继续入队  
&emsp;&emsp;**end while**  
&emsp;&emsp;$\triangleright$ **Step 4** 自底向上粗化与按需 2:1 平衡  
&emsp;&emsp;**if** $\tilde L_{\text{active}} \ge 2$ **then**  
&emsp;&emsp;&emsp;**for** $\tilde\ell = \tilde L_{\text{active}} - 1$ **downto** $1$ **do**  
&emsp;&emsp;&emsp;&emsp;两遍检查四叶父盒 $P$：若 $E_P^{\text{coarsen}} \le \tau$，合并四子叶恢复 $P$ 为叶盒  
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

2. **混合边界与跨接缝链式推进**：包含跨周期接缝奇次模两步无重采样推进 `seam`（含距分裂阈值仅 $0.8\%$ 的 `eps=1.54e-11` 临界一致性检验）、抛物初值 $z(1-z)$ 的近壁陡峭边界层 `wall`、宽核奇次模 `wide`，以及同时触发局部加密与平坦区粗化的二维非均匀算例 `coarsen2d`。
3. **容差扫描（$\varepsilon=10^{-3}\sim 10^{-12}$）**：在 `packet L5`（输入 `1024` 物理叶）上考察展开阶数 `npw`、粗化后物理叶数、稠密网格采样最大误差与单胞耗时倍数随 $\varepsilon$ 的变化。
4. **纯耗散多步演化自动粗化**：从局域高斯热羽流（初始 `2530` 物理叶，最深 L7）连续推进 10 步自由衰减及一步长时演化，记录网格粗化轨迹与单步耗时，逐步核查节点最大值与叶节点求积二范数不递增（容许 $10^{-12}$ 舍入裕度）。
5. **边界条件、周期折叠与容量异常测试**：在 `-O0 -g -fcheck=all -fbacktrace -Wall -Wextra` 严检构建与 `-O2` 优化构建下，测试单步跨 4–5 波细化、未钳制波数触顶返回码、`extra_levels=0` 顶层未解析返回码、`UNIT_PERIODIC` 单根叶、偏心贴缝宽核根 Fourier 周期 2:1 平衡、周期域外点与跨缝盒求值、$\delta\in[4\times 10^{-7},1.0]$ 八档核宽（含 `npwlevel = 1 -> 0` 切换点）的跨缝函数值及一、二阶导数跃变，以及 80 次重复调用的一致性。

## 4. 实验结果 I：数值正确性、周期性与零温壁边界验证 {#zh-sec-4}

**表 4.1** 裁剪前后物理树拓扑、节点差、对解析解的最大绝对误差与边界残差验证。

|算例|$\varepsilon$|FGT calls|物理叶：输入 → 输出|full / clip 节点最大差|对解析解的最大绝对误差（full / clip）|壁温残差 / 周期缝残差|
|---|---:|---:|---:|---:|---:|---:|
|跨接缝链，第 1 步|1e-10|1|352 → 352|0|2.000e-12 / 2.000e-12|9.05e-13 / 1.58e-11|
|跨接缝链，第 2 步|1e-10|1|352 → 352|0|2.970e-12 / 2.970e-12|9.02e-13 / 1.57e-11|
|跨接缝链，第 1 步|1.54e-11|1|352 → 364|0|1.590e-12 / 1.590e-12|4.23e-14 / 1.55e-11|
|跨接缝链，第 2 步|1.54e-11|1|364 → 364|0|2.312e-12 / 2.312e-12|4.24e-14 / 1.54e-11|
|波包 L4（纯近场+加密）|1e-12|1|256 → 1024|0|2.754e-10 / 2.754e-10|2.01e-13 / 2.52e-12|
|波包 L5（多级平面波）|1e-12|1|1024 → 1024|0|1.746e-12 / 1.746e-12|1.75e-14 / 2.34e-13|
|波包 L6（最深层平面波+平坦区粗化）|1e-12|1|4096 → 3760|0|3.881e-13 / 3.881e-13|2.28e-15 / 4.35e-14|
|波包 L5（宽核根 Fourier）|1e-12|1|1024 → 1024|0|6.189e-15 / 6.189e-15|4.27e-16 / 5.20e-16|
|零温壁边界层 $z(1-z)$|1e-12|1|1024 → 640|0|5.899e-12 / 5.899e-12|5.50e-12 / 5.27e-16|
|宽核奇次竖直模 $\sin(\pi z)$|1e-12|1|256 → 256|0|2.849e-13 / 2.849e-13|1.31e-16 / 1.46e-13|
|二维非均匀局部斑（细化+粗化）|1e-10|1|346 → 550|0|—（无有限项闭式解）|6.39e-15 / 4.36e-12|

注 1（误差与残差的采样网格）：表 4.1 前 4 行（`跨接缝链`，由 `adaptive_accept.py:107-141` 生成）在输出叶盒的 $8\times 8$ Chebyshev 节点上取最大误差，在 $257\times 259$ 均匀网格上统计壁温与周期缝残差；因此第 1 步节点误差为 `2.0e-12`，而含盒边界的周期缝残差达 `1.58e-11`，反映盒边界插值误差约为内部节点的数倍。第 5–11 行（及表 6.1，由 `adaptive_test.py:107-122` 的 `sample()` 生成）则直接插值到 $257\times 259$ 与 $513\times 515$ 两套含盒边界的均匀网格（`wall` 另含近壁加密线）上取最大绝对误差，并在 $513\times 515$ 网格上统计壁温与接缝残差。

注 2（初值分辨率的影响）：波包 L4 的网格采样最大误差 `2.754e-10` 约为请求容差 $\varepsilon=10^{-12}$ 的 275 倍。该算例输入为 256 叶的 L4 均匀粗树，误差主要来自初值在粗输入网格上的多项式插值余项；归档未单独分离初值插值误差。

![图 4.1：精度、固壁零温条件与跨周期缝连续性验证。](../../../assets/moi-fgt-operator/figures/fig_correctness_bc.png)

从表 4.1 与图 4.1 可以看到三点结果：

1. **裁剪前后节点温度逐位一致**：全部算例中，`MOI_CLIP` 与 `MOI_FULL` 输出的物理四叉树完全相同，叶盒 64 个 Chebyshev 节点温度的最大绝对差恒为 **`0`**。开启 `MOI_DECISIONS=1` 逐盒核对扩展树的细化与粗化指标，镜像盒与物理原像的尾指标差恒为 **`0.0`（0 ULP）**。在紧贴分裂阈值的临界算例（`eps=1.54e-11`）中，最接近阈值的物理盒 `(4, 9, 9)` 指标比值为 `0.991712`，两路做出完全一致的分裂决策。在 `packet L6`（输入 `4096` 叶）中，修复后的 Step 9 将 $x=0.875$ 附近的低幅平坦区合并为 L5 叶盒，输出减至 `3760` 叶，稠密网格采样最大误差为 `3.881e-13`。
2. **固壁零温条件与周期接缝连续性**：如图 4.1(b)–(c) 所示，抛物初值 $u_0=z(1-z)$ 若直接输入单胞双周期 FGT，上下固壁会残留 `0.024` 的非零温度；改用 `MOI_CLIP` 后，$z=0,1$ 处的壁温残差降至 `5.500e-12`，近壁边界层加密采样最大误差为 `5.421e-12`。表 4.1 全部算例的周期接缝残差不超过 `1.58e-11`。
3. **单次调用同时完成局部加密、平坦区粗化与 2:1 平衡**：图 4.2 给出二维非均匀初值在不同扩散尺度 $h=ds$ 下单次调用 `MOI_CLIP` 生成的物理网格。三个快照均从同一棵 346 叶初始树（最深 L5）独立传播：短时 $h=2\times 10^{-5}$ 将右上高斯热斑加密至 L6，同时粗化左下平坦 L5 区，输出 550 叶；中等步长输出 484 叶（含 184 片 L6 叶）；较长步长下全场趋于平缓，叶数净减至 238 叶。

![图 4.2：二维非均匀初值随扩散尺度 $h=ds$ 的自适应加密与粗化网格演化。](../../../assets/moi-fgt-operator/figures/fig_adaptive_meshes.png)

## 5. 实验结果 II：调用次数、单胞 FGT 时间倍数与操作数分解 {#zh-sec-5}

计时实验在单线程（`OMP_NUM_THREADS=1`）下进行，按四批对称轮换顺序交替运行 `MOI_FULL`、`UNIT_PERIODIC` 与 `MOI_CLIP`，每批先预热 1 次，再连续计时 3–6 次。表 5.1 中的毫秒数取各批均值的中位数，“单胞倍数”和“节省”列取同批配对比值的中位数，因此直接用表中两列毫秒数相除会与配对倍数相差约 1%–2%。表 6.1 的倍数则直接由两列耗时相除得到。

同一算例配置（`packet L5`，$\varepsilon=10^{-12}$，$h=5\times10^{-5}$）在表 5.1 与表 6.1 中的单胞周期基准分别为 `57.73 ms` 与 `63.44 ms`，相差约 10%，对应的 `MOI_CLIP` 倍数也随之变化，反映了不同批次间的运行波动。此外，MOI 封装层启用了 `-fcheck=bounds`（`build.py:52-53`），计时结果包含数组越界检查开销；底层 vendor F77 代码未开启运行时检查。

### 5.1 相对 $1\times 1$ 单位周期胞 FGT 的耗时倍数 {#zh-sec-5-1}

**表 5.1** 四类计算分支下 `MOI_FULL` 与 `MOI_CLIP` 相对 $1\times 1$ 单位周期胞 FGT 的墙钟倍数。

|计算分支与规模|每步 FGT calls|单胞周期 FGT 基准 (ms)|未裁剪 MOI Full (ms / 单胞倍数)|目标裁剪 MOI Clip (ms / 单胞倍数 [范围])|Clip 较 Full 节省|
|---|---:|---:|---:|---:|---:|
|纯近场 + 自适应加密（L4，$h=5\times 10^{-6}$）|1|6.96|21.30（**3.07×**）|13.13（**1.86×** [1.82×, 1.93×]）|39.0%|
|多级平面波下行（L5，$h=5\times 10^{-5}$）|1|57.73|225.82（**3.91×**）|148.72（**2.57×** [2.44×, 2.65×]）|34.4%|
|最深层平面波平移（L6，$h=5\times 10^{-6}$）|1|179.86|724.92（**4.01×**）|463.64（**2.58×** [2.54×, 2.62×]）|36.2%|
|宽核根盒 Fourier（L5，$h=0.02$）|1|4.70|34.24（**7.33×**）|23.88（**5.11×** [4.69×, 5.23×]）|29.7%|
|二维非均匀（混合+细化/粗化，无共同单胞基准）|1|—|60.86|42.84|**30.5%**|

![图 5.1：单胞 FGT 墙钟时间倍数与内核各阶段目标操作数裁剪比例。](../../../assets/moi-fgt-operator/figures/fig_fgt_cost_multiples.png)

### 5.2 各阶段操作计数与耗时分析 {#zh-sec-5-2}

**表 5.2** 内核源端与目标端各阶段操作次数对比（`MOI_FULL` vs `MOI_CLIP`）。

|算例|延拓源叶数|源端（两路相同）：PW 形成 / 向上合并|近场直接积分（初始 / 细化新增）：full → clip|远场目标端（M2L 平移 / 下行 / 叶求值）：full → clip|
|---|---:|---:|---|---|
|波包 L4（纯近场+细化）|1024|0 / 0|9216 / 36864 → 2304 / 9216|0 / 0 / 0 → 0 / 0 / 0|
|波包 L5（多级平面波）|4096|4096 / 5120|0 / 0 → 0 / 0|2048 / 5120 / 4096 → 512 / 1280 / 1024|
|波包 L6（最深层平面波+平坦区粗化）|16384|16384 / 16384|0 / 0 → 0 / 0|32768 / 16384 / 16384 → 8192 / 4096 / 4096|
|波包 L5（宽核根 Fourier）|4096|4096 / 5460|0 / 0 → 0 / 0|0 / 5460 / 4096 → 0 / 1365 / 1024|
|二维非均匀（PW+近场混合，细化+粗化）|1384|1128 / 1024|2792 / 19104 → 698 / 4776|2328 / 1024 / 1128 → 582 / 256 / 282|

表 5.2 与图 5.1 反映出以下两点：

**1. 目标端操作精确减为 1/4**。所有算例均只调用 1 次 FGT。四象限源端的操作次数与未裁剪路径相同；五类目标端阶段凡在 `MOI_FULL` 中计数非零，`MOI_CLIP` 的执行次数均精确降为 `MOI_FULL` 的 **1/4**（图 5.1(b) 展示同时包含近场与平面波操作的二维非均匀算例）。

**2. 常规分支与宽核根 Fourier 分支的耗时差异**：

- **常规近场与自由空间平面波分支**：当单胞与超胞处于同类常规分支时（同为纯近场，或同为多级自由空间平面波；过渡区两侧可能落入不同分支，例如 $\varepsilon=10^{-12}$、$\delta=0.004$ 时截断距离约 $0.332$，单胞已进入根 Fourier，超胞仍在第 2 层平面波），超胞 $[0,2)^2$ 第 $\ell+1$ 层叶盒与单胞 $[0,1)^2$ 第 $\ell$ 层叶盒具有相同的物理边长与相同的平面波阶数 `npw`。记单胞 FGT 中源端形成、向上合并与未裁剪开销的占比为 $\alpha$，按盒数粗略估计有

    $$
    \frac{T_{\text{full}}}{T_{\text{unit}}} \approx 4, \qquad \frac{T_{\text{clip}}}{T_{\text{unit}}} \approx 1 + 3\alpha.
    $$

    实测 `MOI_CLIP` 在近场主导的 L4 算例上为 **1.86×**，在多级平面波 L5/L6 算例上为 **2.57–2.58×**。这里的 $\alpha$ 除源端计算与预计算外，还包含超胞四象限上未裁剪的 Step 8–10（细化、粗化、2:1 平衡）及物理子树抽取；归档未做分阶段计时，尚不能拆分各项占比。

- **宽核根盒 Fourier 分支（`npwlevel = 0`）**：超胞边长由 $L_0 = 1$ 增至 $L_0 = 2$，使 Fourier 波数步长减半，解析同一高斯核谱宽所需的一维模式数 `npw` 近似翻倍。利用实数场的共轭对称性，二维半谱展开项数为

    $$
    \Delta k = \frac{2\pi}{L_0}, \qquad n_{\text{exp}} = \mathrm{npw}\cdot\left\lfloor\frac{\mathrm{npw}+1}{2}\right\rfloor = \begin{cases} \mathrm{npw}^2 / 2, & \mathrm{npw}\text{ 为偶数}, \\[4pt] \mathrm{npw}(\mathrm{npw}+1)/2, & \mathrm{npw}\text{ 为奇数（根 Fourier）}, \end{cases}
    $$

    模式数翻倍使二维展开项数 $n_{\text{exp}}$ 约增至 4 倍。同时，每个叶盒上可分离张量积变换（`poly→pw` 与 `pw→pot`）的运算量为

    $$
    \mathcal{C}_{\text{trans}}(K, \mathrm{npw}) = O\!\left(K^2\,\mathrm{npw} + K\,\mathrm{npw}^2\right),
    $$

    `npw` 翻倍使其中一次项翻倍、二次项增至 4 倍，叠加在 4 倍源叶数之上。表 5.1 实测整步配对中位倍数为 `MOI_FULL` **7.33×**、`MOI_CLIP` **5.11×**。

## 6. 实验结果 III：容差扫描与平滑区自动粗化（$\varepsilon = 10^{-3} \sim 10^{-12}$） {#zh-sec-6}

在均匀网格波包算例（`packet L5`，输入 `1024` 物理叶，$h=5\times 10^{-5}$）上扫描四档请求容差 $\varepsilon$：

**表 6.1** 四档请求容差 $\varepsilon \in [10^{-12}, 10^{-3}]$ 下的谱阶数、自动粗化输出叶数与单胞耗时倍数。

|请求容差 $\varepsilon$|平面波数 `npw`|输出物理叶（修复前 → 修复后）|full/clip 节点最大差|实际误差 $E_{\text{clip}}$|单胞 FGT (ms)|MOI Full (ms / 倍数)|MOI Clip (ms / 倍数)|
|---:|---:|---:|---:|---:|---:|---:|---:|
|`1e-03`|20|1024 → **16**|0|8.406e-05|8.42|31.35（3.72×）|22.89（**2.72×**）|
|`1e-06`|30|1024 → **52**|0|2.889e-06|12.91|48.57（3.76×）|33.89（**2.63×**）|
|`1e-09`|66|1024 → **568**|0|3.717e-10|43.99|169.52（3.85×）|122.64（**2.79×**）|
|`1e-12`|78|1024 → **1024**|0|1.746e-12|63.44|234.98（3.70×）|147.50（**2.32×**）|

去掉 Step 9 的粗化门控后，网格叶数与平面波阶数 `npw` 均随容差放宽而同步缩减：当 $\varepsilon=10^{-3}$ 与 $10^{-6}$ 时，全树无需细化（`nnewboxes = 0`），内核直接将输入的 `1024` 片 L5 叶盒合并至 **`16` 叶**（压缩 **64 倍**）与 **`52` 叶**（压缩 **19.7 倍**）；在 $\varepsilon=10^{-9}$ 下将低幅平坦区合并为 **`568` 叶**；在 $\varepsilon=10^{-12}$ 下保留 `1024` 叶。四档容差下 `MOI_CLIP` 与 `MOI_FULL` 的节点差均为 `0`。

四档容差对应的稠密网格采样最大绝对误差（`sample()` 在 $257\times 259$ 与 $513\times 515$ 网格上取最大值）依次为 `8.41e-05`、`2.89e-06`、`3.72e-10`、`1.75e-12`，与各自 $\varepsilon$ 的比值为 0.08、2.89、0.37、1.75，其中 $\varepsilon=10^{-6}$ 和 $10^{-12}$ 两档的绝对采样误差略高于 $\varepsilon$。如第 2.3 节所述，$\varepsilon$ 控制的是相对 $L^2$ 谱尾指标而非绝对逐点误差；换算相对误差需要输出场的范数，当前归档未存该值。若要给出严格的逐点误差上界，还需分别估计初值插值、核截断与粗化投影三项误差。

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

修复前的退化现象可直接复现：取中心 $(0.37,0.42)$、宽度参数 $s_0=5\times 10^{-4}$ 的高斯热羽流，初始网格含 `2530` 片物理叶（最深 L7），在 $\varepsilon=10^{-8}$ 下连续推进 10 步至 $t=3.95\times 10^{-2}$。修复前全部 10 步 `nnewboxes = 0, ndelboxes = 0`，物理叶数始终停在 **`2530` 叶（L7）**，10 步累计耗时 `1973.75 ms`（第 10 步仍需 `90.42 ms`）；表 6.1 的容差扫描在 $\varepsilon=10^{-3},10^{-6},10^{-9}$ 下输出叶数也全部停在 `1024`。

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

    对每个固定模态 $(k,m)$，指数因子 $e^{-\lambda_{k,m}dt}$ 随时间 $t$ 单调递减；在 $\lambda > K/(2dt)$ 的高波数区，$\lambda^{K/2}e^{-\lambda dt}$ 同样随 $\lambda$ 单调递减。需注意该上界刻画的是全场高频分量的整体衰减，单个叶盒的离散尾指标在网格重排或模态局部相消时仍可能小幅回升（例如表 7.1 第 8 步叶数由 145 微增至 148）。

!!! theorem "命题 7.2（条件命题：粗化判据的尺度关系与单层合并的条件 $L^2(D)$ 误差界）"
    设超胞 $\tilde D=[0,2)^2$ 上第 $\tilde\ell \ge 1$ 层盒 $P$ 的边长为 $w_{\tilde\ell} = 2^{1-\tilde\ell} \le 1$，记盒内正交多项式展开的高阶尾下标集为

    $$
    \mathcal{T} = \Big\{(k_x,k_z)\in\{0,\dots,K-1\}^2 : (k_x+1)^2+(k_z+1)^2 \ge K^2\Big\}, \qquad M_{\mathcal{T}} = \lvert\mathcal{T}\rvert = 23, \qquad r_{\text{sum}} = \sqrt{M_{\mathcal{T}}} = \sqrt{23}.
    $$

    Step 8 细化指标（$\eta=1$）与 Step 9 粗化指标（$\eta=0$）分别定义为

    $$
    E_P^{\text{refine}}(\tilde c^{(P)}) = \frac{1}{r_{\text{sum}}}\left(\frac{w_{\tilde\ell}}{2}\right)\left(\sum_{(k_x,k_z)\in\mathcal{T}} \lvert\tilde c_{k_x,k_z}^{(P)}\rvert^2\right)^{1/2}, \qquad E_P^{\text{coarsen}}(\tilde c^{(P)}) = \frac{1}{r_{\text{sum}}}\left(\sum_{(k_x,k_z)\in\mathcal{T}} \lvert\tilde c_{k_x,k_z}^{(P)}\rvert^2\right)^{1/2}.
    $$

    两指标共用理想阈值 $\tau = \frac{1}{2}\varepsilon\lVert\Phi\rVert_{L^2(\tilde D)}$（代码用叶节点求积近似该范数）。无条件执行 Step 9 时具有以下三条性质，其中第 2 条依赖未经证明的假设：

    1. **同组系数的层尺度迟滞**：对 $P$ 上任意给定的系数 $\tilde c^{(P)}$ 及 $\tilde\ell \ge 1$，

        $$
        E_P^{\text{refine}}(\tilde c^{(P)}) = 2^{-\tilde\ell}\,E_P^{\text{coarsen}}(\tilde c^{(P)}) \le \frac{1}{2}\,E_P^{\text{coarsen}}(\tilde c^{(P)}).
        $$

        因此合并后父盒上的细化指标至多为 $2^{-\tilde\ell}\tau$（注：Step 8 直接求值系数 $\tilde c^{(P,\text{eval})}$ 与 Step 9 四子盒插值合成系数 $\tilde c^{(P,\text{c2p})}$ 并不相同，若要严格排除“刚分裂又合并”，还需估计这两组系数的尾指标之差）。

    2. **单层粗化的条件误差界**：设 $\mathcal C$ 为一轮粗化中互不重叠的合并父盒集合，每盒满足 $E_P^{\text{coarsen}} \le \tau$。**假设**每个父盒的实际合并误差满足

        $$
        \lVert\Phi_{\text{coarse}} - \Phi_{\text{fine}}\rVert_{L^2(P)} \le \widetilde C_K\,\lvert P\rvert^{1/2}\,r_{\text{sum}}\,E_P^{\text{coarsen}},
        $$

        且四个象限的合并拓扑对称、各象限合并误差的 $L^2$ 范数相等，则该轮粗化引入的物理域误差满足

        $$
        \lVert u_{\text{coarsen}} - u_{\text{fine}}\rVert_{L^2(D)} = \frac{1}{2}\,\frac{\lVert \Phi_{\text{coarsen}} - \Phi_{\text{fine}}\rVert_{L^2(\tilde D)}}{\pi\delta} \le \widetilde C_K r_{\text{sum}}\,\varepsilon\,\lVert u\rVert_{L^2(D)}.
        $$

    3. **镜像象限 `0 ULP` 决策一致**：对成功找到同层物理原像 $P^{(0)}$ 并按奇偶复制系数的镜像父盒 $P^{(q)}$（$q\in\{1,2,3\}$），有 $\tilde c_{k_x,k_z}^{(P^{(q)})} = \pm c_{k_x,k_z}^{(P^{(0)})}$，每个分量的绝对值 IEEE-754 按位相等，按相同顺序求和后 $E_{P^{(q)}}^{\text{coarsen}} \equiv E_{P^{(0)}}^{\text{coarsen}}$，四象限合并决策一致（查找失败走子盒重算回退分支时，不适用此性质）。

!!! remark "说明"
    第 2 条中的常数 $\widetilde C_K$ 将父盒尾指标与四子盒合并投影差联系起来，本文未给出证明或数值计算（对 $8\times 8$ Chebyshev 子父映射可数值算出其算子范数）。此外，本命题仅讨论粗化；细化指标逐盒控制 $L^2(B)$ 尾范数，全树仅能推出 $\sqrt{N_{\text{leaf}}}\,\tau$ 量级，且预测波数后允许 $E \le 1024\tau$ 停分（第 2.3 节），故上式不构成总输出误差界。

???+ proof "证明"

    - **性质 (1)**：由 $\tilde\ell \ge 1$ 可得盒半宽 $w_{\tilde\ell}/2 = 2^{-\tilde\ell} \le 1/2$，直接代入两指标定义即得。
    - **性质 (2)**：延拓场在四个象限上与物理场逐点等幅，故 $\lVert\tilde u\rVert_{L^2(\tilde D)} = 2\lVert u\rVert_{L^2(D)}$，乘以 $\pi\delta$ 得 $\lVert\Phi\rVert_{L^2(\tilde D)} = 2\pi\delta\lVert u\rVert_{L^2(D)}$。合并父盒 $P\in\mathcal{C}$ 互不重叠，按盒平方求和有

        $$
        \lVert \Phi_{\text{coarsen}} - \Phi_{\text{fine}}\rVert_{L^2(\tilde D)}^2 = \sum_{P\in\mathcal{C}} \lVert \Pi_P\Phi_{\text{fine}} - \Phi_{\text{fine}}\rVert_{L^2(P)}^2 \le \widetilde C_K^2 r_{\text{sum}}^2 \tau^2 \sum_{P\in\mathcal{C}} \lvert P\rvert \le 4\,\widetilde C_K^2 r_{\text{sum}}^2 \tau^2.
        $$

        两边开方，代入 $\tau = \pi\delta\varepsilon\lVert u\rVert_{L^2(D)}$ 并除以 $2\pi\delta$，即得单层合并的条件误差界；多轮级联合并按三角不等式逐层累加。此后 Step 10 对 2:1 平衡补分裂叶盒做同次多项式延拓 $\mathcal{P}_{P\to C}\Pi_P = \Pi_P$，精确算术下不改变分片多项式场（浮点求值仅有舍入误差）。

    - **性质 (3)**：IEEE-754 双精度取负只改第 63 位符号位，指数与 52 位尾数不变，按相同顺序累加平方和的结果逐位相同。

#### (3) 修复方案 {#zh-sub-19-3}

针对上述四处问题做了如下修改：

- 删除 `boxfgt_target.f` 与 `boxfgt.f` 中跳过 Step 9 的两条 `nnewboxes` 判断，只要存在可合并层（超胞 $\tilde L \ge 2$，单胞 $\tilde L \ge 1$）就执行自底向上粗化；
- 在 `vol_tree_coarsen` 中设置 `minclev = merge(1, 0, boxsize(0) > 1.5d0)`，防止超胞四象限根盒合并回第 0 层；
- Step 10 改为仅在 `(nnewboxes > 0 .or. ndelboxes > 0) .and. nlevels >= 2` 时调用，并在 `tree_vol_coeffs_nd.f` 的 `vol_tree_refine_boxes_flag(_interp)` 入口加上 `if (nbloc <= 0) return`。

---

**Algorithm 7.1** 两相奇偶同步粗化与按需 2:1 平衡（修复后 Steps 9–10）

---

&emsp;**procedure** $\mathrm{MOI\_COARSEN\_AND\_REBALANCE}(\tilde T,\, \Phi,\, \tilde c,\, \tau,\, N_{\text{new}})$  
&emsp;&emsp;$\triangleright$ **Input**: 经 Step 8 细化后的扩展树 $\tilde T$（最深层 $\tilde L$，根边长 $L_0$），叶势与系数 $(\Phi,\tilde c)$，阈值 $\tau$  
&emsp;&emsp;$\triangleright$ **Output**: 完成级联粗化与周期 2:1 平衡的扩展树 $\tilde T$，删除盒计数 $N_{\text{del}}$  
&emsp;&emsp;$\triangleright$ **Step 1** 自底向上两遍扫描可合并父盒  
&emsp;&emsp;置 $\tilde\ell_{\min} \leftarrow 1$（当 $L_0 > 1.5$）或 $0$（单胞树），$N_{\text{del}} \leftarrow 0$  
&emsp;&emsp;**for** $\tilde\ell = \tilde L - 1$ **downto** $\tilde\ell_{\min}$ **do**  
&emsp;&emsp;&emsp;**for** $\text{phase} = 1, 2$ **do**  
&emsp;&emsp;&emsp;&emsp;**for** 第 $\tilde\ell$ 层满足 $(\chi(P)=1 \Leftrightarrow \text{phase}=1)$ 且四个子盒均为叶盒的父盒 $P$ **do**  
&emsp;&emsp;&emsp;&emsp;&emsp;**if** $\text{phase} = 1$ **then**  
&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;由四子叶插值合成 $\Phi|_P$，作正交多项式变换得 $\tilde c|_P$  
&emsp;&emsp;&emsp;&emsp;&emsp;**else**  
&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;调用 $\mathrm{MOI\_IMAGE\_LEAF}$ 查找同层物理原像并按奇偶复制 $(\Phi|_P,\, \tilde c|_P)$  
&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;**if** 原像未命中 **then** 回退为由 $P$ 的四子叶插值并作正交变换 **end if**  
&emsp;&emsp;&emsp;&emsp;&emsp;**end if**  
&emsp;&emsp;&emsp;&emsp;&emsp;计算粗化指标 $E_P^{\text{coarsen}}$  
&emsp;&emsp;&emsp;&emsp;&emsp;**if** $E_P^{\text{coarsen}} \le \tau$ **then**  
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

|扩散步 $n$|累计时间 $t_n$|修复前物理叶 (最深层)|修复后物理叶 (最深层)|本步扩展盒：新增 / 粗化删除|节点处对解析解的最大误差|Full/Clip 最大差|单步耗时：修复前 → 修复后 (加速比)|
|---:|---:|---:|---:|---:|---:|---:|---:|
|1|0.00020|2530 (L7)|**430** (L6)|0 / 11440|1.216e-08|0.0e+00|192.01 → **169.40** (**1.1×**)|
|2|0.00050|2530 (L7)|**412** (L6)|0 / 272|3.945e-09|0.0e+00|267.66 → **58.58** (**4.6×**)|
|3|0.00100|2530 (L7)|**355** (L6)|0 / 400|6.525e-10|0.0e+00|215.59 → **50.39** (**4.3×**)|
|4|0.00180|2530 (L7)|**259** (L5)|48 / 608|5.383e-09|0.0e+00|171.71 → **56.06** (**3.1×**)|
|5|0.00300|2530 (L7)|**259** (L5)|32 / 32|1.403e-10|0.0e+00|264.47 → **33.68** (**7.9×**)|
|6|0.00500|2530 (L7)|**229** (L5)|0 / 160|9.994e-11|0.0e+00|230.11 → **24.13** (**9.5×**)|
|7|0.00850|2530 (L7)|**145** (L4)|0 / 448|5.878e-11|0.0e+00|269.86 → **25.95** (**10.4×**)|
|8|0.01450|2530 (L7)|**148** (L4)|16 / 0|3.415e-11|0.0e+00|160.52 → **11.94** (**13.4×**)|
|9|0.02450|2530 (L7)|**64** (L3)|0 / 448|2.106e-11|0.0e+00|111.41 → **8.39** (**13.3×**)|
|10|0.03950|2530 (L7)|**64** (L3)|0 / 0|1.345e-11|0.0e+00|90.42 → **2.08** (**43.4×**)|

![图 7.1：修复前后纯耗散多步自动粗化轨迹与容差扫描对比。](../../../assets/moi-fgt-operator/figures/fig_audit_coarsening.png)

**网格粗化轨迹**：如表 7.1 与图 7.1(a)–(b) 所示，修复后从 `2530` 叶（L7）出发，随热羽流扩散展宽，物理叶数沿 `2530 → 430 → 412 → 355 → 259 → 259 → 229 → 145 → 148 → 64 → 64` 逐步缩减（第 4、5、8 步出现的 `新增 = 48, 32, 16` 为扩展树新增盒数，归档未记录其空间位置；再推进 $t+=0.5,\;\varepsilon=10^{-3}$ 则合并为 **1 片物理根叶**，不会越界并入超胞根盒）。表中“新增 / 粗化删除”仅统计 Step 8 与 Step 9，未计入 Step 10 为恢复 2:1 平衡而补分裂的叶盒，因此前几步的净叶数变化小于粗化删除折算值：例如第 1 步粗化删去 `11440` 个扩展盒（折合每象限减少 2145 叶），加上平衡补分裂后实际净减 2100 叶。

**耗时与精度**：配合第 7.2 节延迟构建局部积分表的优化，第 1 步虽单次删去 `11440` 个扩展盒并重排树索引，耗时仍由 `192.01 ms` 降至 `169.40 ms`（`1.13×`）。10 步累计耗时由 `1973.75 ms` 降至 **`440.61 ms`（下降 77.7%，比值 `4.48×`）**，第 10 步耗时由 `90.42 ms` 降至 **`2.08 ms`（`43.4×`）**。全程 `MOI_FULL` 与 `MOI_CLIP` 节点差恒为 `0.0`，叶节点误差介于 $1.22\times 10^{-8}$（第 1 步，略高于 $\varepsilon=10^{-8}$）与 $1.35\times 10^{-11}$ 之间。

**耗时对比的局限**：表中“修复前”耗时取自历史记录 `PREFIX_BASELINE`，并非与当前代码同批配对运行；修复前网格恒为 2530 叶，单步耗时却在 90–270 ms 之间大幅波动；同时，“修复后”还叠加了第 7.2 节延迟建表优化的收益。因此表中的加速比只能反映量级变化，若要拆开两项修复各自的贡献，需在同一构建上做 2×2 对照计时。

### 7.2 问题二：多波细化层计数错误、零预留层漏检与单胞根叶边界 {#zh-sec-7-2}

#### (1) 问题原因 {#zh-sub-22-1}

1. **`UNIT_PERIODIC` 单根叶被误拦**（`src/moi_adaptive.f90:107`）：对 `UNIT_PERIODIC` 输入单根叶树（`nlp = 0`）且 `extra_levels = 0` 时，`last = 0` 被原本针对 MOI 超胞的检查 `if (last < 1) return` 拦截，即便输入常数场 $v\equiv 1$ 也返回 `status = 2`（`ADAPTIVE_CAPACITY`）。
2. **`extra_levels = 0, clamp_level = .false.` 跳过顶层误差检查**（`boxfgt_target.f:1391`）：Step 8 初检循环原只遍历 `ilev = 0..nlevels-1`。当 `extra_levels = 0` 时，最深输入叶盒恰好位于 `ilev = nlevels`，误差检查被全部跳过；在 L2 粗网格上对高频波 $\cos(12\pi x)\sin(9\pi z)$ 请求 $\varepsilon=10^{-12}$ 仍返回 `status = 0`，节点最大误差达 `6.607e-03`。
3. **多波细化层计数每次加 2 与局部表阶数固定**（`boxfgt_target.f:1478, 1502, 705`）：原代码在父盒分裂时先令 `irefinelev(ibox) += 1`，紧接着又赋 `irefinelev(jbox) = irefinelev(ibox) + 1`，导致每细化 1 层计数增加 **2**（`0 → 2 → 4 → 6`）；叠加 `k .gt. imaxrefinelev(kdad)` 的差一偏置以及写死的局部表阶数 `mrefinelev = 3`，单步跨 4 波细化测试提前停在 L5 或发生偏移截断，误差达 `3.146e-01`。

#### (2) 数学分析 {#zh-sub-23-2}

!!! theorem "命题 7.3（细化波数估计与近场局部积分表的二进偏移索引）"

    1. 对光滑已解析场，尾下标集 $\mathcal{T}$ 中的最低总次数为 $7$，盒半宽因子再贡献 $1$ 阶。按每细化一层尾指标约衰减 $2^{-8}$ 估算，内核预测所需细化波数为

        $$
        M(B_0) = \left\lceil \frac{\log_2(E_{B_0}^{\text{refine}} / \tau)}{K} \right\rceil.
        $$

        实际停分同时看子盒实测指标：达到 $M(B_0)$ 波后，仅当子盒指标仍超过 $4\cdot 2^K\tau$ 且未触及层数与盒数上限时才继续分裂。

    2. 在近场 `list1` 直接积分中，设源叶 $B_s$ 边长为 $w_s = 2^{1-\tilde\ell_s}$，第 $k$ 代目标子盒 $B_t$ 边长为 $w_t = 2^{-r} w_s$。由输入树 2:1 平衡知初始层差 $\le 1$，经 $m_{\max}$ 波细化后跨层差满足 $-1 \le r \le m_{\max}+1$。由 $c_s = (i_s - \tfrac{1}{2})w_s$ 与 $c_t = (i_t - \tfrac{1}{2})2^{-r}w_s$，一维无量纲中心偏移满足

        $$
        \frac{c_t - c_s}{w_s} = \frac{(2i_t - 1) - 2^r(2i_s - 1)}{2^{r+1}} \in 2^{-(m_{\max}+2)}\mathbb{Z}.
        $$

        代码取步长与一维查表半宽分别为

        $$
        b_s = \frac{w_s}{2^{m_{\text{tab}}+2}}, \qquad N_{\text{tab}} = 2^{m_{\text{tab}}+1}(m_{\text{tab}}+3).
        $$

        当 $m_{\text{tab}}\ge m_{\max}$ 时，周期折回后的中心差除以 $b_s$ 在二进几何下必为整数。按近邻盒最大中心距 $1.5w_s$ 推算，索引上界只需 $6\cdot 2^{m_{\text{tab}}}$；上游公式中多出的 $(m_{\text{tab}}+3)/3$ 余量本文未作推导。

#### (3) 修复方案 {#zh-sub-24-3}

- **补齐单胞单根叶支持**：将 `moi_adaptive.f90`（`moi_native.f90` 直接委托至该模块）中的层数下界改为 `last < merge(0, 1, dp)`，并在 `bfgt_local.f` 中新增 `gnd_pghloc_per0` 处理单根叶周期镜像近场积分。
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
&emsp;&emsp;**if** $\neg\text{clamp}$ **and** 第 $\tilde L$ 层存在叶盒 $E_B^{\text{refine}} > \tau$ **then**  
&emsp;&emsp;&emsp;**return** $\mathrm{CAPACITY}$  
&emsp;&emsp;**end if**  
&emsp;&emsp;对 $\tilde\ell < \tilde L$ 内满足 $E_{B_0}^{\text{refine}} > \tau$ 的叶盒置 $\mathrm{refine}(B_0) \leftarrow 1$  
&emsp;&emsp;按 $M(B_0) \leftarrow \lceil\log_2(E_{B_0}^{\text{refine}}/\tau)/K\rceil$ 记录预测波数，并统计最浅待细化层 $\tilde\ell_{\min,\text{ref}}$  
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
&emsp;&emsp;&emsp;计算 $(\Phi|_{C_j},\, \tilde c|_{C_j})$ 与细化指标 $E_{C_j}^{\text{refine}}$，跨波中间盒按需存入动态池 `pwref`  
&emsp;&emsp;&emsp;**for** $j = 1, 4$ **with** $E_{C_j}^{\text{refine}} > \tau$ **do**  
&emsp;&emsp;&emsp;&emsp;$\mathrm{refine}(C_j) \leftarrow 1$  
&emsp;&emsp;&emsp;&emsp;**if** $k \ge M(B_0)$ **and** $E_{C_j}^{\text{refine}} \le 4\cdot 2^K \tau$ **then**  
&emsp;&emsp;&emsp;&emsp;&emsp;$\mathrm{refine}(C_j) \leftarrow 0$  
&emsp;&emsp;&emsp;&emsp;**else if** $k \ge m_{\text{tab}}$ **then**  
&emsp;&emsp;&emsp;&emsp;&emsp;**if** $\neg\text{clamp}$ **then** **return** $\mathrm{CAPACITY}$ **else** $\mathrm{refine}(C_j) \leftarrow 0$ **end if**  
&emsp;&emsp;&emsp;&emsp;**else if** $\text{clamp}$ **and** $\text{level}(C_j) \ge \tilde L$ **then**  
&emsp;&emsp;&emsp;&emsp;&emsp;$\mathrm{refine}(C_j) \leftarrow 0$  
&emsp;&emsp;&emsp;&emsp;**end if**  
&emsp;&emsp;&emsp;**end for**  
&emsp;&emsp;**end for**  
&emsp;&emsp;**return** $\mathrm{OK}$  
&emsp;**end procedure**

---

#### (4) 修复前后对比 {#zh-sub-25-4}

**表 7.2** 边界与容量异常测试、零预留层返回码及单步跨 4–5 波细化结果。

|边界与容量测试算例|修复前状态 / 输出层 / 误差|修复后状态 / 输出层 / 误差|Full / Clip 节点差|测试结果|
|---|---|---|---|---|
|`UNIT_PERIODIC` 单根叶（`nlp=0, extra_levels=0`）|`status=2`（误拒）|`status=0`，误差 `3.977e-05`|—|支持根叶演进与 L1→L0 粗化|
|未解析高频波（`extra_levels=0, clamp=.false.`）|`status=0`，漏检误差 `6.607e-03`|`status=2`（返回容量不足）|`0.0`（开启 `clamp` 时）|消除顶层漏检|
|单次调用跨 4 波细化（`L1/L2 → L6`, $\varepsilon=10^{-12}$）|停在 L5，误差 `3.146e-01`|直达 **L6**，误差 **`1.286e-10`**|`0.0`（节点最大绝对差）|单次调用完成 4 波加密；误差为 $\varepsilon$ 的约 129 倍|
|单次调用跨 5 波细化（`L1/L2 → L7`, $\varepsilon=10^{-14}$）|旧版五波结果未归档|直达 **L7**，误差 **`5.079e-13`**|`0.0`（节点最大绝对差）|单次调用完成 5 波加密；误差为 $\varepsilon$ 的约 51 倍|
|多尺度树动态平面波池（`L2 壁，输入核心已达 L7`, `max_boxes=262144`）|预分配数十 GB 内存或 `m_tab` 溢出|直达 **L7**，误差 **`1.499e-14`**|`0.0`（节点最大绝对差）|紧凑池 `pwref` + 按需跨层表|
|宽核根 Fourier 偏心贴缝平衡（`npwlevel=0`, $x=1^-$ 细 / $x=0^+$ 粗）|`iperiod=0` 致跨外边界周期 2:1 失衡|`status=0`，输出 **1870** 平衡叶|`0.0`（节点最大绝对差）|Step 10 `iperiod0` 保周期平衡|
|未钳制波数触顶同步顶层（`L2, extra=3, clamp=.false.`）|`jlev==nlevels` 吞掉未收敛状态|`status=2`（返回 `CAPACITY`）|—|消除未钳制波数触顶漏检|

注：归档若缺少后三行字段，表中显示“缺失”。在钳制模式（`clamp_level=.true.`）下，细化在波数上限或顶层处停止（算法 7.2 内层循环的后两条判断），仍返回 `status=0`；此时输出叶盒的尾指标可能高于 $\tau$，调用方无法仅凭返回码区分是否发生截停。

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
|多周期点求值（旧版 $x=2.35$ 单点 / 新版 36 点最大值）|`1.098e+06`|**`9.732e-12`**|**`0.000e+00`**|
|跨 $x=0/1$ 接缝盒求值 `tree_eval_box(cx=0.01, w=0.05)`|`1.982e-06`|**`9.266e-12`**|—|

注：新版点求值在 9 个横坐标与 4 个纵坐标组成的 36 个测试点上取最大误差。旧版记录在 L4 网格上测得，新版回归测试在 L5 网格上运行，两列网格层数不同，此处仅用于确认盒外外推故障已消除；严格同配置对比需在新版上补跑 L4 查询。

### 7.4 问题四：根盒 Fourier 分支切换（`npwlevel = 1 -> 0`）与 Step 10 周期平衡修复 {#zh-sec-7-4}

#### (1) 缺陷定位与修复 {#zh-sub-32-1}

在 `boxfgt_target.f:180–192, 585–618`（及 `boxfgt.f`）中，周期超胞边长为 $L_0=2$，当树深 `nlevels >= 2` 时第 2 层子盒边长 $w_2 = 0.5$。记高斯截断距离 $d_{\text{cut}} = \sqrt{\delta\ln(1/\varepsilon)}$，当核宽超过临界值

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

在 `tests/adversarial_stress.f90` 中，取初值 $(\cos 6\pi x + 0.4\sin 4\pi x)\sin(\pi z)$（L5 均匀输入，扩展源叶位于 L6，预留 1 层细化后 `nlevels = 7`，容差 `eps = 1e-12`），在 $\delta = 4ds \in [4\times 10^{-7}, 1.0]$ 上横跨六个多数量级选取 8 档核宽，并在切换点 $\delta_c \approx 9.048\times 10^{-3}$ 两侧紧邻取 $\delta=9.00\times 10^{-3}$（`npwlev=2`）与 $\delta=9.08\times 10^{-3}$（`npwlev=0`）。当 `npwlev = 6` 时，源叶与同层近邻均无子盒，即便 `npw = 66` 也不形成平面波展开，只走近场直接积分；当 `npwlev = 3` 或 `2` 时，源叶全部位于截断层以下，近邻列表为空，全走多级平面波。

每档核宽同时检查三项指标：(i) `MOI_FULL` 与 `MOI_CLIP` 输出盒数一致，节点最大绝对差不超过 `1e-14`；(ii) 输出场的叶节点 Fejér 求积 $L^2$ 范数与节点最大值相对初值不增长（容许 $10^{-13}$ 舍入裕度）；(iii) 固壁温度残差与周期接缝处的函数值及一、二阶导数跃变 $j_0, j_1, j_2$。此外，在固定 L4、$d=0.5$、$s=0.0004$、`eps = 1e-10` 下先与 `moi_native` 对照一次，再连续调用 `MOI_CLIP` 80 次，检查是否存在状态残留或数值漂移。

#### (4) 测试结果 {#zh-sub-35-4}

**表 7.4** 八档核宽 $\delta \in [4\times 10^{-7}, 1.0]$ 下的节点最大误差、固壁残差与周期接缝导数跃变。

|参数空间区间与 $\delta = 4ds$|截断层 `npwlev`|平面波数 `npw`|输出物理叶|节点处对解析解的最大误差|固壁最大残差|跨缝跃变 $j_0$ / $j_1$ / $j_2$|
|---|---:|---:|---:|---:|---:|---:|
|极窄核纯近场（$\delta=4\times 10^{-7}$）|8|0|2824|1.015e-11|2.577e-17|5.55e-12 / 7.35e-08 / 1.89e-05|
|窄核纯近场（$\delta=2\times 10^{-5}$）|6|66|2824|2.800e-12|7.929e-17|1.02e-11 / 7.26e-08 / 5.63e-05|
|多级平面波（$\delta=8\times 10^{-4}$）|3|78|2812|1.614e-13|1.397e-15|9.82e-12 / 7.01e-08 / 5.34e-05|
|临界下侧多级平面波（$\delta=9.00\times 10^{-3} < \delta_c$）|2|54|2752|1.199e-13|3.176e-14|4.65e-12 / 3.48e-08 / 2.53e-05|
|临界上侧根 Fourier（$\delta=9.08\times 10^{-3} > \delta_c$）|0|73|2752|8.349e-14|2.122e-16|4.62e-12 / 3.46e-08 / 2.51e-05|
|中等根 Fourier（$\delta=3.60\times 10^{-2}$）|0|37|1732|8.715e-15|4.170e-17|1.30e-14 / 3.24e-09 / 7.17e-08|
|宽核根 Fourier（$\delta=2.00\times 10^{-1}$）|0|17|1024|1.377e-17|1.072e-17|2.64e-18 / 1.19e-15 / 7.33e-11|
|$O(1)$ 超宽核（$\delta=1.00$）|0|9|1024|5.262e-18|3.444e-18|1.38e-19 / 1.41e-18 / 1.36e-18|

![图 7.2：八档核宽的采样误差、固壁残差与周期缝处函数值和前两阶导数的采样跃变。](../../../assets/moi-fgt-operator/figures/fig_audit_regimes.png)

如表 7.4 与图 7.2 所示，从极窄核纯近场（$\delta=4\times 10^{-7}$）跨越切换点 $\delta_c$（两侧误差分别为 `1.20e-13` 与 `8.35e-14`）直至宽核 $\delta=1.0$，叶节点最大误差全程不超过 `1.02e-11`，固壁残差介于 `3.44e-18` 与 `3.18e-14` 之间；窄核区实测接缝跃变满足 $j_0 \le$ `1.02e-11`、$j_1 \le$ `7.35e-08`、$j_2 \le$ `5.63e-05`。

80 次重复调用之间以及与 `moi_native:native_heat` 之间的节点最大差均为 `0.0`。Fortran 2018 封装模块在 `-O0 -g -fcheck=all` 与 `-O2` 两种构建下均无编译告警、运行无越界；底层 vendor F77 代码使用 `-w` 编译，关闭了编译器告警（`build.py:50`）。

## 8. 适用范围、复现方式与改进方向 {#zh-sec-8}

### 8.1 适用范围与参数限制 {#zh-sec-8-1}

- **控制方程与边界条件**：本算子求解二维通道 $[0,1)\times[0,1]$ 上的无源齐次热方程 $\partial_t u = d\,\Delta u$，边界条件固定为水平方向 $1$-周期、上下固壁零 Dirichlet。含外源或非线性项的初边值问题由下游求解器 `moi_fgt_forced` 调用本算子推进。
- **源端开销范围**：当前实现保留 $[0,2)^2$ 超胞全部四个象限的源叶及 M2M 合并，常规步长下单步耗时约为单胞周期 FGT 的 `1.86×–2.79×`，宽核根 Fourier 分支约为 `5.11×`。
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

不带参数运行 `run_report.py` 会重跑当前实现的全部算例与计时、重新绘图并覆写 `data/current.json`（表中“修复前”列的数据取自 `adaptive_test.py` 内置的历史常数 `PREFIX_BASELINE`，不会重新测旧版代码）。`--text-only` 只读取现有归档生成 `reports/REPORT.md`，不改动 `data/current.json`；本次正文修订即采用该方式，随后运行 `export_pdf.py` 导出 HTML 与 PDF。

**归档溯源说明**：`run_report.py --render-only` 虽然直接读取现有归档算例而不重跑基准计时（仅在显式指定刷新或旧链记录缺字段时补跑对应部分，加 `--replot` 时重绘图），但仍会用当前工作区的源码哈希、清单哈希和构建产物元信息覆写 `data/current.json`。因此归档中的源码哈希只代表最近一次运行 `--render-only` 时的代码状态，不能反推计时数据出自哪一版源码；后续应将“测量时哈希”与“渲染时哈希”分开存储。

### 8.3 已知局限与改进方向 {#zh-sec-8-3}

当前实现与实验归档仍有以下待改进之处：

1. **误差统计口径与停分判据**：目前表 4.1 第 5–11 行与表 6.1 已在 $257\times 259$ 和 $513\times 515$ 稠密网格上统计绝对误差，但表 4.1 前 4 行（`seam`）及第 7 节各表仍只在输出叶盒的 $8\times 8$ Chebyshev 节点上取误差；后续应统一改为含盒边界的稠密网格评估，并补充相对 $L^2$/$L^\infty$ 误差与初值插值误差。此外，输出中应记录叶盒最大尾指标比 $\max_B E_B/\tau$，定量评估 $E \le 1024\tau$ 宽松停分的影响，并数值计算命题 7.2 中的投影常数 $\widetilde C_K$。
2. **内部计数与边界一致性**：为 Step 9 镜像原像查找失败的回退分支加上计数器或直接改为断言；将 `tree_eval_box` 快路径的包含判断统一改成与 `tree_leaf_at` 一致的半开区间；在表 7.1 中补列 Step 10 为恢复 2:1 平衡而补分裂的盒数。
3. **计时实验设计**：补充去掉 `-fcheck=bounds` 的纯优化构建计时；对“粗化门控修复”与“延迟建表优化”做 2×2 对照消融；增加内核分阶段计时以拆开 $(1+3\alpha)$ 中的各项开销；补测外层探针方案 `moi_outer_probe` 的调用次数与耗时。
4. **利用盒心展开的奇偶与共轭对称裁剪源展开**：BoxFGT（`g2d_tens_prod_to_pw`）以各盒自身中心 $\boldsymbol{c}_B$ 为局部原点定义平面波或 Fourier 多极系数 $a_B(k_x, k_z)$（实源条件下仅存 $k_z \le 0$ 半谱）。因物理盒 $B^{(0)}$（中心 $(c_x, c_z)$）与三个镜像盒 $B^{(1)}, B^{(2)}, B^{(3)}$ 的中心分别为 $(c_x+1, c_z)$、$(c_x, 2-c_z)$、$(c_x+1, 2-c_z)$，全局平移 $+1$ 与反射轴 $2-\cdot$ 已并入盒心坐标，任意叶盒及象限内祖先盒（$\tilde\ell \ge 1$）在零 Dirichlet 奇延拓下的盒心展开系数满足零相乘对称关系：

    $$
    a_{B^{(1)}}(k_x, k_z) = a_{B^{(0)}}(k_x, k_z), \qquad a_{B^{(2)}}(k_x, k_z) = a_{B^{(3)}}(k_x, k_z) = -a_{B^{(0)}}(k_x, -k_z) = -\overline{a_{B^{(0)}}(-k_x, k_z)},
    $$

    盒间空间位移（含宽核分支四个 $\tilde\ell=1$ 象限盒向中心 $(1,1)$ 根盒的合并）仍由现有的盒心对盒心 M2M/M2L 平移表（`wpwmsshift`、`wpwshift`）自动完成。据此无需额外复指数乘法即可将源端平面波形成与象限内向上合并的工作量减至 1/4；按 L5 实测 $\alpha \approx 0.5$ 估算，单步耗时倍数有望从当前的 `2.6×` 进一步下降。

5. **宽核根 Fourier 分支半谱降维**：在 $[0,2)^2$ 超胞上，水平 $1$-周期场只含偶数水平波数，$z$ 向奇延拓场只含正弦模态，现有二维 Fourier 展开中有 3/4 的模态恒为零或对称冗余。直接改用“水平 $1$-周期 Fourier × 纵向正弦级数”可将展开项数 $n_{\exp}$ 降回单胞量级，消除宽核分支 `5.1×` 的大部分额外开销。
6. **支持 $1\times 2$ 矩形根盒**：水平方向复制一倍只是为了迁就 BoxFGT 的正方形根盒假设；若底层四叉树支持 $1\times 2$ 矩形超胞，延拓体积即可由 4 倍直接减为 2 倍。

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

constructs a new 2:1 balanced physical quadtree $T_{\text{out}}$ at $t=s$ together with the Chebyshev nodal temperatures $u$ on all output leaves. Mesh refinement and coarsening are driven by high-order spectral tail indicators proportional to $\varepsilon$; how these indicators relate to pointwise error is discussed at the end of Section 2.3 and in Sections 4 and 6.

Applying a standard free-space or doubly periodic BoxFGT [1–4] directly to this mixed boundary problem introduces two sources of overhead:

1. **Fourfold domain expansion**: Standard BoxFGT supports only free-space or fully periodic boundary conditions. Enforcing $u=0$ at $z=0,1$ requires an odd reflection of $D=[0,1)\times[0,1]$ across $z$, paired with a horizontal duplication along $x$ to form a square quadtree root box, yielding the doubly periodic supercell $\tilde D=[0,2)^2$ of side length $L_0=2$. Running an unclipped BoxFGT on $\tilde D$ (`MOI_FULL`) quadruples both source and target leaf counts relative to the unit-cell physical tree, raising wall-clock cost to $3.1\text{–}7.3\times$ that of a unit-cell periodic FGT at the same physical resolution.
2. **Repeated evaluations in an outer probe loop**: Treating BoxFGT as a fixed-tree black box (`ifnewtree=0`) and adapting the mesh through an outer loop ("subdivide probe tree → rerun FGT → check interpolation residual") invokes a full FGT pass every time the working tree changes (only one call when the initial tree already suffices, and zero extra calls when `moi_outer_probe.f90` reuses a cached tree via `same_mesh` and `fresh`). Call counts and timings for the outer-probe wrapper were not benchmarked separately in this report.

The adaptive operator `moi_adaptive` (main entry point `adaptive_heat`, with backward-compatible wrapper `moi_native`) addresses both points:

- It enables the kernel's built-in single-step adaptive tree construction (`ifnewtree=1`), invoking **exactly 1 FGT call** per step;
- Inside the kernel, it introduces a target-quadrant mask and parity-based coefficient synchronization so that target evaluations are restricted to the physical quadrant $[0,1)^2$, cutting target-side work to **1/4** of `MOI_FULL`.

All four image copies on the source side are still retained in the current code. This is an implementation trade-off rather than an algorithmic barrier: because BoxFGT centers expansions at each box's own midpoint, mirror-box multipole coefficients can be obtained directly from physical-box coefficients via parity sign flips and complex conjugation, while inter-box shifts are handled by the existing center-to-center translation tables (see Section 8.3). With source-side passes and supercell tree reorganization still unclipped, full-step wall-clock time drops by roughly 30%–39% relative to `MOI_FULL` (Table 5.1).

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

From $\delta$ and the box hierarchy, the kernel selects the plane-wave cutoff level `npwlevel` (levels 0 and 1 are routed into the root-box Fourier series branch) and expansion order `npw`. When `npwlevel > 0` and `npwlevel >= nlevels` (`nlevels` includes reserved refinement levels), execution jumps directly to the near-field quadrature branch at `boxfgt_target.f:741`; otherwise plane-wave expansions are formed only on boxes flagged with `ifpwexp=1`, while near-field direct quadratures run over non-empty neighbor lists. On a non-uniform tree, a single non-root call may therefore execute only near-field work, only multi-level plane waves, or both simultaneously.

In the clipped path `MOI_CLIP` (`boxfgt_target`), only the supercell root box and boxes inside the $q=0$ physical quadrant are marked as targets (`itarget(ibox) = 1`), whereas boxes in the three image quadrants carry `0`:

- **Full source retention (Steps 1–2)**: All $4N_{\text{leaf}}$ extended source leaves participate. Pure near-field branches run direct Gauss quadrature; branches with far-field interactions form source plane-wave expansions and merge them upward (M2M).
- **75% target clipping (Steps 3–6)**: M2L translations, L2L downward passes, leaf plane-wave evaluations, and `list1` near-field direct quadratures execute exclusively on boxes with `itarget == 1`. Table 5.2 splits near-field quadratures into initial leaves and newly refined children, giving five target-side stage counters; whenever a stage count is nonzero in `MOI_FULL`, `MOI_CLIP` reduces it to **exactly $25\%$**.
- **Parity coefficient synchronization and adaptive tree selection (Steps 8–10)**: Orthogonal polynomial transforms (`ortho_trans_nd`) run only on physical-quadrant leaves, while image leaves in $q\in\{1,2,3\}$ recover their modal coefficients via `moi_image_leaf`:

$$
\tilde c_{k_x,k_z}^{(e)} = c_{k_x,k_z}^{(b_{\text{phys}})} \quad (q=1), \qquad \tilde c_{k_x,k_z}^{(e)} = (-1)^{k_z+1}c_{k_x,k_z}^{(b_{\text{phys}})} \quad (q=2,3).
$$

Because IEEE-754 negation flips only the sign bit while leaving the mantissa untouched, high-order tail indicators on image leaves match their physical preimages bit-for-bit (0 ULP).

Both Step 8 refinement ($\eta=1$) and Step 9 coarsening ($\eta=0$, `vol_tree_coarsen_moi`) run in two passes: pass 1 evaluates the physical quadrant, and pass 2 synchronizes the image quadrants. If Step 9 fails to locate a same-level physical preimage, it falls back to interpolating from the image parent's own four children and running an orthogonal transform; as long as the extended tree remains mirror-symmetric, this fallback is never reached (no counter is wired yet; a counter or assertion can be added in future cleanup). After topological updates, doubly periodic 2:1 balance is enforced on $\tilde T$ (Step 10), and the $q=0$ subtree is extracted as $(T_{\text{out}},u)$.

#### Practical Meaning of the Tolerance Parameter {#en-sub-7}

Both refinement and coarsening compare local indicators against the shared threshold

$$
\tau = \frac{1}{2}\varepsilon\,\lVert\Phi\rVert_{L^2(\tilde D)} = \pi\delta\varepsilon\,\lVert u\rVert_{L^2(D)},
$$

with the $L^2$ norm approximated by leaf-node quadrature. Consequently, $\varepsilon$ controls the high-order spectral tail relative to $\lVert u\rVert_{L^2(D)}$, not a strict pointwise error bound on $u$. Four caveats apply when reading the error tables in Sections 4, 6, and 7:

1. **Box-count factor between local and global norms**: The refinement indicator $E_B^{\text{refine}}$ includes a box half-width factor, scaling like the $L^2(B)$ norm of the single-box spectral tail; enforcing $E_B^{\text{refine}} \le \tau$ box-by-box yields a global tail bound proportional to $\sqrt{N_{\text{leaf}}}\,\tau$.
2. **Level-dependent gap between refinement and coarsening indicators**: The coarsening indicator $E_P^{\text{coarsen}}$ omits the half-width factor, tightening the threshold by $2^{-\tilde\ell}$ relative to refinement (e.g., $1/128$ at level 7) and creating a $2^{\tilde\ell}$ hysteresis band between splitting and merging; a theoretical justification for this specific scaling is not derived here.
3. **Relaxed stopping rule past the predicted wave count**: Once a child box reaches its predicted refinement wave count, further subdivision stops whenever $E_{C}^{\text{refine}} \le 4\cdot 2^K\tau = 1024\tau$ (inherited from upstream `boxfgt_target.f:1657-1658`). Output leaves can therefore retain tail indicators above $\tau$; $\max_B E_B/\tau$ was not archived.
4. **Initial discretization error is not removed by diffusion**: Because the heat semigroup is $L^\infty$-contractive, time stepping neither amplifies nor erases polynomial interpolation error already present in $T_{\text{in}}$. In addition, all tables below report absolute maximum errors (sampled on dense uniform grids in rows 5–11 of Table 4.1 and in Table 6.1, and on output $8\times 8$ Chebyshev leaf nodes in rows 1–4 of Table 4.1 and in Section 7), which should not be compared numerically one-for-one against the relative spectral-tail parameter $\varepsilon$.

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
&emsp;&emsp;In plane-wave regimes, form multipole expansions on active source boxes across all 4 quadrants and merge upward (M2M)  
&emsp;&emsp;Execute M2L, L2L, leaf PW evaluation, and `list1` near-field quadrature only on target boxes ($\chi(B) = 1$)  
&emsp;&emsp;Apply orthogonal polynomial transforms on target leaves ($\chi(B) = 1$) to obtain $(\Phi|_B,\, \tilde c|_B)$  
&emsp;&emsp;Call $\mathrm{MOI\_IMAGE\_LEAF}$ to synchronize image leaves ($\chi(B) = 0$) by parity (0 ULP)  
&emsp;&emsp;Estimate the norm via leaf quadrature and set $\tau \leftarrow \frac{1}{2}\varepsilon\,\lVert\Phi\rVert_{L^2([0,2)^2)}$  
&emsp;&emsp;$\triangleright$ **Step 3** Multi-wave adaptive refinement  
&emsp;&emsp;**if** level clamping is disabled **and** any leaf at cap $\tilde L$ has $E_B^{\text{refine}} > \tau$ **then**  
&emsp;&emsp;&emsp;**return** `ADAPTIVE_CAPACITY`  
&emsp;&emsp;**end if**  
&emsp;&emsp;**while** current wave contains leaves with $E_B^{\text{refine}} > \tau$ **do**  
&emsp;&emsp;&emsp;Pass 1 ($\chi = 1$): split physical leaves and evaluate $(\Phi,\, \tilde c)$ on their four children  
&emsp;&emsp;&emsp;Pass 2 ($\chi = 0$): split matching image leaves and synchronize child data by parity  
&emsp;&emsp;&emsp;Enqueue children below their predicted wave count whenever $E_C^{\text{refine}} > \tau$  
&emsp;&emsp;&emsp;Enqueue children at/above predicted wave count if $E_C^{\text{refine}} > 4\cdot 2^K\tau$ and capacity permits  
&emsp;&emsp;**end while**  
&emsp;&emsp;$\triangleright$ **Step 4** Bottom-up coarsening and on-demand 2:1 balancing  
&emsp;&emsp;**if** $\tilde L_{\text{active}} \ge 2$ **then**  
&emsp;&emsp;&emsp;**for** $\tilde\ell = \tilde L_{\text{active}} - 1$ **downto** $1$ **do**  
&emsp;&emsp;&emsp;&emsp;Inspect four-leaf parents $P$ in two passes: if $E_P^{\text{coarsen}} \le \tau$, merge children and restore $P$ as leaf  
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

2. **Mixed boundary layers and cross-seam chained stepping**: Two-step resampling-free propagation across the periodic seam for an odd vertical mode (`seam`, including a near-threshold case `eps=1.54e-11` sitting within $0.8\%$ of the split threshold), a steep near-wall diffusive layer starting from $z(1-z)$ (`wall`), a wide-kernel odd mode (`wide`), and a 2D non-uniform spot triggering simultaneous local refinement and flat-region coarsening (`coarsen2d`).
3. **Tolerance sweep ($\varepsilon=10^{-3}\sim 10^{-12}$)**: On `packet L5` (`1024` input physical leaves), we track plane-wave order `npw`, post-coarsening leaf count, dense-grid maximum error, and wall-clock multiple over unit-cell FGT as $\varepsilon$ varies.
4. **Multi-step automatic coarsening under pure dissipation**: Starting from a localized Gaussian thermal plume (`2530` initial physical leaves, deepest level L7), we advance 10 free-decay steps plus one long-time step, recording mesh coarsening trajectories, per-step runtime, and discrete maximum / leaf-quadrature $L^2$-norm monotonicity (within $10^{-12}$ rounding slack).
5. **Corner cases, periodic wrapping, and capacity safeguards**: Under both strict debug flags (`-O0 -g -fcheck=all -fbacktrace -Wall -Wextra`) and `-O2`, we test single-call 4–5-wave refinement, unclamped wave-cap overflow return codes, `extra_levels=0` unresolved top-level return codes, single-root-leaf `UNIT_PERIODIC`, off-center seam-adjacent periodic 2:1 balance in the root-Fourier branch, out-of-domain and cross-seam box evaluations, continuity of values and first/second $x$-derivatives across eight kernel widths $\delta\in[4\times 10^{-7},1.0]$ (straddling `npwlevel = 1 -> 0`), and 80-call repeatability.

## 4. Results I: Numerical Accuracy, Periodicity, and Zero-Temperature Wall Verification {#en-sec-4}

**Table 4.1** Physical tree topology, full/clip nodal difference, maximum absolute error against exact solutions, and boundary residuals.

|Case|$\varepsilon$|FGT calls|Physical leaves: in → out|Max node diff (full / clip)|Max abs. error vs. exact (full / clip)|Wall / seam residual|
|---|---:|---:|---:|---:|---:|---:|
|Cross-seam chain, step 1|1e-10|1|352 → 352|0|2.000e-12 / 2.000e-12|9.05e-13 / 1.58e-11|
|Cross-seam chain, step 2|1e-10|1|352 → 352|0|2.970e-12 / 2.970e-12|9.02e-13 / 1.57e-11|
|Cross-seam chain, step 1|1.54e-11|1|352 → 364|0|1.590e-12 / 1.590e-12|4.23e-14 / 1.55e-11|
|Cross-seam chain, step 2|1.54e-11|1|364 → 364|0|2.312e-12 / 2.312e-12|4.24e-14 / 1.54e-11|
|Wave packet L4 (pure near-field + refine)|1e-12|1|256 → 1024|0|2.754e-10 / 2.754e-10|2.01e-13 / 2.52e-12|
|Wave packet L5 (multi-level plane wave)|1e-12|1|1024 → 1024|0|1.746e-12 / 1.746e-12|1.75e-14 / 2.34e-13|
|Wave packet L6 (finest-level PW + flat-region coarsen)|1e-12|1|4096 → 3760|0|3.881e-13 / 3.881e-13|2.28e-15 / 4.35e-14|
|Wave packet L5 (wide-kernel root Fourier)|1e-12|1|1024 → 1024|0|6.189e-15 / 6.189e-15|4.27e-16 / 5.20e-16|
|Isothermal wall boundary layer $z(1-z)$|1e-12|1|1024 → 640|0|5.899e-12 / 5.899e-12|5.50e-12 / 5.27e-16|
|Wide-kernel odd vertical mode $\sin(\pi z)$|1e-12|1|256 → 256|0|2.849e-13 / 2.849e-13|1.31e-16 / 1.46e-13|
|2D non-uniform localized spot (refine + coarsen)|1e-10|1|346 → 550|0|— (no finite-term closed form)|6.39e-15 / 4.36e-12|

Note 1 (sampling grids for errors and residuals): Rows 1–4 (`Cross-seam chain`, generated by `adaptive_accept.py:107-141`) evaluate maximum error on the $8\times 8$ Chebyshev nodes of output leaves and measure wall/seam residuals on a $257\times 259$ uniform grid; hence step 1 shows a nodal error of `2.0e-12` alongside a seam residual of `1.58e-11` (which includes box boundaries, where polynomial interpolation error is several times larger than at interior zeros). Rows 5–11 (and Table 6.1, generated by `adaptive_test.py:107-122:sample()`) interpolate onto both $257\times 259$ and $513\times 515$ uniform grids including box boundaries (plus near-wall clustering lines for `wall`) to compute maximum absolute error, and evaluate wall/seam residuals on the $513\times 515$ grid.

Note 2 (effect of initial-condition resolution): In `Wave packet L4`, the dense-grid error `2.754e-10` is roughly $275\times$ the requested $\varepsilon=10^{-12}$. Because the input is a coarse 256-leaf L4 uniform tree, the error is dominated by initial polynomial interpolation remainder on $T_{\text{in}}$, which is not separated out in the archive.

![Figure 4.1: Verification of accuracy, homogeneous Dirichlet wall conditions, and cross-seam continuity.](../../../assets/moi-fgt-operator/figures/fig_correctness_bc.png)

Table 4.1 and Figure 4.1 establish three points:

1. **Bitwise-identical nodal temperatures before and after target clipping**: Across every test case, `MOI_CLIP` and `MOI_FULL` produce identical physical quadtrees, and the maximum difference across all 64 Chebyshev nodes per leaf is **`0`**. Enabling `MOI_DECISIONS=1` to compare refinement and coarsening indicators box-by-box confirms **`0.0` (0 ULP)** discrepancy between image boxes and their physical preimages. In the near-threshold test (`eps=1.54e-11`), the closest physical box `(4, 9, 9)` sits at indicator ratio `0.991712`, and both paths make identical subdivision decisions. On `packet L6` (`4096` input leaves), the repaired Step 9 merges low-amplitude flat regions near $x=0.875$ to L5 leaves, trimming the mesh to `3760` leaves with dense-grid maximum error `3.881e-13`.
2. **Isothermal wall enforcement and cross-seam continuity**: As shown in Figure 4.1(b)–(c), feeding the parabolic profile $u_0=z(1-z)$ directly into a unit-cell doubly periodic FGT leaves a spurious wall temperature of `0.024`; with `MOI_CLIP`, the wall residual at $z=0,1$ drops to `5.500e-12` and the near-wall clustered sampling error is `5.421e-12`. Across all cases in Table 4.1, periodic seam residuals remain at or below `1.58e-11`.
3. **Simultaneous local refinement, flat-region coarsening, and 2:1 balancing in a single call**: Figure 4.2 shows physical meshes produced by single calls to `MOI_CLIP` at three diffusion scales $h=ds$, each starting independently from the same 346-leaf initial tree (deepest level L5): short diffusion $h=2\times 10^{-5}$ refines the upper-right Gaussian spot to L6 while coarsening the lower-left flat L5 region (550 output leaves); moderate diffusion yields 484 leaves (184 at L6); longer diffusion smooths the field globally, reducing the mesh to 238 leaves.

![Figure 4.2: Adaptive refinement and coarsening of a 2D non-uniform initial field across diffusion scales $h=ds$.](../../../assets/moi-fgt-operator/figures/fig_adaptive_meshes.png)

## 5. Results II: Call Counts, Unit-Cell FGT Cost Multiples, and Stage Operation Breakdown {#en-sec-5}

Timings are measured single-threaded (`OMP_NUM_THREADS=1`) across four symmetric rotation batches interleaving `MOI_FULL`, `UNIT_PERIODIC`, and `MOI_CLIP`, with 1 warm-up call followed by 3–6 timed calls per batch. Millisecond columns in Table 5.1 report medians of batch means, whereas "unit-cell multiple" and "savings" columns report medians of within-batch paired ratios; dividing two millisecond columns directly therefore differs by ~1%–2% from the paired multiple. Multiples in Table 6.1 are direct ratios of the two timing columns.

For the shared configuration (`packet L5`, $\varepsilon=10^{-12}$, $h=5\times10^{-5}$), the unit-cell periodic baseline measures `57.73 ms` in Table 5.1 versus `63.44 ms` in Table 6.1 (~10% inter-run drift), shifting the corresponding `MOI_CLIP` multiple accordingly. Note also that the Fortran 2018 MOI wrapper layer is compiled with `-fcheck=bounds` (`build.py:52-53`), so timings include bounds-checking overhead in the wrapper, whereas vendor F77 kernels are compiled without runtime checks.

### 5.1 Wall-Clock Multiples Relative to $1\times 1$ Unit-Cell Periodic FGT {#en-sec-5-1}

**Table 5.1** Wall-clock multiples of `MOI_FULL` and `MOI_CLIP` relative to $1\times 1$ unit-cell periodic FGT across four regimes.

|Regime and problem size|FGT calls/step|Unit periodic FGT (ms)|Unclipped MOI Full (ms / mult.)|Target-clipped MOI Clip (ms / mult. [range])|Clip savings vs. Full|
|---|---:|---:|---:|---:|---:|
|Pure near-field + adaptive refinement (L4, $h=5\times 10^{-6}$)|1|6.96|21.30 (**3.07×**)|13.13 (**1.86×** [1.82×, 1.93×])|39.0%|
|Multi-level plane-wave downward pass (L5, $h=5\times 10^{-5}$)|1|57.73|225.82 (**3.91×**)|148.72 (**2.57×** [2.44×, 2.65×])|34.4%|
|Finest-level plane-wave translation (L6, $h=5\times 10^{-6}$)|1|179.86|724.92 (**4.01×**)|463.64 (**2.58×** [2.54×, 2.62×])|36.2%|
|Wide-kernel root-box Fourier (L5, $h=0.02$)|1|4.70|34.24 (**7.33×**)|23.88 (**5.11×** [4.69×, 5.23×])|29.7%|
|2D non-uniform (mixed + refine/coarsen, no unit-cell counterpart)|1|—|60.86|42.84|**30.5%**|

![Figure 5.1: Wall-clock cost multiples over unit-cell FGT and per-stage target operation clipping ratios.](../../../assets/moi-fgt-operator/figures/fig_fgt_cost_multiples.png)

### 5.2 Per-Stage Operation Counts and Cost Breakdown {#en-sec-5-2}

**Table 5.2** Kernel source-side and target-side operation counts (`MOI_FULL` vs. `MOI_CLIP`).

|Case|Extended source leaves|Source side (identical): PW form / M2M|Near-field direct (initial / refined): full → clip|Far-field target (M2L / L2L / leaf eval): full → clip|
|---|---:|---:|---|---|
|Wave packet L4 (pure near-field + refine)|1024|0 / 0|9216 / 36864 → 2304 / 9216|0 / 0 / 0 → 0 / 0 / 0|
|Wave packet L5 (multi-level plane wave)|4096|4096 / 5120|0 / 0 → 0 / 0|2048 / 5120 / 4096 → 512 / 1280 / 1024|
|Wave packet L6 (finest-level PW + flat-region coarsen)|16384|16384 / 16384|0 / 0 → 0 / 0|32768 / 16384 / 16384 → 8192 / 4096 / 4096|
|Wave packet L5 (wide-kernel root Fourier)|4096|4096 / 5460|0 / 0 → 0 / 0|0 / 5460 / 4096 → 0 / 1365 / 1024|
|2D non-uniform (mixed PW + near-field, refine + coarsen)|1384|1128 / 1024|2792 / 19104 → 698 / 4776|2328 / 1024 / 1128 → 582 / 256 / 282|

Table 5.2 and Figure 5.1 highlight two structural features:

**1. Exact 1/4 reduction of target-side operations**. Every run invokes the FGT kernel once. Four-quadrant source-side counts remain unchanged, while all five target-side stage counters drop to **exactly 1/4** of `MOI_FULL` whenever nonzero (Figure 5.1(b) illustrates the mixed near-field + plane-wave `coarsen2d` benchmark).

**2. Cost difference between standard regimes and the wide-kernel root-Fourier regime**:

- **Standard near-field and free-space plane-wave regimes**: When the unit cell and supercell fall in the same regime type (both pure near-field or both multi-level plane wave; near regime boundaries the two can land on opposite sides—for instance at $\varepsilon=10^{-12}$, $\delta=0.004$, where cutoff distance $\approx 0.332$ puts the unit cell in root Fourier while the supercell remains at level-2 plane waves), level-$(\ell+1)$ leaves of $[0,2)^2$ have the same physical width and plane-wave order `npw` as level-$\ell$ leaves of $[0,1)^2$. Denoting by $\alpha$ the fraction of unit-cell runtime spent in source formation, M2M, and other unclipped work, box-count scaling gives

    $$
    \frac{T_{\text{full}}}{T_{\text{unit}}} \approx 4, \qquad \frac{T_{\text{clip}}}{T_{\text{unit}}} \approx 1 + 3\alpha.
    $$

    Measured `MOI_CLIP` multiples are **1.86×** in the near-field-dominated L4 run and **2.57–2.58×** in multi-level plane-wave L5/L6 runs. Here $\alpha$ also absorbs unclipped four-quadrant tree maintenance in Steps 8–10 (refinement, coarsening, 2:1 balance) and physical-subtree extraction; sub-stage timers were not archived to separate those shares.

- **Wide-kernel root-box Fourier regime (`npwlevel = 0`)**: Doubling the period from $L_0 = 1$ to $L_0 = 2$ halves the wavenumber spacing $\Delta k$, nearly doubling the 1D mode count `npw` needed to resolve the same Gaussian spectral envelope. Exploiting conjugate symmetry for real fields, the 2D half-spectrum size is

    $$
    \Delta k = \frac{2\pi}{L_0}, \qquad n_{\text{exp}} = \mathrm{npw}\cdot\left\lfloor\frac{\mathrm{npw}+1}{2}\right\rfloor = \begin{cases} \mathrm{npw}^2 / 2, & \mathrm{npw}\text{ even}, \\[4pt] \mathrm{npw}(\mathrm{npw}+1)/2, & \mathrm{npw}\text{ odd (root Fourier)}, \end{cases}
    $$

    which roughly quadruples $n_{\text{exp}}$. Meanwhile, separable tensor-product transforms (`poly→pw` and `pw→pot`) on each leaf cost

    $$
    \mathcal{C}_{\text{trans}}(K, \mathrm{npw}) = O\!\left(K^2\,\mathrm{npw} + K\,\mathrm{npw}^2\right),
    $$

    whose linear and quadratic terms in `npw` double and quadruple on top of the $4\times$ source-leaf count. Paired median full-step multiples in Table 5.1 reach **7.33×** for `MOI_FULL` and **5.11×** for `MOI_CLIP`.

## 6. Results III: Tolerance Sweep and Smooth-Region Coarsening ($\varepsilon = 10^{-3} \sim 10^{-12}$) {#en-sec-6}

Scanning four tolerance levels $\varepsilon$ on the uniform-mesh wave packet (`packet L5`, `1024` input physical leaves, $h=5\times 10^{-5}$) yields Table 6.1:

**Table 6.1** Plane-wave order, post-coarsening physical leaf counts, and unit-cell cost multiples across $\varepsilon \in [10^{-12}, 10^{-3}]$.

|Requested $\varepsilon$|Plane-wave order `npw`|Output physical leaves (pre-fix → post-fix)|Max node diff (full/clip)|Measured error $E_{\text{clip}}$|Unit FGT (ms)|MOI Full (ms / mult.)|MOI Clip (ms / mult.)|
|---:|---:|---:|---:|---:|---:|---:|---:|
|`1e-03`|20|1024 → **16**|0|8.406e-05|8.42|31.35 (3.72×)|22.89 (**2.72×**)|
|`1e-06`|30|1024 → **52**|0|2.889e-06|12.91|48.57 (3.76×)|33.89 (**2.63×**)|
|`1e-09`|66|1024 → **568**|0|3.717e-10|43.99|169.52 (3.85×)|122.64 (**2.79×**)|
|`1e-12`|78|1024 → **1024**|0|1.746e-12|63.44|234.98 (3.70×)|147.50 (**2.32×**)|

Once the Step 9 coarsening gate is removed, both leaf count and plane-wave order `npw` contract smoothly as $\varepsilon$ is relaxed: at $\varepsilon=10^{-3}$ and $10^{-6}$, no refinement is needed (`nnewboxes = 0`) and the kernel merges the `1024` input L5 leaves down to **`16` leaves** (**64×** compression) and **`52` leaves** (**19.7×** compression); at $\varepsilon=10^{-9}$ low-amplitude flat regions merge to **`568` leaves**; at $\varepsilon=10^{-12}$ all `1024` leaves are kept. In all four cases, `MOI_CLIP` and `MOI_FULL` agree with nodal difference `0`.

The corresponding dense-grid maximum absolute errors (`sample()` over $257\times 259$ and $513\times 515$ grids) are `8.41e-05`, `2.89e-06`, `3.72e-10`, and `1.75e-12`—ratios of 0.08, 2.89, 0.37, and 1.75 relative to $\varepsilon$, exceeding $\varepsilon$ slightly at $10^{-6}$ and $10^{-12}$. As noted in Section 2.3, $\varepsilon$ governs a relative $L^2$ spectral-tail indicator rather than absolute pointwise error; converting to relative error requires the norm of the output field (not stored in the archive), and a rigorous pointwise bound would need separate estimates for initial interpolation, kernel truncation, and coarsening projection.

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

The pre-fix stagnation is directly reproducible: evolving a Gaussian thermal plume centered at $(0.37,0.42)$ with width $s_0=5\times 10^{-4}$ (`2530` initial physical leaves, deepest level L7) for 10 steps to $t=3.95\times 10^{-2}$ at $\varepsilon=10^{-8}$ previously produced `nnewboxes = 0, ndelboxes = 0` on all 10 steps, keeping **`2530` leaves (L7)** throughout with cumulative runtime `1973.75 ms` (`90.42 ms` on step 10); likewise, the tolerance sweep in Table 6.1 remained stuck at `1024` leaves for $\varepsilon=10^{-3},10^{-6},10^{-9}$.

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

    For each fixed mode $(k,m)$, $e^{-\lambda_{k,m}dt}$ decreases strictly with $t$; in the high-wavenumber tail $\lambda > K/(2dt)$, $\lambda^{K/2}e^{-\lambda dt}$ also decreases monotonically with $\lambda$. Because this bound governs global modal decay, discrete tail indicators on individual leaves can still tick upward slightly during mesh rearrangement or local modal cancellation reversal (e.g., leaf count nudging from 145 to 148 at step 8 in Table 7.1).

!!! theorem "Proposition 7.2 (Conditional proposition: coarsening hysteresis scaling and single-pass conditional $L^2(D)$ error bound)"
    Let $P$ be a box at level $\tilde\ell \ge 1$ on $\tilde D=[0,2)^2$ with width $w_{\tilde\ell} = 2^{1-\tilde\ell} \le 1$, and define the high-order spectral tail index set

    $$
    \mathcal{T} = \Big\{(k_x,k_z)\in\{0,\dots,K-1\}^2 : (k_x+1)^2+(k_z+1)^2 \ge K^2\Big\}, \qquad M_{\mathcal{T}} = \lvert\mathcal{T}\rvert = 23, \qquad r_{\text{sum}} = \sqrt{M_{\mathcal{T}}} = \sqrt{23}.
    $$

    The Step 8 refinement indicator ($\eta=1$) and Step 9 coarsening indicator ($\eta=0$) are

    $$
    E_P^{\text{refine}}(\tilde c^{(P)}) = \frac{1}{r_{\text{sum}}}\left(\frac{w_{\tilde\ell}}{2}\right)\left(\sum_{(k_x,k_z)\in\mathcal{T}} \lvert\tilde c_{k_x,k_z}^{(P)}\rvert^2\right)^{1/2}, \qquad E_P^{\text{coarsen}}(\tilde c^{(P)}) = \frac{1}{r_{\text{sum}}}\left(\sum_{(k_x,k_z)\in\mathcal{T}} \lvert\tilde c_{k_x,k_z}^{(P)}\rvert^2\right)^{1/2},
    $$

    sharing the ideal threshold $\tau = \frac{1}{2}\varepsilon\lVert\Phi\rVert_{L^2(\tilde D)}$ (approximated by leaf quadrature in code). Executing Step 9 unconditionally yields three properties, where item 2 rests on an unproven assumption:

    1. **Level-scaled hysteresis on identical coefficients**: For any coefficient array $\tilde c^{(P)}$ on $P$ at $\tilde\ell \ge 1$,

        $$
        E_P^{\text{refine}}(\tilde c^{(P)}) = 2^{-\tilde\ell}\,E_P^{\text{coarsen}}(\tilde c^{(P)}) \le \frac{1}{2}\,E_P^{\text{coarsen}}(\tilde c^{(P)}).
        $$

        Thus a newly merged parent has refinement indicator at most $2^{-\tilde\ell}\tau$ on those coefficients (note that Step 8's directly evaluated coefficients $\tilde c^{(P,\text{eval})}$ differ from Step 9's child-interpolated coefficients $\tilde c^{(P,\text{c2p})}$; ruling out immediate split-then-merge strictly would require bounding the difference between the two).

    2. **Conditional single-level coarsening bound**: Let $\mathcal C$ be a collection of pairwise disjoint parents merged in one coarsening pass, each satisfying $E_P^{\text{coarsen}} \le \tau$. **Assuming** the projection error on each parent satisfies

        $$
        \lVert\Phi_{\text{coarse}} - \Phi_{\text{fine}}\rVert_{L^2(P)} \le \widetilde C_K\,\lvert P\rvert^{1/2}\,r_{\text{sum}}\,E_P^{\text{coarsen}},
        $$

        and that merge topology and error $L^2$ norms are symmetric across the four quadrants, the physical-domain coarsening error satisfies

        $$
        \lVert u_{\text{coarsen}} - u_{\text{fine}}\rVert_{L^2(D)} = \frac{1}{2}\,\frac{\lVert \Phi_{\text{coarsen}} - \Phi_{\text{fine}}\rVert_{L^2(\tilde D)}}{\pi\delta} \le \widetilde C_K r_{\text{sum}}\,\varepsilon\,\lVert u\rVert_{L^2(D)}.
        $$

    3. **`0 ULP` mirror-quadrant decision consistency**: Whenever an image parent $P^{(q)}$ ($q\in\{1,2,3\}$) locates its same-level physical preimage $P^{(0)}$ and copies coefficients by parity, $\tilde c_{k_x,k_z}^{(P^{(q)})} = \pm c_{k_x,k_z}^{(P^{(0)})}$ has bitwise-identical IEEE-754 magnitudes; summing squares in the same order gives $E_{P^{(q)}}^{\text{coarsen}} \equiv E_{P^{(0)}}^{\text{coarsen}}$ (not applicable if the lookup misses and falls back to child interpolation).

!!! remark "Remark"
    The constant $\widetilde C_K$ relating the parent tail indicator to the four-child projection discrepancy is neither proved nor computed here (its operator norm for $8\times 8$ Chebyshev child-to-parent restriction can be evaluated numerically). Moreover, this proposition addresses coarsening alone; refinement bounds local $L^2(B)$ tails (accumulating $\sqrt{N_{\text{leaf}}}\,\tau$ globally) and permits stopping at $E \le 1024\tau$ past the predicted wave count (Section 2.3), so the inequality above is not a total output error bound.

???+ proof "Proof"

    - **Property (1)**: Since $\tilde\ell \ge 1$, the half-width satisfies $w_{\tilde\ell}/2 = 2^{-\tilde\ell} \le 1/2$; substituting into both definitions gives the identity.
    - **Property (2)**: Equal pointwise magnitudes across all four quadrants imply $\lVert\tilde u\rVert_{L^2(\tilde D)} = 2\lVert u\rVert_{L^2(D)}$ and hence $\lVert\Phi\rVert_{L^2(\tilde D)} = 2\pi\delta\lVert u\rVert_{L^2(D)}$. Summing over disjoint merged parents $P\in\mathcal{C}$ yields

        $$
        \lVert \Phi_{\text{coarsen}} - \Phi_{\text{fine}}\rVert_{L^2(\tilde D)}^2 = \sum_{P\in\mathcal{C}} \lVert \Pi_P\Phi_{\text{fine}} - \Phi_{\text{fine}}\rVert_{L^2(P)}^2 \le \widetilde C_K^2 r_{\text{sum}}^2 \tau^2 \sum_{P\in\mathcal{C}} \lvert P\rvert \le 4\,\widetilde C_K^2 r_{\text{sum}}^2 \tau^2.
        $$

        Taking square roots, substituting $\tau = \pi\delta\varepsilon\lVert u\rVert_{L^2(D)}$, and dividing by $2\pi\delta$ yields the single-level bound; multi-level cascading adds layerwise by the triangle inequality. Subsequent 2:1 balance splits in Step 10 apply exact degree-$7$ prolongation $\mathcal{P}_{P\to C}\Pi_P = \Pi_P$, leaving the piecewise polynomial unchanged in exact arithmetic.

    - **Property (3)**: IEEE-754 binary64 negation flips bit 63 while preserving the exponent and 52-bit significand, so ordered sums of squares are bitwise identical.

#### (3) Fix {#en-sub-19-3}

Four surgical changes resolve these defects:

- Remove both `nnewboxes` early-exit guards in `boxfgt_target.f` and `boxfgt.f` so bottom-up coarsening executes whenever mergeable levels exist ($\tilde L \ge 2$ on the supercell, $\tilde L \ge 1$ on a unit cell);
- Set `minclev = merge(1, 0, boxsize(0) > 1.5d0)` in `vol_tree_coarsen` to prevent the four quadrant roots of $[0,2)^2$ from collapsing into level 0;
- Guard Step 10 behind `(nnewboxes > 0 .or. ndelboxes > 0) .and. nlevels >= 2`, and add `if (nbloc <= 0) return` at entry to `vol_tree_refine_boxes_flag(_interp)` in `tree_vol_coeffs_nd.f`.

---

**Algorithm 7.1** Two-pass parity-synchronized coarsening and on-demand 2:1 balancing (repaired Steps 9–10)

---

&emsp;**procedure** $\mathrm{MOI\_COARSEN\_AND\_REBALANCE}(\tilde T,\, \Phi,\, \tilde c,\, \tau,\, N_{\text{new}})$  
&emsp;&emsp;$\triangleright$ **Input**: Post-Step 8 extended tree $\tilde T$ (deepest level $\tilde L$, root width $L_0$), leaf data $(\Phi,\tilde c)$, threshold $\tau$  
&emsp;&emsp;$\triangleright$ **Output**: Cascaded-coarsened and periodically 2:1 balanced tree $\tilde T$, deleted-box count $N_{\text{del}}$  
&emsp;&emsp;$\triangleright$ **Step 1** Bottom-up two-pass scan over mergeable parents  
&emsp;&emsp;Set $\tilde\ell_{\min} \leftarrow 1$ (if $L_0 > 1.5$) or $0$ (unit-cell tree), and $N_{\text{del}} \leftarrow 0$  
&emsp;&emsp;**for** $\tilde\ell = \tilde L - 1$ **downto** $\tilde\ell_{\min}$ **do**  
&emsp;&emsp;&emsp;**for** $\text{phase} = 1, 2$ **do**  
&emsp;&emsp;&emsp;&emsp;**for** each level-$\tilde\ell$ parent $P$ with $(\chi(P)=1 \Leftrightarrow \text{phase}=1)$ and 4 leaf children **do**  
&emsp;&emsp;&emsp;&emsp;&emsp;**if** $\text{phase} = 1$ **then**  
&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;Interpolate $\Phi|_P$ from its 4 child leaves and compute $\tilde c|_P$ via orthogonal transform  
&emsp;&emsp;&emsp;&emsp;&emsp;**else**  
&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;Call $\mathrm{MOI\_IMAGE\_LEAF}$ to copy $(\Phi|_P,\, \tilde c|_P)$ from the physical preimage by parity  
&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;**if** preimage lookup misses **then** fall back to child interpolation + orthogonal transform **end if**  
&emsp;&emsp;&emsp;&emsp;&emsp;**end if**  
&emsp;&emsp;&emsp;&emsp;&emsp;Evaluate coarsening indicator $E_P^{\text{coarsen}}$  
&emsp;&emsp;&emsp;&emsp;&emsp;**if** $E_P^{\text{coarsen}} \le \tau$ **then**  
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

|Step $n$|Time $t_n$|Pre-fix leaves (max lev)|Post-fix leaves (max lev)|Extended boxes: new / deleted|Max nodal error vs. exact|Full/Clip max diff|Step time: pre → post (speedup)|
|---:|---:|---:|---:|---:|---:|---:|---:|
|1|0.00020|2530 (L7)|**430** (L6)|0 / 11440|1.216e-08|0.0e+00|192.01 → **169.40** (**1.1×**)|
|2|0.00050|2530 (L7)|**412** (L6)|0 / 272|3.945e-09|0.0e+00|267.66 → **58.58** (**4.6×**)|
|3|0.00100|2530 (L7)|**355** (L6)|0 / 400|6.525e-10|0.0e+00|215.59 → **50.39** (**4.3×**)|
|4|0.00180|2530 (L7)|**259** (L5)|48 / 608|5.383e-09|0.0e+00|171.71 → **56.06** (**3.1×**)|
|5|0.00300|2530 (L7)|**259** (L5)|32 / 32|1.403e-10|0.0e+00|264.47 → **33.68** (**7.9×**)|
|6|0.00500|2530 (L7)|**229** (L5)|0 / 160|9.994e-11|0.0e+00|230.11 → **24.13** (**9.5×**)|
|7|0.00850|2530 (L7)|**145** (L4)|0 / 448|5.878e-11|0.0e+00|269.86 → **25.95** (**10.4×**)|
|8|0.01450|2530 (L7)|**148** (L4)|16 / 0|3.415e-11|0.0e+00|160.52 → **11.94** (**13.4×**)|
|9|0.02450|2530 (L7)|**64** (L3)|0 / 448|2.106e-11|0.0e+00|111.41 → **8.39** (**13.3×**)|
|10|0.03950|2530 (L7)|**64** (L3)|0 / 0|1.345e-11|0.0e+00|90.42 → **2.08** (**43.4×**)|

![Figure 7.1: Multi-step dissipative automatic coarsening trajectory and tolerance-sweep comparison before and after the fix.](../../../assets/moi-fgt-operator/figures/fig_audit_coarsening.png)

**Coarsening trajectory**: As shown in Table 7.1 and Figure 7.1(a)–(b), starting from `2530` leaves (L7), the physical leaf count contracts along `2530 → 430 → 412 → 355 → 259 → 259 → 229 → 145 → 148 → 64 → 64` as the plume spreads (`new = 48, 32, 16` at steps 4, 5, 8 are extended-tree splits whose spatial locations were not archived; one further step $t+=0.5,\;\varepsilon=10^{-3}$ collapses the physical mesh to **1 root leaf** without merging into the supercell root). Note that "new / deleted" counts only Steps 8 and 9 and excludes leaves re-split in Step 10 to restore 2:1 balance; hence step 1 deletes `11440` extended boxes (2145 leaves per quadrant before rebalancing) for a net reduction of 2100 physical leaves.

**Runtime and accuracy**: Combined with the lazy local-table construction in Section 7.2, even step 1—which deletes `11440` extended boxes in one pass and reorganizes tree indices—drops from `192.01 ms` to `169.40 ms` (`1.13×`). Cumulative 10-step time drops from `1973.75 ms` to **`440.61 ms` (77.7% reduction, `4.48×`)**, with step 10 falling from `90.42 ms` to **`2.08 ms` (`43.4×`)**. Throughout all 10 steps, `MOI_FULL` vs. `MOI_CLIP` nodal discrepancy is `0.0` and nodal error stays between $1.22\times 10^{-8}$ (step 1, slightly above $\varepsilon=10^{-8}$) and $1.35\times 10^{-11}$.

**Caveat on timing ratios**: "Pre-fix" timings come from the historical constant table `PREFIX_BASELINE` rather than a paired run on the same build (notice the 90–270 ms swing across steps despite a frozen 2530-leaf mesh), and "post-fix" timings include the lazy local-table optimization of Section 7.2. The speedup column therefore indicates order-of-magnitude gains rather than an isolated ablation; separating the two fixes would require a $2\times 2$ factorial run.

### 7.2 Issue 2: Multi-Wave Refinement Counter Double-Increment, Zero-Extra-Level Blind Spot, and Unit Root Leaf {#en-sec-7-2}

#### (1) Root Cause {#en-sub-22-1}

1. **False rejection of single-root-leaf `UNIT_PERIODIC`** (`src/moi_adaptive.f90:107`): On a single-leaf unit-cell tree (`nlp = 0`) with `extra_levels = 0`, `last = 0` tripped the MOI-supercell guard `if (last < 1) return`, returning `status = 2` (`ADAPTIVE_CAPACITY`) even on $v\equiv 1$.
2. **Skipped top-level error check when `extra_levels = 0, clamp_level = .false.`** (`boxfgt_target.f:1391`): The initial Step 8 loop traversed only `ilev = 0..nlevels-1`. When `extra_levels = 0`, the finest input leaves sit at `ilev = nlevels` and bypassed error checking altogether—returning `status = 0` with nodal error `6.607e-03` on $\cos(12\pi x)\sin(9\pi z)$ at L2 with $\varepsilon=10^{-12}$.
3. **Double-incremented wave counter and hard-coded local table depth** (`boxfgt_target.f:1478, 1502, 705`): Subdividing a parent incremented `irefinelev(ibox) += 1` before setting `irefinelev(jbox) = irefinelev(ibox) + 1`, advancing the wave counter by **2** per level (`0 → 2 → 4 → 6`); combined with an off-by-one test `k .gt. imaxrefinelev(kdad)` and hard-coded `mrefinelev = 3`, a 4-wave single-call refinement stalled at L5 or suffered table-index truncation with error `3.146e-01`.

#### (2) Mathematical Analysis {#en-sub-23-2}

!!! theorem "Proposition 7.3 (Refinement wave-count estimate and dyadic offset indexing of local near-field tables)"

    1. On a smooth resolved field, the lowest total degree in the tail set $\mathcal{T}$ is $7$, and the half-width factor adds $1$ order, giving ~$2^{-8}$ tail decay per refinement level ($K=8$). The kernel predicts the required wave count as

        $$
        M(B_0) = \left\lceil \frac{\log_2(E_{B_0}^{\text{refine}} / \tau)}{K} \right\rceil.
        $$

        Actual termination also checks measured child indicators: past $M(B_0)$ waves, splitting continues only if $E_C^{\text{refine}} > 4\cdot 2^K\tau$ and neither the level cap nor the box cap is reached.

    2. In `list1` near-field quadrature between a source leaf $B_s$ of width $w_s = 2^{1-\tilde\ell_s}$ and a $k$-th generation target descendant $B_t$ of width $w_t = 2^{-r} w_s$, 2:1 balance of the input tree implies $-1 \le r \le m_{\max}+1$ after $m_{\max}$ refinement waves. Since $c_s = (i_s - \tfrac{1}{2})w_s$ and $c_t = (i_t - \tfrac{1}{2})2^{-r}w_s$, the dimensionless 1D center offset satisfies

        $$
        \frac{c_t - c_s}{w_s} = \frac{(2i_t - 1) - 2^r(2i_s - 1)}{2^{r+1}} \in 2^{-(m_{\max}+2)}\mathbb{Z}.
        $$

        The kernel sets grid spacing and 1D table half-span to

        $$
        b_s = \frac{w_s}{2^{m_{\text{tab}}+2}}, \qquad N_{\text{tab}} = 2^{m_{\text{tab}}+1}(m_{\text{tab}}+3).
        $$

        Whenever $m_{\text{tab}}\ge m_{\max}$, periodic-wrapped center offsets divided by $b_s$ are exact integers on the dyadic grid. Because neighbor centers lie within $1.5w_s$, an index bound of $6\cdot 2^{m_{\text{tab}}}$ suffices geometrically; the extra $(m_{\text{tab}}+3)/3$ margin in the upstream formula is not derived here.

#### (3) Fix {#en-sub-24-3}

- **Single-root-leaf unit-cell support**: Change the minimum level check in `moi_adaptive.f90` (to which `moi_native.f90` delegates) to `last < merge(0, 1, dp)`, and add `gnd_pghloc_per0` in `bfgt_local.f` for single-root-leaf periodic image quadrature.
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
&emsp;&emsp;**if** $\neg\text{clamp}$ **and** any leaf at level $\tilde L$ has $E_B^{\text{refine}} > \tau$ **then**  
&emsp;&emsp;&emsp;**return** $\mathrm{CAPACITY}$  
&emsp;&emsp;**end if**  
&emsp;&emsp;Flag $\mathrm{refine}(B_0) \leftarrow 1$ for leaves at $\tilde\ell < \tilde L$ with $E_{B_0}^{\text{refine}} > \tau$  
&emsp;&emsp;Record predicted waves $M(B_0) \leftarrow \lceil\log_2(E_{B_0}^{\text{refine}}/\tau)/K\rceil$ and shallowest refined level $\tilde\ell_{\min,\text{ref}}$  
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
&emsp;&emsp;&emsp;Compute $(\Phi|_{C_j},\, \tilde c|_{C_j})$ and $E_{C_j}^{\text{refine}}$, storing intermediate PW expansions in dynamic pool `pwref`  
&emsp;&emsp;&emsp;**for** $j = 1, 4$ **with** $E_{C_j}^{\text{refine}} > \tau$ **do**  
&emsp;&emsp;&emsp;&emsp;$\mathrm{refine}(C_j) \leftarrow 1$  
&emsp;&emsp;&emsp;&emsp;**if** $k \ge M(B_0)$ **and** $E_{C_j}^{\text{refine}} \le 4\cdot 2^K \tau$ **then**  
&emsp;&emsp;&emsp;&emsp;&emsp;$\mathrm{refine}(C_j) \leftarrow 0$  
&emsp;&emsp;&emsp;&emsp;**else if** $k \ge m_{\text{tab}}$ **then**  
&emsp;&emsp;&emsp;&emsp;&emsp;**if** $\neg\text{clamp}$ **then** **return** $\mathrm{CAPACITY}$ **else** $\mathrm{refine}(C_j) \leftarrow 0$ **end if**  
&emsp;&emsp;&emsp;&emsp;**else if** $\text{clamp}$ **and** $\text{level}(C_j) \ge \tilde L$ **then**  
&emsp;&emsp;&emsp;&emsp;&emsp;$\mathrm{refine}(C_j) \leftarrow 0$  
&emsp;&emsp;&emsp;&emsp;**end if**  
&emsp;&emsp;&emsp;**end for**  
&emsp;&emsp;**end for**  
&emsp;&emsp;**return** $\mathrm{OK}$  
&emsp;**end procedure**

---

#### (4) Before-and-After Comparison {#en-sub-25-4}

**Table 7.2** Corner/capacity tests, zero-extra-level return codes, and 4–5-wave single-step refinement.

|Corner & capacity test case|Pre-fix status / max lev / error|Post-fix status / max lev / error|Full / Clip diff|Outcome|
|---|---|---|---|---|
|`UNIT_PERIODIC` single root leaf (`nlp=0, extra_levels=0`)|`status=2` (falsely rejected)|`status=0`, error `3.977e-05`|—|Supports root-leaf evolution & L1→L0 coarsening|
|Unresolved high-freq wave (`extra_levels=0, clamp=.false.`)|`status=0`, silent error `6.607e-03`|`status=2` (`CAPACITY`)|`0.0` (with `clamp`)|Eliminates silent top-level miss|
|Single-call 4-wave refinement (`L1/L2 → L6`, $\varepsilon=10^{-12}$)|Stalled at L5, error `3.146e-01`|Reaches **L6**, error **`1.286e-10`**|`0.0` (max nodal diff)|4-wave split in 1 call; error $\approx 129\varepsilon$|
|Single-call 5-wave refinement (`L1/L2 → L7`, $\varepsilon=10^{-14}$)|Not archived pre-fix|Reaches **L7**, error **`5.079e-13`**|`0.0` (max nodal diff)|5-wave split in 1 call; error $\approx 51\varepsilon$|
|Multiscale dynamic PW pool (`L2 wall, L7 core`, `max_boxes=262144`)|Multi-GB prealloc or `m_tab` overflow|Reaches **L7**, error **`1.499e-14`**|`0.0` (max nodal diff)|Compact `pwref` pool + lazy table|
|Root-Fourier off-center seam balance (`npwlevel=0`, fine $x=1^-$ / coarse $x=0^+$)|`iperiod=0` broke outer-boundary 2:1 balance|`status=0`, **1870** balanced leaves|`0.0` (max nodal diff)|Step 10 `iperiod0` preserves periodic balance|
|Unclamped wave-cap hit at top level (`L2, extra=3, clamp=.false.`)|`jlev==nlevels` swallowed unconverged state|`status=2` (`CAPACITY`)|—|Eliminates unclamped wave-cap miss|

Note: Missing archive fields in the last three rows display as "missing". Under clamped mode (`clamp_level=.true.`), refinement halts at the wave cap or level cap (last two branches of the inner loop in Algorithm 7.2) and returns `status=0`; output leaves may then exceed $\tau$ without a distinct return flag.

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
|Multi-period point queries ($x=2.35$ single point pre-fix / 36-point max post-fix)|`1.098e+06`|**`9.732e-12`**|**`0.000e+00`**|
|Cross-seam box `tree_eval_box(cx=0.01, w=0.05)`|`1.982e-06`|**`9.266e-12`**|—|

Note: Post-fix point queries take the maximum over 36 points ($9\times 4$ coordinates) on an L5 mesh, whereas pre-fix numbers were recorded on L4; the comparison confirms elimination of out-of-box blow-up rather than a same-level error ratio.

### 7.4 Issue 4: Root-Box Fourier Branch Crossover (`npwlevel = 1 -> 0`) and Step 10 Periodic Balance Fix {#en-sec-7-4}

#### (1) Defect Localization and Fix {#en-sub-32-1}

In `boxfgt_target.f:180–192, 585–618` (and `boxfgt.f`), the supercell has side length $L_0=2$ and level-2 box width $w_2 = 0.5$ when `nlevels >= 2`. With Gaussian cutoff radius $d_{\text{cut}} = \sqrt{\delta\ln(1/\varepsilon)}$, whenever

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

In `tests/adversarial_stress.f90`, starting from $(\cos 6\pi x + 0.4\sin 4\pi x)\sin(\pi z)$ (uniform L5 input, extended leaves at L6, `nlevels = 7` with 1 extra level, `eps = 1e-12`), eight kernel widths $\delta = 4ds \in [4\times 10^{-7}, 1.0]$ span over six decades, closely straddling $\delta_c \approx 9.048\times 10^{-3}$ at $\delta=9.00\times 10^{-3}$ (`npwlev=2`) and $\delta=9.08\times 10^{-3}$ (`npwlev=0`). At `npwlev = 6`, source leaves and colleagues have no children so only near-field quadrature runs despite `npw = 66`; at `npwlev = 3` or `2`, all leaves sit below the cutoff with empty neighbor lists and run purely via multi-level plane waves.

Each regime checks: (i) matching leaf counts and nodal difference $\le$ `1e-14` between `MOI_FULL` and `MOI_CLIP`; (ii) non-growth of Fejér-quadrature $L^2$ norm and nodal maximum (within $10^{-13}$ rounding slack); and (iii) wall residuals and seam jumps $j_0, j_1, j_2$. In addition, `MOI_CLIP` is compared against `moi_native` at L4 ($d=0.5$, $s=0.0004$, `eps = 1e-10`) and called 80 times back-to-back to verify state cleanliness.

#### (4) Results {#en-sub-35-4}

**Table 7.4** Maximum nodal error, wall residual, and cross-seam derivative jumps across $\delta \in [4\times 10^{-7}, 1.0]$.

|Regime and $\delta = 4ds$|Cutoff `npwlev`|PW order `npw`|Output leaves|Max nodal error vs. exact|Max wall residual|Seam jumps $j_0$ / $j_1$ / $j_2$|
|---|---:|---:|---:|---:|---:|---:|
|Ultra-narrow pure near-field ($\delta=4\times 10^{-7}$)|8|0|2824|1.015e-11|2.577e-17|5.55e-12 / 7.35e-08 / 1.89e-05|
|Narrow pure near-field ($\delta=2\times 10^{-5}$)|6|66|2824|2.800e-12|7.929e-17|1.02e-11 / 7.26e-08 / 5.63e-05|
|Multi-level plane wave ($\delta=8\times 10^{-4}$)|3|78|2812|1.614e-13|1.397e-15|9.82e-12 / 7.01e-08 / 5.34e-05|
|Sub-critical multi-level PW ($\delta=9.00\times 10^{-3} < \delta_c$)|2|54|2752|1.199e-13|3.176e-14|4.65e-12 / 3.48e-08 / 2.53e-05|
|Super-critical root Fourier ($\delta=9.08\times 10^{-3} > \delta_c$)|0|73|2752|8.349e-14|2.122e-16|4.62e-12 / 3.46e-08 / 2.51e-05|
|Moderate root Fourier ($\delta=3.60\times 10^{-2}$)|0|37|1732|8.715e-15|4.170e-17|1.30e-14 / 3.24e-09 / 7.17e-08|
|Wide root Fourier ($\delta=2.00\times 10^{-1}$)|0|17|1024|1.377e-17|1.072e-17|2.64e-18 / 1.19e-15 / 7.33e-11|
|$O(1)$ ultra-wide kernel ($\delta=1.00$)|0|9|1024|5.262e-18|3.444e-18|1.38e-19 / 1.41e-18 / 1.36e-18|

![Figure 7.2: Sampled errors, wall residuals, and cross-seam jumps in value and first two $x$-derivatives across eight kernel widths.](../../../assets/moi-fgt-operator/figures/fig_audit_regimes.png)

Across all eight regimes in Table 7.4 and Figure 7.2—including the crossover $\delta_c$ (`1.20e-13` vs. `8.35e-14` on either side)—maximum nodal error stays at or below `1.02e-11`, wall residuals lie between `3.44e-18` and `3.18e-14`, and narrow-kernel seam jumps satisfy $j_0 \le$ `1.02e-11`, $j_1 \le$ `7.35e-08`, $j_2 \le$ `5.63e-05`.

All 80 repeated calls and the cross-check against `moi_native:native_heat` agree to `0.0` nodal difference. All Fortran 2018 modules compile cleanly and run without bounds errors under both `-O0 -g -fcheck=all` and `-O2` (vendor F77 sources compile with `-w` per `build.py:50`).

## 8. Scope, Reproducibility, and Future Improvements {#en-sec-8}

### 8.1 Scope and Parameter Limits {#en-sec-8-1}

- **Governing PDE and boundary conditions**: Solves the homogeneous heat equation $\partial_t u = d\,\Delta u$ on $[0,1)\times[0,1]$ with $1$-periodic $x$ and homogeneous Dirichlet walls $z=0,1$. Forced and nonlinear problems are handled by the downstream solver `moi_fgt_forced`.
- **Source-side cost envelope**: Retaining four-quadrant source leaves and M2M merges yields per-step wall-clock multiples of `1.86×–2.79×` over unit-cell periodic FGT in standard regimes and `5.11×` in the wide-kernel root-Fourier regime.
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

**Archive provenance note**: `run_report.py --render-only` reuses archived timings (rerunning only missing fields or `--replot`) while overwriting source/manifest hashes in `data/current.json` with the current workspace state; measurement-time hashes and render-time hashes should be stored separately in future revisions.

### 8.3 Known Limitations and Future Directions {#en-sec-8-3}

1. **Unified dense-grid error metrics and stopping diagnostics**: Evaluate `seam` (Table 4.1 rows 1–4) and Section 7 tables on boundary-inclusive dense grids rather than leaf Chebyshev nodes alone, add relative $L^2$/$L^\infty$ and initial-interpolation errors, archive $\max_B E_B/\tau$ to quantify the $1024\tau$ post-wave stopping slack, and compute $\widetilde C_K$ in Proposition 7.2 numerically.
2. **Internal counters and interface tie-breaking**: Add a counter or assertion on the Step 9 preimage-miss fallback, switch `tree_eval_box` fast-path containment to half-open intervals matching `tree_leaf_at`, and log Step 10 2:1-balance splits separately in Table 7.1.
3. **Benchmarking ablations**: Time `-O2` builds without `-fcheck=bounds` in the wrapper, run a $2\times 2$ ablation separating the Step 9 gate fix from lazy local tables, add sub-stage timers to decompose $(1+3\alpha)$, and benchmark `moi_outer_probe` call counts and runtime.
4. **Source-side plane-wave clipping via box-centered parity and conjugation**: Because BoxFGT (`g2d_tens_prod_to_pw`) expands around each box's own midpoint $\boldsymbol{c}_B$ (storing the $k_z \le 0$ half-spectrum for real sources), the midpoints $(c_x+1, c_z)$, $(c_x, 2-c_z)$, $(c_x+1, 2-c_z)$ of image boxes $B^{(1)}, B^{(2)}, B^{(3)}$ absorb the $+1$ shift and $2-\cdot$ reflection, giving the zero-phase symmetry

    $$
    a_{B^{(1)}}(k_x, k_z) = a_{B^{(0)}}(k_x, k_z), \qquad a_{B^{(2)}}(k_x, k_z) = a_{B^{(3)}}(k_x, k_z) = -a_{B^{(0)}}(k_x, -k_z) = -\overline{a_{B^{(0)}}(-k_x, k_z)},
    $$

    on all leaves and intra-quadrant ancestors ($\tilde\ell \ge 1$), while center-to-center M2M/M2L shift tables (`wpwmsshift`, `wpwshift`) handle inter-box translations (including merging the four $\tilde\ell=1$ quadrants into the root box at $(1,1)$). This would cut source formation and intra-quadrant M2M by 3/4 without extra complex exponentials; with measured $\alpha \approx 0.5$ at L5, the single-step multiple should drop well below the current `2.6×`.

5. **Half-spectrum reduction in the root-box Fourier branch**: On $[0,2)^2$, $1$-periodicity in $x$ and odd symmetry in $z$ zero out or relate 3/4 of 2D Fourier modes; a dedicated $1$-periodic-Fourier $\times$ sine transform would bring $n_{\exp}$ back to unit-cell scale and eliminate most of the `5.1×` wide-kernel overhead.
6. **Native $1\times 2$ rectangular root box**: Supporting a $1\times 2$ supercell directly in the quadtree would halve the extended volume from $4\times$ to $2\times$.

## 9. References {#en-sec-9}

1. L. Greengard and J. Strain, "The fast Gauss transform," *SIAM Journal on Scientific and Statistical Computing*, vol. 12, no. 1, pp. 79–94, 1991.
2. L. Greengard and X. Sun, "A new version of the fast Gauss transform," *Documenta Mathematica*, Extra Volume ICM, vol. III, pp. 575–584, 1998.
3. J. Wang and L. Greengard, "An adaptive fast Gauss transform in two dimensions," *SIAM Journal on Scientific Computing*, vol. 40, no. 3, pp. A1274–A1300, 2018.
4. L. F. Greengard, S. Jiang, M. Rachh, and J. Wang, "A new version of the adaptive fast Gauss transform for discrete and continuous sources," *SIAM Review*, vol. 66, no. 2, pp. 287–315, 2024.
5. L. N. Trefethen, *Approximation Theory and Approximation Practice*, SIAM, Philadelphia, 2013.
