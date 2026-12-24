const YEARS = [2020, 2021, 2022, 2023, 2024, 2025];
const loc = d3.formatLocale({decimal: ',', thousands: '.', grouping: [3], currency: ['', ''], minus: '−'});
const f2 = loc.format(',.2f'), f0 = loc.format(',.0f'), fs = loc.format('+,.2f');
const pick = {year: 2025, region: null};
document.querySelectorAll('.pjw').forEach((e) => { e.style.setProperty('--oj', dash.colors[0]); e.style.setProperty('--tl', dash.colors[1]); });

dash.calc('tambah_setengah', {
  title: 'Perkiraan tambahan setengah menganggur (ribu orang)',
  description: 'Persentase setengah menganggur dikali jumlah orang bekerja, Agustus 2026 dikurangi Agustus 2025.',
  inputs: ['rilis'],
  fn: (rilis) => {
    const r = Object.fromEntries(rilis.map((x) => [x.id, x]));
    if (!r.setengah || !r.bekerja) return null;
    const kerja26 = r.bekerja.agu2026 * 1000, kerja25 = kerja26 - r.bekerja.ubah;
    return Math.round((r.setengah.agu2026 * kerja26 - r.setengah.agu2025 * kerja25) / 100);
  }
});
dash.calc('ubah_daerah', {
  title: 'Perubahan per daerah',
  description: 'Selisih tingkat pengangguran per daerah: 2025 dikurangi 2024, dan 2025 dikurangi 2020.',
  inputs: ['kabkota'],
  fn: (kabkota) => kabkota.map((d) => ({...d, ubah1: Math.round((d.t2025 - d.t2024) * 100) / 100, ubah5: Math.round((d.t2025 - d.t2020) * 100) / 100}))
    .sort((a, b) => b.t2025 - a.t2025)
});
dash.calc('hitung_daerah', {
  title: 'Berapa daerah naik dan turun',
  description: 'Jumlah daerah yang tingkat penganggurannya naik atau turun dari 2024 ke 2025.',
  inputs: ['kabkota'],
  fn: (kabkota) => [{turun: kabkota.filter((d) => d.t2025 < d.t2024).length, naik: kabkota.filter((d) => d.t2025 > d.t2024).length}]
});

function rows(id) { const g = dash.data(id); return g.status === 'ok' && g.data ? g.data : null; }
// Kosongkan gambar; kalau data gagal, tulis di tempatnya.
function start(el, ...ids) {
  const bad = ids.some((i) => dash.data(i).status === 'error');
  el.replaceChildren();
  if (bad) { el.textContent = 'Datanya gagal dimuat.'; return null; }
  const got = ids.map(rows);
  return got.every((g) => g && g.length) ? got : null;
}
function canvas(el, h, label) {
  const w = Math.max(240, el.clientWidth);
  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${w} ${h}`).attr('height', h).attr('role', 'img').attr('aria-label', label);
  const tip = d3.select(el).append('div').attr('class', 'pj-tip').style('display', 'none');
  const show = (ev, text) => {
    tip.style('display', 'block').text(text);
    const b = el.getBoundingClientRect(), t = tip.node(), x = ev.clientX - b.left, y = ev.clientY - b.top;
    tip.style('left', Math.max(0, Math.min(x + 14, b.width - t.offsetWidth)) + 'px').style('top', Math.max(0, y - t.offsetHeight - 12) + 'px');
  };
  return {svg, w, show, hide: () => tip.style('display', 'none')};
}
function textWidth(svg, words, cls) {
  const t = svg.append('text').attr('class', cls || null); let m = 0;
  words.forEach((s) => { t.text(s); m = Math.max(m, t.node().getComputedTextLength()); });
  t.remove(); return Math.ceil(m);
}
function yGrid(svg, y, x0, x1, n) {
  y.ticks(n).forEach((v) => {
    svg.append('line').attr('class', 'pj-grid').attr('x1', x0).attr('x2', x1).attr('y1', y(v)).attr('y2', y(v));
    svg.append('text').attr('x', x0 - 8).attr('y', y(v)).attr('dy', '.32em').attr('text-anchor', 'end').text(f0(v));
  });
}
// Garis: series = [{name, main, pts:[{x, v}]}]
function lines(el, xs, series, label, h, everyLabel) {
  const {svg, w, show, hide} = canvas(el, h, label);
  const last = (s) => `${s.name} ${f2(s.pts[s.pts.length - 1].v)}`;
  const legend = series.some((s) => s.fill), names = series.length > 1 && !legend ? series.map(last) : [];
  const mR = names.length ? textWidth(svg, names, 'pj-ink') + 14 : 22, mL = 28, mT = 22, mB = 26;
  const x = d3.scalePoint(xs, [mL + 14, w - mR]);
  const max = d3.max(series, (s) => d3.max(s.pts, (p) => p.v));
  const y = d3.scaleLinear([0, max * 1.08], [h - mB, mT]).nice(4);
  yGrid(svg, y, mL, w - mR, 4);
  const skip = Math.ceil((textWidth(svg, xs) + 8) / Math.max(1, x.step()));
  xs.forEach((k, i) => (xs.length - 1 - i) % skip === 0 && svg.append('text').attr('x', x(k)).attr('y', h - 6).attr('text-anchor', 'middle').text(k));
  const guide = svg.append('line').attr('y1', mT).attr('y2', h - mB).style('stroke', 'var(--ui-chart-axis)').style('display', 'none');
  const ends = series.map((s) => ({s, y: y(s.pts[s.pts.length - 1].v)})).sort((a, b) => a.y - b.y);
  for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 16) ends[i].y = ends[i - 1].y + 16;
  [...series].sort((a, b) => (a.main ? 1 : 0) - (b.main ? 1 : 0)).forEach((s) => {
    const c = s.c || (s.main ? 'var(--oj)' : 'var(--ui-chart-muted)');
    if (s.fill) svg.append('path').attr('d', d3.area((p) => x(p.x), y(0), (p) => y(p.v))(s.pts)).style('fill', c).attr('opacity', s.main ? .16 : .07);
    svg.append('path').attr('d', d3.line((p) => x(p.x), (p) => y(p.v))(s.pts)).attr('fill', 'none').style('stroke', c).attr('stroke-width', s.main ? 2.5 : 2).attr('stroke-linejoin', 'round');
    svg.selectAll(null).data(s.pts).join('circle').attr('cx', (p) => x(p.x)).attr('cy', (p) => y(p.v)).attr('r', s.main ? 4.5 : 3).style('fill', c).style('stroke', 'var(--color-panel)').attr('stroke-width', 2);
    if (s.main) s.pts.forEach((p, i) => {
      if (!everyLabel && i !== 0 && !(legend && i === s.pts.length - 1)) return;
      const other = series.find((o) => !o.main), q = other && other.pts.find((o) => o.x === p.x);
      const below = q && q.v >= p.v;
      svg.append('text').attr('class', 'pj-ink').attr('x', x(p.x)).attr('y', y(p.v) + (below ? 20 : -11)).attr('text-anchor', 'middle').text(f2(p.v));
    });
  });
  if (names.length) ends.forEach(({s, y: yy}) => svg.append('text').attr('class', s.main ? 'pj-ink' : null).attr('x', w - mR + 10).attr('y', yy).attr('dy', '.32em').text(last(s)));
  const step = xs.length > 1 ? x(xs[1]) - x(xs[0]) : w;
  svg.selectAll(null).data(xs).join('rect').attr('x', (k) => x(k) - step / 2).attr('y', 0).attr('width', step).attr('height', h).attr('fill', 'transparent')
    .on('pointermove', (ev, k) => {
      guide.style('display', null).attr('x1', x(k)).attr('x2', x(k));
      show(ev, k + '\n' + series.map((s) => { const p = s.pts.find((q) => q.x === k); return p ? `${s.name}: ${f2(p.v)}%` : ''; }).filter(Boolean).join('\n'));
    }).on('pointerleave', () => { hide(); guide.style('display', 'none'); });
}

dash.draw('n', (el) => {
  const r = rows(el.dataset.source); let row = null;
  if (r) row = el.dataset.where ? r.find((d) => { const [k, v] = el.dataset.where.split('='); return String(d[k]) === v; }) : r[+el.dataset.row || 0];
  const v = row ? row[el.dataset.field] : null;
  el.textContent = v == null ? '—' : (el.dataset.f === 's' ? fs : el.dataset.f === '0' ? f0 : f2)(v);
});
dash.draw('est', (el) => { const g = dash.data('tambah_setengah'); el.textContent = g.status === 'ok' && g.data != null ? f0(g.data) : '—'; });

function region() {
  if (pick.region) return pick.region;
  const k = rows('kabkota');
  return k && k.length ? [...k].sort((a, b) => b.t2025 - a.t2025)[0].daerah : null;
}
function setRegion(r) { pick.region = r; ['pilihDaerah', 'rank', 'riwayat', 'namaDaerah', 'tren'].forEach((n) => dash.draw(n)); }

dash.draw('pilihTahun', (sel) => {
  sel.replaceChildren(...[...YEARS].reverse().map((y) => new Option(y, y)));
  sel.value = pick.year;
  sel.onchange = () => { pick.year = +sel.value; dash.draw('rank'); };
});
dash.draw('pilihDaerah', (sel) => {
  const k = rows('kabkota') || [];
  sel.replaceChildren(...k.map((d) => new Option(d.daerah, d.daerah)));
  sel.value = region() || '';
  sel.onchange = () => setRegion(sel.value);
});
dash.draw('namaDaerah', (el) => { el.textContent = region() || '—'; });

dash.draw('rank', (el) => {
  const g = start(el, 'kabkota', 'tren'); if (!g) return;
  const key = 't' + pick.year, avg = g[1].find((d) => +d.tahun === pick.year).jatim, now = region();
  const d = [...g[0]].sort((a, b) => b[key] - a[key]);
  const rh = 20, mT = 22, h = mT + d.length * rh + 4;
  const {svg, w, show, hide} = canvas(el, h, `Peringkat tingkat pengangguran 38 daerah, ${pick.year}`);
  const mL = textWidth(svg, d.map((r) => r.daerah), 'pj-ink') + 10, mR = textWidth(svg, ['10,97'], 'pj-ink') + 8;
  const x = d3.scaleLinear([0, d3.max(d, (r) => r[key])], [mL, w - mR]);
  d.forEach((r, i) => {
    const y = mT + i * rh, on = r.daerah === now, cls = on ? 'pj-ink' : null;
    if (on) svg.append('rect').attr('x', 0).attr('y', y).attr('width', w).attr('height', rh).attr('rx', 4).style('fill', 'color-mix(in oklab,var(--oj) 14%,transparent)');
    svg.append('text').attr('class', cls).attr('x', mL - 8).attr('y', y + rh / 2).attr('dy', '.32em').attr('text-anchor', 'end').text(r.daerah);
    svg.append('rect').attr('x', mL).attr('y', y + 4).attr('width', x(r[key]) - mL).attr('height', rh - 8).attr('rx', 2).style('fill', r[key] > avg ? 'var(--oj)' : 'var(--oj-soft)');
    svg.append('text').attr('class', cls).attr('x', w).attr('y', y + rh / 2).attr('dy', '.32em').attr('text-anchor', 'end').text(f2(r[key]));
    svg.append('rect').attr('x', 0).attr('y', y).attr('width', w).attr('height', rh).attr('fill', 'transparent').style('cursor', 'pointer')
      .on('pointermove', (ev) => show(ev, `${r.daerah}, ${pick.year}\n${f2(r[key])}%, peringkat ${i + 1} dari ${d.length}\n${fs(r[key] - avg)} poin dari Jawa Timur`)).on('pointerleave', hide)
      .on('click', () => setRegion(r.daerah));
  });
  svg.append('line').attr('x1', x(avg)).attr('x2', x(avg)).attr('y1', mT - 4).attr('y2', h).style('stroke', 'var(--color-fg)').attr('stroke-width', 1).attr('stroke-dasharray', '3 3').style('pointer-events', 'none');
  svg.append('text').attr('class', 'pj-ink').attr('x', x(avg)).attr('y', 11).attr('text-anchor', 'middle').text(`Jawa Timur ${f2(avg)}`);
});

dash.draw('riwayat', (el) => {
  const g = start(el, 'kabkota', 'tren'); if (!g) return;
  const r = g[0].find((d) => d.daerah === region()); if (!r) return;
  lines(el, YEARS.map(String), [
    {name: r.daerah, main: true, pts: YEARS.map((y) => ({x: String(y), v: r['t' + y]}))},
    {name: 'Jawa Timur', pts: g[1].filter((d) => +d.tahun <= 2025).map((d) => ({x: String(d.tahun), v: d.jatim}))}
  ], `Garis tingkat pengangguran ${r.daerah} dan Jawa Timur, 2020 sampai 2025`, 250, false);
});

dash.draw('berubah', (el) => {
  const g = start(el, 'ubah_daerah'); if (!g) return;
  const s = [...g[0]].sort((a, b) => b.ubah1 - a.ubah1), d = [...s.filter((r) => r.ubah1 > 0), ...s.slice(-6)];
  const rh = 26, h = d.length * rh;
  const {svg, w, show, hide} = canvas(el, h, 'Daerah dengan kenaikan dan penurunan terbesar, 2024 ke 2025');
  const mL = textWidth(svg, d.map((r) => r.daerah)) + 12, vw = textWidth(svg, ['−0,00'], 'pj-ink') + 8;
  const x = d3.scaleLinear([Math.min(0, d3.min(d, (r) => r.ubah1)), Math.max(0, d3.max(d, (r) => r.ubah1))], [mL + vw, w - vw]);
  d.forEach((r, i) => {
    const y = i * rh, up = r.ubah1 > 0;
    svg.append('text').attr('x', 0).attr('y', y + rh / 2).attr('dy', '.32em').text(r.daerah);
    svg.append('rect').attr('x', Math.min(x(0), x(r.ubah1))).attr('y', y + 6).attr('width', Math.abs(x(r.ubah1) - x(0))).attr('height', rh - 12).attr('rx', 2).style('fill', up ? 'var(--oj)' : 'var(--ui-chart-muted)');
    svg.append('text').attr('class', up ? 'pj-tbad' : 'pj-tok').attr('x', x(r.ubah1) + (up ? 6 : -6)).attr('y', y + rh / 2).attr('dy', '.32em').attr('text-anchor', up ? 'start' : 'end').text(fs(r.ubah1));
    svg.append('rect').attr('x', 0).attr('y', y).attr('width', w).attr('height', rh).attr('fill', 'transparent')
      .on('pointermove', (ev) => show(ev, `${r.daerah}\n2024: ${f2(r.t2024)}%\n2025: ${f2(r.t2025)}%`)).on('pointerleave', hide);
  });
  svg.append('line').attr('x1', x(0)).attr('x2', x(0)).attr('y1', 0).attr('y2', h).style('stroke', 'var(--ui-chart-axis)');
});

dash.draw('tabel', (el) => {
  const d = rows('ubah_daerah') || [];
  d3.select(el).selectAll('tr').data(d).join('tr').selectAll('td')
    .data((r) => [r.daerah, ...YEARS.map((y) => f2(r['t' + y])), fs(r.ubah1), fs(r.ubah5)]).join('td').text((v) => v);
});

dash.calc('ubah_triwulan', {
  title: 'Perubahan dari tiga bulan sebelumnya',
  description: 'Tingkat pengangguran periode terakhir dikurangi periode sebelumnya.',
  inputs: ['triwulan'],
  fn: (triwulan) => { const [a, b] = triwulan.slice(-2); return b ? [{periode: b.periode, ubah: Math.round((b.tpt - a.tpt) * 100) / 100}] : []; }
});
dash.calc('sebaran', {
  title: 'Jumlah daerah menurut tingkat pengangguran',
  description: 'Banyaknya daerah dengan tingkat pengangguran di bawah 3%, 3 sampai kurang dari 5%, dan 5% ke atas.',
  inputs: ['kabkota'],
  fn: (kabkota) => [2020, 2021, 2022, 2023, 2024, 2025].map((tahun) => {
    const v = kabkota.map((d) => d['t' + tahun]);
    return {tahun, rendah: v.filter((t) => t < 3).length, sedang: v.filter((t) => t >= 3 && t < 5).length, tinggi: v.filter((t) => t >= 5).length};
  })
});

dash.draw('tri', (el) => {
  const g = start(el, 'triwulan'); if (!g) return;
  const d = g[0], h = 210, {svg, w, show, hide} = canvas(el, h, 'Batang tingkat pengangguran Jawa Timur per tiga bulan, Agustus 2025 sampai Agustus 2026');
  const x = d3.scaleBand(d.map((r) => r.periode), [26, w]).padding(.42), y = d3.scaleLinear([0, 5], [h - 38, 24]);
  yGrid(svg, y, 26, w, 5);
  d.forEach((r, i) => {
    const on = i === d.length - 1, cx = x(r.periode) + x.bandwidth() / 2, [m, th] = r.periode.split(' ');
    svg.append('rect').attr('x', x(r.periode)).attr('y', y(r.tpt)).attr('width', x.bandwidth()).attr('height', y(0) - y(r.tpt)).attr('rx', 5).style('fill', on ? 'var(--oj)' : 'var(--oj-soft)');
    if (on) {
      svg.append('rect').attr('x', cx - 22).attr('y', y(r.tpt) - 28).attr('width', 44).attr('height', 21).attr('rx', 5).attr('fill', '#c93f00');
      svg.append('path').attr('d', `M${cx - 5},${y(r.tpt) - 8}h10l-5,5z`).attr('fill', '#c93f00');
    }
    svg.append('text').attr('class', on ? 'pj-on' : null).attr('x', cx).attr('y', y(r.tpt) - (on ? 13 : 7)).attr('text-anchor', 'middle').text(f2(r.tpt));
    svg.append('text').attr('x', cx).attr('y', h - 21).attr('text-anchor', 'middle').text(m);
    svg.append('text').attr('x', cx).attr('y', h - 6).attr('text-anchor', 'middle').text(th);
    svg.append('rect').attr('x', cx - x.step() / 2).attr('y', 0).attr('width', x.step()).attr('height', h).attr('fill', 'transparent')
      .on('pointermove', (ev) => show(ev, `${r.periode}\n${f2(r.tpt)}%` + (i ? `\n${fs(r.tpt - d[i - 1].tpt)} poin dari ${d[i - 1].periode}` : ''))).on('pointerleave', hide);
  });
});

dash.draw('tren', (el) => {
  const g = start(el, 'tren', 'kabkota'); if (!g) return;
  const t = g[0], k = g[1].find((d) => d.daerah === region());
  const s = [{name: 'Jawa Timur', main: true, fill: true, pts: t.map((d) => ({x: String(d.tahun), v: d.jatim}))},
    {name: 'Indonesia', fill: true, pts: t.map((d) => ({x: String(d.tahun), v: d.indonesia}))}];
  if (k) s.push({name: k.daerah, fill: true, c: 'var(--tl)', pts: YEARS.map((y) => ({x: String(y), v: k['t' + y]}))});
  lines(el, t.map((d) => String(d.tahun)), s, 'Garis tingkat pengangguran Jawa Timur, Indonesia, dan daerah pembanding, 2020 sampai 2026', 250, false);
});

dash.draw('donat', (el) => {
  const g = start(el, 'rilis'); if (!g) return;
  const by = Object.fromEntries(g[0].map((d) => [d.id, d])), h = 200;
  const parts = [['penuh', 'Pekerja penuh', 'var(--oj)'], ['paruh', 'Paruh waktu', '#ffc66b'], ['setengah', 'Setengah menganggur', '#c93f00']];
  const {svg, w, show, hide} = canvas(el, h, 'Donat pembagian pekerja menurut jam kerja, Agustus 2026');
  const c = svg.append('g').attr('transform', `translate(${w / 2},${h / 2})`), R = 84;
  const arc = d3.arc().innerRadius(52).outerRadius(R).cornerRadius(3);
  d3.pie().sort(null).value((p) => by[p[0]].agu2026).padAngle(.025)(parts).forEach((a) => {
    const [id, name, col] = a.data, v = by[id].agu2026, m = (a.startAngle + a.endAngle) / 2;
    c.append('path').attr('d', arc(a)).style('fill', col)
      .on('pointermove', (ev) => show(ev, `${name}\nAgustus 2025: ${f2(by[id].agu2025)}%\nAgustus 2026: ${f2(v)}%`)).on('pointerleave', hide);
    if (id !== 'penuh') c.append('text').attr('class', 'pj-ink').attr('x', Math.sin(m) * (R + 9)).attr('y', -Math.cos(m) * (R + 9)).attr('dy', '.32em').attr('text-anchor', Math.sin(m) < 0 ? 'end' : 'start').text(f2(v) + '%');
  });
  c.append('text').attr('class', 'pj-mid').attr('text-anchor', 'middle').attr('y', 3).text(f2(by.penuh.agu2026) + '%');
  c.append('text').attr('text-anchor', 'middle').attr('y', 20).text('kerja penuh');
});

dash.draw('kel', (el) => {
  const g = start(el, 'kelompok'); if (!g) return;
  const d = [...g[0]].sort((a, b) => b.agu2026 - a.agu2026), rh = 46, h = d.length * rh;
  const {svg, w, show, hide} = canvas(el, h, 'Batang tingkat pengangguran per kelompok, Agustus 2026 dibanding Agustus 2025');
  const x = d3.scaleLinear([0, 7], [0, w - 4]);
  d.forEach((r, i) => {
    const y = i * rh, u = Math.round((r.agu2026 - r.agu2025) * 100) / 100;
    svg.append('text').attr('x', 0).attr('y', y + 14).text(r.kelompok);
    const v = svg.append('text').attr('x', w).attr('y', y + 14).attr('text-anchor', 'end');
    v.append('tspan').attr('class', 'pj-num').style('fill', 'var(--color-fg)').style('font-weight', 600).text(f2(r.agu2026) + '  ');
    v.append('tspan').attr('dx', 6).style('fill', u > 0 ? 'var(--color-bad)' : 'var(--color-ok)').text((u > 0 ? '▲ ' : '▼ ') + fs(u));
    svg.append('rect').attr('x', 0).attr('y', y + 22).attr('width', w).attr('height', 12).attr('rx', 6).style('fill', 'var(--oj-pale)');
    svg.append('rect').attr('x', 0).attr('y', y + 22).attr('width', x(r.agu2026)).attr('height', 12).attr('rx', 6).style('fill', 'var(--oj)');
    svg.append('rect').attr('x', x(r.agu2025) - 1.5).attr('y', y + 19).attr('width', 3).attr('height', 18).style('fill', 'var(--color-fg)').style('stroke', 'var(--color-panel)');
    svg.append('rect').attr('x', 0).attr('y', y).attr('width', w).attr('height', rh).attr('fill', 'transparent')
      .on('pointermove', (ev) => show(ev, `${r.kelompok}\nAgustus 2025: ${f2(r.agu2025)}%\nAgustus 2026: ${f2(r.agu2026)}%`)).on('pointerleave', hide);
  });
});

dash.draw('sebar', (el) => {
  const g = start(el, 'sebaran'); if (!g) return;
  const d = g[0], h = 230, {svg, w, show, hide} = canvas(el, h, 'Batang bertumpuk jumlah daerah menurut tingkat pengangguran, 2020 sampai 2025');
  const x = d3.scaleBand(d.map((r) => r.tahun), [0, w]).padding(.34), y = d3.scaleLinear([0, d3.max(d, (r) => r.rendah + r.sedang + r.tinggi)], [h - 24, 4]);
  const parts = [['rendah', 'Di bawah 3%', '#ffc66b', 'pj-dk'], ['sedang', '3 sampai 5%', 'var(--oj)', 'pj-dk'], ['tinggi', '5% ke atas', '#c93f00', 'pj-on']];
  d.forEach((r) => {
    let at = 0;
    parts.forEach(([k, , c, cls]) => {
      const y1 = y(at), y0 = y(at + r[k]); at += r[k];
      if (!r[k]) return;
      svg.append('rect').attr('x', x(r.tahun)).attr('y', y0).attr('width', x.bandwidth()).attr('height', Math.max(1, y1 - y0 - 2)).attr('rx', 4).style('fill', c);
      if (y1 - y0 > 17) svg.append('text').attr('class', cls).attr('x', x(r.tahun) + x.bandwidth() / 2).attr('y', (y0 + y1) / 2 - 1).attr('dy', '.32em').attr('text-anchor', 'middle').text(r[k]);
    });
    svg.append('text').attr('x', x(r.tahun) + x.bandwidth() / 2).attr('y', h - 6).attr('text-anchor', 'middle').text(r.tahun);
    svg.append('rect').attr('x', x(r.tahun) - 4).attr('y', 0).attr('width', x.bandwidth() + 8).attr('height', h).attr('fill', 'transparent')
      .on('pointermove', (ev) => show(ev, `${r.tahun}\n` + [...parts].reverse().map(([k, n]) => `${n}: ${r[k]} daerah`).join('\n'))).on('pointerleave', hide);
  });
});

// Pindah halaman lewat menu
const pages = [...document.querySelectorAll('.pj-page')];
function open(id, link) {
  if (!pages.some((p) => p.id === id)) return;
  pages.forEach((p) => { p.hidden = p.id !== id; });
  document.querySelectorAll('.pj-nav').forEach((b) => { if (b.dataset.page === id) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  if (link) dash.setLink(id);
  dash.runAll();
}
document.querySelectorAll('.pj-nav, .pj-go').forEach((b) => b.addEventListener('click', () => open(b.dataset.page, true)));
open(location.hash.slice(1), false);
let before = null;
window.addEventListener('beforeprint', () => { before = before || pages.map((p) => p.hidden); pages.forEach((p) => { p.hidden = false; }); dash.runAll(); });
window.addEventListener('afterprint', () => { if (before) pages.forEach((p, i) => { p.hidden = before[i]; }); before = null; });
