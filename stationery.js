// stationery.js — Renders stationery shop modal from /api/college/stationery
// Called by main.js when player opens the stationery shop or clicks sidebar button

export async function renderStationery(rootId) {
  const root = document.getElementById(rootId);
  if (!root) return;

  root.innerHTML = `
    <div style="padding:8px 0 16px;">
      <div style="background:rgba(0,255,255,0.04);border:1px solid rgba(0,255,255,0.15);
                  border-radius:10px;padding:12px 16px;margin-bottom:16px;">
        <p style="font-size:12px;color:rgba(255,255,255,0.55);margin:0;line-height:1.6;">
          📍 <strong style="color:var(--neon-cyan)">SCE Stationery Shop</strong> — Located near the main block entrance.<br>
          Items available during college hours (Mon–Sat, 8AM–5PM).<br>
          <span style="color:rgba(255,255,255,0.35);">Price A = Selling Price &nbsp;|&nbsp; Price B = Wholesale / Bulk Price</span>
        </p>
      </div>
      <div id="stationery-items-list">
        <div class="loader-status" style="text-align:center;padding:24px;">Loading stationery items...</div>
      </div>
    </div>`;

  try {
    const res = await fetch('/api/college/stationery');
    const data = await res.json();
    const listEl = document.getElementById('stationery-items-list');

    if (!data.items || data.items.length === 0) {
      listEl.innerHTML = `<p style="color:var(--neon-cyan);text-align:center;padding:24px;">No items in stationery database yet.</p>`;
      return;
    }

    // Group by category
    const grouped = {};
    for (const item of data.items) {
      const cat = item.category || 'General';
      if (!grouped[cat]) grouped[cat] = [];
      grouped[cat].push(item);
    }

    const categoryColors = {
      'Writing': '#60a5fa',
      'Paper': '#4ade80',
      'Drawing': '#f472b6',
      'Instruments': '#fb923c',
      'Files': '#a78bfa',
      'General': '#94a3b8',
    };

    listEl.innerHTML = Object.entries(grouped).map(([category, items]) => {
      const color = categoryColors[category] || '#94a3b8';
      return `
        <div style="margin-bottom:20px;">
          <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px;">
            <div style="width:3px;height:18px;background:${color};border-radius:2px;"></div>
            <h4 style="margin:0;font-size:13px;font-weight:700;color:${color};letter-spacing:1px;text-transform:uppercase;">${category}</h4>
            <span style="font-size:11px;color:rgba(255,255,255,0.3);">${items.length} items</span>
          </div>
          <div style="display:grid;gap:6px;">
            ${items.map(item => `
              <div style="display:grid;grid-template-columns:1fr auto auto;align-items:center;gap:12px;
                          background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.07);
                          border-radius:8px;padding:10px 14px;transition:background 0.15s;"
                   onmouseover="this.style.background='rgba(${color.startsWith('#6') ? '96,165,250' : '255,255,255'},0.06)'"
                   onmouseout="this.style.background='rgba(255,255,255,0.03)'">
                <div>
                  <div style="font-size:13px;color:#e0f7ff;font-weight:500;">${item.description}</div>
                  ${item.stock ? `<div style="font-size:11px;color:rgba(255,255,255,0.4);margin-top:2px;">${item.stock}</div>` : ''}
                </div>
                <div style="text-align:right;white-space:nowrap;">
                  <div style="font-size:13px;font-weight:700;color:#4ade80;">₹${item.price_a || '—'}</div>
                  <div style="font-size:10px;color:rgba(255,255,255,0.35);">Retail</div>
                </div>
                ${item.price_b ? `
                <div style="text-align:right;white-space:nowrap;">
                  <div style="font-size:13px;font-weight:700;color:#fb923c;">₹${item.price_b}</div>
                  <div style="font-size:10px;color:rgba(255,255,255,0.35);">Bulk</div>
                </div>` : '<div></div>'}
              </div>`).join('')}
          </div>
        </div>`;
    }).join('');
  } catch (err) {
    document.getElementById('stationery-items-list').innerHTML =
      `<p style="color:#f87171;text-align:center;padding:24px;">Failed to load stationery data. Please try again.</p>`;
    console.error('Stationery fetch error:', err);
  }
}
