import { api } from './api.js';

const form = document.getElementById('form');
const msg = document.getElementById('msg');

function show(text, isError) {
  msg.textContent = text;
  msg.className = `msg ${isError ? 'error' : 'ok'}`;
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  msg.textContent = '';
  msg.className = 'msg';

  const payload = {
    name: document.getElementById('name').value,
    email: document.getElementById('email').value,
    password: document.getElementById('password').value,
  };

  try {
    await api('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    show('Account created. Redirecting…', false);
    setTimeout(() => {
      window.location.href = '/dashboard.html';
    }, 500);
  } catch (err) {
    const details = err.details?.map((d) => d.msg).join('\n');
    show(details || err.message || 'Registration failed', true);
  }
});
