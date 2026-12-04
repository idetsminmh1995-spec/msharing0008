const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

class FakeElement {
  constructor(tagName = 'div') {
    this.tagName = tagName;
    this.dataset = {};
    this.attributes = {};
    this.listeners = new Map();
    this.children = [];
    this.open = false;
    this.removed = false;
    this._innerHTML = '';
  }

  set innerHTML(value) {
    this._innerHTML = value;
    this.closeButton = new FakeElement('button');
  }

  get innerHTML() { return this._innerHTML; }
  setAttribute(name, value) { this.attributes[name] = value; }
  addEventListener(type, callback, options = {}) {
    const listeners = this.listeners.get(type) || [];
    listeners.push({ callback, once: Boolean(options.once) });
    this.listeners.set(type, listeners);
  }
  dispatch(type, event = {}) {
    const listeners = this.listeners.get(type) || [];
    for (const entry of [...listeners]) {
      entry.callback({ target: this, ...event });
      if (entry.once) this.listeners.set(type, (this.listeners.get(type) || []).filter((item) => item !== entry));
    }
  }
  querySelector(selector) {
    if (selector === '[data-writer-chooser-close]') return this.closeButton;
    return null;
  }
  append(...items) { this.children.push(...items); }
  remove() { this.removed = true; }
  showModal() { this.open = true; }
  close() { this.open = false; this.dispatch('close'); }
  focus() { this.focused = true; }
}

const head = new FakeElement('head');
const body = new FakeElement('body');
const document = {
  head,
  body,
  createElement: (tag) => new FakeElement(tag),
  querySelector: (selector) => {
    if (selector === '[data-writer-entry-chooser-styles]') return head.children.find((item) => item.dataset.writerEntryChooserStyles !== undefined) || null;
    if (selector === '[data-writer-entry-chooser]') return body.children.find((item) => item.dataset.writerEntryChooser !== undefined && !item.removed) || null;
    return null;
  },
};
const window = {};
const enginePath = path.join(__dirname, '..', 'entry-chooser.js');
const publishedPath = path.resolve(__dirname, '../../../Web/Web/writer-entry-chooser.js');
const engineSource = fs.readFileSync(enginePath, 'utf8');
const publishedSource = fs.readFileSync(publishedPath, 'utf8');
assert.equal(publishedSource, engineSource, 'published Web asset stays identical to Writer Engine source');
vm.runInNewContext(publishedSource, { document, window });

const trigger = new FakeElement('button');
const hostSetupForm = new FakeElement('form');
let readyContext;
const dialog = window.WriterEngine.openCreateDialog({
  trigger,
  onReady: (context) => {
    readyContext = context;
    context.dialog.append(hostSetupForm);
  },
});

assert.equal(dialog.open, true, 'dialog opens immediately for Create setup');
assert.equal(dialog.attributes['aria-label'], 'Create score setup');
assert.equal(dialog.innerHTML.includes('Open'), false, 'modal does not render Open choice');
assert.equal(dialog.innerHTML.includes('Create'), false, 'modal does not render Create choice');
assert.equal(dialog.innerHTML.includes('Scan'), false, 'modal does not render Scan choice');
assert.equal(dialog.children.includes(hostSetupForm), true, 'host-provided setup form mounts inside Engine dialog');
assert.equal(typeof readyContext.close, 'function', 'host receives a close callback');
assert.equal(head.children.length, 1, 'Engine installs its dialog styles once');

dialog.closeButton.dispatch('click');
assert.equal(dialog.removed, true, 'close control dismisses dialog');
assert.equal(trigger.focused, true, 'focus returns to the page-level Create trigger');

const backdropDialog = window.WriterEngine.openCreateDialog({ trigger });
backdropDialog.dispatch('click', { target: backdropDialog });
assert.equal(backdropDialog.removed, true, 'backdrop click dismisses dialog');

console.log('Writer Engine Create dialog tests passed.');
