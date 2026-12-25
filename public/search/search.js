// Site search for the static copy: reads ?s= and ?page=, looks the words up in
// search-index.json and lists ten results a page. Loaded by search/index.html.
// Text from the address bar and the index only ever goes in as text nodes.
;(function () {
  'use strict'
  var PER_PAGE = 10
  // Words WordPress leaves out of a search, unless nothing else is left.
  var STOP =
    ' about an are as at be by com for from how in is it of on or that the this to was what when where who will with www '
  var MONTHS =
    'January February March April May June July August September October November December'.split(' ')

  function fold(s) {
    return String(s || '')
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/[\u201c\u201d]/g, '"')
      .replace(/\s+/g, ' ')
      .toLowerCase()
  }
  function terms(query) {
    var all = (fold(query).match(/"[^"]+"|[^\s"]+/g) || [])
      .map(function (w) {
        return w.replace(/"/g, '').trim()
      })
      .filter(Boolean)
    var kept = all.filter(function (w) {
      return !/^[a-z]$/.test(w) && STOP.indexOf(' ' + w + ' ') < 0
    })
    return kept.length ? kept : all
  }
  // Every word must be on the page. order "date": newest first (the index's own
  // order). order "wordpress": title matches first, newest first within each group.
  function match(pages, query, order) {
    var words = terms(query)
    if (!words.length) return []
    var whole = fold(query).replace(/"/g, '').trim()
    var hits = []
    pages.forEach(function (page, i) {
      var title = fold(page.title)
      var text = fold(page.text)
      var hay = title + '\n' + text + '\n' + fold(page.more)
      var has = function (part) {
        return function (w) {
          return part.indexOf(w) >= 0
        }
      }
      if (!words.every(has(hay))) return
      var rank = 0
      if (order === 'wordpress')
        rank =
          title.indexOf(whole) >= 0
            ? 0
            : words.every(has(title))
              ? 1
              : words.some(has(title))
                ? 2
                : (text + '\n' + fold(page.more)).indexOf(whole) >= 0
                  ? 3
                  : 4
      hits.push({ page: page, rank: rank, i: i })
    })
    hits.sort(function (a, b) {
      return a.rank - b.rank || a.i - b.i
    })
    return hits.map(function (h) {
      return h.page
    })
  }
  function excerpt(text) {
    var words = String(text || '').split(' ')
    return words.length > 55 ? words.slice(0, 55).join(' ') + ' […]' : words.join(' ')
  }
  function longDate(iso) {
    var d = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || '')
    return d ? MONTHS[d[2] - 1] + ' ' + Number(d[3]) + ', ' + d[1] : ''
  }
  // 1 2 3 4 … 23, as the blog list numbers its pages. 0 stands for the dots.
  function pageNumbers(now, last) {
    var out = []
    for (var n = 1; n <= last; n++) {
      if (n === 1 || n === last || Math.abs(n - now) <= 2) out.push(n)
      else if (out[out.length - 1]) out.push(0)
    }
    return out
  }
  // The folder the site sits in: "/" on its own domain, "/<repo>/" on github.io.
  function basePath(pathname) {
    return pathname.replace(/search\/?(?:index\.html)?$/, '')
  }
  // Index addresses start at the site root; apply-base-path.mjs may have
  // added the base already. Anything that is not a path on this site is refused.
  function siteUrl(url, base) {
    if (!/^\/(?![/\\])/.test(url || '')) return base
    return base !== '/' && url.indexOf(base) === 0 ? url : base + url.slice(1)
  }

  function start(doc, loc, load) {
    var get = function (id) {
      return doc.getElementById(id)
    }
    var results = get('ffc-search-results')
    var status = get('ffc-search-status')
    var pager = get('ffc-search-pages')
    var area = get('ffc-search')
    var params = new URLSearchParams(loc.search)
    var query = (params.get('s') || '').trim().slice(0, 200)
    var base = basePath(loc.pathname)
    get('ffc-search-input').value = query

    function el(tag, cls, text) {
      var node = doc.createElement(tag)
      if (cls) node.className = cls
      if (text) node.textContent = text
      return node
    }
    function link(cls, text, href) {
      var a = el('a', cls, text)
      a.setAttribute('href', href)
      return a
    }
    function card(page) {
      var url = siteUrl(page.url, base)
      var box = el('article', 'ffc-result')
      var h = el('h6', 'ffc-result-title')
      h.appendChild(link('', page.title, url))
      box.appendChild(h)
      if (page.date) {
        var time = el('time', 'ffc-result-date', longDate(page.date))
        time.setAttribute('datetime', page.date)
        box.appendChild(time)
      }
      if (page.text) box.appendChild(el('p', 'ffc-result-text', excerpt(page.text)))
      var more = link('ffc-result-more', 'Read More', url)
      more.setAttribute('aria-label', 'Read More: ' + page.title)
      box.appendChild(more)
      return box
    }
    function pageLink(n, text, cls) {
      return link(cls || '', text, '?s=' + encodeURIComponent(query) + (n > 1 ? '&page=' + n : ''))
    }

    if (!terms(query).length) {
      status.textContent = 'Type a word or two in the box above to search this site.'
      return Promise.resolve()
    }
    status.textContent = 'Searching…'
    return load(base + 'search-index.json')
      .then(function (r) {
        if (!r.ok) throw new Error('search index: ' + r.status)
        return r.json()
      })
      .then(function (pages) {
        var hits = match(pages, query, area.getAttribute('data-order'))
        if (!hits.length) {
          status.textContent =
            'Nothing was found for “' + query + '”. Check the spelling, or try a different or shorter word.'
          return
        }
        var last = Math.ceil(hits.length / PER_PAGE)
        var now = Math.min(last, Math.max(1, parseInt(params.get('page'), 10) || 1))
        status.textContent =
          hits.length +
          (hits.length === 1 ? ' result' : ' results') +
          ' for “' + query + '”' +
          (last > 1 ? ', page ' + now + ' of ' + last : '')
        hits.slice((now - 1) * PER_PAGE, now * PER_PAGE).forEach(function (page) {
          results.appendChild(card(page))
        })
        if (last < 2) return
        if (now > 1) pager.appendChild(pageLink(now - 1, 'Previous', 'ffc-prev'))
        pageNumbers(now, last).forEach(function (n) {
          if (!n) pager.appendChild(el('span', 'ffc-dots', '…'))
          else if (n === now) {
            var here = el('span', 'ffc-now', String(n))
            here.setAttribute('aria-current', 'page')
            pager.appendChild(here)
          } else pager.appendChild(pageLink(n, String(n)))
        })
        if (now < last) pager.appendChild(pageLink(now + 1, 'Next', 'ffc-next'))
      })
      .catch(function () {
        status.textContent = 'Search is not available right now. Please try again later.'
      })
  }

  window.ffcSearch = {
    terms: terms, match: match, pageNumbers: pageNumbers, basePath: basePath,
    siteUrl: siteUrl, longDate: longDate, start: start,
  } // prettier-ignore
  if (document.getElementById('ffc-search'))
    start(document, location, function (url) {
      return fetch(url)
    })
})()
