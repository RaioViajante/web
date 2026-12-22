// The photos are all rights reserved: no menu and no dragging on them. This is
// a courtesy sign, not a lock.
for (const type of ["contextmenu", "dragstart"])
  document.addEventListener(type, (event) => {
    if (event.target instanceof HTMLImageElement) event.preventDefault();
  });
