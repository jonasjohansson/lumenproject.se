/* Accent colour for the whole site, taken from the upcoming event's artwork (the
   image the home hero leads with), so links, badges and the newsletter pill pick
   up each new poster by themselves. Among the artwork's light, saturated pixels it
   takes the per-channel median, then checks it reads on the dark page and carries
   dark text; when there is no artwork, or no colour passes, it returns "" and the
   white accent in style.css stays. */
const path = require("path");
const sharp = require("sharp");
const lumen = require("./lumen.js");

const PAPER = [10, 11, 17];   // --paper
const lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
const lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const hex = (rgb) => "#" + rgb.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
const median = (a) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };

module.exports = async function () {
  const ev = lumen().nextEvent;
  const src = ev && ev.LeadURL;
  if (!src || /^https?:\/\//.test(src)) return { color: "" };
  try {
    const file = path.join(__dirname, "..", String(src).replace(/^\/+/, ""));
    const { data, info } = await sharp(file).resize(96, 96, { fit: "inside" }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const pick = [[], [], []];
    for (let i = 0; i < data.length; i += info.channels) {
      const r = data[i], g = data[i + 1], b = data[i + 2];
      const max = Math.max(r, g, b) / 255, min = Math.min(r, g, b) / 255, l = (max + min) / 2;
      const s = max === min ? 0 : (max - min) / (1 - Math.abs(2 * l - 1));
      if (l >= 0.45 && l <= 0.8 && s >= 0.35) { pick[0].push(r); pick[1].push(g); pick[2].push(b); }
    }
    if (pick[0].length < (data.length / info.channels) * 0.01) return { color: "" };
    const rgb = pick.map(median);
    // one check covers both uses: --on-accent (text on a badge) is the paper colour
    if (contrast(rgb, PAPER) < 4.5) return { color: "" };
    return { color: hex(rgb) };
  } catch (e) {
    return { color: "" };
  }
};
