# ZYMIX Arcade

[打开试玩合集](https://yuojsa.github.io/zymix-playable-arcade/) · [下载 ZYMIX](https://www.zymix.ai/en/download/)

从 36 款游戏资料中匹配了 26 个有本地参考工程的条目。首页支持分类筛选、精选轮换和单款直达。每款试玩都是一个独立 HTML，下载按钮用普通链接或网页导航直达 ZYMIX 英文下载页。

## 关卡与来源

Word Link Puzzle 复用 Cocos 场景、音乐和划词转盘，保留原试玩三关，并从主游戏关卡表选取六组词表扩为九关。其余 25 款各有三个递进关卡，使用 Canvas 或 DOM 实现，玩法参照原工程，关卡布局和目标针对浏览器重新设计。玩家可以选关、续玩和重试，下载按钮由玩家主动点击。主站和多数游戏采用英文，Word Link 保留原中文界面。

| 试玩 | 参考工程 | 浏览器里的挑战 |
| --- | --- | --- |
| Pitch Rush | PitchRush | 跑位传球、抢断和射门 |
| Puzzle Grid | Sudoku | 4×4 入门和两盘 9×9 唯一解数独 |
| Number Merge | Peak2048 | 从两个小数字开始，三个目标依次为 8、16 和 32 |
| ZYBlock | TianJingGames/ZYBlock | 木块拼形清行 |
| Sort Water Fix | CocosSortWaterFix | 分瓶倒水，按颜色归位 |
| Dr. Screw | ZenScrew | 拆除露出的螺丝，逐层卸板 |
| Sugar Trip | SugarCandy（Unity） | 相邻糖果换位，完成两盘三消 |
| Jelly Smash | SweetMatch | 交换果冻消除目标 |
| Bay Exit Logic | ParkInc202x（Unity） | 按车辆朝向依次驶出停车场 |
| Falling Block | CDBlockBlast（Unity） | 在缺口放入方块完成消行 |
| Yarn Match | YarnMatch | 选取线轴，填完缝线图案 |
| Slim Fit Studio | SlimmingGym | 合并同级器材，完成升级 |
| Match My Sheep | SheepSheep | 清理顶层图案，暂存槽凑三消除 |
| Fish Rescue | FishyRescue | 调整鱼的朝向，选择畅通的水道放行 |
| Press & Jump | JumpJump | 按住蓄力，松开跳到目标平台 |
| Idle Tycoon | GlobalTycoon | 收取摊位收入并投资扩建 |
| Word Link Puzzle | WordLinkPuzzle/WordLinkPuzzlePlayableAd | 连线拼词、限时填盘，共九关 |
| Woof Runner | Parkour | 切换跑道躲避障碍 |
| Football One On One | FootballOneOnOne | 跑动争球、跳跃避铲、低射或挑射 |
| Prankbound | PrankBound | 把握时机跃过连续陷阱 |
| TrioPaws | TrioPaws | 挑选露出的玩具凑三消除 |
| Blox Blitz | BloxBlitz | 放置宝石方块清行 |
| Capybara Shuffle | CapybaraShuffle | 沿朝向依次放行水豚 |
| Mice in Line | MiceinLine | 在障碍间给老鼠清出进洞路线 |
| Alien Escape | ZOIEscape | 跳上交替飞来的方块，逐层登顶 |
| Tidy Mania | TidyMania | 按箱单收纳，管理暂存空间 |

资料表中的 Hero Merge Quest、Find a Bird、Hero Never Rushes、Seat Deduction、MosaicNibble、RampartForge、Camp Quill、Berry Bank Shot、Rill Root 和 Smelly Cat 未找到对应的独立源码，本次跳过。

## 本地运行与构建

已提交的网页可以直接用静态服务器运行。从仓库根目录执行：

```sh
python3 -m http.server 8000
```

浏览器访问 `http://localhost:8000/`。单独分享 `games/` 中任意一个 HTML 即可试玩。返回合集按钮使用相对路径，整站部署时应保留目录结构。

- `src/catalog.txt` 保存英文标题、参考工程、玩法类型和操作说明。
- `src/build_home.py` 生成首页，`arcade.css` 和 `arcade.js` 负责外观、筛选和精选切换。
- `src/trial.html` 是轻量试玩页面模板。`src/games.js`、`src/studio.js` 和 `src/action.js` 保存玩法逻辑。`src/puzzle-art/` 是构建时内嵌到对应网页的美术素材。
- `assets/` 包含首页按需加载的封面和本地字体。进入关卡后，图片、代码等资源从该款 HTML 读取。
- 修改后运行 `npm ci` 和 `npm run build`。构建会裁剪未引用代码，并检查轻量试玩的 HTML 不超过 2,000,000 字节。
- 单独重建 Word Link 时，运行 `python3 src/wordlink.py "/path/to/WordLinkPuzzlePlayableAd"`。需要参考工程内已有的 Web Mobile 构建和打包插件。脚本在临时副本中替换宿主桥及下载文案。
- 运行 `node src/verify-site.cjs` 可检查首页、包体和全部试玩在手机横竖屏的加载。需要 Puppeteer 和 Chrome，可用 `CHROME_BIN` 指定浏览器。

GitHub Pages 使用 main 分支根目录，整站无后端服务。

首页动效包含精选封面揭幕、视差、卡片滚入和筛选重排。系统开启减少动态效果时会关闭装饰动画。可运行 `node src/verify-motion.cjs` 检查快速切换与减少动态效果模式。动作、益智和经营等关卡可分别运行 `src/verify-action.cjs`、`src/verify-puzzles.cjs` 和 `src/verify-studio.cjs` 进行浏览器回归。
