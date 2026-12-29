// Reads the Airbnb iCal export (secret env var) and returns only blocked
// date ranges, so guests see availability without the private link leaking.
module.exports = async (req, res) => {
  const url = process.env.AIRBNB_ICAL_URL;
  if (!url) return res.status(500).json({ error: 'calendar not configured' });
  try {
    const r = await fetch(url, { headers: { 'User-Agent': 'RitzHospitality/1.0' } });
    if (!r.ok) throw new Error('upstream ' + r.status);
    const text = (await r.text()).replace(/\r\n[ \t]/g, '');
    const blocked = [];
    for (const ev of text.split('BEGIN:VEVENT').slice(1)) {
      const s = ev.match(/DTSTART[^:\r\n]*:(\d{8})/);
      const e = ev.match(/DTEND[^:\r\n]*:(\d{8})/);
      if (!s) continue;
      const fmt = d => d.slice(0,4)+'-'+d.slice(4,6)+'-'+d.slice(6,8);
      blocked.push({ start: fmt(s[1]), end: e ? fmt(e[1]) : fmt(s[1]) });
    }
    res.setHeader('Cache-Control', 's-maxage=1800, stale-while-revalidate=3600');
    res.status(200).json({ blocked, updated: new Date().toISOString() });
  } catch (err) {
    res.status(502).json({ error: 'calendar unavailable' });
  }
};
