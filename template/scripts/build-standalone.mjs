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
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>RainbowASMR001 — Sinematik Fotogerçekçi ASMR Stüdyosu (v4 Cinema Master)</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: #0f0e0d;
      color: #f4f1ec;
      min-height: 100vh;
      display: flex;
      flex-direction: column;
    }
    header {
      padding: 12px 24px;
      background: #171513;
      border-bottom: 1px solid rgba(212,175,122,0.18);
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 12px;
    }
    .logo {
      font-size: 17px;
      font-weight: 800;
      color: #d4af7a;
      letter-spacing: 1.1px;
    }
    .main {
      display: grid;
      grid-template-columns: 495px 1fr;
      gap: 22px;
      padding: 16px 22px;
      max-width: 1460px;
      width: 100%;
      margin: 0 auto;
      flex: 1;
    }
    @media (max-width: 980px) {
      .main { grid-template-columns: 1fr; }
    }
    .panel {
      background: #181614;
      border: 1px solid rgba(255,255,255,0.08);
      border-radius: 14px;
      padding: 15px 17px;
      display: flex;
      flex-direction: column;
      gap: 10px;
      box-shadow: 0 16px 40px rgba(0,0,0,0.55);
      max-height: calc(100vh - 82px);
      overflow-y: auto;
    }
    .panel h2 {
      font-size: 12px;
      text-transform: uppercase;
      letter-spacing: 1.3px;
      color: #c8b69e;
      margin-top: 3px;
    }
    label {
      display: flex;
      flex-direction: column;
      gap: 4px;
      font-size: 12px;
      color: #d6cec2;
      font-weight: 600;
    }
    input[type="text"], input[type="number"], select, textarea {
      background: #100f0e;
      border: 1px solid rgba(255,255,255,0.14);
      border-radius: 8px;
      padding: 8px 10px;
      color: #f7f4ef;
      font-size: 13px;
      outline: none;
      font-family: inherit;
    }
    textarea {
      resize: vertical;
      min-height: 62px;
      font-size: 11.5px;
      color: #d9d1c5;
      line-height: 1.35;
    }
    input:focus, select:focus, textarea:focus { border-color: #d4af7a; }
    .row { display: grid; grid-template-columns: 1fr 1fr; gap: 9px; }
    .toggles {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 6px 9px;
      background: #11100f;
      padding: 9px 11px;
      border-radius: 10px;
      border: 1px solid rgba(255,255,255,0.07);
    }
    .chk {
      display: flex;
      flex-direction: row;
      align-items: center;
      gap: 6px;
      font-size: 11.8px;
      color: #e6dfd5;
      cursor: pointer;
      user-select: none;
      font-weight: 500;
    }
    .chk input { accent-color: #d4af7a; width: 14px; height: 14px; cursor: pointer; flex-shrink: 0; }
    button {
      cursor: pointer;
      border: none;
      border-radius: 9px;
      padding: 9px 12px;
      font-size: 12.8px;
      font-weight: 700;
      transition: transform 0.1s, opacity 0.15s;
    }
    button:active { transform: scale(0.98); }
    button:disabled { opacity: 0.45; cursor: not-allowed; }
    .btn-primary {
      background: #d4af7a;
      color: #14110e;
    }
    .btn-random {
      background: #2b2723;
      border: 1px solid rgba(212,175,122,0.45);
      color: #f4efe8;
    }
    .btn-subtle {
      background: #221f1c;
      border: 1px solid rgba(255,255,255,0.14);
      color: #ebe4da;
    }
    .btn-safe {
      background: #192920;
      border: 1px solid rgba(140,224,154,0.42);
      color: #a9f0b6;
    }
    .btn-batch {
      background: linear-gradient(90deg, #cfa670, #e5c697);
      color: #14110e;
    }
    .btn-danger {
      background: #b52b2b;
      color: #fff;
      display: none;
    }
    .cmd-box {
      background: #11100f;
      border: 1px solid rgba(212,175,122,0.28);
      border-radius: 10px;
      padding: 9px 11px;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .cmd-row { display: flex; gap: 8px; }
    .cmd-row input { flex: 1; }
    .ram-box {
      background: #111613;
      border: 1px solid rgba(140,224,154,0.25);
      border-radius: 10px;
      padding: 9px 11px;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .cli-note {
      font-size: 11px;
      color: #9e968b;
      background: #11100f;
      padding: 7px 10px;
      border-radius: 8px;
      border: 1px dashed rgba(212,175,122,0.22);
      line-height: 1.4;
    }
    .cli-note code {
      color: #e5c697;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    }
    .food-chips {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 6px;
      background: #11100f;
      padding: 8px;
      border-radius: 10px;
      border: 1px solid rgba(212,175,122,0.22);
      max-height: 196px;
      overflow-y: auto;
    }
    .food-chip {
      background: #1d1a17;
      border: 1px solid rgba(255,255,255,0.1);
      color: #e9e2d8;
      border-radius: 8px;
      padding: 6px 7px;
      font-size: 11.3px;
      font-weight: 600;
      text-align: left;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .food-chip.active {
      background: rgba(212,175,122,0.22);
      border-color: #d4af7a;
      color: #fff8ed;
    }
    .preview-wrap {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 12px;
    }
    canvas#previewCanvas {
      height: min(77vh, 770px);
      image-rendering: auto;
      aspect-ratio: 9 / 16;
      border-radius: 16px;
      box-shadow: 0 22px 56px rgba(0,0,0,0.75);
      border: 1px solid rgba(255,255,255,0.12);
      background: #000;
    }
    .scrubber-bar {
      width: 100%;
      max-width: 440px;
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .scrubber-bar input[type="range"] { flex: 1; accent-color: #d4af7a; }
    .badge {
      font-size: 12px;
      background: rgba(255,255,255,0.05);
      border: 1px solid rgba(212,175,122,0.22);
      padding: 6px 13px;
      border-radius: 8px;
      color: #e8e1d7;
    }
    .progress-outer {
      width: 100%;
      height: 8px;
      background: #0d0c0b;
      border-radius: 999px;
      overflow: hidden;
      border: 1px solid rgba(255,255,255,0.08);
    }
    .progress-inner {
      width: 0%;
      height: 100%;
      background: #d4af7a;
      transition: width 0.12s;
    }
    .status {
      font-size: 12px;
      color: #cfc6b9;
      min-height: 18px;
    }
  </style>
</head>
<body>
  <header>
    <div class="logo">🎬 RAINBOWASMR001 — 8'Lİ SİNEMA MOTORU & SIFIR-RAM STÜDYOSU</div>
    <div id="styleBadge" class="badge">Yükleniyor...</div>
  </header>

  <div class="main">
    <div class="panel">
      <h2>🔪 1) Gerçek 3D Taranmış Gıda & Mutfak Seti Seçimi</h2>
      <label>
        Doğranacak Gıda (21 Gerçek CC0 Kamera Taraması — Tıkla veya Seç)
        <select id="foodSelect"></select>
      </label>
      <div id="foodChips" class="food-chips"></div>

      <div class="row">
        <label>
          Süre & Turlar
          <select id="durationSelect">
            <option value="30s" selected>30sn (12 → 90 → 1500)</option>
            <option value="40s">40sn (12 → 36 → 240 → 1500)</option>
            <option value="60s">60sn (12 → 36 → 120 → 450 → 1500)</option>
            <option value="80s">80sn (12 → 36 → 120 → 360 → 750 → 1500)</option>
          </select>
        </label>
        <label>
          Şam Çeliği Bıçak
          <select id="knifeSelect">
            <option value="auto" selected>Otomatik (Her Sette Değişir)</option>
            <option value="chef">Şef Bıçağı (Damascus)</option>
            <option value="santoku">Japon Santoku</option>
            <option value="yanagiba">Uzun Yanagiba</option>
            <option value="cleaver">Kasap Satırı</option>
            <option value="ceramic">Siyah Seramik Şef Bıçağı</option>
            <option value="nakiri">Nakiri Sebze Bıçağı (Kare Uç)</option>
          </select>
        </label>
      </div>

      <div class="row">
        <label>
          Metal Tabela Marka Yazısı
          <input id="brandInput" type="text" value="RainbowASMR001" />
        </label>
        <label>
          Sinema Seti No (Her sayı ayrı set/dekor)
          <input id="videoNumInput" type="number" min="1" max="99999" value="1" />
        </label>
      </div>

      <div class="row">
        <button id="btnRandom" class="btn-random">🎲 Random Set & Gıda</button>
        <button id="btnDownloadOne" class="btn-primary">⬇ Videoyu Kaydet (MP4 · 30 FPS sabit)</button>
      </div>

      <h2>🎥 2) Sinema, Ses & Efekt Seçenekleri (Aç / Kapat)</h2>
      <div class="toggles">
        <label class="chk"><input id="chkCinemaCam" type="checkbox" checked /> 🎥 85mm Kamera Yönetmeni</label>
        <label class="chk"><input id="chkCinemaGrade" type="checkbox" checked /> 🎞️ 35mm Film Grain & Bloom</label>
        <label class="chk"><input id="chkBulletTime" type="checkbox" checked /> ⏱️ 1500 Küp Bullet-Time</label>
        <label class="chk"><input id="chkSteam" type="checkbox" checked /> ♨️ Sıcak Buhar & Özsuyu Sisi</label>
        <label class="chk"><input id="chkResidue" type="checkbox" checked /> 🔪 Bıçakta Islak Kesim İzi</label>
        <label class="chk"><input id="chkChefProps" type="checkbox" checked /> 🧂 Tezgah Şef Dekorları</label>
        <label class="chk"><input id="chkBinaural" type="checkbox" checked /> 🎧 3D Binaural Kulaklık Sesi</label>
        <label class="chk"><input id="chkHoning" type="checkbox" /> ⚔️ 0:00 Masat Bileme Sesi (kapalı önerilir)</label>
        <label class="chk"><input id="chkHook" type="checkbox" checked /> ⚡ 1.5sn Final Hook Girişi</label>
        <label class="chk"><input id="chkShake" type="checkbox" checked /> 💥 Mikro Bıçak Darbe Hissi</label>
        <label class="chk"><input id="chkSparks" type="checkbox" checked /> 💦 Gerçek Özsuyu / Kırıntı</label>
        <label class="chk"><input id="chkJuice" type="checkbox" checked /> 💧 Tahtada Islak Su/Yağ İzi</label>
        <label class="chk"><input id="chkProgress" type="checkbox" checked /> 📏 İnce Şampanya Bar</label>
        <label class="chk"><input id="chkLevel" type="checkbox" checked /> 🏷️ Minimal ROUND / SLOW-MO</label>
        <label class="chk" style="grid-column: span 2;"><input id="chkAutoPack" type="checkbox" checked /> 📦 Video İle Birlikte Otomatik 4K Thumbnail PNG + YouTube Paketi Kaydet</label>
        <label class="chk" style="grid-column: span 2;"><input id="chkEndCard" type="checkbox" /> 🏁 Kapanış Ekranı (Kapalı = ♾️ Kusursuz Sonsuz Döngü)</label>
      </div>

      <h2>⚡ 3) Hızlı Komut & Kayıt Kalitesi</h2>
      <div class="cmd-box">
        <span style="font-size:11px;color:#a89f93;">Kare kare kodlanır → donma/takılma yok. Örnek: <b>"bana 10 tane 30s video indir"</b> veya <b>"random karpuz indir"</b></span>
        <div class="cmd-row">
          <input id="commandInput" type="text" placeholder="bana 10 tane video indir..." />
          <button id="btnRunCmd" class="btn-primary">Çalıştır</button>
        </div>
      </div>

      <label>
        Video Kayıt Kalitesi
        <select id="resSelect">
          <option value="720">720×1280 HD (Hızlı)</option>
          <option value="1080" selected>1080×1920 Full HD Yüksek Bitrate</option>
        </select>
      </label>

      <div class="row">
        <button id="btnThumb4K" class="btn-subtle">📸 Sadece 4K Thumbnail İndir</button>
        <button id="btnCopyPack" class="btn-subtle">📋 YouTube Başlık/Etiket Kopyala</button>
      </div>

      <textarea id="postPackPreview" readonly title="Otomatik üretilen YouTube Başlık & Etiket Önizlemesi"></textarea>

      <h2>🛡️ Sıfır-RAM-Şişmesi İle Toplu (Batch) Kayıt</h2>
      <div class="ram-box">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
          <span id="dirLabel" style="font-size:11.5px;color:#d6cec2;">💾 Klasör seçerseniz Chrome RAM'de biriktirmeden doğrudan diske yazar:</span>
          <button id="btnPickDir" class="btn-safe" style="padding:6px 10px;font-size:11.5px;">📂 Hedef Klasör Seç</button>
        </div>
        <div class="row" style="align-items:end;">
          <label>
            Toplu Video Adedi
            <input id="batchCountInput" type="number" min="1" max="50" value="10" />
          </label>
          <button id="btnBatch" class="btn-batch">🚀 Hepsini Ayrı Setle Kaydet</button>
        </div>
      </div>

      <button id="btnCancel" class="btn-danger">⛔ Kaydı Durdur</button>

      <div class="progress-outer">
        <div id="progressBar" class="progress-inner"></div>
      </div>
      <div id="statusBox" class="status">Hazır. 8 sinema özelliği, 3D Binaural ses ve 0-RAM diske kayıt aktif.</div>

      <div class="cli-note">
        💻 <b>PC'de Tam Otomatik Kayıpsız CLI Render (Chrome Açmadan):</b><br/>
        <code>cd template && npm run batch -- 10 30s</code> komutu her videoyu ayrı alt-işlemde (0 RAM birikmesiyle) MP4 + 4K PNG + YouTube TXT olarak <code>out/</code> klasörüne üretir.
      </div>
    </div>

    <div class="preview-wrap">
      <canvas id="previewCanvas"></canvas>
      <div class="scrubber-bar">
        <button id="btnPlay" class="btn-primary" style="padding:8px 14px;">▶ Önizle (3D Sesli)</button>
        <input id="scrubber" type="range" min="0" max="30" step="0.05" value="2.1" />
        <span id="timeLabel" style="font-size:12px;min-width:86px;text-align:right;">2.1s / 30.0s</span>
      </div>
    </div>
  </div>

  <script>${jsCode}</script>
</body>
</html>`;

writeFileSync("../RainbowASMR001-Studio.html", html, "utf-8");
writeFileSync("public/studio.html", html, "utf-8");
writeFileSync("public/index.html", html, "utf-8");
console.log("Built Cinema Master RainbowASMR001-Studio.html:", (Buffer.byteLength(html) / 1024).toFixed(1), "KB");
