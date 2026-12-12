import type { MessageCatalog } from './locale';

export const GUIDE_MESSAGES = {
  'FLIGHT MANUAL': ['フライトマニュアル', 'FLIGHT MANUAL'],
  '键盘操作提示': ['キーボード操作のヒント', 'Keyboard control hints'],
  '掌握你的方向': ['進む方向を自在に', 'Find your bearings'],
  '前后 / 平移': ['前進・後退 / 平行移動', 'Forward/back / Strafe'],
  '转向': ['旋回', 'Turn'],
  '升降': ['上昇・下降', 'Climb/descend'],
  '暂停 / 视角 / 投弹': ['一時停止 / 視点 / 爆弾投下', 'Pause / View / Drop bomb'],
  '机枪连射（守卫者）': ['機銃連射（ガーディアン）', 'Machine gun (Guardian)'],
  '守卫者：按住机枪连射，松开停止': ['ガーディアン：長押しで機銃を連射、離すと停止', 'Guardian: hold to fire the machine gun, release to stop'],
  '守卫者：瞄准与射击': ['ガーディアン：照準と射撃', 'Guardian: aim and fire'],
  '在机库选择 GUARDIAN 守卫者，使用机腹机枪练习打靶。按住 F、锁定鼠标视角后的左键，或长按射击按钮连射，松开即停。子弹从机腹下方的枪口射向屏幕中心准星所指的位置，可用鼠标或方向键调整视角，按 V 切换俯视瞄准或第一视角。每弹匣 40 发，每秒 24 发，用完自动装填 2.4 秒；保持按压会在装填后继续射击。每个靶标首次命中的基础分为 100 分，暂停或打开菜单会停止射击。守卫者使用机枪，其余六款使用炸弹。': [
    'ハンガーで GUARDIAN ガーディアンを選び、機体下部の機銃で標的射撃を練習します。Fキー、マウス視点をロックした状態で左ボタン、または射撃ボタンを押し続けると連射し、離すと止まります。弾は機体下の銃口から画面中央の照準が示す位置へ飛び、マウスや方向キーで視点を調整できます。Vで俯瞰照準やFPV視点に切り替えます。1弾倉40発、毎秒24発で、空になると2.4秒で自動補充します。押し続けると補充後に射撃を再開します。初めて命中した標的の基本点は100点で、一時停止やメニューを開くと射撃は止まります。ガーディアンは機銃、他の6機種は爆弾を使います。',
    'Select GUARDIAN Guardian in the hangar for target practice with its underslung machine gun. Hold F, the left mouse button with mouse look locked, or the fire button to shoot; release to stop. Bullets leave the underslung muzzle toward the point indicated by the center reticle. Aim with the mouse or arrow keys, and use V for top-down aim or FPV view. Each magazine has 40 rounds, fires 24 rounds per second, and automatically reloads in 2.4 seconds when empty. Keep holding to resume after reloading. The first hit on each target earns 100 base points. Pausing or opening a menu stops firing. Guardian uses the machine gun; the other six aircraft use bombs.',
  ],
  '手机上，守卫者的飞行画面左侧保留飞行手势，右侧「滑动瞄准」区域拖动调整准星；可同时按住底部射击按钮。瞄准区的按压不会让飞机自动加速。射击按钮松手即停；暂停后需要重新按住才能继续射击。底部面板保持紧凑，不遮挡飞行画面。': [
    'スマートフォンのガーディアンでは、飛行画面の左側で飛行ジェスチャー、右側の「スワイプで照準」エリアで照準を操作します。下の射撃ボタンを同時に押し続けられます。照準エリアを押しても機体は自動加速しません。射撃ボタンから指を離すと射撃が止まり、一時停止後は改めて押すと再開します。下部のパネルはコンパクトで飛行画面を遮りません。',
    'On phones, Guardian keeps flight gestures on the left side of the flight view. Drag in the right-side Drag to aim area to adjust the reticle while holding the fire button below. Pressing the aiming area does not accelerate the aircraft. Release the fire button to stop shooting; after a pause, press again to fire. The bottom panel stays compact and clear of the flight view.',
  ],
  '飞行操作指南': ['飛行操作ガイド', 'Flight controls guide'],
  '从第一步，到自由飞行。': ['最初の一歩から、自由な飛行へ。', 'From your first flight to free exploration.'],
  '关闭操作指南': ['操作ガイドを閉じる', 'Close flight guide'],
  '先试试辅助模式。机身会辅助稳住，松开按键会减速；有风时仍可能缓慢漂移，需要轻推反方向修正。': [
    'まずはアシストモードを試してください。機体が安定しやすくなり、キーを離すと減速します。風があると少しずつ流されることがあるため、反対方向へ軽く操作して修正します。',
    'Try Assisted mode first. It helps stabilize the aircraft and slows down when you release the keys. Wind can still cause gentle drift; use small inputs in the opposite direction to correct it.',
  ],
  '在机库里挑选飞行伙伴': ['ハンガーで飛行の相棒を選ぶ', 'Choose your aircraft in the hangar'],
  '点击页头当前机型名称，查看七款无人机的游戏同款 3D 缩略图和完整参数。选中机型后可拖动大图旋转，用滚轮或双指缩放，点击「复位」恢复完整视角。CINE 轻影适合低速近景，FLOW 自由式均衡灵活，RACE 疾风追求速度，RANGE 远行者适合平稳巡航；VECTOR 矢量与 FALCON 游隼在运动模式下可达 260 / 360 km/h，适合开阔地带高速飞行。辅助与运动的性能按钮仅用于预览，不会修改当前飞行模式。': [
    'ページ上部の機体名をクリックすると、7 機種のゲーム内と同じ 3D サムネイルと詳細仕様を確認できます。機体を選び、大きなプレビューをドラッグして回転、ホイールやピンチで拡大縮小します。「リセット」で全体が見える表示に戻せます。CINE ライトは低速で近くの景色を楽しむ飛行、FLOW フリースタイルはバランスのよい自在な飛行、RACE 疾風は速度重視、RANGE エクスプローラーは安定した巡航に向いています。VECTOR ベクターと FALCON ハヤブサはスポーツモードでそれぞれ 260 / 360 km/h に達し、開けた場所での高速飛行に向いています。アシストとスポーツの性能ボタンは確認用で、現在の飛行モードを変更しません。',
    'Click the current aircraft name in the header to inspect seven aircraft with the same 3D models used in flight and their complete specifications. Select an aircraft, drag the large preview to rotate, and scroll or pinch to zoom. Reset restores the full view. CINE Light suits slow close-up flights, FLOW Freestyle is balanced and agile, RACE Swift prioritizes speed, and RANGE Explorer cruises steadily. VECTOR Vector and FALCON Peregrine reach 260 / 360 km/h in Sport mode and suit open areas. The Assisted and Sport performance buttons only preview specifications; they do not change your current flight mode.',
  ],
  '飞行中打开机库会暂停，关闭后仍可决定何时继续；切换须明确点击「返回起点并应用」，本轮进度和弹药会重置。个人最佳按机型、飞行模式与风况分别记录。机型均为游戏改编或虚构配置，高速机的真实原型及纪录来源可在机库查看；电池、镜头、图传和续航为参考设定，当前不模拟耗电。': [
    '飛行中にハンガーを開くと一時停止し、閉じた後も好きなタイミングで再開できます。機体を変更するには「スタートに戻って適用」を押してください。この飛行の進行状況と爆弾がリセットされます。自己ベストは機体、飛行モード、風の設定ごとに記録します。機体はゲーム向けの改編または架空の設定です。高速機の実在するプロトタイプと記録の出典はハンガーで確認できます。バッテリー、レンズ、映像伝送、飛行時間は参考設定で、現在はバッテリー消費をシミュレーションしていません。',
    'Opening the hangar during flight pauses the game. After closing it, you decide when to resume. To change aircraft, explicitly choose Return to start and apply; this resets the current flight’s progress and ammunition. Personal bests are recorded separately by aircraft, flight mode and wind conditions. Models are fictional or adapted for the game. See the hangar for real high-speed prototypes and record sources. Battery, lens, video link and endurance are reference settings; battery drain is not simulated.',
  ],
  '键盘操作': ['キーボード操作', 'Keyboard controls'],
  '向前 / 向后飞行': ['前進 / 後退', 'Fly forward / backward'],
  '向左 / 向右平移': ['左 / 右へ平行移動', 'Strafe left / right'],
  '向左 / 向右转向': ['左 / 右へ旋回', 'Turn left / right'],
  '上升 / 下降': ['上昇 / 下降', 'Climb / descend'],
  '抬头 / 低头，前进方向随视角变化': ['視点を上 / 下へ。進行方向も視点に合わせて変わります', 'Look up / down; forward flight follows your view'],
  'Esc 暂停，P 暂停或继续': ['Esc で一時停止、P で一時停止・再開', 'Esc pauses; P pauses or resumes'],
  '从起点重新开始': ['スタート地点からやり直す', 'Restart from the start'],
  '循环切换追尾、俯视瞄准、第一视角': ['追尾視点・俯瞰照準・FPV 視点を順に切り替え', 'Cycle chase, top-down aim and FPV views'],
  '向下投放一枚炸弹，飞行中可投弹': ['下向きに爆弾を 1 発投下。飛行中に使えます', 'Drop one bomb downward while flying'],
  '随时切换日间 / 夜间，保留当前飞行进度': ['昼間 / 夜間を切り替え。飛行の進行状況は保持されます', 'Switch day / night while preserving flight progress'],
  '鼠标与触屏': ['マウスとタッチ操作', 'Mouse and touch controls'],
  '飞行时点击画面可启用鼠标视角，Esc 释放鼠标并暂停。手机上，单指按住飞行画面会柔和前进，默认持续按住约 2 秒，推进输入渐增至满量程；向上拖前进、向下拖后退、向左右拖平移，拖得越远控制幅度越大。松开手指释放控制并减速，风仍可能让飞机缓慢漂移。': [
    '飛行中に画面をクリックするとマウス視点を使えます。Escでマウスを解放し、一時停止します。スマートフォンでは飛行画面を指1本で押すとゆっくり前進し、初期設定では約2秒押し続けると推進入力が最大まで滑らかに増えます。上へドラッグで前進、下へドラッグで後退、左右へドラッグで横移動し、移動距離が大きいほど操作量が増えます。指を離すと操作入力が解除されて減速しますが、風で少し流されることがあります。',
    'Click the flight view to enable mouse look; Esc releases the mouse and pauses. On phones, press the flight view with one finger to move gently forward. By default, hold for about two seconds to gradually reach full thrust input. Drag up to fly forward, down to reverse, or sideways to strafe; dragging farther increases the input. Release to stop applying control and slow down. Wind can still cause gentle drift.',
  ],
  '保持第一根手指，再按下第二根手指：上下拖动控制升降，左右拖动控制转向，向右拖即右转。松开某根手指只释放它控制的方向。投弹、小地图与风向菜单已移至手机页面底部；小地图拖动不会操纵飞机，右上角视角按钮可切换俯视瞄准。': [
    '1本目の指を押したまま2本目を置くと、上下ドラッグで上昇・下降、左右ドラッグで旋回を操作できます。右へドラッグすると右旋回です。指を離すと、その指の操作だけが解除されます。爆弾投下・ミニマップ・風向のパネルはスマートフォンのページ下部にあります。ミニマップをドラッグしても機体は操作されません。右上の視点ボタンで俯瞰照準に切り替えられます。',
    'Keep your first finger down and add a second: drag it up or down to climb or descend, and left or right to turn. Dragging right turns right. Releasing a finger stops only its assigned controls. The bomb, minimap and wind-direction panels are at the bottom of the mobile page. Dragging the minimap does not fly the aircraft. Use the view button at the top right for top-down aim.',
  ],
  '迎着风，修正航迹': ['風の中で航跡を修正する', 'Correct your flight path in the wind'],
  '点击画面左上角的风况按钮，选择无风、微风、中等风或强风，以及八个基准来风方向。风向表示“从哪里吹来”，例如北风从北向南吹。起飞后实际来向会随时间平滑偏转；实时度数表示来向，小地图箭头表示吹向，暂停时冻结。机头转向后，仪表会重新显示迎风、顺风或左右前后侧风。风速也随时间、位置和高度变化。': [
    '画面左上の風設定ボタンから、無風、そよ風、中程度の風、強風と、8方向の基準風向を選べます。風向は「吹いてくる方向」で、北風なら北から南へ吹きます。離陸後は実際の風向が時間とともに滑らかに変化します。リアルタイムの角度は風が来る方向、ミニマップの矢印は吹いていく方向を示し、一時停止中は止まります。機首が変わると、計器は向かい風、追い風、左右前後からの横風を表示します。風速も時間、位置、高度によって変化します。',
    'Use the wind button at the top left to select Calm, Breeze, Moderate or Strong wind and one of eight base directions. Direction means where wind comes from: a north wind blows north to south. After takeoff, the actual direction shifts smoothly over time. Live degrees show its origin; the minimap arrow shows its destination. Both freeze while paused. Turning updates the instrument to headwind, tailwind or a crosswind from the front, rear, left or right. Wind speed also varies with time, position and altitude.',
  ],
  '迎风时地速下降，顺风时地速提高；侧风会把无人机推离航线，用 A/D 或触屏平移修正。辅助模式减轻风偏，运动模式保留更多风的影响。下方速度表显示地速，鼠标悬停可查看空速；机库速度是无风参考。打开风况设置会暂停，应用后保留位置，关闭后可继续；飞行中改变风况的这一轮不计入个人最佳。': [
    '向かい風で対地速度が下がり、追い風で上がります。横風で航路から流されたら、A/D またはタッチ操作の平行移動で修正します。アシストモードは風の影響を軽減し、スポーツモードは影響をより強く残します。下の速度計は対地速度で、マウスを合わせると対気速度を確認できます。ハンガーの速度は無風時の参考値です。風設定を開くと一時停止し、適用後も位置を保持します。閉じてから再開できます。飛行中に風を変更した場合、そのフライトは自己ベストに記録されません。',
    'Headwinds reduce ground speed and tailwinds increase it. Crosswinds push the aircraft off course; correct with A/D or touch strafe controls. Assisted mode reduces drift, while Sport mode retains more wind influence. The lower speed display shows ground speed; hover to see airspeed. Hangar speeds are calm-air references. Opening wind settings pauses the game; applying changes preserves your position, and you can resume after closing. Changing wind during a flight excludes it from personal bests.',
  ],
  '怎样完成挑战？': ['チャレンジをクリアするには？', 'How do I finish the challenge?'],
  '按顺序，从正面穿过 8 个飞行环。当前目标会亮起，小地图会标出航线。碰到地形或树木会减速，并增加 3 秒计时；自由飞行没有计时惩罚。': [
    '8 個のリングを順番に、正面から通過してください。現在の目標が光り、ミニマップに航路が表示されます。地形や木に接触すると減速し、タイムに 3 秒が加算されます。自由飛行にはタイムのペナルティがありません。',
    'Pass through eight rings in order from the front. The current target lights up and the minimap marks the route. Contact with terrain or trees slows you down and adds three seconds; free flight has no time penalty.',
  ],
  '沿河流，拜访乡间村落': ['川沿いの集落を訪ねる', 'Follow the river to rural villages'],
  '松林山谷的飞行区域为 3.6 × 3.6 公里，工厂与海港各为 7.2 × 7.2 公里。沙漠、市中心和山区各为 4.8 × 4.8 公里；沙漠可探索沙丘与岩柱，市中心可沿大道穿过高楼，山区可在山脊与雪峰之间攀升。山谷包含蜿蜒河道、翡翠湖与松影湖。沿河寻找小桥和乡间小屋，牧场里有牛羊，河湖浅水里有游动的鱼。小地图可切换「航线 / 全域」；自由飞行默认显示全域。用「− / +」在 1×、2×、4×、8× 之间缩放，点击倍率恢复 1×；放大后地图跟随无人机；鼠标或手指拖动地图可自由查看其他区域，此时暂停跟随。点击「跟随」回到无人机；聚焦地图后也可用方向键平移、Home 重新跟随。全域 1× 已显示完整地图，先放大即可拖动。升高后更容易看清湖岸和远山；山区最高可飞到 800 米，其余地图为 450 米。接触水面会自动稳住机身。': [
    '松林の谷の飛行範囲は 3.6 × 3.6 km、工業地区と海港ターミナルはそれぞれ 7.2 × 7.2 km です。砂漠、都心、山岳はそれぞれ 4.8 × 4.8 km。砂漠では砂丘と岩柱、都心では大通りと高層ビル、山岳では尾根と雪峰を巡れます。谷には蛇行する川、翡翠湖、松影湖があります。川沿いで小さな橋や小屋を探しましょう。牧場には牛と羊がいて、川や湖の浅い場所には魚が泳いでいます。ミニマップは「航路 / 全域」を切り替えられ、自由飛行では全域が初期表示です。「− / +」で 1×、2×、4×、8× に拡大縮小し、倍率を押すと 1× に戻ります。拡大するとドローンを追従します。マウスや指でドラッグすると、追従を止めて別の場所を見られます。「追従」でドローンに戻り、ミニマップにフォーカスした状態では方向キーで平行移動、Home で追従を再開できます。全域の 1× はマップ全体を表示しているので、先に拡大してからドラッグしてください。上昇すると湖岸や遠くの山が見やすくなります。高度上限は山岳では 800 m、それ以外のマップでは 450 m です。水面に触れると機体が自動的に安定します。',
    'Pine Valley covers 3.6 × 3.6 km; Iron Works and Sea Port each cover 7.2 × 7.2 km. Desert, Downtown, and Mountains each cover 4.8 × 4.8 km. Explore dunes and rock pillars in the desert, avenues and towers downtown, and ridges and snowy peaks in the mountains. The valley has winding rivers, Emerald Lake and Pine Shadow Lake. Find bridges and cabins along the river, cattle and sheep in the pastures, and fish in shallow river and lake water. Switch the minimap between Route and World; free flight defaults to World. Use − / + for 1×, 2×, 4× and 8× zoom, or click the multiplier to reset to 1×. Zoomed maps follow the aircraft. Drag with a mouse or finger to browse another area and stop following. Follow returns to the aircraft; when the map is focused, arrow keys pan and Home resumes following. World at 1× already shows the full map, so zoom in before dragging. Gain altitude for clearer views of lake shores and distant mountains; the altitude ceiling is 800 m in Mountains and 450 m on every other map. Touching water automatically stabilizes the aircraft.',
  ],
  '怎样找到鱼群？': ['魚の群れを見つけるには？', 'Where can I find the fish?'],
  '选自由飞行，把小地图切到「航线」，沿河飞到木桥下游的浅蓝鱼形标记。减速悬停在水面上方约 2–8 米，按 V 切到「俯视瞄准」（手机点击右上角视角按钮），向下观察；白天更容易看清。湖里的鱼标可在「全域」查看。': [
    '自由飛行を選び、ミニマップを「航路」にして、木橋の下流にある水色の魚マークまで川沿いに飛びます。減速して水面から約 2〜8 m の高さでホバリングし、V で「俯瞰照準」へ切り替えて下を見てください。スマートフォンでは右上の視点ボタンを使います。昼間のほうが見やすく、湖の魚マークは「全域」で確認できます。',
    'Choose Free flight, switch the minimap to Route, and follow the river to the pale blue fish marker downstream from the wooden bridge. Slow down and hover about 2–8 m above the water. Press V for Top-down aim, or use the view button at the top right on phones, and look down. Fish are easier to see in daylight. Lake fish markers appear in World view.',
  ],
  '点击右上角「日间 / 夜间」或按 N，可在飞行中切换昼夜；位置、计时和弹药都会保留。': [
    '右上の「昼間 / 夜間」または N キーで、飛行中も昼夜を切り替えられます。位置、タイム、爆弾は保持されます。',
    'Use Day / Night at the top right or press N during flight. Your position, timer and ammunition are preserved.',
  ],
  '在山谷里练习投弹': ['谷で爆弾投下を練習する', 'Practice bomb drops in the valley'],
  '六款原有机型在计时挑战和自由飞行都可投弹。按 V 切换俯视瞄准，从目标上方投放；炸弹会继承无人机的飞行速度，减速悬停更容易命中。每轮携带 6 枚，连续投弹间隔 0.45 秒，用完后自动装填 3 秒。场内有 5 个地面靶标，每个首次命中的基础分为 100 分，重新开始会重置靶标和得分。': [
    '従来の6機種はタイムアタックでも自由飛行でも爆弾を投下できます。V で俯瞰照準に切り替え、目標の上から投下してください。爆弾はドローンの速度を引き継ぐため、減速してホバリングすると当てやすくなります。1 回の飛行で 6 発を搭載し、連続投下の間隔は 0.45 秒です。使い切ると 3 秒で自動補充します。地上の標的は 5 個で、初めて命中した標的の基本点は100点です。やり直すと標的とスコアがリセットされます。',
    'The original six aircraft can drop bombs in both Time trial and Free flight. Press V for top-down aim and release above the target. Bombs inherit aircraft velocity, so slow hovering makes hits easier. Each flight carries six bombs with a 0.45-second interval between drops. After they run out, reloading takes three seconds. There are five ground targets; the first hit on each earns 100 base points. Restarting resets targets and scores.',
  ],
  '准备好了': ['準備できました', 'Ready to fly'],
} satisfies MessageCatalog;
