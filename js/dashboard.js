// dashboard.js -- rendering + interactions.
// Sparkline, category bars, the query log (search + dropdown filters),
// the error modal, and the two "Export Excel" buttons.
// Depends on data.js (categories, log, ET_CLASS, avatarColor, initials)
// and xlsx.js (downloadXlsx, todayStamp).

// ---------- Render: sparkline ----------
  (function(){
    const data = [62,58,71,80,66,49,40, 88,92,103,110,97,71,58, 120,131,118,140,150,99,78, 145,160,152,170,181,120,95];
    const max = Math.max(...data);
    const el = document.getElementById('spark');
    el.innerHTML = data.map((v,i)=>{
      const hi = i >= data.length-7 ? ' class="hi"' : '';
      return `<span${hi} style="height:${Math.max(12,Math.round(v/max*100))}%"></span>`;
    }).join('');
  })();

  // ---------- Render: categories ----------
  (function(){
    const max = Math.max(...categories.map(c=>c.count));
    const total = categories.reduce((s,c)=>s+c.count,0);
    document.getElementById('cat-list').innerHTML = categories.map(c=>`
      <div class="cat">
        <div class="cat-top">
          <span class="cat-name">${c.name}</span>
          <span class="cat-val tnum">${c.count.toLocaleString()}<span>${Math.round(c.count/total*100)}%</span></span>
        </div>
        <div class="bar"><i style="width:${Math.round(c.count/max*100)}%"></i></div>
      </div>`).join('');
  })();

  // ---------- Render: query log ----------
  const logBody = document.getElementById('log-body');
  let logStatus = 'all';   // 'all' | 'ok' | 'err:<label>'
  let logDesg = 'all';
  let logQuery = '';

  // Returns the log rows that match the current search text + filters.
  // (Shared by the table renderer AND the Excel export, so they always agree.)
  function getFilteredLog(){
    const q = logQuery.trim().toLowerCase();
    return log.filter(r=>{
      if(logDesg!=='all' && r.dept!==logDesg) return false;
      if(logStatus==='ok' && r.status!=='ok') return false;
      if(logStatus.startsWith('err:')){
        const lbl = logStatus.slice(4);
        if(r.status!=='err' || r.errLabel!==lbl) return false;
      }
      if(q && !(`${r.user} ${r.dept} ${r.prompt}`.toLowerCase().includes(q))) return false;
      return true;
    });
  }

  function renderLog(){
    const rows = getFilteredLog();
    if(!rows.length){
      logBody.innerHTML = `<tr><td colspan="5" style="text-align:center;padding:36px;color:var(--ink-3);">No matching queries.</td></tr>`;
      return;
    }
    logBody.innerHTML = rows.map(r=>{
      const statusBadge = r.status==='ok'
        ? `<span class="badge ok"><span class="bd"></span>Answered</span>`
        : `<span class="badge err"><span class="bd"></span>${r.errLabel}</span>`;
      return `<tr class="${r.status==='err'?'row-link':''}" ${r.status==='err'?'data-err="1"':''}>
        <td><div class="u-name">${r.user}</div></td>
        <td><span class="desg-pill">${r.dept}</span></td>
        <td class="prompt-cell"><span class="q">${escapeHtml(r.prompt)}</span></td>
        <td class="t-time">${r.time}</td>
        <td>${statusBadge}</td>
      </tr>`;
    }).join('');
    // error rows open modal
    logBody.querySelectorAll('tr[data-err]').forEach(tr=>{
      tr.addEventListener('click', ()=> openModal());
    });
  }

  function escapeHtml(s){ return s.replace(/[&<>"]/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); }

  // ---------- Header dropdown filters ----------
  const CK = `<svg class="ck" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M5 12l5 5L20 7"/></svg>`;

  const desigs = [...new Set(log.map(r=>r.dept))].sort();
  const errLabels = [...new Set(log.filter(r=>r.status==='err').map(r=>r.errLabel))];

  function buildMenu(menuEl, options, getCurrent, onPick){
    function paint(){
      const cur = getCurrent();
      menuEl.innerHTML = options.map(o=>
        `<button type="button" data-v="${o.value}" class="${o.value===cur?'sel':''}">${o.label}${CK}</button>`
      ).join('');
    }
    paint();
    menuEl.addEventListener('click', e=>{
      const b = e.target.closest('button'); if(!b) return;
      onPick(b.dataset.v);
      paint();
      closeMenus();
    });
    return paint;
  }

  const desgBtn = document.getElementById('th-desg');
  const statusBtn = document.getElementById('th-status');
  const desgMenu = document.getElementById('menu-desg');
  const statusMenu = document.getElementById('menu-status');

  const repaintDesg = buildMenu(
    desgMenu,
    [{value:'all', label:'All designations'}, ...desigs.map(d=>({value:d, label:d}))],
    ()=>logDesg,
    v=>{ logDesg=v; desgBtn.classList.toggle('filtered', v!=='all'); renderLog(); }
  );

  const statusOptions = [
    {value:'all', label:'All statuses'},
    {value:'ok', label:'Answered'},
    ...errLabels.map(l=>({value:'err:'+l, label:l}))
  ];
  const repaintStatus = buildMenu(
    statusMenu, statusOptions, ()=>logStatus,
    v=>{ logStatus=v; statusBtn.classList.toggle('filtered', v!=='all'); renderLog(); }
  );

  function closeMenus(){
    [desgMenu, statusMenu].forEach(m=>m.classList.remove('open'));
    [desgBtn, statusBtn].forEach(b=>b.classList.remove('open-state'));
  }
  function toggleMenu(btn, menu){
    const isOpen = menu.classList.contains('open');
    closeMenus();
    if(!isOpen){ menu.classList.add('open'); btn.classList.add('open-state'); }
  }
  desgBtn.addEventListener('click', e=>{ e.stopPropagation(); toggleMenu(desgBtn, desgMenu); });
  statusBtn.addEventListener('click', e=>{ e.stopPropagation(); toggleMenu(statusBtn, statusMenu); });
  document.addEventListener('click', e=>{ if(!e.target.closest('.th-drop')) closeMenus(); });

  document.getElementById('log-search').addEventListener('input', e=>{ logQuery = e.target.value; renderLog(); });
  renderLog();

  // ---------- Render: error modal ----------
  const errList = document.getElementById('err-list');
  const errors = log.filter(r=>r.status==='err');
  let errQuery = '';

  // Returns the error rows matching the modal's search box (shared with export).
  function getFilteredErrors(){
    const q = errQuery.trim().toLowerCase();
    return errors.filter(r=> !q || `${r.user} ${r.dept} ${r.prompt} ${r.errMsg} ${r.errLabel}`.toLowerCase().includes(q));
  }

  function renderErrors(){
    const rows = getFilteredErrors();
    if(!rows.length){
      errList.innerHTML = `<div class="err-empty">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
        <div>No errors match your search.</div></div>`;
      return;
    }
    errList.innerHTML = rows.map(r=>{
      const c = avatarColor(r.user);
      return `<div class="err-card">
        <div class="err-card-head">
          <span class="err-type ${ET_CLASS[r.errType]}">${r.errLabel}</span>
          <div class="err-meta">
            <span class="who"><span class="avatar" style="background:${c}">${initials(r.user)}</span>${r.user} · ${r.dept}</span>
            <span>${r.time}</span>
          </div>
        </div>
        <div class="err-body">
          <div>
            <div class="field-label"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>Prompt that failed</div>
            <div class="prompt-box">"${escapeHtml(r.prompt)}"</div>
          </div>
          <div>
            <div class="field-label"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/></svg>Error message</div>
            <div class="error-box">${escapeHtml(r.errMsg)}</div>
          </div>
        </div>
      </div>`;
    }).join('');
  }

  // ---------- Modal open/close ----------
  const overlay = document.getElementById('overlay');
  function openModal(){ overlay.classList.add('open'); document.body.style.overflow='hidden'; renderErrors(); }
  function closeModal(){ overlay.classList.remove('open'); document.body.style.overflow=''; }

  document.getElementById('open-errors').addEventListener('click', openModal);
  document.getElementById('close-modal').addEventListener('click', closeModal);
  overlay.addEventListener('click', e=>{ if(e.target===overlay) closeModal(); });
  document.addEventListener('keydown', e=>{ if(e.key==='Escape' && overlay.classList.contains('open')) closeModal(); });
  document.getElementById('err-search').addEventListener('input', e=>{ errQuery=e.target.value; renderErrors(); });

  // export buttons (static feedback)
  function flash(btn, txt){ const o=btn.innerHTML; btn.innerHTML = txt; setTimeout(()=>btn.innerHTML=o, 1400); }

  

// "Export Excel" on the query log: one spreadsheet row per visible log row,
  // each field in its own column (respects the search box + the filters).
  document.getElementById('export-log').addEventListener('click', e=>{
    try {
      const rows = getFilteredLog().map(r=>[
        r.user, r.dept, r.prompt, r.time,
        r.status === 'ok' ? 'Answered' : r.errLabel,
        r.status === 'err' ? (r.errMsg || '') : ''
      ]);
      downloadXlsx('AskHR-query-log-' + todayStamp() + '.xlsx', 'Query log',
        ['User', 'Designation', 'Prompt', 'Time', 'Status', 'Error detail'], rows);
      flash(e.currentTarget, '✓ Exported');
    } catch(err){ console.error('Export failed:', err); flash(e.currentTarget, '⚠ Failed'); }
  });

  // "Export Excel" inside the error pop-up (respects the pop-up's search box).
  document.getElementById('export-errors').addEventListener('click', e=>{
    try {
      const rows = getFilteredErrors().map(r=>[
        r.errLabel, r.user, r.dept, r.time, r.prompt, (r.errMsg || '')
      ]);
      downloadXlsx('AskHR-error-log-' + todayStamp() + '.xlsx', 'Error log',
        ['Error type', 'User', 'Designation', 'Time', 'Prompt', 'Error message'], rows);
      flash(e.currentTarget, '✓ Exported');
    } catch(err){ console.error('Export failed:', err); flash(e.currentTarget, '⚠ Failed'); }
  });
