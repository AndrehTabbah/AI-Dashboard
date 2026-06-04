// xlsx.js -- dependency-free .xlsx (Excel) writer.
// Self-contained: builds the spreadsheet XML, zips it with a correct
// CRC-32 per entry, and triggers a download. Loaded before dashboard.js.

// --- Minimal .xlsx (Excel) writer: no libraries, works offline ---
  // An .xlsx file is really a .zip of small XML files. We build those XML
  // parts in memory, zip them (stored, i.e. uncompressed) with a correct
  // CRC-32 per entry, and return the bytes. Excel opens the result natively.

  function xlsxEsc(s){
    return String(s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, ''); // drop control chars XML forbids
  }
  function xlsxCol(n){ // 1 -> "A", 27 -> "AA"
    let s = '';
    while(n > 0){ const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); }
    return s;
  }
  function xlsxSheet(headers, rows){
    let xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
      + '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>';
    [headers].concat(rows).forEach(function(row, ri){
      const r = ri + 1;
      xml += '<row r="' + r + '">';
      row.forEach(function(val, ci){
        const ref = xlsxCol(ci + 1) + r;
        if(typeof val === 'number' && isFinite(val)){
          xml += '<c r="' + ref + '"><v>' + val + '</v></c>';                       // number cell
        } else {
          xml += '<c r="' + ref + '" t="inlineStr"><is><t xml:space="preserve">'     // text cell
              +  xlsxEsc(val == null ? '' : val) + '</t></is></c>';
        }
      });
      xml += '</row>';
    });
    return xml + '</sheetData></worksheet>';
  }

  // CRC-32 (needed by the zip format) -------------------------------------
  const XLSX_CRC = (function(){
    const t = new Uint32Array(256);
    for(let n = 0; n < 256; n++){
      let c = n;
      for(let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      t[n] = c >>> 0;
    }
    return t;
  })();
  function xlsxCrc32(bytes){
    let c = 0xFFFFFFFF;
    for(let i = 0; i < bytes.length; i++) c = XLSX_CRC[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }

  // Build a ZIP (all entries "stored", no compression) --------------------
  function xlsxZip(files){
    const enc = new TextEncoder();
    const parts = [];
    let offset = 0;
    const push = a => { parts.push(a); offset += a.length; };
    const u16 = v => new Uint8Array([v & 255, (v >> 8) & 255]);
    const u32 = v => { v >>>= 0; return new Uint8Array([v & 255, (v >> 8) & 255, (v >> 16) & 255, (v >> 24) & 255]); };
    const central = [];
    files.forEach(function(f){
      const nameBytes = enc.encode(f.name);
      const crc = xlsxCrc32(f.data);
      const size = f.data.length;
      const at = offset;
      push(u32(0x04034b50)); push(u16(20)); push(u16(0)); push(u16(0));  // sig, ver, flags, method=store
      push(u16(0)); push(u16(0x21));                                     // mod time, mod date (valid 1980-01-01)
      push(u32(crc)); push(u32(size)); push(u32(size));                  // crc, comp size, uncomp size
      push(u16(nameBytes.length)); push(u16(0));                         // name len, extra len
      push(nameBytes); push(f.data);
      central.push({ nameBytes: nameBytes, crc: crc, size: size, at: at });
    });
    const cdStart = offset;
    central.forEach(function(c){
      push(u32(0x02014b50)); push(u16(20)); push(u16(20)); push(u16(0)); push(u16(0)); // sig, made-by, need, flags, method
      push(u16(0)); push(u16(0x21)); push(u32(c.crc)); push(u32(c.size)); push(u32(c.size));
      push(u16(c.nameBytes.length)); push(u16(0)); push(u16(0));         // name, extra, comment len
      push(u16(0)); push(u16(0)); push(u32(0)); push(u32(c.at));         // disk, int attr, ext attr, local offset
      push(c.nameBytes);
    });
    const cdSize = offset - cdStart;
    push(u32(0x06054b50)); push(u16(0)); push(u16(0));                   // EOCD sig, disk, cd-start-disk
    push(u16(central.length)); push(u16(central.length));
    push(u32(cdSize)); push(u32(cdStart)); push(u16(0));
    let total = 0; parts.forEach(p => total += p.length);
    const out = new Uint8Array(total);
    let p = 0; parts.forEach(a => { out.set(a, p); p += a.length; });
    return out;
  }

  function buildXlsx(headers, rows, sheetName){
    const enc = new TextEncoder();
    const name = (String(sheetName || 'Sheet1').replace(/[\\\/?*\[\]:]/g, ' ').slice(0, 31)) || 'Sheet1';
    const files = [
      { name: '[Content_Types].xml', data: enc.encode(
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
        + '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
        + '<Default Extension="xml" ContentType="application/xml"/>'
        + '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'
        + '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'
        + '</Types>') },
      { name: '_rels/.rels', data: enc.encode(
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        + '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>'
        + '</Relationships>') },
      { name: 'xl/workbook.xml', data: enc.encode(
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        + '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
        + '<sheets><sheet name="' + xlsxEsc(name) + '" sheetId="1" r:id="rId1"/></sheets></workbook>') },
      { name: 'xl/_rels/workbook.xml.rels', data: enc.encode(
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        + '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>'
        + '</Relationships>') },
      { name: 'xl/worksheets/sheet1.xml', data: enc.encode(xlsxSheet(headers, rows)) },
    ];
    return xlsxZip(files);
  }

  // Turn the spreadsheet bytes into a file the browser downloads.
  function downloadXlsx(filename, sheetName, headers, rows){
    const blob = new Blob([buildXlsx(headers, rows, sheetName)],
      { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(()=>URL.revokeObjectURL(url), 1500);
  }
  function todayStamp(){
    const d = new Date(), p = n => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  }

  
