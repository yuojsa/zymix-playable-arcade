# 益智试玩与原工程对照

原工程路径相对于 CompanyGames。试玩逻辑在 `src/games.js`，内嵌贴图在 `src/puzzle-art/`。试玩采用浏览器原生触控、DOM 或 Canvas 重写，并压缩了局面规模。以下分别列出规则来源及保留的差异。

| 游戏与工程 | 对照文件 | 试玩规则和取舍 |
| --- | --- | --- |
| ZYBlock · TianJingGames/ZYBlock | `assets/App/BlockPuzzleScene/BlockPuzzle.ts`、`BlockPuzzleDataConfig.ts`、同目录 `UI/UIDockItem.ts`、`AutoAtlas/game_block_normal.png` | 8×8 木盘，玩家自由选择并拖入三个形状，补满横行或竖列消除。计分考虑方块数、清线数与连续清线。达到练习分数后可以留在原盘继续，或主动切换练习。全部候选形状均无处可放时结束。三个起手盘与发牌序列按短试玩编排。 |
| Falling Block · CDBlockBlast | Unity 工程 `Assets/BlockPuzzleGameToolkit/Scripts/Gameplay/ShapeDraggable.cs`、`Scripts/Gameplay/Managers/TargetManager.cs`、同工具包 `Resources/Levels/Level_1.asset` 至 `Level_3.asset`、`Sprites/items/Collectable Items/item-1.png` | 采用自由拖放的拼块规则。后两关在满行满列被清除时收集指定宝石。压缩目标数量、候选池与关卡布局。 |
| Blox Blitz · BloxBlitz | `assets/SYYBlockPuzzlek1/resources/data/LevelConfigGameL6.json`、`assets/SYYBlockPuzzlek1/scripts/ShapeClearUtil.js`、`assets/resources/prefabs/boardLineColor/board_cell.prefab` | 原关卡配置依次要求得分、收集一种、收集两种颜色，试玩保留顺序及对应消除条件，采用较低目标。复用原工程不同色块，缩短局面。 |
| Water Sort · CocosSortWaterFix | `assets/game/conf/levelConf.json`、`assets/game/_script/GameCtrl.js`、`assets/game/_script/BottleItem.js`、`assets/game/prefabs/bottle_item1.prefab` | 两次点选倒水，空瓶或顶层同色可承接，倒出连续的同色层并受容量限制。首关取原配置五个非广告瓶；纯色满瓶封盖，保留一步撤销。后两关用短局配色，省略增瓶与后续瓶列。 |
| Zen Screw · ZenScrew/ZenScrewClient | `assets/scripts/PinAction.ts`、`CatAction.ts`、`EmptyHoleAction.ts`、`LayerCatAction.ts`，同工程 `assets/Bundles/bundle/Preload/Prefabs/lvl_1.prefab`、`assets/resources/images/p_imgs.plist` | 取可见螺丝，匹配颜色进盒，凑三颗换盒，其余占暂存孔；新盒接收暂存中的同色螺丝。板上的螺丝取尽后板脱落，孔满失败。原图集提供螺丝、板、孔和盒的画面。试玩使用单活动盒与较小的分层板组，矩形遮挡替代原物理板。 |
| Yarn Painting · YarnPainting | `assets/_script/YarnPaintingGameLogic.js`、`YarnPaintingBox.js`、`YarnPaintingRope.js`，同工程 `assets/bundleYarnPainting/yarnPainting/levels/level4.prefab`、`atlas/yarn.plist` | 点击露出的线团，匹配当前线盒或者进入等待位，三个同色线团触发自动刺绣。等待位满时失败。试玩用一个活动盒、四个等待位与分列叠放的线团，以分段显现原作插画呈现绣制进度。 |
| SheepSheep · SheepSheep | `assets/scripts/crushArea.js`、`assets/scripts/gameLayer.js`、`assets/scripts/chessboard.js`、`assets/resources/data/levelConfigData.json`、`assets/main/blockPrefab.prefab` | 上层交叠牌阻挡下层牌，点可拿牌进入七槽。相同图案相邻插入，三个移除，未消去且七槽占满则失败。三个短布局使用原工程图案，压缩牌量。 |
| TrioPaws · TrioPaws | `assets/scrpit/scene/game/gameScene.ts`、`ballTs.ts`，同工程 `assets/scrpit/configs/guanqiaConfig.ts`、`gameConfig.ts`、`assets/bundles/prefabs/game/feiBallPre.prefab`、`chacaoBallPre.prefab` | 普通与优先生成队列补充掉落玩具，可直接点选看到的玩具。重力与碰撞会使邻近玩具重新滚落。七槽中同类三个消除，计时到或满槽失败，场地、两队列和槽均空才过关。使用原玩具贴图；以轻量圆形碰撞近似刚体，后两关减少玩具数。 |
| Fish Rescue · FishyRescue | `assets/Script/runPig.js`、`SlideRotate.js`、`Circle.js`，同工程 `assets/resources/config/runPigLvlData.json`、`runPigLvl.json`、`assets/remote/runPig/prefab/level/level1.prefab`、`level2.prefab`、`leveleasy1.prefab` | 鱼体绕其锚点旋转，鱼头在松手时吸附到可达圆点，再沿自身朝向尝试游出。其余鱼所占圆点阻挡路径。第一局保留原局四条鱼，第二、三局从原关分别抽七条和十条，保留这些鱼的位置、长度与初始角。Canvas 水景及回弹动画重新绘制，采用原鱼形和水景贴图。 |
| Mice in Line · MiceinLine | `assets/scripts/game/mouse.ts`、`hole.ts`，同工程 `assets/game/map/newmap-002.prefab`、`assets/game/game/mouse.prefab`、`hole.prefab` | 点击老鼠沿朝向移动，鼠洞用后消失，越界失败。第一局参考原三鼠位置量化到试玩网格，后两局加入斜向路径和用洞顺序选择。碰撞采用离散路径及回弹动画。 |
| Capybara Shuffle · CapybaraShuffle | `assets/resBundle/level/lv1.json`、`assets/scripts/view/GameView.ts`、`assets/scripts/game/element.ts`、`assets/game/avator_kpbl.prefab`、`assets/game/res/kpbl.png` | 水豚占据多格，点选后向前游，能出界则离池，前方有阻挡则在阻挡前停下。首关取原六只两格动物，后两关缩小布局。镜头正对池面，避免斜视透视使手机路径难以辨认，省略道具与复活。 |

## 验证方式

`src/verify-puzzles.cjs` 使用 Chromium 的移动视口与 CDP 触摸事件操作页面，按各模式完成三关。脚本覆盖手指拖入候选方块、木盘达标后继续同盘、倒水与封盖、触碰移动玩具、鱼体从中段绕锚点转动并松手、螺丝换盒和动物出场。
