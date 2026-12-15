/* ==========================================================================
   Module 2: Icons Gallery — 236 OS-Independent Appearance-Identical Icons
   + 76 Unicode Reference Symbols (Clearly Marked OS-Dependent / Strict Rule)
   1) 144 Handcrafted Inline SVG Game Icons (currentColor & non-scaling-stroke)
   2) 64 Pixel-Art Matrix Icons (48 × 8x8 + 16 × 12x12; JS Array & SVG crispEdges)
   3) 28 Pure CSS Single-Element Geometric Icons
   4) 76 Unicode Game Symbols (Strict-mode notice + direct guide to OS-independent tabs)
   ========================================================================== */
(function () {
  'use strict';

  /* 144 Handcrafted 24x24 Inline SVG Game Icons (100% Original Geometric Paths) */
  const SVG_ICONS = [
    // 1. 戦闘・装備 (20)
    { id: 'svg-sword', cat: '戦闘・装備', name: '剣（ブレード）', path: '<path d="M19 3l-8.5 8.5M14 4l6 6M9 12l3 3M5 19l4-4M4 16l4 4"/>' },
    { id: 'svg-swords', cat: '戦闘・装備', name: '双剣（バトル）', path: '<path d="M5 4l13 13M19 4L6 17M4 15l5 5M15 20l5-5M4 4h4v4M20 4h-4v4"/>' },
    { id: 'svg-axe', cat: '戦闘・装備', name: '戦斧（アックス）', path: '<path d="M12 4v17M12 6c4 0 7-1 8 4-1 4-4 4-8 3M12 6c-3 0-5-1-6 3 1 3 3 3 6 3"/>' },
    { id: 'svg-spear', cat: '戦闘・装備', name: '槍（スピア）', path: '<path d="M4 20L17 7M14 5l6-1-1 6-5-5z"/>' },
    { id: 'svg-bow', cat: '戦闘・装備', name: '弓矢（レンジ）', path: '<path d="M6 19C4 14 5 7 13 5c3 4 4 10 2 14M6 19l12-12M14 7h4v4"/>' },
    { id: 'svg-wand', cat: '戦闘・装備', name: '魔法の杖', path: '<path d="M4 20l10-10M15 5l1 2 2 1-2 1-1 2-1-2-2-1 2-1z"/>' },
    { id: 'svg-shield', cat: '戦闘・装備', name: '盾（防御）', path: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3zM12 7v10"/>' },
    { id: 'svg-helmet', cat: '戦闘・装備', name: '兜（防具）', path: '<path d="M5 14a7 7 0 0 1 14 0v5h-4v-4H9v4H5v-5zM12 3v4M9 11h6"/>' },
    { id: 'svg-bomb', cat: '戦闘・装備', name: '爆弾', path: '<circle cx="10.5" cy="14" r="6"/><path d="M14.5 9.5l2-2M17 4l1 2 2 1-2 1-1 2-1-2-2-1 2-1z"/>' },
    { id: 'svg-target', cat: '戦闘・装備', name: '照準（ロックオン）', path: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>' },
    { id: 'svg-slash', cat: '戦闘・装備', name: '斬撃エフェクト', path: '<path d="M19 4C11 7 7 12 4 20c5-4 11-8 15-16z"/>' },
    { id: 'svg-skull', cat: '戦闘・装備', name: '骸骨（ボス・即死）', path: '<path d="M6 12a6 6 0 1 1 12 0c0 2.5-1 3.8-2 4.5V19H8v-2.5C7 15.8 6 14.5 6 12zM9 19v2M12 19v2M15 19v2"/><circle cx="9.5" cy="11.5" r="1.2"/><circle cx="14.5" cy="11.5" r="1.2"/>' },
    { id: 'svg-dagger', cat: '戦闘・装備', name: '短剣（ダガー）', path: '<path d="M17 5l2 2-7 7-2-2 7-7zM9 13l2 2M5 19l4-4M7 13l4 4"/>' },
    { id: 'svg-greatsword', cat: '戦闘・装備', name: '大剣（両手剣）', path: '<path d="M12 2l3 3v10H9V5l3-3zM6 15h12M12 15v7M9 22h6"/>' },
    { id: 'svg-warhammer', cat: '戦闘・装備', name: '戦鎚（ウォーハンマー）', path: '<rect x="5" y="4" width="14" height="6"/><path d="M12 10v11M9 21h6"/>' },
    { id: 'svg-mace', cat: '戦闘・装備', name: 'メイス（鈍器）', path: '<circle cx="15" cy="8" r="4"/><path d="M15 2v2M21 8h-2M19 4l-1.5 1.5M11 4l1.5 1.5M12 11l-7 9"/>' },
    { id: 'svg-armor', cat: '戦闘・装備', name: '胸鎧（胴装備）', path: '<path d="M7 4h10l3 4-3 2v10H7V10L4 8l3-4zM12 4v6M9 14h6"/>' },
    { id: 'svg-boots', cat: '戦闘・装備', name: 'ブーツ（足装備）', path: '<path d="M7 4h6v10l5 2v4H6V4zM7 9h6"/>' },
    { id: 'svg-ring', cat: '戦闘・装備', name: '指輪（アクセサリ）', path: '<circle cx="12" cy="14" r="6"/><path d="M9 7l3-4 3 4-3 2-3-2z"/>' },
    { id: 'svg-cloak', cat: '戦闘・装備', name: 'マント（外套）', path: '<path d="M8 5h8l4 15-8-2-8 2L8 5zM9 5c1 2 5 2 6 0"/>' },

    // 2. 属性・状態 (20)
    { id: 'svg-heart', cat: '属性・状態', name: 'ハート（HP）', path: '<path d="M12 20s-7.5-4.8-7.5-10A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 7.5 3c0 5.2-7.5 10-7.5 10z"/>' },
    { id: 'svg-heart-broken', cat: '属性・状態', name: '被弾ハート', path: '<path d="M12 20s-7.5-4.8-7.5-10A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 7.5 3c0 5.2-7.5 10-7.5 10zM12 7l-2 4 3 2-2 5"/>' },
    { id: 'svg-mana', cat: '属性・状態', name: 'マナ滴（MP・水）', path: '<path d="M12 3s6 6.5 6 11a6 6 0 1 1-12 0c0-4.5 6-11 6-11z"/>' },
    { id: 'svg-fire', cat: '属性・状態', name: '炎属性（ファイア）', path: '<path d="M12 3c2 3.5 6 6 6 11a6 6 0 1 1-12 0c0-2.5 1.3-4.7 3-6.5 0 2 1 3 2 3.5-.5-2.5 0-5.5 1-8z"/>' },
    { id: 'svg-ice', cat: '属性・状態', name: '氷属性（フロスト）', path: '<path d="M12 2v20M4 7l16 10M20 7L4 17M9 4l3 2 3-2M9 20l3-2 3 2"/>' },
    { id: 'svg-bolt', cat: '属性・状態', name: '雷属性（サンダー）', path: '<path d="M13 2L5 13h6l-1 9 9-12h-6l0-8z"/>' },
    { id: 'svg-poison', cat: '属性・状態', name: '毒状態（ポイズン）', path: '<path d="M9 3h6M10 3v5l-5 9a2 2 0 0 0 1.7 3h10.6A2 2 0 0 0 19 17l-5-9V3M7.5 14h9"/>' },
    { id: 'svg-wind', cat: '属性・状態', name: '風属性（疾風）', path: '<path d="M3 9h11a2.5 2.5 0 1 0-2.5-2.5M3 13h15a2.5 2.5 0 1 1-2.5 2.5M3 17h8"/>' },
    { id: 'svg-sun', cat: '属性・状態', name: '光属性・昼', path: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9L17 7M7 17l-2.1 2.1"/>' },
    { id: 'svg-moon', cat: '属性・状態', name: '闇属性・夜', path: '<path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5z"/>' },
    { id: 'svg-star', cat: '属性・状態', name: '星（評価・無敵）', path: '<path d="M12 3l2.7 5.6 6.2.9-4.5 4.4 1.1 6.1L12 17l-5.5 3 1.1-6.1-4.5-4.4 6.2-.9L12 3z"/>' },
    { id: 'svg-crown', cat: '属性・状態', name: '王冠（リーダー・王）', path: '<path d="M3 18h18l-1.5-10-4.5 4-3-6-3 6-4.5-4L3 18zM4 20h16"/>' },
    { id: 'svg-earth', cat: '属性・状態', name: '土・岩属性', path: '<path d="M3 19l5-10 4 4 4-7 5 13H3z"/>' },
    { id: 'svg-leaf', cat: '属性・状態', name: '草・自然属性', path: '<path d="M5 19C5 10 11 5 19 5c0 8-5 14-14 14zM5 19l9-9"/>' },
    { id: 'svg-bleed', cat: '属性・状態', name: '出血状態', path: '<path d="M8 5s3 4 3 6.5a3 3 0 1 1-6 0C5 9 8 5 8 5zM16 10s3 4 3 6.5a3 3 0 1 1-6 0c0-2.5 3-6.5 3-6.5z"/>' },
    { id: 'svg-burn', cat: '属性・状態', name: '火傷・燃焼状態', path: '<path d="M12 4c2 3 5 5 5 9a5 5 0 1 1-10 0c0-2 1-3.5 2-5M5 20h14"/>' },
    { id: 'svg-freeze', cat: '属性・状態', name: '凍結状態', path: '<polygon points="12,3 20,7.5 20,16.5 12,21 4,16.5 4,7.5"/><path d="M12 7v10M7.5 9.5l9 5M16.5 9.5l-9 5"/>' },
    { id: 'svg-shock', cat: '属性・状態', name: '感電・麻痺', path: '<circle cx="12" cy="12" r="8"/><path d="M13 6l-4 6h4l-1 6 4-6h-4l1-6z"/>' },
    { id: 'svg-barrier', cat: '属性・状態', name: 'バリア・無敵膜', path: '<polygon points="12,2 21,7 21,17 12,22 3,17 3,7"/><circle cx="12" cy="12" r="4"/>' },
    { id: 'svg-crit', cat: '属性・状態', name: 'クリティカル閃光', path: '<path d="M12 2l2 7 7 3-7 3-2 7-2-7-7-3 7-3 2-7z"/>' },

    // 3. アイテム・資源 (22)
    { id: 'svg-potion', cat: 'アイテム・資源', name: '回復ポーション', path: '<path d="M9 3h6M10 3v4l-4 5.5A5.5 5.5 0 0 0 10.5 21h3A5.5 5.5 0 0 0 18 12.5L14 7V3M8 14h8"/>' },
    { id: 'svg-key', cat: 'アイテム・資源', name: '鍵（キーアイテム）', path: '<circle cx="7.5" cy="12" r="4"/><path d="M11.5 12H21M17 12v4M20 12v3"/>' },
    { id: 'svg-chest', cat: 'アイテム・資源', name: '宝箱（ルート）', path: '<rect x="3" y="6" width="18" height="14" rx="1"/><path d="M3 11h18M10 11v4h4v-4"/>' },
    { id: 'svg-coin', cat: 'アイテム・資源', name: 'コイン（通貨）', path: '<circle cx="12" cy="12" r="8"/><path d="M12 7v10M9.5 9.5h5M9.5 14.5h5"/>' },
    { id: 'svg-gem', cat: 'アイテム・資源', name: '宝石（ジェム）', path: '<path d="M6 4h12l4 5-10 12L2 9l4-5zM2 9h20M8 4l4 17 4-17"/>' },
    { id: 'svg-scroll', cat: 'アイテム・資源', name: '巻物（スキル書）', path: '<path d="M6 4h11a2 2 0 0 1 2 2v2h-2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM8 9h6M8 13h6"/>' },
    { id: 'svg-book', cat: 'アイテム・資源', name: '図鑑・魔導書', path: '<path d="M4 5a2 2 0 0 1 2-2h12v17H6a2 2 0 0 1-2-2V5zM4 17a2 2 0 0 1 2-2h12M9 7h5"/>' },
    { id: 'svg-bag', cat: 'アイテム・資源', name: 'インベントリ鞄', path: '<path d="M8 7V5a4 4 0 0 1 8 0v2M5 7h14l1 13H4L5 7zM9 12h6"/>' },
    { id: 'svg-food', cat: 'アイテム・資源', name: '食料（スタミナ回復）', path: '<path d="M12 7c-4-2-7 1-7 5.5S8 20 12 19c4 1 7-2 7-6.5S16 5 12 7zM12 7c0-2 1.5-4 3.5-4"/>' },
    { id: 'svg-map', cat: 'アイテム・資源', name: 'ワールドマップ', path: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2V6zM9 4v14M15 6v14"/>' },
    { id: 'svg-compass', cat: 'アイテム・資源', name: 'コンパス（方角）', path: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5 5-2z"/>' },
    { id: 'svg-flag', cat: 'アイテム・資源', name: '旗（チェックポイント）', path: '<path d="M5 21V4m0 1h12l-2.5 4L17 13H5"/>' },
    { id: 'svg-wood', cat: 'アイテム・資源', name: '木材（丸太資源）', path: '<rect x="3" y="8" width="18" height="8" rx="3"/><circle cx="7" cy="12" r="2"/><path d="M11 10h6M13 14h5"/>' },
    { id: 'svg-stone', cat: 'アイテム・資源', name: '石材（ブロック資源）', path: '<polygon points="4,16 7,7 15,6 20,11 18,18 6,19"/><path d="M7 7l5 5 6-1"/>' },
    { id: 'svg-ore', cat: 'アイテム・資源', name: '鉄鉱石・結晶鉱', path: '<path d="M4 19l4-10 4 2 4-7 4 15H4zM10 14l2-3 2 3"/>' },
    { id: 'svg-wheat', cat: 'アイテム・資源', name: '小麦・穀物資源', path: '<path d="M12 21V4M12 15l-4-3M12 15l4-3M12 11l-4-3M12 11l4-3M12 7l-3-2M12 7l3-2"/>' },
    { id: 'svg-feather', cat: 'アイテム・資源', name: '羽根（軽量・跳躍）', path: '<path d="M19 4C12 4 7 9 5 19c8-1 14-6 14-15zM5 19L15 9"/>' },
    { id: 'svg-part', cat: 'アイテム・資源', name: '機械パーツ（クラフト）', path: '<rect x="5" y="5" width="14" height="14"/><circle cx="12" cy="12" r="3"/><path d="M5 12h4M15 12h4"/>' },
    { id: 'svg-blueprint', cat: 'アイテム・資源', name: '設計図・レシピ', path: '<rect x="4" y="4" width="16" height="16"/><path d="M8 8h8v8H8V8zM8 12h8M12 8v8"/>' },
    { id: 'svg-hammer', cat: 'アイテム・資源', name: 'ハンマー（建築・修理）', path: '<path d="M4 20l9-9M10 5l5-2 6 6-3 3-5-5-3-2z"/>' },
    { id: 'svg-pickaxe', cat: 'アイテム・資源', name: 'ツルハシ（採掘）', path: '<path d="M4 20L15 9M7 5c5 0 9 3 12 10M11 7l6 6"/>' },
    { id: 'svg-fishing', cat: 'アイテム・資源', name: '釣竿（採取）', path: '<path d="M5 20L14 4c3 0 5 2 5 5v6a2 2 0 1 1-4 0v-1"/>' },

    // 4. システム・UI (26)
    { id: 'svg-gear', cat: 'システム・UI', name: '歯車（設定）', path: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.2 2.2M16.9 16.9l2.2 2.2M19.1 4.9l-2.2 2.2M7.1 16.9l-2.2 2.2"/>' },
    { id: 'svg-vol-on', cat: 'システム・UI', name: '音量オン（BGM/SE）', path: '<path d="M4 9h4l5-4v14l-5-4H4V9zM16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>' },
    { id: 'svg-vol-off', cat: 'システム・UI', name: 'ミュート（消音）', path: '<path d="M4 9h4l5-4v14l-5-4H4V9zM16 9l5 6M21 9l-5 6"/>' },
    { id: 'svg-play', cat: 'システム・UI', name: '再生・ゲーム開始', path: '<path d="M6 4l14 8-14 8V4z"/>' },
    { id: 'svg-pause', cat: 'システム・UI', name: '一時停止（ポーズ）', path: '<rect x="5" y="4" width="5" height="16"/><rect x="14" y="4" width="5" height="16"/>' },
    { id: 'svg-retry', cat: 'システム・UI', name: 'リトライ（再挑戦）', path: '<path d="M4 12a8 8 0 1 1 2.3 5.6M4 7v5h5"/>' },
    { id: 'svg-save', cat: 'システム・UI', name: 'セーブ（記録）', path: '<path d="M4 4h13l3 3v13H4V4zM7 4v6h8V4M8 20v-6h8v6"/>' },
    { id: 'svg-load', cat: 'システム・UI', name: 'ロード（読込）', path: '<path d="M12 4v11M8 11l4 4 4-4M4 17v3h16v-3"/>' },
    { id: 'svg-home', cat: 'システム・UI', name: 'タイトルへ戻る', path: '<path d="M3 11l9-7 9 7M6 9.5V20h12V9.5M10 20v-6h4v6"/>' },
    { id: 'svg-info', cat: 'システム・UI', name: 'ヘルプ・詳細情報', path: '<circle cx="12" cy="12" r="9"/><path d="M12 10v6M12 7h.01"/>' },
    { id: 'svg-warn', cat: 'システム・UI', name: '警告（危険・注意）', path: '<path d="M12 3L2 20h20L12 3zM12 9v5M12 17h.01"/>' },
    { id: 'svg-lock', cat: 'システム・UI', name: 'ロック（未解放）', path: '<rect x="5" y="10" width="14" height="10" rx="1"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>' },
    { id: 'svg-unlock', cat: 'システム・UI', name: 'アンロック（解放済）', path: '<rect x="5" y="10" width="14" height="10" rx="1"/><path d="M8 10V7a4 4 0 0 1 7.6-1.7"/>' },
    { id: 'svg-search', cat: 'システム・UI', name: '調べる・検索', path: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/>' },
    { id: 'svg-dpad', cat: 'システム・UI', name: '十字キー（方向入力）', path: '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6V3z"/>' },
    { id: 'svg-gamepad', cat: 'システム・UI', name: 'ゲームパッド', path: '<path d="M6 8h12a4 4 0 0 1 3.8 5.2l-1 3.3A2.5 2.5 0 0 1 16 17l-1.5-2h-5L8 17a2.5 2.5 0 0 1-4.8-.5l-1-3.3A4 4 0 0 1 6 8zM7 11v4M5 13h4"/>' },
    { id: 'svg-trophy', cat: 'システム・UI', name: 'トロフィー（実績）', path: '<path d="M7 4h10v5a5 5 0 0 1-10 0V4zM7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3M12 14v5M8 19h8"/>' },
    { id: 'svg-clock', cat: 'システム・UI', name: 'タイマー・制限時間', path: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>' },
    { id: 'svg-chat', cat: 'システム・UI', name: '会話・メッセージ', path: '<path d="M4 5h16v11H9l-5 4V5zM8 9h8M8 12h5"/>' },
    { id: 'svg-eye', cat: 'システム・UI', name: '索敵・視界・表示切替', path: '<path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6-10-6-10-6z"/><circle cx="12" cy="12" r="2.5"/>' },
    { id: 'svg-back', cat: 'システム・UI', name: '戻る・キャンセル矢印', path: '<path d="M9 6l-6 6 6 6M3 12h12a5 5 0 0 1 0 10h-2"/>' },
    { id: 'svg-sync', cat: 'システム・UI', name: '更新・リフレッシュ', path: '<path d="M20 7v5h-5M4 17v-5h5M5.5 9A7.5 7.5 0 0 1 19 8M18.5 15A7.5 7.5 0 0 1 5 16"/>' },
    { id: 'svg-share', cat: 'システム・UI', name: '共有・エクスポート', path: '<circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="M8.3 10.7l7.4-4.4M8.3 13.3l7.4 4.4"/>' },
    { id: 'svg-trash', cat: 'システム・UI', name: '削除・アイテム破棄', path: '<path d="M4 6h16M9 6V4h6v2M6 6l1 14h10l1-14M10 10v6M14 10v6"/>' },
    { id: 'svg-filter', cat: 'システム・UI', name: '絞り込み・ソート', path: '<path d="M3 5h18l-7 8v6l-4-2v-4L3 5z"/>' },
    { id: 'svg-check-circle', cat: 'システム・UI', name: '完了・達成チェック', path: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.5 2.5L16 9.5"/>' },

    // 5. バフ・探索 (28)
    { id: 'svg-atk-up', cat: 'バフ・探索', name: '攻撃力UP', path: '<path d="M12 4l6 6h-4v10h-4V10H6l6-6z"/>' },
    { id: 'svg-def-down', cat: 'バフ・探索', name: '防御力DOWN', path: '<path d="M12 20l-6-6h4V4h4v10h4l-6 6z"/>' },
    { id: 'svg-speed', cat: 'バフ・探索', name: '加速・ヘイスト', path: '<path d="M4 17l6-5-6-5v10zm9 0l6-5-6-5v10z"/>' },
    { id: 'svg-regen', cat: 'バフ・探索', name: '継続回復・リジェネ', path: '<path d="M10 4h4v6h6v4h-6v6h-4v-6H4v-4h6V4z"/>' },
    { id: 'svg-silence', cat: 'バフ・探索', name: '沈黙・封印', path: '<circle cx="12" cy="12" r="8"/><path d="M6.3 6.3l11.4 11.4"/>' },
    { id: 'svg-sleep', cat: 'バフ・探索', name: '睡眠状態', path: '<path d="M5 6h6l-6 6h6M13 12h6l-6 6h6"/>' },
    { id: 'svg-stun', cat: 'バフ・探索', name: '気絶・スタン', path: '<path d="M12 3a9 9 0 1 0 9 9M12 7a5 5 0 1 0 5 5"/>' },
    { id: 'svg-curse', cat: 'バフ・探索', name: '呪い・デバフ', path: '<path d="M12 3l8 16H4L12 3zM12 9v4M12 16h.01"/>' },
    { id: 'svg-castle', cat: 'バフ・探索', name: '城・拠点', path: '<path d="M4 20V8h3V5h3v3h4V5h3v3h3v12H4zM10 20v-5h4v5"/>' },
    { id: 'svg-village', cat: 'バフ・探索', name: '村・宿屋', path: '<path d="M3 12l9-7 9 7M6 10v10h12V10M10 20v-5h4v5"/>' },
    { id: 'svg-cave', cat: 'バフ・探索', name: '洞窟・ダンジョン', path: '<path d="M3 20l4-12 5-4 5 4 4 12H3zM9 20v-6a3 3 0 0 1 6 0v6"/>' },
    { id: 'svg-anvil', cat: 'バフ・探索', name: '鍛冶屋・強化', path: '<path d="M3 9h14l4-3v5c-3 0-5 1-6 4H7c-1-3-2-4-4-4V9zM7 15l-1 5h10l-1-5"/>' },
    { id: 'svg-shop', cat: 'バフ・探索', name: 'ショップ・商店', path: '<path d="M4 9l2-5h12l2 5M4 9h16v11H4V9zM9 14h6"/>' },
    { id: 'svg-ship', cat: 'バフ・探索', name: '帆船・航海', path: '<path d="M12 4v11M12 5l7 7h-7M3 16h18l-2 4H5l-2-4z"/>' },
    { id: 'svg-ladder', cat: 'バフ・探索', name: '梯子（昇降）', path: '<path d="M8 3v18M16 3v18M8 7h8M8 12h8M8 17h8"/>' },
    { id: 'svg-torch', cat: 'バフ・探索', name: '松明（光源）', path: '<path d="M10 11h4l-1 10h-2l-1-10zM12 3c2 2 3 4 3 6a3 3 0 0 1-6 0c0-2 1-4 3-6z"/>' },
    { id: 'svg-tent', cat: 'バフ・探索', name: 'キャンプ・野営', path: '<path d="M3 19L12 5l9 14H3zM12 11l3 8H9l3-8z"/>' },
    { id: 'svg-campfire', cat: 'バフ・探索', name: '焚き火（休憩）', path: '<path d="M5 20l14-4M5 16l14 4M12 4c2 2.5 4 4.5 4 7.5a4 4 0 0 1-8 0C8 8.5 10 6.5 12 4z"/>' },
    { id: 'svg-dice', cat: 'バフ・探索', name: 'サイコロ（乱数）', path: '<rect x="4" y="4" width="16" height="16" rx="2"/><circle cx="9" cy="9" r="1"/><circle cx="15" cy="9" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="9" cy="15" r="1"/><circle cx="15" cy="15" r="1"/>' },
    { id: 'svg-cards', cat: 'バフ・探索', name: 'カード・デッキ', path: '<rect x="7" y="4" width="12" height="16" rx="1"/><path d="M5 7H4v13h10v-1"/>' },
    { id: 'svg-hourglass', cat: 'バフ・探索', name: '砂時計（待機）', path: '<path d="M6 3h12M6 21h12M7 3v4l5 5 5-5V3M7 21v-4l5-5 5 5v4"/>' },
    { id: 'svg-bell', cat: 'バフ・探索', name: '通知ベル・警報', path: '<path d="M6 16v-5a6 6 0 1 1 12 0v5l2 2H4l2-2zM10 18a2 2 0 0 0 4 0"/>' },
    { id: 'svg-magnet', cat: 'バフ・探索', name: 'マグネット（回収）', path: '<path d="M6 4v8a6 6 0 0 0 12 0V4h-3v8a3 3 0 0 1-6 0V4H6zM6 8h3M15 8h3"/>' },
    { id: 'svg-footprint', cat: 'バフ・探索', name: '足跡・追跡', path: '<ellipse cx="9" cy="11" rx="2.5" ry="4"/><circle cx="9" cy="18" r="1.5"/><ellipse cx="16" cy="8" rx="2.2" ry="3.5"/><circle cx="16" cy="14" r="1.4"/>' },
    { id: 'svg-portal', cat: 'バフ・探索', name: 'ワープ門・ポータル', path: '<ellipse cx="12" cy="12" rx="6" ry="9"/><ellipse cx="12" cy="12" rx="3" ry="5"/>' },
    { id: 'svg-signpost', cat: 'バフ・探索', name: '道標・看板', path: '<path d="M12 4v17M5 7h12l2 2.5L17 12H5V7zM8 21h8"/>' },
    { id: 'svg-stairs', cat: 'バフ・探索', name: '階段（階層移動）', path: '<path d="M4 20h16V4h-4v4h-4v4H8v4H4v4z"/>' },
    { id: 'svg-bridge', cat: 'バフ・探索', name: '橋（渡河ポイント）', path: '<path d="M3 11h18M4 11v7M20 11v7M4 16c4-3 12-3 16 0M9 11v3M15 11v3"/>' },

    // 6. 入力プロンプト（汎用・商標非依存・全OS見た目同一） (28)
    { id: 'svg-key-w', cat: '入力プロンプト', name: 'キー枠 [W]', path: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M7.5 8l1.5 8 3-5 3 5 1.5-8"/>' },
    { id: 'svg-key-a', cat: '入力プロンプト', name: 'キー枠 [A]', path: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M8.5 16L12 8l3.5 8M9.5 13.5h5"/>' },
    { id: 'svg-key-s', cat: '入力プロンプト', name: 'キー枠 [S]', path: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M15 9.5C15 8.5 13.5 8 12 8s-3 .7-3 2c0 2.5 6 1.5 6 4 0 1.3-1.5 2-3 2s-3-.5-3-1.5"/>' },
    { id: 'svg-key-d', cat: '入力プロンプト', name: 'キー枠 [D]', path: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 8h3.5a3.5 3.5 0 0 1 0 8H9V8z"/>' },
    { id: 'svg-key-e', cat: '入力プロンプト', name: 'キー枠 [E] 調べる', path: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M15 8H9v8h6M9 12h5"/>' },
    { id: 'svg-key-f', cat: '入力プロンプト', name: 'キー枠 [F] アクション', path: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M15 8H9v8M9 12h5"/>' },
    { id: 'svg-key-space', cat: '入力プロンプト', name: 'キー枠 [SPACE]', path: '<rect x="2" y="7" width="20" height="10" rx="2"/><path d="M7 13v1.5h10V13"/>' },
    { id: 'svg-key-enter', cat: '入力プロンプト', name: 'キー枠 [ENTER]', path: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M16 9v4H8M10.5 10.5L8 13l2.5 2.5"/>' },
    { id: 'svg-key-shift', cat: '入力プロンプト', name: 'キー枠 [SHIFT]', path: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M12 8l4 4h-2.5v3h-3v-3H8l4-4z"/>' },
    { id: 'svg-key-esc', cat: '入力プロンプト', name: 'キー枠 [ESC]', path: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M8 9l8 6M16 9l-8 6"/>' },
    { id: 'svg-key-up', cat: '入力プロンプト', name: '方向キー [↑]', path: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M12 7l4 5h-2.5v5h-3v-5H8l4-5z"/>' },
    { id: 'svg-key-down', cat: '入力プロンプト', name: '方向キー [↓]', path: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M12 17l4-5h-2.5V7h-3v5H8l4 5z"/>' },
    { id: 'svg-key-left', cat: '入力プロンプト', name: '方向キー [←]', path: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M7 12l5-4v2.5h5v3h-5V16l-5-4z"/>' },
    { id: 'svg-key-right', cat: '入力プロンプト', name: '方向キー [→]', path: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M17 12l-5-4v2.5H7v3h5V16l5-4z"/>' },
    { id: 'svg-mouse-l', cat: '入力プロンプト', name: 'マウス左クリック', path: '<rect x="6" y="3" width="12" height="18" rx="6"/><path d="M12 3v7M6 10h12M9 6.5v1.5"/>' },
    { id: 'svg-mouse-r', cat: '入力プロンプト', name: 'マウス右クリック', path: '<rect x="6" y="3" width="12" height="18" rx="6"/><path d="M12 3v7M6 10h12M15 6.5v1.5"/>' },
    { id: 'svg-mouse-wheel', cat: '入力プロンプト', name: 'マウスホイール', path: '<rect x="6" y="3" width="12" height="18" rx="6"/><rect x="10.5" y="6" width="3" height="5" rx="1"/>' },
    { id: 'svg-pad-south', cat: '入力プロンプト', name: '汎用パッド 下ボタン(決定)', path: '<circle cx="12" cy="5" r="2.2"/><circle cx="19" cy="12" r="2.2"/><circle cx="5" cy="12" r="2.2"/><circle cx="12" cy="19" r="3" fill="currentColor"/>' },
    { id: 'svg-pad-east', cat: '入力プロンプト', name: '汎用パッド 右ボタン', path: '<circle cx="12" cy="5" r="2.2"/><circle cx="19" cy="12" r="3" fill="currentColor"/><circle cx="5" cy="12" r="2.2"/><circle cx="12" cy="19" r="2.2"/>' },
    { id: 'svg-pad-west', cat: '入力プロンプト', name: '汎用パッド 左ボタン', path: '<circle cx="12" cy="5" r="2.2"/><circle cx="19" cy="12" r="2.2"/><circle cx="5" cy="12" r="3" fill="currentColor"/><circle cx="12" cy="19" r="2.2"/>' },
    { id: 'svg-pad-north', cat: '入力プロンプト', name: '汎用パッド 上ボタン', path: '<circle cx="12" cy="5" r="3" fill="currentColor"/><circle cx="19" cy="12" r="2.2"/><circle cx="5" cy="12" r="2.2"/><circle cx="12" cy="19" r="2.2"/>' },
    { id: 'svg-pad-l1', cat: '入力プロンプト', name: '汎用バンパー [L1]', path: '<path d="M4 16v-4a6 6 0 0 1 6-6h10v10H4zM9 9v5h3M15 9v5"/>' },
    { id: 'svg-pad-r1', cat: '入力プロンプト', name: '汎用バンパー [R1]', path: '<path d="M20 16v-4a6 6 0 0 0-6-6H4v10h16zM8 14V9h3a1.5 1.5 0 0 1 0 3H8m2 0l2 2M15 9v5"/>' },
    { id: 'svg-pad-l2', cat: '入力プロンプト', name: '汎用トリガー [L2]', path: '<path d="M5 19V9a5 5 0 0 1 5-5h7l2 15H5zM9 9v6h3.5"/>' },
    { id: 'svg-pad-r2', cat: '入力プロンプト', name: '汎用トリガー [R2]', path: '<path d="M19 19V9a5 5 0 0 0-5-5H7L5 19h14zM10 15V9h3.5"/>' },
    { id: 'svg-pad-stick', cat: '入力プロンプト', name: '汎用アナログスティック', path: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2"/>' },
    { id: 'svg-touch-tap', cat: '入力プロンプト', name: 'スマホ・タップ操作', path: '<circle cx="12" cy="8" r="4"/><path d="M12 8v12M8 14l4-2 4 2"/>' },
    { id: 'svg-touch-swipe', cat: '入力プロンプト', name: 'スマホ・スワイプ操作', path: '<path d="M4 12h16M15 7l5 5-5 5M9 7l-5 5 5 5"/>' }
  ];

  /* 48 Pure JS 8x8 Pixel-Art Matrix Icons (1=primary, 2=accent, 0=transparent) */
  const PIXEL_8X8 = [
    { id: 'px-sword', name: 'ドット剣', grid: ['00000012','00000121','00001210','00012100','02011000','00210000','01022000','10000000'] },
    { id: 'px-shield', name: 'ドット盾', grid: ['01111110','12211111','12111111','11122111','11122111','01111110','00111100','00011000'] },
    { id: 'px-heart', name: 'ドットハート', grid: ['01100110','12211111','12111111','11111111','01111110','00111100','00011000','00000000'] },
    { id: 'px-potion', name: 'ドット回復薬', grid: ['00122100','00011000','00111100','01211110','12111111','11111111','11111111','01111110'] },
    { id: 'px-key', name: 'ドット鍵', grid: ['01110000','12001000','10001111','01110101','00000101','00000000','00000000','00000000'] },
    { id: 'px-coin', name: 'ドットコイン', grid: ['00111100','01221110','12112111','12112111','12112111','12112111','01111110','00111100'] },
    { id: 'px-chest', name: 'ドット宝箱', grid: ['01111110','11111111','12222221','11122111','11122111','11111111','11111111','00000000'] },
    { id: 'px-fire', name: 'ドット炎', grid: ['00010000','00111000','01121100','01222100','11222110','11222210','01122100','00111000'] },
    { id: 'px-ice', name: 'ドット氷', grid: ['00010000','01010100','00121000','11222110','00121000','01010100','00010000','00000000'] },
    { id: 'px-bolt', name: 'ドット雷', grid: ['00011100','00121000','01210000','12222100','00012100','00121000','01200000','10000000'] },
    { id: 'px-star', name: 'ドット星', grid: ['00011000','00022000','11122111','01122110','00111100','01100110','11000011','00000000'] },
    { id: 'px-crown', name: 'ドット王冠', grid: ['00000000','10011001','11011011','11111111','12122121','11111111','01111110','00000000'] },
    { id: 'px-skull', name: 'ドット骸骨', grid: ['00111100','01111110','11111111','10011001','11111111','01100110','01011010','00000000'] },
    { id: 'px-slime', name: 'ドットスライム', grid: ['00011000','00111100','01211110','12111111','11011011','11111111','11111111','01111110'] },
    { id: 'px-hero', name: 'ドット勇者', grid: ['00111100','00222200','00212100','01111110','10122101','00111100','00100100','01100110'] },
    { id: 'px-apple', name: 'ドットリンゴ', grid: ['00002200','00020000','01111110','12111111','12111111','11111111','01111110','00111100'] },
    { id: 'px-bomb', name: 'ドット爆弾', grid: ['00000202','00002020','00111000','01211100','12111110','11111110','11111110','01111100'] },
    { id: 'px-arrow', name: 'ドット矢', grid: ['00000111','00000011','00000101','00001000','00010000','02100000','22000000','02000000'] },
    { id: 'px-scroll', name: 'ドット巻物', grid: ['01111110','12222221','01111110','01211210','01111110','01222110','12222221','01111110'] },
    { id: 'px-note', name: 'ドット音符', grid: ['00011111','00010001','00010001','00010001','01110111','12111211','01100110','00000000'] },
    { id: 'px-gear', name: 'ドット歯車', grid: ['00100100','01111110','11100111','01000010','01000010','11100111','01111110','00100100'] },
    { id: 'px-pause', name: 'ドット一時停止', grid: ['00000000','01100110','01100110','01100110','01100110','01100110','01100110','00000000'] },
    { id: 'px-play', name: 'ドット再生', grid: ['01000000','01100000','01111000','01111110','01111000','01100000','01000000','00000000'] },
    { id: 'px-flag', name: 'ドット旗', grid: ['01222220','01222200','01222220','01000000','01000000','01000000','01000000','11100000'] },
    { id: 'px-gem', name: 'ドット宝石', grid: ['00111100','01221110','12211111','11111111','01111110','00111100','00011000','00000000'] },
    { id: 'px-book', name: 'ドット魔導書', grid: ['01111110','11222210','11111110','11221110','11111110','11111110','12222220','01111110'] },
    { id: 'px-up', name: 'ドット上矢印', grid: ['00011000','00111100','01111110','11111111','00011000','00011000','00011000','00011000'] },
    { id: 'px-lock', name: 'ドット錠前', grid: ['00111100','01000010','01000010','11111111','11122111','11122111','11111111','00000000'] },
    // 20 new 8x8 pixel icons -> 48 total
    { id: 'px-helmet', name: 'ドット兜', grid: ['00111100','01221110','11111111','11011011','11011011','11111111','01000010','00000000'] },
    { id: 'px-armor', name: 'ドット胸鎧', grid: ['01100110','11111111','12111121','01122110','01122110','01111110','01111110','00000000'] },
    { id: 'px-boots', name: 'ドットブーツ', grid: ['00111000','00121000','00111000','00111000','00111110','00111111','00222222','00000000'] },
    { id: 'px-ring', name: 'ドット指輪', grid: ['00022000','00222200','00111100','01000010','01000010','01000010','00111100','00000000'] },
    { id: 'px-bow', name: 'ドット弓', grid: ['00011000','00100100','01000100','10022100','01000100','00100100','00011000','00000000'] },
    { id: 'px-wand', name: 'ドット杖', grid: ['00000220','00002222','00000220','00001000','00010000','00100000','01000000','10000000'] },
    { id: 'px-axe', name: 'ドット戦斧', grid: ['00122100','01111110','01111110','00011000','00011000','00011000','00011000','00000000'] },
    { id: 'px-spear', name: 'ドット槍', grid: ['00000122','00000112','00001100','00010000','00100000','01000000','10000000','00000000'] },
    { id: 'px-water', name: 'ドット水滴', grid: ['00010000','00111000','01211100','01211100','11111110','11111110','01111100','00111000'] },
    { id: 'px-wind', name: 'ドット風', grid: ['00001100','11111010','00000000','01111110','00000010','11110100','00000000','00000000'] },
    { id: 'px-moon', name: 'ドット月', grid: ['00011100','00112000','01120000','01120000','01120000','00112000','00011100','00000000'] },
    { id: 'px-sun', name: 'ドット太陽', grid: ['00020000','02011020','00122100','21222212','00122100','02011020','00020000','00000000'] },
    { id: 'px-feather', name: 'ドット羽根', grid: ['00001110','00012210','00122100','01221000','01210000','01100000','10000000','00000000'] },
    { id: 'px-wood', name: 'ドット木材', grid: ['00000000','01111110','12111111','12122111','11111111','01111110','00000000','00000000'] },
    { id: 'px-ore', name: 'ドット鉱石', grid: ['00011000','00121100','01112110','11211111','11111211','01111110','00000000','00000000'] },
    { id: 'px-meat', name: 'ドット肉', grid: ['00011100','00122110','01121111','01111111','00111110','02200000','22000000','00000000'] },
    { id: 'px-fish', name: 'ドット魚', grid: ['00000000','00111001','01211111','11111111','01111111','00111001','00000000','00000000'] },
    { id: 'px-door', name: 'ドット扉', grid: ['00111100','01111110','01111110','01111210','01111110','01111110','01111110','11111111'] },
    { id: 'px-ghost', name: 'ドット幽霊', grid: ['00111100','01111110','11011011','11011011','11111111','11111111','10110101','00000000'] },
    { id: 'px-chest-open', name: 'ドット開宝箱', grid: ['01222210','12222221','00000000','11122111','11122111','11111111','11111111','00000000'] }
  ];

  /* 16 High-Detail 12x12 Pixel-Art Matrix Icons (100% OS-Independent) */
  const PIXEL_12X12 = [
    { id: 'px12-hero', name: '高精細12×12 勇者', grid: ['000011110000','000112211000','000122221000','000121211000','000012210000','001111111100','011012210110','010012210010','000011110000','000011011000','000110001100','000000000000'] },
    { id: 'px12-dragon', name: '高精細12×12 竜の頭', grid: ['010000000010','011001100110','001111111100','001111111100','011211112110','011111111110','001112211100','000111111000','001101101100','000111111000','000010010000','000000000000'] },
    { id: 'px12-shield', name: '高精細12×12 騎士の大盾', grid: ['001111111100','012222222210','012112211210','012112211210','012222222210','012112211210','012112211210','001112211100','001112211100','000112211000','000011110000','000001100000'] },
    { id: 'px12-greatsword', name: '高精細12×12 大剣', grid: ['000000000012','000000000121','000000001210','000000012100','000000121000','001001210000','001112100000','000121000000','001211100000','012100110000','121000000000','110000000000'] },
    { id: 'px12-elixir', name: '高精細12×12 霊薬ボトル', grid: ['000012210000','000001100000','000011110000','000112211000','001122111100','011221111110','011211111110','011111111110','011111111110','001111111100','000111111000','000000000000'] },
    { id: 'px12-chest', name: '高精細12×12 豪華宝箱', grid: ['001111111100','012222222210','111111111111','111111111111','122222222221','111112211111','111112211111','111111111111','111111111111','122222222221','011111111110','000000000000'] },
    { id: 'px12-castle', name: '高精細12×12 城塞', grid: ['010100001010','011101101110','011111111110','012112211210','011111111110','011111111110','011100001110','011102201110','011102201110','011102201110','111111111111','000000000000'] },
    { id: 'px12-rune', name: '高精細12×12 魔法陣', grid: ['000011110000','001100001100','010002200010','010020020010','100201102001','102012210201','102012210201','100201102001','010020020010','010002200010','001100001100','000011110000'] },
    { id: 'px12-fireball', name: '高精細12×12 火球', grid: ['000000100000','000001110000','000011211000','000112221100','001122222110','011222222210','011222222210','011122222110','001112221100','000111111000','000011110000','000000000000'] },
    { id: 'px12-crystal', name: '高精細12×12 氷晶', grid: ['000001100000','000012210000','000122111000','001221111100','012211111110','012111111110','011111111110','001111111100','000111111000','000011110000','000001100000','000000000000'] },
    { id: 'px12-boss', name: '高精細12×12 骸骨ボス', grid: ['000111111000','001111111100','011111111110','011111111110','011001100110','011021120110','011111111110','001110011100','000111111000','000101101000','000101101000','000000000000'] },
    { id: 'px12-king-slime', name: '高精細12×12 王冠スライム', grid: ['000202202000','000222222000','000011110000','001111111100','011211111110','012111111110','111011110111','111011110111','111111111111','111101101111','011111111110','001111111100'] },
    { id: 'px12-airship', name: '高精細12×12 飛空艇', grid: ['000111111000','001222222100','012211112210','011111111110','001111111100','000010010000','001111111100','011212121110','001111111100','000111111000','000000000000','000000000000'] },
    { id: 'px12-compass', name: '高精細12×12 羅針盤', grid: ['000111111000','001002200100','010002200010','100001100001','100012210001','102122221101','102111111101','100011110001','100001100001','010001100010','001000000100','000111111000'] },
    { id: 'px12-crown', name: '高精細12×12 王冠', grid: ['000000000000','010001100010','011012210110','011112211110','011111111110','012112211210','011111111110','012222222210','011111111110','001111111100','000000000000','000000000000'] },
    { id: 'px12-campfire', name: '高精細12×12 焚き火', grid: ['000001000000','000011100000','000112110000','000122210000','001122211000','001122211000','000112110000','010011100100','001100011000','011111111110','110000000011','000000000000'] }
  ];

  /* 28 Pure CSS Single-Element Geometric Shape Icons (100% OS-Independent) */
  const CSS_ICONS = [
    { id: 'css-play', cls: 'css-ico-play', name: 'CSS再生三角', note: 'border三角のみ' },
    { id: 'css-pause', cls: 'css-ico-pause', name: 'CSS一時停止', note: '::before + ::after' },
    { id: 'css-stop', cls: 'css-ico-stop', name: 'CSS停止', note: '単一矩形' },
    { id: 'css-ff', cls: 'css-ico-ff', name: 'CSS早送り(>>)', note: '三角2連' },
    { id: 'css-close', cls: 'css-ico-close', name: 'CSS閉じる(×)', note: '45度回転2本' },
    { id: 'css-plus', cls: 'css-ico-plus', name: 'CSSプラス(+)', note: '十字バー' },
    { id: 'css-minus', cls: 'css-ico-minus', name: 'CSSマイナス(-)', note: '横バー' },
    { id: 'css-check', cls: 'css-ico-check', name: 'CSSチェック', note: 'L字border回転' },
    { id: 'css-arrow-r', cls: 'css-ico-arrow-r', name: 'CSS右矢印', note: '棒＋L字先端' },
    { id: 'css-arrow-l', cls: 'css-ico-arrow-l', name: 'CSS左矢印', note: '戻る・左移動' },
    { id: 'css-arrow-u', cls: 'css-ico-arrow-u', name: 'CSS上矢印', note: '強化・上移動' },
    { id: 'css-arrow-d', cls: 'css-ico-arrow-d', name: 'CSS下矢印', note: '低下・下移動' },
    { id: 'css-chevron-d', cls: 'css-ico-chevron-d', name: 'CSS下シェブロン', note: '開閉アコーディオン' },
    { id: 'css-chev-l', cls: 'css-ico-chev-l', name: 'CSS左シェブロン', note: '前ページ' },
    { id: 'css-chev-r', cls: 'css-ico-chev-r', name: 'CSS右シェブロン', note: '次ページ' },
    { id: 'css-menu', cls: 'css-ico-menu', name: 'CSS三本線メニュー', note: 'box-shadow複製' },
    { id: 'css-search', cls: 'css-ico-search', name: 'CSS虫眼鏡', note: '円＋斜め柄' },
    { id: 'css-heart', cls: 'css-ico-heart', name: 'CSSハート', note: '丸角矩形2枚' },
    { id: 'css-diamond', cls: 'css-ico-diamond', name: 'CSSダイヤ', note: '45度回転矩形' },
    { id: 'css-hex', cls: 'css-ico-hex', name: 'CSS六角バッジ', note: 'clip-path polygon' },
    { id: 'css-shield', cls: 'css-ico-shield', name: 'CSS盾バッジ', note: 'clip-path polygon' },
    { id: 'css-target', cls: 'css-ico-target', name: 'CSSターゲット', note: '二重円' },
    { id: 'css-star', cls: 'css-ico-star', name: 'CSS五芒星', note: 'clip-path 10頂点' },
    { id: 'css-warn', cls: 'css-ico-warn', name: 'CSS警告三角(!)', note: '三角＋記号' },
    { id: 'css-flag', cls: 'css-ico-flag', name: 'CSSチェックポイント旗', note: 'ポール＋燕尾旗' },
    { id: 'css-crown', cls: 'css-ico-crown', name: 'CSS王冠', note: 'clip-path 7頂点' },
    { id: 'css-bolt', cls: 'css-ico-bolt', name: 'CSS雷撃', note: 'clip-path 稲妻' },
    { id: 'css-pin', cls: 'css-ico-pin', name: 'CSSマップピン', note: 'clip-path マーカー' }
  ];

  /* 76 Unicode Symbols (OS-Dependent Reference — Strict Usage Rules) */
  const UNICODE_GROUPS = [
    { cat: 'チェス＆ボード駒', items: [{ ch: '♔', name: '白キング' }, { ch: '♕', name: '白クイーン' }, { ch: '♖', name: '白ルーク' }, { ch: '♗', name: '白ビショップ' }, { ch: '♘', name: '白ナイト' }, { ch: '♙', name: '白ポーン' }, { ch: '♚', name: '黒キング' }, { ch: '♛', name: '黒クイーン' }, { ch: '♜', name: '黒ルーク' }, { ch: '♝', name: '黒ビショップ' }, { ch: '♞', name: '黒ナイト' }, { ch: '♟', name: '黒ポーン' }] },
    { cat: 'トランプ＆サイコロ', items: [{ ch: '♠', name: 'スペード黒' }, { ch: '♥', name: 'ハート黒' }, { ch: '♦', name: 'ダイヤ黒' }, { ch: '♣', name: 'クラブ黒' }, { ch: '♤', name: 'スペード白' }, { ch: '♡', name: 'ハート白' }, { ch: '♢', name: 'ダイヤ白' }, { ch: '♧', name: 'クラブ白' }, { ch: '⚀', name: 'サイコロ1' }, { ch: '⚁', name: 'サイコロ2' }, { ch: '⚂', name: 'サイコロ3' }, { ch: '⚃', name: 'サイコロ4' }, { ch: '⚄', name: 'サイコロ5' }, { ch: '⚅', name: 'サイコロ6' }] },
    { cat: '矢印・操作・進行方向', items: [{ ch: '←', name: '左矢印' }, { ch: '↑', name: '上矢印' }, { ch: '→', name: '右矢印' }, { ch: '↓', name: '下矢印' }, { ch: '↖', name: '左上' }, { ch: '↗', name: '右上' }, { ch: '↘', name: '右下' }, { ch: '↙', name: '左下' }, { ch: '↺', name: 'リトライ左' }, { ch: '↻', name: '回転右' }, { ch: '▶', name: '再生・選択' }, { ch: '◀', name: '戻る' }, { ch: '▲', name: '上三角' }, { ch: '▼', name: '下三角' }, { ch: '⏸', name: '一時停止' }, { ch: '⏭', name: 'スキップ' }] },
    { cat: '戦闘・属性・RPG記号（FE0E/FE0F切替対応）', items: [{ ch: '⚔', name: '交差剣' }, { ch: '🛡', name: '盾' }, { ch: '☠', name: 'ドクロ' }, { ch: '★', name: '塗り星' }, { ch: '☆', name: '白星' }, { ch: '✦', name: '閃光ダイヤ' }, { ch: '⚡', name: '雷撃' }, { ch: '☀', name: '太陽' }, { ch: '☾', name: '三日月' }, { ch: '❄', name: '氷結晶' }, { ch: '⚙', name: '設定歯車' }, { ch: '⚑', name: '黒旗' }, { ch: '⚐', name: '白旗' }, { ch: '⚠', name: '警告' }, { ch: '✓', name: '完了チェック' }, { ch: '✕', name: 'バツ閉じる' }] },
    { cat: 'ゲージ・シェード・枠線（Box Drawing）＆点字', items: [{ ch: '█', name: '全塗りブロック' }, { ch: '▓', name: '濃シェード' }, { ch: '▒', name: '中シェード' }, { ch: '░', name: '薄シェード' }, { ch: '■', name: '黒四角' }, { ch: '□', name: '白四角' }, { ch: '●', name: '黒丸' }, { ch: '○', name: '白丸' }, { ch: '◆', name: '黒菱形' }, { ch: '◇', name: '白菱形' }, { ch: '┌', name: '単枠左上' }, { ch: '┐', name: '単枠右上' }, { ch: '└', name: '単枠左下' }, { ch: '┘', name: '単枠右下' }, { ch: '╔', name: '二重枠左上' }, { ch: '╝', name: '二重枠右下' }, { ch: '⠿', name: '点字6点' }, { ch: '⣿', name: '点字8点満' }] }
  ];

  function renderPixelIconCanvas(canvas, grid, scale, primary, accent) {
    const dim = grid.length;
    canvas.width = dim * scale;
    canvas.height = dim * scale;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (let y = 0; y < dim; y++) {
      for (let x = 0; x < dim; x++) {
        const v = grid[y][x];
        if (v === '1') { ctx.fillStyle = primary; ctx.fillRect(x * scale, y * scale, scale, scale); }
        else if (v === '2') { ctx.fillStyle = accent; ctx.fillRect(x * scale, y * scale, scale, scale); }
      }
    }
  }

  /* Convert pixel matrix into compact OS-independent crispEdges inline SVG */
  function pixelGridToCrispSVG(grid, sizePx, primary, accent) {
    const dim = grid.length;
    let d1 = '', d2 = '';
    for (let y = 0; y < dim; y++) {
      for (let x = 0; x < dim; x++) {
        const v = grid[y][x];
        if (v === '1') d1 += `M${x},${y}h1v1h-1z`;
        else if (v === '2') d2 += `M${x},${y}h1v1h-1z`;
      }
    }
    const p1 = d1 ? `<path fill="${primary}" d="${d1}"/>` : '';
    const p2 = d2 ? `<path fill="${accent}" d="${d2}"/>` : '';
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${sizePx}" height="${sizePx}" viewBox="0 0 ${dim} ${dim}" shape-rendering="crispEdges">${p1}${p2}</svg>`;
  }

  function makeSvgMarkup(item, size, color, strokeW, filled, useCurrentColor, nonScaling) {
    const colVal = useCurrentColor ? 'currentColor' : color;
    const fillAttr = filled ? colVal : 'none';
    const strokeAttr = filled ? 'none' : colVal;
    const ve = nonScaling ? ' vector-effect="non-scaling-stroke"' : '';
    const inner = nonScaling ? item.path.replace(/<(path|circle|rect|polygon|ellipse)\b/g, `<$1${ve}`) : item.path;
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="${fillAttr}" stroke="${strokeAttr}" stroke-width="${strokeW}" stroke-linecap="square" stroke-linejoin="miter" shape-rendering="geometricPrecision">${inner}</svg>`;
  }

  GCA.registerModule({
    id: 'icons',
    num: '02',
    group: 'core',
    label: '使用可能なアイコン',
    shortLabel: 'アイコン',
    desc: 'OS非依存236種（SVG144・ドット64・CSS28）＋Unicode参考',

    onJump(sub) {
      if (this._switchTab) this._switchTab(sub);
    },

    mount(panel) {
      const state = {
        tab: 'svg', // svg | pixel | css | unicode
        svgCat: 'すべて',
        pxMode: 'all', // all | 8 | 12
        safetyFilter: 'all', // all | free | strict
        size: 36,
        color: '#17191E',
        accent: '#D9822B',
        stroke: 2,
        filled: false,
        useCurrentColor: true,
        nonScaling: false,
        bgMode: 'light',
        unicodeMode: 'text',
        editGrid: PIXEL_8X8[0].grid.slice(),
        editName: PIXEL_8X8[0].name
      };

      panel.innerHTML = GCA.headerHTML(
        'MODULE 02 / CROSS-PLATFORM IDENTICAL GAME ICONS (236 OS-INDEPENDENT)',
        '使用可能なアイコン標本帳（どこでも見た目不変のOS非依存236種＋Unicode参考）',
        'Windows / macOS / iOS / Android / オフライン環境どこで使っても100%同じ見た目になるOS非依存3方式（SVG 144種・8×8＆12×12ドット64種・Pure CSS 28種）を大幅拡充しました。',
        ['OS非依存 236種（見た目不変）', 'SVG 144種(入力含む)', 'ドット 8×8(48)+12×12(16)', 'Pure CSS 28種']
      );

      /* Safety Distinction Banner */
      panel.appendChild(GCA.makeSafetyBanner(
        'mixed',
        'アイコンの利用区分（OS非依存236種は自由利用＆改造OK／UnicodeはOS依存・指定方式厳守）',
        '「インラインSVG (144)」「ドット行列 (64)」「Pure CSS (28)」は外部素材ゼロ＆OSフォント非依存のため、そのままでも改造しても商用利用でき、全端末で見た目が変わらない安全資産です。「Unicode (76)」はOSで見た目が変わり、カラー絵文字(FE0F)の画像抽出再配布はNGです。',
        [
          { label: '見た目不変のSVG(144)へ', cls: 'btn-primary', onClick: () => switchTab('svg') },
          { label: '詳細ルール → 11 知財監査', cls: 'btn-info', onClick: () => GCA.jumpTo('ip', 'audit') }
        ]
      ));

      /* Controls */
      const ctrl = GCA.el('div', { className: 'control-bar' });
      ctrl.innerHTML = `
        <div class="ctrl-group">
          <label class="ctrl-label">サイズ <span id="ico-sz-val">36</span>px</label>
          <input id="ico-sz" class="ctrl-range" type="range" min="16" max="64" step="4" value="36" style="width:86px">
        </div>
        <div class="ctrl-group">
          <label class="ctrl-label">主色</label>
          <input id="ico-col" type="color" value="#17191E" style="height:30px;width:38px;border:1px solid var(--border-strong)">
        </div>
        <div class="ctrl-group">
          <label class="ctrl-label">ドット補助色</label>
          <input id="ico-acc" type="color" value="#D9822B" style="height:30px;width:38px;border:1px solid var(--border-strong)">
        </div>
        <div class="ctrl-group">
          <label class="ctrl-label">SVG線幅 <span id="ico-sw-val">2.0</span></label>
          <input id="ico-sw" class="ctrl-range" type="range" min="1.2" max="3" step="0.2" value="2" style="width:70px">
        </div>
        <div class="ctrl-group">
          <label class="ctrl-label">装着</label>
          <select id="ico-bg" class="ctrl-select">
            <option value="light">紙面（明）</option>
            <option value="dark">暗室HUD</option>
            <option value="slot">スロット枠</option>
            <option value="btn">ゲームボタン</option>
          </select>
        </div>
        <label class="ctrl-label"><input type="checkbox" id="ico-fill"> SVG塗り</label>
        <label class="ctrl-label" title="SVGコピー時に色指定をcurrentColorにし、CSS colorに自動追従させます"><input type="checkbox" id="ico-curcol" checked> currentColor出力</label>
        <label class="ctrl-label" title="拡大縮小しても線幅が変わらない vector-effect=non-scaling-stroke を付与"><input type="checkbox" id="ico-ns"> 線幅固定(non-scaling)</label>
      `;
      panel.appendChild(ctrl);

      /* Safety Quick Filter + Subtabs */
      const tabs = GCA.el('div', { className: 'subtabs' });
      const tabDefs = [
        { id: 'svg',     level: 'free',   label: '🟢 インラインSVG (144・見た目不変)' },
        { id: 'pixel',   level: 'free',   label: '🟢 ドット行列 8×8/12×12 (64・見た目不変)' },
        { id: 'css',     level: 'free',   label: '🟢 Pure CSSシェイプ (28・見た目不変)' },
        { id: 'unicode', level: 'strict', label: '🟡 Unicode記号 (76・OS依存/指定方式厳守)' }
      ];
      function switchTab(id) {
        if (!tabDefs.some((t) => t.id === id)) return;
        state.tab = id;
        tabs.querySelectorAll('.subtab').forEach((x) => x.classList.toggle('active', x.dataset.itab === id));
        renderBody();
      }
      this._switchTab = switchTab;

      tabDefs.forEach((t) => {
        const b = GCA.el('button', { type: 'button', className: 'subtab' + (t.id === state.tab ? ' active' : ''), text: t.label });
        b.dataset.itab = t.id;
        b.addEventListener('click', () => switchTab(t.id));
        tabs.appendChild(b);
      });
      panel.appendChild(tabs);

      const body = GCA.el('div');
      panel.appendChild(body);

      function effectiveColor() {
        if ((state.bgMode === 'dark' || state.bgMode === 'slot') && state.color.toLowerCase() === '#17191e') return '#F4F1E8';
        return state.color;
      }

      function wrapPreview(innerEl, labelText) {
        const box = GCA.el('div', { className: 'icon-preview-box' + (state.bgMode === 'dark' ? ' bg-dark' : state.bgMode === 'slot' ? ' bg-slot' : state.bgMode === 'btn' ? ' bg-btn' : '') });
        if (state.bgMode === 'btn') {
          const btnWrap = GCA.el('span', { className: 'icon-slot-frame' });
          btnWrap.appendChild(innerEl);
          btnWrap.appendChild(GCA.el('span', { text: labelText.slice(0, 6) }));
          box.appendChild(btnWrap);
        } else {
          box.appendChild(innerEl);
        }
        return box;
      }

      function renderSVGTab() {
        const cats = ['すべて', '戦闘・装備', '属性・状態', 'アイテム・資源', 'システム・UI', 'バフ・探索', '入力プロンプト'];
        const bar = GCA.el('div', { className: 'subtabs' });
        cats.forEach((c) => {
          const cnt = c === 'すべて' ? SVG_ICONS.length : SVG_ICONS.filter((x) => x.cat === c).length;
          const b = GCA.el('button', { type: 'button', className: 'btn btn-sm' + (c === state.svgCat ? ' btn-primary' : ''), text: `${c} (${cnt})` });
          b.addEventListener('click', () => { state.svgCat = c; renderBody(); });
          bar.appendChild(b);
        });
        body.appendChild(bar);

        const col = effectiveColor();
        const filtered = state.svgCat === 'すべて' ? SVG_ICONS : SVG_ICONS.filter((x) => x.cat === state.svgCat);
        const grid = GCA.el('div', { className: 'card-grid-compact' });

        filtered.forEach((item) => {
          const previewSvg = makeSvgMarkup(item, state.size, col, state.stroke, state.filled, false, state.nonScaling);
          const copySvg = makeSvgMarkup(item, state.size, col, state.stroke, state.filled, state.useCurrentColor, state.nonScaling);
          const card = GCA.el('article', { className: 'spec-card' });
          card.innerHTML = `
            <div class="spec-card-head">
              <div style="min-width:0">
                <h3 class="spec-card-title" style="font-size:12px">${GCA.esc(item.name)}</h3>
                <span class="dev-id">${GCA.esc(item.id)}</span>
              </div>
              ${GCA.safetyBadgeHTML('free', '改造OK')}
            </div>
          `;
          const cbody = GCA.el('div', { className: 'spec-card-body', style: 'padding:8px' });
          const holder = GCA.el('span', { style: `color:${col}` }, previewSvg);
          cbody.appendChild(wrapPreview(holder, item.name));

          const actions = GCA.el('div', { className: 'spec-card-actions' });
          const bN = GCA.el('button', { type: 'button', className: 'btn btn-sm', text: '名称' });
          bN.addEventListener('click', () => GCA.copyText(item.id, item.id));
          const bC = GCA.el('button', { type: 'button', className: 'btn btn-sm btn-info', text: 'SVG' });
          bC.addEventListener('click', () => GCA.copyText(copySvg, item.name + ' SVG'));
          const bP = GCA.makePinButton({
            key: 'ico:' + item.id, category: 'アイコン', title: item.name + ' (SVG・見た目不変)', devName: item.id, note: item.cat
          });
          actions.append(bN, bC, bP);
          card.append(cbody, actions);
          grid.appendChild(card);
        });
        body.appendChild(grid);
      }

      function renderPixelTab() {
        const col = effectiveColor();

        /* Filter 8x8 vs 12x12 */
        const subBar = GCA.el('div', { className: 'subtabs' });
        [
          ['all', `すべて (${PIXEL_8X8.length + PIXEL_12X12.length})`],
          ['8',   `8×8 レトロ標準 (${PIXEL_8X8.length})`],
          ['12',  `12×12 高精細 (${PIXEL_12X12.length})`]
        ].forEach(([m, lbl]) => {
          const b = GCA.el('button', { type: 'button', className: 'btn btn-sm' + (state.pxMode === m ? ' btn-primary' : ''), text: lbl });
          b.addEventListener('click', () => { state.pxMode = m; renderBody(); });
          subBar.appendChild(b);
        });
        body.appendChild(subBar);

        /* Interactive 8x8 1px Mini Editor with BOTH JS & crispEdges SVG export */
        const edBox = GCA.el('section', { className: 'section-block' });
        edBox.innerHTML = `
          <div class="section-title">
            <span>8×8 ドット絵 クリック1px簡易エディタ（編集中: <span id="px-ed-name">${GCA.esc(state.editName)}</span>） ${GCA.safetyBadgeHTML('free', '自由利用・改造OK')}</span>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              <button type="button" class="btn btn-sm btn-primary" id="px-ed-copy-svg">SVG (crispEdges) コピー</button>
              <button type="button" class="btn btn-sm btn-info" id="px-ed-copy-js">JS配列コピー</button>
              <button type="button" class="btn btn-sm" id="px-ed-clear">全消去</button>
            </div>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:18px;align-items:center">
            <div class="px-editor-grid" id="px-ed-grid"></div>
            <div>
              <div style="font-size:11.5px;font-weight:800;margin-bottom:6px">全OS完全同一描画プレビュー（マスをクリックで 透明→主色→補助色）</div>
              <div style="display:flex;gap:12px;align-items:center">
                <canvas id="px-ed-cv" class="pixel-canvas" style="border:1.5px solid var(--border-strong);background:var(--bg-page);padding:6px"></canvas>
                <div class="muted-sm">「SVG (crispEdges) コピー」なら、Canvasなしでも通常のHTML/DOMにそのまま貼れて全端末1px一致します。</div>
              </div>
            </div>
          </div>
        `;
        body.appendChild(edBox);

        const edGridEl = edBox.querySelector('#px-ed-grid');
        const edCv = edBox.querySelector('#px-ed-cv');
        const refreshEd = () => {
          edGridEl.innerHTML = '';
          for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
              const v = state.editGrid[r][c];
              const cell = GCA.el('button', { type: 'button', className: 'px-editor-cell' });
              cell.style.background = v === '1' ? col : v === '2' ? state.accent : '#FFFFFF';
              cell.addEventListener('click', () => {
                const next = v === '0' ? '1' : v === '1' ? '2' : '0';
                const row = state.editGrid[r];
                state.editGrid[r] = row.slice(0, c) + next + row.slice(c + 1);
                refreshEd();
              });
              edGridEl.appendChild(cell);
            }
          }
          renderPixelIconCanvas(edCv, state.editGrid, 6, col, state.accent);
        };
        edBox.querySelector('#px-ed-copy-svg').addEventListener('click', () => GCA.copyText(pixelGridToCrispSVG(state.editGrid, state.size, col, state.accent), 'カスタムドット SVG'));
        edBox.querySelector('#px-ed-copy-js').addEventListener('click', () => GCA.copyText(`const CUSTOM_ICON_8X8 = ${JSON.stringify(state.editGrid)};`, 'カスタム8×8配列'));
        edBox.querySelector('#px-ed-clear').addEventListener('click', () => { state.editGrid = Array(8).fill('00000000'); state.editName = '新規カスタム'; edBox.querySelector('#px-ed-name').textContent = state.editName; refreshEd(); });
        refreshEd();

        const list = state.pxMode === '8' ? PIXEL_8X8 : state.pxMode === '12' ? PIXEL_12X12 : PIXEL_8X8.concat(PIXEL_12X12);
        const grid = GCA.el('div', { className: 'card-grid-compact' });

        list.forEach((item) => {
          const dim = item.grid.length;
          const scale = Math.max(2, Math.round(state.size / dim));
          const card = GCA.el('article', { className: 'spec-card' });
          card.innerHTML = `
            <div class="spec-card-head">
              <div><h3 class="spec-card-title" style="font-size:12px">${GCA.esc(item.name)}</h3><span class="dev-id">${GCA.esc(item.id)}</span></div>
              ${GCA.safetyBadgeHTML('free', dim + '×' + dim)}
            </div>
          `;
          const cbody = GCA.el('div', { className: 'spec-card-body', style: 'padding:8px' });
          const cv = GCA.el('canvas', { className: 'pixel-canvas' });
          renderPixelIconCanvas(cv, item.grid, scale, col, state.accent);
          cbody.appendChild(wrapPreview(cv, item.name));

          const svgCode = pixelGridToCrispSVG(item.grid, state.size, col, state.accent);
          const jsCode = `// ${dim}x${dim} Pixel Icon: ${item.id}\nconst ${item.id.replace(/-/g, '_').toUpperCase()} = ${JSON.stringify(item.grid)};\nfunction drawPx(ctx, grid, x, y, s=${scale}, c1='${col}', c2='${state.accent}') {\n  grid.forEach((row, r) => { for (let c=0; c<row.length; c++) { if (row[c]==='1'||row[c]==='2') { ctx.fillStyle = row[c]==='1'?c1:c2; ctx.fillRect(x+c*s, y+r*s, s, s); } } });\n}`;
          const actions = GCA.el('div', { className: 'spec-card-actions' });
          const bSvg = GCA.el('button', { type: 'button', className: 'btn btn-sm btn-info', text: 'SVG' });
          bSvg.addEventListener('click', () => GCA.copyText(svgCode, item.name + ' SVG(crispEdges)'));
          const bJs = GCA.el('button', { type: 'button', className: 'btn btn-sm', text: 'JS' });
          bJs.addEventListener('click', () => GCA.copyText(jsCode, item.name + ' JS'));
          if (dim === 8) {
            const bEd = GCA.el('button', { type: 'button', className: 'btn btn-sm', text: '編集' });
            bEd.addEventListener('click', () => {
              state.editGrid = item.grid.slice();
              state.editName = item.name;
              edBox.querySelector('#px-ed-name').textContent = item.name;
              refreshEd();
              edBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            });
            actions.appendChild(bEd);
          }
          actions.append(bSvg, bJs, GCA.makePinButton({
            key: 'ico:' + item.id, category: 'アイコン', title: item.name + ` (${dim}×${dim} 見た目不変)`, devName: item.id, note: 'OS非依存ドット行列'
          }));
          card.append(cbody, actions);
          grid.appendChild(card);
        });
        body.appendChild(grid);
      }

      function renderCSSTab() {
        const col = effectiveColor();
        const grid = GCA.el('div', { className: 'card-grid-compact' });
        CSS_ICONS.forEach((it) => {
          const card = GCA.el('article', { className: 'spec-card' });
          card.innerHTML = `
            <div class="spec-card-head">
              <div><h3 class="spec-card-title" style="font-size:12px">${GCA.esc(it.name)}</h3><span class="dev-id">.${GCA.esc(it.cls)}</span></div>
              ${GCA.safetyBadgeHTML('free', '改造OK')}
            </div>
          `;
          const cbody = GCA.el('div', { className: 'spec-card-body', style: 'padding:8px' });
          const span = GCA.el('span', { className: 'css-ico ' + it.cls, style: `--ico-sz:${state.size}px;--ico-col:${col}` });
          cbody.appendChild(wrapPreview(span, it.name));
          cbody.appendChild(GCA.el('p', { className: 'muted-sm', text: it.note }));

          const htmlSnippet = `<span class="css-ico ${it.cls}" style="--ico-sz:${state.size}px;--ico-col:${col}"></span>`;
          const actions = GCA.el('div', { className: 'spec-card-actions' });
          const b1 = GCA.el('button', { type: 'button', className: 'btn btn-sm', text: '名称' });
          b1.addEventListener('click', () => GCA.copyText(it.cls, it.cls));
          const b2 = GCA.el('button', { type: 'button', className: 'btn btn-sm btn-info', text: 'HTML' });
          b2.addEventListener('click', () => GCA.copyText(htmlSnippet, it.name));
          actions.append(b1, b2, GCA.makePinButton({
            key: 'ico:' + it.id, category: 'アイコン', title: it.name + ' (Pure CSS・見た目不変)', devName: '.' + it.cls, note: it.note
          }));
          card.append(cbody, actions);
          grid.appendChild(card);
        });
        body.appendChild(grid);
      }

      function renderUnicodeTab() {
        /* Prominent Strict-Rule Warning & Safe OS-Independent Redirect */
        body.appendChild(GCA.makeSafetyBanner(
          'strict',
          'Unicode記号は「OS依存（端末で見え方が変わる）」かつ「テキスト表示限定」',
          '必須ルール：①ブラウザの文字表示としてのみ使用可（U+FE0Fカラー絵文字を画像抽出・PNGベイク再配布は著作権リスクのためNG）、②Windows/iOS/Androidで絵柄が変わります。見た目完全一致＆自由改造が必要なら下のOS非依存アイコンをご利用ください。',
          [
            { label: '見た目不変のSVG(144種)へ移動 →', cls: 'btn-primary', onClick: () => switchTab('svg') },
            { label: 'ドット行列(64種)へ移動 →', cls: 'btn-info', onClick: () => switchTab('pixel') },
            { label: '11 知財監査で詳細確認', cls: '', onClick: () => GCA.jumpTo('ip', 'audit') }
          ]
        ));

        const modeBar = GCA.el('div', { className: 'control-bar' });
        modeBar.innerHTML = `
          <div class="ctrl-group">
            <span class="ctrl-label">異体字セレクタ切替:</span>
            <button type="button" class="btn btn-sm ${state.unicodeMode === 'text' ? 'btn-primary' : ''}" data-um="text">U+FE0E 単色テキスト化（推奨・CSS色適用）</button>
            <button type="button" class="btn btn-sm ${state.unicodeMode === 'emoji' ? 'btn-primary' : ''}" data-um="emoji">U+FE0F カラー絵文字化（画像抽出NG）</button>
          </div>
        `;
        modeBar.querySelectorAll('[data-um]').forEach((b) => {
          b.addEventListener('click', () => { state.unicodeMode = b.dataset.um; renderBody(); });
        });
        body.appendChild(modeBar);

        const col = effectiveColor();
        const vs = state.unicodeMode === 'text' ? '\uFE0E' : '\uFE0F';
        const vsCode = state.unicodeMode === 'text' ? '&#xFE0E;' : '&#xFE0F;';

        UNICODE_GROUPS.forEach((grp) => {
          const sec = GCA.el('section', { className: 'section-block' });
          sec.innerHTML = `<div class="section-title"><span>${GCA.esc(grp.cat)}</span>${GCA.safetyBadgeHTML('strict', 'テキスト表示のみ・OSで見た目変化')}</div>`;
          const grid = GCA.el('div', { className: 'card-grid-compact' });
          grp.items.forEach((it) => {
            const cpHex = it.ch.codePointAt(0).toString(16).toUpperCase().padStart(4, '0');
            const devName = `U+${cpHex}${state.unicodeMode === 'text' ? '+FE0E' : '+FE0F'}`;
            const htmlEnt = `&#x${cpHex};${vsCode}`;
            const card = GCA.el('article', { className: 'spec-card' });
            card.innerHTML = `
              <div class="spec-card-head">
                <div><h3 class="spec-card-title" style="font-size:12px">${GCA.esc(it.name)}</h3><span class="dev-id">${devName}</span></div>
                ${GCA.safetyBadgeHTML('strict', 'OS依存')}
              </div>
            `;
            const cbody = GCA.el('div', { className: 'spec-card-body', style: 'padding:8px' });
            const glyph = GCA.el('span', { text: it.ch + vs, style: `font-size:${state.size}px;line-height:1;color:${col}` });
            cbody.appendChild(wrapPreview(glyph, it.name));

            const actions = GCA.el('div', { className: 'spec-card-actions' });
            const b1 = GCA.el('button', { type: 'button', className: 'btn btn-sm', text: '記号' });
            b1.addEventListener('click', () => GCA.copyText(it.ch + vs, it.name));
            const b2 = GCA.el('button', { type: 'button', className: 'btn btn-sm btn-info', text: 'HTML' });
            b2.addEventListener('click', () => GCA.copyText(htmlEnt, devName));
            actions.append(b1, b2, GCA.makePinButton({
              key: 'ico:u' + cpHex, category: 'アイコン', title: it.name + ' (Unicode・テキスト限定)', devName: devName, note: htmlEnt
            }));
            card.append(cbody, actions);
            grid.appendChild(card);
          });
          sec.appendChild(grid);
          body.appendChild(sec);
        });
      }

      function renderBody() {
        body.innerHTML = '';
        if (state.tab === 'svg') renderSVGTab();
        else if (state.tab === 'pixel') renderPixelTab();
        else if (state.tab === 'css') renderCSSTab();
        else renderUnicodeTab();
        GCA._syncPinButtons();
      }

      ctrl.querySelector('#ico-sz').addEventListener('input', (e) => { state.size = Number(e.target.value); ctrl.querySelector('#ico-sz-val').textContent = String(state.size); renderBody(); });
      ctrl.querySelector('#ico-col').addEventListener('input', (e) => { state.color = e.target.value; renderBody(); });
      ctrl.querySelector('#ico-acc').addEventListener('input', (e) => { state.accent = e.target.value; renderBody(); });
      ctrl.querySelector('#ico-sw').addEventListener('input', (e) => { state.stroke = Number(e.target.value); ctrl.querySelector('#ico-sw-val').textContent = state.stroke.toFixed(1); renderBody(); });
      ctrl.querySelector('#ico-bg').addEventListener('change', (e) => { state.bgMode = e.target.value; renderBody(); });
      ctrl.querySelector('#ico-fill').addEventListener('change', (e) => { state.filled = e.target.checked; renderBody(); });
      ctrl.querySelector('#ico-curcol').addEventListener('change', (e) => { state.useCurrentColor = e.target.checked; renderBody(); });
      ctrl.querySelector('#ico-ns').addEventListener('change', (e) => { state.nonScaling = e.target.checked; renderBody(); });

      renderBody();

      const searchList = [];
      SVG_ICONS.forEach((it) => searchList.push({
        title: it.name + ' (SVG・見た目不変)', devName: it.id, keywords: it.cat + ' svg アイコン OS非依存 入力プロンプト',
        onSelect: () => { state.svgCat = 'すべて'; switchTab('svg'); }
      }));
      PIXEL_8X8.concat(PIXEL_12X12).forEach((it) => searchList.push({
        title: it.name + ' (ドット・見た目不変)', devName: it.id, keywords: 'ドット ピクセル pixel crispEdges SVG OS非依存',
        onSelect: () => { state.pxMode = 'all'; switchTab('pixel'); }
      }));
      CSS_ICONS.forEach((it) => searchList.push({
        title: it.name + ' (Pure CSS・見た目不変)', devName: '.' + it.cls, keywords: 'css icon shape OS非依存',
        onSelect: () => switchTab('css')
      }));
      GCA.registerSearchItems('icons', searchList);
    }
  });
})();
