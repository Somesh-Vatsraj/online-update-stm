/* Online Update STM – Admin SPA */

const state = { admin: null, categories: [], editingPostId: null, editingPost: null, editingLinks: [] };
const app = document.getElementById('app');

const api = async (path, opts = {}) => {
  const res = await fetch(path, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) },
    ...opts
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
};

const esc = (s) => (s == null ? '' : String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'));

// ---- Auth ----
async function checkSession() {
  const r = await api('/api/admin/session');
  if (r.ok && r.data.authenticated) {
    state.admin = r.data.admin;
    return true;
  }
  return false;
}

async function boot() {
  const authed = await checkSession();
  if (!authed) {
    renderLogin();
    return;
  }
  const r = await api('/api/admin/categories');
  state.categories = r.data.categories || [];
  renderShell();
  route();
}

// ---- Login ----
function renderLogin() {
  app.innerHTML = `
    <div class="login-wrap">
      <div class="login-box">
        <h1>Admin Login</h1>
        <div id="login-msg"></div>
        <label>Email</label>
        <input id="email" type="email" />
        <label>Password</label>
        <input id="password" type="password" />
        <div style="margin-top:16px"><button class="btn" id="login-btn" style="width:100%">Login</button></div>
      </div>
    </div>`;
  document.getElementById('login-btn').onclick = async () => {
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const r = await api('/api/admin/login', { method: 'POST', body: JSON.stringify({ email, password }) });
    if (r.ok) { location.hash = '#/dashboard'; boot(); }
    else document.getElementById('login-msg').innerHTML = `<div class="alert err">${esc(r.data.error || 'Login failed')}</div>`;
  };
}

// ---- Shell ----
function renderShell() {
  app.innerHTML = `
    <div class="layout">
      <aside class="sidebar">
        <h1>Online Update STM</h1>
        <a href="#/dashboard" data-nav>Dashboard</a>
        <a href="#/posts" data-nav>Posts</a>
        <a href="#/posts/new" data-nav>Add New Post</a>
        <a href="#/categories" data-nav>Categories</a>
        <a href="#/media" data-nav>Media</a>
        <a href="#/settings" data-nav>Settings</a>
        <a href="#/password" data-nav>Change Password</a>
        <a href="#" id="logout-link">Logout</a>
      </aside>
      <main class="main" id="view"></main>
    </div>`;
  document.getElementById('logout-link').onclick = async (e) => {
    e.preventDefault();
    await api('/api/admin/logout', { method: 'POST' });
    state.admin = null;
    renderLogin();
  };
}

function route() {
  const h = location.hash || '#/dashboard';
  document.querySelectorAll('[data-nav]').forEach(a => a.classList.remove('active'));
  const path = h.replace('#/', '');
  const view = document.getElementById('view');
  if (path === 'dashboard') return renderDashboard();
  if (path === 'posts') return renderPosts();
  if (path === 'posts/new') return renderPostEditor(null);
  if (path.startsWith('posts/edit/')) return renderPostEditor(Number(path.split('/').pop()));
  if (path === 'categories') return renderCategories();
  if (path === 'media') return renderMedia();
  if (path === 'settings') return renderSettings();
  if (path === 'password') return renderPassword();
  return renderDashboard();
}
window.addEventListener('hashchange', route);

// ---- Dashboard ----
async function renderDashboard() {
  const view = document.getElementById('view');
  view.innerHTML = `<h2>Dashboard</h2><div id="dash"></div>`;
  const r = await api('/api/admin/stats');
  if (!r.ok) { document.getElementById('dash').innerHTML = '<div class="alert err">Unable to load</div>'; return; }
  const s = r.data.stats;
  document.getElementById('dash').innerHTML = `
    <div class="stats">
      <div class="stat"><div class="n">${s.total}</div><div class="l">Total Posts</div></div>
      <div class="stat"><div class="n">${s.published}</div><div class="l">Published</div></div>
      <div class="stat"><div class="n">${s.draft}</div><div class="l">Drafts</div></div>
      <div class="stat"><div class="n">${s.scheduled}</div><div class="l">Scheduled</div></div>
      <div class="stat"><div class="n">${s.categories}</div><div class="l">Categories</div></div>
    </div>
    <div class="card">
      <h3>Recent Posts</h3>
      <table>
        <thead><tr><th>#</th><th>Title</th><th>Status</th><th>Date</th></tr></thead>
        <tbody>${r.data.recent.map(p => `<tr><td>${p.id}</td><td>${esc(p.title)}</td><td><span class="tag ${p.status}">${p.status}</span></td><td>${esc((p.created_at||'').slice(0,10))}</td></tr>`).join('') || '<tr><td colspan="4">No posts yet</td></tr>'}</tbody>
      </table>
    </div>
    <div class="toolbar"><a class="btn" href="#/posts/new">+ Add New Post</a></div>`;
}

// ---- Posts list ----
async function renderPosts() {
  const view = document.getElementById('view');
  view.innerHTML = `<h2>Manage Posts</h2><div id="posts-list"></div>`;
  const r = await api('/api/admin/posts?limit=100');
  if (!r.ok) { document.getElementById('posts-list').innerHTML = '<div class="alert err">Unable to load</div>'; return; }
  const rows = (r.data.posts || []).map(p => `
    <tr>
      <td>${p.id}</td>
      <td>${esc(p.title)}<div style="font-size:12px;color:#6b7280">/post/${esc(p.slug)}</div></td>
      <td>${esc(p.category_name || '')}</td>
      <td><span class="tag ${p.status}">${p.status}</span></td>
      <td>${esc((p.published_at||p.created_at||'').slice(0,10))}</td>
      <td>
        <a class="btn small ghost" href="#/posts/edit/${p.id}">Edit</a>
        <button class="btn small danger" data-del="${p.id}">Delete</button>
      </td>
    </tr>`).join('');
  document.getElementById('posts-list').innerHTML = `
    <div class="toolbar"><a class="btn" href="#/posts/new">+ Add New Post</a></div>
    <div class="card">
      <table>
        <thead><tr><th>#</th><th>Title</th><th>Category</th><th>Status</th><th>Date</th><th>Actions</th></tr></thead>
        <tbody>${rows || '<tr><td colspan="6">No posts</td></tr>'}</tbody>
      </table>
    </div>`;
  document.querySelectorAll('[data-del]').forEach(btn => {
    btn.onclick = async () => {
      if (!confirm('Delete this post?')) return;
      const id = btn.getAttribute('data-del');
      const dr = await api(`/api/admin/posts/${id}`, { method: 'DELETE' });
      if (dr.ok) renderPosts(); else alert(dr.data.error || 'Delete failed');
    };
  });
}

// ---- Post editor ----
async function renderPostEditor(id) {
  const view = document.getElementById('view');
  let post = null, links = [];
  if (id) {
    const r = await api(`/api/admin/posts/${id}`);
    if (!r.ok) { view.innerHTML = '<div class="alert err">Post not found</div>'; return; }
    post = r.data.post; links = r.data.links || [];
  }
  const catOpts = state.categories.map(c => `<option value="${c.id}" ${post && post.category_id === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('');
  view.innerHTML = `
    <h2>${id ? 'Edit Post' : 'Add New Post'}</h2>
    <div class="card">
      <label>Title *</label>
      <input id="f-title" value="${esc(post?.title || '')}" />
      <div class="row">
        <div><label>Slug (optional)</label><input id="f-slug" value="${esc(post?.slug || '')}" /></div>
        <div><label>Category *</label><select id="f-cat">${catOpts}</select></div>
      </div>
      <label>Short Description</label>
      <textarea id="f-short">${esc(post?.short_description || '')}</textarea>
      <label>Featured Image URL</label>
      <input id="f-image" value="${esc(post?.featured_image || '')}" />
      <div class="row">
        <div><label>Organization Name</label><input id="f-org" value="${esc(post?.organization_name || '')}" /></div>
        <div><label>Notification Number</label><input id="f-notif" value="${esc(post?.notification_number || '')}" /></div>
      </div>
      <div class="row">
        <div><label>Application Start Date</label><input id="f-start" value="${esc(post?.application_start_date || '')}" /></div>
        <div><label>Last Date</label><input id="f-last" value="${esc(post?.last_date || '')}" /></div>
      </div>
      <label>Important Dates (HTML allowed)</label>
      <textarea id="f-dates">${esc(post?.important_dates || '')}</textarea>
      <label>Application Fee (HTML allowed)</label>
      <textarea id="f-fee">${esc(post?.fee_details || '')}</textarea>
      <div class="row">
        <div><label>Age Limit</label><textarea id="f-age">${esc(post?.age_limit || '')}</textarea></div>
        <div><label>Total Vacancies</label><textarea id="f-vac">${esc(post?.total_vacancies || '')}</textarea></div>
      </div>
      <label>Qualification / Eligibility</label>
      <textarea id="f-qual">${esc(post?.qualification || '')}</textarea>
      <label>Selection Process</label>
      <textarea id="f-sel">${esc(post?.selection_process || '')}</textarea>
      <label>Salary Details</label>
      <textarea id="f-sal">${esc(post?.salary_details || '')}</textarea>
      <label>Full Content / How to Apply (HTML allowed)</label>
      <textarea id="f-content" style="min-height:160px">${esc(post?.full_content || '')}</textarea>

      <h3 style="margin-top:20px">Important Links</h3>
      <div id="links-box"></div>
      <button class="btn ghost small" id="add-link">+ Add Link</button>

      <h3 style="margin-top:20px">SEO</h3>
      <label>SEO Title</label><input id="f-seotitle" value="${esc(post?.seo_title || '')}" />
      <label>SEO Description</label><textarea id="f-seodesc">${esc(post?.seo_description || '')}</textarea>
      <label>SEO Keywords</label><input id="f-seokw" value="${esc(post?.seo_keywords || '')}" />

      <div class="row">
        <div><label>Status</label>
          <select id="f-status">
            <option value="draft" ${post?.status === 'draft' || !post ? 'selected' : ''}>Draft</option>
            <option value="published" ${post?.status === 'published' ? 'selected' : ''}>Published</option>
            <option value="scheduled" ${post?.status === 'scheduled' ? 'selected' : ''}>Scheduled</option>
          </select>
        </div>
        <div><label>Publish Date (for scheduled)</label><input id="f-pubdate" value="${esc(post?.published_at || '')}" placeholder="YYYY-MM-DD HH:MM:SS" /></div>
      </div>
      <div class="row3">
        <div><label><input type="checkbox" id="f-featured" ${post?.is_featured ? 'checked' : ''} style="width:auto" /> Featured</label></div>
        <div><label><input type="checkbox" id="f-breaking" ${post?.is_breaking ? 'checked' : ''} style="width:auto" /> Breaking</label></div>
      </div>

      <div style="margin-top:18px;display:flex;gap:10px">
        <button class="btn" id="save-post">Save Post</button>
        <a class="btn ghost" href="#/posts">Cancel</a>
      </div>
      <div id="post-msg"></div>
    </div>`;

  state.editingLinks = links.map(l => ({ title: l.title, url: l.url, link_type: l.link_type || '', open_new_tab: !!l.open_new_tab }));
  drawLinks();

  document.getElementById('add-link').onclick = () => {
    state.editingLinks.push({ title: '', url: '', link_type: '', open_new_tab: true });
    drawLinks();
  };

  document.getElementById('save-post').onclick = async () => {
    const payload = {
      title: val('f-title'),
      slug: val('f-slug'),
      category_id: Number(val('f-cat')),
      short_description: val('f-short'),
      featured_image: val('f-image'),
      organization_name: val('f-org'),
      notification_number: val('f-notif'),
      application_start_date: val('f-start'),
      last_date: val('f-last'),
      important_dates: val('f-dates'),
      fee_details: val('f-fee'),
      age_limit: val('f-age'),
      total_vacancies: val('f-vac'),
      qualification: val('f-qual'),
      selection_process: val('f-sel'),
      salary_details: val('f-sal'),
      full_content: val('f-content'),
      seo_title: val('f-seotitle'),
      seo_description: val('f-seodesc'),
      seo_keywords: val('f-seokw'),
      status: val('f-status'),
      published_at: val('f-pubdate') || null,
      is_featured: document.getElementById('f-featured').checked,
      is_breaking: document.getElementById('f-breaking').checked,
      links: collectLinks()
    };
    let r;
    if (id) r = await api(`/api/admin/posts/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
    else r = await api('/api/admin/posts', { method: 'POST', body: JSON.stringify(payload) });
    if (r.ok) {
      document.getElementById('post-msg').innerHTML = '<div class="alert ok">Saved successfully.</div>';
      if (!id) setTimeout(() => { location.hash = '#/posts'; }, 800);
    } else {
      document.getElementById('post-msg').innerHTML = `<div class="alert err">${esc(r.data.error || 'Save failed')}</div>`;
    }
  };
}
function val(id) { return document.getElementById(id).value; }
function drawLinks() {
  const box = document.getElementById('links-box');
  if (!box) return;
  box.innerHTML = state.editingLinks.map((l, i) => `
    <div class="link-row">
      <input placeholder="Title (e.g. Apply Online)" data-lt="${i}" value="${esc(l.title)}" />
      <input placeholder="URL" data-lu="${i}" value="${esc(l.url)}" />
      <select data-lo="${i}">
        <option value="">Type</option>
        <option value="apply" ${l.link_type==='apply'?'selected':''}>Apply Online</option>
        <option value="notification" ${l.link_type==='notification'?'selected':''}>Notification</option>
        <option value="official" ${l.link_type==='official'?'selected':''}>Official</option>
        <option value="admit" ${l.link_type==='admit'?'selected':''}>Admit Card</option>
        <option value="result" ${l.link_type==='result'?'selected':''}>Result</option>
        <option value="answer" ${l.link_type==='answer'?'selected':''}>Answer Key</option>
      </select>
      <button class="btn small danger" data-lrm="${i}">×</button>
    </div>`).join('');
  box.querySelectorAll('[data-lt]').forEach(el => el.oninput = (e) => { state.editingLinks[Number(el.dataset.lt)].title = e.target.value; });
  box.querySelectorAll('[data-lu]').forEach(el => el.oninput = (e) => { state.editingLinks[Number(el.dataset.lu)].url = e.target.value; });
  box.querySelectorAll('[data-lo]').forEach(el => el.onchange = (e) => { state.editingLinks[Number(el.dataset.lo)].link_type = e.target.value; });
  box.querySelectorAll('[data-lrm]').forEach(el => el.onclick = () => { state.editingLinks.splice(Number(el.dataset.lrm), 1); drawLinks(); });
}
function collectLinks() {
  return state.editingLinks.filter(l => l.title && l.url);
}

// ---- Categories ----
async function renderCategories() {
  const view = document.getElementById('view');
  view.innerHTML = `<h2>Categories</h2><div id="cats-box"></div>`;
  const r = await api('/api/admin/categories');
  const cats = r.data.categories || [];
  state.categories = cats;
  document.getElementById('cats-box').innerHTML = `
    <div class="card">
      <h3>Add Category</h3>
      <div class="row3">
        <div><label>Name</label><input id="c-name" /></div>
        <div><label>Slug (optional)</label><input id="c-slug" /></div>
        <div><label>Sort Order</label><input id="c-sort" type="number" value="0" /></div>
      </div>
      <label>Description</label>
      <textarea id="c-desc"></textarea>
      <div style="margin-top:10px"><label><input type="checkbox" id="c-active" checked style="width:auto"/> Active</label></div>
      <button class="btn" id="add-cat" style="margin-top:10px">Add Category</button>
    </div>
    <div class="card">
      <h3>All Categories</h3>
      <table>
        <thead><tr><th>#</th><th>Name</th><th>Slug</th><th>Order</th><th>Active</th><th>Actions</th></tr></thead>
        <tbody>${cats.map(c => `
          <tr>
            <td>${c.id}</td>
            <td>${esc(c.name)}</td>
            <td>${esc(c.slug)}</td>
            <td>${c.sort_order}</td>
            <td>${c.is_active ? 'Yes' : 'No'}</td>
            <td><button class="btn small danger" data-dc="${c.id}">Delete</button></td>
          </tr>`).join('') || '<tr><td colspan="6">No categories</td></tr>'}</tbody>
      </table>
    </div>`;
  document.getElementById('add-cat').onclick = async () => {
    const payload = {
      name: val('c-name'), slug: val('c-slug'),
      sort_order: Number(val('c-sort')), description: val('c-desc'),
      is_active: document.getElementById('c-active').checked
    };
    const r = await api('/api/admin/categories', { method: 'POST', body: JSON.stringify(payload) });
    if (r.ok) renderCategories(); else alert(r.data.error || 'Failed');
  };
  document.querySelectorAll('[data-dc]').forEach(btn => btn.onclick = async () => {
    if (!confirm('Delete this category?')) return;
    const dr = await api(`/api/admin/categories/${btn.dataset.dc}`, { method: 'DELETE' });
    if (dr.ok) renderCategories(); else alert(dr.data.error || 'Failed');
  });
}

// ---- Media ----
async function renderMedia() {
  const view = document.getElementById('view');
  view.innerHTML = `<h2>Media Library</h2><div class="card">
      <label>Upload Image</label>
      <input type="file" id="m-file" accept="image/*" />
      <button class="btn" id="m-upload" style="margin-top:10px">Upload</button>
      <div id="m-msg"></div>
    </div><div class="card"><div id="m-grid"></div></div>`;
  loadMedia();
  document.getElementById('m-upload').onclick = async () => {
    const f = document.getElementById('m-file').files[0];
    if (!f) return;
    document.getElementById('m-msg').innerHTML = '<div class="alert">Uploading...</div>';
    try {
      const auth = await api('/api/admin/imagekit', { method: 'POST' });
      if (!auth.ok) throw new Error('Auth failed');
      const { token, expire, signature, publicKey } = auth.data;
      const fd = new FormData();
      fd.append('file', f);
      fd.append('fileName', f.name);
      fd.append('publicKey', publicKey);
      fd.append('token', token);
      fd.append('expire', String(expire));
      fd.append('signature', signature);
      fd.append('folder', '/online-update-stm');
      const up = await fetch('https://upload.imagekit.io/api/v1/files/upload', { method: 'POST', body: fd });
      const j = await up.json();
      if (!up.ok) throw new Error(j.message || 'Upload failed');
      await api('/api/admin/media', { method: 'POST', body: JSON.stringify({
        fileId: j.fileId, url: j.url, thumbnailUrl: j.thumbnailUrl, name: j.name, mimeType: j.fileType, size: j.size, width: j.width, height: j.height
      })});
      document.getElementById('m-msg').innerHTML = '<div class="alert ok">Uploaded.</div>';
      loadMedia();
    } catch (e) {
      document.getElementById('m-msg').innerHTML = `<div class="alert err">${esc(e.message)}</div>`;
    }
  };
}
async function loadMedia() {
  const r = await api('/api/admin/media');
  const media = r.data.media || [];
  document.getElementById('m-grid').innerHTML = media.length
    ? `<div class="grid" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:10px">${media.map(m => `
        <div style="border:1px solid #e5e7eb;border-radius:6px;padding:6px;text-align:center">
          <img src="${esc(m.thumbnail_url || m.url)}" class="thumb" style="max-width:100%;height:90px;object-fit:cover"/>
          <div style="font-size:11px;color:#6b7280;margin-top:4px;word-break:break-all">${esc(m.name || m.file_id)}</div>
          <button class="btn small" data-copy="${esc(m.url)}">Copy URL</button>
          <button class="btn small danger" data-dm="${m.id}">Delete</button>
        </div>`).join('')}</div>`
    : '<p>No media uploaded yet.</p>';
  document.querySelectorAll('[data-copy]').forEach(b => b.onclick = () => navigator.clipboard.writeText(b.dataset.copy));
  document.querySelectorAll('[data-dm]').forEach(b => b.onclick = async () => {
    if (!confirm('Remove from library?')) return;
    await api(`/api/admin/media/${b.dataset.dm}`, { method: 'DELETE' });
    loadMedia();
  });
}

// ---- Settings ----
async function renderSettings() {
  const view = document.getElementById('view');
  view.innerHTML = `<h2>Website Settings</h2><div class="card" id="set-box">Loading...</div>`;
  const r = await api('/api/admin/settings');
  const s = r.data.settings || {};
  document.getElementById('set-box').innerHTML = `
    <label>Site Name</label><input id="s-name" value="${esc(s.site_name || '')}" />
    <label>Site Tagline</label><input id="s-tagline" value="${esc(s.site_tagline || '')}" />
    <label>Site Description</label><textarea id="s-desc">${esc(s.site_description || '')}</textarea>
    <label>Logo URL</label><input id="s-logo" value="${esc(s.site_logo || '')}" />
    <label>Contact Email</label><input id="s-email" value="${esc(s.contact_email || '')}" />
    <div class="row">
      <div><label>Facebook URL</label><input id="s-fb" value="${esc(s.facebook_url || '')}" /></div>
      <div><label>Twitter / X URL</label><input id="s-tw" value="${esc(s.twitter_url || '')}" /></div>
    </div>
    <div class="row">
      <div><label>Telegram URL</label><input id="s-tg" value="${esc(s.telegram_url || '')}" /></div>
      <div><label>WhatsApp URL</label><input id="s-wa" value="${esc(s.whatsapp_url || '')}" /></div>
    </div>
    <div class="row">
      <div><label>YouTube URL</label><input id="s-yt" value="${esc(s.youtube_url || '')}" /></div>
      <div><label>Instagram URL</label><input id="s-ig" value="${esc(s.instagram_url || '')}" /></div>
    </div>
    <label>Footer Text</label><textarea id="s-footer">${esc(s.footer_text || '')}</textarea>
    <div style="margin-top:14px"><button class="btn" id="s-save">Save Settings</button></div>
    <div id="s-msg"></div>`;
  document.getElementById('s-save').onclick = async () => {
    const payload = {
      site_name: val('s-name'), site_tagline: val('s-tagline'), site_description: val('s-desc'),
      site_logo: val('s-logo'), contact_email: val('s-email'), facebook_url: val('s-fb'),
      twitter_url: val('s-tw'), telegram_url: val('s-tg'), whatsapp_url: val('s-wa'),
      youtube_url: val('s-yt'), instagram_url: val('s-ig'), footer_text: val('s-footer')
    };
    const r = await api('/api/admin/settings', { method: 'PUT', body: JSON.stringify(payload) });
    document.getElementById('s-msg').innerHTML = r.ok
      ? '<div class="alert ok">Saved.</div>'
      : `<div class="alert err">${esc(r.data.error || 'Failed')}</div>`;
  };
}

// ---- Change password ----
function renderPassword() {
  const view = document.getElementById('view');
  view.innerHTML = `<h2>Change Password</h2><div class="card">
    <label>Current Password</label><input id="p-cur" type="password" />
    <label>New Password</label><input id="p-new" type="password" />
    <label>Confirm New Password</label><input id="p-conf" type="password" />
    <div style="margin-top:14px"><button class="btn" id="p-save">Update Password</button></div>
    <div id="p-msg"></div></div>`;
  document.getElementById('p-save').onclick = async () => {
    const c = val('p-cur'), n = val('p-new'), cf = val('p-conf');
    if (n !== cf) { document.getElementById('p-msg').innerHTML = '<div class="alert err">Passwords do not match</div>'; return; }
    const r = await api('/api/admin/change-password', { method: 'POST', body: JSON.stringify({ currentPassword: c, newPassword: n }) });
    document.getElementById('p-msg').innerHTML = r.ok
      ? '<div class="alert ok">Password updated.</div>'
      : `<div class="alert err">${esc(r.data.error || 'Failed')}</div>`;
  };
}

boot();
