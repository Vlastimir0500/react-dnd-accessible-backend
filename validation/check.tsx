import { JSDOM } from 'jsdom';
import { createDragDropManager } from 'dnd-core';
const dom = new JSDOM('<ul><li id=a tabindex=0 aria-label=Apple>Apple</li><li id=b tabindex=0 aria-label=Pear>Pear</li></ul>');
const w: any = dom.window;
Object.assign(globalThis, { window: w, document: w.document, Node: w.Node, HTMLElement: w.HTMLElement });
const { default: createBackend } = await import('./src/KeyboardBackend.tsx');
const errors: string[] = []; w.addEventListener('error', (e: any) => { errors.push(e.error?.message ?? e.message); e.preventDefault(); });
let said: string[] = []; let drops = 0;
const announcer = { announce: (m: string) => said.push(m), clearAnnouncements() {} };
const manager = createDragDropManager(createBackend as any, { window: w, document: w.document }, { announcer });
const backend: any = manager.getBackend(); const reg = manager.getRegistry();
const [a, b] = ['a', 'b'].map((i) => w.document.getElementById(i));
const source = () => ({ canDrag: () => true, isDragging: () => false, beginDrag: () => ({}), endDrag() {} });
const target = () => ({ canDrop: () => true, hover() {}, drop: () => { drops++; return {}; } });
for (const n of [a, b]) { backend.connectDragSource(reg.addSource('x', source() as any), n); backend.connectDropTarget(reg.addTarget('x', target() as any), n); }

const key = (n: any, key: string, o = {}) => { const e = new w.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...o }); n.dispatchEvent(e); return e; };
let bad = 0; const eq = (n: string, got: any, want: any) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) bad++; console.log('RESULT', ok ? 'ok  ' : 'FAIL', n, JSON.stringify(got), JSON.stringify(want)); };
if (process.argv[2] === 'cancel') {
  key(a, 'd', { ctrlKey: true }); key(a, 'Escape');
  eq('cancel announcement', said, ['Picked up Apple', 'Stopped dragging Apple']);
  eq('not dragging', manager.getMonitor().isDragging(), false);
} else {
  const e = key(b, 'Enter'); key(b, ' ');
  eq('announcements without a drag', said, []); eq('errors', errors, []); eq('default kept', e.defaultPrevented, false);
}
said = []; errors.length = 0; drops = 0;
key(a, 'd', { ctrlKey: true }); key(a, 'ArrowDown'); key(b, 'Enter');
eq('normal drag and drop', said, ['Picked up Apple', 'Over Pear', 'Dropped Apple']); eq('drops', drops, 1); eq('errors', errors, []);
process.exit(bad ? 1 : 0);
