// "Suggest": pin a spot on the map and ask for something to be added or put right.
// Requests go straight to a Supabase table that the public key may insert into and not read (supabase/requests.sql).
const API = 'https://ehfxajrloencoluomkwc.supabase.co/rest/v1/seattle_requests';
const KEY = 'sb_publishable__Wxlfj7v7MUQ2Jg8uc7dkQ_jW1Bnzje'; // publishable: safe to ship, insert-only by policy
const KINDS = [['building', 'A building or landmark'], ['land', 'Land or water changing (regrade, fill, shoreline)'], ['event', 'A historical event'], ['transport', 'Ships, rail, roads or transit'], ['correction', 'A correction'], ['other', 'Something else']];

export function createRequests({ map, getYear, onChange, pause }) {
  const btn = document.getElementById('suggest'), panel = document.getElementById('request'), hint = document.getElementById('request-hint');
  let mode = 'off', pin = null, lastSent = 0; // off | pick | form
  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function set(m) {
    mode = m;
    btn.setAttribute('aria-pressed', String(m !== 'off'));
    hint.hidden = m !== 'pick'; panel.hidden = m !== 'form';
    map.getCanvas().style.cursor = m === 'pick' ? 'crosshair' : '';
    if (m === 'off') pin = null;
    onChange();
  }
  function form() {
    panel.innerHTML = `<button class="close" type="button" aria-label="Close">×</button><h2>Suggest an addition</h2>
<div class="where"></div>
<form novalidate>
<label>What is it?<select name="kind">${KINDS.map(([v, t]) => `<option value="${v}">${esc(t)}</option>`).join('')}</select></label>
<label>What should the map show here?<textarea name="body" rows="4" maxlength="2000" required placeholder="What happened or stood here, and what you would like to see animated or put right."></textarea></label>
<div class="row"><label>Year<input name="year" type="number" min="1700" max="2100" step="1"></label><label class="grow">A source, if you have one<input name="source" maxlength="500" placeholder="link, book, archive"></label></div>
<div class="row"><label class="grow">Your name (optional)<input name="name" maxlength="80" autocomplete="name"></label><label class="grow">Email, if you want a reply (optional)<input name="contact" type="email" maxlength="160" autocomplete="email"></label></div>
<input name="website" class="hp" tabindex="-1" autocomplete="off" aria-hidden="true">
<div class="foot"><span class="msg" role="status"></span><button type="button" data-a="move">Move the pin</button><button type="submit">Send</button></div>
<p class="fine">Sent privately to the map’s author; nothing is published. Your name and email are only used to reply.</p>
</form>`;
    panel.querySelector('.where').textContent = `${Math.abs(pin.lat).toFixed(4)}° N, ${Math.abs(pin.lon).toFixed(4)}° W`;
    const f = panel.querySelector('form'), msg = panel.querySelector('.msg');
    f.year.value = Math.floor(getYear());
    f.oninput = () => (msg.textContent = '');
    panel.querySelector('.close').onclick = () => set('off');
    panel.querySelector('[data-a="move"]').onclick = () => set('pick');
    f.onsubmit = async (e) => {
      e.preventDefault();
      const body = f.body.value.trim(), year = Number(f.year.value);
      if (body.length < 8) { msg.textContent = 'Say a little more about what you would like to see.'; f.body.focus(); return; }
      if (f.contact.value && !f.contact.checkValidity()) { msg.textContent = 'That email address does not look right.'; f.contact.focus(); return; }
      if (f.website.value) { done(); return; } // a bot filled the hidden field
      if (Date.now() - lastSent < 20000) { msg.textContent = 'One moment — you just sent one.'; return; }
      const send = f.querySelector('[type=submit]'); send.disabled = true; msg.textContent = 'Sending…';
      const row = { lon: +pin.lon.toFixed(6), lat: +pin.lat.toFixed(6), view_year: +getYear().toFixed(3), zoom: +map.getZoom().toFixed(2), kind: f.kind.value, body,
        year: f.year.value && year >= 1700 && year <= 2100 ? year : null, source: f.source.value.trim() || null, name: f.name.value.trim() || null, contact: f.contact.value.trim() || null };
      try {
        const r = await fetch(API, { method: 'POST', headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify(row) });
        if (!r.ok) throw new Error((await r.text()).includes('too many') ? 'busy' : `status ${r.status}`);
        lastSent = Date.now(); done();
      } catch (err) {
        send.disabled = false;
        msg.textContent = err.message === 'busy' ? 'The suggestion box is full for today. Please try again tomorrow.' : 'That did not go through. Check your connection and try again.';
      }
    };
    f.body.focus();
  }
  function done() {
    panel.innerHTML = '<button class="close" type="button" aria-label="Close">×</button><h2>Thank you</h2><p>Your suggestion has been sent.</p><div class="foot"><button type="button" data-a="again">Suggest another</button></div>';
    panel.querySelector('.close').onclick = () => set('off');
    panel.querySelector('[data-a="again"]').onclick = () => set('pick');
  }
  btn.addEventListener('click', () => { if (mode === 'off') { pause(); set('pick'); } else set('off'); });
  map.on('click', (e) => { if (mode !== 'pick') return; pin = { lon: e.lngLat.lng, lat: e.lngLat.lat }; set('form'); form(); });
  return { get pin() { return pin; }, get active() { return mode !== 'off'; }, close() { if (mode !== 'off') set('off'); } };
}
