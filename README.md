# 乐启享互动课件库

一个**可以直接用的互动课件库**：1488 份能拖、能点、能出结果的课件与
教学资源，在线预览或下载，断网也能打开。

不需要注册，不需要登录，不收费。

## 这个项目在做什么

课堂上的互动课件大多是「能看不能碰」的：视频、图片、动画，学生只能被动接受。
真正能形成理解的东西，往往是「把参数拖一拖，看现象怎么变」——
把光源挪一挪看影子，把物体放进盐水看沉浮，把滑块拖过去看曲线怎么爬升。

这个项目把这些能动手的课件收拢到一处，做成一个**可检索、可预览、可带走**的库：

- **找得到**——按学段、学科、章节浏览，也能直接搜关键词；
- **用得上**——点开就能在浏览器里操作课件，拖参数、切换视图、做题；
- **带得走**——一门课打包成一个 ZIP，拷到任何一台电脑上双击就能开，
  不联网也行；
- **说得清**——每一门课件的作者、来源、许可协议都在库里的《许可与署名》页
  和对应目录的 `NOTICE.md` 中逐条记录。

换句话说：**把散落在各处的优质互动课件，收进一个能检索、能预览、能离线使用的库，
并把每份素材的出处交代清楚。**

## 库里有什么

| | |
| --- | --- |
| 收录总数 | 1488 份（课件 1478 门 + 安装包与源码 10 份） |
| 覆盖学段 | 小学 · 初中 · 高中 |
| 主要学科 | 物理 924 · 数学 251 · 化学 109 · 生物 43 · 地理 39 · 英语 29 |
| 课堂互动 | 课堂小游戏 22 · 语文 14 · 班级管理 12 · 历史 10 · 编程 8 |
| 教学资源 | 教学工具 7 · 开源项目 3 · 美术 4 · 科学 7 · 音乐 1 等 |
| 形态 | 单文件 HTML 课件、3D 交互仿真、积木编程课、安装包、源码仓库 |
| 离线 | 全部资源随课件一起存放，断网可完整运行，页面不请求任何站外地址 |
| 体积 | 成品约 4.9 GB / 1.8 万个文件 |

收录的东西分三类：**单文件交互课件**（双击即开，含 3D 实验室仿真与
积木编程课）、**教学工具**（Windows / macOS / Android 安装包，一个版本
一个下载链接）、**开源项目**（给出源码仓库入口，能打包的再附一份源码包）。
所有页面的加载动画、页签图标与版权说明都做过统一改写，去掉了登录、付费
与统计脚本，外部字体、脚本和图片全部本地保存。

其中班主任系统对应公开源码仓库
[`teacher-work`](https://github.com/zhaosenlin12-creator/teacher-work)
（Vue3 + Vite + NestJS + SQLite），库里单独留了一条源码入口，从详情页可以直接点过去。

## 先看一眼

成品是纯静态目录，任何静态服务器都能跑起来。本地预览：

```powershell
node tools/static/serve-static.mjs --root dist --port 4180
```

打开 <http://127.0.0.1:4180/>。

也可以直接双击根目录的 **启动课件库.cmd**：已经在跑就把浏览器打开过去，
没在跑就把它叫起来，等它能应答了再打开浏览器。关掉它用
`node tools/launch-library.mjs --stop`。

> 仓库里不包含课件本体（成品约 3.5 GB，不适合进版本库）。
> 拿到成品目录后，用上面的命令起本地预览即可；
> 想要自己重新出包，见下面《从源码出包》。

## 仓库里有什么

| 目录 | 内容 |
| --- | --- |
| `site/` | 站点外壳：首页、目录、预览器、下载面板、样式与脚本 |
| `catalog/` | 目录数据（`catalog.json`）：1488 份资源的元信息与来源标注 |
| `tools/` | 出包、修补、验收的全部脚本，只用 Node 自带模块 |
| `deploy/` | 发布用的服务器配置样例与部署指南 |
| `receipts/` | 最近一次全库验收留下的记录（结果都是真跑出来的） |
| `docs/` | 赛事文档等对外资料 |

技术上是三段：**纯静态的前端外壳** + **一份目录数据** + **一层工具链**。
没有后端，没有数据库，没有登录，没有构建依赖——`git clone` 完直接 `node` 就能跑工具。

## 从源码出包

出包需要课件原始素材与本地服务（单独归档，不进仓库）：
`tools/export-static.mjs` 从本机 `127.0.0.1:4173` 把每门课件取下来打包，
这个服务不在仓库里，所以完整出包只适合维护者。
只想改外壳或工具链的话，拿到一份现成的 `dist/` 就能开始。

素材与服务就位后：

```powershell
node tools/sync-shell.mjs                                # 把 site/ 的外壳同步到素材里
node tools/export-static.mjs --out dist --slim           # 出成品
node tools/remove-dead-program-assets.mjs --fix          # 去掉抓取时留下的死文件
node tools/prune-empty-dirs.mjs --root dist --fix        # 去掉空目录
node tools/fix-download-paths.mjs --root dist --fix      # 改掉下载清单里写坏的路径
node tools/fix-course-launchers.mjs --root dist          # 课件的启动脚本：已在跑就直接打开
```

`--slim` 会把各门课件里重复的那份素材收进 `dist/shared/`，只留一份；
字节一样却存了两遍的，改成硬链接，磁盘上同样只占一份。
1488 份资源原本 7.1 GB 以上，成品约 4.9 GB，课件照旧能打开、能下载。

出包之后跑一遍验收，把验收里报出来的缺文件放回课件自己的目录：

```powershell
node tools/check-static-site.mjs --base http://127.0.0.1:4180 --cdp 9333 --out receipts/static-site.json
node tools/restore-missing.mjs --root dist --receipts receipts/static-site.json
```

有的课件会在运行的时候才去找某张图，这种名字静态看不见，
只有跑起来才会露出来。`restore-missing.mjs` 照着验收记录把它们放回去，
一个字都不差地放，放完再验一遍就干净了。

打成发布包（包解开就是能直接发布的那一层）：

```powershell
node tools/pack-static.mjs --root dist --out <放包的地方>
```

## 发布

成品是**纯静态**的：没有后端、没有数据库、没有登录，
里面所有地址都是相对的，放到哪个路径下都能打开。

推荐做法只有一种：**把成品目录原样放到对象存储或静态托管服务上**。
内容体积大、更新不频繁，这种托管方式一次只传变化的文件，
也不用准备服务器。前面挂一层 CDN 就更省带宽。

三步：

1. **出包**——`node tools/export-static.mjs --out dist --slim`，得到成品目录；
2. **上传**——把整个目录传上去（对象存储可用
   `node tools/upload-oss.mjs --root dist --prefix <前缀> --skip-unchanged --clean`）；
3. **验收**——对发布地址跑一遍下面的验收脚本，确认每一门课件都打得开。

完整的上传与验收步骤见 [deploy/部署指南.md](deploy/部署指南.md)。

## 验收工具

这一层是这个项目的重点：课件多到靠人点是点不完的，靠脚本逐门跑。

| 脚本 | 查什么 |
| --- | --- |
| `check-static-site.mjs` | 逐门课件在线预览是否正常、有无缺文件 |
| `check-course-health.mjs` | 逐门课件能否打开、控制台有无报错 |
| `check-shell-ui.mjs` | 目录、筛选、搜索、打不开时的路由 |
| `check-download-manifests.mjs` | 下载清单里的地址有没有写坏 |
| `check-live-downloads.mjs` | 发布地址上，清单里的每个文件都取一遍 |
| `check-course-launchers.mjs` | 启动脚本：双击能开、重复双击只起一个 |
| `check-oss-mirror.mjs` | 远端与本地的文件逐一对照 |
| `check-cache-freshness.mjs` | 线上发的是最新版还是旧版 |
| `check-covers.mjs` | 每一门课的封面图在不在 |
| `check-font-links.mjs` | 样式表和字体地址有没有断链 |
| `fix-shared-refs.mjs --dry` | 有没有地址跑出课件目录 |

常用写法：

```powershell
node tools/check-static-site.mjs --base http://127.0.0.1:4180 --cdp 9333
node tools/check-course-health.mjs --base http://127.0.0.1:4180 --cdp 9333
node tools/check-shell-ui.mjs --base http://127.0.0.1:4180 --cdp 9333
node tools/check-download-manifests.mjs --root dist
node tools/check-oss-mirror.mjs --root dist --prefix <前缀>
```

最近一次全库验收的结果放在 `receipts/`：1487 份资源有 1486 份通过，
1 门老课件在并发验收下偶发图形提示报错，单独复验 4 次均通过；
随后新增的融合大作战 3.0 单独验收通过，站外请求 0。

## 许可与署名

课件由本项目**整理、再创作**而成，整理完成的作品公开给大家使用。
品牌为乐启享。

每一份素材的来源、许可与署名，逐条写在对应来源目录下的 `NOTICE.md` 里，
目录数据的 `author` / `license` / `sourceUrl` 字段也记着同样的信息。
仓库根目录的 [NOTICE.md](NOTICE.md) 写明了哪一部分适用 MIT 许可、
哪一部分沿用原作者的许可。请一并保留这些说明。

页面上的《许可与署名》列出了完整的来源清单。

## 参与共建

欢迎补充课件、修正目录信息、改进工具链。动手之前可以先看：

- [NOTICE.md](NOTICE.md)——收录素材时必须遵守的许可约定；
- `receipts/` 里的验收记录——改完之后照着同样的脚本跑一遍，数字说话。

新收录的课件请在对应来源目录下放一份 `NOTICE.md`，写清作者、许可和出处，
并在 `catalog/catalog.json` 里补上 `author` / `license` / `sourceUrl`。

## 许可

站点外壳、目录数据与工具链以 [MIT 许可](LICENSE) 发布。
收录的课件与素材沿用各自的原许可，详见 [NOTICE.md](NOTICE.md)。
