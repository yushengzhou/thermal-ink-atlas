// Author badge: a small "Author" pill in the top-right corner that opens a card
// with the author's GitHub handle and the source repository. One file shared by
// every page: the gallery loads it with <script src>, the offline pages
// (references.html and the block pages) get it inlined by their build scripts.
// The avatar comes from the script tag's data-avatar attribute (a file path on
// the gallery, a data: URI on the offline pages, which may not load files).
// The two links below are the only outbound links the offline pages may carry
// (scripts/build.mjs AUTHOR_LINKS): plain links, nothing is fetched on load.
(() => {
  const PROFILE = 'https://github.com/yushengzhou';
  const REPO = 'https://github.com/yushengzhou/thermal-ink-atlas';
  const me = document.currentScript;
  const avatar = me && me.dataset.avatar;

  const css = `
.ab{position:absolute;top:12px;right:16px;z-index:30;font:13px/1.2 "Iowan Old Style","Palatino Linotype",Palatino,Georgia,serif;color:#2b2621}
.ab.map{position:fixed;top:18px;right:318px}
.ab-btn{display:flex;align-items:center;gap:6px;margin:0;padding:2px 10px 2px 2px;font:inherit;color:inherit;background:rgba(251,247,238,.94);border:1.5px solid #2b2621;border-radius:999px;box-shadow:2px 2px 0 rgba(43,38,33,.16);cursor:pointer}
.ab-btn:hover,.ab-btn[aria-expanded="true"]{background:#2b2621;color:#fbf7ee}
.ab-btn:focus-visible{outline:2px solid #9a4a33;outline-offset:2px}
.ab-btn img{display:block;width:24px;height:24px;border-radius:50%;border:1px solid #2b2621;image-rendering:pixelated;background:#fbf7ee}
.ab-card{position:absolute;right:0;top:calc(100% + 6px);width:230px;max-width:calc(100vw - 16px);box-sizing:border-box;padding:10px 12px;background:#fbf7ee;border:1.5px solid #2b2621;border-radius:4px 10px 5px 9px;box-shadow:3px 4px 0 rgba(43,38,33,.2)}
.ab-card[hidden]{display:none}
.ab-card dl{margin:0;display:grid;grid-template-columns:auto 1fr;gap:0 12px;align-items:baseline}
.ab-card dl{font-size:13px}
.ab-card dt{display:block;font-weight:normal;font-size:12px;opacity:.7}
.ab-card dd::after{content:none}
.ab-card dd{display:block;margin:0;text-align:right;overflow-wrap:anywhere}
.ab-card hr{grid-column:1/-1;width:100%;margin:7px 0;border:0;border-top:1px dashed #6d6355}
.ab-card a{color:#8a2f22}
@media (max-width:700px){.ab{top:10px;right:10px}.ab.map{top:12px;right:12px}.ab-btn{font-size:12px;padding-right:8px}.ab-btn img{width:20px;height:20px}}
`;

  function mount() {
    if (document.querySelector('.ab')) return;
    const style = document.createElement('style');
    style.textContent = css;
    document.head.appendChild(style);

    const wrap = document.createElement('div');
    wrap.className = document.getElementById('atlas') ? 'ab map' : 'ab';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'ab-btn';
    btn.id = 'authorBtn';
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-controls', 'authorCard');
    if (avatar) {
      const img = document.createElement('img');
      img.setAttribute('src', avatar);
      img.alt = '';
      img.width = 24;
      img.height = 24;
      btn.appendChild(img);
    }
    btn.appendChild(document.createTextNode('Author'));

    const card = document.createElement('div');
    card.className = 'ab-card';
    card.id = 'authorCard';
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-label', 'About the author');
    card.hidden = true;
    const dl = document.createElement('dl');
    const row = (label, text, url) => {
      const dt = document.createElement('dt');
      dt.textContent = label;
      const dd = document.createElement('dd');
      const a = document.createElement('a');
      a.setAttribute('href', url);
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.textContent = text;
      dd.appendChild(a);
      dl.append(dt, dd);
    };
    row('Author', '@yushengzhou', PROFILE);
    dl.appendChild(document.createElement('hr'));
    row('Source', 'thermal-ink-atlas', REPO);
    card.appendChild(dl);
    wrap.append(btn, card);
    document.body.appendChild(wrap);

    const setOpen = (open) => {
      card.hidden = !open;
      btn.setAttribute('aria-expanded', String(open));
    };
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      setOpen(card.hidden);
    });
    // keep page shortcuts (keys, drags) from reacting to the badge
    wrap.addEventListener('pointerdown', (e) => e.stopPropagation());
    document.addEventListener('pointerdown', (e) => {
      if (!card.hidden && !wrap.contains(e.target)) setOpen(false);
    }, true);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !card.hidden) {
        setOpen(false);
        btn.focus();
      }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
})();
