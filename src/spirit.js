// The spirit: the owner's small hand in the world. The buttons ask the world clock (a GitHub workflow) to apply one
// act to the saved world; the page then waits for the new world and takes it up. The key is typed in by the owner and
// kept only in that browser; without it the button is hidden (open the page with ?spirit to set it up).
const SP_KEY = 'island.spirit';
const SP_RUN = 'https://api.github.com/repos/zacid/zab-world/actions/workflows/world.yml/dispatches';
let spToken = null, spWaiting = false, spNote = '';
try { spToken = localStorage.getItem(SP_KEY); } catch {}

function spiritSetup() {
  const btn = $('spiritbtn'), box = $('spirit');
  btn.hidden = !spToken && !new URLSearchParams(location.search).has('spirit');
  btn.onclick = () => { box.hidden = !box.hidden; btn.classList.toggle('on', !box.hidden); spiritDraw(); };
  $('spsave').onclick = () => {
    const t = $('sptoken').value.trim();
    if (!t) return;
    spToken = t; $('sptoken').value = '';
    try { localStorage.setItem(SP_KEY, t); } catch {}
    spNote = ''; spiritDraw();
  };
  $('spforget').onclick = () => { spToken = null; try { localStorage.removeItem(SP_KEY); } catch {} spNote = 'The key is forgotten.'; spiritDraw(); };
  $('spacts').onclick = (e) => { const b = e.target.closest('[data-act]'); if (b && !b.disabled) spiritSend(b.dataset.act); };
  setInterval(() => { if (!box.hidden) spiritDraw(); }, 5000);
}

function spiritDraw() {
  $('spkey').hidden = !!spToken;
  $('spacts').hidden = $('spforget').hidden = !spToken;
  let say = spNote;
  if (spToken && w) {
    const left = w.spirit ? S.SPIRIT_WAIT - (w.t - w.spirit.at) : 0;
    for (const b of $('spacts').querySelectorAll('[data-act]')) b.disabled = demo || spWaiting || !!S.spiritBlock(w, b.dataset.act);
    if (!say && demo) say = 'This is a demo world, so it cannot be touched.';
    if (!say && left > 0) { const m = Math.ceil((left * S.TICK_MS) / 60000); say = `You are resting. Again in ${m >= 60 ? `${Math.floor(m / 60)} h ` : ''}${m % 60} min.`; }
    if (!say) say = S.spiritBlock(w, 'rain') === 'wet' ? 'It is raining already. One act a day.' : 'One act a day. Choose well.';
  }
  $('spsay').textContent = say;
}

async function spiritSend(act) {
  const before = w.spirit ? w.spirit.n : 0;
  spWaiting = true; spNote = 'Sending…'; spiritDraw();
  try {
    const r = await fetch(SP_RUN, { method: 'POST', headers: { Authorization: `Bearer ${spToken}`, Accept: 'application/vnd.github+json' }, body: JSON.stringify({ ref: 'main', inputs: { act } }) });
    if (!r.ok) throw new Error(r.status === 401 || r.status === 403 || r.status === 404 ? 'The key was refused. Forget it and paste a new one.' : `GitHub said no (${r.status}).`);
    spNote = 'On its way. The island will feel it in a minute or two.'; spiritDraw();
    for (let i = 0; i < 30; i++) {
      await new Promise((ok) => setTimeout(ok, 10000));
      try {
        const sum = await (await fetch(`world/summary.json?t=${Date.now()}`, { cache: 'no-store' })).json();
        if ((sum.acts || 0) <= before) continue;
        if (sum.version > S.SIM_VERSION) return location.reload();
        const next = S.migrate(await (await fetch(`world/state.json?t=${Date.now()}`, { cache: 'no-store' })).json());
        if (!next.spirit || next.spirit.n <= before) continue;
        w = next; lastTerrTick = -1; popups = [];
        spWaiting = false; spNote = 'Done. Look at the chronicle.'; spiritDraw();
        setTimeout(() => { spNote = ''; }, 60000);
        return;
      } catch {} // a site halfway through publishing: ask again
    }
    spNote = 'Nothing came of it. The clock may have been busy, so try again.';
  } catch (e) {
    spNote = e.message || 'Could not reach GitHub.';
  }
  spWaiting = false; spiritDraw();
}

// what the eye can find on the island for an hour after an act: a ring where a gift lies, the falling star, the white hind
function spiritMarks(now) {
  const P = w.spirit;
  if (!P || (w.t - P.at) * S.TICK_MS > 3600000) return;
  const u = dpr, [x, y] = screenOf(P.x, P.y);
  ctx.save();
  if (P.k === 'timber' || P.k === 'grain' || P.k === 'amber') {
    const q = (now / 1600) % 1;
    ctx.strokeStyle = `rgba(255,214,110,${(1 - q).toFixed(3)})`; ctx.lineWidth = 2 * u;
    ctx.beginPath(); ctx.ellipse(x, y, (5 + 18 * q) * u, (3 + 10 * q) * u, 0, 0, 7); ctx.stroke();
    ctx.fillStyle = '#ffd66e';
    ctx.beginPath(); ctx.moveTo(x, y - 7 * u); ctx.lineTo(x + 5 * u, y - 2 * u); ctx.lineTo(x, y + 3 * u); ctx.lineTo(x - 5 * u, y - 2 * u); ctx.fill();
  } else if (P.k === 'star') {
    const q = (now % 14000) / 4000; // four seconds across the sky, every fourteen
    if (q < 1) {
      const sx = cv.width * (0.12 + 0.7 * q), sy = cv.height * (0.14 + 0.2 * q);
      const g = ctx.createLinearGradient(sx - 120 * u, sy - 34 * u, sx, sy);
      g.addColorStop(0, 'rgba(140,255,190,0)'); g.addColorStop(1, 'rgba(235,255,245,.95)');
      ctx.strokeStyle = g; ctx.lineWidth = 2.5 * u;
      ctx.beginPath(); ctx.moveTo(sx - 120 * u, sy - 34 * u); ctx.lineTo(sx, sy); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(sx, sy, 3 * u, 0, 7); ctx.fill();
    }
  } else if (P.k === 'hind') {
    const bob = Math.sin(now / 700) * u;
    ctx.shadowColor = '#fff'; ctx.shadowBlur = 12 * u; ctx.fillStyle = '#f6f8ff';
    ctx.fillRect(x - 6 * u, y - 9 * u, 11 * u, 5 * u);                 // body
    ctx.fillRect(x + 3 * u, y - 15 * u + bob, 3 * u, 7 * u);           // neck
    ctx.fillRect(x + 3 * u, y - 17 * u + bob, 6 * u, 3 * u);           // head
    for (const lx of [-6, -3, 1, 3]) ctx.fillRect(x + lx * u, y - 4 * u, 1.5 * u, 5 * u);
  }
  ctx.restore();
}
