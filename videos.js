// Los vídeos que se graban con «Grabar»: se quedan en este aparato, en una base aparte, hasta que se borran.
// Los que se eligen de la galería no se copian: se leen de donde están.
R.vid = [];   // {id, n, ty, t, dur, s, fps, pre, movil, hecho} · mem: no ha cabido y solo vive mientras la app esté abierta
const almacenV = nombre => {
  let p = null; const mem = new Map();
  const abre = () => p || (p = new Promise((s, n) => {
    const q = indexedDB.open(nombre, 1); q.onupgradeneeded = () => { q.result.createObjectStore('m', { keyPath: 'id' }); q.result.createObjectStore('b'); };
    q.onsuccess = () => { q.result.onversionchange = () => { q.result.close(); p = null; }; q.result.onclose = () => { p = null; }; s(q.result); }; q.onerror = () => { p = null; n(q.error); };
  }));
  const haz = async (T, modo, fn) => { const d = await abre(); return new Promise((s, n) => { const t = d.transaction(T, modo), q = fn(t); t.oncomplete = () => s(q && q.result); t.onerror = () => n(t.error); t.onabort = () => n(t.error || new Error('no cabe')); }); };
  return {
    mem, lista: () => haz(['m'], 'readonly', t => t.objectStore('m').getAll()),
    pon: (m, f) => haz(['m', 'b'], 'readwrite', t => { t.objectStore('b').put(f, m.id); t.objectStore('m').put(m); }),
    ficha: m => haz(['m'], 'readwrite', t => { t.objectStore('m').put(m); }),
    lee: async id => mem.get(id) || await haz(['b'], 'readonly', t => t.objectStore('b').get(id)),
    quita: id => { const e = mem.delete(id); return haz(['m', 'b'], 'readwrite', t => { t.objectStore('b').delete(id); t.objectStore('m').delete(id); }).catch(x => { if (!e) throw x; }); },
    borra: () => { mem.clear(); return haz(['m', 'b'], 'readwrite', t => { t.objectStore('b').clear(); t.objectStore('m').clear(); }); }
  };
};
const VID = almacenV('ac-videos');
const vidDe = id => R.vid.find(v => v.id === id), vidOrd = () => R.vid.slice().sort((a, b) => b.t - a.t), vidTec = id => tecL().some(a => a.v.de === id), vidFalta = () => vidOrd().filter(v => !v.hecho && (v.mem || !vidTec(v.id)));
const vidPinta = () => { if (R.vista === 'nueva' || (R.vista === 'tests' && !R.gid && !tecleando())) pintar(); };
const nV = (x, d) => x.toFixed(d).replace('.', ',');
const mb = s => s >= 1e9 ? nV(s / 1e9, 1) + ' GB' : Math.max(1, Math.round(s / 1e6)) + ' MB';
async function vidCarga() { try { const L = await VID.lista(); R.vid = (L || []).filter(v => v && v.id && v.t > 0).concat(R.vid.filter(v => VID.mem.has(v.id))); } catch (e) { /* sin guardado: solo los de ahora */ } }
function vidGuarda(x) {   // lo llama la cámara al parar: el vídeo ya se puede medir mientras se termina de guardar
  const v = { id: 'v' + x.t.toString(36) + Math.random().toString(36).slice(2, 6), n: x.file.name || 'video.mp4', ty: x.file.type || 'video/mp4', t: x.t, dur: x.dur || null, s: x.file.size, fps: x.fps ? Math.round(x.fps) : null, pre: x.pre || null, movil: x.movil ? 1 : 0, hecho: 0 };
  VID.mem.set(v.id, x.file); R.vid.push(v); vidPinta();
  return { id: v.id, hecho: VID.pon(v, x.file).then(() => { VID.mem.delete(v.id); guardaFijo(); if (v.hecho) VID.ficha(v).catch(() => {}); return true; }, () => { v.mem = 1; vidPinta(); return false; }) };
}
async function vidArch(v) { const b = await VID.lee(v.id); return b ? new File([b], v.n, { type: v.ty, lastModified: v.t }) : null; }
const vidPara = (v, f) => ({ file: f, t: v.t, dur: v.dur, pre: v.pre, movil: !!v.movil, alHecho: () => { v.hecho = 1; if (!v.mem) VID.ficha(v).catch(() => {}); vidPinta(); } });
async function vidMide(id) { const v = vidDe(id); let f = null; try { f = v && await vidArch(v); } catch (e) { /* abajo */ } if (!f) return aviso('No encuentro ese vídeo en este aparato'); conVideo(null, [vidPara(v, f)]); }
// una carrera a medias pide su vídeo: si se grabó aquí, se abre solo
async function vidBusca(n, s) { const v = R.vid.find(x => x.n === n && x.s === s), f = v && await vidArch(v); return f ? vidPara(v, f) : null; }
const grabaYa = () => CM.grabar({ guardar: vidGuarda, medir: vidMide });
async function vidSaca(id) {   // a la galería: con el menú de compartir en el móvil; si no, se descarga
  const v = vidDe(id), f = v && await vidArch(v); if (!f) return aviso('No encuentro ese vídeo en este aparato'); let sh = false; try { sh = !!(navigator.canShare && navigator.canShare({ files: [f] })) && (esIOS || /Android/.test(navigator.userAgent)); } catch (e) { sh = false; }
  if (sh) { try { await navigator.share({ files: [f] }); } catch (e) { if (!(e && e.name === 'AbortError')) infBaja(f, v.n); } } else infBaja(f, v.n);
}
async function vidBorra(id) { const v = vidDe(id); if (!v || !confirm(vidTec(id) ? '¿Borrar este vídeo? Hay un análisis de técnica hecho con él: se quedan sus fotos y sus datos, pero no podrás volver a editarlo.' : v.hecho ? '¿Borrar este vídeo? La carrera medida se queda.' : '¿Borrar este vídeo? Aún no lo has medido.')) return; try { await VID.quita(id); R.vid = R.vid.filter(x => x.id !== id); R.vMas = ''; aviso('Vídeo borrado'); } catch (e) { aviso('No se ha podido borrar. Prueba otra vez.'); } pintar(); }
const cuandoG = t => { const d = new Date(t), h = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'), x = Math.round((new Date(R.hoy + 'T12:00:00') - new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12)) / 864e5); return (x === 0 ? 'Hoy' : x === 1 ? 'Ayer' : d.getDate() + '/' + (d.getMonth() + 1)) + ', ' + h; };
const filaV = v => '<div class="tcar fijo"><span class="tc1"><b>' + cuandoG(v.t) + (v.dur ? ' · ' + nV(v.dur, 0) + ' s' : '') + '</b><small>' + [v.hecho ? 'Medido' : vidTec(v.id) ? 'Con análisis de técnica' : 'Sin medir', v.fps ? v.fps + ' fps' : '', mb(v.s)].filter(Boolean).join(' · ') + (v.mem ? ' · <b class="rojo">sin guardar</b>' : '') + '</small></span><button class="btn sec peq" data-act="vMide" data-arg="' + esc(v.id) + '">' + (v.hecho ? 'Volver a medir' : 'Medir') + '</button><button class="ibtn vmas" data-act="vMas" data-arg="' + esc(v.id) + '" aria-expanded="' + (R.vMas === v.id) + '" aria-label="Más opciones de este vídeo">⋯</button></div>'
  + (R.vMas === v.id ? '<div class="fila vacc"><button class="lnk" data-act="vSaca" data-arg="' + esc(v.id) + '">Guardar en el móvil</button><button class="lnk" data-act="tecDeV" data-arg="' + esc(v.id) + '">Analizar la técnica</button><button class="lnk rojo" data-act="vBorra" data-arg="' + esc(v.id) + '">Borrar</button></div>' : '');
const cardV = (L, tit, pie) => L.length ? '<div class="card"><h2>' + tit + '</h2><div class="lis">' + L.map(filaV).join('') + '</div>' + (pie ? '<p class="mut">' + pie + '</p>' : '') + '</div>' : '';
const vidPorMedir = () => { const L = vidFalta(); return cardV(L.slice(0, 3), 'Vídeos por medir · ' + L.length, L.length > 3 ? 'Los demás, en «Nueva carrera».' : L.some(v => v.mem) ? 'Alguno no cabe en este aparato: guárdalo en el móvil antes de cerrar la app.' : ''); };
const vidTodos = () => cardV(vidOrd(), 'Vídeos grabados aquí', 'Ocupan ' + mb(R.vid.reduce((a, v) => a + v.s, 0)) + '. No van en la copia de seguridad: si quieres conservar alguno, guárdalo en el móvil.');
async function vidAcc(a, g) { if (a === 'graba') grabaYa(); else if (a === 'vMide') await vidMide(g); else if (a === 'vSaca') await vidSaca(g); else if (a === 'vBorra') await vidBorra(g); else if (a === 'vMas') { R.vMas = R.vMas === g ? '' : g; pintar(); } }
