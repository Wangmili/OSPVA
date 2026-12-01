# OSPVA

实时轨迹生成与多轴时间同步 C++ 库。支持起终位置、速度、加速度输入，各轴独立速度 / 加速度 / Jerk 上限，以及最早共同可行时间同步。

- [项目主页与实际轨迹曲线](https://wangmili.github.io/OSPVA/)
- [在线生成单轴轨迹](https://wangmili.github.io/OSPVA/#playground)
- [体验反馈与商务联系](https://github.com/Wangmili/OSPVA/issues)

本公开仓库仅包含宣传页面、实际生成的采样数据、接口使用说明及许可信息。在线体验通过编译后的 WebAssembly 运行实际 C++ 单轴求解器，不包含规划器实现源码。

## 本机性能实测

2026-12-01，AMD Ryzen 7 8745H、Linux 虚拟机、GCC 13.4、Release，单线程，与 Ruckig Community 0.19.4 比较完整规划。2–6 轴随机运动端点测试中，OSPVA 的 P50 为 0.672–2.234 μs，速度倍数为 2.47–3.20×。页面可查看其他输入组及 P99 数据。结果依赖硬件、输入和接口；没有测试 Ruckig Pro，也不代表所有输入均更快。

单轴完整规划实测（P50 / P99，μs，数值稳定性修复后重测）：

| 输入 | OSPVA | Ruckig Community |
| --- | --- | --- |
| 随机端点 | 0.431 / 0.602 | 0.531 / 0.751 |
| 变动约束 | 0.381 / 0.631 | 0.541 / 0.711 |
| 静止起停 | 0.120 / 0.150 | 0.280 / 0.321 |

三类输入的中位规划速度为 Ruckig 的 1.23–2.33×；静止起停中位耗时约降低 57%。以上为原生 C++ 耗时，在线体验另含浏览器通信与绘图开销。[单轴测试数据](assets/benchmarks/single-axis.json) · [多轴测试数据](assets/benchmarks/multi-axis.json)。

## 应用场景

- 机械臂抓取、搬运与装配：各关节独立约束，多轴同步到达。
- 在线目标更新：从当前的位置、速度和加速度接续到新目标。
- 动态避障协同：上层规划器给出候选绕行目标，OSPVA 生成轨迹，经整段碰撞检查后下发执行。
- 设备节拍与平滑停车：设置同步时间下限，或在控制器给定的停车位置以零速度、零加速度结束。

OSPVA 提供运动轨迹与时间同步；环境感知、几何路径搜索和碰撞检测由集成系统提供。关节同步本身不保证末端沿指定几何路径运动，也不能替代整段碰撞检查。

[查看应用与系统集成示意](https://wangmili.github.io/OSPVA/#applications)。

## 实际轨迹

三轴非零起终速度 / 加速度、独立约束，当前 C++ 动态库实际生成。共同完成时间 3.35943019857 s，包含 1,001 个采样点。

![OSPVA 三轴同步实际轨迹](assets/trajectories/three-axis.png)

[CSV](assets/trajectories/three-axis.csv) · [输入与采样 JSON](assets/trajectories/three-axis.json) · [SVG](assets/trajectories/three-axis.svg)

在线体验与评估库仅供内部非生产评估，商业部署需另行授权，详见 [评估许可](LICENSE-EVALUATION.txt)。第三方许可独立适用。
