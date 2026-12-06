# OSPVA PRO

实时轨迹生成、全非对称物理约束、初始超限安全恢复、多轴时间/相位同步及多路径点 C² 连续优化 C++ 库。

- [项目主页与实际轨迹实例](https://wangmili.github.io/OSPVA/)
- [在线生成单轴轨迹](https://wangmili.github.io/OSPVA/#playground)（运行 **OSPVA 基础版单轴 WebAssembly**）
- [体验反馈与商务联系](https://github.com/Wangmili/OSPVA/issues)

本公开仓库仅包含宣传与展示页面、**基础版单轴** WebAssembly 演示引擎、实际生成的轨迹采样与实测统计 JSON、接入文档及评估许可，**不包含规划器实现源码、PRO 二进制或内部算法推导**。PRO 原生性能与多轴/多路径点能力在网页端仅以对比报告和静态采样曲线展示。

## 核心能力进展（2026-12-06）

- **单轴 & 多轴非对称三阶规划**：支持正负独立的 `[v_min, v_max]`、`[a_min, a_max]`、`[j_min, j_max]` 约束及初始 V/A 越界后的 `ForwardBrake` 自动制动恢复。
- **零堆分配非抛异常接口**：`Status`、`FixedPlan` 与复用缓冲区接口，服务 1 kHz+ 高频实时控制循环。
- **离散控制周期与定长规划**：提供 `*_discrete`（自动对齐 `k × dt` 并跳过不可行时间间隙）与定长 `*_at` 入口。
- **多轴相位同步与自动降级**：起终状态共线且满足约束交集时自动按比例协同直线联动，否则微秒级无感降级为时间同步。
- **多路径点 C² 连续时间最优规划**：动力学缩放样条热启动结合稀疏迭代优化，支持非零连续速度/加速度高速过弯。

## 原生性能实测（对比 Ruckig Community 0.19.6）

测试环境：AMD Ryzen 7 8745H、CPU 0 单线程、GCC 13.4 Release（`-O3 -DNDEBUG`，无 fast-math/LTO）。参考库为 **Ruckig Community 0.19.6**（提交 `4b30fdc917360740092b6a07baa263876d9ba15d`，未测 Ruckig Pro）。

1. **18 组标准基准对比（2026-12-05，108,000 条共同输入）**：PRO 平均、P50、P99 均低于参考库，平均速度为 `1.67–4.38×`，P99 速度为 `1.09–3.68×`，规划时长最大绝对差 `1.73e-12 s`。[18 组统计 JSON](assets/benchmarks/pro-20261205.json)
2. **110 桶全场景零堆分配与超限恢复（2026-12-05，199,680 组有效输入，0 次失败）**：零分配 `Status / FixedPlan` 接口在可比 110 个“场景 × 轴数”桶中 **Mean `102/110`、P50 `98/110`、P99 `101/110`** 领先 Ruckig 复用对象接口；如 6 轴部分关节超限（`brake_mixed`）`3.197 / 3.106 / 6.031 μs` 对比 `5.731 / 5.691 / 8.366 μs`。[110 桶零分配 JSON](assets/benchmarks/pro-zeroalloc-20261205.json)
3. **2–6 轴相位同步与自动降级（2026-12-06，15 组共 15,000 次测试，双方 100% 成功）**：共线静止 `0.269–0.648 μs` 对比 `0.609–1.961 μs`（`2.26–3.03×`），共线运动接续 `0.493–0.871 μs` 对比 `0.941–3.293 μs`（`1.91–3.78×`），非共线自动降级 `0.890–1.817 μs` 对比 `1.618–5.674 μs`（`1.82–3.12×`，双方 1000/1000 时长完全一致；共线异构约束档位因缩放策略差异，共同耗时一致率为 62.1%–88.5%）。[相位同步 JSON](assets/benchmarks/phase-sync-20261206.json)
4. **2 轴 8 路径点 C² 连续优化（2026-12-06）**：平滑波浪 `337.4 μs` 完成 8 轮稀疏优化，执行时间由停走 `13.74597 s` 缩短至 `7.24425 s`（`−47.3%`）；急弯非对称 `370.8 μs` 优化至 `8.3566 s`（`−43.0%`）。[8 路点数据 JSON](assets/trajectories/two-axis-8waypoints.json)

详见 [完整公开性能报告](https://wangmili.github.io/OSPVA/benchmark-report.html)。

## 实际轨迹实例与系统分工说明

- [3 轴非零接续时间同步](assets/trajectories/three-axis.csv) · [JSON](assets/trajectories/three-axis.json) · [SVG](assets/trajectories/three-axis.svg)
- [2 轴相位直线联动 vs 时间同步对照 JSON](assets/trajectories/two-axis-phase-vs-time.json)
- [2 轴 8 路径点 C² 优化对比 JSON](assets/trajectories/two-axis-8waypoints.json)

> 环境感知、几何路径、整段碰撞检测与力控由上层系统完成；本库负责根据给定目标与动力学约束生成平滑且连续受限的关节轨迹。

在线体验与评估内容仅供内部非生产评估，商业部署需另行授权，详见 [评估许可](LICENSE-EVALUATION.txt)。第三方许可独立适用。
