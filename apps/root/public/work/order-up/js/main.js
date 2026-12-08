// Starts the demo. A form with data-go goes to that view instead of
// submitting: the kit's inline onsubmit handlers, moved here because the
// site's policy runs no inline script.
document.addEventListener('submit', (event) => {
  const form = event.target.closest('form[data-go]');
  if (!form) return;
  event.preventDefault();
  location.hash = form.dataset.go;
});
render();
