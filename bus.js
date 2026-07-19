// bus.js — Renders bus routes & timings modal from /api/college/bus
// Called by main.js when player enters the bus zone or clicks Bus Routes sidebar button

export async function renderBusRoutes(rootId) {
  const root = document.getElementById(rootId);
  if (!root) return;

  root.innerHTML = `
    <div style="padding:8px 0 16px;">
      <div style="display:flex;gap:10px;align-items:center;margin-bottom:16px;">
        <input type="text" id="bus-search-input"
          placeholder="Search boarding point (e.g. Trichy, Madurai...)"
          style="flex:1;background:rgba(0,255,255,0.06);border:1px solid rgba(0,255,255,0.25);
                 border-radius:8px;padding:10px 14px;color:#e0f7ff;font-size:13px;outline:none;" />
        <button id="bus-search-btn" class="btn-neon" style="padding:10px 18px;font-size:12px;">Search</button>
        <button id="bus-reset-btn" class="btn-neon secondary" style="padding:10px 14px;font-size:12px;">All</button>
      </div>
      <div id="bus-routes-list">
        <div class="loader-status" style="text-align:center;padding:24px;">Loading bus routes...</div>
      </div>
    </div>`;

  const fetchAndRender = async (query = '') => {
    const listEl = document.getElementById('bus-routes-list');
    try {
      const url = query ? `/api/college/bus?q=${encodeURIComponent(query)}` : '/api/college/bus';
      const res = await fetch(url);
      const data = await res.json();

      if (!data.routes || data.routes.length === 0) {
        listEl.innerHTML = `<p style="color:var(--neon-cyan);text-align:center;padding:24px;">No routes found for "${query}"</p>`;
        return;
      }

      listEl.innerHTML = `
        <div style="overflow-x:auto;">
          <table style="width:100%;border-collapse:collapse;font-size:13px;">
            <thead>
              <tr style="border-bottom:1px solid rgba(0,255,255,0.2);">
                <th style="padding:10px 12px;text-align:left;color:var(--neon-cyan);font-weight:600;white-space:nowrap;">S.No</th>
                <th style="padding:10px 12px;text-align:left;color:var(--neon-cyan);font-weight:600;white-space:nowrap;">Route Code</th>
                <th style="padding:10px 12px;text-align:left;color:var(--neon-cyan);font-weight:600;">Boarding Point</th>
                <th style="padding:10px 12px;text-align:right;color:var(--neon-cyan);font-weight:600;white-space:nowrap;">Annual Fare (₹)</th>
              </tr>
            </thead>
            <tbody>
              ${data.routes.map((r, i) => `
                <tr style="border-bottom:1px solid rgba(255,255,255,0.05);transition:background 0.15s;"
                    onmouseover="this.style.background='rgba(0,255,255,0.05)'"
                    onmouseout="this.style.background='transparent'">
                  <td style="padding:9px 12px;color:rgba(255,255,255,0.5);">${r.sno || i + 1}</td>
                  <td style="padding:9px 12px;color:var(--neon-purple,#c084fc);font-weight:600;">${r.route_code || '—'}</td>
                  <td style="padding:9px 12px;color:#e0f7ff;">${r.boarding_point}</td>
                  <td style="padding:9px 12px;text-align:right;color:#4ade80;font-weight:600;">₹${r.bus_fare_inr}</td>
                </tr>`).join('')}
            </tbody>
          </table>
          <p style="margin-top:12px;font-size:11px;color:rgba(255,255,255,0.4);text-align:center;">
            ${data.routes.length} routes shown — Fares are annual rates
          </p>
        </div>`;
    } catch (err) {
      listEl.innerHTML = `<p style="color:#f87171;text-align:center;padding:24px;">Failed to load bus routes. Please try again.</p>`;
      console.error('Bus routes fetch error:', err);
    }
  };

  await fetchAndRender();

  document.getElementById('bus-search-btn').addEventListener('click', () => {
    const q = document.getElementById('bus-search-input').value.trim();
    fetchAndRender(q);
  });

  document.getElementById('bus-search-input').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const q = e.target.value.trim();
      fetchAndRender(q);
    }
  });

  document.getElementById('bus-reset-btn').addEventListener('click', () => {
    document.getElementById('bus-search-input').value = '';
    fetchAndRender();
  });
}
