/**
 * สคริปต์รันระบบดึงข่าวจริง + วิเคราะห์ด้วย Gemini (นักสังคมวิทยา & นักการศึกษาเชิงวิพากษ์)
 * + ระบบป้องกันข่าวซ้ำและหมุนเวียนทฤษฎี (Smart History & Theory Rotation)
 * + สร้างการ์ด LINE Flex Message Carousel พร้อมปุ่ม Direct Instruction เจาะลึกทฤษฎี
 * + สร้างเว็บไซต์คลังความรู้ย้อนหลังอัตโนมัติ (GitHub Pages Knowledge Archive ในโฟลเดอร์ docs/)
 *
 * วิธีรันทดสอบ:
 *   node run_local.mjs --round morning --dry-run
 * วิธีรันส่งเข้า LINE OA จริง:
 *   node run_local.mjs --round morning
 */

import fs from "node:fs";
import path from "node:path";

const GITHUB_PAGES_BASE_URL = "https://napatsakorndel-afk.github.io/line-oa-news/";
const HISTORY_FILE = "sent_history.json";
const ARCHIVE_DIR = "docs";
const ARCHIVE_JSON_FILE = path.join(ARCHIVE_DIR, "archive_data.json");
const ARCHIVE_HTML_FILE = path.join(ARCHIVE_DIR, "index.html");
const MARKET_JSON_FILE = path.join(ARCHIVE_DIR, "market_data.json");
const VOCAB_JSON_FILE = path.join(ARCHIVE_DIR, "vocab_data.json");

function loadDotEnv() {
  const envPath = path.resolve(process.cwd(), ".env");
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, "utf-8");
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx > 0) {
      const key = trimmed.slice(0, eqIdx).trim();
      const val = trimmed.slice(eqIdx + 1).trim();
      if (!process.env[key]) process.env[key] = val;
    }
  }
}

// ============================================================================
// 1. ระบบความจำป้องกันข่าวซ้ำ & หมุนเวียนทฤษฎีการเรียนรู้ (Smart History & Rotation)
// ============================================================================
const LEARNING_THEORY_POOL = [
  {
    id: "direct_instruction",
    title: "Visible Learning & Direct Instruction (John Hattie & Gregory Yates)",
    core_idea:
      "ผู้เรียนมักถูกคาดหวังให้แก้ปัญหาซับซ้อนโดยยังไม่ได้รับการฝึกทักษะพื้นฐาน การสอนแบบมีโครงสร้างชัดเจน (Explicit Teaching) ช่วยลดภาระสมองจากการลองผิดลองถูกและจัดระเบียบความรู้ที่ซับซ้อนได้แม่นยำ",
  },
  {
    id: "interest_4_phases",
    title: "ทฤษฎีการพัฒนาความสนใจ 4 ระยะ (Four-Phase Model of Interest Development)",
    core_idea:
      "การบ่มเพาะความสนใจจาก Triggered situational interest (จุดประกายชั่วคราว) -> Maintained situational interest (รักษาความสนใจระยะสั้น) -> Emerging individual interest -> Well-developed individual interest (ความสนใจส่วนบุคคลที่ยั่งยืน)",
  },
  {
    id: "piaget_constructivism",
    title: "Cognitive Constructivism & Schema (Jean Piaget)",
    core_idea:
      "มนุษย์สร้างความรู้ด้วยตนเองผ่านประสบการณ์ โดยเชื่อมโยงข้อมูลใหม่เข้ากับความรู้เดิม (Prior Knowledge) เพื่อปรับขยายโครงสร้างทางปัญญา (Schema) ให้ซับซ้อนขึ้น",
  },
  {
    id: "vygotsky_scaffolding",
    title: "Social Constructivism, ZPD & Scaffolding (Lev Vygotsky)",
    core_idea:
      "การเรียนรู้เกิดจากปฏิสัมพันธ์ทางสังคมและการลงมือทำในชีวิตจริง โดยมีนั่งร้านทางปัญญา (Scaffolding) ช่วยพยุงให้ก้าวข้ามขีดจำกัดเดิม (ZPD) เชื่อมโยงนอกห้องเรียนกับในห้องเรียน",
  },
  {
    id: "concrete_to_abstract",
    title: "การสร้างความรู้จากรูปธรรมสู่นามธรรม (Building from Concrete to Abstract Knowledge)",
    core_idea:
      "เริ่มต้นจากตัวอย่างหรือประสบการณ์รูปธรรมที่จับต้องได้ใกล้ตัว (Concrete) แล้วค่อยๆ เชื่อมโยงไปสู่หลักการหรือโครงสร้างเชิงนามธรรม (Abstract)",
  },
  {
    id: "novice_to_expert",
    title: "Novice to Expert Performance & Using Prior Knowledge",
    core_idea:
      "กระบวนการเปลี่ยนผ่านจากผู้เริ่มต้น (Novice) ที่มองเห็นแต่ข้อเท็จจริงแยกส่วน ไปสู่ผู้เชี่ยวชาญ (Expert) ที่เชื่อมโยงรูปแบบและโครงสร้างใหญ่ได้โดยต่อยอดจากความรู้เดิม",
  },
  {
    id: "externalization_reflection",
    title: "Experiential Learning, Reflection & Externalization/Articulation",
    core_idea:
      "การเรียนรู้ผ่านประสบการณ์ตรงจะสมบูรณ์เมื่อได้คิดใคร่ครวญทบทวน (Reflection) และถ่ายทอดเรียบเรียงความคิดภายในออกมาเป็นคำพูดหรือการกระทำ (Externalization & Articulation)",
  },
  {
    id: "connectivism_ecological",
    title: "Connectivism & Ecological Systems Theory (Bronfenbrenner)",
    core_idea:
      "การเรียนรู้เกิดขึ้นท่ามกลางการไหลเวียนของข้อมูลในเครือข่ายดิจิทัล (Connectivism) และได้รับอิทธิพลจากบริบทสภาพแวดล้อมหลายระดับชั้นรอบตัวมนุษย์ (Ecological Systems)",
  },
  {
    id: "behaviorism_perception_memory",
    title: "Behaviorism, Perception & Memory (Stimulus/Reinforcement & Encoding/Retrieval)",
    core_idea:
      "การเรียนรู้ผ่านสิ่งเร้าและการเสริมแรงทางสังคม (Behaviorism), การเลือกรับรู้และตีความผ่านความรู้เดิม (Perception), และการจัดเก็บ/ดึงบทเรียนจากความทรงจำมาใช้ (Memory)",
  },
];

function loadHistory() {
  if (!fs.existsSync(HISTORY_FILE)) {
    return { used_urls: [], used_titles: [], last_theory_ids: [], sent_slots: [], run_count: 0 };
  }
  try {
    return JSON.parse(fs.readFileSync(HISTORY_FILE, "utf-8"));
  } catch {
    return { used_urls: [], used_titles: [], last_theory_ids: [], sent_slots: [], run_count: 0 };
  }
}

function saveHistory(history) {
  const trimmed = {
    used_urls: (history.used_urls || []).slice(-80),
    used_titles: (history.used_titles || []).slice(-80),
    last_theory_ids: (history.last_theory_ids || []).slice(-5),
    sent_slots: (history.sent_slots || []).slice(-30),
    run_count: (history.run_count || 0) + 1,
    updated_at: new Date().toISOString(),
  };
  fs.writeFileSync(HISTORY_FILE, JSON.stringify(trimmed, null, 2), "utf-8");
}

function selectRotatedTheories(history, count = 6) {
  const lastIds = new Set(history.last_theory_ids || []);
  const fresh = LEARNING_THEORY_POOL.filter((t) => !lastIds.has(t.id));
  const picked = fresh.slice(0, count);
  let i = 0;
  while (picked.length < count) {
    picked.push(LEARNING_THEORY_POOL[i % LEARNING_THEORY_POOL.length]);
    i++;
  }
  return picked;
}

// ============================================================================
// 1.5 ระบบดึงราคาตลาดการเงิน หุ้น ทองคำ น้ำมัน ค่าเงิน & คริปโต (Live Market Snapshot)
// ============================================================================
const MARKET_SYMBOLS = [
  { symbol: "^SET.BK", name: "SET Index", label: "หุ้นไทย (SET)", group: "index", unit: "จุด" },
  { symbol: "^GSPC", name: "S&P 500", label: "หุ้นสหรัฐ (S&P 500)", group: "index", unit: "จุด" },
  { symbol: "^IXIC", name: "NASDAQ", label: "หุ้นเทค (NASDAQ)", group: "index", unit: "จุด" },
  { symbol: "GC=F", name: "Gold", label: "ทองคำโลก (Gold)", group: "commodity", unit: "USD/oz" },
  { symbol: "BZ=F", name: "Brent Oil", label: "น้ำมันดิบ Brent", group: "commodity", unit: "USD/bbl" },
  { symbol: "THB=X", name: "USD/THB", label: "ดอลลาร์/บาท", group: "fx_crypto", unit: "บาท" },
  { symbol: "BTC-USD", name: "Bitcoin", label: "บิตคอยน์ (BTC)", group: "fx_crypto", unit: "USD" },
  { symbol: "NVDA", name: "NVDA", label: "NVIDIA (US)", group: "stock", unit: "USD" },
  { symbol: "AAPL", name: "AAPL", label: "Apple (US)", group: "stock", unit: "USD" },
  { symbol: "PTT.BK", name: "PTT", label: "ปตท. (SET)", group: "stock", unit: "บาท" },
  { symbol: "DELTA.BK", name: "DELTA", label: "เดลต้าฯ (SET)", group: "stock", unit: "บาท" },
  { symbol: "CPALL.BK", name: "CPALL", label: "ซีพีออลล์ (SET)", group: "stock", unit: "บาท" },
];

async function fetchOneMarketQuote(item) {
  try {
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(
      item.symbol
    )}?interval=1d&range=5d`;
    const res = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)" },
      signal: AbortSignal.timeout(7000),
    });
    if (!res.ok) return { ...item, price: null, change: null, changePct: null, sparkline: [] };
    const data = await res.json();
    const result = data?.chart?.result?.[0];
    const meta = result?.meta || {};
    const closes = (result?.indicators?.quote?.[0]?.close || []).filter(
      (v) => typeof v === "number" && Number.isFinite(v)
    );
    const price =
      typeof meta.regularMarketPrice === "number"
        ? meta.regularMarketPrice
        : closes.length > 0
          ? closes[closes.length - 1]
          : null;
    const prev =
      closes.length >= 2
        ? closes[closes.length - 2]
        : typeof meta.chartPreviousClose === "number"
          ? meta.chartPreviousClose
          : price;
    const change = price !== null && prev !== null ? price - prev : null;
    const changePct = price !== null && prev ? ((price - prev) / prev) * 100 : null;
    return {
      ...item,
      price: price !== null ? Number(price.toFixed(2)) : null,
      prevClose: prev !== null ? Number(prev.toFixed(2)) : null,
      change: change !== null ? Number(change.toFixed(2)) : null,
      changePct: changePct !== null ? Number(changePct.toFixed(2)) : null,
      currency: meta.currency || item.unit,
      sparkline: closes.map((v) => Number(v.toFixed(2))),
    };
  } catch (err) {
    console.warn(`  [WARN] ดึงราคา ${item.symbol} ไม่สำเร็จ: ${err.message}`);
    return { ...item, price: null, change: null, changePct: null, sparkline: [] };
  }
}

async function fetchMarketSnapshot() {
  console.log("📈 กำลังดึงราคาหุ้น ทองคำ น้ำมัน ค่าเงิน และคริปโตล่าสุด...");
  const quotes = await Promise.all(MARKET_SYMBOLS.map((s) => fetchOneMarketQuote(s)));
  const nowTh = new Date(Date.now() + 7 * 3600 * 1000);
  const updatedLabel = `${nowTh.toISOString().slice(0, 10)} ${String(
    nowTh.getUTCHours()
  ).padStart(2, "0")}:${String(nowTh.getUTCMinutes()).padStart(2, "0")} น.`;
  const snapshot = {
    updated_at: new Date().toISOString(),
    updated_label_th: updatedLabel,
    source: "Yahoo Finance (Delayed Public Feed)",
    quotes,
  };
  if (!fs.existsSync(ARCHIVE_DIR)) fs.mkdirSync(ARCHIVE_DIR, { recursive: true });
  fs.writeFileSync(MARKET_JSON_FILE, JSON.stringify(snapshot, null, 2), "utf-8");
  const okCount = quotes.filter((q) => q.price !== null).length;
  console.log(`  ✅ ดึงข้อมูลตลาดสำเร็จ ${okCount}/${quotes.length} สินทรัพย์`);
  return snapshot;
}

// ============================================================================
// 2. ดึงข่าว RSS และกรองข่าวที่เคยส่งไปแล้วออก (Deduplication)
// ============================================================================
const RSS_FEEDS = {
  finance_economy: [
    {
      name: "ข่าวการเงิน หุ้น & เศรษฐกิจไทย",
      url: "https://news.google.com/rss/search?q=%E0%B8%AB%E0%B8%B8%E0%B9%89%E0%B8%99+OR+SET+OR+%E0%B8%A3%E0%B8%B2%E0%B8%84%E0%B8%B2%E0%B8%97%E0%B8%AD%E0%B8%87+OR+%E0%B8%A3%E0%B8%B2%E0%B8%84%E0%B8%B2%E0%B8%99%E0%B9%89%E0%B8%B3%E0%B8%A1%E0%B8%B1%E0%B8%99+OR+%E0%B9%80%E0%B8%A8%E0%B8%A3%E0%B8%A9%E0%B8%90%E0%B8%81%E0%B8%B4%E0%B8%88%E0%B9%84%E0%B8%97%E0%B8%A2&hl=th&gl=TH&ceid=TH:th",
    },
    {
      name: "ข่าวธุรกิจและการลงทุน",
      url: "https://news.google.com/rss/headlines/section/topic/BUSINESS?hl=th&gl=TH&ceid=TH:th",
    },
  ],
  tech_ai: [
    {
      name: "ข่าวเทคโนโลยี & AI",
      url: "https://news.google.com/rss/search?q=AI+OR+%E0%B8%9B%E0%B8%B1%E0%B8%8D%E0%B8%8D%E0%B8%B2%E0%B8%9B%E0%B8%A3%E0%B8%B0%E0%B8%94%E0%B8%B4%E0%B8%A9%E0%B8%90%E0%B9%8C+OR+%E0%B8%8A%E0%B8%B4%E0%B8%9B+OR+NVIDIA+OR+%E0%B9%80%E0%B8%97%E0%B8%84%E0%B9%82%E0%B8%99%E0%B9%82%E0%B8%A5%E0%B8%A2%E0%B8%B5&hl=th&gl=TH&ceid=TH:th",
    },
    {
      name: "ข่าวเทคโลก (ภาษาไทย)",
      url: "https://news.google.com/rss/headlines/section/topic/TECHNOLOGY?hl=th&gl=TH&ceid=TH:th",
    },
  ],
  education_learning: [
    {
      name: "ข่าวการศึกษาและการเรียนรู้",
      url: "https://news.google.com/rss/search?q=%E0%B8%81%E0%B8%B2%E0%B8%A3%E0%B8%A8%E0%B8%B6%E0%B8%81%E0%B8%A9%E0%B8%B2+OR+%E0%B8%81%E0%B8%B2%E0%B8%A3%E0%B9%80%E0%B8%A3%E0%B8%B5%E0%B8%A2%E0%B8%99%E0%B8%A3%E0%B8%B9%E0%B9%89+OR+%E0%B9%82%E0%B8%A3%E0%B8%87%E0%B9%80%E0%B8%A3%E0%B8%B5%E0%B8%A2%E0%B8%99+OR+%E0%B8%A1%E0%B8%AB%E0%B8%B2%E0%B8%A7%E0%B8%B4%E0%B8%97%E0%B8%A2%E0%B8%B2%E0%B8%A5%E0%B8%B1%E0%B8%A2+OR+%E0%B8%81%E0%B8%AA%E0%B8%A8&hl=th&gl=TH&ceid=TH:th",
    },
    { name: "ประชาไท (การศึกษา/เยาวชน)", url: "https://prachatai.com/rss.xml" },
  ],
  thai_politics: [
    { name: "BBC News ไทย", url: "https://feeds.bbci.co.uk/thai/rss.xml" },
    { name: "ประชาไท (Prachatai)", url: "https://prachatai.com/rss.xml" },
    {
      name: "ข่าวการเมืองไทย",
      url: "https://news.google.com/rss/search?q=%E0%B8%81%E0%B8%B2%E0%B8%A3%E0%B9%80%E0%B8%A1%E0%B8%B7%E0%B8%AD%E0%B8%87%E0%B9%84%E0%B8%97%E0%B8%A2+OR+%E0%B8%AA%E0%B8%A0%E0%B8%B2%E0%B8%9C%E0%B8%B9%E0%B9%89%E0%B9%81%E0%B8%97%E0%B8%99+OR+%E0%B8%99%E0%B9%82%E0%B8%A2%E0%B8%9A%E0%B8%B2%E0%B8%A2%E0%B8%A3%E0%B8%B1%E0%B8%90%E0%B8%9A%E0%B8%B2%E0%B8%A5&hl=th&gl=TH&ceid=TH:th",
    },
  ],
  social_movement: [
    { name: "ประชาไท (สิทธิมนุษยชน/สังคม)", url: "https://prachatai.com/rss.xml" },
    { name: "BBC News ไทย", url: "https://feeds.bbci.co.uk/thai/rss.xml" },
    {
      name: "ข่าวสังคมและสิทธิมนุษยชน",
      url: "https://news.google.com/rss/search?q=%E0%B8%A0%E0%B8%B2%E0%B8%84%E0%B8%9B%E0%B8%A3%E0%B8%B0%E0%B8%8A%E0%B8%B2%E0%B8%AA%E0%B8%B1%E0%B8%87%E0%B8%84%E0%B8%A1+OR+%E0%B8%AA%E0%B8%B4%E0%B8%97%E0%B8%98%E0%B8%B4%E0%B8%A1%E0%B8%99%E0%B8%B8%E0%B8%A9%E0%B8%A2%E0%B8%8A%E0%B8%99+OR+%E0%B9%81%E0%B8%A3%E0%B8%87%E0%B8%87%E0%B8%B2%E0%B8%99+OR+%E0%B8%AA%E0%B8%A7%E0%B8%B1%E0%B8%AA%E0%B8%94%E0%B8%B4%E0%B8%81%E0%B8%B2%E0%B8%A3&hl=th&gl=TH&ceid=TH:th",
    },
  ],
  world_news: [
    {
      name: "ข่าวต่างประเทศ (สำนักข่าวไทย)",
      url: "https://news.google.com/rss/headlines/section/topic/WORLD?hl=th&gl=TH&ceid=TH:th",
    },
    {
      name: "ข่าวสถานการณ์โลก",
      url: "https://news.google.com/rss/search?q=%E0%B8%82%E0%B9%88%E0%B8%B2%E0%B8%A7%E0%B8%95%E0%B9%88%E0%B8%B2%E0%B8%87%E0%B8%9B%E0%B8%A3%E0%B8%B0%E0%B9%80%E0%B8%97%E0%B8%A8+OR+%E0%B8%AA%E0%B8%AB%E0%B8%A3%E0%B8%B1%E0%B8%90+OR+%E0%B8%A2%E0%B8%B8%E0%B9%82%E0%B8%A3%E0%B8%9B+OR+%E0%B8%95%E0%B8%B0%E0%B8%A7%E0%B8%B1%E0%B8%99%E0%B8%AD%E0%B8%AD%E0%B8%81%E0%B8%81%E0%B8%A5%E0%B8%B2%E0%B8%87&hl=th&gl=TH&ceid=TH:th",
    },
  ],
};

function decodeEntities(str = "") {
  return str
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#039;|&apos;/gi, "'")
    .replace(/&nbsp;|&#160;/gi, " ");
}

function cleanXmlText(str = "", maxLen = 750) {
  let s = String(str).replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1");
  s = decodeEntities(decodeEntities(s));
  s = s.replace(/<[^>]+>/g, " ");
  return s.replace(/\s+/g, " ").trim().slice(0, maxLen);
}

function escapeHtml(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function parseRssItems(xml, sourceName, maxItems = 6) {
  const items = [];
  const itemRegex = /<item[\s>]([\s\S]*?)<\/item>/gi;
  let match;
  while ((match = itemRegex.exec(xml)) !== null && items.length < maxItems) {
    const block = match[1];
    const titleMatch = block.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const linkMatch = block.match(/<link[^>]*>([\s\S]*?)<\/link>/i);
    const descMatch = block.match(/<description[^>]*>([\s\S]*?)<\/description>/i);
    const contentMatch = block.match(/<content:encoded[^>]*>([\s\S]*?)<\/content:encoded>/i);
    const sourceTagMatch = block.match(/<source[^>]*>([\s\S]*?)<\/source>/i);

    let title = cleanXmlText(titleMatch ? titleMatch[1] : "", 220);
    const url = cleanXmlText(linkMatch ? linkMatch[1] : "", 500);
    const rawDesc = cleanXmlText(descMatch ? descMatch[1] : "", 800);
    const rawContent = cleanXmlText(contentMatch ? contentMatch[1] : "", 1000);
    let summary = rawContent.length > rawDesc.length ? rawContent : rawDesc;
    const publisher = cleanXmlText(sourceTagMatch ? sourceTagMatch[1] : "", 80);

    if (publisher && title.endsWith(` - ${publisher}`)) {
      title = title.slice(0, -(` - ${publisher}`.length)).trim();
    } else if (title.includes(" - ")) {
      const parts = title.split(" - ");
      if (parts.length > 1 && parts[parts.length - 1].length < 35) {
        title = parts.slice(0, -1).join(" - ").trim();
      }
    }

    if (url.includes("news.google.com")) {
      summary = "";
    }

    const displaySource = publisher ? `${publisher} (${sourceName})` : sourceName;

    if (title && url.startsWith("http")) {
      items.push({ source_name: displaySource, title, summary, url });
    }
  }
  return items;
}

async function enrichArticleSummary(item) {
  if (!item || !item.url || item.summary.length >= 120) return item;
  if (item.url.includes("news.google.com")) return item;
  try {
    const res = await fetch(item.url, {
      headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)" },
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) return item;
    const html = await res.text();
    const ogDesc =
      (html.match(/<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)["']/i) ||
        html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i) ||
        [])[1] || "";
    const paragraphs = Array.from(html.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi))
      .map((m) => cleanXmlText(m[1], 350))
      .filter((p) => p.length > 45 && !p.includes("คุกกี้") && !p.includes("All rights reserved"))
      .slice(0, 3)
      .join(" ");
    const combined = cleanXmlText(`${ogDesc} ${paragraphs}`, 900);
    if (combined.length > item.summary.length) {
      item.summary = combined;
    }
  } catch {
    // ignore fetch timeout on individual article
  }
  return item;
}

async function fetchAllNews(history) {
  console.log("📡 กำลังดึงข่าวจริงล่าสุดจาก RSS และสกัดเนื้อหาข่าวเชิงลึก (5W1H)...");
  const usedUrls = new Set(history.used_urls || []);
  const usedTitles = new Set(history.used_titles || []);

  const result = {
    finance_economy: [],
    tech_ai: [],
    education_learning: [],
    thai_politics: [],
    social_movement: [],
    world_news: [],
  };

  for (const [category, feeds] of Object.entries(RSS_FEEDS)) {
    const seen = new Set();
    const freshItems = [];
    const allItems = [];

    for (const feed of feeds) {
      try {
        const res = await fetch(feed.url, {
          headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)" },
          signal: AbortSignal.timeout(10000),
        });
        if (!res.ok) continue;
        const xml = await res.text();
        for (const item of parseRssItems(xml, feed.name, 6)) {
          if (seen.has(item.url)) continue;
          seen.add(item.url);
          allItems.push(item);
          if (!usedUrls.has(item.url) && !usedTitles.has(item.title)) {
            freshItems.push(item);
          }
        }
      } catch (err) {
        console.warn(`  [WARN] ดึง RSS ${feed.name} ไม่สำเร็จ: ${err.message}`);
      }
    }

    const chosen = (freshItems.length >= 2 ? freshItems : allItems).slice(0, 5);
    await Promise.all(chosen.slice(0, 3).map((it) => enrichArticleSummary(it)));
    // จัดลำดับข่าวที่มีเนื้อหาละเอียด (summary ยาว) ขึ้นก่อนเพื่อให้สรุป 5W1H ได้ครบถ้วน
    chosen.sort((a, b) => (b.summary?.length || 0) - (a.summary?.length || 0));
    result[category] = chosen;
    console.log(
      `  - หมวด ${category}: ข่าวใหม่ไม่ซ้ำ ${freshItems.length} ข่าว (คัดเลือก ${chosen.length} ข่าวพร้อมสกัดเนื้อหา)`
    );
  }
  return result;
}

function formatCleanSummary(item, defaultText) {
  if (!item || !item.title) return defaultText;
  const rawSummary = (item.summary || "").trim();
  if (rawSummary.length > item.title.length + 15 && !rawSummary.startsWith(item.title)) {
    return rawSummary;
  }
  return `${item.title} — ${defaultText}`;
}

function buildFallbackFromRealNews(newsByCategory, edition, rotatedTheories) {
  const isMorning = edition === "morning";
  const greeting_message = isMorning
    ? "☀️ สวัสดีตอนเช้าครับ! มาอัปเดต 5 ข่าวเด่น (การเงิน/หุ้น/ทอง/น้ำมัน, การศึกษา, การเมืองไทย, สังคม และข่าวโลก) พร้อมกระดานราคาตลาดสดประจำเช้านี้ครับ กดเปิดดูกราฟและเครื่องคิดเลขความเสี่ยงได้จากปุ่มด้านล่างเลย!"
    : "🌇 สวัสดีตอนเย็นครับ! ก่อนพักผ่อนลองมาเช็กราคาปิดตลาดหุ้น ทองคำ น้ำมัน พร้อมทบทวน 5 ประเด็นสำคัญของวันผ่านแว่นเศรษฐศาสตร์ สังคมวิทยา และทฤษฎีการเรียนรู้ไปด้วยกันนะครับ!";

  const usedUrls = new Set();
  const pickUnique = (list) => {
    for (const item of list || []) {
      if (item.url && !usedUrls.has(item.url)) {
        usedUrls.add(item.url);
        return item;
      }
    }
    return (list && list[0]) || {};
  };

  const fe = pickUnique(newsByCategory.finance_economy);
  const ta = pickUnique(newsByCategory.tech_ai);
  const ed = pickUnique(newsByCategory.education_learning);
  const tp = pickUnique(newsByCategory.thai_politics);
  const sm = pickUnique(newsByCategory.social_movement);
  const wn = pickUnique(newsByCategory.world_news);

  return {
    greeting_message,
    english_vocab: [
      {
        word: "stimulus",
        phonetic: "/ˈstɪmjələs/",
        pos: "n.",
        thai: "มาตรการกระตุ้นเศรษฐกิจ",
        meaning_th: "นโยบายหรือเงินอัดฉีดจากภาครัฐ/ธนาคารกลางเพื่อทำให้เศรษฐกิจหรือตลาดหุ้นคึกคักขึ้น",
        example_en: "Investors rallied on hopes of a new fiscal stimulus package.",
        example_th: "นักลงทุนเข้าซื้อหุ้นคึกคักจากความหวังเรื่องมาตรการกระตุ้นเศรษฐกิจรอบใหม่",
        news_topic: "การเงิน & เศรษฐกิจ",
      },
      {
        word: "volatility",
        phonetic: "/ˌvɒləˈtɪləti/",
        pos: "n.",
        thai: "ความผันผวน (ของราคา)",
        meaning_th: "ระดับการเหวี่ยงขึ้น–ลงอย่างรวดเร็วของราคาหุ้น ทองคำ น้ำมัน หรือค่าเงิน",
        example_en: "Beginners should manage position size during high market volatility.",
        example_th: "มือใหม่ควรคุมขนาดไม้ลงทุนให้ดีในช่วงที่ตลาดมีความผันผวนสูง",
        news_topic: "ตลาดหุ้น & การลงทุน",
      },
      {
        word: "equity",
        phonetic: "/ˈekwəti/",
        pos: "n.",
        thai: "ความเสมอภาค / หุ้นทุน",
        meaning_th: "ในข่าวการศึกษาหมายถึงความเท่าเทียมเป็นธรรม ส่วนในข่าวการเงินหมายถึงหุ้นหรือส่วนของผู้ถือหุ้น",
        example_en: "Educational equity gives every student a fair chance to succeed.",
        example_th: "ความเสมอภาคทางการศึกษาเปิดโอกาสให้นักเรียนทุกคนประสบความสำเร็จได้อย่างเป็นธรรม",
        news_topic: "การศึกษา & การเงิน",
      },
    ],
    cards: [
      {
        category_key: "finance_economy",
        category_label: "การเงิน เศรษฐกิจ & การลงทุน",
        headline:
          fe.title ||
          "จับตาความเคลื่อนไหวตลาดหุ้น ทองคำ และน้ำมัน ท่ามกลางทิศทางดอกเบี้ยโลก",
        what_happened: formatCleanSummary(
          fe,
          "สรุปภาพรวมการเคลื่อนไหวของสินทรัพย์หลักและทิศทางเศรษฐกิจที่ส่งผลต่อการตัดสินใจลงทุนของนักลงทุนมือใหม่ในสัปดาห์นี้"
        ),
        social_theory_name:
          "เศรษฐศาสตร์พฤติกรรมและอคติทางความคิด (Behavioral Economics - Daniel Kahneman)",
        social_theory_analysis:
          "ราคาสินทรัพย์ระยะสั้นมักถูกขับเคลื่อนด้วยอารมณ์ 'กลัวตกรถ (FOMO)' และ 'กลัวขาดทุน (Loss Aversion)' มากกว่ามูลค่าพื้นฐาน นักลงทุนที่เข้าใจโครงสร้างเศรษฐกิจและจิตวิทยาฝูงชนจะรักษาสติและบริหารความเสี่ยงได้ดีกว่าครับ",
        learning_theory_name: rotatedTheories[4] ? rotatedTheories[4].title : rotatedTheories[0].title,
        learning_theory_reflection: rotatedTheories[4] ? rotatedTheories[4].core_idea : rotatedTheories[0].core_idea,
        direct_instruction_steps:
          "1) แยกข่าวชั่วคราวออกจากปัจจัยพื้นฐาน | 2) ดูความสัมพันธ์ดอกเบี้ย-ทอง-หุ้น-น้ำมัน | 3) วางแผนขนาดไม้และจุดตัดขาดทุนก่อนซื้อเสมอ",
        reflection_question:
          "ก่อนตัดสินใจซื้อหุ้นตัวแรก คุณมีเกณฑ์ชัดเจนหรือยังว่าจะยอมขาดทุนได้สูงสุดกี่เปอร์เซ็นต์ต่อหนึ่งไม้?",
        source_name: fe.source_name || "ข่าวธุรกิจและการลงทุน",
        source_url: fe.url || "https://www.set.or.th",
      },
      {
        category_key: "tech_ai",
        category_label: "เทคโนโลยี & AI",
        headline:
          ta.title ||
          "การแข่งขันด้าน AI และชิประดับโลกเร่งเปลี่ยนโฉมอาชีพและหุ้นเทคโนโลยี",
        what_happened: formatCleanSummary(
          ta,
          "ความเคลื่อนไหวสำคัญในอุตสาหกรรมปัญญาประดิษฐ์และเทคโนโลยีที่ส่งผลโดยตรงต่อหุ้นเทค ทักษะการทำงานในอนาคต และการปรับตัวของภาคการศึกษา"
        ),
        social_theory_name: "การทำลายล้างอย่างสร้างสรรค์ (Creative Destruction - Joseph Schumpeter)",
        social_theory_analysis:
          "เทคโนโลยีใหม่อย่าง AI ไม่ได้เพียงทำให้การทำงานเร็วขึ้น แต่กำลังรื้อโครงสร้างธุรกิจและอาชีพเดิม พร้อมเปิดตลาดใหม่ให้กับคนที่ปรับตัวและใช้เครื่องมือเป็น",
        learning_theory_name: rotatedTheories[5] ? rotatedTheories[5].title : rotatedTheories[0].title,
        learning_theory_reflection: rotatedTheories[5] ? rotatedTheories[5].core_idea : rotatedTheories[0].core_idea,
        direct_instruction_steps:
          "1) ใช้ AI เป็นผู้ช่วยคิด ไม่ใช่แค่คัดลอกคำตอบ | 2) สังเกตว่าข่าวเทคนี้กระทบอุตสาหกรรมไหน | 3) ฝึกทักษะที่ AI ทำแทนไม่ได้ เช่น การตั้งคำถามและวิจารณญาณ",
        reflection_question:
          "หาก AI ทำงานซ้ำๆ แทนเราได้มากขึ้น ทักษะ 1 อย่างที่คุณอยากเร่งพัฒนาให้เด่นกว่า AI ในปีนี้คืออะไรครับ?",
        source_name: ta.source_name || "ข่าวเทคโนโลยี & AI",
        source_url: ta.url || "https://news.google.com",
      },
      {
        category_key: "education_learning",
        category_label: "การศึกษาและการเรียนรู้",
        headline:
          ed.title ||
          "โจทย์ใหญ่การศึกษาไทยยุคเปลี่ยนผ่าน: เมื่อห้องเรียนต้องก้าวให้ทันโลกและความเหลื่อมล้ำ",
        what_happened: formatCleanSummary(
          ed,
          "สะท้อนโจทย์สำคัญของการจัดสรรทรัพยากรการเรียนรู้ การสนับสนุนโอกาสทางการศึกษา และการสร้างพื้นที่การเรียนรู้ที่ปลอดภัยและเท่าเทียมสำหรับผู้เรียนทุกคน"
        ),
        social_theory_name:
          "ทฤษฎีทุนทางวัฒนธรรมและการผลิตซ้ำทางสังคม (Cultural Capital - Pierre Bourdieu)",
        social_theory_analysis:
          "ในมุมมองของ Bourdieu โรงเรียนไม่ได้เป็นพื้นที่ที่เป็นกลางเสมอไป แต่เด็กแต่ละคนก้าวเข้าสู่ห้องเรียนด้วย 'ต้นทุนชีวิตและทุนทางวัฒนธรรม' ที่ไม่เท่ากัน หากระบบการศึกษาวัดผลด้วยไม้บรรทัดเดียวโดยไม่โอบรับความหลากหลาย ก็อาจกลายเป็นกลไกที่ผลิตซ้ำความเหลื่อมล้ำเดิมโดยไม่รู้ตัวครับ",
        learning_theory_name: rotatedTheories[0].title,
        learning_theory_reflection: rotatedTheories[0].core_idea,
        direct_instruction_steps:
          "1) แนวคิดหลัก: ชี้เป้าชัดเจนไม่ปล่อยให้ผู้เรียนลองผิดลองถูกอย่างไร้ทิศทาง | 2) ตัวอย่างในข่าว: การจัดโครงสร้างสื่อและสภาพแวดล้อมที่ช่วยลดภาระสมอง | 3) นำไปใช้จริง: เริ่มจากสอนพื้นฐานให้แม่นยำก่อนให้โจทย์ซับซ้อน",
        reflection_question:
          "ถ้าออกแบบ 'วิชาชีวิต' เพิ่มในโรงเรียนหรือมหาวิทยาลัยได้ 1 วิชา ที่ไม่ต้องสอบแข่งขันแต่ช่วยให้เข้าใจตัวเองและสังคมมากขึ้น คุณอยากให้มีวิชาอะไรที่สุดครับ?",
        source_name: ed.source_name || "ข่าวการศึกษาและการเรียนรู้",
        source_url: ed.url || "https://www.thaipbs.or.th/news/social",
      },
      {
        category_key: "thai_politics",
        category_label: "การเมืองไทย",
        headline: tp.title || "พลวัตการเมืองไทยกับการต่อรองพื้นที่ทางนโยบายของประชาชน",
        what_happened: formatCleanSummary(
          tp,
          "ประเด็นทางการเมืองและนโยบายสาธารณะที่กำลังเป็นที่จับตา สะท้อนการตรวจสอบถ่วงดุลและการต่อรองระหว่างกลไกรัฐกับความคาดหวังของประชาชนในสังคม"
        ),
        social_theory_name: "ทฤษฎีอำนาจนำทางวัฒนธรรม (Cultural Hegemony - Antonio Gramsci)",
        social_theory_analysis:
          "การเมืองไม่ใช่แค่เรื่องการโหวตในสภา แต่คือพื้นที่ช่วงชิง 'ความหมาย' ว่าอะไรคือเรื่องเร่งด่วนของสังคม เมื่อฝ่ายการเมืองและภาคประชาชนพยายามนิยามผลประโยชน์สาธารณะใหม่ จึงเกิดการต่อรองทางโครงสร้างอำนาจที่เราเห็นในข่าวนี้ครับ",
        learning_theory_name: rotatedTheories[1].title,
        learning_theory_reflection: rotatedTheories[1].core_idea,
        direct_instruction_steps:
          "1) แนวคิดหลัก: มนุษย์ปรับโครงสร้างความรู้ (Schema) จากประสบการณ์ | 2) ตัวอย่างในข่าว: การเห็นผลกระทบของนโยบายใกล้ตัวทำให้เข้าใจโครงสร้างรัฐ | 3) นำไปใช้จริง: เชื่อมโยงข่าวรายวันเข้ากับความรู้เดิมเพื่อมองเห็นภาพใหญ่",
        reflection_question:
          "คุณคิดว่านโยบายหรือกติกาเรื่องไหนในชีวิตประจำวัน ที่เสียงของคนธรรมดาอย่างเราควรมีส่วนร่วมออกแบบมากกว่านี้?",
        source_name: tp.source_name || "BBC News ไทย",
        source_url: tp.url || "https://www.thaipbs.or.th/news/politics",
      },
      {
        category_key: "social_movement",
        category_label: "การเคลื่อนไหวทางสังคม",
        headline: sm.title || "เสียงสะท้อนของคนทำงานและภาคประชาสังคมต่อความมั่นคงในชีวิต",
        what_happened: formatCleanSummary(
          sm,
          "เครือข่ายภาคประชาสังคมและประชาชนออกมาส่งเสียงสะท้อนถึงผลกระทบด้านสิทธิ สวัสดิการ และคุณภาพชีวิต เพื่อเรียกร้องให้เกิดการทบทวนมาตรการคุ้มครองอย่างเป็นธรรม"
        ),
        social_theory_name: "ชนชั้นแรงงานยุคความไม่มั่นคง (The Precariat - Guy Standing)",
        social_theory_analysis:
          "ภายใต้ระบบเศรษฐกิจสมัยใหม่ที่เน้นความยืดหยุ่น คนจำนวนมากกลับต้องแบกรับความเสี่ยงไว้เองโดยไร้ตาข่ายรองรับทางสังคม การรวมตัวกันส่งเสียงจึงเป็นกลไกสำคัญของการขยับเพดานความเป็นธรรมในสังคม",
        learning_theory_name: rotatedTheories[2].title,
        learning_theory_reflection: rotatedTheories[2].core_idea,
        direct_instruction_steps:
          "1) แนวคิดหลัก: การเรียนรู้เกิดจากปฏิสัมพันธ์ทางสังคมและการชี้แนะ (Scaffolding) | 2) ตัวอย่างในข่าว: เครือข่ายประชาชนช่วยกันแลกเปลี่ยนความรู้และพยุงกัน | 3) นำไปใช้จริง: สร้างพื้นที่แลกเปลี่ยนเรียนรู้ร่วมกับคนรอบข้าง",
        reflection_question:
          "เวลาเห็นคนกลุ่มเล็กๆ ออกมาเรียกร้องสิทธิ์ในเรื่องที่อาจยังไม่กระทบเราโดยตรง เราได้เรียนรู้อะไรเกี่ยวกับ 'ความเปราะบางร่วมกัน' ของคนในสังคมบ้าง?",
        source_name: sm.source_name || "ประชาไท (Prachatai)",
        source_url: sm.url || "https://prachatai.com",
      },
      {
        category_key: "world_news",
        category_label: "ข่าวสำคัญของโลก",
        headline: wn.title || "ความตึงเครียดระดับโลกกับการปรับตัวของพลเมืองยุคเปลี่ยนผ่าน",
        what_happened: formatCleanSummary(
          wn,
          "สถานการณ์สำคัญในต่างประเทศที่ส่งผลกระทบต่อเนื่องถึงความมั่นคง เศรษฐกิจ ห่วงโซ่อุปทาน และวิถีชีวิตของผู้คนในหลายภูมิภาคทั่วโลกรวมถึงประเทศไทย"
        ),
        social_theory_name: "ทฤษฎีสังคมเสี่ยงภัย (Risk Society - Ulrich Beck)",
        social_theory_analysis:
          "ในโลกยุคโลกาภิวัตน์ ความเสี่ยงจากความขัดแย้ง เศรษฐกิจ หรือสภาพภูมิอากาศไม่ได้จำกัดอยู่แค่ในพรมแดนของประเทศใดประเทศหนึ่งอีกต่อไป แต่กระจายตัวข้ามพรมแดนและส่งผลถึงชีวิตประจำวันของทุกคนอย่างหลีกเลี่ยงไม่ได้",
        learning_theory_name: rotatedTheories[3].title,
        learning_theory_reflection: rotatedTheories[3].core_idea,
        direct_instruction_steps:
          "1) แนวคิดหลัก: เริ่มจากสิ่งที่เป็นรูปธรรมใกล้ตัว (Concrete) สู่หลักการนามธรรม (Abstract) | 2) ตัวอย่างในข่าว: ราคาสินค้าและพลังงานในบ้านเราเชื่อมโยงกับภูมิรัฐศาสตร์โลก | 3) นำไปใช้จริง: ฝึกมองความเชื่อมโยงจากเรื่องใกล้ตัวสู่นโยบายระดับโลก",
        reflection_question:
          "จากเหตุการณ์โลกวันนี้ คุณคิดว่าทักษะหรือภูมิคุ้มกันทางความคิดเรื่องไหนที่จำเป็นที่สุดสำหรับการอยู่อย่างมีความหวังในยุคที่โลกผันผวน?",
        source_name: wn.source_name || "ข่าวต่างประเทศ",
        source_url: wn.url || "https://www.thaipbs.or.th/news/foreign",
      },
    ],
  };
}

async function analyzeWithGeminiOrFallback(newsByCategory, edition, rotatedTheories, marketSnapshot) {
  const apiKey = (process.env.GEMINI_API_KEY || "").trim();
  if (!apiKey || apiKey === "your_gemini_api_key_here") {
    console.log("ℹ️ ยังไม่ได้ตั้งค่า GEMINI_API_KEY -> สร้างบทวิเคราะห์ตัวอย่างจากข่าวจริงล่าสุด");
    return buildFallbackFromRealNews(newsByCategory, edition, rotatedTheories);
  }

  console.log("🧠 กำลังวิเคราะห์ข่าวด้วย Gemini API พร้อมหมุนเวียนทฤษฎีการเรียนรู้ไม่ให้ซ้ำรอบก่อน...");
  const editionLabel =
    edition === "morning" ? "รอบเช้า (07:30 น.)" : "รอบเย็น (18:30 น.)";

  const marketSummaryText = ((marketSnapshot && marketSnapshot.quotes) || [])
    .filter((q) => q.price !== null)
    .map((q) => `${q.name}: ${q.price} (${(q.changePct ?? 0) >= 0 ? "+" : ""}${(q.changePct ?? 0).toFixed(2)}%)`)
    .join(" | ");

  const assignedTheoriesText = rotatedTheories
    .map((t, idx) => `การ์ดใบที่ ${idx + 1}: ต้องใช้ทฤษฎีการเรียนรู้ "${t.title}" (${t.core_idea})`)
    .join("\n");

  const prompt = `คุณคือ "บรรณาธิการข่าวรางวัลพูลิตเซอร์ (Pulitzer Explanatory Journalism) ร่วมกับนักวิเคราะห์เศรษฐกิจ-เทคโนโลยี และนักสังคมวิทยา-นักการศึกษาเชิงวิพากษ์" ที่เชี่ยวชาญการเขียนแบบ Smart Brevity (สั้น กระชับ คมชัด ครบทุกประเด็น 5W1H อ่านจบเข้าใจเรื่องทั้งหมดทันทีโดยไม่ต้องเปิดลิงก์ข่าวต้นฉบับ)
ขณะนี้คือการส่งข่าว ${editionLabel} กรุณาคัดเลือกข่าวเด่นหมวดละ 1 ข่าว รวม 6 ข่าวที่ไม่ซ้ำกันเลย (เรียงตามลำดับ: finance_economy, tech_ai, education_learning, thai_politics, social_movement, world_news) จากข้อมูล RSS จริงด้านล่างนี้

ข้อมูลราคาตลาดสดจริง ณ ปัจจุบัน (ใช้เป็นข้อมูลอ้างอิงเพื่อไม่ให้ตัวเลขคลาดเคลื่อนในหมวด finance_economy และ tech_ai):
${marketSummaryText || "ไม่มีข้อมูลราคาตลาดสด"}

ข้อบังคับการหมุนเวียนทฤษฎีการเรียนรู้ประจำรอบนี้ (เพื่อไม่ให้ซ้ำกับรอบก่อนหน้า):
${assignedTheoriesText}

กฎเหล็กของการเขียนระดับนักข่าวมืออาชีพ (ห้ามละเมิดเด็ดขาด):
1. ห้ามลอกพาดหัวข่าวมาซ้ำในฟิลด์ what_happened เด็ดขาด!
2. พาดหัวข่าว (headline) ต้องเป็น Active Headline สั้นกระชับ (ไม่เกิน 85 ตัวอักษร) มี "ใคร + ทำอะไร + ผลลัพธ์สำคัญ" อ่านรวดเดียวจบ ไม่ตัดคำค้างคา
3. เนื้อข่าวสรุป (what_happened) ต้องใช้เทคนิค "พีระมิดหัวกลับ (Inverted Pyramid) + 5W1H + Smart Brevity" ความยาวประมาณ 240-360 ตัวอักษร แบ่งจังหวะให้อ่านง่าย ครบ 3 มิติในย่อหน้าเดียว:
   - • [เกิดอะไรขึ้น]: ระบุ ใคร ทำอะไร ที่ไหน อย่างไร (ใส่ตัวเลข/หน่วยงาน/ข้อเท็จจริงสำคัญให้เห็นภาพทันที)
   - • [ต้นสายปลายเหตุ]: ทำไมเรื่องนี้ถึงเกิดขึ้น หรือมีบริบทที่มาอย่างไร
   - • [ทำไมเรื่องนี้สำคัญ]: ส่งผลกระทบต่อประชาชน นักลงทุนมือใหม่ ผู้เรียน หรือโครงสร้างสังคมอย่างไร

ในแต่ละการ์ดต้องมีฟิลด์ครบดังนี้:
- category_key: "finance_economy" | "tech_ai" | "education_learning" | "thai_politics" | "social_movement" | "world_news"
- category_label: "การเงิน เศรษฐกิจ & การลงทุน" | "เทคโนโลยี & AI" | "การศึกษาและการเรียนรู้" | "การเมืองไทย" | "การเคลื่อนไหวทางสังคม" | "ข่าวสำคัญของโลก"
- headline: พาดหัวข่าวแบบมืออาชีพ กระชับ คมชัด ครบใจความ (ไม่เกิน 85 ตัวอักษร)
- what_happened: สรุปข้อเท็จจริงครบ 5W1H แบบพีระมิดหัวกลับ 3 มิติ (• เกิดอะไรขึ้น • ต้นสายปลายเหตุ • ทำไมเรื่องนี้สำคัญ) ภาษาไทยล้วน อ่านเข้าใจทันทีแม้ไม่ได้ตามข่าวมาก่อน
- social_theory_name: ชื่อทฤษฎีเศรษฐศาสตร์/จิตวิทยาการลงทุน (สำหรับหมวด finance_economy) หรือทฤษฎีสังคมวิทยา/รัฐศาสตร์ (สำหรับหมวดอื่น)
- social_theory_analysis: วิเคราะห์เชื่อมโยงข้อเท็จจริงในข่าวเข้ากับกลไกตลาด/ผลกระทบต่อนักลงทุน หรือโครงสร้างอำนาจ/พลวัตสังคมอย่างตรงจุด กระชับ เป็นระบบ เข้าใจง่าย
- learning_theory_name: ชื่อทฤษฎีการเรียนรู้ตามที่กำหนดให้ในการ์ดใบนั้นๆ
- learning_theory_reflection: อธิบายเชื่อมโยงเหตุการณ์ในข่าวเข้ากับแก่นทฤษฎีการเรียนรู้ที่ได้รับมอบหมายตามโครงสร้าง 4 คะแนนเต็ม (ระบุคำสำคัญของทฤษฎี + ผูกกับพฤติกรรม/ปรากฏการณ์ในข่าวอย่างเป็นรูปธรรม)
- direct_instruction_steps: สรุปแก่นการนำไปใช้แบบ Direct Instruction 3 ขั้นตอนสั้นๆ (1) แก่นทฤษฎีคืออะไร | 2) เห็นจากข่าวนี้ตรงไหน | 3) เอาไปปรับใช้ในชีวิต/การลงทุน/การเรียนอย่างไร) ความยาวไม่เกิน 250 ตัวอักษร
- reflection_question: คำถามชวนคิดท้ายข่าว 1 ข้อที่คมคาย เพื่อกระตุ้น Reflection, Articulation และยกระดับความสนใจจาก Situational interest ไปสู่ Individual interest
- source_name: ชื่อสำนักข่าวอ้างอิง
- source_url: ลิงก์ข่าวต้นฉบับจริงจากฟิลด์ url ของข่าวนั้นๆ โดยตรง ห้ามแต่ง URL เอง

ตอบกลับเป็น JSON Object ที่มีโครงสร้างดังนี้เท่านั้น:
{
  "greeting_message": "...",
  "english_vocab": [
    {
      "word": "คำศัพท์ภาษาอังกฤษตัวพิมพ์เล็ก 1 คำหรือวลีสั้นๆ ที่พบบ่อยในข่าววันนี้",
      "phonetic": "/คำอ่าน IPA/",
      "pos": "n. | v. | adj.",
      "thai": "คำแปลภาษาไทยสั้นกระชับ",
      "meaning_th": "คำอธิบายความหมายในบริบทข่าวให้จำง่าย 1 ประโยค",
      "example_en": "ประโยคตัวอย่างข่าวภาษาอังกฤษที่เป็นธรรมชาติ 1 ประโยค",
      "example_th": "คำแปลประโยคตัวอย่างภาษาไทย",
      "news_topic": "หมวดข่าวที่เกี่ยวข้อง"
    }
  ],
  "cards": [ ... ]
}
ข้อบังคับ: ต้องมีคำศัพท์ใน english_vocab ครบ 3 คำที่แตกต่างกันและมีประโยชน์จริงต่อการอ่านข่าวการเงิน/สังคม/โลก:
${JSON.stringify(newsByCategory, null, 2)}`;

  const modelsToTry = [
    "gemini-3-flash-preview",
    "gemma-4-31b-it",
    "gemma-4-26b-a4b-it",
    "gemini-3.8-flash",
    "gemini-3.7-flash",
    "gemini-3.6-flash",
    "gemini-3.5-flash",
    "gemini-flash-latest",
  ];

  for (const modelName of modelsToTry) {
    try {
      const isGemma = modelName.startsWith("gemma-");
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${apiKey}`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: isGemma
            ? { temperature: 0.5 }
            : { responseMimeType: "application/json", temperature: 0.5 },
        }),
      });
      if (!res.ok) {
        console.warn(`  [WARN] โมเดล ${modelName} ตอบกลับ ${res.status} -> ลองโมเดลถัดไป...`);
        continue;
      }
      const data = await res.json();
      const parts = data?.candidates?.[0]?.content?.parts || [];
      const nonThoughtText = parts
        .filter((p) => !p.thought && typeof p.text === "string")
        .map((p) => p.text)
        .join("\n");
      const rawText = nonThoughtText || parts.map((p) => p.text || "").join("\n");
      if (rawText) {
        const startIdx = rawText.indexOf("{");
        const endIdx = rawText.lastIndexOf("}");
        if (startIdx >= 0 && endIdx > startIdx) {
          const jsonCandidate = rawText.slice(startIdx, endIdx + 1);
          const parsed = JSON.parse(jsonCandidate);
          if (parsed && Array.isArray(parsed.cards) && parsed.cards.length > 0) {
            console.log(`  ✅ วิเคราะห์และเรียบเรียงข่าวแบบมืออาชีพสำเร็จด้วยโมเดล ${modelName}`);
            return parsed;
          }
        }
      }
    } catch (err) {
      console.warn(`  [WARN] โมเดล ${modelName} ขัดข้อง: ${err.message}`);
    }
  }

  console.warn("[WARN] ทุกโมเดลติดภาระงานหนักชั่วคราว -> ใช้โหมด Fallback");
  return buildFallbackFromRealNews(newsByCategory, edition, rotatedTheories);
}

// ============================================================================
// 3. สร้างการ์ด LINE Flex Carousel พร้อมปุ่ม Direct Instruction & คลังความรู้
// ============================================================================
const THEMES = {
  finance_economy: {
    header_bg: "#064E3B",
    badge_bg: "#D1FAE5",
    badge_text: "#065F46",
    accent: "#059669",
    icon: "💰",
  },
  tech_ai: {
    header_bg: "#0E7490",
    badge_bg: "#CFFAFE",
    badge_text: "#155E75",
    accent: "#0891B2",
    icon: "🤖",
  },
  education_learning: {
    header_bg: "#4C1D95",
    badge_bg: "#EDE9FE",
    badge_text: "#5B21B6",
    accent: "#7C3AED",
    icon: "📚",
  },
  thai_politics: {
    header_bg: "#1E3A8A",
    badge_bg: "#DBEAFE",
    badge_text: "#1E40AF",
    accent: "#2563EB",
    icon: "🏛️",
  },
  social_movement: {
    header_bg: "#0F766E",
    badge_bg: "#CCFBF1",
    badge_text: "#115E59",
    accent: "#0D9488",
    icon: "✊",
  },
  world_news: {
    header_bg: "#7C2D12",
    badge_bg: "#FFEDD5",
    badge_text: "#9A3412",
    accent: "#EA580C",
    icon: "🌍",
  },
};

function buildBubble(card, edition, cardId) {
  const theme = THEMES[card.category_key] || THEMES.thai_politics;
  const editionBadge = edition === "morning" ? "🌅 สรุปข่าวรอบเช้า" : "🌇 สรุปข่าวรอบเย็น";
  const safeUrl =
    card.source_url && card.source_url.startsWith("http")
      ? card.source_url
      : "https://www.thaipbs.or.th/news";
  const archiveLessonUrl = `${GITHUB_PAGES_BASE_URL}theories.html`;

  const directInstructionText = String(
    card.direct_instruction_steps ||
      "1) แนวคิดหลักชัดเจน | 2) เชื่อมโยงตัวอย่างจริงในข่าว | 3) นำไปสังเกตและปรับใช้ในชีวิตประจำวัน"
  ).slice(0, 280);

  return {
    type: "bubble",
    size: "mega",
    header: {
      type: "box",
      layout: "vertical",
      backgroundColor: theme.header_bg,
      paddingAll: "18px",
      spacing: "sm",
      contents: [
        {
          type: "box",
          layout: "horizontal",
          justifyContent: "space-between",
          alignItems: "center",
          contents: [
            {
              type: "box",
              layout: "vertical",
              backgroundColor: theme.badge_bg,
              cornerRadius: "20px",
              paddingStart: "10px",
              paddingEnd: "10px",
              paddingTop: "4px",
              paddingBottom: "4px",
              contents: [
                {
                  type: "text",
                  text: `${theme.icon} ${card.category_label}`,
                  color: theme.badge_text,
                  size: "xs",
                  weight: "bold",
                },
              ],
            },
            {
              type: "text",
              text: editionBadge,
              color: "#E2E8F0",
              size: "xxs",
              align: "end",
            },
          ],
        },
        {
          type: "text",
          text: String(card.headline || "").slice(0, 120),
          color: "#FFFFFF",
          size: "md",
          weight: "bold",
          wrap: true,
          margin: "md",
        },
      ],
    },
    body: {
      type: "box",
      layout: "vertical",
      paddingAll: "18px",
      spacing: "md",
      contents: [
        {
          type: "box",
          layout: "vertical",
          spacing: "xs",
          contents: [
            {
              type: "text",
              text: "📌 สรุปครบ 3 มิติ (เกิดอะไรขึ้น • ที่มา • ผลกระทบ)",
              weight: "bold",
              size: "sm",
              color: "#1E293B",
            },
            {
              type: "text",
              text: String(card.what_happened || "").slice(0, 650),
              size: "xs",
              color: "#334155",
              wrap: true,
              lineSpacing: "4px",
            },
          ],
        },
        { type: "separator", color: "#E2E8F0" },
        {
          type: "box",
          layout: "vertical",
          spacing: "xs",
          contents: [
            {
              type: "text",
              text: "🔍 มองผ่านแว่นทฤษฎีสังคม",
              weight: "bold",
              size: "sm",
              color: theme.accent,
            },
            {
              type: "text",
              text: `ทฤษฎี: ${card.social_theory_name}`,
              weight: "bold",
              size: "xs",
              color: "#0F172A",
              wrap: true,
            },
            {
              type: "text",
              text: String(card.social_theory_analysis || "").slice(0, 550),
              size: "xs",
              color: "#334155",
              wrap: true,
              lineSpacing: "4px",
            },
          ],
        },
        { type: "separator", color: "#E2E8F0" },
        {
          type: "box",
          layout: "vertical",
          spacing: "xs",
          contents: [
            {
              type: "text",
              text: "💡 เชื่อมโยงทฤษฎีการเรียนรู้",
              weight: "bold",
              size: "sm",
              color: "#047857",
            },
            {
              type: "text",
              text: `แนวคิด: ${card.learning_theory_name}`,
              weight: "bold",
              size: "xs",
              color: "#0F172A",
              wrap: true,
            },
            {
              type: "text",
              text: String(card.learning_theory_reflection || "").slice(0, 550),
              size: "xs",
              color: "#334155",
              wrap: true,
              lineSpacing: "4px",
            },
          ],
        },
        // กล่องสรุป Direct Instruction 3 ขั้นตอน
        {
          type: "box",
          layout: "vertical",
          backgroundColor: "#F0FDF4",
          cornerRadius: "10px",
          paddingAll: "11px",
          spacing: "xs",
          margin: "sm",
          contents: [
            {
              type: "text",
              text: "🎓 สรุปทฤษฎีเข้าใจไว (Direct Instruction)",
              weight: "bold",
              size: "xs",
              color: "#166534",
            },
            {
              type: "text",
              text: directInstructionText,
              size: "xxs",
              color: "#14532D",
              wrap: true,
              lineSpacing: "4px",
            },
          ],
        },
        // กล่องคำถามชวนคิด
        {
          type: "box",
          layout: "vertical",
          backgroundColor: "#FFFBEB",
          cornerRadius: "10px",
          paddingAll: "12px",
          spacing: "xs",
          margin: "sm",
          contents: [
            {
              type: "text",
              text: "💬 คำถามชวนคิดวันนี้",
              weight: "bold",
              size: "xs",
              color: "#B45309",
            },
            {
              type: "text",
              text: String(card.reflection_question || "").slice(0, 300),
              size: "xs",
              color: "#78350F",
              wrap: true,
              lineSpacing: "4px",
            },
          ],
        },
      ],
    },
    footer: {
      type: "box",
      layout: "vertical",
      paddingAll: "14px",
      spacing: "sm",
      backgroundColor: "#F8FAFC",
      contents: [
        {
          type: "text",
          text: `📰 แหล่งอ้างอิง: ${card.source_name}`,
          size: "xxs",
          color: "#64748B",
          wrap: true,
        },
        {
          type: "button",
          style: "primary",
          color: theme.accent,
          height: "sm",
          action: {
            type: "uri",
            label: "🔗 อ่านข่าวต้นฉบับ",
            uri: safeUrl,
          },
        },
        {
          type: "button",
          style: "secondary",
          height: "sm",
          action: {
            type: "uri",
            label: "🎓 อินโฟกราฟิกทฤษฎี",
            uri: archiveLessonUrl,
          },
        },
      ],
    },
  };
}

// ============================================================================
// 3.5 การ์ดสรุปตลาดการเงิน หุ้น ทองคำ น้ำมัน ค่าเงิน & คริปโต (LINE Flex Market Card)
// ============================================================================
function fmtNum(v, decimals = 2) {
  if (typeof v !== "number" || !Number.isFinite(v)) return "-";
  return v.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}

function buildMarketSnapshotBubble(marketSnapshot, edition) {
  const quotes = (marketSnapshot && marketSnapshot.quotes) || [];
  const primarySymbols = ["^SET.BK", "^GSPC", "^IXIC", "GC=F", "BZ=F", "THB=X", "BTC-USD", "NVDA", "PTT.BK"];
  const picked = primarySymbols
    .map((s) => quotes.find((q) => q.symbol === s))
    .filter((q) => q && q.price !== null);

  const rows = picked.map((q) => {
    const up = (q.changePct ?? 0) >= 0;
    const color = q.changePct === null ? "#94A3B8" : up ? "#34D399" : "#FB7185";
    const arrow = q.changePct === null ? "" : up ? "▲ " : "▼ ";
    const pctText = q.changePct === null ? "-" : `${arrow}${Math.abs(q.changePct).toFixed(2)}%`;
    return {
      type: "box",
      layout: "horizontal",
      alignItems: "center",
      paddingTop: "6px",
      paddingBottom: "6px",
      contents: [
        {
          type: "text",
          text: q.label,
          size: "xs",
          color: "#E2E8F0",
          weight: "bold",
          flex: 5,
        },
        {
          type: "text",
          text: fmtNum(q.price, q.symbol === "BTC-USD" ? 0 : 2),
          size: "xs",
          color: "#FFFFFF",
          weight: "bold",
          align: "end",
          flex: 3,
        },
        {
          type: "text",
          text: pctText,
          size: "xxs",
          color,
          weight: "bold",
          align: "end",
          flex: 3,
        },
      ],
    };
  });

  const editionLabel = edition === "morning" ? "🌅 อัปเดตเช้า" : "🌇 อัปเดตเย็น";
  return {
    type: "bubble",
    size: "mega",
    header: {
      type: "box",
      layout: "vertical",
      backgroundColor: "#064E3B",
      paddingAll: "18px",
      spacing: "sm",
      contents: [
        {
          type: "box",
          layout: "horizontal",
          justifyContent: "space-between",
          alignItems: "center",
          contents: [
            {
              type: "box",
              layout: "vertical",
              backgroundColor: "#FDE68A",
              cornerRadius: "20px",
              paddingStart: "10px",
              paddingEnd: "10px",
              paddingTop: "4px",
              paddingBottom: "4px",
              contents: [
                {
                  type: "text",
                  text: "📈 MARKET PULSE",
                  color: "#78350F",
                  size: "xs",
                  weight: "bold",
                },
              ],
            },
            {
              type: "text",
              text: editionLabel,
              color: "#A7F3D0",
              size: "xxs",
              align: "end",
            },
          ],
        },
        {
          type: "text",
          text: "สรุปราคาหุ้น ทองคำ น้ำมัน & ค่าเงิน",
          color: "#FFFFFF",
          size: "md",
          weight: "bold",
          wrap: true,
          margin: "md",
        },
        {
          type: "text",
          text: `อัปเดต: ${marketSnapshot?.updated_label_th || "-"}`,
          color: "#A7F3D0",
          size: "xxs",
        },
      ],
    },
    body: {
      type: "box",
      layout: "vertical",
      backgroundColor: "#0F172A",
      paddingAll: "16px",
      spacing: "xs",
      contents:
        rows.length > 0
          ? rows
          : [
              {
                type: "text",
                text: "กำลังเชื่อมต่อข้อมูลราคาตลาดล่าสุด กดเปิดกระดานสดด้านล่างได้เลยครับ",
                color: "#CBD5E1",
                size: "xs",
                wrap: true,
              },
            ],
    },
    footer: {
      type: "box",
      layout: "vertical",
      backgroundColor: "#1E293B",
      paddingAll: "14px",
      spacing: "sm",
      contents: [
        {
          type: "button",
          style: "primary",
          color: "#059669",
          height: "sm",
          action: {
            type: "uri",
            label: "📈 เปิดกระดานหุ้น & กราฟสด",
            uri: `${GITHUB_PAGES_BASE_URL}markets.html`,
          },
        },
        {
          type: "button",
          style: "secondary",
          height: "sm",
          action: {
            type: "uri",
            label: "🧮 เครื่องคิดเลขบริหารความเสี่ยง",
            uri: `${GITHUB_PAGES_BASE_URL}markets.html#calculator`,
          },
        },
      ],
    },
  };
}

// ============================================================================
// 3.6 ระบบคำศัพท์ภาษาอังกฤษจากข่าววันละ 3 คำ + การ์ด LINE Flex Vocab
// ============================================================================
const DEFAULT_FALLBACK_VOCAB = [
  {
    word: "stimulus",
    phonetic: "/ˈstɪmjələs/",
    pos: "n.",
    thai: "มาตรการกระตุ้นเศรษฐกิจ",
    meaning_th: "นโยบายหรือเงินอัดฉีดจากภาครัฐ/ธนาคารกลางเพื่อทำให้เศรษฐกิจหรือตลาดหุ้นคึกคักขึ้น",
    example_en: "Investors rallied on hopes of a new fiscal stimulus package.",
    example_th: "นักลงทุนเข้าซื้อหุ้นคึกคักจากความหวังเรื่องมาตรการกระตุ้นเศรษฐกิจรอบใหม่",
    news_topic: "การเงิน & เศรษฐกิจ",
  },
  {
    word: "volatility",
    phonetic: "/ˌvɒləˈtɪləti/",
    pos: "n.",
    thai: "ความผันผวน (ของราคา)",
    meaning_th: "ระดับการเหวี่ยงขึ้น–ลงอย่างรวดเร็วของราคาหุ้น ทองคำ น้ำมัน หรือค่าเงิน",
    example_en: "Beginners should manage position size during high market volatility.",
    example_th: "มือใหม่ควรคุมขนาดไม้ลงทุนให้ดีในช่วงที่ตลาดมีความผันผวนสูง",
    news_topic: "ตลาดหุ้น & การลงทุน",
  },
  {
    word: "equity",
    phonetic: "/ˈekwəti/",
    pos: "n.",
    thai: "ความเสมอภาค / หุ้นทุน",
    meaning_th: "ในข่าวการศึกษาหมายถึงความเท่าเทียมเป็นธรรม ส่วนในข่าวการเงินหมายถึงหุ้นหรือส่วนของผู้ถือหุ้น",
    example_en: "Educational equity gives every student a fair chance to succeed.",
    example_th: "ความเสมอภาคทางการศึกษาเปิดโอกาสให้นักเรียนทุกคนประสบความสำเร็จได้อย่างเป็นธรรม",
    news_topic: "การศึกษา & การเงิน",
  },
];

function updateVocabArchive(rawVocab, edition) {
  if (!fs.existsSync(ARCHIVE_DIR)) fs.mkdirSync(ARCHIVE_DIR, { recursive: true });
  let existing = [];
  if (fs.existsSync(VOCAB_JSON_FILE)) {
    try {
      existing = JSON.parse(fs.readFileSync(VOCAB_JSON_FILE, "utf-8"));
    } catch {
      existing = [];
    }
  }
  const dateLabel = new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10);
  const incoming =
    Array.isArray(rawVocab) && rawVocab.length > 0
      ? rawVocab.slice(0, 3)
      : DEFAULT_FALLBACK_VOCAB;

  const todayEntries = incoming
    .filter((v) => v && v.word)
    .map((v, idx) => ({
      id: `voc-${Date.now()}-${idx + 1}`,
      word: String(v.word).trim(),
      phonetic: String(v.phonetic || "").trim(),
      pos: String(v.pos || "n.").trim(),
      thai: String(v.thai || "").trim(),
      meaning_th: String(v.meaning_th || "").trim(),
      example_en: String(v.example_en || "").trim(),
      example_th: String(v.example_th || "").trim(),
      news_topic: String(v.news_topic || "ข่าวประจำวัน").trim(),
      date_label: dateLabel,
      edition,
      created_at: new Date().toISOString(),
    }));

  const newKeys = new Set(todayEntries.map((v) => v.word.toLowerCase()));
  const merged = [...todayEntries, ...existing.filter((x) => !newKeys.has(String(x.word || "").toLowerCase()))].slice(0, 180);
  fs.writeFileSync(VOCAB_JSON_FILE, JSON.stringify(merged, null, 2), "utf-8");
  console.log(`  ✅ บันทึกคำศัพท์ภาษาอังกฤษประจำวัน ${todayEntries.length} คำ (คลังสะสม ${merged.length} คำ)`);
  return todayEntries;
}

function buildVocabBubble(vocabItems, edition) {
  const list = (vocabItems && vocabItems.length > 0 ? vocabItems : DEFAULT_FALLBACK_VOCAB).slice(0, 3);
  const editionBadge = edition === "morning" ? "🌅 เช้านี้" : "🌇 เย็นนี้";
  const wordRows = list.map((v, i) => ({
    type: "box",
    layout: "vertical",
    backgroundColor: "#F8FAFC",
    borderColor: "#E2E8F0",
    borderWidth: "1px",
    cornerRadius: "10px",
    paddingAll: "10px",
    spacing: "xs",
    margin: i === 0 ? "none" : "sm",
    contents: [
      {
        type: "box",
        layout: "horizontal",
        justifyContent: "space-between",
        alignItems: "center",
        contents: [
          {
            type: "text",
            text: `${i + 1}. ${v.word} (${v.pos || "n."})`,
            size: "sm",
            weight: "bold",
            color: "#312E81",
            flex: 3,
            wrap: true,
          },
          {
            type: "text",
            text: v.phonetic || "",
            size: "xxs",
            color: "#64748B",
            align: "end",
            flex: 2,
          },
        ],
      },
      {
        type: "text",
        text: `แปล: ${v.thai}`,
        size: "xs",
        weight: "bold",
        color: "#0F766E",
        wrap: true,
      },
      {
        type: "text",
        text: String(v.meaning_th || "").slice(0, 120),
        size: "xxs",
        color: "#334155",
        wrap: true,
      },
    ],
  }));

  return {
    type: "bubble",
    size: "mega",
    header: {
      type: "box",
      layout: "vertical",
      backgroundColor: "#312E81",
      paddingAll: "18px",
      spacing: "sm",
      contents: [
        {
          type: "box",
          layout: "horizontal",
          justifyContent: "space-between",
          alignItems: "center",
          contents: [
            {
              type: "box",
              layout: "vertical",
              backgroundColor: "#C7D2FE",
              cornerRadius: "20px",
              paddingStart: "10px",
              paddingEnd: "10px",
              paddingTop: "4px",
              paddingBottom: "4px",
              contents: [
                {
                  type: "text",
                  text: "🗣️ ENGLISH FROM NEWS",
                  color: "#312E81",
                  size: "xs",
                  weight: "bold",
                },
              ],
            },
            {
              type: "text",
              text: `${editionBadge} • 3 คำ`,
              color: "#E0E7FF",
              size: "xxs",
              align: "end",
            },
          ],
        },
        {
          type: "text",
          text: "ศัพท์อังกฤษจากข่าววันนี้ (พร้อมเสียงอ่าน)",
          color: "#FFFFFF",
          size: "md",
          weight: "bold",
          wrap: true,
          margin: "md",
        },
      ],
    },
    body: {
      type: "box",
      layout: "vertical",
      paddingAll: "16px",
      contents: wordRows,
    },
    footer: {
      type: "box",
      layout: "vertical",
      paddingAll: "14px",
      spacing: "sm",
      backgroundColor: "#EEF2FF",
      contents: [
        {
          type: "button",
          style: "primary",
          color: "#4338CA",
          height: "sm",
          action: {
            type: "uri",
            label: "🔊 ฟังเสียงอ่าน & ฝึกจำ 3 คำ",
            uri: `${GITHUB_PAGES_BASE_URL}vocab.html`,
          },
        },
        {
          type: "button",
          style: "secondary",
          height: "sm",
          action: {
            type: "uri",
            label: "🃏 เล่น Flashcard ทบทวนศัพท์",
            uri: `${GITHUB_PAGES_BASE_URL}vocab.html#flashcards`,
          },
        },
      ],
    },
  };
}

// ============================================================================
// 3.7 การ์ดพิเศษประจำวันอาทิตย์เย็น: Weekly Sunday Wrap-up (สรุปข่าวเด่น & ศัพท์ 15 คำ)
// ============================================================================
function buildWeeklyWrapupBubble(totalVocabCount = 15) {
  return {
    type: "bubble",
    size: "mega",
    header: {
      type: "box",
      layout: "vertical",
      backgroundColor: "#7C2D12",
      paddingAll: "18px",
      spacing: "sm",
      contents: [
        {
          type: "box",
          layout: "horizontal",
          justifyContent: "space-between",
          alignItems: "center",
          contents: [
            {
              type: "box",
              layout: "vertical",
              backgroundColor: "#FEF08A",
              cornerRadius: "20px",
              paddingStart: "10px",
              paddingEnd: "10px",
              paddingTop: "4px",
              paddingBottom: "4px",
              contents: [
                {
                  type: "text",
                  text: "🗓️ SUNDAY WRAP-UP",
                  color: "#7C2D12",
                  size: "xs",
                  weight: "bold",
                },
              ],
            },
            {
              type: "text",
              text: "ฉบับทบทวน 7 วัน",
              color: "#FFEDD5",
              size: "xxs",
              align: "end",
            },
          ],
        },
        {
          type: "text",
          text: "สรุปข่าวเด่นประจำสัปดาห์ & ทบทวนศัพท์อังกฤษ 15 คำ",
          color: "#FFFFFF",
          size: "md",
          weight: "bold",
          wrap: true,
          margin: "md",
        },
      ],
    },
    body: {
      type: "box",
      layout: "vertical",
      paddingAll: "16px",
      spacing: "sm",
      contents: [
        {
          type: "text",
          text: "ใช้เวลาแค่ 3 นาทีเย็นวันอาทิตย์ เพื่อเชื่อมภาพใหญ่ของสัปดาห์และทบทวนคำศัพท์กันลืมครับ:",
          size: "xs",
          color: "#334155",
          wrap: true,
        },
        {
          type: "text",
          text: `• 📊 สรุปตลาดหุ้น ทองคำ น้ำมัน & AI\n• 📰 คัดข่าวสำคัญครบ 6 หมวดตลอด 7 วัน\n• 🔊 ทบทวนศัพท์ข่าวอังกฤษ ${Math.min(15, Math.max(3, totalVocabCount))} คำพร้อมเสียงอ่าน\n• ⚡ มินิควิซทบทวนสัปดาห์ 5 ข้อ`,
          size: "xs",
          color: "#1E293B",
          wrap: true,
          lineSpacing: "6px",
        },
      ],
    },
    footer: {
      type: "box",
      layout: "vertical",
      paddingAll: "14px",
      spacing: "sm",
      backgroundColor: "#FFF7ED",
      contents: [
        {
          type: "button",
          style: "primary",
          color: "#C2410C",
          height: "sm",
          action: {
            type: "uri",
            label: "🗓️ เปิดหน้าสรุปสัปดาห์",
            uri: `${GITHUB_PAGES_BASE_URL}weekly.html`,
          },
        },
        {
          type: "button",
          style: "secondary",
          height: "sm",
          action: {
            type: "uri",
            label: "🔊 ทบทวนศัพท์ 15 คำพร้อมเสียง",
            uri: `${GITHUB_PAGES_BASE_URL}weekly.html#weekly_vocab`,
          },
        },
      ],
    },
  };
}

// ============================================================================
// 4. สร้างเว็บไซต์คลังความรู้ย้อนหลังอัตโนมัติ (GitHub Pages Knowledge Archive)
// ============================================================================
function buildKnowledgeHubBubble() {
  return {
    type: "bubble",
    size: "mega",
    header: {
      type: "box",
      layout: "vertical",
      backgroundColor: "#311068",
      paddingAll: "18px",
      spacing: "sm",
      contents: [
        {
          type: "box",
          layout: "horizontal",
          justifyContent: "space-between",
          alignItems: "center",
          contents: [
            {
              type: "box",
              layout: "vertical",
              backgroundColor: "#FEF3C7",
              cornerRadius: "20px",
              paddingStart: "10px",
              paddingEnd: "10px",
              paddingTop: "4px",
              paddingBottom: "4px",
              contents: [
                {
                  type: "text",
                  text: "🎓 KNOWLEDGE HUB",
                  color: "#B45309",
                  size: "xs",
                  weight: "bold",
                },
              ],
            },
            {
              type: "text",
              text: "📊 อินโฟกราฟิกเจาะลึก",
              color: "#E2E8F0",
              size: "xxs",
              align: "end",
            },
          ],
        },
        {
          type: "text",
          text: "คลังสรุปทฤษฎีการเรียนรู้ & แว่นสังคมวิทยาเชิงวิพากษ์",
          color: "#FFFFFF",
          size: "md",
          weight: "bold",
          wrap: true,
          margin: "md",
        },
      ],
    },
    body: {
      type: "box",
      layout: "vertical",
      paddingAll: "18px",
      spacing: "sm",
      contents: [
        {
          type: "text",
          text: "เลือกกดหัวข้อทฤษฎีด้านล่างเพื่อเปิดอ่านสรุปแบบเจาะลึกพร้อมภาพอินโฟกราฟิกเปรียบเทียบได้เลยครับ:",
          size: "xs",
          color: "#334155",
          wrap: true,
          margin: "none",
        },
        {
          type: "button",
          style: "primary",
          color: "#059669",
          height: "sm",
          margin: "md",
          action: {
            type: "uri",
            label: "📈 หุ้น ทองคำ น้ำมัน & กราฟ",
            uri: `${GITHUB_PAGES_BASE_URL}markets.html`,
          },
        },
        {
          type: "button",
          style: "primary",
          color: "#4338CA",
          height: "sm",
          margin: "sm",
          action: {
            type: "uri",
            label: "🔊 ศัพท์ข่าวอังกฤษ (3 คำ/วัน)",
            uri: `${GITHUB_PAGES_BASE_URL}vocab.html`,
          },
        },
        {
          type: "button",
          style: "primary",
          color: "#4C1D95",
          height: "sm",
          margin: "sm",
          action: {
            type: "uri",
            label: "🎓 เปิดคลังอินโฟกราฟิก",
            uri: `${GITHUB_PAGES_BASE_URL}theories.html`,
          },
        },
        {
          type: "button",
          style: "primary",
          color: "#1E3A8A",
          height: "sm",
          margin: "sm",
          action: {
            type: "uri",
            label: "📰 ค้นหาข่าวย้อนหลัง",
            uri: `${GITHUB_PAGES_BASE_URL}index.html`,
          },
        },
        { type: "separator", margin: "md", color: "#E2E8F0" },
        {
          type: "button",
          style: "secondary",
          height: "sm",
          margin: "md",
          action: {
            type: "uri",
            label: "🎯 Direct Instruction",
            uri: `${GITHUB_PAGES_BASE_URL}theories.html#direct_instruction`,
          },
        },
        {
          type: "button",
          style: "secondary",
          height: "sm",
          margin: "sm",
          action: {
            type: "uri",
            label: "🪜 ความสนใจ 4 ระยะ",
            uri: `${GITHUB_PAGES_BASE_URL}theories.html#interest_4_phases`,
          },
        },
        {
          type: "button",
          style: "secondary",
          height: "sm",
          margin: "sm",
          action: {
            type: "uri",
            label: "🧠 Piaget & Vygotsky",
            uri: `${GITHUB_PAGES_BASE_URL}theories.html#constructivism`,
          },
        },
        {
          type: "button",
          style: "secondary",
          height: "sm",
          margin: "sm",
          action: {
            type: "uri",
            label: "🎨 ตาราง 8 มิติเรียนรู้",
            uri: `${GITHUB_PAGES_BASE_URL}theories.html#concrete_to_abstract`,
          },
        },
      ],
    },
  };
}

function updateKnowledgeArchive(digest, edition) {
  if (!fs.existsSync(ARCHIVE_DIR)) {
    fs.mkdirSync(ARCHIVE_DIR, { recursive: true });
  }

  let archiveEntries = [];
  if (fs.existsSync(ARCHIVE_JSON_FILE)) {
    try {
      archiveEntries = JSON.parse(fs.readFileSync(ARCHIVE_JSON_FILE, "utf-8"));
    } catch {
      archiveEntries = [];
    }
  }

  const nowIso = new Date().toISOString();
  const dateLabel = new Date(Date.now() + 7 * 3600 * 1000)
    .toISOString()
    .slice(0, 10);
  const timestampSlug = Date.now();

  const newCardsWithIds = (digest.cards || []).map((c, idx) => {
    const cardId = `card-${timestampSlug}-${idx + 1}`;
    return {
      ...c,
      card_id: cardId,
      edition,
      date_label: dateLabel,
      created_at: nowIso,
    };
  });

  // วางการ์ดชุดใหม่ไว้บนสุด และเก็บย้อนหลังสูงสุด 200 การ์ด
  const existingUrls = new Set(newCardsWithIds.map((c) => c.source_url));
  const filteredOld = archiveEntries.filter((old) => !existingUrls.has(old.source_url));
  const updatedArchive = [...newCardsWithIds, ...filteredOld].slice(0, 200);

  fs.writeFileSync(ARCHIVE_JSON_FILE, JSON.stringify(updatedArchive, null, 2), "utf-8");

  const archiveHtml = `<!DOCTYPE html>
<html lang="th">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="theme-color" content="#1E1B4B">
<link rel="manifest" href="manifest.json">
<title>คลังความรู้ข่าวสังคมวิทยา การเงิน & ทฤษฎีการเรียนรู้</title>
<link href="https://fonts.googleapis.com/css2?family=Sarabun:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>
  :root {
    --bg: #F1F5F9;
    --card-bg: #FFFFFF;
    --text: #0F172A;
    --muted: #475569;
    --primary: #4C1D95;
  }
  * { box-sizing: border-box; }
  body {
    font-family: 'Sarabun', sans-serif;
    background: var(--bg);
    color: var(--text);
    margin: 0;
    padding: 0;
  }
  .top-nav {
    background: #1E1B4B;
    padding: 12px 20px;
    position: sticky;
    top: 0;
    z-index: 100;
    display: flex;
    justify-content: center;
    gap: 12px;
    box-shadow: 0 4px 12px rgba(0,0,0,0.18);
  }
  .nav-btn {
    color: #E0E7FF;
    text-decoration: none;
    padding: 9px 18px;
    border-radius: 999px;
    font-weight: 700;
    font-size: 14px;
    transition: all 0.2s;
    border: 1px solid rgba(255,255,255,0.15);
  }
  .nav-btn:hover { background: rgba(255,255,255,0.12); }
  .nav-btn.active {
    background: #F59E0B;
    color: #1E1B4B;
    border-color: #F59E0B;
  }
  header {
    background: linear-gradient(135deg, #311068 0%, #1E3A8A 60%, #0F766E 100%);
    color: #fff;
    padding: 36px 20px 28px;
    text-align: center;
  }
  header h1 { margin: 0 0 8px; font-size: 26px; }
  header p { margin: 0 auto; max-width: 720px; color: #E2E8F0; font-size: 15px; line-height: 1.6; }
  .container { max-width: 1180px; margin: 0 auto; padding: 24px 16px 60px; }
  .controls {
    background: #fff;
    padding: 16px;
    border-radius: 16px;
    box-shadow: 0 4px 14px rgba(15,23,42,0.06);
    margin-bottom: 24px;
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    align-items: center;
  }
  .search-input {
    flex: 1;
    min-width: 240px;
    padding: 11px 16px;
    border: 1px solid #CBD5E1;
    border-radius: 10px;
    font-family: inherit;
    font-size: 15px;
  }
  .filter-pills {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  .pill {
    border: 1px solid #CBD5E1;
    background: #F8FAFC;
    color: #334155;
    padding: 8px 14px;
    border-radius: 20px;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    font-family: inherit;
  }
  .pill.active {
    background: #4C1D95;
    color: #fff;
    border-color: #4C1D95;
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(335px, 1fr));
    gap: 20px;
  }
  .bubble {
    background: #FFFFFF;
    border-radius: 18px;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    box-shadow: 0 6px 18px rgba(15,23,42,0.09);
    transition: transform 0.15s ease;
  }
  .bubble:target {
    outline: 4px solid #F59E0B;
    transform: scale(1.01);
  }
  .bubble-header { padding: 18px; color: #fff; }
  .header-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; }
  .cat-badge { padding: 4px 10px; border-radius: 20px; font-size: 12px; font-weight: 700; }
  .edition-badge { font-size: 11px; color: #E2E8F0; }
  .headline { font-size: 16px; font-weight: 700; line-height: 1.4; }
  .bubble-body { padding: 18px; flex: 1; }
  .section { margin-bottom: 10px; }
  .sec-title { font-weight: 700; font-size: 14px; margin-bottom: 4px; }
  .sec-sub { font-weight: 700; font-size: 13px; color: #0F172A; margin-bottom: 4px; }
  .sec-text { font-size: 13.5px; color: #334155; line-height: 1.58; }
  hr { border: none; border-top: 1px solid #E2E8F0; margin: 12px 0; }
  .di-box {
    background: #F0FDF4;
    border: 1px solid #BBF7D0;
    border-radius: 10px;
    padding: 12px;
    margin-top: 12px;
  }
  .di-title { font-weight: 700; font-size: 13px; color: #166534; margin-bottom: 4px; }
  .di-text { font-size: 13px; color: #14532D; line-height: 1.5; }
  .question-box {
    background: #FFFBEB;
    border: 1px solid #FDE68A;
    border-radius: 10px;
    padding: 12px;
    margin-top: 10px;
  }
  .q-title { font-weight: 700; font-size: 13px; color: #B45309; margin-bottom: 4px; }
  .q-text { font-size: 13px; color: #78350F; line-height: 1.5; }
  .bubble-footer { background: #F8FAFC; padding: 14px 18px; border-top: 1px solid #E2E8F0; }
  .source-label { font-size: 12px; color: #64748B; margin-bottom: 8px; }
  .read-btn {
    display: block;
    text-align: center;
    color: #FFFFFF;
    text-decoration: none;
    padding: 10px;
    border-radius: 8px;
    font-weight: 700;
    font-size: 14px;
  }
</style>
</head>
<body>
  <nav class="top-nav" style="flex-wrap:wrap;">
    <a class="nav-btn active" href="index.html">📰 ข่าวรายวัน</a>
    <a class="nav-btn" href="markets.html">📈 ตลาดหุ้น & ทอง</a>
    <a class="nav-btn" href="vocab.html">🗣️ ศัพท์ 3 คำ</a>
    <a class="nav-btn" href="weekly.html">🗓️ สรุปสัปดาห์</a>
    <a class="nav-btn" href="theories.html">🎓 คลังทฤษฎี</a>
  </nav>
  <header>
    <h1>📚 คลังความรู้ข่าวสังคมวิทยา การเงิน & ทฤษฎีการเรียนรู้</h1>
    <p>ศูนย์รวมการ์ดวิเคราะห์ข่าวประจำวัน (การเงิน-เศรษฐกิจ-หุ้น, การศึกษา, การเมืองไทย, การเคลื่อนไหวทางสังคม และสถานการณ์โลก) พร้อมกระดานราคาตลาดสด ศัพท์อังกฤษ 3 คำพร้อมเสียงอ่าน และระบบเก็บแต้มสร้างนิสัยการอ่าน</p>
    <div id="marketTickerStrip" style="display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin-top:16px;max-width:1080px;margin-left:auto;margin-right:auto;"></div>
  </header>
  <div class="container">
    <!-- Daily Habit & Engagement Bar -->
    <div style="background:linear-gradient(135deg,#1E1B4B,#312E81);color:#fff;border-radius:16px;padding:16px 20px;margin-bottom:18px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:14px;box-shadow:0 8px 20px rgba(30,27,75,0.18);">
      <div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap;">
        <div style="background:rgba(251,191,36,0.18);border:1px solid rgba(251,191,36,0.45);padding:8px 14px;border-radius:12px;font-weight:700;color:#FDE68A;">
          🔥 สะสมอ่านต่อเนื่อง: <span id="streakCount">0</span> วัน
        </div>
        <div style="font-size:14px;">
          🎯 เป้าหมายวันนี้: <strong id="todayReadText">0 / 3</strong> ข่าว
          <div style="width:160px;height:8px;background:rgba(255,255,255,0.18);border-radius:99px;overflow:hidden;margin-top:4px;">
            <div id="todayProgressBar" style="height:100%;width:0%;background:#34D399;transition:width 0.3s;"></div>
          </div>
        </div>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <a href="vocab.html" style="text-decoration:none;background:#4F46E5;color:#fff;padding:8px 14px;border-radius:999px;font-size:13px;font-weight:700;">🔊 ฝึกศัพท์ 3 คำวันนี้</a>
        <button id="savedOnlyBtn" class="pill" style="background:#fff;color:#1E1B4B;border:none;" onclick="toggleSavedFilter()">⭐ ข่าวที่บันทึก (<span id="savedCount">0</span>)</button>
      </div>
    </div>

    <div class="controls">
      <input id="searchInput" class="search-input" type="search" placeholder="🔍 ค้นหาชื่อหุ้น เศรษฐกิจ ทฤษฎี (เช่น ทองคำ, Vygotsky, Direct Instruction) หรือหัวข้อข่าว..." />
      <div class="filter-pills" id="categoryPills">
        <button class="pill active" data-cat="all">ทั้งหมด</button>
        <button class="pill" data-cat="finance_economy">💰 การเงิน & เศรษฐกิจ</button>
        <button class="pill" data-cat="tech_ai">🤖 Tech & AI</button>
        <button class="pill" data-cat="education_learning">📚 การศึกษาและการเรียนรู้</button>
        <button class="pill" data-cat="thai_politics">🏛️ การเมืองไทย</button>
        <button class="pill" data-cat="social_movement">✊ การเคลื่อนไหวทางสังคม</button>
        <button class="pill" data-cat="world_news">🌍 ข่าวสำคัญของโลก</button>
      </div>
    </div>
    <div id="cardsGrid" class="grid"></div>
  </div>

  <script>
    let ARCHIVE_DATA = [];
    const FALLBACK_ARCHIVE = ${JSON.stringify(updatedArchive.slice(0, 6))};
    const THEMES = ${JSON.stringify(THEMES)};
    let currentCat = 'all';
    let savedOnly = false;

    const TODAY_KEY = new Date(Date.now() + 7*3600*1000).toISOString().slice(0,10);
    function loadState(key, fallback) {
      try { return JSON.parse(localStorage.getItem(key) || 'null') || fallback; } catch { return fallback; }
    }
    function saveState(key, val) {
      try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
    }
    let readMap = loadState('news_read_map_v1', {});
    let savedMap = loadState('news_saved_map_v1', {});
    let noteMap = loadState('news_notes_map_v1', {});
    let streakObj = loadState('news_streak_v1', { count: 0, lastDate: '' });

    function updateHabitBar() {
      const todayRead = Object.values(readMap).filter(d => d === TODAY_KEY).length;
      document.getElementById('streakCount').textContent = streakObj.count || 0;
      document.getElementById('todayReadText').textContent = Math.min(todayRead, 3) + ' / 3';
      document.getElementById('todayProgressBar').style.width = Math.min(100, (todayRead / 3) * 100) + '%';
      document.getElementById('savedCount').textContent = Object.values(savedMap).filter(Boolean).length;
    }

    function markRead(cardId) {
      if (readMap[cardId]) { delete readMap[cardId]; }
      else {
        readMap[cardId] = TODAY_KEY;
        const yest = new Date(Date.now() + 7*3600*1000 - 86400000).toISOString().slice(0,10);
        if (streakObj.lastDate !== TODAY_KEY) {
          streakObj.count = (streakObj.lastDate === yest) ? (streakObj.count || 0) + 1 : 1;
          streakObj.lastDate = TODAY_KEY;
          saveState('news_streak_v1', streakObj);
        }
      }
      saveState('news_read_map_v1', readMap);
      updateHabitBar();
      renderCards();
    }

    function toggleSave(cardId) {
      savedMap[cardId] = !savedMap[cardId];
      if (!savedMap[cardId]) delete savedMap[cardId];
      saveState('news_saved_map_v1', savedMap);
      updateHabitBar();
      renderCards();
    }

    function saveNote(cardId, val) {
      noteMap[cardId] = val;
      saveState('news_notes_map_v1', noteMap);
    }

    function toggleSavedFilter() {
      savedOnly = !savedOnly;
      const btn = document.getElementById('savedOnlyBtn');
      btn.style.background = savedOnly ? '#F59E0B' : '#FFFFFF';
      btn.style.color = '#1E1B4B';
      renderCards();
    }

    function escapeHtml(s = '') {
      return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
    }

    function renderCards() {
      const q = (document.getElementById('searchInput').value || '').trim().toLowerCase();
      const grid = document.getElementById('cardsGrid');
      const filtered = ARCHIVE_DATA.filter(item => {
        if (savedOnly && !savedMap[item.card_id]) return false;
        if (currentCat !== 'all' && item.category_key !== currentCat) return false;
        if (!q) return true;
        const hay = [
          item.headline,
          item.what_happened,
          item.social_theory_name,
          item.social_theory_analysis,
          item.learning_theory_name,
          item.learning_theory_reflection,
          item.direct_instruction_steps
        ].join(' ').toLowerCase();
        return hay.includes(q);
      });

      grid.innerHTML = filtered.map(card => {
        const theme = THEMES[card.category_key] || THEMES.thai_politics;
        const editionBadge = card.edition === 'morning' ? '🌅 รอบเช้า' : '🌇 รอบเย็น';
        const cid = escapeHtml(card.card_id || '');
        const isRead = !!readMap[card.card_id];
        const isSaved = !!savedMap[card.card_id];
        const myNote = escapeHtml(noteMap[card.card_id] || '');
        return \`
          <div class="bubble" id="\${cid}" style="\${isRead ? 'border:2px solid #10B981;' : ''}">
            <div class="bubble-header" style="background:\${theme.header_bg};">
              <div class="header-top">
                <span class="cat-badge" style="background:\${theme.badge_bg};color:\${theme.badge_text};">\${theme.icon} \${escapeHtml(card.category_label)}</span>
                <span class="edition-badge">\${escapeHtml(card.date_label || '')} | \${editionBadge}</span>
              </div>
              <div class="headline">\${escapeHtml(card.headline)}</div>
            </div>
            <div class="bubble-body">
              <div class="section">
                <div class="sec-title">📌 สรุปครบ 3 มิติ (เกิดอะไรขึ้น • ที่มา • ผลกระทบ)</div>
                <div class="sec-text">\${escapeHtml(card.what_happened)}</div>
              </div>
              <hr/>
              <div class="section">
                <div class="sec-title" style="color:\${theme.accent};">🔍 มองผ่านแว่นทฤษฎีสังคม / เศรษฐศาสตร์</div>
                <div class="sec-sub">ทฤษฎี: \${escapeHtml(card.social_theory_name)}</div>
                <div class="sec-text">\${escapeHtml(card.social_theory_analysis)}</div>
              </div>
              <hr/>
              <div class="section">
                <div class="sec-title" style="color:#047857;">💡 เชื่อมโยงทฤษฎีการเรียนรู้</div>
                <div class="sec-sub">แนวคิด: \${escapeHtml(card.learning_theory_name)}</div>
                <div class="sec-text">\${escapeHtml(card.learning_theory_reflection)}</div>
              </div>
              <div class="di-box">
                <div class="di-title">🎓 สรุปเข้าใจไว (Direct Instruction 3 ขั้นตอน)</div>
                <div class="di-text">\${escapeHtml(card.direct_instruction_steps || '')}</div>
              </div>
              <div class="question-box">
                <div class="q-title">💬 คำถามชวนคิด & จดจำ 1 บรรทัด (Active Recall)</div>
                <div class="q-text">\${escapeHtml(card.reflection_question)}</div>
                <input type="text" value="\${myNote}" placeholder="✍️ พิมพ์สิ่งที่ได้เรียนรู้ 1 ประโยคเพื่อไม่ให้ลืม..." oninput="saveNote('\${cid}', this.value)" style="width:100%;margin-top:8px;padding:7px 10px;border-radius:8px;border:1px solid #FCD34D;font-family:inherit;font-size:12.5px;background:#fff;" />
              </div>
            </div>
            <div class="bubble-footer">
              <div class="source-label">📰 แหล่งอ้างอิง: \${escapeHtml(card.source_name)}</div>
              <div style="display:flex;gap:8px;margin-bottom:8px;">
                <button onclick="markRead('\${cid}')" style="flex:1;border:none;border-radius:8px;padding:8px;font-family:inherit;font-size:12.5px;font-weight:700;cursor:pointer;background:\${isRead ? '#10B981' : '#E2E8F0'};color:\${isRead ? '#fff' : '#0F172A'};">\${isRead ? '✅ อ่านแล้ว (+แต้ม)' : '☑️ กดว่าอ่านจบแล้ว'}</button>
                <button onclick="toggleSave('\${cid}')" style="border:none;border-radius:8px;padding:8px 12px;font-family:inherit;font-size:12.5px;font-weight:700;cursor:pointer;background:\${isSaved ? '#FEF3C7' : '#E2E8F0'};color:\${isSaved ? '#B45309' : '#0F172A'};">\${isSaved ? '⭐ บันทึกแล้ว' : '☆ บันทึก'}</button>
              </div>
              <a class="read-btn" style="background:\${theme.accent};" href="\${escapeHtml(card.source_url)}" target="_blank" rel="noopener noreferrer">🔗 อ่านข่าวต้นฉบับ</a>
            </div>
          </div>
        \`;
      }).join('');
    }
    updateHabitBar();

    document.getElementById('searchInput').addEventListener('input', renderCards);
    document.querySelectorAll('#categoryPills .pill').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#categoryPills .pill').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentCat = btn.getAttribute('data-cat');
        renderCards();
      });
    });

    fetch('archive_data.json').then(r => r.ok ? r.json() : FALLBACK_ARCHIVE).then(data => {
      ARCHIVE_DATA = (Array.isArray(data) && data.length) ? data : FALLBACK_ARCHIVE;
      renderCards();
    }).catch(() => { ARCHIVE_DATA = FALLBACK_ARCHIVE; renderCards(); });
    fetch('market_data.json').then(r => r.ok ? r.json() : null).then(data => {
      if (!data || !Array.isArray(data.quotes)) return;
      const strip = document.getElementById('marketTickerStrip');
      if (!strip) return;
      const pick = ['^SET.BK','^GSPC','GC=F','BZ=F','THB=X','BTC-USD'];
      strip.innerHTML = pick.map(sym => {
        const q = data.quotes.find(x => x.symbol === sym);
        if (!q || q.price === null) return '';
        const up = (q.changePct ?? 0) >= 0;
        const c = up ? '#6EE7B7' : '#FDA4AF';
        const arrow = up ? '▲' : '▼';
        return '<a href="markets.html" style="text-decoration:none;background:rgba(15,23,42,0.55);border:1px solid rgba(255,255,255,0.2);color:#fff;padding:6px 12px;border-radius:999px;font-size:12.5px;font-weight:600;backdrop-filter:blur(6px);">' +
          escapeHtml(q.name) + ' <strong style="margin:0 4px;">' + q.price.toLocaleString('en-US',{maximumFractionDigits:2}) + '</strong>' +
          '<span style="color:' + c + ';">' + arrow + ' ' + Math.abs(q.changePct ?? 0).toFixed(2) + '%</span></a>';
      }).join('');
    }).catch(() => {});
  </script>
</body>
</html>`;

  fs.writeFileSync(ARCHIVE_HTML_FILE, archiveHtml, "utf-8");
  fs.writeFileSync("preview_flex.html", archiveHtml, "utf-8");
  return newCardsWithIds;
}

async function main() {
  loadDotEnv();
  const args = process.argv.slice(2);
  const isDryRun = args.includes("--dry-run");
  const isScheduledRun = args.includes("--scheduled-run");
  const isForce = args.includes("--force");
  const roundIdx = args.indexOf("--round");
  const roundArg = roundIdx >= 0 ? args[roundIdx + 1] : "auto";

  const nowThDateObj = new Date(Date.now() + 7 * 3600 * 1000);
  const thDateStr = nowThDateObj.toISOString().slice(0, 10);
  const nowThHour = nowThDateObj.getUTCHours();
  const nowThMin = nowThDateObj.getUTCMinutes();
  const nowThDecimal = nowThHour + nowThMin / 60;

  const edition =
    roundArg === "morning" || roundArg === "evening"
      ? roundArg
      : nowThHour >= 4 && nowThHour < 14
        ? "morning"
        : "evening";

  const slotKey = `${thDateStr}_${edition}`;
  const history = loadHistory();

  if (isScheduledRun && !isForce) {
    const inMorningWindow = nowThDecimal >= 6.4 && nowThDecimal <= 9.6; // 06:24 - 09:36 น.
    const inEveningWindow = nowThDecimal >= 17.4 && nowThDecimal <= 20.6; // 17:24 - 20:36 น.
    if (!inMorningWindow && !inEveningWindow) {
      console.log(
        `⏰ [Time-Window Guard] เวลาไทยปัจจุบัน ${String(nowThHour).padStart(2, "0")}:${String(nowThMin).padStart(2, "0")} น. อยู่นอกช่วงเวลาส่งข่าว (เช้า 06:30-09:30 / เย็น 17:30-20:30) -> ข้ามการทำงานเพื่อป้องกันการส่งผิดเวลา`
      );
      return;
    }
    if ((history.sent_slots || []).includes(slotKey)) {
      console.log(`⏭️ [Slot Lock] ข่าวรอบ ${slotKey} ถูกส่งเข้า LINE OA ไปเรียบร้อยแล้ว -> ข้ามการส่งซ้ำ`);
      return;
    }
  } else if (!isForce && (history.sent_slots || []).includes(slotKey) && args.includes("--respect-slot")) {
    console.log(`⏭️ [Slot Lock] ข่าวรอบ ${slotKey} ถูกส่งเข้า LINE OA ไปเรียบร้อยแล้ว -> ข้ามการส่งซ้ำ`);
    return;
  }

  const rotatedTheories = selectRotatedTheories(history);
  console.log(
    "🔄 ทฤษฎีการเรียนรู้ที่หมุนเวียนมาใช้ในรอบนี้:",
    rotatedTheories.map((t) => t.id).join(", ")
  );

  const [newsByCategory, marketSnapshot] = await Promise.all([
    fetchAllNews(history),
    fetchMarketSnapshot(),
  ]);
  const digest = await analyzeWithGeminiOrFallback(
    newsByCategory,
    edition,
    rotatedTheories,
    marketSnapshot
  );

  const cardsWithIds = updateKnowledgeArchive(digest, edition);
  const todayVocab = updateVocabArchive(digest.english_vocab, edition);
  const thDayOfWeek = nowThDateObj.getUTCDay(); // 0 = Sunday
  const includeWeekly = args.includes("--weekly") || (thDayOfWeek === 0 && edition === "evening");
  let totalVocabCount = todayVocab.length;
  try {
    totalVocabCount = JSON.parse(fs.readFileSync(VOCAB_JSON_FILE, "utf-8")).length;
  } catch {}

  const summaryCarousel = {
    type: "flex",
    altText: includeWeekly
      ? "🗓️ Market Pulse + ศัพท์ข่าว 3 คำ + Weekly Sunday Wrap-up"
      : "📈 Market Pulse + ศัพท์อังกฤษจากข่าว 3 คำพร้อมเสียงอ่าน",
    contents: {
      type: "carousel",
      contents: [
        buildMarketSnapshotBubble(marketSnapshot, edition),
        buildVocabBubble(todayVocab, edition),
        ...(includeWeekly ? [buildWeeklyWrapupBubble(totalVocabCount)] : []),
        buildKnowledgeHubBubble(),
      ],
    },
  };

  const newsCarousel = {
    type: "flex",
    altText: "🤖📰 ข่าวเด่น 6 หมวด: การเงิน, Tech & AI, การศึกษา, การเมืองไทย, สังคม และโลก",
    contents: {
      type: "carousel",
      contents: cardsWithIds.map((c) => buildBubble(c, edition, c.card_id)),
    },
  };

  fs.writeFileSync(
    "latest_flex_payload.json",
    JSON.stringify([summaryCarousel, newsCarousel], null, 2),
    "utf-8"
  );

  // บันทึกประวัติข่าวและทฤษฎีที่ใช้ในรอบนี้เพื่อไม่ให้รอบหน้าซ้ำ
  history.used_urls = [
    ...(history.used_urls || []),
    ...cardsWithIds.map((c) => c.source_url).filter(Boolean),
  ];
  history.used_titles = [
    ...(history.used_titles || []),
    ...cardsWithIds.map((c) => c.headline).filter(Boolean),
  ];
  history.last_theory_ids = rotatedTheories.map((t) => t.id);
  if (isDryRun) {
    saveHistory(history);
    console.log("🧪 [โหมดทดสอบ --dry-run] ข้ามขั้นตอนการส่งเข้า LINE OA");
    return;
  }

  const lineToken = (process.env.LINE_CHANNEL_ACCESS_TOKEN || "").trim();
  if (!lineToken || lineToken === "your_line_channel_access_token_here") {
    throw new Error("กรุณาใส่ LINE_CHANNEL_ACCESS_TOKEN ในไฟล์ .env ก่อนส่งเข้า LINE OA จริง");
  }

  const res = await fetch("https://api.line.me/v2/bot/message/broadcast", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${lineToken}`,
    },
    body: JSON.stringify({
      messages: [{ type: "text", text: digest.greeting_message }, summaryCarousel, newsCarousel],
    }),
  });
  if (!res.ok) {
    throw new Error(`ส่งเข้า LINE OA ไม่สำเร็จ (${res.status}): ${await res.text()}`);
  }
  history.sent_slots = Array.from(new Set([...(history.sent_slots || []), slotKey]));
  saveHistory(history);
  console.log(`🎉 ส่งการ์ดข่าวรอบ ${slotKey} พร้อมปุ่มคลังความรู้ทฤษฎีเข้า LINE Official Account สำเร็จเรียบร้อย!`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
