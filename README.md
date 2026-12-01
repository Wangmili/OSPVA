# OSPVA

实时轨迹生成与多轴时间同步 C++ 库。支持起终位置、速度、加速度输入，各轴独立速度 / 加速度 / Jerk 上限，以及最早共同可行时间同步。

- [项目主页与实际轨迹曲线](https://wangmili.github.io/OSPVA/)
- [在线生成单轴轨迹](https://wangmili.github.io/OSPVA/#playground)
- [体验反馈与商务联系](https://github.com/Wangmili/OSPVA/issues)

本公开仓库仅包含宣传页面、实际生成的采样数据、接口使用说明及许可信息。在线体验通过编译后的 WebAssembly 运行实际 C++ 单轴求解器，不包含规划器实现源码。

## 本机性能实测

2026-12-01，AMD Ryzen 7 8745H、Linux 虚拟机、GCC 13.4、Release，单线程，与 Ruckig Community 0.19.4 比较完整规划。2–6 轴随机运动端点测试中，OSPVA 的 P50 为 0.722–2.144 μs，速度倍数为 2.40–2.91×。页面可查看其他输入组及 P99 数据。结果依赖硬件、输入和接口；没有测试 Ruckig Pro，也不代表所有输入均更快。

单轴完整规划实测（P50 / P99，μs，静止起停快速路径修复后重测）：

| 输入 | OSPVA | Ruckig Community |
| --- | --- | --- |
| 随机端点 | 0.511 / 0.812 | 0.551 / 0.862 |
| 变动约束 | 0.461 / 0.691 | 0.541 / 0.751 |
| 静止起停 | 0.131 / 0.170 | 0.280 / 0.381 |

三类输入的中位规划速度为 Ruckig 的 1.08–2.14×；静止起停中位耗时约降低 53%。以上为原生 C++ 耗时，在线体验另含浏览器通信与绘图开销。[单轴测试数据与统计条件](assets/benchmarks/single-axis.json)。

## 实际轨迹

三轴非零起终速度 / 加速度、独立约束，当前 C++ 动态库实际生成。共同完成时间 3.35943019857 s，包含 1,001 个采样点。

![OSPVA 三轴同步实际轨迹](assets/trajectories/three-axis.png)

[CSV](assets/trajectories/three-axis.csv) · [输入与采样 JSON](assets/trajectories/three-axis.json) · [SVG](assets/trajectories/three-axis.svg)

在线体验与评估库仅供内部非生产评估，商业部署需另行授权，详见 [评估许可](LICENSE-EVALUATION.txt)。第三方许可独立适用。
