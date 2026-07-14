# Fauna Tones — 听音训练游戏

> MTX-AI 编码营前热身任务 · 方向A：音乐主题小游戏

一个基于 Web Audio 的听音训练游戏。24 种动物各代表一个音符，通过"听音辨音"和"和弦实验室"两种模式帮助玩家训练音乐听力。

## 快速开始

直接用浏览器打开 `index.html` 即可运行。需要网络加载两个 CDN 资源：

- Google Fonts — ZCOOL KuaiLe 字体
- Tone.js 14.8.49 — Web Audio 合成器

## 文件结构

| 文件         | 行数   | 职责                         |
| ------------ | ------ | ---------------------------- |
| `index.html` | 185 行 | HTML 结构 + CDN 引用         |
| `style.css`  | 364 行 | 全部样式、动画、响应式       |
| `script.js`  | 715 行 | 游戏逻辑、音色合成、事件绑定 |

## 技术栈

| 层级     | 选型                                                         |
| -------- | ------------------------------------------------------------ |
| 音频     | Tone.js PolySynth → FMSynth（音乐盒音色），harmonicity=3, modulationIndex=12 |
| 字体     | ZCOOL KuaiLe（手写绘本风）                                   |
| 布局     | CSS Flexbox，单列居中，max-width 560px                       |
| 状态管理 | 纯 JS 全局对象（`state` / `chordState`）                     |
| 动画     | CSS `@keyframes`（sing/floatNote/popIn/fadeIn）              |

## 数据模型

### ANIMALS — 24 个音符 → 24 种动物

```js
{ n: 'C3',  name: '大象', emoji: '🐘' }   // C3-B3：大型动物（低八度）
{ n: 'C#3', name: '老鼠', emoji: '🐭' }
// ...
{ n: 'C4',  name: '猫',   emoji: '🐱' }   // C4-B4：小型动物（高八度）
// ...
{ n: 'B4',  name: '鹦鹉', emoji: '🦜' }
```

`ALL_NOTES` 从 ANIMALS 的 `n` 字段提取，顺序即 ANIMALS 定义顺序。

### CHORD_PATTERNS — 12 种和弦模式

```js
{ name: '大三和弦 (Major)',     intervals: [0,4,7]     } // 三和弦 × 6
{ name: '小三和弦 (Minor)',     intervals: [0,3,7]     }
{ name: '增三和弦 (Augmented)', intervals: [0,4,8]     }
{ name: '减三和弦 (Diminished)',intervals: [0,3,6]     }
{ name: '挂四和弦 (Sus4)',      intervals: [0,5,7]     }
{ name: '挂二和弦 (Sus2)',      intervals: [0,2,7]     }
{ name: '属七和弦 (Dom7)',      intervals: [0,4,7,10]  } // 七和弦 × 6
{ name: '大七和弦 (Maj7)',      intervals: [0,4,7,11]  }
{ name: '小七和弦 (Min7)',      intervals: [0,3,7,10]  }
{ name: '减七和弦 (Dim7)',      intervals: [0,3,6,9]   }
{ name: '小大七和弦 (mMaj7)',   intervals: [0,3,7,11]  }
{ name: '增七和弦 (Aug7)',      intervals: [0,4,8,10]  }
```

### NOTE_TO_SEMITONE — 音符 → 半音映射

运行时生成，范围 C2-B5，将音符名映射到绝对半音数，供 `recognizeChord()` 计算音程间隔。

### getLevelConfig(level, qIndex) — 关卡配置

| Level | 音域              | 同时辨识音数       | 说明         |
| ----- | ----------------- | ------------------ | ------------ |
| 1     | 7 白键 (C4-B4)    | 1                  | 入门         |
| 2     | 7 白键            | 2                  |              |
| 3     | 7 白键            | 3                  |              |
| 4     | 12 全键 (含黑键)  | 1                  | 进阶         |
| 5     | 12 全键           | 2                  |              |
| 6     | 12 全键           | 3                  |              |
| 7     | 24 全音域 (C3-B4) | qIndex<2→1, else→2 | 挑战（混合） |
| 8     | 24 全音域         | 2                  |              |
| 9     | 24 全音域         | 3                  |              |
| 10    | 24 全音域         | qIndex<2→3, else→4 | 高手（混合） |
| 11    | 24 全音域         | 4                  |              |
| 12    | 24 全音域         | 5                  |              |

## 屏幕 / 路由

所有页面通过 `showScreen(id)` 切换 — 移除 `.active` + 给目标添加 `.active`。

| 屏幕 ID                     | 用途                                                 |
| --------------------------- | ---------------------------------------------------- |
| `screen-start`              | 首页，两个模式 tab 切换说明，一个"开始游戏"按钮      |
| `screen-levels`             | 听音辨音 → 四大关卡分类卡片（入门/进阶/挑战/高手）   |
| `screen-level-detail`       | 具体关卡列表（每组 3 个 level），点击直接开始        |
| `screen-game`               | 游戏主界面：顶栏 + 动物展示区 + Play 按钮 + 钢琴键盘 |
| `screen-gameover`           | 游戏结束界面：最终分数 + 重新挑战 / 返回首页         |
| `screen-chord`              | 和弦实验室主界面：动物网格 + 确认 + 查看答案         |
| `chord-result` (overlay)    | 和弦结算弹窗：结果 + 继续尝试本题 / 下一题           |
| `chord-reference` (overlay) | 和弦参考表弹窗（💡 提示按钮触发）                     |
| `level-complete` (overlay)  | 关卡完成弹窗：星级 + 选择关卡 / 继续下一关           |

## 游戏状态

### Part 1 听音辨音 — `state` 对象

```js
state = {
  level: 1,              // 当前关卡
  score: 0,              // 累计答对数
  lives: 3,              // 生命值（答错扣 1，归零游戏结束）
  currentAnimals: [],    // 当前题目涉及的动物对象数组
  answered: false,       // 是否已答题（防重复）
  questionsInLevel: 0    // 当前关卡已答题目数（每 5 题升级）
}
```

### Part 2 和弦实验室 — `chordState` 对象

```js
chordState = {
  animals: [],           // 本轮显示的动物数组（4-6 只）
  selected: Set,         // 用户已勾选的音符名
  roundNum: 0,           // 已玩轮数
  answer: { notes, name, intervals, root },  // 正确答案（必定包含一组和弦）
  answerRevealed: false  // 是否已查看答案
}
```

## 核心逻辑

### 听音辨音流程

1. `startGame(startLevel)` — 初始化 Tone.js synth，重置 state，进入游戏
2. `nextRound()` — 根据 level 配置随机抽取动物 → `renderAnimal()` + `renderKeyboard()`
3. 玩家点击 Play → `synth.triggerAttackRelease(notes, '1.2n')` 播放 + CSS 唱歌动画
4. 玩家点击琴键 → `onKeyClick()` 分发到单音/多音处理
5. 单音正确 → score+1，Q+1；错误 → lives-1
6. 多音：选满所有正确音才判定正确（选错音短暂红色闪烁后清除）
7. 每 5 题升级 → `showLevelUp()` 弹窗
8. lives=0 → `gameOver()`

### 和弦实验室流程

1. `startChordRound()` — **先随机选一个和弦模式 + 有效根音**，算出和弦音放入动物池，再补随机音凑够 4-6 只，打乱顺序
2. `renderChordGrid()` — 渲染动物卡片（emoji + 音符名 + check circle）
3. 玩家点击动物 → `playChordNote()` 试听；点击 check circle → `toggleChordSelect()` 勾选
4. 至少选 2 个音后确认按钮启用
5. 点击确认 → `recognizeChord()` 匹配 12 种和弦模式 → 弹窗显示结果
6. 答对自动播放和弦（`synth.triggerAttackRelease(selectedNotes, '1.5n')`）
7. 弹窗可选"继续尝试本题"（同一组动物）或"下一题"（新轮次）
8. 💡 查看答案 → 正确动物金色高亮 + 底部显示和弦名和组成音
9. 💡 提示 → 弹出和弦参考表（12 种和弦的类型/音程/名称）

### recognizeChord(notes) 算法

1. 将音符转为半音数，排序
2. 以最低音为根音计算所有音程间隔
3. 遍历 CHORD_PATTERNS，比较间隔数组（模 12）
4. 完全匹配且音符数一致 → 返回和弦信息

### 键盘渲染策略

- 白键固定 48px 宽 + 3px 间隙 = 51px/键
- 黑键 30px 宽，绝对定位：`left = whiteIdx × 51 + 34.5`
- 只渲染当前关卡允许的音域范围
- 全音域时 `.keyboard-area` 支持横向滚动（`overflow-x: auto`）

## 样式架构

### CSS 变量

```css
--paper / --paper-dark  /* 纸色背景（手绘绘本风） */
--ink / --ink-light     /* 墨水色文字 */
--orange / --green / --blue / --pink / --yellow / --brown / --purple  /* 主题色 */
--sand                   /* 沙色（按钮浅底色） */
--correct / --wrong      /* 正确/错误反馈色 */
```

### 动画

| 动画名      | 用途               | 时长  |
| ----------- | ------------------ | ----- |
| `sing`      | 动物唱歌时缩放弹跳 | 0.8s  |
| `floatNote` | ♪ 音符飘起消失     | 1.2s  |
| `popIn`     | 弹窗弹出缩放       | 0.45s |
| `fadeIn`    | 遮罩淡入           | 0.3s  |

### 响应式

`@media (max-width: 480px)` 缩小钢琴键尺寸和动物 emoji。

## 关键设计决策

1. **和弦实验室保证有答案** — 每轮先从 CHORD_PATTERNS 随机选一个模式 + 有效根音，确保图中必定含至少一组可识别和弦，再补随机音

2. **首页单页切换** — 听音辨音/和弦实验室在同一页切换说明文字（`mode-desc-ear` / `mode-desc-chord` 显示/隐藏），不再跳独立页面

3. **和弦结果不自动换题** — 确认后弹窗有"继续尝试本题"（reset selected，同一组动物）和"下一题"，让玩家可以反复尝试

4. **答对自动播和弦** — 确认时若 `recognizeChord` 返回非 null，自动 `triggerAttackRelease` 播放选中音符 1.5 秒

5. **退出/返回路径** — 游戏内退出→关卡选择页；和弦实验室返回→首页；游戏结束→首页或重新挑战；关卡完成→关卡选择页或继续下一关

6. **生命系统** — 答错扣命，留 1 命即可继续；归零显示最终分数，可重新挑战或返回

## 项目信息

- 截止时间：7 月 19 日 23:59
- 交付：index.html + style.css + script.js + README.md + 复盘文档，打包 ZIP < 50MB
