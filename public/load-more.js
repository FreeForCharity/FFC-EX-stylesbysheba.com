// "Load More" for the home page's latest posts on the static copy. Reads
// latest-posts.json (beside this file) and adds three posts at a time, by
// copying a card that is already on the page and swapping its contents.
// Everything goes in as text nodes and attributes, never as HTML.
//
// It finds the button by its words and the cards by their post links. If a
// theme needs it, say so on the script tag or in the card:
//   <script src="load-more.js" data-button=".x" data-card=".y" data-step="3" defer>
//   data-ffc="title|date|author|categories|excerpt|image" on an element of a card
;(function () {
  'use strict'
  var MONTHS =
    'January February March April May June July August September October November December'.split(' ')
  var DATE = new RegExp('(?:' + MONTHS.join('|') + ')\\s+\\d{1,2},\\s+\\d{4}')
  var POST = /(?:^|\/)(\d{4}\/\d{2}\/\d{2}\/[^\/?#]+)/
  var SHARE = /addtoany|a2a_|(?:^|\s)sd-|share|social/i

  function each(node, fn) {
    Array.prototype.slice.call(node.childNodes).forEach(function (n) {
      if (fn(n) !== false && n.nodeType === 1) each(n, fn)
    })
  }
  function all(node, test) {
    var out = []
    each(node, function (n) {
      if (n.nodeType === 1 && test(n)) out.push(n)
    })
    return out
  }
  function texts(node) {
    var out = []
    each(node, function (n) {
      if (n.nodeType === 3 && n.nodeValue.trim()) out.push(n)
    })
    return out
  }
  function tag(n) {
    return (n.tagName || '').toLowerCase()
  }
  function attr(n, name) {
    return (n.getAttribute && n.getAttribute(name)) || ''
  }
  function text(n) {
    return n.textContent.replace(/\s+/g, ' ').trim()
  }
  function up(n, test) {
    for (; n && n.nodeType === 1; n = n.parentNode) if (test(n)) return n
    return null
  }
  function drop(n) {
    if (n.parentNode) n.parentNode.removeChild(n)
  }
  function isLink(n) {
    return tag(n) === 'a'
  }
  // Not a whole card or section that only happens to have such a class.
  function shareBox(n) {
    return up(n, function (x) {
      return (
        SHARE.test(attr(x, 'class')) &&
        !all(x, function (h) {
          return /^h[1-6]$/.test(tag(h))
        }).length
      )
    })
  }
  // The post a link opens on this site; null for share links that only carry it.
  function postOf(a) {
    var href = attr(a, 'href')
    var m = POST.exec(href.split(/[?#]/)[0])
    return m && !shareBox(a) ? m[1] : null
  }
  // Puts words in place of the ones shown, leaving icons and inner tags alone.
  function setText(node, words) {
    var found = texts(node)
    if (!found.length) return node.appendChild(node.ownerDocument.createTextNode(words))
    found.sort(function (a, b) {
      return b.nodeValue.length - a.nodeValue.length
    })
    found.forEach(function (t, i) {
      t.nodeValue = i ? '' : words
    })
  }
  function longDate(iso) {
    var d = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || '')
    return d ? MONTHS[d[2] - 1] + ' ' + Number(d[3]) + ', ' + d[1] : ''
  }
  // Root addresses get the folder the site sits in. Only web addresses pass.
  function siteUrl(url, base) {
    if (/^https?:\/\//i.test(url || '')) return url
    if (!/^\/(?![\/\\])/.test(url || '')) return ''
    return base !== '/' && url.indexOf(base) === 0 ? url : base + url.slice(1)
  }
  function named(card, name) {
    return all(card, function (n) {
      return attr(n, 'data-ffc') === name
    })[0]
  }

  function findButton(doc, selector) {
    if (selector) return doc.querySelector(selector)
    var hit = all(doc.body, function (n) {
      return !/^(?:script|style|noscript)$/.test(tag(n)) && /^load more\b.{0,12}$/i.test(text(n))
    })[0]
    // Prefer the link or button itself over a wrapper with the same words.
    return (
      (hit &&
        all(hit, function (n) {
          return isLink(n) || tag(n) === 'button'
        })[0]) ||
      hit
    )
  }

  function findCards(doc, button, selector) {
    if (selector) return Array.prototype.slice.call(doc.querySelectorAll(selector))
    var links = all(doc.body, function (n) {
      return (
        isLink(n) &&
        postOf(n) &&
        !up(n, function (x) {
          return /^(?:header|footer|nav|aside)$/.test(tag(x)) && !/article/.test(tag(x.parentNode))
        })
      )
    })
    var cards = []
    links.forEach(function (a) {
      var post = postOf(a)
      var card = a
      while (
        card.parentNode !== doc.body &&
        !card.parentNode.contains(button) &&
        links.every(function (b) {
          return postOf(b) === post || !card.parentNode.contains(b)
        })
      )
        card = card.parentNode
      if (cards.indexOf(card) < 0) cards.push(card)
    })
    // Only the cards beside the last one: other parts of the page may link to posts too.
    var last = cards[cards.length - 1]
    return cards.filter(function (c) {
      return c.parentNode === last.parentNode
    })
  }

  function cardPost(card) {
    var a = isLink(card) && postOf(card) ? card : all(card, function (n) { return isLink(n) && postOf(n) })[0] // prettier-ignore
    return a ? postOf(a) : null
  }
  function mainImage(card) {
    return (
      named(card, 'image') ||
      all(card, function (n) {
        return (
          tag(n) === 'img' &&
          !shareBox(n) &&
          (/wp-post-image/.test(attr(n, 'class')) ||
            /\/uploads\//.test(attr(n, 'src') + attr(n, 'data-src')) ||
            up(n, function (x) { return isLink(x) && postOf(x) })) // prettier-ignore
        )
      })[0]
    )
  }
  function readMore(card) {
    return all(card, function (n) {
      return isLink(n) && /read more/i.test(text(n))
    })[0]
  }
  // The fullest card makes the best pattern.
  function pickTemplate(cards) {
    var score = function (c) {
      var film = all(c, function (n) {
        return /^(?:iframe|video)$/.test(tag(n))
      }).length
      return (mainImage(c) ? 4 : 0) + (readMore(c) ? 2 : 0) + (film ? 0 : 1)
    }
    return cards.reduce(function (best, c) {
      return score(c) > score(best) ? c : best
    })
  }

  function setExcerpt(card, words) {
    var box = named(card, 'excerpt')
    if (!box) {
      // Some themes print the words loose, beside the title and the date.
      var loose = texts(card).filter(function (t) {
        return text(t).length > 40 && !up(t.parentNode, function (n) {
          return /^(?:a|h[1-6]|p|span|time|button|li)$/.test(tag(n)) && card.contains(n) && n !== card
        })
      })[0]
      if (loose) {
        loose.nodeValue = words
        return
      }
    }
    if (!box) {
      var plain = function (n) {
        return (
          !/^(?:a|h[1-6]|ul|time|iframe|button)$/.test(tag(n)) &&
          !shareBox(n) &&
          !texts(n).some(function (t) {
            return DATE.test(t.nodeValue) && text(t).length < 40
          }) &&
          !all(n, function (x) {
            return (
              /^(?:h[1-6]|img|time|button)$/.test(tag(x)) ||
              (isLink(x) && (/read more/i.test(text(x)) || /(?:^|\/)(?:category|author)\//.test(attr(x, 'href')))) ||
              SHARE.test(attr(x, 'class'))
            )
          }).length
        )
      }
      var best = all(card, plain).sort(function (a, b) {
        return text(b).length - text(a).length
      })[0]
      if (best && text(best).length > 20) box = best
    }
    if (box) {
      // One paragraph in place of whatever the pattern card held.
      var p = all(box, function (n) {
        return tag(n) === 'p'
      })[0]
      var target = box
      if (p) {
        while (box.firstChild) box.removeChild(box.firstChild)
        box.appendChild(p)
        target = p
      }
      target.textContent = words
      return
    }
    // The words sit loose beside other things: swap the longest run of text.
    var loose = texts(card)
      .filter(function (t) {
        return !up(t.parentNode, function (x) {
          return x !== card && /^(?:a|h[1-6]|time|button)$/.test(tag(x))
        })
      })
      .sort(function (a, b) {
        return b.nodeValue.length - a.nodeValue.length
      })[0]
    if (loose && !DATE.test(loose.nodeValue)) loose.nodeValue = words
  }

  function setLinks(card, name, kind, items, base) {
    var scope = named(card, name) || card
    var links = all(scope, function (n) {
      return isLink(n) && new RegExp('(?:^|/)' + kind + '/').test(attr(n, 'href')) && !shareBox(n)
    })
    if (!links.length) return
    // A list may wrap each link (<li><a>): copy the wrapper too.
    var units = links.map(function (a) {
      var u = a
      while (links.length > 1 && u.parentNode !== card && text(u.parentNode) === text(a)) u = u.parentNode
      return u
    })
    var first = units[0]
    var parent = first.parentNode
    var gap = units.length > 1 ? '' : ', '
    if (units.length > 1)
      for (var n = first.nextSibling; n && n !== units[1]; n = n.nextSibling)
        if (n.nodeType === 3) gap += n.nodeValue
    var last = units[units.length - 1]
    if (last.parentNode === parent)
      while (first.nextSibling && first !== last) {
        var next = first.nextSibling
        parent.removeChild(next)
        if (next === last) break
      }
    var end = first.nextSibling
    items.forEach(function (item, i) {
      var u = first.cloneNode(true)
      var a = isLink(u) ? u : all(u, isLink)[0]
      setText(a, item.name)
      a.setAttribute('href', siteUrl(item.url, base))
      a.removeAttribute('title')
      if (i && gap) parent.insertBefore(parent.ownerDocument.createTextNode(gap), end)
      parent.insertBefore(u, end)
    })
    parent.removeChild(first)
  }

  function setImage(card, post, base) {
    var img = mainImage(card)
    if (!img) return
    var src = siteUrl(post.image, base)
    if (src) {
      Array.prototype.slice.call(img.attributes).forEach(function (a) {
        if (/^(?:srcset|sizes|data-(?!ffc).*)$/.test(a.name)) img.removeAttribute(a.name)
      })
      if (tag(img) === 'img') {
        img.setAttribute('src', src)
        img.setAttribute('alt', post.alt || '')
        // The old picture's size would stretch one of another shape.
        img.removeAttribute('width')
        img.removeAttribute('height')
      } else img.style.backgroundImage = 'url("' + src.replace(/["\\\n]/g, '') + '")'
      all(card, isLink).forEach(function (a) {
        if (/\.(?:jpe?g|png|gif|webp)(?:\?|$)/i.test(attr(a, 'href')) && !shareBox(a)) a.setAttribute('href', src)
      })
      return
    }
    // No picture: take the frame away with it, but nothing that says or does anything else.
    var frame = img
    while (
      frame.parentNode !== card &&
      !text(frame.parentNode) &&
      all(frame.parentNode, isLink).every(function (a) {
        return postOf(a) || /\.(?:jpe?g|png|gif|webp)$/i.test(attr(a, 'href'))
      })
    )
      frame = frame.parentNode
    drop(frame)
  }

  /** A copy of `pattern` that shows `post`. */
  function makeCard(pattern, post, base) {
    var card = pattern.cloneNode(true)
    var oldPath = cardPost(pattern)
    var newPath = post.url.replace(/^\/|\/$/g, '')
    var isTitle = function (n) {
      return /^h[1-6]$/.test(tag(n)) && all(n, function (a) { return isLink(a) && postOf(a) }).length // prettier-ignore
    }
    var heading = named(card, 'title') || all(card, isTitle)[0]
    var oldTitle = heading ? text(heading) : ''
    var swaps = [
      [oldPath, newPath],
      [encodeURIComponent(oldPath), encodeURIComponent(newPath)],
      [encodeURIComponent(oldPath).toLowerCase(), encodeURIComponent(newPath).toLowerCase()],
    ]
    if (oldTitle) swaps.push([encodeURIComponent(oldTitle), encodeURIComponent(post.title)])
    var swap = function (s) {
      swaps.forEach(function (p) {
        s = s.split(p[0]).join(p[1])
      })
      return s
    }
    all(card, function (n) {
      return /^(?:iframe|video|script)$/.test(tag(n))
    }).forEach(drop)
    ;[card].concat(all(card, function () { return true })).forEach(function (n) { // prettier-ignore
      var own = isLink(n) && postOf(n)
      n.removeAttribute('id')
      Array.prototype.slice.call(n.attributes).forEach(function (a) {
        var v = swap(a.value)
        if (oldTitle && /^(?:title|alt|aria-label|data-.*)$/.test(a.name)) v = v.split(oldTitle).join(post.title)
        if (a.name === 'class') v = v.replace(/(^|\s)(?:post-\d+|(?:category|tag)-\S+)(?=\s|$)/g, '')
        if (v !== a.value) n.setAttribute(a.name, v)
      })
      if (own) n.setAttribute('href', siteUrl(post.url, base) + (/#.*/.exec(attr(n, 'href')) || [''])[0])
    })
    // Left by the theme's own animations and layouts on the card that was copied.
    ;['visibility', 'opacity', 'animationName', 'position', 'left', 'top'].forEach(function (p) {
      card.style[p] = ''
    })
    ;[card].concat(all(card, function (n) { return /(^|\s)animated(\s|$)/.test(attr(n, 'class')) })).forEach(function (n) { // prettier-ignore
      if (/(^|\s)animated(\s|$)/.test(attr(n, 'class'))) n.classList.add('visible')
    })
    // "Comments Off on <title>"
    texts(card).forEach(function (t) {
      if (oldTitle.length > 5 && t.nodeValue.indexOf(oldTitle) >= 0)
        t.nodeValue = t.nodeValue.split(oldTitle).join(post.title)
    })

    setExcerpt(card, post.excerpt || '')
    if (heading) setText(all(heading, isLink)[0] || heading, post.title)
    var dated = named(card, 'date')
    if (dated) setText(dated, longDate(post.date))
    else
      texts(card).forEach(function (t) {
        if (DATE.test(t.nodeValue) && text(t).length < 40) t.nodeValue = t.nodeValue.replace(DATE, longDate(post.date))
      })
    all(card, function (n) {
      return tag(n) === 'time' && n.getAttribute('datetime')
    }).forEach(function (n) {
      n.setAttribute('datetime', post.date)
    })
    setLinks(card, 'categories', 'category', post.categories || [], base)
    if (post.author) setLinks(card, 'author', 'author', [post.author], base)
    setImage(card, post, base)
    // Old posts hold long web addresses with no place to break.
    card.style.overflowWrap = 'anywhere'
    return card
  }

  function start(doc, script, load) {
    var base = new URL('.', script.src).pathname
    var button = findButton(doc, attr(script, 'data-button'))
    if (!button) return console.warn('load-more: no "Load More" button found')
    var cards = findCards(doc, button, attr(script, 'data-card'))
    if (!cards.length) return console.warn('load-more: no post cards found')
    var step = parseInt(attr(script, 'data-step'), 10) || 3
    // Copied now, before share buttons and animations change the cards.
    var pattern = pickTemplate(cards).cloneNode(true)
    var last = cards[cards.length - 1]
    var shown = cards.map(cardPost)
    var posts = null
    var busy = false

    if (!isLink(button) && tag(button) !== 'button') {
      button.setAttribute('role', 'button')
      button.setAttribute('tabindex', '0')
    }

    function add() {
      var fresh = posts.splice(0, step).map(function (post) {
        var card = makeCard(pattern, post, base)
        last.parentNode.insertBefore(card, last.nextSibling)
        last = card
        return card
      })
      if (!posts.length) {
        button.style.display = 'none'
        var link = fresh[0] && all(fresh[0], isLink)[0]
        if (link && link.focus) link.focus({ preventScroll: true })
      }
      // Tell the page's own scripts about the new cards, where they are in use.
      var list = last.parentNode
      var $ = window.jQuery
      if ($ && fresh.length)
        ['isotope', 'masonry'].forEach(function (kind) {
          if ($.fn && $.fn[kind] && $(list).data(kind)) $(list)[kind]('appended', $(fresh))
        })
      if (window.a2a && window.a2a.init_all) window.a2a.init_all()
    }
    function more() {
      if (busy) return Promise.resolve()
      if (posts) return Promise.resolve(add())
      busy = true
      return load(base + 'latest-posts.json')
        .then(function (r) {
          if (!r.ok) throw new Error('latest-posts.json: ' + r.status)
          return r.json()
        })
        .then(function (list) {
          posts = list.filter(function (p) {
            return shown.indexOf(p.url.replace(/^\/|\/$/g, '')) < 0
          })
          add()
        })
        .catch(function (error) {
          // The blog page lists every post, so send people there instead.
          console.warn('load-more:', error)
          var link = doc.createElement('a')
          link.setAttribute('href', base + 'blog/')
          link.textContent = 'See all posts'
          button.parentNode.insertBefore(link, button)
          button.style.display = 'none'
        })
        .then(function () {
          busy = false
        })
    }
    // On the way down, so the theme's own handler (it asks WordPress) never runs.
    function onPress(e) {
      if (!button.contains(e.target)) return
      if (e.type === 'keydown' && ((e.key !== 'Enter' && e.key !== ' ') || isLink(button) || tag(button) === 'button')) return
      e.preventDefault()
      e.stopImmediatePropagation()
      more()
    }
    doc.addEventListener('click', onPress, true)
    doc.addEventListener('keydown', onPress, true)
    return { more: more, button: button, cards: cards }
  }

  window.ffcLoadMore = { start: start, makeCard: makeCard, siteUrl: siteUrl }
  if (document.currentScript)
    start(document, document.currentScript, function (url) {
      return fetch(url)
    })
})()
