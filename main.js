/* ---- Build the page from the <article> blocks in index.html.
   Each article (id, <h2> title, <div class="text">, <div class="media">) becomes a
   row in the titles column, a panel in the texts column and a box in the media
   column: the same three columns the rest of this script and the stylesheet use.
   The first article opens by default, or the one named in the link (#id). ---- */
var projectHash = (location.hash || '').slice(1);
(function buildProjects() {
	var src = document.getElementById('projects');
	if (!src) return;
	var articles = Array.prototype.slice.call(src.querySelectorAll(':scope > article[id]'));
	var known = articles.some(function (a) { return a.id === projectHash; });
	var openId = known ? projectHash : (articles[0] && articles[0].id);
	function el(tag, attrs) {
		var e = document.createElement(tag);
		for (var k in attrs) e.setAttribute(k, attrs[k]);
		return e;
	}
	var titles = el('ul', { id: 'titles' });
	var texts = el('ul', { id: 'texts' });
	var media = el('ul', { id: 'imagesDesktop', role: 'none' });
	function moveChildren(from, to) { while (from && from.firstChild) to.appendChild(from.firstChild); }

	articles.forEach(function (art) {
		var id = art.id, open = id === openId;
		var h = art.querySelector(':scope > h2');
		var row = el('li', { id: id, 'class': 'link' + (open ? ' selected' : '') });
		var a = el('a', { href: '#' + id });
		a.textContent = h ? h.textContent.trim() : id;
		row.appendChild(a);
		titles.appendChild(row);

		var t = art.querySelector(':scope > .text');
		if (t) {
			var li = el('li', { id: 'text-' + id, 'class': id, style: 'display: ' + (open ? 'list-item' : 'none') + ';' });
			moveChildren(t, li);
			texts.appendChild(li);
		}
		var m = art.querySelector(':scope > .media');
		if (m) {
			var box = el('ul', { 'class': id, role: 'none', style: 'display: ' + (open ? 'block' : 'none') + ';' });
			moveChildren(m, box);
			media.appendChild(box);
		}
	});
	var blog = src.querySelector(':scope > a#blog');
	if (blog) {
		var row = el('li', { id: 'blog', 'class': 'link' });
		blog.removeAttribute('id');
		row.appendChild(blog);
		titles.appendChild(row);
	}
	src.parentNode.insertBefore(titles, src);
	src.parentNode.insertBefore(texts, src);
	src.parentNode.insertBefore(media, src);
	src.parentNode.removeChild(src);
})();

/* Keep the address bar on the open project, so any project can be linked to.
   replaceState: no extra history entries and no page reload. */
function setProjectHash(id) {
	if (!window.history || !history.replaceState) return;
	history.replaceState(null, '', id ? '#' + id : location.pathname + location.search);
}

/* ---- Project list: each title opens its text and media.
   Titles are links to #id for no-JS fallback; with JS they act as disclosure buttons. ---- */
function imgShow(imgContainer) {
	var links = document.querySelectorAll('ul#titles > li.link');
	var txtBase = 'ul#texts > li';
	function sync() {
		links.forEach(function (l) {
			var a = l.querySelector('a');
			if (a && a.getAttribute('role') === 'button') a.setAttribute('aria-expanded', l.classList.contains('selected') ? 'true' : 'false');
		});
	}
	links.forEach(function (link) {
		var a = link.querySelector('a');
		// Blog is a real page link; every other title toggles a panel.
		if (a && !a.classList.contains('bloglink')) {
			a.setAttribute('role', 'button');
			if (document.getElementById('text-' + link.id)) a.setAttribute('aria-controls', 'text-' + link.id);
			a.addEventListener('click', function (e) { e.preventDefault(); });
			a.addEventListener('keydown', function (e) {
				if (e.key === ' ' || e.key === 'Spacebar') { e.preventDefault(); link.click(); }
			});
		}
		link.addEventListener('click', function () {
			// Blog is a page link: leave the open project as it is while the page changes
			if (link.querySelector('a.bloglink')) return;
			var itemClass = link.id;
			var txts = document.querySelectorAll(txtBase + '.' + itemClass);
			var imgs = document.querySelectorAll(imgContainer + '.' + itemClass);
			var wasOpen = link.classList.contains('selected');
			document.querySelectorAll(txtBase).forEach(function (el) { el.style.display = 'none'; });
			document.querySelectorAll(imgContainer).forEach(function (el) { el.style.display = 'none'; });
			links.forEach(function (el) { el.classList.remove('selected'); });
			if (!wasOpen) {
				txts.forEach(function (el) { el.style.display = 'list-item'; });
				imgs.forEach(function (el) { el.style.display = 'block'; });
				link.classList.add('selected');
			}
			setProjectHash(wasOpen ? '' : itemClass);
			sync();
		});
	});
	sync();
}

/* Blog pages: falling flowers. */
document.querySelectorAll('.flower').forEach(function (flower) {
	flower.style.left = (Math.random() * 100) + '%';
	flower.style.animationDelay = (Math.random() * 10) + 's';
	var inner = flower.querySelector('.inner');
	if (inner) inner.style.animationDuration = (Math.random() * 20 + 20) + 's';
});


/* Desktop: grow the open text panel to the next title-row line,
   so its bottom border lines up with a line in the titles column. */
function snapTextToRows() {
	var row = document.querySelector('ul#titles > li');
	var desktop = window.matchMedia('(min-width: 1058px)').matches;
	document.querySelectorAll('ul#texts > li').forEach(function (li) {
		li.style.minHeight = '';
		if (!desktop || !row || li.offsetHeight === 0) return;
		var rowHeight = row.offsetHeight;
		li.style.minHeight = Math.ceil(li.offsetHeight / rowHeight) * rowHeight + 'px';
	});
}

imgShow('ul#imagesDesktop > ul');

/* ---- About and Contact are pages of their own: while one is open the project
   list (the work) is hidden, and the header's Work link brings it back with the
   last project you had open. The header links show where you are. ---- */
var lastProject = null;
function updatePageMode() {
	var sel = document.querySelector('ul#titles > li.link.selected');
	var page = sel && (sel.id === 'about' || sel.id === 'contact') ? sel.id : '';
	document.body.classList.toggle('is-page', !!page);
	document.querySelectorAll('a[data-open]').forEach(function (a) {
		var t = a.getAttribute('data-open');
		if ((page && t === page) || (!page && t === 'work')) a.setAttribute('aria-current', 'page');
		else a.removeAttribute('aria-current');
	});
	if (sel && !page) lastProject = sel.id;
}
document.querySelectorAll('ul#titles > li.link').forEach(function (link) {
	link.addEventListener('click', updatePageMode);
});
updatePageMode();

/* the homepage header's height decides how tall the columns are on desktop */
function setHeaderHeight() {
	var nav = document.querySelector('body > nav');
	if (nav) document.documentElement.style.setProperty('--head', (nav.offsetHeight + 1) + 'px');
}
setHeaderHeight();
window.addEventListener('resize', setHeaderHeight);
window.addEventListener('load', setHeaderHeight);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(setHeaderHeight);

snapTextToRows();
document.querySelectorAll('.link').forEach(function (link) {
	link.addEventListener('click', snapTextToRows);
});
window.addEventListener('resize', snapTextToRows);
window.addEventListener('load', snapTextToRows);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(snapTextToRows);

/* ---- Mobile accordion: the open project's media and text sit under its own title.
   The nodes are moved into a panel after the selected title, and moved back home
   before every selection change so the desktop switcher above keeps working. ---- */
(function () {
	var titles = document.querySelector('ul#titles');
	var texts = document.querySelector('ul#texts');
	var images = document.querySelector('ul#imagesDesktop');
	if (!titles || !texts || !images) return;
	var mobile = window.matchMedia('(max-width: 1057px)');
	var panel = document.createElement('li');
	panel.className = 'm-panel';
	// About and Contact are opened from the top bar, so on mobile they open at the
	// top of the list, right under it, instead of at the bottom of the page.
	var TOP = ['about', 'contact'];
	var pages = TOP.map(function (id) { return titles.querySelector(':scope > li#' + id); });
	var pagesHome = titles.querySelector(':scope > li#blog');

	function undock() {
		Array.prototype.slice.call(panel.children).forEach(function (node) {
			(node.tagName === 'LI' ? texts : images).appendChild(node);
		});
		if (panel.parentNode) panel.parentNode.removeChild(panel);
		pages.forEach(function (row) { if (row) titles.insertBefore(row, pagesHome); });
	}
	function dock() {
		undock();
		if (!mobile.matches) return;
		var selected = titles.querySelector('li.link.selected');
		if (!selected) return;
		if (TOP.indexOf(selected.id) > -1) titles.insertBefore(selected, titles.firstChild);
		var media = images.querySelector(':scope > ul.' + selected.id);
		var text = texts.querySelector(':scope > li.' + selected.id);
		titles.insertBefore(panel, selected.nextSibling);
		if (media) panel.appendChild(media);
		if (text) panel.appendChild(text);
		// closing a panel above the tapped row shifts the page; keep the row in view
		if (selected.getBoundingClientRect().top < 0) selected.scrollIntoView({ block: 'start' });
	}

	// capture phase: runs before the switcher's own click handlers
	document.addEventListener('click', function (e) {
		if (e.target.closest && e.target.closest('ul#titles > li.link')) undock();
	}, true);
	titles.querySelectorAll('li.link').forEach(function (link) {
		link.addEventListener('click', dock);
	});
	// desktop always shows a project; open the first one if nothing is open
	function onResize() {
		if (!mobile.matches && !titles.querySelector('li.link.selected')) {
			var first = titles.querySelector('li.link');
			if (first) first.click();
		}
		dock();
	}
	if (mobile.addEventListener) mobile.addEventListener('change', onResize);
	else if (mobile.addListener) mobile.addListener(onResize);

	// header links (the desktop row and the mobile top bar): About and Contact open
	// as their own page; Work goes back to the projects. The page doesn't reload.
	document.querySelectorAll('a[data-open]').forEach(function (a) {
		a.addEventListener('click', function (e) {
			var target = a.getAttribute('data-open');
			e.preventDefault();
			var open = titles.querySelector(':scope > li.link.selected');
			if (target === 'work') {
				var onPage = open && TOP.indexOf(open.id) > -1;
				if (mobile.matches) {
					if (onPage) open.click();            // close About/Contact: the list is back
					window.scrollTo(0, 0);
				} else if (onPage || !open) {
					var first = titles.querySelector(':scope > li.link:not(#about):not(#contact):not(#blog)');
					var back = (lastProject && titles.querySelector(':scope > li.link#' + CSS.escape(lastProject))) || first;
					if (back) back.click();
				}
				return;
			}
			var row = titles.querySelector('li#' + target);
			if (!row) return;
			// on desktop a page that's already open stays open; on mobile a second tap closes it
			if (row.classList.contains('selected') && !mobile.matches) return;
			row.click();
		});
	});

	// any link to #id on the page (or the back/forward buttons) opens that project
	window.addEventListener('hashchange', function () {
		var row = titles.querySelector(':scope > li.link#' + CSS.escape(location.hash.slice(1) || '-'));
		if (row && !row.classList.contains('selected')) row.click();
		if (row && mobile.matches) row.scrollIntoView({ block: 'start' });
	});

	// mobile starts with every project collapsed, unless the link named one (#id)
	var linked = projectHash && titles.querySelector(':scope > li.link.selected#' + CSS.escape(projectHash));
	if (mobile.matches && !linked) {
		var open = titles.querySelector('li.link.selected');
		if (open) open.click();
	}
	dock();
	// arriving on a link: a project on mobile scrolls into view; About and Contact (and
	// everything on desktop) stay at the top with the header showing. The browser's own
	// jump to #id comes after load, so settle again then.
	function settle() {
		if (!linked) return;
		if (mobile.matches && TOP.indexOf(linked.id) < 0) linked.scrollIntoView({ block: 'start' });
		else window.scrollTo(0, 0);
	}
	settle();
	window.addEventListener('load', function () { setTimeout(settle, 0); });
})();
/* ---- Videos: play muted on a loop when their project is open.
   They don't hold up the first paint: once the page has loaded, poster frames are
   fetched and the videos are warmed up one by one in list order (skipped with
   Save-Data or on a slow connection). Hovering, touching or focusing a title starts
   its video downloading straight away, so it is ready when the project opens.
   With reduced motion they stay still, with controls to play by choice. ---- */
(function () {
	var videos = Array.prototype.slice.call(document.querySelectorAll('video.video[data-poster]'));
	if (!videos.length) return;
	var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	function warm(v) {
		if (v.dataset.poster && !v.poster) v.poster = v.dataset.poster;
		if (v.preload !== 'auto') {
			v.preload = 'auto';
			if (v.readyState === 0) v.load();
		}
	}
	function videoFor(link) {
		var box = document.querySelector('ul.' + link.id + ' > video, .m-panel ul.' + link.id + ' > video');
		return box && videos.indexOf(box) > -1 ? box : null;
	}
	function syncVideos() {
		videos.forEach(function (v) {
			var open = v.parentElement && v.parentElement.style.display === 'block';
			if (open) {
				warm(v);
				if (still) { v.controls = true; return; }
				var p = v.play(); if (p && p.catch) p.catch(function () {});
			} else if (!v.paused) v.pause();
		});
	}
	document.querySelectorAll('ul#titles > li.link').forEach(function (l) {
		l.addEventListener('click', syncVideos);
		function intent() { var v = videoFor(l); if (v) warm(v); }
		l.addEventListener('pointerenter', intent);
		l.addEventListener('touchstart', intent, { passive: true });
		l.addEventListener('focusin', intent);
	});
	var mq = window.matchMedia('(max-width: 1057px)');
	if (mq.addEventListener) mq.addEventListener('change', syncVideos);
	syncVideos();

	// after load: posters for every project, then warm the videos one at a time
	function background() {
		videos.forEach(function (v) { if (v.dataset.poster && !v.poster) v.poster = v.dataset.poster; });
		var c = navigator.connection || {};
		if (c.saveData || /(^|-)2g$/.test(c.effectiveType || '')) return;
		var i = 0;
		(function next() {
			while (i < videos.length && videos[i].readyState >= 3) i++;
			if (i >= videos.length) return;
			var v = videos[i++], done = false;
			function go() { if (done) return; done = true; v.removeEventListener('canplaythrough', go); v.removeEventListener('error', go); setTimeout(next, 100); }
			v.addEventListener('canplaythrough', go);
			v.addEventListener('error', go);
			setTimeout(go, 8000); // don't let one slow video hold up the rest
			warm(v);
		})();
	}
	function later() { (window.requestIdleCallback || function (f) { setTimeout(f, 300); })(background); }
	if (document.readyState === 'complete') later(); else window.addEventListener('load', later);
})();

/* ---- Blog videos: load and play only while on screen. ---- */
(function () {
	var vids = document.querySelectorAll('video[data-autoplay]');
	if (!vids.length) return;
	var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	function play(v) {
		v.preload = 'auto';
		if (still) { v.controls = true; return; }
		var p = v.play(); if (p && p.catch) p.catch(function () {});
	}
	if (!('IntersectionObserver' in window)) { vids.forEach(play); return; }
	var io = new IntersectionObserver(function (entries) {
		entries.forEach(function (e) { if (e.isIntersecting) play(e.target); else if (!e.target.paused) e.target.pause(); });
	}, { rootMargin: '200px 0px' });
	vids.forEach(function (v) { io.observe(v); });
})();

/* ---- ASCII logo decode ---- */
(function () {
  // the homepage's name logo, or the BLOG logo on blog pages
  var el = document.getElementById('xd-logo') || document.querySelector('.blog-logo, .blog-page nav pre');
  if (!el) return;
  var isBlog = el.id !== 'xd-logo';

  var POOL = 'xeniadobony'.split('');     // flickers through the letters of your name
  var CYCLE_MS = 60;                       // ms per flicker frame (raise → letters more legible)
  var STAGGER_MS = 7;                      // left-to-right delay per char (raise → slower sweep, 0 → snap)
  var MIN_CYCLES = 8, EXTRA_CYCLES = 7;    // each char flickers 8–14 times before locking

  var reduce = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // wrap only the "ink" characters in spans; keep spaces & newlines untouched so the grid holds
  var raw = el.textContent, frag = document.createDocumentFragment();
  raw.split('').forEach(function (ch) {
    if (ch === ' ' || ch === '\n') { frag.appendChild(document.createTextNode(ch)); return; }
    var s = document.createElement('span');
    s.textContent = ch;
    s.setAttribute('data-ch', ch);
    frag.appendChild(s);
  });
  el.textContent = '';
  el.appendChild(frag);

  var timers = [];
  function decode() {
    if (reduce) return;
    timers.forEach(clearTimeout); timers = [];
    el.querySelectorAll('span').forEach(function (s, i) {
      var real = s.getAttribute('data-ch');
      var cycles = MIN_CYCLES + Math.floor(Math.random() * EXTRA_CYCLES), c = 0;
      timers.push(setTimeout(function tick() {
        if (c >= cycles) { s.textContent = real; s.classList.remove('xd-flick'); return; }
        s.textContent = POOL[Math.floor(Math.random() * POOL.length)];
        s.classList.add('xd-flick');
        c++; timers.push(setTimeout(tick, CYCLE_MS));
      }, i * STAGGER_MS));
    });
  }

  el.addEventListener('mouseenter', decode);  // replay on hover
  // a click or tap on the logo goes home: it's a link to / (index.html), which reloads the page
  // on load the homepage's name logo decodes; the BLOG logo stays still (pages switch statically)
  if (!isBlog) decode();
})();

/* ---- deep cuts player: tap play for a 30-second preview of the record ----
   Same sources as digdeepcuts.com: Deezer first, then Apple Music. Both are asked
   from the browser (JSONP), so nothing runs on this site's side. Preview links
   expire, so a failed one is looked up again on the next tap. */
(function () {
  var spin = document.querySelector('.dc-spin');
  if (!spin) return;
  var disc = document.getElementById('dcDisc');
  var play = document.getElementById('dcPlay');
  var love = document.getElementById('dcLove');
  var label = document.getElementById('dcLabel');
  var line = document.getElementById('dcPreview');
  var ARTIST = 'Herbie Hancock', ALBUM = 'Head Hunters', SONG = 'Chameleon';

  // Same cover lookup the real site uses; the pink label with the artist name stays if it fails.
  var img = new Image();
  img.onload = function () { label.style.backgroundImage = 'url("' + img.src + '")'; label.textContent = ''; };
  img.src = 'https://digdeepcuts.com/api/cover?artist=Herbie%20Hancock&album=Head%20Hunters';

  var audio = typeof Audio === 'function' ? new Audio() : null;
  var clip = null, looking = null, n = 0;

  function jsonp(url, done) {
    var name = 'dcCb' + Date.now() + (n++), s = document.createElement('script'), over = false;
    function finish(data) {
      if (over) return; over = true;
      try { delete window[name]; } catch (e) { window[name] = undefined; }
      if (s.parentNode) s.parentNode.removeChild(s);
      done(data);
    }
    window[name] = finish;
    s.src = url + (url.indexOf('?') < 0 ? '?' : '&') + 'callback=' + name;
    s.onerror = function () { finish(null); };
    setTimeout(function () { finish(null); }, 8000);
    document.head.appendChild(s);
  }
  function same(a, b) { return String(a || '').toLowerCase().indexOf(b.toLowerCase()) === 0; }
  function pick(list) { // "Chameleon" if it has a preview, else the album's first track that does
    var ok = list.filter(function (t) { return t.preview && same(t.artist, ARTIST) && same(t.album, ALBUM); });
    return ok.filter(function (t) { return same(t.title, SONG); })[0] || ok[0] || null;
  }
  function deezer(done) {
    jsonp('https://api.deezer.com/search?output=jsonp&limit=50&q=' + encodeURIComponent('artist:"' + ARTIST + '" album:"' + ALBUM + '"'), function (d) {
      done(pick(((d && d.data) || []).map(function (t) {
        return { preview: t.preview, title: t.title_short || t.title, artist: t.artist && t.artist.name, album: t.album && t.album.title, link: t.link, source: 'Deezer' };
      })));
    });
  }
  function apple(done) {
    jsonp('https://itunes.apple.com/search?entity=song&limit=50&term=' + encodeURIComponent(ARTIST + ' ' + ALBUM), function (d) {
      done(pick(((d && d.results) || []).map(function (t) {
        return { preview: t.previewUrl, title: t.trackName, artist: t.artistName, album: t.collectionName, link: t.trackViewUrl, source: 'Apple Music' };
      })));
    });
  }
  function find(done) {
    if (clip) return done(clip);
    if (looking) return looking.push(done);
    looking = [done];
    deezer(function (c) {
      function out(c) { clip = c; var w = looking; looking = null; w.forEach(function (f) { f(c); }); }
      if (c) out(c); else apple(out);
    });
  }

  function show(state) { // 'play' (stopped), 'pause' (playing), 'busy' (starting)
    var on = state === 'pause';
    spin.classList.toggle('playing', on);
    play.setAttribute('aria-pressed', on ? 'true' : 'false');
    play.setAttribute('aria-busy', state === 'busy' ? 'true' : 'false');
    play.setAttribute('aria-label', on ? 'Pause the preview' : 'Play a 30-second preview');
    if (!clip) return;
    var src = document.createElement('a');
    src.href = clip.link || '#'; src.target = '_blank'; src.rel = 'noopener'; src.textContent = clip.source;
    line.textContent = '';
    line.appendChild(document.createTextNode((on ? 'Playing' : 'Press play:') + (same(clip.title, SONG) ? '' : ' “' + clip.title + '”,') + ' 30 sec via '));
    line.appendChild(src);
    line.hidden = false;
  }
  function start(retry) {
    show('busy');
    find(function (c) {
      if (!c || !audio) {
        show('play');
        line.textContent = 'No preview right now: try the links below for the full record.';
        line.hidden = false;
        return;
      }
      if (audio.src !== c.preview) audio.src = c.preview;
      var p = audio.play();
      if (p && p.then) p.then(function () { show('pause'); }, function () {
        if (!retry) { clip = null; audio.removeAttribute('src'); return start(true); } // expired link: look it up again once
        show('play');
      });
      else show('pause');
    });
  }
  function toggle() { if (audio && !audio.paused) audio.pause(); else start(false); }

  if (audio) {
    audio.preload = 'none';
    audio.addEventListener('ended', function () { show('play'); });
    audio.addEventListener('pause', function () { show('play'); });
  }
  play.addEventListener('click', toggle);
  disc.addEventListener('click', toggle);
  love.addEventListener('click', function () {
    love.setAttribute('aria-pressed', love.getAttribute('aria-pressed') === 'true' ? 'false' : 'true');
  });
  // stop the music when another project is opened or this one is closed
  document.querySelectorAll('ul#titles > li.link').forEach(function (l) {
    l.addEventListener('click', function () { if (audio && !audio.paused) audio.pause(); });
  });
  find(function () { show('play'); }); // look the clip up early so "Press play" can name the song
})();

/* ---- Homepage: ✿ flowers blow in from the sides and fly around, web 1.0 style.
   After 5 seconds, 2 to 5 of them arrive one by one, each from the left or right edge.
   All black, all one size, all at the same speed; they wander, turn on a whim and
   bounce off the edges of the window. They never block a click, stop while the tab
   is hidden, and stay away with reduced motion. ---- */
(function () {
	if (!document.getElementById('xd-logo')) return; // homepage only
	if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
	var SIZE = 22;            // px, every flower
	var SPEED = 80;           // px per second, every flower
	var SPIN = 90;            // degrees per second, clockwise or anticlockwise
	var FIRST_AFTER = 6000;   // ms before the first flower blows in
	var count = 2 + Math.floor(Math.random() * 4);

	var layer = document.createElement('div');
	layer.className = 'sky';
	layer.setAttribute('aria-hidden', 'true');
	document.body.appendChild(layer);

	function rnd(a, b) { return a + Math.random() * (b - a); }
	var W = window.innerWidth, H = window.innerHeight;
	window.addEventListener('resize', function () { W = window.innerWidth; H = window.innerHeight; });

	var flowers = [], running = false, last = null;

	function blowIn() {
		var fromLeft = Math.random() < 0.5;
		var el = document.createElement('span');
		el.className = 'sky-flower';
		el.textContent = '\u273F';
		el.style.fontSize = SIZE + 'px';
		layer.appendChild(el);
		flowers.push({
			el: el,
			x: fromLeft ? -SIZE - 4 : W + 4,                    // just outside the window
			y: rnd(H * 0.1, H * 0.8),
			heading: (fromLeft ? 0 : Math.PI) + rnd(-0.5, 0.5), // heading inwards, a little up or down
			turn: 0,
			entering: true,                                     // no edge bounce until fully inside
			spin: Math.random() < 0.5 ? -SPIN : SPIN, angle: rnd(0, 360)
		});
		if (!running) { running = true; requestAnimationFrame(frame); }
		if (flowers.length < count) setTimeout(blowIn, rnd(1200, 2800));
	}

	function frame(t) {
		if (last === null) last = t;
		var dt = Math.min(0.05, (t - last) / 1000); last = t;
		flowers.forEach(function (f) {
			// wander: the turning rate drifts, and now and then the flower changes its mind
			if (!f.entering) {
				f.turn += rnd(-6, 6) * dt;
				f.turn = Math.max(-2.5, Math.min(2.5, f.turn));
				if (Math.random() < 0.004) f.heading += rnd(-2, 2);
				f.heading += f.turn * dt;
			}
			f.x += Math.cos(f.heading) * SPEED * dt;
			f.y += Math.sin(f.heading) * SPEED * dt;
			if (f.entering && f.x >= 0 && f.x <= W - SIZE) f.entering = false;
			// bounce off the window edges
			if (!f.entering) {
				if (f.x < 0) { f.x = 0; f.heading = Math.PI - f.heading; }
				if (f.x > W - SIZE) { f.x = W - SIZE; f.heading = Math.PI - f.heading; }
			}
			if (f.y < 0) { f.y = 0; f.heading = -f.heading; }
			if (f.y > H - SIZE) { f.y = H - SIZE; f.heading = -f.heading; }
			f.angle += f.spin * dt;
			f.el.style.transform = 'translate(' + f.x.toFixed(1) + 'px,' + f.y.toFixed(1) + 'px) rotate(' + f.angle.toFixed(1) + 'deg)';
		});
		requestAnimationFrame(frame); // requestAnimationFrame already pauses in a hidden tab
	}

	setTimeout(blowIn, FIRST_AFTER);
})();

/* ---- blog: switch posts without a page refresh, like the homepage ----
   A click on a post (or on Next / Previous) fetches that post's page and swaps in
   its list and post, so the header never reloads. On phone and iPad a tap on the
   open post's row closes it again. Without JavaScript the links simply load the page. */
(function () {
	if (!document.querySelector('main.bl') || !window.fetch || !window.DOMParser) return;
	var mobile = window.matchMedia('(max-width: 1057px)');
	var POST = /(^|\/)(blog\.html|blog-\d+\.html)$/;

	function swap(url, push) {
		var old = document.querySelector('main.bl');
		var listTop = old.querySelector('.bl-list').scrollTop;
		var openRow = old.classList.contains('is-landing') ? null : old.querySelector('.bl-row.is-open');
		var cameFrom = openRow && openRow.getAttribute('href');
		return fetch(url, { credentials: 'same-origin' }).then(function (r) {
			if (!r.ok) throw new Error(r.status);
			return r.text();
		}).then(function (text) {
			var doc = new DOMParser().parseFromString(text, 'text/html');
			var fresh = doc.querySelector('main.bl');
			if (!fresh) throw new Error('no blog');
			old.replaceWith(fresh);
			document.title = doc.title;
			if (push) history.pushState({ blog: true }, '', url);
			if (mobile.matches) {
				// a post opens on its own page from the top; back on the list, the post just read stays in view
				var row = fresh.classList.contains('is-landing') && cameFrom &&
					fresh.querySelector('.bl-row[href="' + cameFrom + '"]');
				window.scrollTo(0, row ? row.getBoundingClientRect().top + window.pageYOffset : 0);
			} else {
				fresh.querySelector('.bl-list').scrollTop = listTop;
				fresh.querySelector('.bl-post').scrollTop = 0;
			}
			if (window.gtag) gtag('event', 'page_view', { page_location: location.href, page_title: document.title });
		}).catch(function () { location.href = url; });
	}

	document.addEventListener('click', function (ev) {
		if (ev.defaultPrevented || ev.button !== 0 || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
		var a = ev.target.closest && ev.target.closest('main.bl a[href]');
		if (!a || !POST.test(a.getAttribute('href'))) return;
		ev.preventDefault();
		var href = a.getAttribute('href');
		var main = document.querySelector('main.bl');
		var isOpen = a.classList.contains('bl-row') && a.classList.contains('is-open') && !main.classList.contains('is-landing');
		if (isOpen) return;                       // already open
		swap(href, true);
	});
	window.addEventListener('popstate', function () { swap(location.href, false); });
})();
