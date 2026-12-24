let timer;

// Small popup message at the top of the screen
export function popup(message, type = 'error') {
  document.querySelector('.popup')?.remove();
  clearTimeout(timer);
  const el = document.createElement('div');
  el.className = `popup ${type}`;
  el.setAttribute('role', 'alert');
  el.textContent = message;
  document.body.appendChild(el);
  timer = setTimeout(() => el.remove(), 3500);
}

// Any required field left empty or filled wrongly, on every form
let warned = false;
document.addEventListener('invalid', (e) => {
  e.preventDefault();
  if (warned) return;
  warned = true;
  setTimeout(() => (warned = false), 100);
  const field = e.target;
  const name = field.placeholder || field.name || 'this field';
  popup(field.validity.valueMissing ? `Please enter ${name}` : `${name}: ${field.validationMessage}`);
  field.focus();
}, true);