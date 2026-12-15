/* ==========================================================================
   Module 11: IP, Patent & Trademark Risk Audit for GAME CRAFT ATLAS
   Answers: "Can I safely use the exact implementations in this gallery for
   my own (including commercial) games? Where are the legal/patent red lines?"
   ========================================================================== */
(function () {
  'use strict';

  const CHECKLIST_KEY = 'gca_ip_checklist_v1';

  /* Audit Matrix covering EVERY implementation inside this gallery with Direct Bidirectional Jumps */
  const GALLERY_AUDIT = [
    {
      mod: '01 フォント',
      item: 'OS標準CSSフォントスタック（Modern 15種＋日本語8種）',
      verdict: 'caution',
      verdictText: '指定方式厳守（CSS参照のみ）',
      why: 'CSSの font-family 指定でユーザー端末のOS標準フォントを参照するだけなら複製・再配布が起きず安全です。',
      dont: 'OSフォルダ内の .ttf / .otf ファイルを抽出して同梱・画像ベイク再配布するのはライセンス違反のためNG。',
      jumpMod: 'fonts', jumpSub: 'jp', altMod: 'fonts', altSub: 'proc', altLabel: '自由改造OKの自作文字へ →'
    },
    {
      mod: '01 フォント',
      item: '自作プロシージャル文字（5×7ドット・7セグ・単線ベクター）',
      verdict: 'safe',
      verdictText: 'そのまま＆改造OK',
      why: '当ギャラリー内で一から座標・ビット配列を作成したオリジナル実装であり、OS非依存・外部フォント資産ゼロです。',
      dont: '市販ゲームや特定ブランドの固有ロゴ書体をそのままドット模写しないこと。',
      jumpMod: 'fonts', jumpSub: 'proc'
    },
    {
      mod: '02 アイコン',
      item: 'OS非依存236種（インラインSVG 144種・8×8/12×12ドット 64種・Pure CSS 28種）',
      verdict: 'safe',
      verdictText: 'そのまま＆改造OK（見た目不変）',
      why: '外部アイコン集のパス流用ゼロ。全OS・全ブラウザ・オフラインどこで使っても100%同じ見た目で商用安全です。',
      dont: '外部サイトのSVGを後から混ぜる場合は、CC BY（クレジット義務）等のライセンスを別途管理してください。',
      jumpMod: 'icons', jumpSub: 'svg'
    },
    {
      mod: '02 アイコン',
      item: 'Unicode記号（76種：U+FE0E単色化 vs U+FE0Fカラー絵文字）',
      verdict: 'caution',
      verdictText: '指定方式厳守（テキスト表示のみ・OS依存）',
      why: 'ブラウザの文字描画として表示するだけなら安全（単色 U+FE0E 推奨）。ただしOSごとに絵柄が変わります。',
      dont: 'U+FE0Fカラー絵文字の見た目（Apple/Google/MS製アートワーク）を画像抽出・PNGベイク再配布するのはNG。',
      jumpMod: 'icons', jumpSub: 'unicode', altMod: 'icons', altSub: 'svg', altLabel: '見た目不変SVG(144)へ →'
    },
    {
      mod: '03 描画方式',
      item: '全18方式（Canvas 2D / WebGL2 / WebGPU / SVG / CSS 3D / ASCII / Hex / FOV / Verlet / Marching Squares）',
      verdict: 'safe',
      verdictText: 'そのまま＆改造OK',
      why: 'ブラウザ標準APIと古典・公知の数学アルゴリズムのみで構成されており、自由に商用利用・改造できます。',
      dont: '独自に複雑な捕獲投擲や固有ゲーム進行システムを載せる際は、公開前にJ-PlatPatで確認してください。',
      jumpMod: 'rendering', jumpSub: null
    },
    {
      mod: '04 ゲームUI',
      item: '汎用ゲームUI 16種（遅延HP・ボスバー・コンパス・RPG会話・インベントリ・スキルツリー・カード・字幕・クエスト・比較・キーリマップ等）',
      verdict: 'safe',
      verdictText: 'そのまま＆改造OK',
      why: 'ゲーム業界全体で広く公知となった汎用UIパターンであり、HTML/CSS/JS実装そのまま利用・改造できます。',
      dont: '特定の他社作品と瓜二つの装飾意匠・固有キャラクター・固有フレーム画像を模倣しないこと。',
      jumpMod: 'ui', jumpSub: 'free'
    },
    {
      mod: '04 ゲームUI',
      item: 'スマホ仮想スティック（#vp-stick 固定枠ベース）',
      verdict: 'caution',
      verdictText: '指定方式厳守（固定枠のみ）',
      why: '当ギャラリーの実装は「画面上の固定枠内で操作する標準スティック」であり、任意位置可変ぷにコン構成を避けています。',
      dont: '「画面どこを触っても中心になる可変スティック＋長押し後に指を離して敵へ攻撃」への改造は国内特許リスク大のためNG。',
      jumpMod: 'ui', jumpSub: 'ui-vpad', altMod: 'ip', altSub: 'patents', altLabel: '特許地雷の詳細を見る →'
    },
    {
      mod: '04 ゲームUI',
      item: 'ラジアル／武器ホイール（#ui-radial）',
      verdict: 'caution',
      verdictText: '指定方式厳守（武器/アイテム用途のみ）',
      why: 'アイテムや武器を円形メニューから選ぶ仕組み自体は広く一般的でそのまま利用できます。',
      dont: '会話の感情・性格（善/悪/皮肉等）を円周の決まった位置へ固定割当する会話ホイールへの改造は米国特許 US8082499B2（2029-10-29迄有効）回避のためNG。',
      jumpMod: 'ui', jumpSub: 'ui-radial', altMod: 'ui', altSub: 'ui-dialog', altLabel: '安全なRPG会話UIへ →'
    },
    {
      mod: '05 画面配色',
      item: '完全オリジナル配色9種（陽光RPG・深層ダンジョン・計器・和風・霧ホラー・パズル・1-bit・氷雪・軌道計器）',
      verdict: 'safe',
      verdictText: 'そのまま＆改造OK',
      why: '色コード・面積配分・名称すべて当ギャラリー独自のオリジナル設計です。ライブ色微調整含め自由に商用利用できます。',
      dont: '特段の権利制限なし。',
      jumpMod: 'colors', jumpSub: 'free'
    },
    {
      mod: '05 画面配色',
      item: '公開パレット参考系7種（レトロ携帯機4階調・ファンタジー機16色・Apollo・DB16・Endesga32・Sweetie16・SLSO8）',
      verdict: 'caution',
      verdictText: '指定方式厳守（色改造OK／商標名不使用）',
      why: 'HEX色コードと面積配分そのものの利用・改造は100%自由です。当ギャラリーでは商標安全な汎用開発IDへ整理済みです。',
      dont: '参考元にある他社登録商標（旧ハード名・コンソール名等）を自分のゲームタイトルやストア宣伝文言に使わないこと。',
      jumpMod: 'colors', jumpSub: 'strict', altMod: 'colors', altSub: 'free', altLabel: '完全オリジナル9種へ →'
    },
    {
      mod: '06 効果音',
      item: 'Web Audio プロシージャルSFX（18種）・環境音（4種）・FMシンセ・WAV書き出し',
      verdict: 'safe',
      verdictText: 'そのまま＆改造OK',
      why: 'ブラウザ内蔵オシレーターとノイズの純数学合成であり原盤権ゼロ。コイン音程も独自和音へ調整済みです。',
      dont: '既存有名ゲームの象徴的なファンファーレやメロディ音程列を再現しないこと。',
      jumpMod: 'audio', jumpSub: null
    },
    {
      mod: '07 イージング',
      item: '全30イージング数式・減衰バネ物理・画面揺れ抜きJuice 7要素',
      verdict: 'safe',
      verdictText: 'そのまま＆改造OK',
      why: 'すべて純粋な数学補間式・物理微分方程式・一般的演出表現であり、知財リスクはありません。',
      dont: '光過敏症配慮のため毎秒3回以上の激しい全面フラッシュは避けることのみ推奨。',
      jumpMod: 'easing', jumpSub: null
    },
    {
      mod: '08 質感・合成',
      item: 'Value/Perlin/fBm/Worleyノイズ・Bayer 2/4/8・Floyd-Steinberg・Canvas全26合成モード・SVGフィルター',
      verdict: 'safe',
      verdictText: 'そのまま＆改造OK',
      why: 'いずれも1970〜90年代の公知アルゴリズムおよびW3Cブラウザ標準仕様のみを使用しています。',
      dont: '特段の権利制限なし。',
      jumpMod: 'textures', jumpSub: null
    },
    {
      mod: '09〜10 配置＆カメラ',
      item: '画面比率6種・safe-area・親指ゾーン・カメラ追従5種・最適UI配置8ジャンル×3端末',
      verdict: 'safe',
      verdictText: 'そのまま＆改造OK',
      why: '人間工学・Laws of UX・公知カメラ補間・W3C標準APIのみで構成されています。',
      dont: 'スマホ移動パッドを可変タッチ起点＋長押し離し攻撃へ改造しないこと。',
      jumpMod: 'layout', jumpSub: null
    }
  ];

  /* Major Industry Patent Reference (Verified primary dates where available) */
  const INDUSTRY_PATENTS = [
    {
      code: 'US10926179B2',
      holder: 'Warner Bros. Entertainment',
      status: 'danger',
      statusText: '有効（2036-08-11 調整満了）',
      scope: 'ネメシスシステム：プレイヤーとの勝敗を記憶し、敵同士の階級社会で昇格・復讐・派閥変動を繰り返す階層NPC機構。',
      avoid: 'インディーで「敵が記憶し社会階層を昇格して復讐し続ける」複合構造を組むと抵触リスク大。単純なネームド敵や記録ログ程度にとどめる。'
    },
    {
      code: 'US8082499B2',
      holder: 'EA / BioWare',
      status: 'caution',
      statusText: '有効（2029-10-29 調整満了）',
      scope: '感情・性格傾向を円形ホイールの一定方向へ対応付けたインタラクティブ会話選択UI。',
      avoid: '会話選択肢は標準リスト形式またはシンプルな2〜4分岐枠（当ギャラリーのRPGダイアログ形式）を採用すれば安全。'
    },
    {
      code: 'JP7493117 / JP7528390 / JP7545191 等',
      holder: '任天堂 / ポケモン',
      status: 'danger',
      statusText: '近年登録・係争事例（要J-PlatPat確認）',
      scope: 'フィールド上の対象へ照準を合わせて捕獲用アイテムを投擲・判定する一連の機構や、騎乗・滑空キャラのシームレス切替等。',
      avoid: 'モンスター捕獲系を作る際は「球状アイテムを3D照準投擲して捕獲→即召喚/騎乗切替」という一連構成を避け、独自システムで設計＋J-PlatPat確認。'
    },
    {
      code: 'JP3734820 / JP4262217 等（白猫訴訟関連）',
      holder: '任天堂（コロプラ訴訟 2021年和解）',
      status: 'caution',
      statusText: '操作系特許の代表例（最新存続状況はJ-PlatPat要確認）',
      scope: '画面上のタッチ任意位置を基準座標とする可変バーチャルパッド操作、および長押し後リリースでの攻撃アクション等。',
      avoid: 'スマホ移動は当ギャラリー同様の「固定枠バーチャルパッド」または明示的タップボタンを採用するのが安全設計の定石。'
    },
    {
      code: 'US5718632A（旧ナムコ） / US6200138B1（旧セガ）',
      holder: 'Bandai Namco / Sega',
      status: 'safe',
      statusText: '期間満了済み（公知）',
      scope: 'ロード画面中のミニゲーム（2015年末満了）、頭上の目的地方向矢印ナビ（満了済み）。',
      avoid: '権利期間満了により現在は一般的なゲーム設計要素として利用可能。'
    },
    {
      code: 'EA Accessibility Patent Pledge（26技術群）',
      holder: 'Electronic Arts（公式無償誓約）',
      status: 'safe',
      statusText: 'ロイヤリティフリー無償開放（防御的終了条項あり）',
      scope: 'コンテキストPing（US11097189等）、色覚補正・自動コントラスト補正（US10878540等）、ナビ経路支援など。',
      avoid: 'EAへの特許提訴を行わない限り権利行使しない法的拘束力ある誓約。ただし「他社の別特許（日本国内特許含む）を免責するものではない」点に注意。'
    }
  ];

  const CHECKLIST_ITEMS = [
    { id: 'ck-font',  text: 'OS標準フォントはCSSの font-family 参照のみとし、OS内の .ttf/.otf ファイルをゲームに同梱していない' },
    { id: 'ck-emoji', text: 'OS依存のカラー絵文字（U+FE0F）を画像抽出・PNGベイクして再配布していない（自作SVG・ドット・U+FE0Eを使用）' },
    { id: 'ck-tm',    text: 'ゲームタイトル・UI表記・ストア説明文に他社の登録商標（ハード機名・コンソール名・他社作品名）を使っていない' },
    { id: 'ck-vpad',  text: 'スマホ操作パッドを「任意位置タッチ起点の可変スティック＋長押し離し攻撃」等の特許危険構成へ改造していない' },
    { id: 'ck-sfx',   text: '効果音・ジングルに既存有名作品の象徴的メロディや録音サンプリングが混入していない' },
    { id: 'ck-ui',    text: '会話選択UIを「感情別固定配置ホイール」にせず、通常のリスト/分岐形式で構成している' },
    { id: 'ck-sys',   text: '独自に考案した複雑なゲーム進行・捕獲・課金・対戦システムは公開前に J-PlatPat（特許情報プラットフォーム）で類似検索した' },
    { id: 'ck-ext',   text: 'もし将来的に外部素材（フォント・アイコン・BGM）を追加する場合は、商用可否・クレジット義務・改変可否を一覧管理する' }
  ];

  GCA.registerModule({
    id: 'ip',
    num: '11',
    group: 'guide',
    label: '知財・特許リスク監査',
    shortLabel: '知財・特許',
    desc: '自由改造OK vs 指定方式厳守の全一覧・特許地雷＆双方向誘導',

    onJump(sub) {
      if (this._switchTab) this._switchTab(sub);
    },

    mount(panel) {
      let tab = 'audit'; // audit | patents | checklist
      let filterVerdict = 'all';
      let checkedSet = new Set();
      try {
        const saved = JSON.parse(localStorage.getItem(CHECKLIST_KEY) || '[]');
        if (Array.isArray(saved)) checkedSet = new Set(saved);
      } catch (e) {}

      panel.innerHTML = GCA.headerHTML(
        'MODULE 11 / IP, PATENT & TRADEMARK SAFETY AUDIT',
        '知財・特許・商標リスク監査＆安全利用ガイド',
        '「このギャラリーに収録された実装・コード・素材を、そのまま自分のゲーム制作（商用含む）に使って法的に問題ないか？」を全11モジュール単位で監査した結果と、改造時に踏んではいけない特許地雷の境界線を整理しています。',
        ['全11モジュール実査済', '現行商標/SE予防修正済', '一次確認済み特許一覧', 'リリース前チェックリスト']
      );

      /* Clear Legal Disclaimer Banner */
      const disc = GCA.el('div', {
        className: 'section-block',
        style: 'background:var(--accent-warn-bg);border-color:#D9B36C;padding:10px 14px;font-size:12.5px'
      });
      disc.innerHTML = `<strong>【免責・運用方針】</strong> 本ページの判定は、2026年時点の公開資料・Google Patents一次確認・Web調査に基づく<strong>開発者向けの技術的リスク整理</strong>であり、法的助言ではありません。本格的な商用リリース前は必ず特許庁公式の <strong>J-PlatPat</strong>（日本）や <strong>USPTO</strong>（米国）での最新存続確認、および弁理士・弁護士への相談を行ってください。`;
      panel.appendChild(disc);

      const tabs = GCA.el('div', { className: 'subtabs' });
      const tabDefs = [
        ['audit', '① そのまま＆改造OK vs 指定方式厳守 全一覧 (14)'],
        ['patents', '② ゲーム業界の代表的特許地雷＆EA無償誓約リスト'],
        ['checklist', '③ リリース前・知財セルフチェックリスト (8項目)']
      ];
      function switchTab(id) {
        if (!tabDefs.some(([t]) => t === id)) return;
        tab = id;
        tabs.querySelectorAll('.subtab').forEach((x) => x.classList.toggle('active', x.dataset.iptab === id));
        renderBody();
      }
      this._switchTab = switchTab;

      tabDefs.forEach(([id, lbl]) => {
        const b = GCA.el('button', { type: 'button', className: 'subtab' + (id === tab ? ' active' : ''), text: lbl });
        b.dataset.iptab = id;
        b.addEventListener('click', () => switchTab(id));
        tabs.appendChild(b);
      });
      panel.appendChild(tabs);

      const body = GCA.el('div');
      panel.appendChild(body);

      function renderAudit() {
        const bar = GCA.el('div', { className: 'control-bar' });
        bar.innerHTML = `
          <span class="ctrl-label">利用区分フィルタ:</span>
          <button type="button" class="btn btn-sm ${filterVerdict==='all'?'btn-primary':''}" data-fv="all">すべて (${GALLERY_AUDIT.length})</button>
          <button type="button" class="btn btn-sm ${filterVerdict==='safe'?'btn-primary':''}" data-fv="safe">🟢 そのまま＆改造OK (${GALLERY_AUDIT.filter(x=>x.verdict==='safe').length})</button>
          <button type="button" class="btn btn-sm ${filterVerdict==='caution'?'btn-primary':''}" data-fv="caution">🟡 指定方式厳守・条件付き (${GALLERY_AUDIT.filter(x=>x.verdict==='caution').length})</button>
        `;
        bar.querySelectorAll('[data-fv]').forEach((b) => b.addEventListener('click', () => { filterVerdict = b.dataset.fv; renderBody(); }));
        body.appendChild(bar);

        const rows = filterVerdict === 'all' ? GALLERY_AUDIT : GALLERY_AUDIT.filter((x) => x.verdict === filterVerdict);
        const sec = GCA.el('section', { className: 'section-block' });
        sec.innerHTML = `
          <div class="section-title"><span>GAME CRAFT ATLAS 利用区分一覧（該当ギャラリー／安全な代替へ1クリック誘導）</span></div>
          <div class="data-table-wrap">
            <table class="data-table">
              <thead><tr><th>対象</th><th>実装内容</th><th>利用区分</th><th>安全な理由</th><th>やってはいけないNG改造・利用</th><th>誘導</th></tr></thead>
              <tbody id="ip-audit-tbody"></tbody>
            </table>
          </div>
        `;
        const tbody = sec.querySelector('#ip-audit-tbody');
        rows.forEach((r) => {
          const tr = GCA.el('tr');
          tr.innerHTML = `
            <td style="white-space:nowrap"><strong>${GCA.esc(r.mod)}</strong></td>
            <td><strong>${GCA.esc(r.item)}</strong></td>
            <td>${GCA.safetyBadgeHTML(r.verdict === 'safe' ? 'free' : 'strict', r.verdictText)}</td>
            <td>${GCA.esc(r.why)}</td>
            <td style="color:var(--accent-primary)">${GCA.esc(r.dont)}</td>
            <td data-jump-cell style="white-space:nowrap"></td>
          `;
          const cell = tr.querySelector('[data-jump-cell]');
          const wrap = GCA.el('div', { style: 'display:flex;flex-direction:column;gap:4px' });
          if (r.jumpMod) {
            const b1 = GCA.el('button', { type: 'button', className: 'btn btn-sm', text: '該当箇所を開く →' });
            b1.addEventListener('click', () => GCA.jumpTo(r.jumpMod, r.jumpSub));
            wrap.appendChild(b1);
          }
          if (r.altMod) {
            const b2 = GCA.el('button', { type: 'button', className: 'btn btn-sm btn-primary', text: r.altLabel || '安全な代替へ →' });
            b2.addEventListener('click', () => GCA.jumpTo(r.altMod, r.altSub));
            wrap.appendChild(b2);
          }
          cell.appendChild(wrap);
          tbody.appendChild(tr);
        });
        body.appendChild(sec);
      }

      function renderPatents() {
        const sec = GCA.el('section', { className: 'section-block' });
        sec.innerHTML = `
          <div class="section-title"><span>ゲーム制作者が必ず知っておくべき代表的特許（有効・満了・無償誓約）</span></div>
          <div class="data-table-wrap">
            <table class="data-table">
              <thead><tr><th>特許番号 / 制度</th><th>権利者</th><th>状態</th><th>対象となる仕組み</th><th>インディー/個人開発での回避策</th></tr></thead>
              <tbody>
                ${INDUSTRY_PATENTS.map((p) => `
                  <tr>
                    <td class="mono" style="font-weight:800">${GCA.esc(p.code)}</td>
                    <td>${GCA.esc(p.holder)}</td>
                    <td><span class="ip-verdict-${p.status}">${GCA.esc(p.statusText)}</span></td>
                    <td>${GCA.esc(p.scope)}</td>
                    <td>${GCA.esc(p.avoid)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        `;
        body.appendChild(sec);
      }

      function renderChecklist() {
        const sec = GCA.el('section', { className: 'section-block' });
        const doneCount = CHECKLIST_ITEMS.filter((it) => checkedSet.has(it.id)).length;
        sec.innerHTML = `
          <div class="section-title">
            <span>商用公開前・知財セルフチェック（完了: ${doneCount} / ${CHECKLIST_ITEMS.length}）</span>
            <div style="display:flex;gap:6px">
              <button type="button" class="btn btn-sm btn-info" id="ck-copy">チェック結果をMarkdownコピー</button>
              <button type="button" class="btn btn-sm btn-danger-ghost" id="ck-reset">リセット</button>
            </div>
          </div>
          <div id="ck-list" style="display:flex;flex-direction:column;gap:8px"></div>
        `;
        const list = sec.querySelector('#ck-list');
        CHECKLIST_ITEMS.forEach((it) => {
          const isCk = checkedSet.has(it.id);
          const lbl = GCA.el('label', { className: 'ip-checklist-item' + (isCk ? ' checked' : '') });
          const cb = GCA.el('input', { type: 'checkbox' });
          cb.checked = isCk;
          cb.addEventListener('change', () => {
            if (cb.checked) checkedSet.add(it.id); else checkedSet.delete(it.id);
            try { localStorage.setItem(CHECKLIST_KEY, JSON.stringify(Array.from(checkedSet))); } catch (e) {}
            renderBody();
          });
          lbl.append(cb, GCA.el('span', { text: it.text }));
          list.appendChild(lbl);
        });
        sec.querySelector('#ck-copy').addEventListener('click', () => {
          const md = '# ゲーム公開前 知財・特許セルフチェック\n\n' +
            CHECKLIST_ITEMS.map((it) => `- [${checkedSet.has(it.id) ? 'x' : ' '}] ${it.text}`).join('\n');
          GCA.copyText(md, '知財チェックリスト');
        });
        sec.querySelector('#ck-reset').addEventListener('click', () => {
          checkedSet.clear();
          try { localStorage.removeItem(CHECKLIST_KEY); } catch (e) {}
          renderBody();
        });
        body.appendChild(sec);
      }

      function renderBody() {
        body.innerHTML = '';
        if (tab === 'audit') renderAudit();
        else if (tab === 'patents') renderPatents();
        else renderChecklist();
      }

      renderBody();

      GCA.registerSearchItems('ip', [
        { title: '当ギャラリー全実装の商用利用・安全判定マトリクス', devName: 'ip-audit: gallery-commercial-safety', keywords: '特許 著作権 商標 商用利用 安全 監査', onSelect: () => tabs.querySelector('[data-iptab="audit"]').click() },
        { title: '代表的ゲーム特許地雷＆EAパテントプレッジ一覧', devName: 'ip-audit: game-patents-pledge', keywords: 'ぷにコン 仮想パッド ネメシス ダイアログホイール パルワールド EA US10926179B2 US8082499B2', onSelect: () => tabs.querySelector('[data-iptab="patents"]').click() },
        { title: 'リリース前・知財セルフチェックリスト', devName: 'ip-audit: pre-release-checklist', keywords: 'チェックリスト 公開前 権利 リスク確認', onSelect: () => tabs.querySelector('[data-iptab="checklist"]').click() }
      ]);
    }
  });
})();
