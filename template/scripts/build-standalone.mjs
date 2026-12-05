import * as esbuild from "esbuild";
import { writeFileSync } from "node:fs";

const result = await esbuild.build({
  entryPoints: ["src/standalone-app.ts"],
  bundle: true,
  minify: true,
  format: "iife",
  target: ["es2020"],
  write: false,
});

const jsCode = result.outputFiles[0].text;

const html = `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <meta name="theme-color" content="#0f0e0d" />
  <meta name="color-scheme" content="dark" />
  <meta name="description" content="Tarayıcıda çalışan 3D ASMR kesme stüdyosu — gerçek CC0 fotogrametri taramalar, dikey 9:16 kısa video." />
  <title>RainbowASMR001 — Sinematik ASMR Stüdyosu</title>
  <!-- ── Kurulabilir uygulama (PWA): ana ekrana ekle + çevrimdışı kabuk ── -->
  <link rel="manifest" href="manifest.webmanifest" />
  <link rel="apple-touch-icon" href="icons/apple-touch-icon.png" />
  <link rel="icon" type="image/png" sizes="32x32" href="icons/favicon-32.png" />
  <link rel="icon" type="image/png" sizes="16x16" href="icons/favicon-16.png" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
  <meta name="apple-mobile-web-app-title" content="ASMR 001" />
  <style>
    :root {
      --bg: #0f0e0d;
      --panel: #171513;
      --panel-2: #11100f;
      --line: rgba(255,255,255,0.09);
      --gold: #d4af7a;
      --gold-2: #e5c697;
      --text: #f4f1ec;
      --muted: #a89f93;
      --safe-b: env(safe-area-inset-bottom, 0px);
    }
    * { box-sizing: border-box; margin: 0; padding: 0; -webkit-tap-highlight-color: transparent; }
    html, body { height: 100%; }
    body {
      font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: var(--bg);
      color: var(--text);
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }

    /* ── Compact top bar ─────────────────────────────────────────────── */
    header {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 7px 10px;
      background: #15130f;
      border-bottom: 1px solid rgba(212,175,122,0.16);
      flex-shrink: 0;
      min-height: 46px;
    }
    .logo { font-size: 13px; font-weight: 800; color: var(--gold); letter-spacing: .4px; white-space: nowrap; }
    .logo .sub { display: none; }
    .badge {
      font-size: 10.5px;
      color: #d8d0c4;
      background: rgba(255,255,255,0.045);
      border: 1px solid rgba(212,175,122,0.2);
      border-radius: 6px;
      padding: 4px 8px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      flex: 1;
      min-width: 0;
    }
    .top-actions { display: flex; gap: 6px; flex-shrink: 0; }
    .icon-btn {
      width: 34px; height: 32px;
      display: grid; place-items: center;
      background: #221f1c;
      border: 1px solid rgba(255,255,255,0.14);
      border-radius: 8px;
      color: #f0e9e0;
      font-size: 14px;
      cursor: pointer;
      padding: 0;
    }
    .icon-btn:active { transform: scale(.96); }
    .icon-btn.active { background: rgba(212,175,122,0.22); border-color: var(--gold); color: #fff6e8; }

    /* ── Workspace: preview + controls ───────────────────────────────── */
    .workspace {
      flex: 1;
      min-height: 0;
      display: grid;
      grid-template-columns: minmax(300px, 44%) 1fr;
    }
    .stage {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 8px;
      padding: 10px;
      min-height: 0;
      position: relative;
      background: radial-gradient(circle at 50% 35%, #1a1714 0%, #0c0b0a 70%);
    }
    .canvas-holder {
      position: relative;
      flex: 1;
      min-height: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      width: 100%;
    }
    canvas#previewCanvas {
      height: 100%;
      max-height: 100%;
      max-width: 100%;
      aspect-ratio: 9 / 16;
      object-fit: contain;
      border-radius: 12px;
      box-shadow: 0 14px 40px rgba(0,0,0,0.75);
      border: 1px solid rgba(255,255,255,0.1);
      background: #000;
    }
    .transport {
      width: 100%;
      max-width: 460px;
      display: flex;
      align-items: center;
      gap: 8px;
      flex-shrink: 0;
    }
    .transport .play {
      min-width: 92px;
      padding: 8px 10px;
      font-size: 12px;
    }
    .transport input[type="range"] { flex: 1; accent-color: var(--gold); height: 22px; }
    .time { font-size: 11px; color: var(--muted); min-width: 74px; text-align: right; font-variant-numeric: tabular-nums; }

    /* ── Controls panel with tabs ────────────────────────────────────── */
    .controls {
      min-height: 0;
      display: flex;
      flex-direction: column;
      background: var(--panel);
      border-left: 1px solid rgba(255,255,255,0.07);
    }
    .tabs {
      display: flex;
      gap: 4px;
      padding: 6px 8px;
      border-bottom: 1px solid var(--line);
      overflow-x: auto;
      scrollbar-width: none;
      flex-shrink: 0;
    }
    .tabs::-webkit-scrollbar { display: none; }
    .tab {
      flex: 1;
      min-width: 74px;
      background: transparent;
      border: 1px solid transparent;
      border-radius: 8px;
      color: #b9b0a4;
      font-size: 11.5px;
      font-weight: 700;
      padding: 7px 6px;
      white-space: nowrap;
      cursor: pointer;
    }
    .tab.active { background: rgba(212,175,122,0.16); border-color: rgba(212,175,122,0.5); color: #fff6e8; }
    .tab-body { flex: 1; overflow-y: auto; padding: 10px; min-height: 0; }
    .pane { display: none; flex-direction: column; gap: 9px; }
    .pane.active { display: flex; }

    label { display: flex; flex-direction: column; gap: 4px; font-size: 11.5px; color: #cfc7bb; font-weight: 600; }
    input[type="text"], input[type="number"], select, textarea {
      background: #0d0c0b;
      border: 1px solid rgba(255,255,255,0.13);
      border-radius: 8px;
      padding: 8px 9px;
      color: #f7f4ef;
      font-size: 13px;
      outline: none;
      font-family: inherit;
      width: 100%;
      min-height: 36px;
    }
    textarea { resize: vertical; min-height: 90px; font-size: 11.5px; color: #d9d1c5; line-height: 1.35; }
    input:focus, select:focus, textarea:focus { border-color: var(--gold); }
    .row { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
    .row.three { grid-template-columns: 1fr 1fr 1fr; }

    button {
      cursor: pointer;
      border: none;
      border-radius: 9px;
      padding: 9px 11px;
      font-size: 12.5px;
      font-weight: 700;
      color: inherit;
      transition: transform .1s, opacity .15s;
    }
    button:active { transform: scale(.98); }
    button:disabled { opacity: .45; cursor: not-allowed; }
    .btn-primary { background: var(--gold); color: #14110e; }
    .btn-random { background: #2b2723; border: 1px solid rgba(212,175,122,0.45); color: #f4efe8; }
    .btn-subtle { background: #221f1c; border: 1px solid rgba(255,255,255,0.14); color: #ebe4da; }
    .btn-safe { background: #192920; border: 1px solid rgba(140,224,154,0.42); color: #a9f0b6; }
    .btn-batch { background: linear-gradient(90deg, #cfa670, var(--gold-2)); color: #14110e; }
    .btn-danger { background: #b52b2b; color: #fff; display: none; }
    .btn-block { width: 100%; }

    .card {
      background: var(--panel-2);
      border: 1px solid rgba(255,255,255,0.07);
      border-radius: 10px;
      padding: 9px 10px;
      display: flex;
      flex-direction: column;
      gap: 7px;
    }
    .card-title {
      font-size: 10.5px;
      letter-spacing: 1px;
      text-transform: uppercase;
      color: #b7a992;
      font-weight: 800;
    }

    /* Toggle grid: compact pill switches */
    .toggles { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
    .chk {
      display: flex;
      flex-direction: row;
      align-items: center;
      gap: 6px;
      font-size: 11.3px;
      color: #e6dfd5;
      cursor: pointer;
      user-select: none;
      font-weight: 500;
      background: #15130f;
      border: 1px solid rgba(255,255,255,0.07);
      border-radius: 8px;
      padding: 7px 8px;
      min-height: 34px;
      line-height: 1.15;
    }
    .chk input { accent-color: var(--gold); width: 15px; height: 15px; flex-shrink: 0; }
    .chk.wide { grid-column: span 2; }

    /* Food chips */
    .food-chips {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(84px, 1fr));
      gap: 5px;
      background: var(--panel-2);
      padding: 7px;
      border-radius: 10px;
      border: 1px solid rgba(212,175,122,0.2);
      max-height: 178px;
      overflow-y: auto;
    }
    .food-chip {
      background: #1d1a17;
      border: 1px solid rgba(255,255,255,0.1);
      color: #e9e2d8;
      border-radius: 7px;
      padding: 7px 6px;
      font-size: 11px;
      font-weight: 600;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      min-height: 32px;
    }
    .food-chip.active { background: rgba(212,175,122,0.22); border-color: var(--gold); color: #fff8ed; }

    .note { font-size: 10.5px; color: var(--muted); line-height: 1.4; }
    .note code { color: var(--gold-2); font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }

    .progress-outer {
      height: 6px;
      background: #0d0c0b;
      border-radius: 999px;
      overflow: hidden;
      border: 1px solid rgba(255,255,255,0.08);
      flex-shrink: 0;
    }
    .progress-inner { width: 0%; height: 100%; background: var(--gold); transition: width .12s; }
    .footer-bar {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 7px 10px;
      border-top: 1px solid var(--line);
      background: #15130f;
      flex-shrink: 0;
      padding-bottom: calc(7px + var(--safe-b));
    }
    .status {
      font-size: 11px;
      color: #cfc6b9;
      flex: 1;
      min-width: 0;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .progress-outer { width: 90px; }

    /* ── Mobile: preview on top, sheet with tabs below ───────────────── */
    @media (max-width: 860px) {
      .workspace { grid-template-columns: 1fr; grid-template-rows: minmax(0, 1fr) auto; }
      .stage { padding: 6px 8px 4px; gap: 6px; }
      .controls { border-left: none; border-top: 1px solid rgba(255,255,255,0.08); max-height: 46vh; }
      .tab-body { padding: 8px; }
      .logo { font-size: 11.5px; }
      .badge { display: none; }
      .toggles { grid-template-columns: 1fr 1fr; }
      .food-chips { max-height: 130px; }
    }
    @media (max-width: 420px) {
      .transport .play { min-width: 76px; font-size: 11px; padding: 7px 8px; }
      .time { min-width: 62px; font-size: 10px; }
      .tab { min-width: 64px; font-size: 10.5px; padding: 6px 4px; }
    }
    /* Landscape phones: side-by-side, very compact */
    @media (max-height: 520px) and (orientation: landscape) {
      .workspace { grid-template-columns: minmax(240px, 38%) 1fr; grid-template-rows: 1fr; }
      .controls { border-top: none; border-left: 1px solid rgba(255,255,255,0.08); max-height: none; }
      header { min-height: 38px; padding: 4px 8px; }
    }
    .pane[data-pane="export"] .export-actions { display: flex; flex-direction: column; gap: 7px; }
    .quick { display: grid; grid-template-columns: 1fr 1fr 1.2fr; gap: 7px; }
    .quick button { min-height: 38px; font-size: 12px; padding: 8px 6px; white-space: nowrap; }
    @media (max-width: 860px) { .quick { display: none; } }
  </style>
</head>
<body>
  <header>
    <div class="logo">🎬 RAINBOWASMR001</div>
    <div id="styleBadge" class="badge">Yükleniyor...</div>
    <div class="top-actions">
      <button id="btnRandomTop" class="icon-btn" title="Rastgele set & gıda">🎲</button>
      <button id="btnSaveTop" class="icon-btn" title="Videoyu kaydet (MP4)">⬇</button>
      <button id="btnFullTop" class="icon-btn" title="Tam ekran önizleme">⛶</button>
    </div>
  </header>

  <div class="workspace">
    <div class="stage">
      <div class="canvas-holder">
        <canvas id="previewCanvas"></canvas>
      </div>
      <div class="transport">
        <button id="btnPlay" class="btn-primary play">▶ Önizle</button>
        <input id="scrubber" type="range" min="0" max="30" step="0.05" value="2.1" />
        <span id="timeLabel" class="time">2.1s / 30s</span>
      </div>
    </div>

    <div class="controls">
      <div class="tabs" role="tablist">
        <button class="tab active" data-tab="food">🍉 Gıda</button>
        <button class="tab" data-tab="look">🎬 Set</button>
        <button class="tab" data-tab="fx">✨ Efekt</button>
        <button class="tab" data-tab="export">⬇ Kayıt</button>
        <button class="tab" data-tab="meta">📦 Meta</button>
      </div>

      <div class="tab-body">
        <!-- ── FOOD ── -->
        <div class="pane active" data-pane="food">
          <div class="quick">
            <button id="btnQuickRandom" class="btn-random">🎲 Rastgele Set</button>
            <button id="btnQuickThumb" class="btn-subtle">📸 4K Görsel</button>
            <button id="btnQuickSave" class="btn-primary">⬇ Videoyu Kaydet</button>
          </div>
          <label>
            Doğranacak Gıda (21 gerçek CC0 tarama)
            <select id="foodSelect"></select>
          </label>
          <div id="foodChips" class="food-chips"></div>
          <div class="card">
            <div class="card-title">✂️ Kesim Biçimi</div>
            <label class="chk wide" style="background:transparent;border:none;padding:0;min-height:0;">
              <input id="chkShortMode" type="checkbox" /> ⚡ Kısa Video (tek tur · hook yok · direkt paylaş)
            </label>
            <div class="row">
              <label>Dilim Sayısı
                <select id="slicePresetSelect">
                  <option value="12">12 dilim</option>
                  <option value="24">24 dilim</option>
                  <option value="36">36 dilim</option>
                  <option value="64" selected>64 dilim</option>
                  <option value="90">90 dilim</option>
                  <option value="120">120 dilim</option>
                  <option value="240">240 dilim</option>
                  <option value="450">450 dilim</option>
                  <option value="750">750 dilim</option>
                  <option value="1500">1500 dilim</option>
                  <option value="custom">Kendim gireyim…</option>
                </select>
              </label>
              <label>Özel Adet
                <input id="sliceCustomInput" type="number" min="3" max="4000" value="64" />
              </label>
            </div>
            <div id="sliceInfoLabel" class="note">—</div>
          </div>
          <div class="row">
            <label>Süre & Turlar
              <select id="durationSelect">
                <option value="30s" selected>30sn (12 → 90 → 1500)</option>
                <option value="40s">40sn (12 → 36 → 240 → 1500)</option>
                <option value="60s">60sn (12 → 36 → 120 → 450 → 1500)</option>
                <option value="80s">80sn (12 → 36 → 120 → 360 → 750 → 1500)</option>
              </select>
            </label>
            <label>Bıçak
              <select id="knifeSelect">
                <option value="auto" selected>Otomatik (Sete göre)</option>
                <option value="chef">Şef Bıçağı (Damascus)</option>
                <option value="santoku">Japon Santoku</option>
                <option value="yanagiba">Uzun Yanagiba</option>
                <option value="cleaver">Kasap Satırı</option>
                <option value="ceramic">Siyah Seramik</option>
                <option value="nakiri">Nakiri (Kare Uç)</option>
              </select>
            </label>
          </div>
        </div>

        <!-- ── SET / LOOK ── -->
        <div class="pane" data-pane="look">
          <div class="row">
            <label>Sinema Seti No
              <input id="videoNumInput" type="number" min="1" max="99999" value="1" />
            </label>
            <label>Marka Tabelası
              <input id="brandInput" type="text" value="RainbowASMR001" />
            </label>
          </div>
          <div class="card">
            <div class="card-title">Görünüm</div>
            <div class="toggles">
              <label class="chk"><input id="chkCinemaCam" type="checkbox" checked /> 🎥 85mm Kamera</label>
              <label class="chk"><input id="chkCinemaGrade" type="checkbox" checked /> 🎞️ Film Grain</label>
              <label class="chk"><input id="chkChefProps" type="checkbox" checked /> 🧂 Şef Dekorları</label>
              <label class="chk"><input id="chkShake" type="checkbox" checked /> 💥 Darbe Hissi</label>
            </div>
          </div>
          <label>Video Kayıt Kalitesi
            <select id="resSelect">
              <option value="720">720×1280 HD (Hızlı)</option>
              <option value="1080" selected>1080×1920 Full HD</option>
            </select>
          </label>
        </div>

        <!-- ── FX ── -->
        <div class="pane" data-pane="fx">
          <div class="card">
            <div class="card-title">Sahne Efektleri</div>
            <div class="toggles">
              <label class="chk"><input id="chkHook" type="checkbox" checked /> ⚡ Final Hook</label>
              <label class="chk"><input id="chkBulletTime" type="checkbox" checked /> ⏱️ Bullet-Time</label>
              <label class="chk"><input id="chkSteam" type="checkbox" checked /> ♨️ Buhar/Sis</label>
              <label class="chk"><input id="chkSparks" type="checkbox" checked /> 💦 Özsuyu</label>
              <label class="chk"><input id="chkJuice" type="checkbox" checked /> 💧 Islak İz</label>
              <label class="chk"><input id="chkResidue" type="checkbox" checked /> 🔪 Bıçak İzi</label>
            </div>
          </div>
          <div class="card">
            <div class="card-title">Ses</div>
            <div class="toggles">
              <label class="chk wide"><input id="chkBinaural" type="checkbox" checked /> 🎧 3D Binaural (kulaklık)</label>
              <label class="chk wide"><input id="chkHoning" type="checkbox" /> ⚔️ Masat Bileme Sesi (kapalı önerilir)</label>
            </div>
          </div>
          <div class="card">
            <div class="card-title">Arayüz</div>
            <div class="toggles">
              <label class="chk"><input id="chkProgress" type="checkbox" checked /> 📏 İlerleme Barı</label>
              <label class="chk"><input id="chkLevel" type="checkbox" checked /> 🏷️ ROUND Yazısı</label>
              <label class="chk wide"><input id="chkEndCard" type="checkbox" /> 🏁 Kapanış Ekranı (kapalı = sonsuz döngü)</label>
            </div>
          </div>
        </div>

        <!-- ── EXPORT ── -->
        <div class="pane" data-pane="export">
          <div class="export-actions">
            <button id="btnDownloadOne" class="btn-primary btn-block">⬇ Videoyu Kaydet (MP4 · 30 FPS)</button>
            <div class="row">
              <button id="btnThumb4K" class="btn-subtle">📸 4K Thumbnail</button>
              <button id="btnPickDir" class="btn-safe">📂 Klasör Seç</button>
            </div>
          </div>
          <div class="card">
            <div class="card-title">Toplu Kayıt (0 RAM)</div>
            <div class="row" style="align-items:end;">
              <label>Adet
                <input id="batchCountInput" type="number" min="1" max="50" value="10" />
              </label>
              <button id="btnBatch" class="btn-batch">🚀 Başlat</button>
            </div>
            <div id="dirLabel" class="note">💾 Klasör seçersen doğrudan diske yazar (RAM şişmesi yok).</div>
          </div>
          <div class="card">
            <div class="card-title">Hızlı Komut</div>
            <div class="row">
              <input id="commandInput" type="text" placeholder="bana 10 tane 30s video indir" />
              <button id="btnRunCmd" class="btn-primary">Çalıştır</button>
            </div>
            <div class="note">Örnek: <b>"random karpuz indir"</b> · <b>"10 tane 60s video"</b></div>
          </div>
          <button id="btnCancel" class="btn-danger btn-block">⛔ Kaydı Durdur</button>
        </div>

        <!-- ── META ── -->
        <div class="pane" data-pane="meta">
          <div class="row">
            <button id="btnCopyPack" class="btn-subtle">📋 Başlık/Etiket Kopyala</button>
            <label class="chk wide" style="background:transparent;border:none;padding:0;">
              <input id="chkAutoPack" type="checkbox" checked /> 📦 4K PNG + Paket otomatik
            </label>
          </div>
          <div class="card">
            <div class="card-title">🗓️ Planlı Paylaşım (YouTube + Instagram)</div>
            <div class="row three">
              <label>Başlangıç
                <input id="schedStartDate" type="date" />
              </label>
              <label>Saat
                <input id="schedHour" type="time" value="19:00" />
              </label>
              <label>Kaç günde bir
                <input id="schedEveryDays" type="number" min="1" max="14" value="1" />
              </label>
            </div>
            <div class="row">
              <label>Video adedi
                <input id="schedCount" type="number" min="1" max="60" value="10" />
              </label>
              <label>Platform
                <select id="schedPlatforms">
                  <option value="both" selected>YouTube + Instagram</option>
                  <option value="youtube">Sadece YouTube</option>
                  <option value="instagram">Sadece Instagram</option>
                </select>
              </label>
            </div>
            <label>Instagram için public video adresi (https://…/)
              <input id="schedBaseUrl" type="text" placeholder="https://site.com/asmr/videos/" />
            </label>
            <div class="row">
              <button id="btnDownloadIcs" class="btn-subtle">📅 Takvime Ekle (.ics)</button>
              <button id="btnDownloadPlan" class="btn-safe">🧾 Yayın Planı (worker)</button>
            </div>
            <div id="schedInfo" class="note">YouTube zamanlanmış yükleme destekler; Instagram container'ı paylaşımdan ~15 dk önce oluşturulur.</div>
          </div>
          <textarea id="postPackPreview" readonly placeholder="YouTube başlık & etiketleri burada görünür..."></textarea>
          <div class="note">Not: canlıda da çalışır; tarayıcı izinlerine göre indirme klasöre veya indirilenlere gider.</div>
        </div>
      </div>

      <div class="footer-bar">
        <span id="statusBox" class="status">Hazır.</span>
        <div class="progress-outer"><div id="progressBar" class="progress-inner"></div></div>
      </div>
    </div>
  </div>
  <script>${jsCode}</script>
  <script>
    /* Service worker: yalnızca http(s) üzerinde ve destekleyen tarayıcıda kayıt (file:// çalışmaz). */
    if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
      window.addEventListener("load", function () {
        navigator.serviceWorker.register("sw.js").catch(function (e) {
          console.warn("SW kaydı başarısız:", e && e.message);
        });
      });
    }
    /* Küçük "Ana ekrana ekle" ipucu: kurulabilir + henüz kurulmamış + mobil ise bir kez göster. */
    (function () {
      var standalone = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone;
      if (standalone || localStorage.getItem("asmr-install-hint") === "off") return;
      window.addEventListener("beforeinstallprompt", function (e) {
        e.preventDefault();
        var bar = document.createElement("div");
        bar.id = "installHint";
        bar.style.cssText = "position:fixed;left:8px;right:8px;bottom:calc(8px + env(safe-area-inset-bottom,0px));z-index:9999;display:flex;gap:8px;align-items:center;padding:9px 11px;border-radius:12px;background:#171513;border:1px solid rgba(212,175,122,.35);box-shadow:0 8px 24px rgba(0,0,0,.45);font:12.5px system-ui,sans-serif;color:#f4f1ec";
        bar.innerHTML = '<span style="flex:1">📲 Stüdyoyu ana ekrana ekle — tam ekran ve çevrimdışı açılır.</span>';
        var go = document.createElement("button");
        go.textContent = "Ekle";
        go.style.cssText = "padding:7px 11px;border-radius:9px;border:0;background:#d4af7a;color:#1b1712;font-weight:700;font-size:12px";
        var no = document.createElement("button");
        no.textContent = "✕";
        no.style.cssText = "padding:7px 9px;border-radius:9px;border:1px solid rgba(255,255,255,.14);background:transparent;color:#a89f93";
        go.onclick = function () { e.prompt(); bar.remove(); localStorage.setItem("asmr-install-hint", "off"); };
        no.onclick = function () { bar.remove(); localStorage.setItem("asmr-install-hint", "off"); };
        bar.appendChild(go); bar.appendChild(no); document.body.appendChild(bar);
      });
    })();
  </script>
</body>
</html>`;

writeFileSync("../RainbowASMR001-Studio.html", html, "utf-8");
writeFileSync("public/studio.html", html, "utf-8");
writeFileSync("public/index.html", html, "utf-8");
console.log("Built Cinema Master RainbowASMR001-Studio.html:", (Buffer.byteLength(html) / 1024).toFixed(1), "KB");
