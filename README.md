# OSPVA

实时轨迹生成与多轴时间同步 C++ 库。支持起终位置、速度、加速度输入，各轴独立速度 / 加速度 / Jerk 上限，以及最早共同可行时间同步。

- [项目主页与实际轨迹曲线](https://wangmili.github.io/OSPVA/)
- [在线生成单轴轨迹](https://wangmili.github.io/OSPVA/#playground)
- [体验反馈与商务联系](https://github.com/Wangmili/OSPVA/issues)

本公开仓库仅包含宣传页面、实际生成的采样数据、接口使用说明及许可信息。在线体验通过编译后的 WebAssembly 运行实际 C++ 单轴求解器，不包含规划器实现源码。

## 最新原生性能实测：OSPVA PRO

2026-12-05，AMD Ryzen 7 8745H、CPU 0、GCC 13.4，双方 Release `-O3 -DNDEBUG`，单线程，无 fast-math 或 LTO。参考库为 **Ruckig Community 0.19.6**（提交 `4b30fdc917360740092b6a07baa263876d9ba15d`）。

静止起停、随机端点固定约束、随机端点变动约束，覆盖 1–6 轴、18 组。每组 6,000 条互异输入，共 108,000 条；每库 972,000 次计时调用。平均、P50、P99 取九轮对应统计量的中位数。18 组 PRO 平均、P50、P99 均低于参考库；平均速度为 1.67–4.38×，P99 速度为 1.09–3.68×。

| 输入 | PRO 平均 / P50 / P99（μs） | Ruckig 平均 / P50 / P99（μs） |
| --- | --- | --- |
| 静止起停 · 变动约束 · 单轴 | 0.114 / 0.110 / 0.190 | 0.230 / 0.270 / 0.361 |
| 随机端点 · 固定约束 · 单轴 | 0.327 / 0.390 / 0.662 | 0.547 / 0.531 / 0.721 |
| 随机端点 · 变动约束 · 单轴 | 0.319 / 0.370 / 0.621 | 0.545 / 0.531 / 0.701 |

双方共同输入均规划成功，时长最大绝对差 1.73e-12 s。PRO 的 378,000 条单轴轨迹通过位置 1e-9、速度 1e-8、加速度 1e-10、约束 1e-12 的独立积分检查。共同约束允许非对称速度 / 加速度，jerk 正负等幅；不含超限恢复。PRO 返回对象分配释放计时，Ruckig 固定轴数接口复用对象。

[完整公开测试报告](https://wangmili.github.io/OSPVA/benchmark-report.html) · [本轮统计 JSON](assets/benchmarks/pro-20261205.json)。未测试 Ruckig Pro；个别观测最大耗时仍较高，结果不代表所有输入或硬实时最坏耗时保证。

浏览器在线体验和下方三轴曲线仍是 **OSPVA 基础版**，与本轮 PRO 原生性能测试分开。历史基础版数据保留：[2026-12-01 单轴](assets/benchmarks/single-axis.json) · [2026-12-01 多轴](assets/benchmarks/multi-axis.json)。

## 应用场景

- 机械臂抓取、搬运与装配：各关节独立约束，多轴同步到达。
- 在线目标更新：从当前的位置、速度和加速度接续到新目标。
- 动态避障协同：上层规划器给出候选绕行目标，OSPVA 生成轨迹，经整段碰撞检查后下发执行。
- 设备节拍与平滑停车：设置同步时间下限，或在控制器给定的停车位置以零速度、零加速度结束。

OSPVA 提供运动轨迹与时间同步；环境感知、几何路径搜索和碰撞检测由集成系统提供。关节同步本身不保证末端沿指定几何路径运动，也不能替代整段碰撞检查。

[查看应用与系统集成示意](https://wangmili.github.io/OSPVA/#applications)。

## 实际轨迹

三轴非零起终速度 / 加速度、独立约束，OSPVA 基础版 C++ 动态库实际生成。共同完成时间 3.35943019857 s，包含 1,001 个采样点。

![OSPVA 三轴同步实际轨迹](assets/trajectories/three-axis.png)

[CSV](assets/trajectories/three-axis.csv) · [输入与采样 JSON](assets/trajectories/three-axis.json) · [SVG](assets/trajectories/three-axis.svg)

在线体验与评估库仅供内部非生产评估，商业部署需另行授权，详见 [评估许可](LICENSE-EVALUATION.txt)。第三方许可独立适用。
