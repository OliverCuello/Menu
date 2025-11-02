// CorporateMenu - browser-only interactive menu (green & gray theme)
const MENU_JSON = 'menu.json';
let data = { menu: [] };
const menuEl = document.getElementById('menu');
const contentEl = document.getElementById('content');
const modal = document.getElementById('modal');
const form = document.getElementById('item-form');
const btnOpen = document.getElementById('btn-open-form');
const btnClose = document.getElementById('modal-close');
const btnDownload = document.getElementById('btn-download');
const btnReset = document.getElementById('btn-reset');
const btnDelete = document.getElementById('btn-delete');

const fId = document.getElementById('field-id');
const fParent = document.getElementById('field-parent');
const fNombre = document.getElementById('field-nombre');
const fEnlace = document.getElementById('field-enlace');
let editing = null;

// Utilities
function textNode(s){ return document.createTextNode(s); }
function isValidLink(u){ if(!u) return false; try{ new URL(u); return true; }catch(e){ return u.startsWith('/'); } }
function findById(id){ id = Number(id); for(const m of data.menu){ if(m.id===id) return {item:m,parent:null}; if(m.subitems){ for(const s of m.subitems) if(s.id===id) return {item:s,parent:m}; } } return null; }
function idExists(id){ return !!findById(id); }

// Render content section (simulated pages)
function renderContent(slug, title){
  contentEl.innerHTML = '';
  const h = document.createElement('h2');
  h.appendChild(textNode(title));
  const p = document.createElement('p');
  p.appendChild(textNode('Contenido simulado para ' + title + '. Aquí puedes poner información, formularios y enlaces '));
  contentEl.appendChild(h);
  contentEl.appendChild(p);
  // breadcrumb-like
  const small = document.createElement('div');
  small.style.marginTop='1rem'; small.style.color='var(--muted)';
  small.appendChild(textNode('Ruta: ' + slug));
  contentEl.appendChild(small);
}

// Render menu
function renderMenu(){
  menuEl.innerHTML = '';
  for(const item of data.menu){
    const node = document.createElement('div');
    node.className = 'menu-item';
    node.dataset.id = item.id;
    const link = document.createElement('a');
    link.className = 'menu-link';
    link.href = '#';
    const label = document.createElement('span');
    label.className = 'label'; label.appendChild(textNode(item.nombre));
    const right = document.createElement('span'); right.className='chev';
    right.appendChild(textNode(item.subitems && item.subitems.length? '▾' : ''));
    link.appendChild(label); link.appendChild(right);
    link.addEventListener('click', (e)=>{
      e.preventDefault();
      // toggle submenu if exists
      if(item.subitems && item.subitems.length){
        node.classList.toggle('open');
      } else {
        // render content
        renderContent(item.enlace, item.nombre);
        // collapse others
        document.querySelectorAll('.menu-item.open').forEach(n=>n.classList.remove('open'));
      }
    });
    // right-click to edit
    link.addEventListener('contextmenu', ev=>{ ev.preventDefault(); openFormForEdit(item.id); });

    node.appendChild(link);

    if(item.subitems && item.subitems.length){
      const sub = document.createElement('div'); sub.className='submenu';
      for(const si of item.subitems){
        const a = document.createElement('a'); a.className='subitem'; a.href='#'; a.appendChild(textNode(si.nombre));
        a.addEventListener('click', ev=>{ ev.preventDefault(); renderContent(si.enlace, si.nombre); });
        a.addEventListener('contextmenu', ev=>{ ev.preventDefault(); openFormForEdit(si.id); });
        sub.appendChild(a);
      }
      node.appendChild(sub);
    }
    menuEl.appendChild(node);
  }
  // persist
  localStorage.setItem('corporate-menu', JSON.stringify(data));
}

// Load data (try fetch menu.json, fallback to localStorage)
async function load(){
  try{
    const resp = await fetch(MENU_JSON, {cache:'no-store'});
    if(!resp.ok) throw new Error('no file');
    const j = await resp.json();
    data = j;
    const saved = localStorage.getItem('corporate-menu');
    if(saved) data = JSON.parse(saved);
  }catch(e){
    const saved = localStorage.getItem('corporate-menu');
    if(saved) data = JSON.parse(saved);
    else data = { menu: [] };
  }
  renderMenu();
}

btnOpen.addEventListener('click', ()=>{ editing = null; form.reset(); document.getElementById('modal-title').textContent='Agregar opción'; btnDelete.style.display='none'; modal.classList.remove('hidden'); });
btnClose.addEventListener('click', ()=>modal.classList.add('hidden'));

function openFormForEdit(id){
  const found = findById(id);
  if(!found) return alert('Elemento no encontrado');
  editing = { id: found.item.id, parentId: found.parent? found.parent.id : null };
  fId.value = found.item.id;
  fParent.value = found.parent? found.parent.id : '';
  fNombre.value = found.item.nombre;
  fEnlace.value = found.item.enlace || '';
  document.getElementById('modal-title').textContent = 'Editar opción';
  btnDelete.style.display='inline-block';
  modal.classList.remove('hidden');
}

form.addEventListener('submit', ev=>{
  ev.preventDefault();
  const id = Number(fId.value);
  const parentId = fParent.value? Number(fParent.value) : null;
  const nombre = fNombre.value.trim();
  const enlace = fEnlace.value.trim();

  if(!Number.isFinite(id) || id <= 0) return alert('Id debe ser un número positivo');
  if(!nombre) return alert('Nombre es requerido');
  if(!isValidLink(enlace)) return alert('Enlace debe ser absoluta (https://...) o comenzar con /');

  // if creating new and id exists -> error
  if(!editing || (editing && editing.id !== id)){
    if(idExists(id)) return alert('Id ya existe. Elija otro.');
  }

  const itemObj = { id, nombre, enlace };

  if(parentId){
    // add as subitem of parent
    const p = findById(parentId);
    if(!p || p.parent) return alert('Parent debe ser id de menú principal existente.');
    p.item.subitems = p.item.subitems || [];
    // if editing, remove old occurrence
    if(editing){
      const cur = findById(editing.id);
      if(cur){
        if(cur.parent){ // remove from parent's subitems
          cur.parent.subitems = cur.parent.subitems.filter(si=>si.id !== editing.id);
        } else {
          data.menu = data.menu.filter(mi=>mi.id !== editing.id);
        }
      }
    }
    p.item.subitems.push(itemObj);
  } else {
    // main menu
    if(editing){
      const cur = findById(editing.id);
      if(cur){
        if(cur.parent){
          cur.parent.subitems = cur.parent.subitems.filter(si=>si.id !== editing.id);
        } else {
          data.menu = data.menu.filter(mi=>mi.id !== editing.id);
        }
      }
    }
    data.menu.push(itemObj);
  }

  // sort by id for consistency
  data.menu.sort((a,b)=>a.id-b.id);
  for(const m of data.menu) if(m.subitems) m.subitems.sort((x,y)=>x.id-y.id);

  localStorage.setItem('corporate-menu', JSON.stringify(data));
  renderMenu();
  modal.classList.add('hidden');
});

btnDelete.addEventListener('click', ()=>{
  if(!editing) return;
  if(!confirm('Eliminar este elemento?')) return;
  const cur = findById(editing.id);
  if(!cur) return;
  if(cur.parent){
    cur.parent.subitems = cur.parent.subitems.filter(si=>si.id !== editing.id);
  } else {
    data.menu = data.menu.filter(mi=>mi.id !== editing.id);
  }
  localStorage.setItem('corporate-menu', JSON.stringify(data));
  renderMenu();
  modal.classList.add('hidden');
});

btnReset.addEventListener('click', ()=>{
  if(!confirm('Resetear menú y borrar cambios locales?')) return;
  localStorage.removeItem('corporate-menu');
  load();
});

btnDownload.addEventListener('click', ()=>{
  const blob = new Blob([JSON.stringify(data, null, 2)], {type:'application/json'});
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download='menu.json'; a.click();
});

// initial
load();
