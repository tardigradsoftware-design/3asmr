# 02 — AI Agent Skills (SKILL.md tabanlı beceriler)

> Tarih: 2026-12-05 · Görev: SKILL.md tabanlı beceri ekosistemini incele.

## 1. Standart

- **Açık standart:** [agentskills.io](https://agentskills.io) · depo
  [agentskills/agentskills](https://github.com/agentskills/agentskills) (kod **Apache-2.0**,
  doküman **CC-BY-4.0**).
- **Anthropic uygulaması:** [anthropics/skills](https://github.com/anthropics/skills) — örnek
  beceriler + `spec/` (artık standart adresine işaret ediyor) + `template/`.
- Bir **beceri = klasör**: zorunlu `SKILL.md` + isteğe bağlı `scripts/`, `references/`, `assets/`.

```text
my-skill/
├── SKILL.md      # zorunlu: YAML frontmatter + talimatlar
├── scripts/      # isteğe bağlı: çalıştırılabilir kod
├── references/   # isteğe bağlı: ek doküman
└── assets/       # isteğe bağlı: şablon, kaynak
```

## 2. SKILL.md formatı

- Frontmatter **iki zorunlu alan:** `name` (küçük harf, tire, ≤64 karakter, klasör adıyla birebir)
  ve `description` (≤1024 karakter; **ne yapar + ne zaman kullanılır**).
- Govda: Markdown talimatlar + örnekler + kurallar. Önerilen boyut: **< 5.000 token**.
- **Progressive disclosure (3 kademe):**
  1. **Keşif** — açılışta yalnızca name+description yüklenir (~100 token/beceriler).
  2. **Aktivasyon** — görev eşleşirse tüm SKILL.md bağlama okunur.
  3. **Yürütme** — talimat izlenir; bağlı script/referans gerektiğinde açılır.
- Uygulamalar: Claude.ai, Claude Code, Agent SDK; `/plugin marketplace add anthropics/skills`
  ile kurulum; `~/.claude/skills/` (kullanıcı) veya `.claude/skills/` (proje) yolları.
- **Güvenlik:** üçüncü taraf beceriler önce denetlenmeli (paketlenmiş script/görsel/ağ çağrıları
  okunmadan kurulmamalı) — Anthropic'in kendi önerisi.

## 3. Ekosistemdeki örnek beceriler

- [anthropics/skills](https://github.com/anthropics/skills): 19 örnek — document skills
  (docx/pdf/pptx/xlsx: **source-available**, üretim referansı), creative/design (algorithmic-art,
  canvas-design, theme-factory…), builder (skill-creator, mcp-builder, webapp-testing…).
  Çoğu örnek **Apache-2.0**.
- Blender'a özel hazır beceriler:
  - *Blender Render Automation* ([LobeHub Skills](https://lobehub.com/skills/comeonoliver-skillshub-blender-render-automation))
    — headless Cycles/EEVEE, kamera/ışık/materyal, batch render kalıpları.
  - *blender-vse-pipeline* ([TerminalSkills SKILL.md](https://raw.githubusercontent.com/TerminalSkills/skills/main/skills/blender-vse-pipeline/SKILL.md))
    — VSE ile video kurgu otomasyonu, Apache-2.0, `blender --background --python` kalıbı.

## 4. Bu projeyle bağlantısı

- Bu repo **zaten** SKILL.md formatında bir beceri taşıyor: `SKILL.md` (how-many-cuts) +
  `template/` + `references/` — standart yapısına birebir oturuyor.
- **Öneri:** Blender üretim hattı için ikinci beceri: `skills/blender-cut-producer/SKILL.md` —
  içinde: nesne şablonu seçimi, `produce.py` komutları, QA kare kontrolü, render ayarları.
  Böylece "tek komutla video" akışı hem CLI hem asistan tarafından aynı beceriden okunur.
