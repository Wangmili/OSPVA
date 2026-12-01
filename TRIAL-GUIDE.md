# OSPVA 试用库接入说明

## 内容与平台

本包提供 Linux x86_64 动态库、C++ API 接口声明、CMake 配置和许可文件，不提供规划器实现源码。构建环境为 GCC 13.4、glibc 2.35，使用 C++17 / libstdc++ ABI；运行时需 libgomp、libstdc++、libm、libgcc_s 与 glibc。当前包不支持 Windows 或 ARM。

仅供内部非生产评估；商业使用请通过 [项目 Issues](https://github.com/Wangmili/OSPVA/issues) 联系。接口头文件属于接入必需的声明，不是规划器实现。

## 下载和校验

从 [Release](https://github.com/Wangmili/OSPVA/releases/tag/v1.0.0-trial) 同时下载压缩包与 SHA256SUMS，执行：

```sh
sha256sum -c SHA256SUMS
tar -xzf ospva-1.0.0-trial-linux-x86_64.tar.gz
```

## CMake 接入

以下代码是使用示例，由使用者创建自己的工程文件；包内不含规划器实现。

```cmake
cmake_minimum_required(VERSION 3.16)
project(ospva_trial LANGUAGES CXX)
set(CMAKE_CXX_STANDARD 17)
find_package(OSPVA CONFIG REQUIRED)
add_executable(trial main.cpp)
target_link_libraries(trial PRIVATE OSPVA::ospva)
```

```sh
cmake -S . -B build -DCMAKE_PREFIX_PATH=/absolute/path/ospva-1.0.0-trial-linux-x86_64
cmake --build build
./build/trial
```

保留压缩包中的 lib/ 软链接。CMake 在构建目录设置运行路径；分发自己的测试程序时，可设置 LD_LIBRARY_PATH 指向试用包的 lib/ 目录。

## 最小多轴示例

```cpp
#include <ospva.h>
#include <algorithm>
#include <iostream>
#include <exception>

int main() {
  try {
    const OSPVA planner;
    const std::vector<OSPVA::Axis> axes{
      {{0, -2.2, 2.5}, {-2, -0.5, 0}, {5, 3, 3}},
      {{0, 1, 0}, {5, 0, 1}, {3, 3, 4}},
      {{0.5, -0.5, -0.5}, {-3.5, -2, 0.5}, {5, 1, 2}}
    };
    OSPVA::Workspace workspace;
    workspace.reserve(axes.size());
    const auto& result = planner.synchronize_earliest(axes, workspace, 0.0, 1);
    std::cout << "Common duration: " << result.duration << " s\n";
    const double sample_time = result.duration * 0.5;
    for (std::size_t a = 0; a < axes.size(); ++a) {
      auto state = axes[a].start;
      double remaining = sample_time;
      for (const auto& segment : result.trajectories[a]) {
        const double dt = std::min(remaining, segment.duration);
        state = OSPVA::CubicInterpolation(dt, segment.jerk, state);
        remaining -= dt;
        if (remaining <= 0) break;
      }
      std::cout << a + 1 << ": " << state[0] << ", "
                << state[1] << ", " << state[2] << '\n';
    }
  } catch (const std::exception& e) {
    std::cerr << e.what() << '\n';
    return 1;
  }
}
```

状态顺序为 `{位置, 速度, 加速度}`，约束顺序为 `{最大速度, 最大加速度, 最大Jerk}`，采用各轴正负对称限幅，最大值需为正数。时间与运动量单位须一致。各轴的端点和约束须物理可行；无效输入或求解失败会抛出异常。

`synchronize_earliest` 的第三个参数为最小完成时长，第四个参数为工作线程数，此处为单线程。返回引用在下一次使用同一个 Workspace 后失效；每个并发调用方使用自己的 Workspace。首次 reserve 用于复用缓冲区，不保证所有输入下完全无分配。

单轴规划可调用 `planner.OSPVACore(start, target, limits)`，结果的 `tnode7` 为各段时长、`jerks` 为各段 Jerk，`duration()` 返回总时长。

主页轨迹 CSV 与 JSON 可用于核对上述三轴输入；轨迹采样耗时不包含在主页公布的规划耗时中。
