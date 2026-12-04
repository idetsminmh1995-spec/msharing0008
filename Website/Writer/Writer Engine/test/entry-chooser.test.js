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
    const actions = [...value.matchAll(/data-writer-entry-action="([^"]+)"/g)];
    this.actionButtons = actions.map(([, id]) => {
      const button = new FakeElement('button');
      button.dataset.writerEntryAction = id;
      return button;
    });
    this.choiceGroup = new FakeElement('div');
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
    if (selector === '[data-writer-entry-choices]') return this.choiceGroup;
    const match = selector.match(/data-writer-entry-action="([^"]+)"/);
    if (match) return this.actionButtons.find((button) => button.dataset.writerEntryAction === match[1]);
    return null;
  }
  querySelectorAll(selector) {
    return selector === '[data-writer-entry-action]' ? this.actionButtons : [];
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

const actions = [];
const trigger = new FakeElement('button');
const dialog = window.WriterEngine.openEntryChooser({
  trigger,
  onOpen: () => actions.push('open'),
  onCreate: () => actions.push('create'),
  onScan: () => actions.push('scan'),
});

assert.equal(dialog.open, true, 'dialog opens modally');
assert.equal(dialog.attributes['aria-label'], 'Open, Create, or Scan');
assert.deepEqual(dialog.actionButtons.map((button) => button.dataset.writerEntryAction), ['open', 'create', 'scan']);
assert.equal(dialog.innerHTML.includes('Choose how to begin'), false);
assert.equal(dialog.innerHTML.includes('Choose an action'), false);
assert.equal(head.children.length, 1, 'engine installs its dialog styles once');
dialog.actionButtons[1].dispatch('click');
assert.deepEqual(actions, ['create'], 'Create choice invokes host callback');
assert.equal(dialog.open, true, 'Create keeps the modal open for the setup screen');
assert.equal(dialog.removed, false);
dialog.close();
assert.equal(dialog.removed, true);
assert.equal(trigger.focused, true, 'focus returns to triggering Create button');

const second = window.WriterEngine.openEntryChooser({ trigger, onOpen: () => actions.push('open') });
second.actionButtons[0].dispatch('click');
assert.deepEqual(actions, ['create', 'open'], 'Open choice invokes host callback');

const third = window.WriterEngine.openEntryChooser({ trigger, onScan: () => actions.push('scan') });
third.closeButton.dispatch('click');
assert.equal(third.removed, true, 'close control dismisses dialog');

const fourth = window.WriterEngine.openEntryChooser({ trigger });
fourth.dispatch('click', { target: fourth });
assert.equal(fourth.removed, true, 'backdrop click dismisses dialog');

let createDialog;
const fifth = window.WriterEngine.openEntryChooser({
  trigger,
  onCreate: (screen) => {
    createDialog = screen.dialog;
    screen.showCreateScreen();
  },
});
fifth.actionButtons[1].dispatch('click');
assert.equal(createDialog, fifth, 'Create callback receives the open Engine dialog');
assert.equal(fifth.open, true, 'Create keeps the modal open for setup');
assert.equal(fifth.choiceGroup.hidden, true, 'Create hides the Open/Create/Scan choice screen');
assert.equal(fifth.dataset.writerEntryScreen, 'create');
assert.equal(fifth.attributes['aria-label'], 'Create score');
fifth.close();

console.log('Writer Engine entry chooser tests passed.');
