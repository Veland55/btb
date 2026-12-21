const fs = require('node:fs');
const vm = require('node:vm');

module.exports = function client() {
  const element = { style: {}, classList: { toggle() {}, add() {}, remove() {} } };
  const context = vm.createContext({
    console, requestAnimationFrame() {}, clearTimeout, setTimeout() {}, URLSearchParams, navigator: { language: 'ru' },
    location: { search: '' }, history: {}, localStorage: { getItem() {}, setItem() {} },
    document: { addEventListener() {}, body: element, getElementById: () => element, querySelectorAll: () => [] }
  });
  context.window = context;
  context.addEventListener = () => {};
  const html = fs.readFileSync('index.html','utf8');
  for (const [, file] of html.matchAll(/['"]([\w-]+\.js)\?v=/g)) {
    vm.runInContext(fs.readFileSync(file, 'utf8'), context, { filename: file });
  }
  const run = src => vm.runInContext(src, context);
  run(`
    models.forEach((m,i) => m._id = i);
    showBuilder = () => {};
    selectFaction = f => { currentFaction = f; };
    showErrorToast = () => {};
    toggleEternal = on => { showEternal = on; };
  `);
  return { run, context };
};
