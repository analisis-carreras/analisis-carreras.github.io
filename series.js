// Las series de carrera del plan (almacén 6.6): se elige el día, se miden y cada tiempo va al «Hoy» de quien la corrió.
// De una persona, todas sus repeticiones seguidas; de varias en el mismo vídeo, por la cámara de siempre (guardaG y NB.mandaC). El almacén decide la repetición y no pisa nada.
const SP = (() => {
  const DIAS = 31; let dia = '', D = null, carg = 0, err = '', ocup = '';   // D: { dia, L: [{ id, si, B: [{ b, R: [{ n, d, t }] }] }] }
  const cola = () => NB.dato('ser') || [], sinEnviar = () => cola().filter(x => !x.ok).length, nm = x => String(x).replace('.', ',');
  const min = () => { const d = new Date(R.hoy + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - DIAS); return d.toISOString().slice(0, 10); };
  const cabe = (c, f) => c.an ? 'Falta el día exacto.' : c.dia < min() ? 'Tiene más de un mes: apúntalo en Entrenador.' : c.dia > R.hoy ? 'Ese día aún no ha llegado.' : !((f.t || [])[c.P.length - 1] > 0) ? 'Falta su tiempo final.' : '';
  const tit = b => b.R.filter(g => g.d).map(g => g.n + ' × ' + nm(g.d) + ' m').join(' + ');
  const porId = (z, id, f) => z.map(x => x.k === id ? Object.assign({}, x, f) : x);
  const ponCola = fn => NB.pon({ ser: (L => L.filter(x => !x.ok).concat(L.filter(x => x.ok).slice(-60)).sort((a, b) => a.t - b.t))(fn(cola())) });
  async function trae() {
    const d = dia, n = ++carg; err = ''; pinta(); let r = null, m = ''; try { r = await NB.api({ a: 'tc.plan', dia: d }, 90000); } catch (e) { m = NB.mal(e); }
    if (n !== carg) return; carg = 0; if (r) D = { dia: d, L: r.L || [] }; err = m; pinta();
  }
  const pinta = () => { if (R.vista === 'serp') pintar(); };
  function vista() {
    let o = cab('Nueva carrera', 'Series del plan', 'atras') + '<label class="mut" for="sp-d">Día del entreno</label><input class="inp" type="date" id="sp-d" value="' + dia + '" min="' + min() + '" max="' + R.hoy + '">' + (err ? '<div class="alarma" role="alert">' + esc(err) + '</div><button class="btn sec" data-act="nbSact">Probar otra vez</button>' : '');
    const Q = cola().filter(x => !x.ok || x.dia === dia).reverse();
    if (Q.length) o += '<div class="card" id="sp-q"><h2>Medidas aquí</h2><ul class="nb-l">' + Q.map(x => '<li><b>' + esc(x.n) + '</b><small>' + esc((x.dia === dia ? '' : TS.fDiaL(x.dia) + ' · ') + x.T.map(z => (z.ri + 1) + '.ª ' + TS.fT(z.P[z.P.length - 1][1])).join(' · ')) + '</small><small>' + (ocup === x.k ? 'Un momento…' : x.ok ? 'En su «Hoy».' : '<b>Sin enviar.</b> ' + esc(x.err || '')) + '</small><span class="nb-bs">' + (x.ok ? '' : '<button class="btn sec peq" data-act="nbSre" data-arg="' + x.k + '"' + (ocup ? ' disabled' : '') + '>Enviar</button>') + '<button class="btn sec peq" data-act="nbSqu" data-arg="' + x.k + '"' + (ocup ? ' disabled' : '') + '>' + (x.ok ? 'Quitar de su «Hoy»' : 'Borrar') + '</button></span></li>').join('') + '</ul></div>';
    if (!D || D.dia !== dia) return o + (carg ? '<p class="mut">Mirando el plan de tus atletas…</p>' : '') + '</main>';
    const C = D.L.filter(x => x.B.length && NB.nomDe(x.id)).map(x => Object.assign({ n: NB.nomDe(x.id) }, x)).sort((a, b) => a.n.localeCompare(b.n, 'es')), S = D.L.filter(x => !x.si && NB.nomDe(x.id)).map(x => NB.nomDe(x.id));
    o += '<button class="btn" data-act="nbSvar">Varios en el mismo vídeo</button>';
    o += C.length ? C.map(x => '<div class="card"><h2>' + esc(x.n) + '</h2>' + x.B.map(b => { const T = b.R.map(g => g.t).flat(), k = T.filter(Boolean).length; return '<button class="btn sec" data-act="nbSmed" data-arg="' + esc(x.id + '|' + b.b) + '">' + esc(tit(b)) + '</button><p class="mut">' + (k ? k === T.length ? 'Ya tiene todos los tiempos.' : 'Tiene ' + k + ' de ' + T.length + ' tiempos.' : 'Aún sin tiempos.') + '</p>'; }).join('') + '</div>').join('') : '<div class="card"><p>Ese día nadie tiene series de carrera en su plan publicado.</p><p class="mut">Con «Varios en el mismo vídeo» puedes medirlas igual: van como serie suelta de ese día.</p></div>';
    if (S.length) o += '<p class="mut">Sin terminar el alta: ' + esc(S.join(', ')) + '.</p>';
    return o + '<p class="mut">Cada atleta ve los tiempos en su «Hoy», como puestos por ti.</p></main>';
  }
  function mide(g) {
    const [id, ...z] = g.split('|'), x = D && D.L.find(y => y.id === id), b = x && x.B.find(y => y.b === z.join('|')); if (!b) return; const n = NB.nomDe(id), dd = D.dia;
    const o = CM.deSerie({ rp: b.R.map(r => ({ n: r.n, d: r.d })), tit: '' }, { tt: b.R.map(r => r.t) }, n + ' · ' + TS.fDiaL(dd)); if (!o) return; o.boton = 'Enviar a su «Hoy»';
    o.alListo = async Q => {
      const T = Q.tandas.filter(y => y.t[y.t.length - 1] > 0).map(y => { const [gi, ri] = String(y.id).split('|').map(Number); return { gi, ri, P: y.pts.map((p, i) => [p.m, y.t[i]]).filter(p => p[1] != null), pisa: b.R[gi].t[ri] > 0 ? 1 : 0 }; });
      if (!T.length) return aviso('Falta la meta: sin el tiempo final no se puede guardar'); const k = 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      try { await ponCola(L => L.concat([{ k, id, n, dia: dd, b: b.b, T, cam: Q.cam ? { fps: Q.fps, err: Q.err, sal: Q.sal } : null, t: Date.now() }])); } catch (e) { return aviso('No se ha podido guardar en este aparato'); }
      await manda(k);
    };
    CM.abrir(o);
  }
  async function manda(k) {   // primero se guarda aquí, y después se envía: sin conexión no se pierde
    const x = cola().find(y => y.k === k); if (!x || ocup) return; ocup = k; pinta(); let f;
    try {
      const r = await NB.api({ a: 'tc.serie', id: x.id, dia: x.dia, gid: x.k, b: x.b, T: x.T, cam: x.cam }), ya = r.R.filter(y => y.ya), en = r.R.filter(y => y.iid).map(y => ({ iid: y.iid, gi: y.gi, ri: y.ri, t: y.t }));
      if (ya.length && confirm(x.n + ' ya tiene ' + ya.map(y => (y.ri + 1) + '.ª ' + TS.fT(y.ya)).join(', ') + ', puesto después de que lo mirases. ¿Cambiarlo por lo medido?')) { const E = await NB.api({ a: 'tc.serie', id: x.id, dia: x.dia, gid: x.k, b: x.b, T: x.T.filter(z => ya.some(y => y.gi === z.gi && y.ri === z.ri)).map(z => Object.assign({}, z, { pisa: 1 })), cam: x.cam }); E.R.forEach(y => { if (y.iid) en.push({ iid: y.iid, gi: y.gi, ri: y.ri, t: y.t }); }); }
      f = { ok: 1, en, err: '', T: x.T.filter(z => en.some(y => y.gi === z.gi && y.ri === z.ri)) };
    } catch (e) { f = { err: e && e.code === 'plan' ? 'Su plan de ese día ha cambiado: mídelo otra vez.' : e && e.code === 'dia' ? 'Tiene más de un mes: apúntalo en Entrenador.' : NB.mal(e) }; }
    ocup = ''; await ponCola(L => f.ok && !f.en.length ? L.filter(y => y.k !== k) : porId(L, k, f)); aviso(f.ok ? f.en.length ? 'Guardado: le sale en su «Hoy»' : 'Se queda lo que ya tenía' : 'Guardado aquí, sin enviar'); if (f.ok && dia) await trae(); else pinta();
  }
  async function quita(k) {
    const x = cola().find(y => y.k === k); if (!x || ocup) return; if (!confirm(x.ok ? '¿Quitar estos tiempos del «Hoy» de ' + x.n + '?' : '¿Borrar estos tiempos sin enviarlos?')) return;
    if (x.ok) { ocup = k; pinta(); try { const r = await NB.api({ a: 'tc.serieX', id: x.id, dia: x.dia, gid: x.k, en: x.en }); aviso(r.quedan ? 'Quitado. Se queda lo que ha cambiado en su app' : 'Quitado'); } catch (e) { ocup = ''; aviso(NB.mal(e)); return pinta(); } ocup = ''; }
    await ponCola(L => L.filter(y => y.k !== k)); if (x.ok) await trae(); else pinta();
  }
  // en la cámara, con varios: a qué repetición irá cada uno (ids: los de esta app)
  // las repeticiones de una distancia, en el orden de la sesión
  const reps = (x, m) => { const L = []; ((x || {}).B || []).forEach(b => b.R.forEach((g, gi) => { if (g.d === m) g.t.forEach((t, ri) => L.push({ b: b.b, gi, ri, n: g.n, t })); })); return L; }, pocas = (L, m) => 'En su plan solo hay ' + L.length + ' de ' + nm(m) + ' m: elige otra repetición.';
  async function destino(ids, d, m, rep) {
    const o = { _n: 0 }, T = {}; ids.forEach(i => { const t = NB.quien((atl(i) || {}).nombre || ''); if (t) T[i] = t; else o[i] = 'no está en tu grupo'; });
    const Y = Object.values(T), r = d < min() || d > R.hoy ? null : Y.length ? await NB.api({ a: 'tc.plan', dia: d, ids: Y }) : { L: [] };
    Object.keys(T).forEach(i => { const x = r && r.L.find(y => y.id === T[i]); if (!r) { o[i] = 'solo se puede enviar de hoy a hace ' + DIAS + ' días'; return; } if (!x || !x.si) { o[i] = 'le falta terminar el alta en su app'; return; }
      const L = reps(x, m), hay = L.length, q = rep ? L[rep - 1] : L.find(z => !z.t), h = q && (q.ri + 1) + '.ª de ' + q.n + ' × ' + nm(m) + ' m'; o._n = Math.max(o._n, hay);
      o[i] = rep && hay ? !q ? pocas(L, m) : q.t ? 'su ' + rep + '.ª ya tiene ' + TS.fT(q.t) + ': no se cambia' : h : h || (hay ? 'ya tiene todas las de ' + nm(m) + ' m: irá como serie suelta de ese día' : 'no tiene ' + nm(m) + ' m en su plan de ese día: irá como serie suelta'); });
    return o;
  }
  function acc(a, g) {
    if (a === 'nbSer') { dia = R.hoy; D = null; ira('serp'); return trae(); } if (a === 'nbSact') return trae(); if (a === 'nbSre') return manda(g); if (a === 'nbSqu') return quita(g); if (a === 'nbSmed') return mide(g);
    if (a === 'nbSvar') { const F = new Map(); ((D || {}).L || []).forEach(x => x.B.forEach(b => b.R.forEach(r => { if (r.d >= 20 && r.d <= 3000 && r.t.some(t => !t)) F.set(r.d, (F.get(r.d) || 0) + 1); }))); const m = ([...F].sort((p, q) => q[1] - p[1])[0] || [])[0];   // la que más gente tiene por medir; si empatan, la primera de la sesión
      return conVideo(null, null, null, { serie: { dest: 'serie', D: m || 200, dia } }); }
  }
  document.addEventListener('change', e => { if (e.target.id === 'sp-d' && /^\d{4}-\d\d-\d\d$/.test(e.target.value)) { const v = e.target.value; dia = v > R.hoy ? R.hoy : v < min() ? min() : v; e.target.blur(); trae(); } });
  return { vista, acc, cabe, reps, pocas, destino, sinEnviar };
})();
