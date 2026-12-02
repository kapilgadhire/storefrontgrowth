/* StorefrontGrowth — "Book a call" opens the Calendly calendar directly.
   Every .js-open-modal button on the site is intercepted here, so nobody has to
   wait for a call-back. If Calendly's script cannot load, the original contact
   modal opens instead, so a lead is never lost. */
(function () {
  var CALENDLY_URL = 'https://calendly.com/kapil-storefrontgrowth/30min'
    + '?hide_event_type_details=1&hide_gdpr_banner=1'
    + '&background_color=fffdf8&text_color=161714&primary_color=29412e'
    + '&utm_source=website&utm_medium=book-a-call';
  var loading = null;

  function loadCalendly() {
    if (window.Calendly) return Promise.resolve();
    if (loading) return loading;
    loading = new Promise(function (resolve, reject) {
      var css = document.createElement('link');
      css.rel = 'stylesheet'; css.href = 'https://assets.calendly.com/assets/external/widget.css';
      document.head.appendChild(css);
      var s = document.createElement('script');
      s.src = 'https://assets.calendly.com/assets/external/widget.js'; s.async = true;
      s.onload = function () { window.Calendly ? resolve() : reject(new Error('Calendly missing')); };
      s.onerror = function () { reject(new Error('Calendly failed to load')); };
      document.head.appendChild(s);
    });
    return loading;
  }

  function openFallbackModal() {
    var modal = document.getElementById('contactModal');
    if (!modal) return;
    modal.classList.add('open');
    document.body.style.overflow = 'hidden';
    var first = modal.querySelector('input');
    if (first) setTimeout(function () { first.focus(); }, 100);
  }

  function openBooking(button) {
    var page = location.pathname;
    if (window.gtag) gtag('event', 'begin_booking', { method: 'calendly', form_page: page });
    var label = button ? button.textContent : '';
    if (button) { button.disabled = true; button.style.opacity = '0.7'; }
    loadCalendly().then(function () {
      window.Calendly.initPopupWidget({ url: CALENDLY_URL + '&utm_content=' + encodeURIComponent(page) });
    }).catch(openFallbackModal).then(function () {
      if (button) { button.disabled = false; button.style.opacity = ''; }
    });
  }

  // Capture phase, so this runs before the page's own modal handler and replaces it.
  document.addEventListener('click', function (e) {
    var btn = e.target.closest('.js-open-modal');
    if (!btn) return;
    e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
    var menu = document.getElementById('mobileMenu');
    if (menu && menu.classList.contains('open')) {
      menu.classList.remove('open'); document.body.classList.remove('menu-open');
    }
    openBooking(btn);
  }, true);

  // A booked meeting is the real conversion. Mark "book_meeting" as a key event in GA4.
  window.addEventListener('message', function (e) {
    if (e.origin === 'https://calendly.com' && e.data && e.data.event === 'calendly.event_scheduled' && window.gtag) {
      gtag('event', 'book_meeting', { method: 'calendly', form_page: location.pathname });
    }
  });
})();
