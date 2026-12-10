'use strict';
// Just enough DOM for public/reader.js to build elements in a test (no browser, no jsdom).
class Node {
  constructor(tag) { this.tag = tag; this.children = []; this.parent = null; this.dataset = {}; this.attrs = {}; this.className = ''; this._text = ''; this.style = { setProperty() {} }; }
  get classList() { const el = this; return { add: c => { el.className = (el.className + ' ' + c).trim(); } }; }
  get textContent() { return this.tag === '#text' ? this._text : this._text + this.children.map(c => c.textContent).join(''); }
  set textContent(v) { this.children.forEach(c => { c.parent = null; }); this.children = []; this._text = String(v); }
  setAttribute(k, v) { this.attrs[k] = v; }
  appendChild(c) { return this.insertBefore(c, null); }
  append(...cs) { cs.forEach(c => this.insertBefore(typeof c === 'string' ? Object.assign(new Node('#text'), { _text: c }) : c, null)); }
  insertBefore(c, ref) {
    if (c.tag === '#frag') { for (const k of [...c.children]) this.insertBefore(k, ref); c.children = []; return c; }
    if (c.parent) c.remove();
    c.parent = this;
    const i = ref ? this.children.indexOf(ref) : -1;
    if (i < 0) this.children.push(c); else this.children.splice(i, 0, c);
    return c;
  }
  remove() { if (this.parent) { this.parent.children = this.parent.children.filter(c => c !== this); this.parent = null; } }
  replaceChildren(...cs) { this.children.forEach(c => { c.parent = null; }); this.children = []; this._text = ''; cs.forEach(c => this.appendChild(c)); }
  querySelector() { return null; }
}
const doc = {
  createElement: tag => new Node(tag),
  createTextNode: t => Object.assign(new Node('#text'), { _text: String(t) }),
  createDocumentFragment: () => new Node('#frag'),
};
module.exports = { doc, Node };
