# 电动机与发电机

这是一套面向九年级「电与磁」单元的互动课件，共 1 节单元主页和 5 节分课。

- `motor-generator.html`：单元主页，用 SeeCode 风格的能量流图串起五讲路线，并提供逐项对照表。
- `motor-generator-force.html`：三维电流天平，由弹簧位移反推安培力。
- `motor-generator-motor.html`：三维直流电动机拆解，观察线圈受力和换向器。
- `motor-generator-induction.html`：二维磁体—线圈实验，观察感应电流和楞次定律。
- `motor-generator-generator.html`：三维手摇发电机，比较转速、电阻、电流和灯泡亮度。
- `motor-generator-diagnosis.html`：两台装置并排比较，用仪表排查常见故障。

页面是单文件 HTML，不引用外部 CDN、字体或图片。制作时用了四种互补的表达：

- 机器原理模型：明确真实尺寸、零件材料、运动关系和可计算的物理量；
- 结构剖面：把外壳、磁极、电刷、换向器、线圈和转轴逐层拆开，讲清由谁支撑谁；
- 流程与状态图：用能量流、因果链和故障判断顺序组织二维页；
- 课堂产线：把五讲排成可逐个进入的工位，并在单元主页切换电动机/发电机两种能量方向。

三维页内嵌 Three.js 0.170.0；Three.js 以 MIT 许可发布。

## 安装

在仓库根目录运行：

```sh
node custom/motor-generator/install.mjs .
```

脚本会：

1. 把六页复制到当前存在的 `mirror/*/courseware` 或 `dist/courseware`；
2. 把五节分课额外放进 `motor-generator.assets/`，使主课下载包可以独立携带整套单元；
3. 复制封面；
4. 在 `catalog/catalog.json` 和已有的镜像目录中登记课程、章节与下载范围。

重新生成静态站点后，从目录搜索「电动机与发电机」即可打开。
