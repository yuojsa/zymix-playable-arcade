# 六款动作试玩的原作依据

本页的原工程路径均相对于本机的 `CompanyGames/`。试玩实现位于本仓库 `src/action.js`，每款的精简美术在 `src/puzzle-art/<mode>/`。原项目的账户、排行榜、商品和宿主代码不随试玩分发。

## Pitch Rush

- `PitchRush/PitchPushClient/assets/scene/game.scene` 的操作区有射门、传球、冲刺和切换队员。 `assets/script/game/joy_stick.ts` 中，持球队员把球传给队友或沿面朝方向射出，无球跑动可冲刺，再次触发可铲球。 `assets/script/game/player.ts` 处理球员与足球的接触、控球转移和冲刺恢复。以上短路径均位于同一客户端。
- `assets/script/game/set_time.ts` 的正式赛从 3:00 开始，到哨时比分领先才获胜。试玩把时长压为 22、30、38 秒。三关从一名场上防守者递增到三名，保留另一名进攻队友和门将。球队传接、朝向射门、越过球门线、门将扑救、回追和抢回球都可操作。射门没有分区限制，平局按原项目结算未获胜。
- 球场、开球条、示范手、冲刺图标取自 `assets/images/texture/football_field_tex.png`、`assets/images/UI/Kick-off-blue.png`、`hand.png` 和 `botton/bt_sprint.png`。从 `assets/fbx/man1_idle.FBX` 的原网格烘焙球员和守门员，并按服装颜色区分队伍，前脸复用 `face_normal.png`。
- 简化了球队人数、自由球三维物理和对手战术。拖动或点地控制跑位及面朝方向；传球后跟随接球队员，单独的换人入口并入传球。无球点 Sprint 追球，再点可滑铲。

## Football One On One

- `FootballOneOnOne/FootballOneOnOneClient/assets/Scene/Main.fire` 挂 UI 容器，实际球场在 `assets/bundles/Game/prefab/ui/battleMap.prefab`。该预制体有地面、左右球门、足球和双方起点。 `assets/src/game/game/item/BattleControlBoard.ts` 将左右移动、跳、平踢、挑射和技能分开响应。
- `assets/src/game/game/role/RoleRender.ts` 根据脚/头接触决定能否对球施加冲量，平射和挑射的纵向速度不同。试玩以可滚动、反弹的独立球体实现，地面移动可把球向前顶，起跳改变头和脚的触球范围。 `assets/src/game/game/BattleMap.ts` 和 `Ball.ts` 给出双方先到 3 球或 90 秒到时结算的规则。试玩保留该规则，时间到比较比分；平局可重赛。
- `assets/bundles/Cfg/common/RoleInfoTemplate.json` 指定 Hassan（role_5）的技能为 `frozenRole`。 `SkillTemplate.json` 的 Frost 冷却 10 秒，`assets/src/game/game/skill/FrozenRoleSkillProcessor.ts` 将对方冻结 5 秒。试玩使用相同角色、时长和冷却。三关仅递增对手跑速、争顶和还击力度。
- 从 `assets/bundles/Common/role/juese5/` 和 `juese2/` 的 Spine JSON、atlas、PNG 离线烘焙角色姿态，使用原有 idle、run、jump_2、kick 动画帧；球和球门取自原地图资源。H5 使用二维碰撞近似原刚体，保留按住方向和另一指踢球的输入，也提供点击场地跑位。

## Press & Jump

- `JumpJump/assets/scenes/main.scene` 包含 `logic_layer` 与 `score_label`。 `assets/resources/scripts/LogicCtl.ts` 长按时累计蓄力、压扁角色和箱子，松开后朝下一箱跳跃；若仍落回脚下箱子，可以再跳。新箱子在左右上方生成，源实现按方向向量和随机距离布置。
- `assets/resources/scripts/HeroColliderCtl.ts` 使用中心区、普通着陆区和边缘碰撞体；`GameData.ts` 的 `computed_step_score` 对普通落点计 1 分，连续中心命中逐次翻倍。试玩区分落回原台、普通落点、中心落点和踏空失败。中心环、蓄力带与落地飘分给出即时反馈。原作的滑倒/踏空合并为掉落结算。
- 从 `assets/resources/images/ui.plist` / `ui.png` 的 `role.png` 取角色，从 `boxs.plist` / `boxs.png` 取六种平台。三段固定路线各 6、8、10 个平台，用固定间距与左右翻转代替每局随机出箱，目标平台静止。蓄力视觉带属于试玩教学。

## Woof Runner

- `Parkour/ParkourClient/assets/scenes/Game.scene` 的 RoadPoss 含 L/M/R。 `assets/scripts/Game/Player.ts` 实现跳、向下滑行/空中快落、撞车和接触金币；`assets/scripts/Game/Road/MovingCar.ts` 与 `StopCar.ts` 区分不同车辆。 `assets/scripts/Game/Road/RoadSpawner.ts` 负责组合路段。
- 采样 `assets/ab/game/road/traps/机关_障碍_01.prefab`、02、03、04、07、08、09。按每个嵌套 `PrefabInstance.propertyOverrides` 解析实际 x、z 位置和预制体 UUID，转成三条固定路线：01+02、03+04、07+08+09。保留车道和障碍顺序，将每组金币聚合为一个可收集金币。试玩以走完片段为完成条件，金币只计数，绝无金币配额。正面撞障碍结束；跳可越矮栏，下滑可过高架。
- 从 `assets/art/KG_pao/role/kugou_01.fbx` 配 `assets/res/animes/roleAnime/run.FBX` 离线渲染两帧背向跑姿；车辆、楼房来自同目录的 `car/kg_car_01.fbx`、`fangzi/kg_fangzi_01.fbx`、`kg_fangzi_03.fbx` 和各自贴图。金币来自 `assets/res/images/ui/end/coins.png`。H5 将三维透视改为逐深度绘制的二维精灵，车辆共用一种车型；不扩展原版无限路段、道具和侧撞缓冲。

## Prankbound

- `PrankBound/assets/Scene/1.scene`、`2.scene`、`3.scene` 含地图、角色、房门及移动按钮。 `assets/Scripts/Player/Player.ts` 在按下左右时移动、松开时停止，另一只手跳跃。试玩保持同一操作方式，站立时不会自己向前，左右可折返。
- 从三张地图的地面断口、普通怪、刺怪、弹跳怪、存档旗和 `NextDoor` 截取机制，缩短安全路面并调整到手机关卡的跳距。第三关使用 `assets/Scripts/map/FallStoneTrigger.ts`、`FallStone.ts` 的进入触发区 → 石块重力下落 → 碰撞伤害链路。原作第三关分批落石，试玩保留一块；敌人、旗与门按缩短后的路线重新摆放，并非逐砖复制整关。
- 角色和场景取自 `assets/Art/others/主角.png`、`assets/Art/map/` 的 ground、tree、cloudA、fallStone、存档点、tile_door，以及 `assets/Art/monsters/` 的普通怪和刺怪。过旗后自动从旗处重试，跳坑、避敌并进门通关。

## Alien Escape

- `ZOIEscape/assets/scenes/game.scene` 加载 `assets/prefabs/ui/gameUI.prefab`。原预制体含左/右预警、方块、角色、塔顶门和开门状态。 `assets/scripts/data/LevelData.ts` 通过 `assets/scripts/utils/Utils.ts` 的固定种子生成带方向、宽度、速度及节拍的波次。
- 实际运行该生成器，取原关 1、8、15 的前 8、10、13 波，保存每波的 type、dir、tiles、speed、speed2、delay。第 15 关样本含双向和火箭方块。 `assets/scripts/game/Tower.ts` 区分普通、快速、双向半块和中途点火的火箭；最后一层到位后开门，再由角色进门。试玩保留来向、宽度、加速差、跳跃判定、登层和开门走入出口，塔高到达边界时向上移镜头。
- 使用 `assets/prefabs/texture/skins/skin_0.png`、`prefabs/texture/bg/level_bg.jpg`、`textures/game/` 内 block、crate、warn、door、door_open。为触屏试玩放宽出块间隔，原相邻波的重叠飞行改为逐波处理。碰撞后可重试本段。

## 验证与包体

`node src/verify-action.cjs` 通过 Chrome 原生触摸完成每款的三个关卡，并操作结算主按钮。Prankbound 的测试保持一个触点持续按右，另一指独立点跳；方向、长按等用例还覆盖旋转屏幕与失焦恢复。素材按当前游戏内联到单文件，构建时使用 `window.firstFrameAssets` 等待当前动作场景的图片解码。
