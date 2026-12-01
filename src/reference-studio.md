# 六款试玩与原工程对照

工程路径均相对于本机的 `/Users/Admin/Desktop/CompanyGames`。试玩逻辑位于 `src/studio.js`，每款只内联 `src/puzzle-art/<mode>/` 下自己的图像。原作是 Unity 的两款在下文单独标明引擎。收纳和合成的说明见 [Tidy Mania 与 Slim Fit Studio](reference-room.md)。

## Sugar Trip

- **依据**　Unity 工程 `SugarCandy/Assets/SweetSugar/Scenes/game.unity`；`Resources/Levels/Level_1.asset`、`Level_2.asset`、`Level_3.asset`、`Scripts/Blocks/Square.cs`、`Scripts/TargetScripts/SugarSquare.cs`、`JellyBlock.cs`、`Scripts/Items/ItemStriped.cs` 均位于 `SugarCandy/Assets/SweetSugar/` 下。配置中的方格类型 0、1、2、6 分别是空洞、普通格、糖块和果酱格。
- **关卡**　第一关采用原 8×8 去四角盘面，中央原位的 16 块糖需要在其位置发生消除，限 31 步。第二关保留原第 2 关最后一个 7×7 子盘及果酱位置：消除组接触果酱，会把果酱铺到该组的普通格，限 25 步。第三关使用原 8×8 轮廓、29 步和按颜色收集的目标，选取三个目标颜色，各 25 颗。
- **操作与反馈**　触摸交换相邻糖果或依次点选，不能成线则回弹。连续消除会重力掉落、重新补色、继续判定。四连可生成会随糖果一起掉落的横纹或竖纹糖。后续消除命中条纹糖会清除对应整行或列。糖果、条纹糖、糖块、果酱及目标栏均取自 `Textures_png/Items` 和 `Textures_png/Game gui`。
- **精简**　第二关从原多子盘选取一个；第三关减少同时追踪的颜色目标。保留基础匹配和条纹连锁，未移植全部特殊糖组合、地图、商店或养成系统。起盘与补位使用可重复验证的随机种子。

## Jelly Smash

- **依据**　Cocos 工程 `SweetMatch/SweetMatchClient/assets/scene/map.scene`、`assets/levels/1.json`、`3.json`、`25.json`、`assets/script/const/levelConfig.ts`、`assets/script/game/logic/gameLogic.ts` 和 `assets/script/game/ui/gameViewCmpt.ts`。实际步数按 `setLevelInfo` 的规则由配置减 10；普通颜色目标按 `getLevelTargetCount` 增加 10，有独立处理的障碍物取原数量。
- **关卡**　三个原关分别映射到试玩 1、2、3，棋盘均为 9×9。第一关 14 步收集 30 个类型 2 的棋子；第二关 17 步收集 25 个类型 2 及 30 个类型 1 的棋子；第三关 20 步破除 32 块饼干。饼干使用原作类型 201，依原逻辑在中央按列排列。清除四邻格中的普通棋子才会击碎相邻饼干，饼干之间不会自行传播消除。
- **操作与反馈**　可以拖动或相邻点选；匹配后的落点、补位及连锁由当前盘面计算。使用原 `assets/res/ui/Sprite/item/icon/201.png`、`item/partical/201.png` 和棋子贴图显示饼干、破碎效果及目标颜色。补色按原作 `assets/script/game/ui/item/gridCmpt.ts` 在五种普通颜色内均匀随机。`gameViewCmpt.ts` 的 `addScoreByType` 从每关 `blockRatio` 读取各色积分，试玩按此更新目标栏分数。
- **精简**　保留收色、邻消、步数与目标判定。舍去选关地图、独立道具商店及社交功能，起盘采用种子避免无解开局。

## Puzzle Grid

- **依据**　Cocos 工程 `Sudoku/assets/scenes/main.fire`、`assets/scripts/Core/Generator.js`、`Core/Sudoku.js` 和 `GameBoard.js`。生成器为 9×9，3×3 分宫。`GameBoard` 选格时高亮同行、同列和同宫，错误填数显示红色并可继续修改，撤销可以还原先前格值。
- **试玩**　三关都在原生成器的九宫局面上进行。第一关在原 easy 局补入部分正确数字，保留 9 个空格；其余两关分别保留原 easy 的 19 个空格和 medium 的 28 个空格。玩家可填数字、重选已填格、擦除和撤销。只有整盘与答案一致才结算，不设人为的错误次数上限。
- **美术与精简**　高亮格、底板和撤销图标来自 `Sudoku/assets/resources/home`。保留数字输入及原校验逻辑，不接成绩上传。

## Number Merge

- **依据**　Cocos 工程 `Peak2048/assets/scenes/two2048/two048Game.scene`、`assets/two048/two048GameConfig.json`、`assets/scripts/two2048/Two048GameManager.ts` 和 `Two048Score.ts`。原作使用 4×4 棋盘，每次有效滑动后出新块，2 和 4 的概率为 90% 和 10%；同一块一轮只参与一次合并。一次滑动合并两组的积分乘 1.5，三组及以上乘 2。
- **试玩**　从两个 2 开始，可以四向滑动、用方向键操作或按屏幕方向按钮；滑动动画、合并弹跳、新格弹出和积分与真实落点同步。初两关提供 64、256 的练习里程碑并允许点击 **Keep this board · reach 2048** 继续当前棋盘和积分；第三关直接达成原目标 2048。无可行滑动时失败。撤销一步恢复棋盘、步数和积分。
- **美术与精简**　数字 2 至 2048、空格、底板和分数卡均来自 `Peak2048/assets/two048/images`。不接排行榜；试玩仅保留撤销，未移植其他道具。

## Bay Exit Logic

- **依据**　Unity 工程 `ParkInc202x/Assets/Project Data/Game/Scenes/Game.unity`。三张原局分别来自 `Assets/Project Data/Content/LevelSystem/Levels/Level_006.asset`、`Level_002.asset`、`Level_001.asset`。读取每个车辆和路障的 `element` GUID、`position` 和 `angle`，再由对应 `Movable Objects` 或 `Obstacles` 定义解析尺寸。旋转后的占地按 `Game/Scripts/Level Database/FieldElement.cs` 的 `GetGridCells` 转换。
- **操作与判定**　依 `Game/Scripts/Controllers/MovableController.cs` 的 `TryMove`，车辆能沿自身轴线前进或倒车。碰到车、围栏、锥筒等会停在阻挡前的最后一个可达格，玩家可继续尝试。离开停车场的车辆被移除，全车驶离才过关。三关分别有 4、5、5 辆车，棋盘为 20×15、18×15、18×18。
- **美术与精简**　俯视车辆、锥筒、消防栓、垃圾桶、信箱及围栏取自 `Game/Textures/Editor`。增加点击前进与键盘沿轴移动；将原 3D 刚体接触投影到二维占格，不播放驶离后的场外道路镜头。

## Idle Tycoon

- **依据**　Cocos 工程 `GlobalTycoon/assets/resources/main.fire`、`assets/scripts/hall/game/StoreComponent.ts`、`StoreOperation.ts`、`ClerkComponent.ts` 及 `assets/resources/langjson/en.json`。店铺按生产周期产生收益，无店员时到点需手动领取；雇用店员会自动收款并继续下一个周期。原店名依次是 Sweet Beverage、Kika Toys、Fortune Express。
- **试玩**　玩家可以看每家店的生产进度、点选建筑领取已完成的收入、提升店级、雇人和开放新店。雇人后不用反复点收款，等待即可积攒下一次投资所需资金。三关分别经营 1、2、3 家原店，以相应店级和自动经营作为关卡目标。没有班次数、硬币上限或超时失败。
- **美术与精简**　店铺使用 `assets/resources/main/store_icon/store_icon1–3.png`，店员使用 `assets/popup/shop/clerk`，地图使用 `assets/popup/map`。试玩缩短经营周期、简化价格和解锁条件；现金和生产留在本关，不接服务器、离线收益申领或商业化系统。

## 验证入口

在构建后的仓库根目录运行 `node src/verify-studio.cjs`，会通过可见操作完成上述 18 个关卡，同时验证 2048 两个练习里程碑的同盘继续。运行 `node src/verify-touch.cjs` 可在 360×640 和 640×360 下用 Chrome 原生触摸事件检查六款输入。测试使用加速动画，真实目标和判定不变。
