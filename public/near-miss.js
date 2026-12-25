// Loaded by the not-found page. WordPress used to forward near misses such as
// /Services/, /service/ or /home/; this does the same for the main pages.
;(function () {
  var root = document.currentScript.getAttribute('src').replace(/near-miss\.js.*$/, '')
  var pages = [
    'services', 'sfg-program', 'photo-gallery', 'events', 'contact', 'faq', 'blog', 'meet-ms-sheba',
    'gift-card-terms', 'legal-notices', 'privacy-policy', 'terms-and-conditions', 'cookie-policy',
  ] // prettier-ignore
  var other = { home: '', 'index.php': '', 'index.htm': '', gallery: 'photo-gallery', about: 'meet-ms-sheba' }
  var path = location.pathname
  if (path.indexOf(root) === 0) path = path.slice(root.length)
  var word = decodeURIComponent(path).replace(/^\/+|\/+$/g, '').toLowerCase()
  if (!word || word.indexOf('/') > -1) return
  var to = Object.prototype.hasOwnProperty.call(other, word) ? other[word] : null
  if (to === null && word.length > 2)
    to = pages.filter(function (p) {
      return p === word || p.indexOf(word) === 0 || word.indexOf(p) === 0
    })[0]
  if (to === undefined || to === null) return
  location.replace(root + to + (to ? '/' : '') + location.search + location.hash)
})()
