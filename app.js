/* MediaLab TP 1.2: aplikasi multimedia sekolah.
 * Seluruh fitur berjalan tanpa server/backend. Unggahan disimpan sebagai Blob
 * di IndexedDB pada perangkat/browser ini. Berkas demo menggunakan aset lokal.
 */
'use strict';

const SAMPLE_MEDIA = [
  {id:'sample-rpl', demo:true, type:'gambar', title:'Praktik Pemrograman RPL', description:'Ilustrasi kegiatan siswa saat membuat dan menguji proyek pemrograman di laboratorium komputer.', source:'Media pembelajaran orisinal', alt:'Ilustrasi dua siswa mengerjakan kode pada komputer laboratorium.', tags:['RPL','Laboratorium'], src:'assets/images/praktik-rpl.svg', date:'2026-09-01'},
  {id:'sample-pameran', demo:true, type:'gambar', title:'Pameran Karya Siswa', description:'Suasana pameran karya dan hasil proyek yang dipresentasikan oleh peserta didik.', source:'Media pembelajaran orisinal', alt:'Ilustrasi tiga stan pameran karya teknologi siswa.', tags:['Pameran','Kreativitas'], src:'assets/images/pameran-karya.svg', date:'2026-09-02'},
  {id:'sample-ekskul', demo:true, type:'gambar', title:'Kegiatan Ekstrakurikuler', description:'Aktivitas pengembangan minat, bakat, kerja sama, dan kreativitas di lingkungan sekolah.', source:'Media pembelajaran orisinal', alt:'Ilustrasi siswa melakukan kegiatan olahraga dan musik di halaman sekolah.', tags:['Ekstrakurikuler','Sekolah'], src:'assets/images/ekstrakurikuler.svg', date:'2026-09-03'},
  {id:'sample-audio', demo:true, type:'audio', title:'Musik Pengiring Kegiatan', description:'Musik instrumental pendek yang dibuat khusus untuk mendemonstrasikan pemutaran audio HTML5.', source:'Audio contoh orisinal', alt:'Musik pengiring untuk demonstrasi multimedia sekolah.', tags:['Audio','Musik'], src:'assets/audio/musik-pengiring.mp3', date:'2026-09-04'},
  {id:'sample-video', demo:true, type:'video', title:'Tur Galeri Kegiatan', description:'Video dokumentasi contoh berdurasi 12 detik yang menggabungkan tiga ilustrasi kegiatan sekolah dan audio pengiring.', source:'Video contoh orisinal', alt:'Video berisi ilustrasi praktik RPL, pameran karya, dan ekstrakurikuler.', tags:['Video','Dokumentasi'], src:'assets/video/tur-kegiatan.mp4', poster:'assets/video/video-cover.jpg', date:'2026-09-05'}
];
const TEST_ITEMS = [
  {title:'Gambar tampil dari jalur yang benar', desc:'Buka minimal 3 gambar. Pastikan semua tampil dan tidak ada ikon atau pesan berkas rusak.'},
  {title:'Teks alternatif dan rasio gambar sesuai', desc:'Periksa deskripsi alternatif gambar, ukuran tampilan, dan responsivitas saat lebar layar berubah.'},
  {title:'Audio dapat diputar, dijeda, dan diatur volumenya', desc:'Coba play/pause dan volume. Pastikan audio tidak langsung berbunyi saat halaman pertama dibuka.'},
  {title:'Video memiliki kontrol dan tampil proporsional', desc:'Putar video sampai selesai, coba pause, dan periksa gambar poster serta rasio video.'},
  {title:'Navigasi dan tampilan berfungsi pada layar kecil', desc:'Uji tab, pencarian, dialog pratinjau, dan susunan kartu pada tampilan ponsel.'},
  {title:'Sumber, ukuran berkas, dan perbaikan dicatat', desc:'Cek nama berkas, format, hak penggunaan, serta dokumentasikan masalah dan hasil uji ulang.'}
];
const dbName = 'medialab_tp12_database_v1';
const mediaStore = 'media';
const prefsKey = 'medialab_tp12_favorites';
const testsKey = 'medialab_tp12_checks';
const groupKey = 'medialab_tp12_group_v1';
const groupDefaults = {name:'Kelompok 1', className:'XII RPL', members:[]};
const allowedRoles = ['Ketua Kelompok','Anggota','Desainer Gambar','Editor Audio','Editor Video','Pengembang Aplikasi','Penguji & Dokumentator'];
function loadGroup(){
  const stored=safeJson(storageGet(groupKey),null);
  if(!stored || typeof stored!=='object' || Array.isArray(stored)) return structuredClone(groupDefaults);
  return {name:String(stored.name||groupDefaults.name).slice(0,65),className:String(stored.className||groupDefaults.className).slice(0,45),members:Array.isArray(stored.members)?stored.members.filter(m=>m&&typeof m==='object').slice(0,40).map(m=>({id:String(m.id||''),name:String(m.name||'').slice(0,100),number:m.number===null||m.number===undefined?'':String(m.number).slice(0,2),role:allowedRoles.includes(m.role)?m.role:'Anggota'})).filter(m=>m.id&&m.name):[]};
}
const maxFileBytes = 50 * 1024 * 1024;
const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const icon = name => `<svg class="icon" aria-hidden="true"><use href="#ic-${name}"></use></svg>`;
const escapeHtml = input => String(input ?? '').replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const storageGet = key => { try { return localStorage.getItem(key); } catch { return null; } };
const storageSet = (key, value) => { try { localStorage.setItem(key,value); return true; } catch { return false; } };
const safeJson = (s, fallback) => { try { return JSON.parse(s) ?? fallback; } catch { return fallback; } };
const state = {
  db:null, persistence:true, stored:[], urls:new Map(), filter:'semua', search:'', sort:'terbaru',
  favorites:new Set(safeJson(storageGet(prefsKey),[])),
  tests:safeJson(storageGet(testsKey),Array(6).fill(false)),
  group:loadGroup(), editingMemberId:null,
  editingId:null, selectedFile:null, toastHandle:null, previewId:null
};
if (!Array.isArray(state.tests) || state.tests.length !== 6) state.tests=Array(6).fill(false);

function openDatabase() {
  return new Promise((resolve,reject)=>{
    if (!('indexedDB' in window)) return reject(new Error('IndexedDB tidak tersedia'));
    const request = indexedDB.open(dbName,1);
    request.onupgradeneeded=()=>{
      const db=request.result;
      if (!db.objectStoreNames.contains(mediaStore)) db.createObjectStore(mediaStore,{keyPath:'id'});
    };
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error || new Error('Database gagal dibuka'));
  });
}
function dbRequest(operation, data) {
  return new Promise((resolve,reject)=>{
    if (!state.db) return resolve(operation==='getAll'?[]:undefined);
    const tx=state.db.transaction(mediaStore,operation==='getAll'?'readonly':'readwrite');
    const store=tx.objectStore(mediaStore);
    const req=operation==='getAll'?store.getAll():operation==='put'?store.put(data):store.delete(data);
    let result;
    req.onsuccess=()=>{result=req.result};
    tx.oncomplete=()=>resolve(result);
    tx.onerror=()=>reject(tx.error || new Error('Penyimpanan gagal'));
    tx.onabort=()=>reject(tx.error || new Error('Penyimpanan dibatalkan'));
  });
}
function allMedia(){return [...state.stored,...SAMPLE_MEDIA];}
function findMedia(id){return allMedia().find(item=>item.id===id);}
function mediaUrl(item){
  if(item.demo) return item.src;
  if(!state.urls.has(item.id)) state.urls.set(item.id,URL.createObjectURL(item.blob));
  return state.urls.get(item.id);
}
function revokeUrl(id){if(state.urls.has(id)){URL.revokeObjectURL(state.urls.get(id));state.urls.delete(id)}}
function mediaLabel(type){return ({gambar:'Gambar',audio:'Audio',video:'Video'})[type]||'Media'}
function typeIcon(type){return ({gambar:'image',audio:'music',video:'video'})[type]||'file'}
function readableSize(bytes){if(!Number.isFinite(bytes)) return 'Contoh'; if(bytes<1024) return bytes+' B';if(bytes<1048576)return (bytes/1024).toFixed(1)+' KB';return (bytes/1048576).toFixed(1)+' MB'}
function mediaTypeOf(file){
  const t=(file.type||'').toLowerCase(), name=file.name.toLowerCase();
  if (t.startsWith('image/') || /\.(png|jpg|jpeg|webp|gif|svg)$/i.test(name))return 'gambar';
  if (t.startsWith('audio/') || /\.(mp3|wav|ogg|m4a)$/i.test(name))return 'audio';
  if (t.startsWith('video/') || /\.(mp4|webm)$/i.test(name))return 'video';
  return null;
}
function toast(message){
  const el=$('#toast'); el.textContent=message;el.hidden=false;
  clearTimeout(state.toastHandle);state.toastHandle=setTimeout(()=>el.hidden=true,3500);
}
function savePrefs(){storageSet(prefsKey,JSON.stringify([...state.favorites]));}
function isFavorite(id){return state.favorites.has(id)}
function toggleFavorite(id){
  if(isFavorite(id))state.favorites.delete(id);else state.favorites.add(id);
  savePrefs();renderGallery();
  if(state.previewId===id) updatePreviewFavorite(id);
}
function updateStats(){
  const list=allMedia();
  $('#countAll').textContent=list.length;
  $('#countImage').textContent=list.filter(i=>i.type==='gambar').length;
  $('#countAudio').textContent=list.filter(i=>i.type==='audio').length;
  $('#countVideo').textContent=list.filter(i=>i.type==='video').length;
}
function filteredMedia(){
  const q=state.search.trim().toLocaleLowerCase('id');
  return allMedia().filter(item=>{
    if(state.filter==='favorit'&&!isFavorite(item.id))return false;
    if(state.filter!=='favorit'&&state.filter!=='semua'&&item.type!==state.filter)return false;
    if(!q)return true;
    return [item.title,item.description,item.source,item.type,...item.tags].some(s=>String(s||'').toLocaleLowerCase('id').includes(q));
  }).sort((a,b)=>{
    if(state.sort==='judul')return a.title.localeCompare(b.title,'id');
    if(state.sort==='jenis')return a.type.localeCompare(b.type,'id')||a.title.localeCompare(b.title,'id');
    return String(b.date).localeCompare(String(a.date));
  });
}
function thumbFor(item){
  if(item.type==='audio') return `<div class="cover-audio card-cover"><div class="audio-disk">${icon('music')}</div><div class="audio-bars" aria-hidden="true">${[4,8,13,5,17,8,12,4,15,7,11,3].map(h=>`<i style="--h:${h}"></i>`).join('')}</div></div>`;
  const src=item.type==='video'?(item.poster||'assets/video/video-cover.jpg'):mediaUrl(item);
  return `<div class="card-cover"><img class="cover-image" loading="lazy" src="${escapeHtml(src)}" alt="${escapeHtml(item.alt||item.title)}">${item.type==='video'?`<span class="video-play">${icon('play')}</span>`:''}</div>`;
}
function renderCard(item){
  const fav=isFavorite(item.id), source=item.demo?'Contoh bawaan':(item.source||'Unggahan lokal');
  const div=document.createElement('article');div.className='media-card';
  div.innerHTML=`<div class="cover-wrap" style="position:relative">${thumbFor(item)}<span class="card-type">${icon(typeIcon(item.type))}${mediaLabel(item.type)}</span><button type="button" class="card-favorite ${fav?'is-favorite':''}" data-action="favorite" data-id="${escapeHtml(item.id)}" aria-pressed="${fav}" aria-label="${fav?'Hapus dari':'Tambahkan ke'} favorit: ${escapeHtml(item.title)}">${icon('heart')}</button></div><div class="card-info"><h3>${escapeHtml(item.title)}</h3><p>${escapeHtml(item.description||'Karya multimedia dari koleksi kegiatan sekolah.')}</p><div class="tags">${(item.tags||[]).slice(0,3).map(t=>`<span class="tag">${escapeHtml(t)}</span>`).join('')}</div><div class="card-footer"><span class="card-source" title="${escapeHtml(source)}">${escapeHtml(source)}</span><div class="card-actions"><button class="card-view" type="button" data-action="preview" data-id="${escapeHtml(item.id)}">Lihat media</button>${item.demo?'':`<button type="button" class="card-more card-edit" data-action="edit" data-id="${escapeHtml(item.id)}" aria-label="Ubah ${escapeHtml(item.title)}">${icon('edit')}</button><button type="button" class="card-more card-delete" data-action="delete" data-id="${escapeHtml(item.id)}" aria-label="Hapus ${escapeHtml(item.title)}">${icon('trash')}</button>`}</div></div></div>`;
  return div;
}
function renderGallery(){
  updateStats();const media=filteredMedia(), grid=$('#mediaGrid');
  grid.replaceChildren(...media.map(renderCard));
  $('#visibleCount').textContent=`(${media.length})`;
  $('#emptyState').hidden=media.length!==0;
  $$('.tab').forEach(t=>{const active=t.dataset.filter===state.filter;t.classList.toggle('active',active);t.setAttribute('aria-pressed',String(active))});
}
function view(name){
  if(!['galeri','kelompok','pengujian'].includes(name))name='galeri';
  $$('.app-view').forEach(v=>v.hidden=v.id!=='view-'+name);
  $$('[data-nav]').forEach(b=>{const current=b.dataset.nav===name;b.classList.toggle('active',current);if(current)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
  if(location.hash!=='#'+name) history.replaceState(null,'','#'+name);
  window.scrollTo({top:0,behavior:'instant'});
}
function openMediaDialog(editId=null){
  state.editingId=editId;state.selectedFile=null;
  $('#mediaForm').reset();$('#formFeedback').hidden=true;
  const item=editId?state.stored.find(x=>x.id===editId):null;
  $('#mediaModalTitle').textContent=item?'Edit Informasi Media':'Tambah Media Baru';
  $('#dropTitle').textContent=item?'Ganti berkas jika diperlukan':'Klik atau tarik file ke sini';
  $('#mediaType').value=item?mediaLabel(item.type):'Otomatis dari file';
  if(item){
    $('#mediaTitle').value=item.title;
    $('#mediaDescription').value=item.description||'';
    $('#mediaAlt').value=item.alt||'';
    $('#mediaSource').value=item.source||'';
    $('#mediaTags').value=(item.tags||[]).join(', ');
  }
  $('#mediaDialog').showModal();
}
function feedback(message){const f=$('#formFeedback');f.textContent=message;f.hidden=false;}
function fileSelected(file){
  if(!file)return;
  if(file.size>maxFileBytes){feedback('Ukuran file melebihi 50 MB. Kompres dahulu sebelum mengunggah.');return;}
  const type=mediaTypeOf(file);
  if(!type){feedback('Jenis file belum didukung. Gunakan gambar, audio, atau video MP4/WebM.');return;}
  state.selectedFile=file;$('#formFeedback').hidden=true;
  $('#dropTitle').textContent=file.name+' · '+readableSize(file.size);
  $('#mediaType').value=mediaLabel(type);
  if(!$('#mediaTitle').value.trim())$('#mediaTitle').value=file.name.replace(/\.[^.]+$/,'').replace(/[-_]/g,' ');
}
async function saveMedia(e){
  e.preventDefault();
  const title=$('#mediaTitle').value.trim();
  const file=state.selectedFile;
  if(!title){feedback('Judul media wajib diisi.');return;}
  if(!file&&!state.editingId){feedback('Pilih berkas gambar, audio, atau video terlebih dahulu.');return;}
  const old=state.editingId?state.stored.find(i=>i.id===state.editingId):null;
  if(state.editingId&&!old){feedback('Media yang akan diedit tidak ditemukan.');return;}
  const item={
    id:old?.id||('user-'+(crypto.randomUUID?.()||Date.now()+'-'+Math.random().toString(36).slice(2))),
    demo:false, type:file?mediaTypeOf(file):old.type, title,
    description:$('#mediaDescription').value.trim(),
    alt:$('#mediaAlt').value.trim(),source:$('#mediaSource').value.trim(),
    tags:$('#mediaTags').value.split(',').map(t=>t.trim()).filter(Boolean).slice(0,5),
    blob:file||old.blob, originalName:file?.name||old.originalName,
    mime:file?.type||old.mime,date:old?.date||new Date().toISOString(),
    size:file?.size||old.size
  };
  $('#saveMedia').disabled=true;
  try{
    await dbRequest('put',item);
    if(old)revokeUrl(old.id);
    state.stored=state.stored.filter(i=>i.id!==item.id);
    state.stored.push(item);
    $('#mediaDialog').close();renderGallery();
    toast(old?'Informasi media berhasil diperbarui.':'Media baru berhasil ditambahkan.');
    if(!state.db)toast('Media tersimpan sementara. Aktifkan penyimpanan browser agar tidak hilang saat dimuat ulang.');
    view('galeri');
  }catch(err){console.error(err);feedback('Gagal menyimpan media. Penyimpanan browser mungkin penuh atau dinonaktifkan. Coba kompres berkas.');}
  finally{$('#saveMedia').disabled=false;}
}
async function deleteMedia(id){
  const item=state.stored.find(i=>i.id===id);if(!item)return;
  if(!confirm(`Hapus "${item.title}" dari koleksi browser ini?`))return;
  try{
    await dbRequest('delete',id);
    state.stored=state.stored.filter(i=>i.id!==id);
    state.favorites.delete(id);savePrefs();revokeUrl(id);renderGallery();toast('Media berhasil dihapus.');
  }catch(err){console.error(err);toast('Gagal menghapus media.');}
}
function updatePreviewFavorite(id){
  const btn=$('#previewFavorite'),fav=isFavorite(id);
  btn.innerHTML=icon('heart')+(fav?' Hapus favorit':' Tambah favorit');
  btn.dataset.id=id;
  btn.setAttribute('aria-pressed',String(fav));
}
function openPreview(id){
  const item=findMedia(id);if(!item)return;
  state.previewId=id;
  $('#previewTitle').textContent=item.title;
  const container=$('#previewMedia');container.classList.toggle('audio-preview',item.type==='audio');
  container.replaceChildren();
  const src=mediaUrl(item);
  if(item.type==='gambar'){
    const img=document.createElement('img');img.src=src;img.alt=item.alt||item.title;container.append(img);
  }else if(item.type==='audio'){
    const visual=document.createElement('div');visual.className='preview-audio-art';visual.innerHTML=icon('music');container.append(visual);
    const audio=document.createElement('audio');audio.controls=true;audio.preload='metadata';audio.src=src;audio.setAttribute('aria-label','Pemutar audio '+item.title);container.append(audio);
  }else{
    const video=document.createElement('video');video.controls=true;video.preload='metadata';video.playsInline=true;video.src=src;
    if(item.poster)video.poster=item.poster;
    video.setAttribute('aria-label','Pemutar video '+item.title);container.append(video);
  }
  $('#previewMeta').innerHTML=`<strong>${mediaLabel(item.type)}</strong> · ${escapeHtml(item.source||'Karya siswa')}${item.demo?' · Media contoh':` · ${readableSize(item.size)}`}`;
  $('#previewDesc').textContent=item.description||'Tidak ada deskripsi tambahan.';
  $('#previewTags').innerHTML=(item.tags||[]).map(t=>`<span class="tag">${escapeHtml(t)}</span>`).join('');
  updatePreviewFavorite(id);
  const a=$('#previewDownload');a.href=src;a.download=item.originalName||src.split('/').pop()||'berkas-media';
  $('#previewDialog').showModal();
}
function saveGroup(){
  const saved=storageSet(groupKey,JSON.stringify(state.group));
  if(!saved)toast('Perubahan belum dapat disimpan permanen. Periksa izin penyimpanan browser.');
  return saved;
}
function memberInitials(name){return name.trim().split(/\s+/).slice(0,2).map(w=>w[0]?.toLocaleUpperCase('id-ID')||'').join('')||'?';}
function renderGroup(){
  $('#groupName').value=state.group.name;
  $('#groupClass').value=state.group.className;
  $('#memberCount').textContent=`(${state.group.members.length} anggota)`;
  const grid=$('#memberList');
  grid.replaceChildren();
  state.group.members.forEach((m,i)=>{
    const card=document.createElement('article');
    card.className='member-card';
    card.innerHTML=`<div class="member-avatar" aria-hidden="true">${escapeHtml(memberInitials(m.name))}</div><div class="member-main"><div class="member-order">ANGGOTA ${String(i+1).padStart(2,'0')}${m.number?' · ABSEN '+escapeHtml(m.number):''}</div><h3>${escapeHtml(m.name)}</h3><span class="member-role">${escapeHtml(m.role)}</span></div><div class="member-actions"><button type="button" data-member-action="edit" data-member-id="${escapeHtml(m.id)}" aria-label="Edit ${escapeHtml(m.name)}" title="Edit anggota">${icon('edit')}</button><button type="button" data-member-action="delete" data-member-id="${escapeHtml(m.id)}" aria-label="Hapus ${escapeHtml(m.name)}" title="Hapus anggota">${icon('trash')}</button></div>`;
    grid.append(card);
  });
  $('#membersEmpty').hidden=state.group.members.length!==0;
}
function openMemberDialog(editId=null){
  state.editingMemberId=editId;
  $('#memberForm').reset();
  $('#memberFeedback').hidden=true;
  const member=state.group.members.find(m=>m.id===editId);
  $('#memberDialogTitle').textContent=member?'Edit Data Anggota':'Tambah Anggota Kelompok';
  if(member){
    $('#memberName').value=member.name;
    $('#memberNumber').value=member.number;
    $('#memberRole').value=member.role;
  }else{$('#memberRole').value=state.group.members.length?'Anggota':'Ketua Kelompok';}
  $('#memberDialog').showModal();
  $('#memberName').focus();
}
function saveMember(e){
  e.preventDefault();
  const name=$('#memberName').value.trim().replace(/\s+/g,' ');
  const number=$('#memberNumber').value.trim();
  const role=$('#memberRole').value;
  if(!name){$('#memberFeedback').textContent='Nama lengkap siswa wajib diisi.';$('#memberFeedback').hidden=false;return;}
  if(number && (!/^[0-9]+$/.test(number) || +number<1 || +number>60)){$('#memberFeedback').textContent='Nomor absen harus berupa angka 1 sampai 60.';$('#memberFeedback').hidden=false;return;}
  const exists=state.group.members.some(m=>m.name.toLocaleLowerCase('id-ID')===name.toLocaleLowerCase('id-ID') && m.id!==state.editingMemberId);
  if(exists){$('#memberFeedback').textContent='Nama siswa tersebut sudah ada dalam kelompok ini.';$('#memberFeedback').hidden=false;return;}
  if(state.editingMemberId){
    const m=state.group.members.find(m=>m.id===state.editingMemberId);
    if(!m)return;
    Object.assign(m,{name,number,role:allowedRoles.includes(role)?role:'Anggota'});
  }else{
    if(state.group.members.length>=40){$('#memberFeedback').textContent='Daftar kelompok maksimal 40 siswa.';$('#memberFeedback').hidden=false;return;}
    const id='member-'+(crypto.randomUUID?.()||Date.now()+'-'+Math.random().toString(36).slice(2));
    state.group.members.push({id,name,number,role:allowedRoles.includes(role)?role:'Anggota'});
  }
  saveGroup();renderGroup();$('#memberDialog').close();toast(state.editingMemberId?'Data anggota diperbarui.':'Anggota berhasil ditambahkan.');state.editingMemberId=null;
}
function deleteMember(id){
  const member=state.group.members.find(m=>m.id===id);if(!member)return;
  if(!confirm(`Hapus ${member.name} dari daftar anggota?`))return;
  state.group.members=state.group.members.filter(m=>m.id!==id);
  saveGroup();renderGroup();toast('Anggota dihapus dari daftar.');
}
function exportMembers(){
  const lines=['DAFTAR ANGGOTA KELOMPOK - PROYEK TP 1.2',`Nama kelompok: ${state.group.name}`,`Kelas: ${state.group.className}`,'Mata pelajaran: PTGM | Kelas XII | Tahun Pelajaran 2026/2027',''];
  if(!state.group.members.length)lines.push('Belum ada anggota yang ditambahkan.');
  else state.group.members.forEach((m,i)=>lines.push(`${i+1}. ${m.name}${m.number?' (Absen '+m.number+')':''} | ${m.role}`));
  lines.push('',`Dicetak: ${new Date().toLocaleString('id-ID')}`);
  downloadFile(new Blob([lines.join('\r\n')],{type:'text/plain;charset=utf-8'}),'Daftar_Anggota_Kelompok_TP_1_2.txt');
  toast('Daftar anggota siap diunduh.');
}
function renderTests(){
  const list=$('#testList');list.innerHTML=TEST_ITEMS.map((item,index)=>`<div class="test-item ${state.tests[index]?'done':''}"><label class="test-label"><input type="checkbox" class="test-checkbox" data-test="${index}" ${state.tests[index]?'checked':''}><span class="test-content"><strong>${escapeHtml(item.title)}</strong><p>${escapeHtml(item.desc)}</p></span><span class="test-index">0${index+1}</span></label></div>`).join('');
  const done=state.tests.filter(Boolean).length;
  $('#testCount').textContent=`${done} dari 6`;
  $('#progressFill').style.width=(done/6*100)+'%';
  $('#progressPercent').textContent=Math.round(done/6*100)+'%';
  $('#progressTrack').setAttribute('aria-valuenow',String(done));
}
function saveTests(){storageSet(testsKey,JSON.stringify(state.tests));renderTests();}
function downloadFile(blob,name){
  const url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),2000);
}
function exportTests(){
  const done=state.tests.filter(Boolean).length;
  const text=[
    'LAPORAN UJI APLIKASI MULTIMEDIA - TP 1.2',
    'Mata pelajaran: PTGM | Kelas XII RPL | Tahun 2026/2027',
    `Kelompok: ${state.group.name} | Kelas: ${state.group.className}`,
    `Anggota: ${state.group.members.length?state.group.members.map(m=>m.name).join(', '):'(belum diisi)'}`,
    `Tanggal ekspor: ${new Date().toLocaleString('id-ID')}`,
    `Hasil checklist: ${done} dari 6 (${Math.round(done/6*100)}%)`,
    '',...TEST_ITEMS.map((t,i)=>`${state.tests[i]?'[SELESAI]':'[BELUM]'} ${i+1}. ${t.title}\n  Langkah uji: ${t.desc}`),
    '','Catatan hasil aktual / masalah / perbaikan:','.....................................................................',
    '.....................................................................'
  ].join('\r\n');
  downloadFile(new Blob([text],{type:'text/plain;charset=utf-8'}),'Laporan_Pengujian_TP_1_2.txt');
  toast('Laporan pengujian berhasil disiapkan.');
}
function setupEvents(){
  $$('[data-nav]').forEach(el=>el.addEventListener('click',()=>view(el.dataset.nav)));
  $$('[data-jump]').forEach(el=>el.addEventListener('click',()=>view(el.dataset.jump)));
  $('#brandLink').addEventListener('click',e=>{e.preventDefault();view('galeri')});
  $$('#headerAdd,#heroAdd,#emptyAdd').forEach(el=>el.addEventListener('click',()=>openMediaDialog()));
  $$('.tab').forEach(tab=>tab.addEventListener('click',()=>{state.filter=tab.dataset.filter;renderGallery()}));
  $('#sortSelect').addEventListener('change',e=>{state.sort=e.target.value;renderGallery()});
  $('#searchInput').addEventListener('input',e=>{state.search=e.target.value;renderGallery()});
  $('#resetAll').addEventListener('click',()=>{state.filter='semua';state.search='';state.sort='terbaru';$('#searchInput').value='';$('#sortSelect').value='terbaru';renderGallery()});
  $('#mediaGrid').addEventListener('click',e=>{
    const btn=e.target.closest('[data-action]');if(!btn)return;
    const id=btn.dataset.id, action=btn.dataset.action;
    if(action==='preview')openPreview(id);
    if(action==='favorite')toggleFavorite(id);
    if(action==='edit')openMediaDialog(id);
    if(action==='delete')deleteMedia(id);
  });
  $$('[data-close]').forEach(el=>el.addEventListener('click',()=>$('#'+el.dataset.close).close()));
  ['mediaDialog','previewDialog','memberDialog'].forEach(id=>{
    const dialog=$('#'+id);
    dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
  });
  $('#previewDialog').addEventListener('close',()=>{$('#previewMedia').replaceChildren();state.previewId=null});
  $('#previewFavorite').addEventListener('click',()=>{if(state.previewId)toggleFavorite(state.previewId)});
  $('#fileInput').addEventListener('change',e=>fileSelected(e.target.files[0]));
  const drop=$('#dropzone');
  ['dragenter','dragover'].forEach(ev=>drop.addEventListener(ev,e=>{e.preventDefault();drop.classList.add('dragover')}));
  ['dragleave','drop'].forEach(ev=>drop.addEventListener(ev,e=>{e.preventDefault();drop.classList.remove('dragover')}));
  drop.addEventListener('drop',e=>fileSelected(e.dataTransfer.files[0]));
  $('#mediaForm').addEventListener('submit',saveMedia);
  $('#groupForm').addEventListener('submit',e=>{
    e.preventDefault();
    const name=$('#groupName').value.trim(),className=$('#groupClass').value.trim();
    if(!name||!className)return;
    state.group.name=name;state.group.className=className;
    saveGroup();renderGroup();toast('Identitas kelompok berhasil disimpan.');
  });
  $$('#addMember,#emptyMemberAdd').forEach(btn=>btn.addEventListener('click',()=>openMemberDialog()));
  $('#memberForm').addEventListener('submit',saveMember);
  $('#memberList').addEventListener('click',e=>{
    const btn=e.target.closest('[data-member-action]');if(!btn)return;
    if(btn.dataset.memberAction==='edit')openMemberDialog(btn.dataset.memberId);
    if(btn.dataset.memberAction==='delete')deleteMember(btn.dataset.memberId);
  });
  $('#exportMembers').addEventListener('click',exportMembers);
  $('#testList').addEventListener('change',e=>{
    if(!e.target.matches('[data-test]'))return;
    state.tests[Number(e.target.dataset.test)]=e.target.checked;saveTests();
  });
  $('#resetTests').addEventListener('click',()=>{if(!confirm('Kosongkan semua centang pengujian?'))return;state.tests=Array(6).fill(false);saveTests();toast('Checklist sudah dikosongkan.')});
  $('#exportTests').addEventListener('click',exportTests);
  window.addEventListener('hashchange',()=>view(location.hash.slice(1)));
  window.addEventListener('beforeunload',()=>state.urls.forEach(url=>URL.revokeObjectURL(url)));
}
async function init(){
  setupEvents();renderGroup();renderTests();renderGallery();
  try{state.db=await openDatabase();state.stored=await dbRequest('getAll');}
  catch(e){console.warn('Penyimpanan tidak tersedia:',e);state.persistence=false;toast('Penyimpanan lokal tidak tersedia. Media tambahan hanya bertahan selama halaman ini dibuka.');}
  renderGallery();view(location.hash.slice(1)||'galeri');
}
document.addEventListener('DOMContentLoaded',init);
