/* Redes sociales: agrega el enlace de Instagram al pie de página de cualquier página que cargue este archivo. */
(function () {
  var IG = 'https://www.instagram.com/finanzas_patodos/';
  var ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r=".6"/></svg>';
  var f = document.querySelector('footer.site-f'); if (!f || f.querySelector('.ig-link')) return;
  var p = document.createElement('p'); p.style.cssText = 'border:0;padding-top:8px';
  var a = document.createElement('a'); a.className = 'ig-link'; a.href = IG; a.target = '_blank'; a.rel = 'me noopener noreferrer';
  a.innerHTML = ICON + '<span>Instagram @finanzas_patodos</span>'; p.appendChild(a); f.appendChild(p);
})();
