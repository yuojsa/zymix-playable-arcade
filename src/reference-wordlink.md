# Word Link Puzzle 源码与网页对照

参考工程是 `WordLinkPuzzle/WordLinkPuzzlePlayableAd`，其 `project.json` 记录 Creator 2.4.8。下表路径相对该工程，完整游戏的词表路径单列。

| 环节 | 源文件 | 网页处理 |
| --- | --- | --- |
| 开场 | `build-templates/web-mobile/index.html`、`style-mobile.css`、`splash-logo.png`、`splash.jpg` | 在临时构建副本中覆盖这四个模板文件再打包。启动木纹与场景的 `assets/texture/bg.jpg` 逐字节相同。插件按单文件已解析的位置推进进度，随后由场景加载进度接手。 |
| 主场景 | `assets/Main.fire`、`assets/scripts/PlayableGame.ts`、`assets/scripts/Hud.ts` | 复用已编译的 Cocos 场景、阶段控制与 HUD。主场景已有 Board/Grid、Theme/Bridge、Ambient 和 Fx 等节点。浏览器在此基础上提供关卡直达、续玩与分享。 |
| 连词操作 | `assets/scripts/LetterWheel.ts`、`assets/prefabs/Line.prefab` | 手指划过字母形成有序路径，退回上一个字母能撤销最后一次选择，松手提交。网页的 Pointer Events 适配保留原轮盘的命中、选择、绘线与提交逻辑。 |
| 字母落位 | `assets/scripts/CrosswordBoard.ts`、`assets/prefabs/CrossCell.prefab`、`assets/prefabs/FlyTile.prefab`、`assets/scripts/FxLayer.ts` | 复用原填字格和飞字预制体，字母从所选轮盘块飞往对应的棋盘格；命中反馈随落位播放。 |
| 关卡表现 | `assets/scripts/LevelTheme.ts`、`assets/scripts/PlayableGame.ts`、完整游戏的 `WordLinkPuzzle/assets/resources/json/levels.json` | 保留原试玩三关的教学、片场和过桥场景。额外六关选用完整游戏第 22、39、43、53、55、118 关词表，为浏览器填字盘编排交叉位置。 |
| 转化与结果 | `assets/scripts/ZymixBridge.ts`、本仓库 `src/wordlink-web.js`、`src/wordlink.py` | 网页直接完成提示、续玩、重试与结算。下载和分享都由玩家主动发起，分享包含当前关号。 |

Word Link 直接运行 Cocos Web Mobile 构建。其它游戏的轻量实现与原工程之间的对应关系见同目录的逐款分析。
