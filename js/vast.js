/* V-AST: Vellore Aphasia Screening Task. Runs entirely in the browser.
 * Scoring and impression rules match the original VAST.aspx.vb. */
(function () {
  'use strict';

  // ---- Stimuli (exact file names: GitHub Pages is case-sensitive) ----------------
  var IMG = 'VastImg/';
  var COMP = ['Comp1.PNG', 'Comp2.PNG', 'Comp3.PNG', 'Comp4.PNG', 'Comp5.PNG', 'Comp6.PNG', 'Comp7.PNG', 'Comp8.PNG'];
  var COMP_PORT = ['Comp_Port1.png', 'Comp_Port2.png', 'Comp_Port3.png', 'Comp_Port4.png', 'Comp_Port5.png', 'Comp_Port6.png', 'Comp_Port7.png', 'Comp_Port8.png'];
  var REP = ['Rep1.PNG', 'Rep2.PNG', 'Rep3.PNG', 'Rep4.PNG'];
  var REP_PORT = ['Rep_port1.png', 'Rep_port2.png', 'Rep_port3.png', 'Rep_port4.png'];
  var NAM = ['Nam1.PNG', 'Nam2.PNG', 'Nam3.PNG', 'Nam4.PNG', 'Nam5.PNG', 'Nam6.PNG', 'Nam7.png', 'Nam8.PNG'];

  // ---- Impression rules ----------------------------------------------------------
  //   F: 1 = fluent (score 4), 0.5 = partly fluent (score 3), 0 = non-fluent (score 1-2)
  //   R: 1 = intact (3 or 4 of 4), 0 = impaired (0-2)
  //   C: 1 = intact (4/4), 0 = impaired (< 4)
  //   N: 1 = intact, 0 = impaired, -1 = not used for this row
  var RULES = [
    [1, 1, 1, 1, 'Normal - no evidence of aphasia'],
    [1, 1, 1, 0, 'Nominal aphasia'],
    [1, 0, 1, -1, 'Conduction Aphasia'],
    [1, 1, 0, -1, 'Transcortical Sensory Aphasia'],
    [1, 0, 0, -1, 'Sensory Aphasia'],
    [0.5, 1, 1, -1, 'Transcortical Motor Aphasia'],
    [0.5, 0, 1, -1, 'Conduction Aphasia'],
    [0.5, 1, 0, -1, 'Transcortical Sensory Aphasia'],
    [0.5, 0, 0, -1, 'Sensory Aphasia'],
    [0, 1, 1, -1, 'Transcortical Motor Aphasia'],
    [0, 0, 1, -1, 'Motor Aphasia'],
    [0, 1, 0, -1, 'Transcortical Mixed Aphasia'],
    [0, 0, 0, -1, 'Global aphasia']
  ].map(function (r) { return { F: r[0], R: r[1], C: r[2], N: r[3], result: r[4] }; });
  var UNCLASSIFIED = 'Unclassified - clinical review required';

  // ---- State ---------------------------------------------------------------------
  var state;
  function resetState() {
    state = {
      id: '', name: '', age: '', sex: '', diagnosis: '', date: '',
      compIndex: 0, compCorrect: 0,
      repIndex: 0, repCorrect: 0,
      namIndex: 0, namCorrect: 0,
      fluScore: 0,
      impression: '',
      pdf: null, csv: null, baseName: ''
    };
  }
  resetState();

  // ---- Helpers -------------------------------------------------------------------
  var $ = function (id) { return document.getElementById(id); };

  function show(name) {
    var screens = document.querySelectorAll('.screen');
    for (var i = 0; i < screens.length; i++) screens[i].classList.remove('active');
    $('screen-' + name).classList.add('active');
    window.scrollTo(0, 0);
  }

  function goFullScreen() {
    var el = document.documentElement;
    var req = el.requestFullscreen || el.webkitRequestFullscreen || el.mozRequestFullScreen || el.msRequestFullscreen;
    if (req) { try { var p = req.call(el); if (p && p.catch) p.catch(function () {}); } catch (e) { /* not allowed: carry on */ } }
  }

  // 2 random letters + 4 random digits, as in the original unq().
  function randomId() {
    var letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', s = '';
    for (var i = 0; i < 2; i++) s += letters.charAt(Math.floor(Math.random() * 26));
    for (var j = 0; j < 4; j++) s += Math.floor(Math.random() * 10);
    return s;
  }

  function testedDate() { // dd-MMM-yy, e.g. 08-Dec-26
    var d = new Date();
    var m = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getMonth()];
    return ('0' + d.getDate()).slice(-2) + '-' + m + '-' + String(d.getFullYear()).slice(-2);
  }

  function csvField(v) {
    var s = v == null ? '' : String(v);
    return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }

  function safeFilePart(s) { return String(s).trim().replace(/\s+/g, '_').replace(/[\\\/:*?"<>|,;]/g, ''); }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function downloadBlob(blob, fileName) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = fileName;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 5000);
  }

  // ---- Scores --------------------------------------------------------------------
  function scores() {
    var comp = state.compCorrect / 2, nam = state.namCorrect / 2, rep = state.repCorrect, flu = state.fluScore;
    var C1 = comp === 4 ? 1 : 0;
    var R1 = rep >= 3 ? 1 : 0;
    var F1 = flu === 4 ? 1 : (flu === 3 ? 0.5 : 0);
    var N1 = nam === 4 ? 1 : 0;
    var matched = null;
    for (var i = 0; i < RULES.length; i++) {
      var r = RULES[i];
      if (r.F === F1 && r.R === R1 && r.C === C1 && (r.N === -1 || r.N === N1)) { matched = r; break; }
    }
    return { comp: comp, rep: rep, flu: flu, nam: nam, C1: C1, R1: R1, F1: F1, N1: N1,
             matched: matched, impression: matched ? matched.result : UNCLASSIFIED };
  }

  function impressionNotes(s) {
    var fluText = function (f) { return f === 1 ? 'Fluent (4)' : (f === 0.5 ? 'Partly fluent (3)' : 'Non-fluent (1&ndash;2)'); };
    var okText = function (v) { return v === 1 ? "<span class='ok'>Intact</span>" : "<span class='bad'>Impaired</span>"; };
    var h = "<details class='vnotes' open><summary>How the impression is worked out</summary>";
    h += "<div class='why'><b>This patient:</b> ";
    h += 'Fluency ' + s.flu + '/4 &rarr; ' + fluText(s.F1) + '; ';
    h += 'Repetition ' + s.rep + '/4 &rarr; ' + okText(s.R1) + '; ';
    h += 'Comprehension ' + s.comp + '/4 &rarr; ' + okText(s.C1) + '; ';
    h += 'Naming ' + s.nam + '/4 &rarr; ' + okText(s.N1);
    h += '<br/>&rArr; <b>' + s.impression + '</b> (highlighted row below)</div>';
    h += '<b>Scoring</b><ul>';
    h += '<li><b>Comprehension</b>: 8 items, score = correct &divide; 2. Intact only if 4/4.</li>';
    h += '<li><b>Repetition</b>: 4 items. Intact if 3/4 or 4/4.</li>';
    h += '<li><b>Naming</b>: 8 items, score = correct &divide; 2. Intact only if 4/4. Only used to separate Normal from Nominal.</li>';
    h += '<li><b>Fluency</b>: examiner rating. 4 = fluent, 3 = partly fluent (agrammatism/paraphasia), 1&ndash;2 = non-fluent.</li>';
    h += '</ul>';
    h += '<b>Decision table</b><table><tr><th>Fluency</th><th>Repetition</th><th>Comprehension</th><th>Naming</th><th>Impression</th></tr>';
    RULES.forEach(function (r) {
      h += '<tr' + (r === s.matched ? " class='hit'" : '') + '><td>' + fluText(r.F) + '</td><td>' + okText(r.R) +
           '</td><td>' + okText(r.C) + '</td><td>' + (r.N === -1 ? '&ndash;' : okText(r.N)) + '</td><td>' + r.result + '</td></tr>';
    });
    h += '</table>';
    h += '<b>Aphasia types</b><ul>';
    h += '<li><b>Normal</b>: all four domains intact.</li>';
    h += '<li><b>Nominal (anomic)</b>: fluent, comprehension and repetition intact; word-finding/naming difficulty only.</li>';
    h += "<li><b>Motor (Broca's)</b>: non-fluent, effortful speech; comprehension relatively preserved; repetition impaired.</li>";
    h += '<li><b>Transcortical Motor</b>: reduced/non-fluent output but repetition preserved; comprehension preserved.</li>';
    h += "<li><b>Sensory (Wernicke's)</b>: fluent, often paraphasic speech; comprehension and repetition impaired.</li>";
    h += '<li><b>Transcortical Sensory</b>: fluent speech, poor comprehension, repetition preserved (may be echolalic).</li>';
    h += '<li><b>Conduction</b>: fluent with phonemic paraphasias; comprehension preserved; repetition disproportionately impaired.</li>';
    h += '<li><b>Transcortical Mixed (isolation)</b>: non-fluent, poor comprehension, repetition preserved.</li>';
    h += '<li><b>Global</b>: non-fluent; comprehension and repetition both impaired.</li>';
    h += '</ul><i>This is a screening impression &ndash; correlate clinically and edit the text above if needed.</i></details>';
    return h;
  }

  // ---- Item screens --------------------------------------------------------------
  function showComp() {
    $('compImg').src = IMG + COMP[state.compIndex];
    $('compImgPort').src = IMG + COMP_PORT[state.compIndex];
    $('compCounter').textContent = 'Item ' + (state.compIndex + 1) + ' of ' + COMP.length;
  }
  function showRep() {
    $('repImg').src = IMG + REP[state.repIndex];
    $('repImgPort').src = IMG + REP_PORT[state.repIndex];
    $('repCounter').textContent = 'Item ' + (state.repIndex + 1) + ' of ' + REP.length;
  }
  function showNam() {
    $('namImg').src = IMG + NAM[state.namIndex];
    $('namCounter').textContent = 'Item ' + (state.namIndex + 1) + ' of ' + NAM.length;
  }

  function score(section, correct) {
    if (section === 'comp') {
      if (correct) state.compCorrect++;
      state.compIndex++;
      if (state.compIndex >= COMP.length) show('rep-ins'); else showComp();
    } else if (section === 'rep') {
      if (correct) state.repCorrect++;
      state.repIndex++;
      if (state.repIndex >= REP.length) show('flu-ins'); else showRep();
    } else if (section === 'nam') {
      if (correct) state.namCorrect++;
      state.namIndex++;
      if (state.namIndex >= NAM.length) showResults(); else showNam();
    }
  }

  function showResults() {
    var s = scores();
    state.date = testedDate();
    $('rId').textContent = state.id;
    $('rName').textContent = state.name;
    $('rAge').textContent = state.age;
    $('rSex').textContent = state.sex;
    $('rDate').textContent = state.date;
    $('rNam').textContent = s.nam;
    $('rRep').textContent = s.rep;
    $('rFlu').textContent = s.flu;
    $('rComp').textContent = s.comp;
    $('rImpression').textContent = s.impression;
    $('txtImpression').value = s.impression;
    $('impressionNotes').innerHTML = impressionNotes(s);
    $('chkConfirm').checked = false;
    $('reviewError').textContent = '';
    show('results');
  }

  // ---- Report files --------------------------------------------------------------
  function buildCsv(s) {
    var header = 'Id,Name,Age,Sex,Tested Date,Naming,Repetition,Fluency,Comprehension,Result';
    var row = [state.id, state.name, state.age, state.sex, state.date, s.nam, s.rep, s.flu, s.comp, state.impression]
      .map(csvField).join(',');
    // BOM so Excel opens names with non-English characters correctly
    return new Blob(['﻿' + header + '\r\n' + row + '\r\n'], { type: 'text/csv;charset=utf-8' });
  }

  function buildPdf(s) {
    var jsPDF = window.jspdf.jsPDF;
    var doc = new jsPDF({ unit: 'pt', format: 'a4' });
    var pageW = doc.internal.pageSize.getWidth();
    var L = 40, W = pageW - 80, y = 50;
    var gray = [128, 128, 128];

    // Header: light blue box with logo and title
    doc.setFillColor(230, 240, 255); doc.setDrawColor(153, 204, 255); doc.setLineWidth(1.2);
    doc.rect(L, y, W, 56, 'FD');
    doc.setFillColor(255, 255, 255); doc.setDrawColor(153, 204, 255); doc.setLineWidth(0.8);
    doc.roundedRect(L + 14, y + 3, 50, 50, 6, 6, 'FD');
    try { doc.addImage(window.VAST_LOGOS.header, 'JPEG', L + 16, y + 5, 46, 46); }
    catch (e) { doc.setFont('helvetica', 'bold'); doc.setFontSize(16); doc.text('CMC', L + 20, y + 34); }
    doc.setFont('helvetica', 'bold'); doc.setFontSize(16); doc.setTextColor(0, 0, 0);
    doc.text('Vellore Aphasia Screening Task (VAST)', L + W / 5 + 10, y + 34);
    y += 56 + 28;

    function subheading(text) {
      doc.setFillColor(204, 229, 255);
      doc.rect(L, y, W, 28, 'F');
      doc.setFont('helvetica', 'bold'); doc.setFontSize(12); doc.setTextColor(0, 0, 0);
      doc.text(text, L + 8, y + 18);
      y += 28 + 14;
    }

    // Table drawing: rows of [label, value], with column split and fills
    function table(rows, split, opts) {
      var rowH = 24;
      doc.setDrawColor.apply(doc, gray); doc.setLineWidth(0.5);
      rows.forEach(function (r, i) {
        var fill = r.fill || null;
        if (r.span) {
          if (fill) { doc.setFillColor.apply(doc, fill); doc.rect(L, y, W, rowH + 4, 'FD'); } else doc.rect(L, y, W, rowH + 4);
          doc.setFont('helvetica', 'bold'); doc.setFontSize(13);
          doc.text(r.span, L + 8, y + 18);
          y += rowH + 4;
          return;
        }
        var c1 = W * split;
        if (fill) { doc.setFillColor.apply(doc, fill); doc.rect(L, y, W, rowH, 'F'); }
        doc.rect(L, y, c1, rowH); doc.rect(L + c1, y, W - c1, rowH);
        doc.setFontSize(11);
        doc.setFont('helvetica', r.bold || opts.boldLabels ? 'bold' : 'normal');
        doc.text(String(r.cells[0]), L + 6, y + 16);
        doc.setFont('helvetica', r.bold ? 'bold' : 'normal');
        var val = doc.splitTextToSize(String(r.cells[1]), W - c1 - 12)[0] || '';
        doc.text(val, L + c1 + 6, y + 16);
        y += rowH;
      });
      y += 14;
    }

    var sexValue = state.sex === 'F' ? 'Female' : (state.sex === 'M' ? 'Male' : 'Not Specified');

    subheading('Summary of the Results');
    table([
      { span: 'Participant Information', fill: [242, 242, 242] },
      { cells: ['Name:', state.name] },
      { cells: ['Hospital Number:', state.id] },
      { cells: ['Age:', state.age] },
      { cells: ['Sex:', sexValue] },
      { cells: ['Date of Assessment:', state.date] }
    ], 0.3, { boldLabels: true });

    subheading('Scores');
    table([
      { cells: ['Assessment Category', 'Score (out of 4)'], bold: true, fill: [220, 220, 220] },
      { cells: ['Naming', s.nam] },
      { cells: ['Repetition', s.rep], fill: [230, 230, 230] },
      { cells: ['Fluency', s.flu] },
      { cells: ['Comprehension', s.comp], fill: [230, 230, 230] }
    ], 0.6, {});

    subheading('Impression:');
    doc.setFont('helvetica', 'bold'); doc.setFontSize(12);
    var lines = doc.splitTextToSize(state.impression + ' (Correlate Clinically)', W);
    doc.text(lines, pageW / 2, y + 4, { align: 'center' });
    y += lines.length * 15 + 24;

    // Footer
    doc.setDrawColor(0, 0, 0); doc.setLineWidth(0.5);
    doc.line(L, y, L + W, y);
    y += 24;
    try { doc.addImage(window.VAST_LOGOS.footer, 'PNG', L + W / 5 - 24, y - 6, 20, 20); } catch (e) { /* optional */ }
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9);
    doc.text('Christian Medical College, CoPhe Lab, Vellore. Licensed under Creative Commons.', L + W / 5 + 4, y + 7);

    return doc.output('blob');
  }

  function generateReport() {
    var impression = $('txtImpression').value.trim();
    if (!impression) { $('reviewError').textContent = '* Please enter the impression.'; return; }
    if (!$('chkConfirm').checked) { $('reviewError').textContent = '* Please tick the box to confirm the impression.'; return; }
    $('reviewError').textContent = '';
    state.impression = impression.replace(/\s*[\r\n]+\s*/g, '; '); // one line in CSV/PDF

    var s = scores();
    state.baseName = [state.id, state.name, state.age, state.sex, state.date].map(safeFilePart).join('_');
    state.csv = buildCsv(s);
    try {
      state.pdf = buildPdf(s);
    } catch (e) {
      $('reviewError').textContent = '* Could not create the PDF (' + e.message + '). The CSV will still download.';
      state.pdf = null;
    }
    if (state.pdf) downloadBlob(state.pdf, state.baseName + '.pdf');
    downloadBlob(state.csv, state.baseName + '.csv');
    $('btnPdfAgain').style.display = state.pdf ? '' : 'none';
    show('done');
  }

  // ---- Wiring --------------------------------------------------------------------
  $('btnStart').addEventListener('click', function () { goFullScreen(); show('consciousness'); });

  document.querySelectorAll('[data-loc]').forEach(function (b) {
    b.addEventListener('click', function () {
      if (b.getAttribute('data-loc') === 'untestable') { show('untestable'); return; }
      $('txtId').value = randomId();
      show('form');
    });
  });

  $('btnFormNext').addEventListener('click', function () {
    var age = $('txtAge').value.trim(), name = $('txtName').value.trim();
    var sexEl = document.querySelector('input[name=sex]:checked');
    var err = '';
    if (!age) err = 'Please fill the Age.';
    else if (!/^\d{1,2}$/.test(age)) err = 'Please enter a valid age';
    else if (!name) err = 'Please fill the Name.';
    else if (!sexEl) err = 'Please select the Sex.';
    $('formError').textContent = err;
    if (err) return;
    state.id = $('txtId').value.trim();
    state.name = name;
    state.age = age;
    state.sex = sexEl.value;
    state.diagnosis = $('txtDiag').value.trim();
    show('comp-ins');
  });

  document.querySelectorAll('[data-go]').forEach(function (b) {
    b.addEventListener('click', function () {
      var to = b.getAttribute('data-go');
      if (to === 'comp') showComp();
      if (to === 'rep') showRep();
      if (to === 'nam') showNam();
      show(to);
    });
  });

  document.querySelectorAll('[data-score]').forEach(function (b) {
    b.addEventListener('click', function () {
      score(b.getAttribute('data-score'), b.getAttribute('data-correct') === '1');
    });
  });

  $('btnFluScore').addEventListener('click', function () {
    var sel = document.querySelector('input[name=flu]:checked');
    if (!sel) { $('fluError').textContent = '*   Please Select the Option To Score.'; return; }
    $('fluError').textContent = '';
    state.fluScore = parseInt(sel.value, 10);
    show('nam-ins');
  });
  document.querySelectorAll('input[name=flu]').forEach(function (r) {
    r.addEventListener('change', function () { $('fluError').textContent = ''; });
  });

  $('btnReport').addEventListener('click', generateReport);
  $('btnPdfAgain').addEventListener('click', function () { if (state.pdf) downloadBlob(state.pdf, state.baseName + '.pdf'); });
  $('btnCsvAgain').addEventListener('click', function () { if (state.csv) downloadBlob(state.csv, state.baseName + '.csv'); });

  document.querySelectorAll('[data-restart]').forEach(function (b) {
    b.addEventListener('click', function () { window.location.reload(); });
  });

  // Preload stimuli so items change instantly
  COMP.concat(COMP_PORT, REP, REP_PORT, NAM, ['Village_Scene.png']).forEach(function (f) { new Image().src = IMG + f; });
})();
