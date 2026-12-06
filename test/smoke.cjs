/**
 * Self-test for the browser half of this plugin.
 *
 * It loads the real `client.js` with a tiny React-shaped harness (no DOM, no
 * renderer): enough to prove the module registers, `apply()` wires both slots,
 * the entry and the dialog render without throwing, every `t()` key resolves in
 * both languages, and the composed prompt carries the picked paths.
 *
 * Run from the package directory:  node test/smoke.cjs
 */
const fs = require('node:fs');
const path = require('node:path');

const element = (type, props, children) => ({ kind: 'el', type, props: props || {}, children });

const React = (() => {
  const instances = new Map();
  const cleanups = [];
  const pendingEffects = [];
  let current = null;
  let dirty = false;
  const Fragment = Symbol('Fragment');

  const hooksFor = (where, type) => {
    const key = where + '|' + (typeof type === 'function' ? type.name : String(type));
    let instance = instances.get(key);
    if (!instance) {
      instance = { hooks: [], index: 0 };
      instances.set(key, instance);
    }
    return instance;
  };
  const nextHook = () => {
    const instance = hooksFor(current.path, current.type);
    return { instance, i: instance.index++ };
  };

  function createElement(type, props, ...children) {
    return element(type, props, children.flat(Infinity).filter((c) => (
      c !== null && c !== undefined && c !== false && c !== true && c !== ''
    )));
  }

  function useState(initial) {
    const { instance, i } = nextHook();
    if (!(i in instance.hooks)) instance.hooks[i] = typeof initial === 'function' ? initial() : initial;
    return [instance.hooks[i], (next) => {
      const value = typeof next === 'function' ? next(instance.hooks[i]) : next;
      if (Object.is(value, instance.hooks[i])) return;
      instance.hooks[i] = value;
      dirty = true;
    }];
  }

  function useEffect(effect) {
    pendingEffects.push(effect);
  }

  function useMemo(factory) {
    return factory();
  }

  function useRef(value) {
    const { instance, i } = nextHook();
    if (!(i in instance.hooks)) instance.hooks[i] = { current: value };
    return instance.hooks[i];
  }

  function render(node, where) {
    if (node === null || node === undefined || typeof node === 'boolean') return null;
    if (typeof node === 'string' || typeof node === 'number') return { kind: 'text', value: String(node) };
    if (Array.isArray(node)) return node.map((child, index) => render(child, where + '.' + index));
    if (node.kind !== 'el') return null;
    const { type, props, children } = node;
    if (type === Fragment) return children.map((child, index) => render(child, where + '.' + index));
    if (typeof type === 'function') {
      const previous = current;
      current = { path: where, type };
      const instance = hooksFor(where, type);
      instance.index = 0;
      let output;
      try {
        output = type({ ...props, children });
      } finally {
        current = previous;
      }
      return render(output, where + '/' + (type.name || 'component'));
    }
    return {
      kind: 'node',
      tag: type,
      props,
      children: children.map((child, index) => render(child, where + '.' + index)),
    };
  }

  function mount(root) {
    let tree = null;
    for (let pass = 0; pass < 30; pass += 1) {
      dirty = false;
      current = null;
      tree = render(root, 'root');
      if (!dirty) break;
    }
    while (pendingEffects.length) {
      const cleanup = pendingEffects.shift()();
      if (typeof cleanup === 'function') cleanups.push(cleanup);
    }
    return tree;
  }

  return { createElement, Fragment, useState, useEffect, useMemo, useRef, mount, cleanups, instances };
})();

const walk = (node, visit) => {
  if (node === null || node === undefined) return;
  if (Array.isArray(node)) {
    for (const child of node) walk(child, visit);
    return;
  }
  if (node.kind === 'text') return;
  visit(node);
  for (const child of node.children) walk(child, visit);
};

const findAll = (node, predicate) => {
  const found = [];
  walk(node, (item) => { if (predicate(item)) found.push(item); });
  return found;
};

const find = (node, predicate) => findAll(node, predicate)[0] || null;

const textOf = (node) => (node ? node.children.map((child) => (child && child.kind === 'text' ? child.value : '')).join('') : '');

async function main() {
  const failures = [];
  const observed = [];
  const source = fs.readFileSync(path.join(__dirname, '..', 'client.js'), 'utf8');

  // The Host reads package.json as UTF-8 JSON; a BOM makes the bundle
  // unreadable and the plugin shows up as unavailable.
  const manifestRaw = fs.readFileSync(path.join(__dirname, '..', 'package.json'));
  if (manifestRaw.length >= 3 && manifestRaw[0] === 0xEF && manifestRaw[1] === 0xBB && manifestRaw[2] === 0xBF) {
    failures.push('package.json starts with a UTF-8 BOM');
  }
  let manifest = null;
  try {
    manifest = JSON.parse(manifestRaw.toString('utf8'));
  } catch (error) {
    failures.push('package.json is not valid JSON: ' + error.message);
  }
  if (manifest) {
    if (!manifest.name || !manifest.version) failures.push('package.json lacks name or version');
    if (!manifest.dsh || !manifest.dsh.bundle || !manifest.dsh.bundle.patch) failures.push('package.json lacks dsh.bundle.patch');
    if (!manifest.dsh || !manifest.dsh.client || manifest.dsh.client.platform !== 'web') failures.push('package.json lacks dsh.client with platform web');
    observed.push('manifest: ' + manifest.name + ' v' + manifest.version);
  }

  let registration = null;
  global.window = {
    __ModuleLoader__: { load: ({ id, factory }) => { registration = { id, factory }; } },
    addEventListener() {},
    removeEventListener() {},
  };
  global.document = { body: { nodeName: 'BODY' }, activeElement: null };
  global.navigator = { clipboard: { writeText: async () => {} } };
  global.requestAnimationFrame = (fn) => { fn(); };
  global.localStorage = {
    store: new Map(),
    getItem(key) { return this.store.has(key) ? this.store.get(key) : null; },
    setItem(key, value) { this.store.set(key, value); },
  };
  global.__DSH_HOST_PATHS__ = { pathFor: (file) => 'D:\\tyc\\cp_exp\\exp3\\' + file.name };

  const statCalls = [];
  const requireStub = (name) => {
    if (name === 'react') return React;
    if (name === 'react-dom') return { createPortal: (node) => node };
    throw new Error('unexpected require: ' + name);
  };

  // eslint-disable-next-line no-new-func
  new Function('window', 'document', 'navigator', 'require', 'globalThis', source)(
    global.window, global.document, global.navigator, requireStub, global,
  );
  if (!registration) return report(['module did not call the module loader']);

  const plugin = registration.factory(requireStub);
  const dicts = {};
  const slots = [];
  const renameCalls = [];
  const ctx = {
    effect: (fn) => fn(),
    sessions: {
      binding: () => ({
        session: {
          rename: async (title) => {
            renameCalls.push({ title });
            return { ok: true, value: { title, seq: 1 } };
          },
        },
      }),
    },
    locale: {
      register: (ns, value) => { dicts[ns] = value; return () => {}; },
      bind: () => (key) => key,
    },
    get: () => undefined,
    remote: {
      workspaceFiles: {
        stat: async (sessionId, filePath) => {
          statCalls.push(filePath);
          return { ok: true, value: { absolutePath: filePath, version: 1, bytes: 2048 } };
        },
        list: async () => ({
          ok: true,
          value: {
            path: '',
            entries: [
              { name: '大学物理实验电子报告模版.docx', type: 'file', size: 4096 },
              { name: '数据记录.docx', type: 'file', size: 2048 },
            ],
            truncated: false,
          },
        }),
      },
    },
    slots: {
      inject: (key, callback) => { callback(); return () => {}; },
      register: (options, component) => { slots.push({ options, component }); return () => {}; },
    },
  };
  plugin.apply(ctx);
  observed.push('slots: ' + slots.map((slot) => slot.options.name).join(', '));
  if (slots.length !== 2) failures.push('expected 2 slot registrations, saw ' + slots.length);

  const dock = slots.find((slot) => slot.options.name === 'conversation.composer.dock') || slots[0];
  const missingKeys = new Set();
  let captured = null;

  for (const lang of ['zh', 'en']) {
    React.instances.clear();
    const dict = dicts['exp-report-prompt'][lang];
    const t = (key) => {
      if (!(key in dict)) missingKeys.add(lang + ':' + key);
      return key in dict ? dict[key] : 'MISSING:' + key;
    };
    const inputActions = {
      setDraft(text) { captured = { kind: 'draft', text }; },
      submit() { captured = { kind: 'submit' }; },
    };
    const props = {
      t,
      sessionId: 'session-1',
      inputActions,
      useInput: (selector) => selector({ phase: 'plain', draft: '' }),
      ...dock.options.inject('session-1'),
    };

    let tree = React.mount(React.createElement(dock.component, props));
    const entry = find(tree, (n) => n.tag === 'button' && n.props.className === 'erp-entry');
    if (!entry) { failures.push(lang + ': entry button missing'); continue; }
    entry.props.onClick();
    tree = React.mount(React.createElement(dock.component, props));

    const panel = find(tree, (n) => n.props && n.props.role === 'dialog');
    if (!panel) { failures.push(lang + ': dialog did not open'); continue; }
    const fileInputs = findAll(tree, (n) => n.tag === 'input' && n.props.type === 'file');
    if (fileInputs.length !== 2) failures.push(lang + ': expected 2 hidden file inputs, saw ' + fileInputs.length);
    observed.push(lang + ': inputs=' + fileInputs.length);

    const actionButtons = findAll(tree, (n) => n.tag === 'button' && /erp-btn/.test(n.props.className));
    if (lang === 'zh') {
      // Empty form: both actions are disabled, labelled, and explain themselves.
      const fill = actionButtons.find((b) => textOf(b) === dict['action.fill']);
      const send = actionButtons.find((b) => textOf(b) === dict['action.send']);
      if (!fill || !send) failures.push('zh: action buttons missing');
      if (fill && !fill.props.disabled) failures.push('zh: fill enabled on an empty form');
      if (send && !send.props.disabled) failures.push('zh: send enabled on an empty form');
      if (send && (!send.props.title || !send.props.title.includes(dict['footer.todo'].split('{items}')[0].trim()))) {
        failures.push('zh: disabled send button has no explanatory title');
      }
      if (send && textOf(send) !== dict['action.send']) failures.push('zh: disabled send button lost its label');

      // Fill the form: folder, subject, name, notes, two references, one template.
      const folder = find(tree, (n) => n.tag === 'input' && n.props.id === 'erp-folder');
      folder.props.onChange({ target: { value: 'D:\\tyc\\cp_exp\\exp3' } });
      folder.props.onBlur({ target: { value: 'D:\\tyc\\cp_exp\\exp3' } });
      tree = React.mount(React.createElement(dock.component, props));
      find(tree, (n) => n.tag === 'input' && n.props.id === 'erp-subject').props.onChange({ target: { value: '大学物理实验' } });
      find(tree, (n) => n.tag === 'input' && n.props.id === 'erp-experiment').props.onChange({ target: { value: '用单摆测重力加速度' } });
      find(tree, (n) => n.tag === 'textarea' && n.props.id === 'erp-notes').props.onChange({ target: { value: '图要两张' } });
      tree = React.mount(React.createElement(dock.component, props));

      const inputs = findAll(tree, (n) => n.tag === 'input' && n.props.type === 'file');
      inputs[0].props.onChange({ target: { value: '', files: [{ name: '原理.pdf' }, { name: '数据记录.docx' }] } });
      inputs[1].props.onChange({ target: { value: '', files: [{ name: '模板.docx' }] } });
      await new Promise((resolve) => setImmediate(resolve));
      tree = React.mount(React.createElement(dock.component, props));

      const preview = find(tree, (n) => n.tag === 'textarea' && n.props.className === 'erp-preview');
      const prompt = preview.props.value;
      const expectations = [
        ['subject', prompt.includes('大学物理实验')],
        ['experiment name', prompt.includes('用单摆测重力加速度')],
        ['reference path', prompt.includes('D:\\tyc\\cp_exp\\exp3\\原理.pdf')],
        ['template path', prompt.includes('D:\\tyc\\cp_exp\\exp3\\模板.docx')],
        ['output file', prompt.includes('实验报告-大学物理实验-用单摆测重力加速度.docx')],
        ['notes', prompt.includes('图要两张')],
        ['no invented data', prompt.includes('禁止编造')],
        ['docx output', prompt.includes('.docx')],
        ['read tools', prompt.includes('office')],
      ];
      for (const [label, ok] of expectations) if (!ok) failures.push('prompt: ' + label);
      observed.push('prompt chars=' + prompt.length);
      if (statCalls.length < 3) failures.push('path validation ran for ' + statCalls.length + ' files, expected 3');

      const chips = findAll(tree, (n) => n.props && n.props.className === 'erp-chip');
      if (chips.length !== 3) failures.push('expected 3 chips, saw ' + chips.length);

      const enabled = findAll(tree, (n) => n.tag === 'button' && /erp-btn/.test(n.props.className));
      const sendNow = enabled.find((b) => textOf(b) === dict['action.send']);
      if (!sendNow || sendNow.props.disabled) failures.push('send stayed disabled with a complete form');
      if (sendNow && sendNow.props.title) failures.push('enabled send button kept the disabled title');

      // Hard requirements: defaults, then each new switch.
      if (!prompt.includes('禁止编造')) failures.push('strict discipline text missing from the default prompt');
      if (!prompt.includes('300 dpi')) failures.push('standard figure text missing from the default prompt');
      if (prompt.includes('PDF')) failures.push('prompt mentions PDF while the option is off');
      // A physics subject turns error analysis on by default.
      if (!prompt.includes('A 类与 B 类')) failures.push('physics subject did not enable error analysis');

      const choiceButton = (label) => findAll(tree, (n) => n.tag === 'button')
        .find((b) => textOf(b) === label);
      const checkbox = (id) => find(tree, (n) => n.tag === 'input' && n.props.id === id);

      // A digital-electronics subject turns it off again (untouched by hand).
      const subjectInput = find(tree, (n) => n.tag === 'input' && n.props.id === 'erp-subject');
      subjectInput.props.onChange({ target: { value: '数字电子技术' } });
      tree = React.mount(React.createElement(dock.component, props));
      const digital = find(tree, (n) => n.tag === 'textarea' && n.props.className === 'erp-preview').props.value;
      if (!digital.includes('本次不要求做误差与不确定度分析')) {
        failures.push('non-science subject did not turn error analysis off');
      }
      if (!checkbox('erp-error-analysis') || checkbox('erp-error-analysis').props.checked) {
        failures.push('error-analysis checkbox is not off for a digital-electronics subject');
      }

      choiceButton(dict['discipline.silent']).props.onClick({ preventDefault() {} });
      tree = React.mount(React.createElement(dock.component, props));
      choiceButton(dict['figures.simple']).props.onClick({ preventDefault() {} });
      tree = React.mount(React.createElement(dock.component, props));
      checkbox('erp-figures-on-demand').props.onChange({ target: { checked: true } });
      tree = React.mount(React.createElement(dock.component, props));
      choiceButton(dict['reportDetail.detailed']).props.onClick({ preventDefault() {} });
      tree = React.mount(React.createElement(dock.component, props));
      checkbox('erp-export-pdf').props.onChange({ target: { checked: true } });
      tree = React.mount(React.createElement(dock.component, props));

      const tuned = find(tree, (n) => n.tag === 'textarea' && n.props.className === 'erp-preview').props.value;
      if (!tuned.includes('不得出现任何关于数据缺失')) failures.push('silent discipline was not written into the prompt');
      if (tuned.includes('在最后列出缺什么')) failures.push('silent discipline still carries the strict missing-data instruction');
      if (!tuned.includes('约 200 dpi')) failures.push('simple figure level was not written into the prompt');
      if (!tuned.includes('图表按需生成')) failures.push('on-demand figures were not written into the prompt');
      if (!tuned.includes('不超过 25 行')) failures.push('detailed report level was not written into the prompt');
      if (!tuned.includes('同名 PDF')) failures.push('PDF export requirement missing from the prompt');
      observed.push('tuned prompt chars=' + tuned.length);

      // Filling an empty composer writes the tuned prompt and needs no confirm.
      const fillNow = findAll(tree, (n) => n.tag === 'button' && /erp-btn/.test(n.props.className))
        .find((b) => textOf(b) === dict['action.fill']);
      fillNow.props.onClick({ preventDefault() {} });
      await new Promise((resolve) => setImmediate(resolve));
      const firstTitle = renameCalls.length > 0 ? renameCalls[0].title : '';
      if (firstTitle !== '用单摆测重力加速度实验报告生成') {
        failures.push('session title was not set to the report name, saw ' + JSON.stringify(firstTitle));
      }
      if (!captured || captured.kind !== 'draft'
        || !captured.text.includes('不得出现任何关于数据缺失')
        || !captured.text.includes('同名 PDF')) {
        failures.push('fill did not write the tuned prompt into the composer');
      }

      // Auto-detection finds the template in a listable folder.
      React.instances.clear();
      const autoProps = {
        t,
        sessionId: 'session-auto',
        inputActions: { setDraft() {}, submit() {} },
        useInput: (selector) => selector({ phase: 'plain', draft: '' }),
        ...dock.options.inject('session-auto'),
      };
      tree = React.mount(React.createElement(dock.component, autoProps));
      find(tree, (n) => n.tag === 'button' && n.props.className === 'erp-entry').props.onClick();
      tree = React.mount(React.createElement(dock.component, autoProps));
      const autoFolder = find(tree, (n) => n.tag === 'input' && n.props.id === 'erp-folder');
      autoFolder.props.onChange({ target: { value: 'D:\\work\\exp' } });
      autoFolder.props.onBlur({ target: { value: 'D:\\work\\exp' } });
      await new Promise((resolve) => setImmediate(resolve));
      tree = React.mount(React.createElement(dock.component, autoProps));
      const autoTemplate = find(tree, (n) => n.props && n.props.className === 'erp-chip-name' && /模[板版]/.test(textOf(n)));
      if (!autoTemplate) failures.push('template auto-detection did not pick the 模板 file');
      else observed.push('template auto-detect: ' + textOf(autoTemplate));

      // Send asks once, then submits.
      captured = null;
      React.instances.clear();
      tree = React.mount(React.createElement(dock.component, props));
      find(tree, (n) => n.tag === 'button' && n.props.className === 'erp-entry').props.onClick();
      tree = React.mount(React.createElement(dock.component, props));
      const sendAgain = findAll(tree, (n) => n.tag === 'button' && /erp-btn/.test(n.props.className))
        .find((b) => textOf(b) === dict['action.send']);
      sendAgain.props.onClick();
      tree = React.mount(React.createElement(dock.component, props));
      const confirm = findAll(tree, (n) => n.tag === 'button' && /erp-btn/.test(n.props.className))
        .find((b) => textOf(b) === dict['action.confirm']);
      if (!confirm) failures.push('send did not ask for confirmation');
      else {
        confirm.props.onClick();
        await new Promise((resolve) => setImmediate(resolve));
        if (!captured || captured.kind !== 'submit') failures.push('confirmed send did not submit');
      }
    }
  }

  // A composer that already holds text must warn before replacing it.
  React.instances.clear();
  const dict = dicts['exp-report-prompt'].zh;
  const t = (key) => (key in dict ? dict[key] : 'MISSING:' + key);
  const busyProps = {
    t,
    sessionId: 'session-2',
    inputActions: { setDraft() {}, submit() {} },
    useInput: (selector) => selector({ phase: 'plain', draft: 'existing draft' }),
    ...dock.options.inject('session-2'),
  };
  let tree = React.mount(React.createElement(dock.component, busyProps));
  find(tree, (n) => n.tag === 'button' && n.props.className === 'erp-entry').props.onClick();
  tree = React.mount(React.createElement(dock.component, busyProps));
  const folder = find(tree, (n) => n.tag === 'input' && n.props.id === 'erp-folder');
  folder.props.onChange({ target: { value: 'D:\\x' } });
  folder.props.onBlur({ target: { value: 'D:\\x' } });
  tree = React.mount(React.createElement(dock.component, busyProps));
  find(tree, (n) => n.tag === 'input' && n.props.id === 'erp-subject').props.onChange({ target: { value: '大学物理实验' } });
  tree = React.mount(React.createElement(dock.component, busyProps));
  const inputs = findAll(tree, (n) => n.tag === 'input' && n.props.type === 'file');
  inputs[0].props.onChange({ target: { value: '', files: [{ name: 'a.pdf' }] } });
  inputs[1].props.onChange({ target: { value: '', files: [{ name: 't.docx' }] } });
  await new Promise((resolve) => setImmediate(resolve));
  tree = React.mount(React.createElement(dock.component, busyProps));
  const fillWithDraft = findAll(tree, (n) => n.tag === 'button' && /erp-btn/.test(n.props.className))
    .find((b) => textOf(b) === dict['action.fill']);
  fillWithDraft.props.onClick();
  tree = React.mount(React.createElement(dock.component, busyProps));
  const replace = findAll(tree, (n) => n.tag === 'button' && /erp-btn/.test(n.props.className))
    .find((b) => textOf(b) === dict['action.overwrite']);
  if (!replace) failures.push('existing composer text was replaced without asking');
  else {
    replace.props.onClick();
    await new Promise((resolve) => setImmediate(resolve));
    observed.push('overwrite guard: ok');
    // Subject only (no experiment name): the trailing 实验 must not double up.
    const subjectTitle = renameCalls.length > 0 ? renameCalls[renameCalls.length - 1].title : '';
    if (subjectTitle !== '大学物理实验报告生成') {
      failures.push('subject-only session title is ' + JSON.stringify(subjectTitle));
    }
  }

  // A busy composer blocks both actions.
  React.instances.clear();
  const busyComposer = {
    t,
    sessionId: 'session-3',
    inputActions: { setDraft() {}, submit() {} },
    useInput: (selector) => selector({ phase: 'sending', draft: '' }),
    ...dock.options.inject('session-3'),
  };
  tree = React.mount(React.createElement(dock.component, busyComposer));
  find(tree, (n) => n.tag === 'button' && n.props.className === 'erp-entry').props.onClick();
  tree = React.mount(React.createElement(dock.component, busyComposer));
  const blockedSend = findAll(tree, (n) => n.tag === 'button' && /erp-btn/.test(n.props.className))
    .find((b) => textOf(b) === dict['action.send']);
  if (!blockedSend || !blockedSend.props.disabled) failures.push('send is available while the composer is sending');
  else observed.push('phase guard: ok');

  React.cleanups.forEach((cleanup) => cleanup());

  for (const key of missingKeys) failures.push('missing locale key ' + key);
  report(failures, observed);
}

function report(failures, observed = []) {
  const lines = [
    'OBSERVED',
    ...observed,
    '',
    'FAILURES',
    ...(failures.length ? failures : ['(none)']),
  ];
  fs.writeFileSync(path.join(__dirname, 'smoke-report.txt'), lines.join('\n'), 'utf8');
  console.log(failures.length === 0 ? 'smoke: ok' : 'smoke: ' + failures.length + ' failure(s)');
  for (const failure of failures) console.log(' - ' + failure);
  process.exitCode = failures.length === 0 ? 0 : 1;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
