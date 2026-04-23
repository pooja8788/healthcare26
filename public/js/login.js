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
    email: document.getElementById('email').value,
    password: document.getElementById('password').value,
  };

  try {
    await api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    show('Signed in. Redirecting…', false);
    setTimeout(() => {
      window.location.href = '/dashboard.html';
    }, 400);
  } catch (err) {
    show(err.message || 'Login failed', true);
  }
});
