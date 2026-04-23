import { api } from './api.js';

const msg = document.getElementById('msg');
const who = document.getElementById('who');
const logoutBtn = document.getElementById('logout');

const policiesBody = document.getElementById('policiesBody');
const claimsBody = document.getElementById('claimsBody');

const policyForm = document.getElementById('policyForm');
const claimForm = document.getElementById('claimForm');

function show(text, isError) {
  msg.textContent = text;
  msg.className = `msg ${isError ? 'error' : 'ok'}`;
}

/** 👉 SECURITY FIX: Escape dynamic text before HTML interpolation (XSS defense-in-depth). */
function esc(s) {
  return String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function rowPolicy(p, role) {
  const owner =
    role === 'admin' && p.userId && typeof p.userId === 'object'
      ? `${esc(p.userId.email || '')}`
      : '';
  const ownerCell = role === 'admin' ? `<td class="small">${owner}</td>` : '';
  return `
    <tr data-id="${esc(p._id)}">
      ${ownerCell}
      <td>${esc(p.policyName)}</td>
      <td>${esc(String(p.amount))}</td>
      <td class="small">${esc(new Date(p.createdAt).toLocaleString())}</td>
      <td>
        ${
          role === 'user'
            ? `<button class="secondary" data-action="edit-policy">Edit</button>
               <button class="secondary" data-action="del-policy">Delete</button>`
            : `<button class="secondary" data-action="del-policy">Delete</button>`
        }
      </td>
    </tr>`;
}

function rowClaim(c, role) {
  const owner =
    role === 'admin' && c.userId && typeof c.userId === 'object'
      ? `${esc(c.userId.email || '')}`
      : '';
  const ownerCell = role === 'admin' ? `<td class="small">${owner}</td>` : '';

  const statusHtml =
    role === 'admin'
      ? `<select data-action="status" aria-label="Status">
           <option value="pending" ${c.status === 'pending' ? 'selected' : ''}>pending</option>
           <option value="approved" ${c.status === 'approved' ? 'selected' : ''}>approved</option>
           <option value="rejected" ${c.status === 'rejected' ? 'selected' : ''}>rejected</option>
         </select>`
      : esc(c.status);

  return `
    <tr data-id="${esc(c._id)}">
      ${ownerCell}
      <td>${esc(c.description)}</td>
      <td>${statusHtml}</td>
      <td class="small">${esc(new Date(c.createdAt).toLocaleString())}</td>
      ${role === 'admin' ? `<td><button class="secondary" data-action="del-claim">Delete</button></td>` : ''}
    </tr>`;
}

let currentUser = null;

async function boot() {
  try {
    const me = await api('/api/auth/me');
    currentUser = me.user;
    who.textContent = `${currentUser.name} (${currentUser.email}) • role: ${currentUser.role}`;

    const isUser = currentUser.role === 'user';
    document.getElementById('userForms').style.display = isUser ? 'block' : 'none';
    document.getElementById('adminBanner').style.display = isUser ? 'none' : 'block';

    document.getElementById('policiesHint').textContent = isUser
      ? 'Your policies appear below.'
      : 'All policies in the system appear below.';

    document.getElementById('claimsHint').textContent = isUser
      ? 'Your submitted claims appear below.'
      : 'All submitted claims appear below. Use the status dropdown to approve or reject.';

    await refreshPolicies();
    await refreshClaims();
  } catch {
    window.location.href = '/login.html';
  }
}

async function refreshPolicies() {
  const data = await api('/api/policies');
  const role = currentUser.role;
  const cols =
    role === 'admin'
      ? '<tr><th>Owner</th><th>Policy</th><th>Amount</th><th>Created</th><th></th></tr>'
      : '<tr><th>Policy</th><th>Amount</th><th>Created</th><th></th></tr>';
  policiesBody.innerHTML = cols + data.policies.map((p) => rowPolicy(p, role)).join('');
}

async function refreshClaims() {
  const data = await api('/api/claims');
  const role = currentUser.role;
  const cols =
    role === 'admin'
      ? '<tr><th>Owner</th><th>Description</th><th>Status</th><th>Created</th><th></th></tr>'
      : '<tr><th>Description</th><th>Status</th><th>Created</th></tr>';
  claimsBody.innerHTML = cols + data.claims.map((c) => rowClaim(c, role)).join('');
}

logoutBtn.addEventListener('click', async () => {
  try {
    await api('/api/auth/logout', { method: 'POST', body: '{}' });
  } catch {
    // ignore
  }
  window.location.href = '/login.html';
});

policyForm?.addEventListener('submit', async (e) => {
  e.preventDefault();
  show('', false);
  try {
    await api('/api/policies', {
      method: 'POST',
      body: JSON.stringify({
        policyName: document.getElementById('policyName').value,
        amount: Number(document.getElementById('amount').value),
      }),
    });
    policyForm.reset();
    await refreshPolicies();
    show('Policy saved.', false);
  } catch (err) {
    const details = err.details?.map((d) => d.msg).join('\n');
    show(details || err.message, true);
  }
});

claimForm?.addEventListener('submit', async (e) => {
  e.preventDefault();
  show('', false);
  try {
    await api('/api/claims', {
      method: 'POST',
      body: JSON.stringify({
        description: document.getElementById('description').value,
      }),
    });
    claimForm.reset();
    await refreshClaims();
    show('Claim submitted.', false);
  } catch (err) {
    const details = err.details?.map((d) => d.msg).join('\n');
    show(details || err.message, true);
  }
});

policiesBody.addEventListener('click', async (e) => {
  const btn = e.target.closest('button');
  if (!btn) return;
  const tr = btn.closest('tr');
  const id = tr?.getAttribute('data-id');
  if (!id) return;

  if (btn.getAttribute('data-action') === 'del-policy') {
    if (!confirm('Delete this policy?')) return;
    try {
      await api(`/api/policies/${id}`, { method: 'DELETE' });
      await refreshPolicies();
      show('Policy deleted.', false);
    } catch (err) {
      show(err.message, true);
    }
  }

  if (btn.getAttribute('data-action') === 'edit-policy') {
    const name = prompt('Policy name');
    if (!name) return;
    const amountStr = prompt('Amount');
    if (amountStr === null) return;
    const amount = Number(amountStr);
    try {
      await api(`/api/policies/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ policyName: name, amount }),
      });
      await refreshPolicies();
      show('Policy updated.', false);
    } catch (err) {
      const details = err.details?.map((d) => d.msg).join('\n');
      show(details || err.message, true);
    }
  }
});

claimsBody.addEventListener('change', async (e) => {
  const sel = e.target.closest('select');
  if (!sel || sel.getAttribute('data-action') !== 'status') return;
  const tr = sel.closest('tr');
  const id = tr?.getAttribute('data-id');
  if (!id) return;
  try {
    await api(`/api/claims/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status: sel.value }),
    });
    show('Status updated.', false);
  } catch (err) {
    show(err.message, true);
    await refreshClaims();
  }
});

claimsBody.addEventListener('click', async (e) => {
  const btn = e.target.closest('button');
  if (!btn || btn.getAttribute('data-action') !== 'del-claim') return;
  const tr = btn.closest('tr');
  const id = tr?.getAttribute('data-id');
  if (!id) return;
  if (!confirm('Delete this claim?')) return;
  try {
    await api(`/api/claims/${id}`, { method: 'DELETE' });
    await refreshClaims();
    show('Claim deleted.', false);
  } catch (err) {
    show(err.message, true);
  }
});

boot().catch(() => {
  window.location.href = '/login.html';
});
