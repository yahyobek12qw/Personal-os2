// Notion uslubidagi blok muharrir (TipTap): "/" menyu, belgilash paneli, rasm yuklash, jadval, vazifalar ro'yxati.
import { useEffect, useRef, useState } from 'preact/hooks';
import { Editor, Node, mergeAttributes } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import TaskList from '@tiptap/extension-task-list';
import TaskItem from '@tiptap/extension-task-item';
import Link from '@tiptap/extension-link';
import Image from '@tiptap/extension-image';
import Highlight from '@tiptap/extension-highlight';
import Table from '@tiptap/extension-table';
import TableRow from '@tiptap/extension-table-row';
import TableCell from '@tiptap/extension-table-cell';
import TableHeader from '@tiptap/extension-table-header';
import { api, b64, siq, toast, xato, store, ot, sahifalarYukla } from './lib.js';

// Callout (Notion uslubidagi ajratilgan blok)
const Callout = Node.create({
  name: 'callout', group: 'block', content: 'block+', defining: true,
  addAttributes() { return { emoji: { default: '💡', parseHTML: (el) => el.getAttribute('data-emoji') || '💡', renderHTML: (a) => ({ 'data-emoji': a.emoji }) } }; },
  parseHTML() { return [{ tag: 'div[data-callout]' }]; },
  renderHTML({ HTMLAttributes }) { return ['div', mergeAttributes(HTMLAttributes, { 'data-callout': '', class: 'callout' }), 0]; },
  addCommands() { return { setCallout: () => ({ commands }) => commands.wrapIn(this.name) }; },
});

const BUYRUQLAR = [
  { k: 'matn', t: 'Matn', i: 'Aa', s: 'oddiy paragraf', f: (c) => c.setParagraph() },
  { k: 'h1', t: 'Sarlavha 1', i: 'H1', s: 'katta sarlavha', f: (c) => c.setHeading({ level: 1 }) },
  { k: 'h2', t: 'Sarlavha 2', i: 'H2', s: 'o‘rta sarlavha', f: (c) => c.setHeading({ level: 2 }) },
  { k: 'h3', t: 'Sarlavha 3', i: 'H3', s: 'kichik sarlavha', f: (c) => c.setHeading({ level: 3 }) },
  { k: 'vazifa', t: 'Vazifalar ro‘yxati', i: '☑', s: 'belgilanadigan', f: (c) => c.toggleTaskList() },
  { k: 'royxat', t: 'Ro‘yxat', i: '•', s: 'nuqtali', f: (c) => c.toggleBulletList() },
  { k: 'raqam', t: 'Raqamli ro‘yxat', i: '1.', s: '1, 2, 3', f: (c) => c.toggleOrderedList() },
  { k: 'iqtibos', t: 'Iqtibos', i: '❝', s: 'ajratilgan matn', f: (c) => c.toggleBlockquote() },
  { k: 'kod', t: 'Kod', i: '</>', s: 'kod bloki', f: (c) => c.toggleCodeBlock() },
  { k: 'jadval', t: 'Jadval', i: '▦', s: '3×3', f: (c) => c.insertTable({ rows: 3, cols: 3, withHeaderRow: true }) },
  { k: 'chiziq', t: 'Ajratuvchi chiziq', i: '—', s: 'bo‘lim chegarasi', f: (c) => c.setHorizontalRule() },
  { k: 'callout', t: 'Callout', i: '💡', s: 'ajratilgan eslatma', f: (c) => c.setParagraph().setCallout() },
  { k: 'rasm', t: 'Rasm', i: '🖼', s: 'yuklash (≤3 MB)', rasm: true },
  { k: 'sahifa', t: 'Sahifaga havola', i: '↗', s: 'boshqa sahifani bog‘lash', havola: true },
  { k: 'ichki', t: 'Ichki sahifa', i: '📄', s: 'shu sahifa ichida yangi', ichki: true },
];

async function rasmYukla(editor, file, pos) {
  try {
    const f = await siq(file);
    if (f.size > 3.2 * 1048576) return toast('Rasm 3 MB dan katta');
    toast('Rasm yuklanmoqda…');
    const r = await api('sahifaRasm', { fayl: await b64(f), mime: f.type, nomi: f.name });
    const c = editor.chain().focus();
    (pos != null ? c.insertContentAt(pos, { type: 'image', attrs: { src: r.src, alt: f.name } }) : c.setImage({ src: r.src, alt: f.name })).run();
  } catch (e) { xato(e); }
}

export function Muharrir({ doc, onChange, onAi, sahifaId }) {
  const el = useRef();
  const ed = useRef(null);
  const [slash, setSlash] = useState(null); // {q, x, y, from}
  const [sel, setSel] = useState(0);
  const [bubble, setBubble] = useState(null);
  const slashRef = useRef(null);
  slashRef.current = slash;
  const selRef = useRef(0);
  selRef.current = sel;

  const royxat = (q) => BUYRUQLAR.filter((b) => !q || (b.t + ' ' + b.k + ' ' + b.s).toLowerCase().includes(q.toLowerCase()));

  const bajar = (b) => {
    const e = ed.current; const s = slashRef.current;
    if (!e || !s) return;
    e.chain().focus().deleteRange({ from: s.from, to: e.state.selection.from }).run();
    setSlash(null);
    if (b.havola) {
      const l = store.sahifalar.filter((p) => p.id !== e.__sahifa);
      const nom = prompt('Qaysi sahifa? Nomidan bir qismini yozing:\n' + l.slice(0, 12).map((p) => '• ' + p.nom).join('\n'));
      if (!nom) return;
      const p = l.find((x) => x.nom.toLowerCase().includes(nom.toLowerCase()));
      if (!p) return toast('Sahifa topilmadi');
      e.chain().focus().insertContent([{ type: 'text', text: `${p.ikon || '📄'} ${p.nom}`, marks: [{ type: 'link', attrs: { href: '#/sahifa/' + p.id } }] }, { type: 'text', text: ' ' }]).run();
      return;
    }
    if (b.ichki) {
      const nom = prompt('Ichki sahifa nomi:', 'Nomsiz'); if (!nom) return;
      api('sahifaSaqla', { x: { nom, ikon: '📄', ota_id: e.__sahifa } }).then((r) => { sahifalarYukla(); e.chain().focus().insertContent([{ type: 'text', text: '📄 ' + nom, marks: [{ type: 'link', attrs: { href: '#/sahifa/' + r.id } }] }, { type: 'text', text: ' ' }]).run(); }).catch(xato);
      return;
    }
    if (b.rasm) {
      const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*';
      i.onchange = () => i.files[0] && rasmYukla(e, i.files[0]);
      i.click();
      return;
    }
    b.f(e.chain().focus()).run();
  };

  useEffect(() => {
    const e = new Editor({
      element: el.current,
      extensions: [
        StarterKit.configure({ heading: { levels: [1, 2, 3] } }),
        Placeholder.configure({ placeholder: ({ node }) => (node.type.name === 'heading' ? 'Sarlavha' : 'Yozing yoki «/» bosing — buyruqlar…'), includeChildren: false }),
        TaskList, TaskItem.configure({ nested: true }),
        Link.configure({ openOnClick: false, autolink: true, HTMLAttributes: { rel: 'noopener', target: null } }),
        Callout,
        Image, Highlight,
        Table.configure({ resizable: false }), TableRow, TableHeader, TableCell,
      ],
      content: doc && doc.type === 'doc' ? doc : { type: 'doc', content: [] },
      editorProps: {
        handleClickOn: () => false,
        handleDOMEvents: {
          click: (view, ev) => {
            const a = ev.target.closest && ev.target.closest('a[href]');
            if (!a) return false;
            const h = a.getAttribute('href');
            if (h.startsWith('#/')) { ev.preventDefault(); location.hash = h.slice(1); return true; }
            if (ev.metaKey || ev.ctrlKey || !view.editable || true) { ev.preventDefault(); window.open(h, '_blank', 'noopener'); return true; }
            return false;
          },
        },
        handleKeyDown: (view, ev) => {
          const s = slashRef.current;
          if (!s) return false;
          const l = royxat(s.q);
          if (ev.key === 'ArrowDown') { setSel((selRef.current + 1) % Math.max(1, l.length)); return true; }
          if (ev.key === 'ArrowUp') { setSel((selRef.current - 1 + l.length) % Math.max(1, l.length)); return true; }
          if (ev.key === 'Enter') { if (l[selRef.current]) { bajar(l[selRef.current]); return true; } setSlash(null); return false; }
          if (ev.key === 'Escape') { setSlash(null); return true; }
          return false;
        },
        handlePaste: (view, ev) => {
          const f = [...(ev.clipboardData?.files || [])].find((x) => x.type.startsWith('image/'));
          if (f) { rasmYukla(ed.current, f); return true; }
          return false;
        },
        handleDrop: (view, ev) => {
          const f = [...(ev.dataTransfer?.files || [])].find((x) => x.type.startsWith('image/'));
          if (!f) return false;
          const p = view.posAtCoords({ left: ev.clientX, top: ev.clientY });
          rasmYukla(ed.current, f, p?.pos);
          return true;
        },
      },
      onUpdate: ({ editor }) => {
        onChange(editor.getJSON());
        const { from, empty } = editor.state.selection;
        if (!empty) return setSlash(null);
        const $f = editor.state.selection.$from;
        const oldin = $f.parent.textBetween(0, $f.parentOffset, null, '￼');
        const m = oldin.match(/(?:^|\s)\/([\p{L}\d‘'ʻ]{0,20})$/u);
        if (m && $f.parent.type.name !== 'codeBlock') {
          const c = editor.view.coordsAtPos(from);
          const yangi = !slashRef.current;
          setSlash({ q: m[1], x: c.left, y: c.bottom + 6, from: from - m[1].length - 1 });
          if (yangi) setSel(0);
        } else if (slashRef.current) setSlash(null);
      },
      onSelectionUpdate: ({ editor }) => {
        const { from, to, empty } = editor.state.selection;
        if (empty || editor.isActive('image')) return setBubble(null);
        const a = editor.view.coordsAtPos(from), b = editor.view.coordsAtPos(to);
        setBubble({ x: Math.max(8, (a.left + b.left) / 2 - 150), y: Math.max(8, a.top - 46) });
      },
      onBlur: () => setTimeout(() => setBubble(null), 150),
    });
    e.__sahifa = sahifaId;
    ed.current = e;
    return () => e.destroy();
  }, []);

  const e = ed.current;
  const l = slash ? royxat(slash.q) : [];
  const B = (n, f, on) => <button class={on ? 'on' : ''} onMouseDown={(ev) => { ev.preventDefault(); f(); }}>{n}</button>;
  return (
    <div>
      <div ref={el} />
      {slash && l.length > 0 && (
        <div class="slash" style={`left:${Math.min(slash.x, innerWidth - 290)}px;top:${Math.min(slash.y, innerHeight - 350)}px`}>
          <div class="tiny mut" style="padding:4px 8px">Bloklar</div>
          {l.map((b, i) => <button class={'it' + (i === sel ? ' on' : '')} onMouseEnter={() => setSel(i)} onMouseDown={(ev) => { ev.preventDefault(); bajar(b); }}><span class="ico">{b.i}</span><span class="col"><span>{b.t}</span><span class="tiny mut">{b.s}</span></span></button>)}
        </div>
      )}
      {bubble && e && (
        <div class="bubble" style={`left:${bubble.x}px;top:${bubble.y}px`}>
          {B('B', () => e.chain().focus().toggleBold().run(), e.isActive('bold'))}
          {B(<i>i</i>, () => e.chain().focus().toggleItalic().run(), e.isActive('italic'))}
          {B(<s>S</s>, () => e.chain().focus().toggleStrike().run(), e.isActive('strike'))}
          {B('</>', () => e.chain().focus().toggleCode().run(), e.isActive('code'))}
          {B('▮', () => e.chain().focus().toggleHighlight().run(), e.isActive('highlight'))}
          {B('H2', () => e.chain().focus().toggleHeading({ level: 2 }).run(), e.isActive('heading', { level: 2 }))}
          {B('🔗', () => { const u = prompt('Havola (bo‘sh — olib tashlash):', e.getAttributes('link').href || 'https://'); if (u === null) return; u ? e.chain().focus().extendMarkRange('link').setLink({ href: u }).run() : e.chain().focus().unsetLink().run(); }, e.isActive('link'))}
          {onAi && B('✨ AI', () => { const { from, to } = e.state.selection; onAi(e.state.doc.textBetween(from, to, '\n')); })}
        </div>
      )}
    </div>
  );
}
