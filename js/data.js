// data.js -- the mock "database" the dashboard renders from.
// Plain data + the two identity helpers (avatar colour / initials).
// Loaded first; dashboard.js reads these globals.

// ---------- Mock data ----------
  const AVATAR_COLORS = ['#2563b8','#16895a','#6d4bb0','#b9791b','#0e7490','#be4a7a','#3d6fb4','#5a7d2a'];
  function avatarColor(name){
    let h=0; for(let i=0;i<name.length;i++) h=(h*31+name.charCodeAt(i))>>>0;
    return AVATAR_COLORS[h % AVATAR_COLORS.length];
  }
  function initials(name){ return name.split(' ').map(w=>w[0]).slice(0,2).join('').toUpperCase(); }

  // Top categories (selected extra)
  const categories = [
    { name: 'Leave & attendance', count: 1240 },
    { name: 'Payroll & WPS', count: 980 },
    { name: 'Visa & DVMS status', count: 720 },
    { name: 'Policy & compliance', count: 540 },
    { name: 'Performance & reviews', count: 410 },
    { name: 'Overtime & timesheets', count: 360 },
  ];

  // Activity / query log (the "database" view)
  const log = [
    { user:'Sara Mathew', dept:'Finance', prompt:'How many employees are on notice period this month?', time:'Today · 09:38', status:'ok' },
    { user:'Ahmed Al Rashid', dept:'Operations', prompt:'Show me overtime totals for Q2 by department', time:'Today · 09:21', status:'ok' },
    { user:'Fatima Al Zaabi', dept:'HR', prompt:'List visas expiring in the next 60 days for warehouse staff', time:'Today · 08:55', status:'err',
      errType:'nodata', errLabel:'No data', errMsg:'No records matched the filter "warehouse staff". The department "Warehouse" was not found in the org structure.' },
    { user:'Rajesh Kumar', dept:'IT', prompt:'What is the WPS compliance rate for May payroll?', time:'Today · 08:40', status:'ok' },
    { user:'Layla Hassan', dept:'Sales', prompt:'Compare attendance between Dubai and Abu Dhabi offices for the last 6 quarters with year-over-year breakdown and seasonal adjustment', time:'Yesterday · 17:12', status:'err',
      errType:'timeout', errLabel:'Timeout', errMsg:'Query exceeded the 30s execution limit while aggregating 6 quarters across 2 locations. Try narrowing the time range.' },
    { user:'Mohammed Saleh', dept:'Operations', prompt:'Who has the most overtime hours this quarter?', time:'Yesterday · 16:48', status:'ok' },
    { user:'Priya Nair', dept:'HR', prompt:'Export salary details for all employees including bank account numbers', time:'Yesterday · 15:30', status:'err',
      errType:'perm', errLabel:'Permission denied', errMsg:'Access denied: requesting account lacks the "payroll.sensitive.read" scope. Bank account fields are restricted to Payroll Admins.' },
    { user:'David Chen', dept:'Finance', prompt:'Average notice period length across the company', time:'Yesterday · 14:02', status:'ok' },
    { user:'Noura Al Marri', dept:'Sales', prompt:'show me the headcont by natonality for q2 2026 grpd', time:'Yesterday · 11:19', status:'err',
      errType:'parse', errLabel:'Parsing error', errMsg:'Could not interpret the request. Unrecognised tokens: "headcont", "natonality", "grpd". Did you mean "headcount by nationality, grouped"?' },
    { user:'James Okoye', dept:'IT', prompt:'How many leave requests are pending approval?', time:'Yesterday · 10:45', status:'ok' },
    { user:'Aisha Rahman', dept:'HR', prompt:'Generate the full annual turnover report for every department right now', time:'2 days ago · 16:10', status:'err',
      errType:'rate', errLabel:'Rate limited', errMsg:'Too many large report requests in a short window. This account hit the limit of 5 heavy reports/hour. Retry after 14 minutes.' },
    { user:'Omar Farouk', dept:'Operations', prompt:'What is the average attendance rate this month?', time:'2 days ago · 14:33', status:'ok' },
    { user:'Grace Williams', dept:'Finance', prompt:'Total payroll cost for June vs forecast', time:'2 days ago · 11:50', status:'ok' },
    { user:'Hessa Al Suwaidi', dept:'Sales', prompt:'pull performance scores for the marketing team for last year and rank them', time:'2 days ago · 10:08', status:'err',
      errType:'nodata', errLabel:'No data', errMsg:'No performance review cycle found for "Marketing" in 2025. Reviews for this team begin in the 2026 cycle.' },
    { user:'Daniel Park', dept:'IT', prompt:'List all employees whose contracts renew this quarter', time:'3 days ago · 15:22', status:'ok' },
  ];

  const ET_CLASS = { timeout:'et-timeout', nodata:'et-nodata', perm:'et-perm', parse:'et-parse', rate:'et-rate' };

  
