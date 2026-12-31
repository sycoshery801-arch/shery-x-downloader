// SHERY X DOWNLOADER API — TikTok, Instagram, Facebook, Twitter/X, Pinterest, SoundCloud
// SHERY X DOWNLOADER

const DEVELOPER = "SHERY X DOWNLOADER";
const CONTACT = { whatsapp: "+923220966956", whatsapp_link: "https://wa.me/923220966956" };

const UA =
  "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/127.0.0.0 Mobile Safari/537.36";

function setCors(res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "*");
  res.setHeader("Access-Control-Max-Age", "86400");
  res.setHeader("Vary", "Origin");
}

function send(res, status, data) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  setCors(res);
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify({ developer: DEVELOPER, contact: CONTACT, ...data }, null, 2));
}

function detectPlatform(url) {
  if (/tiktok\.com/i.test(url)) return "tiktok";
  if (/instagram\.com/i.test(url)) return "instagram";
  if (/facebook\.com|fb\.watch/i.test(url)) return "facebook";
  if (/\b(twitter|x)\.com/i.test(url)) return "twitter";
  if (/pinterest\.|pin\.it/i.test(url)) return "pinterest";
  if (/soundcloud\.com/i.test(url)) return "soundcloud";
  return null;
}

function cleanQuality(q) {
  return String(q || "Standard").replace(/^[^\w]+/, "").trim() || "Standard";
}

async function fetchJson(url, options = {}, timeoutMs = 20000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const r = await fetch(url, { ...options, signal: controller.signal, redirect: "follow" });
    const text = await r.text();
    try {
      return { ok: r.ok, status: r.status, data: JSON.parse(text) };
    } catch {
      return { ok: false, status: r.status, data: null };
    }
  } finally {
    clearTimeout(timer);
  }
}

// TikTok: tikwm gives a direct video link (tested working).
async function viaTikwm(inputUrl) {
  const { data } = await fetchJson(
    `https://www.tikwm.com/api/?url=${encodeURIComponent(inputUrl)}`,
    {
      headers: {
        "User-Agent": UA,
        Accept: "application/json, text/plain, */*",
        Referer: "https://www.tikwm.com/",
        Origin: "https://www.tikwm.com",
      },
    }
  );
  if (!data || data.code !== 0 || !data.data || !data.data.play) return null;
  const d = data.data;
  const formats = [
    { quality: "Standard", type: "video", extension: "mp4", download_url: d.play },
  ];
  if (d.hdplay) {
    formats.unshift({ quality: "HD", type: "video", extension: "mp4", download_url: d.hdplay });
  }
  if (d.music) {
    formats.push({ quality: "Audio Only", type: "audio", extension: "mp3", download_url: d.music });
  }
  return {
    source: "tikwm",
    title: d.title || "TikTok Video",
    thumbnail: d.cover || null,
    author: d.author?.nickname || null,
    duration: d.duration ?? null,
    video: d.hdplay || d.play,
    video_hd: d.hdplay || null,
    music: d.music || null,
    formats,
  };
}

// Instagram / Facebook / TikTok fallback: savemedia fetch (tested working
// for all three). Its formats download through its download endpoint.
async function viaSavemedia(inputUrl) {
  const { data } = await fetchJson("https://savemedia.site/api/fetch.php", {
    method: "POST",
    headers: { "Content-Type": "application/json", "User-Agent": UA },
    body: JSON.stringify({ url: inputUrl }),
  });
  if (!data || !Array.isArray(data.formats) || data.formats.length === 0) return null;

  const formats = data.formats.map((f) => {
    const ext = f.ext || "mp4";
    const formatId = f.format_id || "best";
    return {
      quality: cleanQuality(f.quality),
      type: f.type || "video",
      extension: ext,
      download_url:
        `https://savemedia.site/api/download.php?url=${encodeURIComponent(inputUrl)}` +
        `&format=${encodeURIComponent(formatId)}&ext=${encodeURIComponent(ext)}`,
    };
  });

  return {
    source: "savemedia",
    title: data.title || "Video File",
    thumbnail: data.thumbnail || null,
    author: data.uploader || null,
    duration: data.duration || null,
    video: formats[0].download_url,
    formats,
  };
}

export default async function handler(req, res) {
  if (req.method === "OPTIONS") {
    setCors(res);
    res.statusCode = 204;
    return res.end();
  }

  const inputUrl = req.query?.url || new URL(req.url, "http://localhost").searchParams.get("url");

  if (!inputUrl) {
    return send(res, 400, {
      status: "error",
      message: "Missing url parameter",
      example: "/api/download?url=https://www.tiktok.com/@username/video/1234567890",
      supported: ["TikTok", "Instagram", "Facebook", "Twitter/X", "Pinterest", "SoundCloud"],
    });
  }

  const platform = detectPlatform(inputUrl);
  if (!platform) {
    return send(res, 400, {
      status: "error",
      message: "Unsupported URL. Supported platforms: TikTok, Instagram, Facebook, Twitter/X, Pinterest, SoundCloud",
      supported: ["TikTok", "Instagram", "Facebook", "Twitter/X", "Pinterest", "SoundCloud"],
    });
  }

  try {
    let result = null;
    if (platform === "tiktok") {
      result = await viaTikwm(inputUrl).catch(() => null);
    }
    if (!result) {
      result = await viaSavemedia(inputUrl).catch(() => null);
    }
    if (!result && platform === "tiktok") {
      // tikwm free limit is 1 request/second; one short retry helps.
      await new Promise((r) => setTimeout(r, 1200));
      result = await viaTikwm(inputUrl).catch(() => null);
    }

    if (!result) {
      return send(res, 200, {
        status: "error",
        platform,
        message:
          "Could not fetch this video. The link may be private, removed, or the source is temporarily unavailable.",
        original_url: inputUrl,
      });
    }

    return send(res, 200, {
      status: "success",
      platform,
      original_url: inputUrl,
      ...result,
    });
  } catch (err) {
    return send(res, 200, {
      status: "error",
      platform,
      message: "Something went wrong while fetching this video. Please try again.",
      original_url: inputUrl,
    });
  }
}
