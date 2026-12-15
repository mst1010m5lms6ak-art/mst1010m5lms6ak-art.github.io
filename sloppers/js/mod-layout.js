/* ==========================================================================
   Module 10: Optimal Game UI Placement Lab (8 Genres × 3 Devices + Good vs NG)
   Based on Laws of UX, Game Accessibility Guidelines, Console Safe Areas,
   and Patent-Safe Fixed Mobile Controls.
   ========================================================================== */
(function () {
  'use strict';

  const DEVICES = [
    { id: 'pc',       label: 'PC / コンソール (16:9)',  w: 544, h: 306, aspect: '16:9' },
    { id: 'mob-land', label: 'スマホ横持ち (19.5:9)',   w: 546, h: 252, aspect: '19.5:9' },
    { id: 'mob-port', label: 'スマホ縦持ち (9:16)',     w: 270, h: 468, aspect: '9:16' }
  ];

  /* 8 Genre Optimal Layouts + Intentional Anti-Pattern (NG) Layout */
  const GENRES = [
    {
      id: 'arpg',
      name: 'アクションRPG / ソウルライク',
      devName: 'ui-layout: action-rpg-soulslike',
      summary: '中央35〜40%の交戦視界を絶対保護。左上に自機HP/スタミナ、上部中央または下部中央にボスHP、右下に利き手アクションを配置。',
      zones: {
        pc: [
          { order: 1, label: 'HP / スタミナ / 状態', x: 6, y: 7, w: 30, h: 14, law: 'グーテンベルグ起点・近接の法則', why: '横書き視線の最初に入る左上へ自機生存情報を集約。バー長さで周辺視野から残量を即判断。' },
          { order: 2, label: 'ミニマップ / 目標', x: 74, y: 7, w: 20, h: 18, law: 'ヤコブの法則', why: '探索情報は右上へ逃がし、左上の生存ゲージと視線競合させない。' },
          { order: 3, label: '装備スロット / 回復薬', x: 6, y: 73, w: 22, h: 19, law: '共通領域の法則', why: '十字キー切替の4枠を左下にまとめ、非戦闘時に視線を落とすだけで確認可能。' },
          { order: 4, label: 'ボスHPバー（戦闘時）', x: 24, y: 79, w: 52, h: 12, law: '周辺視野・孤立効果', why: '画面下縁へ横長バーを置くことで、中央の敵モーションから視線を大きく外さずに残量把握。' }
        ],
        'mob-land': [
          { order: 1, label: 'HP / スタミナ', x: 9, y: 7, w: 28, h: 15, law: 'ノッチ安全領域内', why: '左ノッチを避けつつ最優先のHPを左上安全枠内に固定。' },
          { order: 2, label: 'ポーズ / 設定', x: 80, y: 7, w: 12, h: 13, law: '誤タップ回避', why: '誤って押すと困るポーズは親指から遠い右上へ隔離。' },
          { order: 3, label: '固定仮想スティック', x: 9, y: 58, w: 19, h: 33, law: '親指快適圏・特許安全', why: '左手親指の自然な位置へ固定枠で配置（任意位置出現の可変式は国内特許注意）。' },
          { order: 4, label: '攻撃 / 回避 / スキル', x: 66, y: 52, w: 25, h: 39, law: 'フィッツの法則', why: '右手親指の弧（サムアーク）に沿わせ、最頻度の通常攻撃を最大径（理想2.4cm目安）に。' }
        ],
        'mob-port': [
          { order: 1, label: 'HP / ボスゲージ', x: 6, y: 7, w: 88, h: 11, law: '視線F型起点', why: '縦持ちでは上部18%以内に状態表示を集約し、中央の戦闘領域を縦に広く確保。' },
          { order: 2, label: '戦闘サブ情報 / バフ', x: 6, y: 20, w: 40, h: 8, law: '近接の法則', why: '状態異常はHP直下に小アイコン＋文字で併記（色単独禁止）。' },
          { order: 3, label: '片手移動パッド（固定）', x: 8, y: 69, w: 36, h: 22, law: '下部30%親指圏', why: '下端30%に固定枠で配置し、画面上部へ指を伸ばす疲労を防ぐ。' },
          { order: 4, label: '攻撃 / 回避 / 回復', x: 52, y: 67, w: 42, h: 24, law: 'フィッツの法則', why: '右親指で即座に届く右下へ主要アクションを大きく間隔を空けて配置。' }
        ]
      }
    },
    {
      id: 'platformer',
      name: '2D横スクロール / プラットフォーマー',
      devName: 'ui-layout: 2d-side-platformer',
      summary: '進行方向（右側）の視界と足場着地点を最優先で空ける。UIは上端12%の薄い帯へ集約し、下部はスマホ操作ボタンのみ。',
      zones: {
        pc: [
          { order: 1, label: '残機 / ハートHP', x: 5, y: 6, w: 24, h: 11, law: '視線最小移動', why: '横スクロールは右へ視線が向くため、左上へ簡潔なハートアイコンのみ置く。' },
          { order: 2, label: 'コイン / スコア', x: 40, y: 6, w: 20, h: 11, law: 'チャンク化', why: '上端中央へ等幅数字(tabular-nums)で配置し、画面上下の視界を削らない。' },
          { order: 3, label: '制限時間 / ステージ', x: 74, y: 6, w: 21, h: 11, law: '右上補助原則', why: '緊急度の低いステージ番号・タイマーは右上へ整列。' }
        ],
        'mob-land': [
          { order: 1, label: 'HP / コイン / タイム（1行上帯）', x: 9, y: 6, w: 82, h: 12, law: '中央視界保護', why: '横長画面の上端1行に全ステータスを収め、ジャンプ頂点や着地足場を隠さない。' },
          { order: 2, label: '左右移動（固定ボタン）', x: 9, y: 64, w: 23, h: 27, law: 'フィッツの法則', why: '横移動はスティックより大型の左右2ボタンの方が誤入力が少ない。' },
          { order: 3, label: 'ジャンプ(大) / ダッシュ', x: 69, y: 60, w: 22, h: 31, law: '利き手ゴールデンゾーン', why: '最も押下頻度が高いジャンプを右下最大サイズに配置。' }
        ],
        'mob-port': [
          { order: 1, label: 'HP / スコア / ポーズ', x: 6, y: 6, w: 88, h: 10, law: '上部情報固定', why: '上端に薄くまとめ、縦スクロール/ジャンプの高さを最大限活かす。' },
          { order: 2, label: '下部操作バー（左/右/ジャンプ）', x: 6, y: 74, w: 88, h: 18, law: '下部30%親指圏', why: '操作エリアとプレイ画面を上下分離し、指で自機や足場が隠れる事故を根絶。' }
        ]
      }
    },
    {
      id: 'jrpg',
      name: '見下ろし2D RPG / コマンドバトル',
      devName: 'ui-layout: topdown-jrpg-battle',
      summary: '探索時は下部会話ウィンドウ、戦闘時は「左下コマンド＋右下パーティ状態＋上中央敵配置」で視線往復を最短化。',
      zones: {
        pc: [
          { order: 1, label: '行動順タイムライン', x: 26, y: 6, w: 48, h: 11, law: 'ミラーの法則', why: '次の5〜6手だけを上部中央へ横並べし、戦略判断の負荷を抑える。' },
          { order: 2, label: '戦闘コマンド（たたかう/魔法等）', x: 6, y: 66, w: 30, h: 26, law: 'ヒックの法則', why: '主コマンドは4〜5項目に絞り左下へ固定。選択回数を減らす。' },
          { order: 3, label: 'パーティHP/MPステータス', x: 39, y: 66, w: 55, h: 26, law: '近接・共通領域', why: 'コマンドのすぐ右へ味方残量を並べ、回復判断の視線距離を最短にする。' }
        ],
        'mob-land': [
          { order: 1, label: '行動順 / 敵ターゲット情報', x: 10, y: 6, w: 80, h: 13, law: '上部状況把握', why: '敵の弱点・行動順を上段に集約し中央の戦闘アニメを見やすくする。' },
          { order: 2, label: 'パーティHP/MP（左下）', x: 9, y: 63, w: 44, h: 28, law: '情報と操作の分離', why: '左手でタップしない左下へ味方ステータスを置き、指でHPが隠れないようにする。' },
          { order: 3, label: 'スキル/攻撃ボタン群（右下）', x: 56, y: 58, w: 35, h: 33, law: 'フィッツの法則', why: '毎ターンタップするコマンドは右親指圏へ大きめボタンで配置。' }
        ],
        'mob-port': [
          { order: 1, label: '敵情報＆行動順', x: 6, y: 6, w: 88, h: 12, law: '上部ターゲット', why: '敵ステータスを上端、敵グラフィックを画面中上段に配置。' },
          { order: 2, label: 'パーティHP/MP帯', x: 6, y: 57, w: 88, h: 13, law: '近接の法則', why: 'コマンドの直上に味方HPを置くことで、タップ直前に必ず視界へ入る。' },
          { order: 3, label: 'コマンドボタン（4〜5択）', x: 6, y: 72, w: 88, h: 21, law: '下部30%親指圏', why: '片手親指だけで全コマンドを完結できる2×2＋大決定ボタン構成。' }
        ]
      }
    },
    {
      id: 'fps',
      name: 'FPS / TPS / シューティング',
      devName: 'ui-layout: fps-tps-shooter',
      summary: '中央照準（レティクル）への完全集中。周辺視野で被弾方向と残弾変化を検知させ、四隅を極限まで軽量化。',
      zones: {
        pc: [
          { order: 1, label: '方位コンパス / 目標距離', x: 30, y: 6, w: 40, h: 9, law: '視線垂直軸', why: '照準の真上に細いコンパスを置くと、わずかな視線移動で方角を確認できる。' },
          { order: 2, label: 'ミニマップ / レーダー', x: 6, y: 6, w: 18, h: 24, law: 'ヤコブの法則', why: '左上または右上角に固定し、敵の位置変化を周辺視野で捉える。' },
          { order: 3, label: '体力 / アーマー', x: 6, y: 78, w: 24, h: 14, law: '四隅退避', why: '照準から遠い左下へ退避し、危険時のみ外縁ビネット（Meta UI）で通知。' },
          { order: 4, label: '残弾数 / 武器・リロード', x: 70, y: 75, w: 24, h: 17, law: '関連情報の近接', why: '銃モデルが手前に見える右下へ残弾を大きく表示し、世界観と視線を一致させる。' }
        ],
        'mob-land': [
          { order: 1, label: 'コンパス / 残り敵数', x: 26, y: 6, w: 48, h: 11, law: '上中央集約', why: '横スマホでは両親指が下半分を覆うため、状態情報は上辺へ集める。' },
          { order: 2, label: '移動パッド（固定）', x: 9, y: 58, w: 18, h: 33, law: '左親指操作', why: '左下固定パッドで移動、右半分ドラッグで照準移動。' },
          { order: 3, label: '射撃(大) / 照準 / リロード', x: 68, y: 50, w: 23, h: 41, law: 'フィッツの法則', why: '射撃ボタンを最優先サイズで右親指下に配置し、リロードは誤爆防止で少し離す。' }
        ],
        'mob-port': [
          { order: 1, label: 'スコア / HP / 残弾', x: 6, y: 6, w: 88, h: 11, law: '縦シューティング定番', why: '縦持ちSTGでは上端に全数値を集め、自機より上の弾幕視界を100%確保。' },
          { order: 2, label: '下部操作領域（ドラッグ/ボム）', x: 6, y: 74, w: 88, h: 19, law: '指遮蔽防止', why: '自機より下に操作帯を設けることで、親指が自機の当たり判定を隠さない。' }
        ]
      }
    },
    {
      id: 'card',
      name: 'カードゲーム / デッキ構築ローグライク',
      devName: 'ui-layout: card-deckbuilder',
      summary: '中央に盤面、下端に扇状手札、右下に毎ターン必ず押す「ターン終了」ボタン、左下/右下に山札＆捨て札。',
      zones: {
        pc: [
          { order: 1, label: '上帯: 階層 / HP / 所持金 / レリック', x: 5, y: 5, w: 90, h: 11, law: 'チャンク化', why: '常時参照するラン全体のメタ情報を上1行バーに整理。' },
          { order: 2, label: 'エナジー(大) / 山札', x: 6, y: 68, w: 16, h: 24, law: '孤立効果', why: '残りコストを手札のすぐ左に大きく配置し、カード使用可否を0.2秒で判別。' },
          { order: 3, label: '手札エリア（扇状5〜7枚）', x: 24, y: 68, w: 52, h: 25, law: 'ミラーの法則(7±2)', why: '手元に手札を並べ、ホバー浮上で盤面とテキストを同時確認。' },
          { order: 4, label: 'ターン終了(大) / 捨て札', x: 78, y: 68, w: 17, h: 24, law: 'フィッツの法則', why: '毎ターン必ず押す終了ボタンを右下に大きく配置し、誤押下防止で色・枠を明確分離。' }
        ],
        'mob-land': [
          { order: 1, label: 'HP / 階層 / 設定', x: 9, y: 5, w: 82, h: 12, law: '安全領域準拠', why: '上端バーにまとめ、中央の敵行動予告アイコンを見やすく確保。' },
          { order: 2, label: 'コスト / 山札', x: 9, y: 64, w: 14, h: 27, law: '近接の法則', why: '手札のすぐ左に残りコストを大きく配置。' },
          { order: 3, label: '手札ドック（タップ拡大）', x: 25, y: 63, w: 51, h: 29, law: 'タッチ可読性', why: '小画面では手札タップで上に拡大プレビューし、ドラッグで敵へ発動。' },
          { order: 4, label: 'ターン終了', x: 78, y: 64, w: 13, h: 27, law: '右親指圏', why: '右端親指位置に専用ボタンを独立配置。' }
        ],
        'mob-port': [
          { order: 1, label: '相手HP / 敵行動予告', x: 6, y: 6, w: 88, h: 13, law: '対戦視線構造', why: '縦画面では上＝相手、中央＝盤面、下＝自分の明確な上下対称構造。' },
          { order: 2, label: '自分HP / 残コスト / ターン終了', x: 6, y: 59, w: 88, h: 11, law: '近接・フィッツ', why: '手札の直上にコストと終了ボタンを横並びにして親指移動を最小化。' },
          { order: 3, label: '手札ドック（下部22%）', x: 6, y: 72, w: 88, h: 22, law: '下部30%親指圏', why: '片手親指でカード選択→上へスワイプ発動が最も自然な導線。' }
        ]
      }
    },
    {
      id: 'srpg',
      name: 'SRPG / タクティクス・戦略',
      devName: 'ui-layout: srpg-tactics-grid',
      summary: '盤面のマス目視認性が命。ユニット選択時だけ四隅へ詳細カードと行動コマンドを展開する動的パネル設計。',
      zones: {
        pc: [
          { order: 1, label: 'ターン数 / 勝利条件 / 天候', x: 5, y: 6, w: 34, h: 11, law: '常時目標提示', why: '勝利・敗北条件を左上に常時簡潔表示し、記憶負荷を減らす。' },
          { order: 2, label: '地形効果（回避/防御）', x: 72, y: 6, w: 23, h: 13, law: 'カーソル連動', why: 'カーソル下の地形補正を右上に小さく固定表示。' },
          { order: 3, label: '選択ユニット詳細', x: 5, y: 72, w: 38, h: 21, law: '共通領域の法則', why: '左下へHP・移動力・装備を一覧カード化。盤面中央のグリッドを邪魔しない。' },
          { order: 4, label: '行動コマンド / フェイズ終了', x: 72, y: 72, w: 23, h: 21, law: 'ヒックの法則', why: '移動・攻撃・スキル・待機を右下へ縦整列。' }
        ],
        'mob-land': [
          { order: 1, label: 'ターン / 勝利条件 / 地形', x: 9, y: 5, w: 82, h: 12, law: '上帯集約', why: '中央グリッドのタップ面積を最大化するため上端1行に集約。' },
          { order: 2, label: 'ユニット要約（左下）', x: 9, y: 71, w: 40, h: 21, law: '動的表示', why: 'ユニット選択時だけ左下へコンパクト表示。' },
          { order: 3, label: '攻撃 / 待機 / 決定（右下）', x: 56, y: 69, w: 35, h: 23, law: '右親指操作', why: '誤操作防止のため「決定」を右下へ独立配置。' }
        ],
        'mob-port': [
          { order: 1, label: '勝利条件 / ターン / 地形', x: 6, y: 6, w: 88, h: 11, law: '上部ヘッダー', why: '盤面を中央55%に広く取り、ピンチ/パン操作をしやすくする。' },
          { order: 2, label: 'ユニット情報＆行動バー', x: 6, y: 72, w: 88, h: 21, law: '下部操作集約', why: '選択ユニット詳細と行動ボタンを下部親指帯に1セットでまとめる。' }
        ]
      }
    },
    {
      id: 'puzzle',
      name: 'パズル / 落ちもの（スマホ縦最適）',
      devName: 'ui-layout: puzzle-portrait-first',
      summary: '思考領域（盤面）を画面の最大面積で中央配置。NEXT予告は視線の上〜右上、アイテムは下部へ分離し誤爆を防ぐ。',
      zones: {
        pc: [
          { order: 1, label: 'HOLD / スコア / 目標', x: 6, y: 10, w: 22, h: 36, law: '盤面左右活用', why: '16:9横画面では中央に縦盤面を置き、左右の余白へHOLDとスコアを均等配置。' },
          { order: 2, label: 'NEXT ピース予告', x: 72, y: 10, w: 22, h: 42, law: '先読み視線', why: '右側に次の3〜4手を縦に並べ、盤面上部との視線往復を最短化。' },
          { order: 3, label: '操作ガイド / ポーズ', x: 72, y: 74, w: 22, h: 16, law: '非干渉エリア', why: 'プレイ中に邪魔にならない右下隅へシステム系を配置。' }
        ],
        'mob-land': [
          { order: 1, label: 'スコア / HOLD / 目標', x: 9, y: 10, w: 20, h: 44, law: '左右分割', why: '中央パズル盤面の左右余白をステータスとNEXT表示に充当。' },
          { order: 2, label: 'NEXT / ブースター', x: 71, y: 10, w: 20, h: 44, law: '近接配置', why: '右側に次手予告を配置。' },
          { order: 3, label: '左右移動 / 回転ボタン', x: 9, y: 66, w: 82, h: 25, law: '親指両手操作', why: '下隅の左右へ移動と回転を分け、誤タップを防止。' }
        ],
        'mob-port': [
          { order: 1, label: '残り手数 / クリア目標 / スコア', x: 6, y: 6, w: 88, h: 12, law: '連鎖視線誘導', why: '消去エフェクトを上部スコアへ飛ばすことで達成感と残手数を自然に意識させる。' },
          { order: 2, label: '盤面（中央60%・最優先面積）', x: 10, y: 20, w: 80, h: 52, law: '思考集中領域', why: '盤面を最大サイズで確保し、各ピースを最小0.96cm以上の押しやすい大きさに保つ。' },
          { order: 3, label: 'お助けアイテム / ポーズ', x: 6, y: 76, w: 88, h: 16, law: '下部親指帯', why: 'ブースターを横3〜4個に絞って下部へ配置（確認タップ付きで誤爆防止）。' }
        ]
      }
    },
    {
      id: 'racing',
      name: 'レース / タイムアタック',
      devName: 'ui-layout: racing-time-attack',
      summary: '画面中央の消失点（コーナー先の視界）を絶対確保。順位とラップは左上/右上、速度計とギアは右下に大型計器表示。',
      zones: {
        pc: [
          { order: 1, label: '順位（1st/8）＆ラップ', x: 5, y: 6, w: 22, h: 16, law: '最優先識別', why: '順位は巨大数字で左上へ固定し、周辺視野で変動を即感知。' },
          { order: 2, label: 'ラップタイム / 差分(-0.24s)', x: 68, y: 6, w: 27, h: 14, law: '等幅数字必須', why: 'tabular-numsでミリ秒がガタつかないよう右上へ配置。' },
          { order: 3, label: 'コースミニマップ', x: 5, y: 66, w: 20, h: 26, law: '先読み情報', why: '左下へ簡略コース線を引き、次コーナーの向きを予測可能に。' },
          { order: 4, label: '速度計(タコメータ) / ギア / ブースト', x: 72, y: 66, w: 23, h: 26, law: '計器慣習', why: '実車計器と同じく右下へ回転数とギアを1塊でまとめる。' }
        ],
        'mob-land': [
          { order: 1, label: '順位 / ラップ / タイム', x: 9, y: 5, w: 82, h: 12, law: '水平線保護', why: '中央水平線とコーナー先を絶対に塞がないよう上辺1行へ集約。' },
          { order: 2, label: '左右ステアリング（固定）', x: 9, y: 60, w: 24, h: 31, law: '左親指大型キー', why: '左右の大型ボタンで緻密なライン取りを実現。' },
          { order: 3, label: 'ドリフト / ブースト / 速度', x: 67, y: 58, w: 24, h: 33, law: '右親指操作', why: 'オートアクセル併用で右親指はドリフト＆ブーストへ集中。' }
        ],
        'mob-port': [
          { order: 1, label: '順位 / 速度 / タイム', x: 6, y: 6, w: 88, h: 12, law: '上部計器', why: '縦持ち片手ランナー/レースでは上部へ速度と順位を集約。' },
          { order: 2, label: '下部ステア＆ブースト帯', x: 6, y: 74, w: 88, h: 18, law: '片手スワイプ圏', why: '下部30%での左右ドラッグ＋タップでブーストが最も疲れにくい。' }
        ]
      }
    }
  ];

  /* Anti-Pattern NG Layout for Instant Good vs Bad Comparison */
  const BAD_ZONES = {
    pc: [
      { order: 'NG', label: '× 巨大な常時クエスト長文（中央左を遮蔽）', x: 20, y: 26, w: 32, h: 32, law: '中央聖域の侵害', why: 'プレイ中央エリアに常時テキストを置くと敵の攻撃モーションや地形を見落とし、トンネル視界を招く。' },
      { order: 'NG', label: '× 同サイズボタン12個を無秩序羅列', x: 14, y: 76, w: 72, h: 18, law: 'ヒック・ミラーの法則違反', why: '優先度の強弱がなく選択肢が多すぎると判断時間が激増し、戦闘中に迷う原因になる。' },
      { order: 'NG', label: '× 画面端に密着した文字（セーフ枠外）', x: 0, y: 0, w: 30, h: 8, law: 'TVオーバースキャン切欠け', why: 'Action Safe 90% / Title Safe 80% の外側に文字を置くと一部TV・端末の角丸で文字が欠ける。' }
    ],
    'mob-land': [
      { order: 'NG', label: '× ノッチ裏に隠れるHP表示', x: 0, y: 24, w: 18, h: 20, law: 'safe-area-inset 無視', why: '現代スマホのノッチ/パンチホール領域へ重要HUDを置くと物理的に見えなくなる。' },
      { order: 'NG', label: '× 右上に置かれた攻撃ボタン（届かない）', x: 76, y: 6, w: 20, h: 20, law: '親指リーチゾーン違反', why: '最頻度のアクションを上隅に置くと持ち替えが必要になり手首疲労と操作ミスを誘発。' },
      { order: 'NG', label: '× 中央ど真ん中の常時ポップアップ', x: 32, y: 34, w: 36, h: 28, law: '視界妨害', why: '自機と敵が重なる中央35%へ通知枠を出すとプレイが阻害される。' }
    ],
    'mob-port': [
      { order: 'NG', label: '× 上隅に主要アクション＆タブ（親指不能）', x: 6, y: 6, w: 88, h: 16, law: '下部30%原則違反', why: '縦持ち片手操作で上端に決定・攻撃ボタンがあると届かず、毎回両手持ちを強要する。' },
      { order: 'NG', label: '× 極小6mm間隔の密集ボタン群', x: 10, y: 40, w: 80, h: 20, law: 'フィッツの法則・最小0.96cm違反', why: 'ターゲットが小さく密着していると誤タップが連発し、中央のゲーム画面も覆ってしまう。' }
    ]
  };

  const UX_LAWS = [
    { name: 'フィッツの法則 (Fitts’s Law)', def: 'ターゲット到達時間は「距離」と「大きさ」で決まる。', game: '最頻度ボタン（攻撃・決定・ターン終了）を親指/カーソル近傍へ最大サイズで配置。PCでは画面四隅の「端止め効果」も有効。' },
    { name: 'ヒックの法則 (Hick’s Law)', def: '選択肢の数と複雑さが増えるほど意思決定時間が増える。', game: '戦闘コマンドやラジアルメニューは4〜6項目に絞り、詳細サブ項目は階層化またはコンテキスト表示にする。' },
    { name: 'ヤコブの法則 (Jakob’s Law)', def: 'ユーザーは他作品の操作慣習と同じ挙動を期待する。', game: '左上HP・右上ミニマップ・右下攻撃/残弾・Esc/右上ポーズなど定番位置を無意味に崩さない。' },
    { name: '近接＆共通領域の法則', def: '近い要素・同じ枠内の要素は1グループと知覚される。', game: '「HPと回復薬」「残弾とリロード」「現在値と上限値」など意思決定に直結する数値を隣り合わせにまとめる。' },
    { name: 'ミラーの法則 (7±2)', def: '短期記憶に保持できる塊は7±2個が限界。', game: 'ホットバーや手札・バフアイコンは最大5〜7個を目安に整理し、超過分は折りたたみ/チャンク化する。' },
    { name: 'ドハティの閾値 (<400ms)', def: '応答が400ms未満だと操作者と画面が一体化する。', game: 'メニュー遷移・ボタン反応・ツールチップ表示は即時〜150ms以内でフィードバックを返す。' },
    { name: 'フォン・レストルフ効果', def: '似た要素の中で1つだけ異なるものが最も目立つ。', game: '重要ボタン（決定・必殺・警告）だけにアクセント色1色を割り当て、他は低彩度で揃える。' }
  ];

  const ACCESSIBILITY_SPECS = [
    { item: '字幕サイズ（1080p基準）', spec: '最小 46px 以上（設定で拡縮可能）', note: 'Game Accessibility Guidelines 推奨値。中央下配置・話者名＋色分け・半透明帯（レターボックス）併用。' },
    { item: '字幕の行長と行数', spec: '1行 40文字以内 × 最大2行（例外3行）', note: '視線移動量を抑え、アクションを追いながら1瞬間で読める長さに収める。' },
    { item: '通常UIテキスト（10-foot / TV）', spec: '1080p で最小 28px 以上', note: 'スマホでも本文 13〜14px 未満の極小注釈を避け、重要数値は 16px 以上にする。' },
    { item: 'タッチ操作ボタンサイズ', spec: '理想 2.4cm / 最小 0.96cm（約44〜48px以上）', note: '隣接ボタン同士に十分な余白を空け、決定とキャンセル/撤退を隣接させない。' },
    { item: 'TV / コンソール安全領域', spec: 'Action Safe 90%（余白5%）/ Title Safe 80%（余白10%）', note: '現代は90%基準＋オプションのセーフエリア調整スライダー設置がTRC/XRの定石。' },
    { item: 'スマホ安全領域', spec: 'env(safe-area-inset-top / right / bottom / left)', note: 'ノッチ・カメラ穴・ホームバー内へ重要文字やボタンを絶対に置かない。' },
    { item: 'コントラスト＆色単独禁止', spec: 'テキスト 4.5:1 以上（WCAG AA）＋形/記号併用', note: '赤＝敵・緑＝味方のように色だけで区別せず、アイコン形状・文字・明度差を必ず併用。' }
  ];

  GCA.registerModule({
    id: 'layout',
    num: '10',
    group: 'guide',
    label: '最適UI配置ラボ',
    shortLabel: '最適UI配置',
    desc: '8ジャンル×3端末配置図・最適vsNG比較・UX法則＆規格値',

    mount(panel) {
      let genreId = GENRES[0].id;
      let deviceId = 'pc';
      let mode = 'good'; // good | bad
      let showSanctuary = true;
      let showSafe = true;
      let showThumb = true;
      let selectedZoneIdx = 0;

      panel.innerHTML = GCA.headerHTML(
        'MODULE 10 / OPTIMAL GAME UI PLACEMENT & ERGONOMICS',
        '最適UI配置ラボ（8ジャンル×PC・スマホ横・縦＋最適vsNG比較）',
        '視線誘導・フィッツの法則・Game Accessibility Guidelines・コンソール安全枠（90%/80%）に基づき、ジャンル別＆端末別の最適なHUD配置を実操作で検証できます。各UIブロックを押すと配置根拠が表示されます。',
        ['8ジャンル×3端末', '最適 vs NG 一発比較', 'Laws of UX 7法則', '字幕46px/タッチ0.96cm基準']
      );

      panel.appendChild(GCA.makeSafetyBanner(
        'free',
        '全8ジャンル×3端末の最適UI配置原則はそのまま利用も自由アレンジもOK',
        '人間工学・Laws of UX・公開アクセシビリティ基準に基づくレイアウト設計です。スマホ移動パッドは国内特許リスクを避けるため全ジャンルで「固定枠」前提の配置にしています。',
        [{ label: '操作特許の境界 → 11 知財監査', cls: 'btn-info', onClick: () => GCA.jumpTo('ip', 'patents') }]
      ));

      const ctrl = GCA.el('div', { className: 'control-bar' });
      ctrl.innerHTML = `
        <div class="ctrl-group">
          <label class="ctrl-label">ジャンル:</label>
          <select id="ly-genre" class="ctrl-select">
            ${GENRES.map((g) => `<option value="${g.id}">${GCA.esc(g.name)}</option>`).join('')}
          </select>
        </div>
        <div class="ctrl-group" id="ly-devs"></div>
        <div class="ctrl-group">
          <button type="button" class="btn btn-sm btn-primary" id="ly-good-btn">✓ 最適配置</button>
          <button type="button" class="btn btn-sm btn-danger-ghost" id="ly-bad-btn">× やりがちNG配置と比較</button>
        </div>
      `;
      panel.appendChild(ctrl);

      const layerBar = GCA.el('div', { className: 'control-bar' });
      layerBar.innerHTML = `
        <label class="ctrl-label"><input type="checkbox" id="ly-ov-sanc" checked> 中央アクション聖域（遮蔽禁止）</label>
        <label class="ctrl-label"><input type="checkbox" id="ly-ov-safe" checked> セーフ枠（90% Action / 80% Title / ノッチ）</label>
        <label class="ctrl-label"><input type="checkbox" id="ly-ov-thumb" checked> スマホ親指快適ゾーン</label>
        <div style="margin-left:auto;display:flex;gap:6px;flex-wrap:wrap" id="ly-actions"></div>
      `;
      panel.appendChild(layerBar);

      const stageSec = GCA.el('section', { className: 'section-block' });
      stageSec.innerHTML = `
        <div style="margin-bottom:10px">
          <div style="font-weight:800;font-size:15px" id="ly-title"></div>
          <p id="ly-summary" class="muted-sm" style="margin-top:3px"></p>
        </div>
        <div class="layout-stage-shell">
          <div id="ly-viewport" class="layout-viewport"></div>
        </div>
        <div id="ly-inspector" class="section-block" style="margin-top:12px;margin-bottom:0;background:var(--bg-page)"></div>
      `;
      panel.appendChild(stageSec);

      /* Reference Tables: 4-Corners + Laws of UX + Accessibility Numbers */
      const refSec = GCA.el('section', { className: 'section-block' });
      refSec.innerHTML = `
        <div class="section-title"><span>画面四隅＋中央の基本役割（迷ったときの鉄則）</span></div>
        <div class="data-table-wrap" style="margin-bottom:14px">
          <table class="data-table">
            <thead><tr><th>エリア</th><th>視線・身体特性</th><th>置くべき要素</th><th>避けるべき要素</th></tr></thead>
            <tbody>
              <tr><td><strong>左上</strong></td><td>横書き視線の起点（最初に目が行く）</td><td>自機HP/MP、残機、勝利条件、重要状態</td><td>低頻度の装飾や設定ボタン</td></tr>
              <tr><td><strong>右上</strong></td><td>補助視線エリア（親指から遠い）</td><td>ミニマップ、タイム、スコア、ポーズ/設定</td><td>スマホでの最頻度攻撃・決定ボタン</td></tr>
              <tr><td><strong>中央 35〜40%</strong></td><td>アクション聖域（中心窩の集中領域）</td><td>操作キャラ、敵、照準、短い瞬間ヒット標示</td><td>常駐テキスト枠、巨大な不透明ウィンドウ</td></tr>
              <tr><td><strong>左下</strong></td><td>左親指快適圏／視線は外れやすい</td><td>固定仮想移動パッド、サブスロット、味方補助</td><td>細かい長文（親指で隠れやすい）</td></tr>
              <tr><td><strong>右下</strong></td><td>右親指ゴールデンゾーン（最速到達）</td><td>攻撃・ジャンプ・決定・ターン終了・残弾</td><td>「データ削除」「撤退」など誤爆厳禁操作</td></tr>
            </tbody>
          </table>
        </div>

        <div class="section-title"><span>Laws of UX（検証済み7法則）のゲームUI配置適用</span></div>
        <div class="data-table-wrap" style="margin-bottom:14px">
          <table class="data-table">
            <thead><tr><th>UX法則</th><th>定義</th><th>ゲームUI配置での具体策</th></tr></thead>
            <tbody>
              ${UX_LAWS.map((l) => `<tr><td><strong>${GCA.esc(l.name)}</strong></td><td>${GCA.esc(l.def)}</td><td>${GCA.esc(l.game)}</td></tr>`).join('')}
            </tbody>
          </table>
        </div>

        <div class="section-title"><span>Game Accessibility Guidelines &amp; コンソール安全枠 数値基準表</span></div>
        <div class="data-table-wrap">
          <table class="data-table">
            <thead><tr><th>項目</th><th>推奨基準値</th><th>実戦ポイント</th></tr></thead>
            <tbody>
              ${ACCESSIBILITY_SPECS.map((s) => `<tr><td><strong>${GCA.esc(s.item)}</strong></td><td class="mono" style="font-weight:800">${GCA.esc(s.spec)}</td><td>${GCA.esc(s.note)}</td></tr>`).join('')}
            </tbody>
          </table>
        </div>
      `;
      panel.appendChild(refSec);

      const devHost = ctrl.querySelector('#ly-devs');
      DEVICES.forEach((d) => {
        const b = GCA.el('button', { type: 'button', className: 'btn btn-sm' + (d.id === deviceId ? ' btn-info' : ''), text: d.label });
        b.dataset.dev = d.id;
        b.addEventListener('click', () => {
          deviceId = d.id;
          selectedZoneIdx = 0;
          devHost.querySelectorAll('button').forEach((x) => x.classList.toggle('btn-info', x.dataset.dev === d.id));
          renderStage();
        });
        devHost.appendChild(b);
      });

      function renderStage() {
        const g = GENRES.find((x) => x.id === genreId) || GENRES[0];
        const dev = DEVICES.find((x) => x.id === deviceId) || DEVICES[0];
        const zones = mode === 'good' ? (g.zones[dev.id] || g.zones.pc) : BAD_ZONES[dev.id];
        if (selectedZoneIdx >= zones.length) selectedZoneIdx = 0;

        stageSec.querySelector('#ly-title').textContent =
          (mode === 'good' ? '✓ 最適配置: ' : '× やりがちNG配置: ') + `${g.name} — ${dev.label}`;
        stageSec.querySelector('#ly-summary').textContent =
          mode === 'good'
            ? g.summary + '（各ブロックをクリック/タップすると配置理由とUX法則を表示）'
            : 'ゲーム開発でよく起きる配置失敗パターンです。赤い破線ブロックをクリックして「なぜダメか」を確認できます。';

        const vp = stageSec.querySelector('#ly-viewport');
        vp.className = 'layout-viewport' + (mode === 'bad' ? ' bad-mode' : '');
        vp.style.width = dev.w + 'px';
        vp.style.height = dev.h + 'px';
        vp.innerHTML = '';

        // Safe area overlays
        if (showSafe) {
          vp.appendChild(GCA.el('div', { className: 'layout-overlay-safe90' }));
          if (dev.id === 'pc') vp.appendChild(GCA.el('div', { className: 'layout-overlay-safe80' }));
          if (dev.id === 'mob-land') {
            vp.appendChild(GCA.el('div', { style: 'position:absolute;left:0;top:30%;width:14px;height:40%;background:#0E1014;z-index:5' }));
          } else if (dev.id === 'mob-port') {
            vp.appendChild(GCA.el('div', { style: 'position:absolute;left:35%;top:0;width:30%;height:14px;background:#0E1014;z-index:5' }));
            vp.appendChild(GCA.el('div', { style: 'position:absolute;left:34%;bottom:5px;width:32%;height:4px;background:#888;z-index:5' }));
          }
        }

        // Center Action Sanctuary
        if (showSanctuary) {
          vp.appendChild(GCA.el('div', {
            className: 'layout-overlay-sanctuary',
            html: '中央アクション聖域<br>(常駐UIを置かない)'
          }));
        }

        // Thumb Reach Zones for Mobile
        if (showThumb && dev.id !== 'pc') {
          const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
          svg.setAttribute('class', 'layout-overlay-thumb');
          svg.setAttribute('viewBox', `0 0 ${dev.w} ${dev.h}`);
          if (dev.id === 'mob-land') {
            svg.innerHTML = `
              <circle cx="84" cy="${dev.h - 46}" r="74" fill="rgba(56,183,100,0.22)" stroke="rgba(110,224,148,0.65)" stroke-dasharray="4 3"/>
              <circle cx="${dev.w - 84}" cy="${dev.h - 46}" r="74" fill="rgba(56,183,100,0.22)" stroke="rgba(110,224,148,0.65)" stroke-dasharray="4 3"/>
            `;
          } else {
            svg.innerHTML = `
              <rect x="0" y="0" width="${dev.w}" height="${dev.h * 0.25}" fill="rgba(201,56,43,0.16)"/>
              <circle cx="${dev.w * 0.72}" cy="${dev.h * 0.85}" r="${dev.w * 0.65}" fill="rgba(56,183,100,0.20)" stroke="rgba(110,224,148,0.65)" stroke-dasharray="4 3"/>
            `;
          }
          vp.appendChild(svg);
        }

        // Interactive HUD Zone Blocks
        zones.forEach((z, idx) => {
          const btn = GCA.el('button', {
            type: 'button',
            className: 'layout-zone-block' + (mode === 'bad' ? ' zone-bad' : '') + (idx === selectedZoneIdx ? ' active' : ''),
            style: `left:${z.x}%;top:${z.y}%;width:${z.w}%;height:${z.h}%`
          });
          btn.innerHTML = `<div><span class="layout-zone-badge">${GCA.esc(z.order)}</span>${GCA.esc(z.label)}</div>`;
          btn.addEventListener('click', () => {
            selectedZoneIdx = idx;
            renderStage();
          });
          vp.appendChild(btn);
        });

        // Inspector Details
        const cur = zones[selectedZoneIdx];
        const insp = stageSec.querySelector('#ly-inspector');
        insp.innerHTML = `
          <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px">
            <strong>[${GCA.esc(cur.order)}] ${GCA.esc(cur.label)}</strong>
            <span class="pill ${mode === 'bad' ? 'pill-err' : 'pill-ok'}">${GCA.esc(cur.law)}</span>
          </div>
          <p style="margin:0;font-size:13px">${GCA.esc(cur.why)}</p>
          <div class="muted-sm" style="margin-top:6px">座標比率: left ${cur.x}% / top ${cur.y}% / width ${cur.w}% / height ${cur.h}%</div>
        `;

        // Actions: Copy Layout Spec + Pin
        const actHost = layerBar.querySelector('#ly-actions');
        actHost.innerHTML = '';
        const specText = `[${g.name} / ${dev.label}]\n` + (g.zones[dev.id] || g.zones.pc).map((z) => `${z.order}. ${z.label} (left:${z.x}%, top:${z.y}%, w:${z.w}%, h:${z.h}%) — ${z.why}`).join('\n');
        const bC = GCA.el('button', { type: 'button', className: 'btn btn-sm btn-info', text: '配置仕様コピー' });
        bC.addEventListener('click', () => GCA.copyText(specText, g.name + ' UI配置仕様'));
        const bP = GCA.makePinButton({
          key: `layout:${g.id}:${dev.id}`,
          category: '最適UI配置',
          title: `${g.name} (${dev.aspect})`,
          devName: `${g.devName}/${dev.id}`,
          note: g.summary
        });
        actHost.append(bC, bP);
        GCA._syncPinButtons();
      }

      ctrl.querySelector('#ly-genre').addEventListener('change', (e) => { genreId = e.target.value; selectedZoneIdx = 0; renderStage(); });
      ctrl.querySelector('#ly-good-btn').addEventListener('click', () => {
        mode = 'good'; selectedZoneIdx = 0;
        ctrl.querySelector('#ly-good-btn').className = 'btn btn-sm btn-primary';
        ctrl.querySelector('#ly-bad-btn').className = 'btn btn-sm btn-danger-ghost';
        renderStage();
      });
      ctrl.querySelector('#ly-bad-btn').addEventListener('click', () => {
        mode = 'bad'; selectedZoneIdx = 0;
        ctrl.querySelector('#ly-bad-btn').className = 'btn btn-sm btn-primary';
        ctrl.querySelector('#ly-good-btn').className = 'btn btn-sm';
        renderStage();
      });
      layerBar.querySelector('#ly-ov-sanc').addEventListener('change', (e) => { showSanctuary = e.target.checked; renderStage(); });
      layerBar.querySelector('#ly-ov-safe').addEventListener('change', (e) => { showSafe = e.target.checked; renderStage(); });
      layerBar.querySelector('#ly-ov-thumb').addEventListener('change', (e) => { showThumb = e.target.checked; renderStage(); });

      renderStage();

      GCA.registerSearchItems('layout', GENRES.map((g) => ({
        title: '最適UI配置: ' + g.name,
        devName: g.devName,
        keywords: g.summary + ' UI配置 レイアウト 視線 フィッツ 字幕 セーフエリア',
        onSelect: () => {
          genreId = g.id;
          ctrl.querySelector('#ly-genre').value = g.id;
          renderStage();
        }
      })));
    }
  });
})();
