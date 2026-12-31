# SHERY X DOWNLOADER — TikTok, Instagram, Facebook, Twitter/X, Pinterest, SoundCloud

Contact (WhatsApp): [+923220966956](https://wa.me/923220966956)

Sirf API hai, website/index.html nahi hai. Kisi bhi bot, web ya app se
istemal kar sakte hain — CORS open hai (`Access-Control-Allow-Origin: *`),
OPTIONS preflight bhi handle hota hai, koi CORS issue nahi hoga.

## Files

- `api/download.js` — Vercel serverless API (asal code)
- `package.json`, `vercel.json` — Vercel settings (koi library install nahi karni)

Har response mein lazmi aata hai:

- `developer: "SHERY X DOWNLOADER"`
- `contact`: WhatsApp number `+923220966956` aur `wa.me` link

## GitHub + Vercel deploy

1. GitHub par naya repository banao, is zip ki saari files upload karo
   (`api` folder ke andar `download.js` hona chahiye, structure na badlo).
2. vercel.com → **Add New → Project** → repository **Import** → **Deploy**.
3. Koi setting nahi badalni. Deploy ke baad Vercel link dega, masalan
   `https://shery-x-downloader.vercel.app`

## API istemal

```
https://aapki-site.vercel.app/api/download?url=VIDEO_LINK
```

Masalan:

```
https://aapki-site.vercel.app/api/download?url=https://www.tiktok.com/@tiktok/video/7106594312292453675
```

Response mein `status`, `platform`, `title`, `thumbnail`, `author`,
`video` (best download link) aur `formats` aate hain, saath mein
`developer` aur `contact` bhi.

## Sachai wali baat

- Purana test note (26 Dec 2026, rebrand se pehle): TikTok, Instagram, Facebook, Twitter/X,
  Pinterest, SoundCloud pass. Vimeo, Dailymotion, Reddit, Snapchat fail
  (login/auth), supported list mein nahi — un par API saaf error degi.
- Free third-party services hain, kabhi slow/band ho sakti hain; API
  saaf JSON error degi, hang nahi hogi. Private video nahi ayega.
