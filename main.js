/* 图正 VizFix — 可视化编辑器 v3.6 — 料主（liaozhu913） */
(() => {
    'use strict';

    const $ = (s, r = document) => r.querySelector(s);
    const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
    const round = n => Math.round((Number(n) || 0) * 100) / 100;
    const icon = id => '<svg class="icon"><use href="#' + id + '"></use></svg>';

    const el = {
        frame: $('#stage-frame'),
        source: $('#source-input'),
        apply: $('#btn-apply'),
        layerList: $('#layer-list'),
        propEditor: $('#prop-editor'),
        tabs: $$('.tab'),
        panes: $$('.pane'),
        toast: $('#toast'),
        zoomLabel: $('#zoom-label'),
        sidebar: $('#sidebar'),
        resizer: $('#resizer'),
        marqueeModeBtn: $('#btn-marquee-mode'),
        snapBtn: $('#btn-snap'),
        sourceStatus: $('#source-status'),
        canvasEmpty: $('#canvas-empty'),
        helpPanel: $('#help-panel'),
        helpMask: $('#help-mask'),
        stage: $('#stage'),
        stageDetached: $('#stage-detached'),
        popoutBtn: $('#btn-popout'),
        dockBtn: $('#btn-dock'),
    };

    const STORAGE_KEY = 'html-visual-editor-v3-code';
    const POPUP_GEO_KEY = 'vizfix-popup-geo';

    const state = {
        selection: [],
        selected: null,
        zoom: 1,
        fullDoc: false,
        svgOnly: false,
        undo: [],
        redo: [],
        drag: null,
        marquee: null,
        clipboard: [],
        marqueeMode: false,
        snap: true,
        snapGuide: null,
        lastPick: { x: -1, y: -1, idx: 0 },
        popup: null,
        popupToast: null,
        popupMonitor: null,
        stageHome: null,
    };

    const isPinned = n => n && n.getAttribute && n.getAttribute('data-viz-pinned') === '1';
    const isHidden = n => n && n.getAttribute && n.getAttribute('data-viz-hidden') === '1';

    const d = () => el.frame.contentDocument;
    const w = () => el.frame.contentWindow;

    function toast(msg) {
        [el.toast, state.popupToast].forEach(node => {
            if (!node) return;
            node.textContent = msg;
            node.classList.add('show');
        });
        clearTimeout(toast.t);
        toast.t = setTimeout(() => {
            [el.toast, state.popupToast].forEach(node => node && node.classList.remove('show'));
        }, 1800);
    }

    const escapeHtml = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

    /* ---------- 源码 ---------- */

    function wrapSource(code) {
        state.fullDoc = /<!doctype|<html[\s>]/i.test(code);
        const m = code.match(/^\s*<svg\b[\s\S]*<\/svg>\s*$/i);
        state.svgOnly = !!m && !state.fullDoc;
        if (state.fullDoc) return code;
        return '<!DOCTYPE html><html><head><meta charset="utf-8"><style>html,body{margin:0;padding:16px;background:#fff;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","Microsoft YaHei",sans-serif;}svg{max-width:100%;height:auto;}</style></head><body>' + code + '</body></html>';
    }

    function updateCanvasEmpty() {
        if (!el.canvasEmpty) return;
        const code = (el.source.value || '').trim();
        el.canvasEmpty.hidden = code.length > 0;
    }

    function applySource(code) {
        clearSelection();
        state.undo = [];
        state.redo = [];
        el.frame.srcdoc = wrapSource(code);
        el.source.value = code;
        saveCode(code);
        updateCanvasEmpty();
    }

    function saveCode(code) {
        if (code == null) code = getCode();
        el.source.value = code;
        try { localStorage.setItem(STORAGE_KEY, code); } catch (err) { /* 隐私模式下忽略 */ }
    }

    function loadSavedCode() {
        try { return localStorage.getItem(STORAGE_KEY); } catch (err) { return null; }
    }

    function syncAfterEdit() {
        saveCode();
        if (el.sourceStatus) {
            el.sourceStatus.textContent = '已自动保存到本地 · ' + new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
        }
    }

    const SAMPLE = `<svg viewBox="0 0 900 560" width="900" height="560" xmlns="http://www.w3.org/2000/svg" style="font-family:'Microsoft YaHei',sans-serif;">
  <defs>
    <marker id="ar" markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto" markerUnits="strokeWidth">
      <path d="M0,0 L0,6 L7,3 z" fill="#8a8a8a"/>
    </marker>
  </defs>
  <rect x="12" y="12" width="876" height="536" fill="#ffffff" stroke="#c8c8c8" stroke-dasharray="5 4"/>
  <text x="450" y="52" text-anchor="middle" font-size="22" font-weight="700" fill="#1f2937">求职竞争力的“AI工具”杠杆模型</text>

  <rect x="378" y="78" width="160" height="48" rx="5" fill="#ffffff" stroke="#007aff" stroke-width="2"/>
  <text x="458" y="108" text-anchor="middle" font-size="15" fill="#1f2937">面试官视角</text>
  <text x="458" y="132" text-anchor="middle" font-size="13" fill="#555555">看到「高级AI会员」</text>

  <rect x="610" y="150" width="170" height="54" rx="10" fill="#fffaf3" stroke="#f59e0b" stroke-width="2"/>
  <text x="695" y="176" text-anchor="middle" font-size="15" font-weight="600" fill="#1f2937">能力代理信号</text>
  <text x="695" y="196" text-anchor="middle" font-size="12" fill="#e0533d">效率 / 前瞻性 / 资源</text>
  <text x="695" y="222" text-anchor="middle" font-size="11" fill="#7a7a7a">(这是加分项的核心)</text>

  <rect x="100" y="290" width="160" height="46" rx="18" fill="#ffffff" stroke="#cccccc"/>
  <text x="180" y="319" text-anchor="middle" font-size="15" fill="#1f2937">装备党陷阱</text>
  <text x="180" y="352" text-anchor="middle" font-size="12" fill="#555555">只有账号，无工作流</text>
  <text x="180" y="370" text-anchor="middle" font-size="12" fill="#e0533d">(扣分项)</text>

  <rect x="620" y="290" width="180" height="46" rx="18" fill="#ffffff" stroke="#cccccc"/>
  <text x="710" y="319" text-anchor="middle" font-size="15" fill="#1f2937">AI 工作流架构师</text>
  <text x="710" y="352" text-anchor="middle" font-size="12" fill="#555555">能设计 SOP，量化产出</text>
  <text x="710" y="370" text-anchor="middle" font-size="12" fill="#e0533d">(真正的头部)</text>

  <line x1="420" y1="130" x2="176" y2="286" stroke="#8a8a8a" stroke-width="1.5" stroke-dasharray="5 4" marker-end="url(#ar)"/>
  <line x1="660" y1="206" x2="646" y2="286" stroke="#8a8a8a" stroke-width="1.5" marker-end="url(#ar)"/>
  <line x1="538" y1="108" x2="612" y2="166" stroke="#8a8a8a" stroke-width="1.5" marker-end="url(#ar)"/>

  <text x="450" y="432" text-anchor="middle" font-size="13" fill="#6b7280">结论：会员是入场券，工作流设计才是护城河</text>
  <text x="450" y="502" text-anchor="middle" font-size="12" fill="#9ca3af">示意图：展示从「工具特有」到「能力证明」的认知跃迁</text>
</svg>`;

    /* ---------- 几何 ---------- */

    const SVG_TAGS = { rect: 'svgBox', image: 'svgBox', use: 'svgBox', foreignObject: 'svgBox', circle: 'svgCircle', ellipse: 'svgEllipse', text: 'svgText', tspan: 'svgText', line: 'svgLine', polyline: 'svgPoints', polygon: 'svgPoints', path: 'svgPath' };

    // 箭头样式：id -> 定义（marker 内的 path/circle），统一 10x10，refX=9 指向线端
    const ARROW_DEFS = {
        arrow: '<path d="M0,0 L10,5 L0,10 L2.4,5 Z" fill="#888"/>',
        triangle: '<path d="M0,0 L10,5 L0,10 Z" fill="#888"/>',
        open: '<path d="M0,0 L10,5 L0,10" fill="none" stroke="#888" stroke-width="1.6"/>',
        dot: '<circle cx="5" cy="5" r="3.2" fill="#888"/>',
        bar: '<path d="M3,0 L3,10" stroke="#888" stroke-width="2"/>',
        diamond: '<path d="M0,5 L5,0 L10,5 L5,10 Z" fill="#888"/>',
    };
    const ARROW_NAMES = { arrow: '箭头', triangle: '实心三角', open: '开放箭头', dot: '圆点', bar: '横杠', diamond: '菱形' };
    const DASH_STYLES = { '': '实线', '6 4': '虚线', '2 3': '点线', '10 4 2 4': '点划线' };

    function ensureArrowDefs(doc, color) {
        const svg = $('svg', doc);
        if (!svg) return;
        let defs = $('defs', svg);
        if (!defs) { defs = doc.createElementNS('http://www.w3.org/2000/svg', 'defs'); svg.insertBefore(defs, svg.firstChild); }
        const col = /^#[0-9a-f]{6}$/i.test(color) ? color : '#888888';
        Object.keys(ARROW_DEFS).forEach(key => {
            const id = 'vz-' + key;
            if (defs.querySelector('#' + id)) return;
            const mk = doc.createElementNS('http://www.w3.org/2000/svg', 'marker');
            mk.setAttribute('id', id);
            mk.setAttribute('viewBox', '0 0 10 10');
            mk.setAttribute('markerWidth', '8'); mk.setAttribute('markerHeight', '8');
            mk.setAttribute('refX', '9'); mk.setAttribute('refY', '5');
            mk.setAttribute('orient', 'auto-start-reverse');
            mk.innerHTML = ARROW_DEFS[key].replace(/#888/g, col);
            defs.appendChild(mk);
        });
    }

    function markerUrl(key) { return key ? 'url(#vz-' + key + ')' : ''; }
    function markerKey(value) { const m = (value || '').match(/vz-([a-z]+)/); return m ? m[1] : ''; }

    const Geo = {
        kind(node) {
            if (!node || node.nodeType !== 1) return 'none';
            if (node.namespaceURI === 'http://www.w3.org/2000/svg') return SVG_TAGS[node.tagName.toLowerCase()] || 'svgOther';
            return 'html';
        },
        num(node, attr, def = 0) {
            const v = parseFloat(node.getAttribute(attr));
            return isNaN(v) ? def : v;
        },
        set(node, attr, val) { node.setAttribute(attr, String(round(val))); },
        trans(node) {
            const v = (node.style.translate || '').trim();
            if (!v || v === 'none') return { x: 0, y: 0 };
            const p = v.split(/\s+/);
            return { x: parseFloat(p[0]) || 0, y: parseFloat(p[1]) || 0 };
        },
        transform(node) {
            const t = node.getAttribute('transform') || '';
            const m = t.match(/translate\(\s*(-?[\d.]+)[ ,]+(-?[\d.]+)\s*\)/);
            return { x: m ? parseFloat(m[1]) : 0, y: m ? parseFloat(m[2]) : 0, rest: m ? t.replace(m[0], '').trim() : t };
        },
        setTransform(node, x, y, rest) {
            node.setAttribute('transform', ('translate(' + round(x) + ' ' + round(y) + ') ' + (rest || '')).trim());
        },
        points(node) {
            return (node.getAttribute('points') || '').trim().split(/[\s,]+/).filter(Boolean).map(Number);
        },
        snapshot(node) {
            const k = Geo.kind(node);
            const s = { kind: k };
            const r = node.getBoundingClientRect();
            s.w = r.width / state.zoom; s.h = r.height / state.zoom;
            if (k === 'html') { const t = Geo.trans(node); s.x = t.x; s.y = t.y; }
            else if (k === 'svgBox' || k === 'svgText') { s.x = Geo.num(node, 'x'); s.y = Geo.num(node, 'y'); }
            else if (k === 'svgCircle' || k === 'svgEllipse') { s.x = Geo.num(node, 'cx'); s.y = Geo.num(node, 'cy'); }
            else if (k === 'svgLine') { s.x1 = Geo.num(node, 'x1'); s.y1 = Geo.num(node, 'y1'); s.x2 = Geo.num(node, 'x2'); s.y2 = Geo.num(node, 'y2'); }
            else if (k === 'svgPoints') { s.pts = Geo.points(node); }
            else { const t = Geo.transform(node); s.x = t.x; s.y = t.y; s.rest = t.rest; }
            if (k === 'svgBox') { s.bw = Geo.num(node, 'width'); s.bh = Geo.num(node, 'height'); }
            if (k === 'svgPath') { const sp = Geo.simplePath(node); if (sp) s.pts = sp.pts; }
            if (k === 'svgCircle') s.r = Geo.num(node, 'r');
            if (k === 'svgEllipse') { s.rx = Geo.num(node, 'rx'); s.ry = Geo.num(node, 'ry'); }
            s.fs = parseFloat(w().getComputedStyle(node).fontSize) || 16;
            return s;
        },
        moveTo(node, s, dx, dy) {
            switch (s.kind) {
                case 'html': node.style.translate = round(s.x + dx) + 'px ' + round(s.y + dy) + 'px'; break;
                case 'svgBox': case 'svgText':
                    Geo.set(node, 'x', s.x + dx); Geo.set(node, 'y', s.y + dy); break;
                case 'svgCircle': case 'svgEllipse':
                    Geo.set(node, 'cx', s.x + dx); Geo.set(node, 'cy', s.y + dy); break;
                case 'svgLine':
                    Geo.set(node, 'x1', s.x1 + dx); Geo.set(node, 'y1', s.y1 + dy);
                    Geo.set(node, 'x2', s.x2 + dx); Geo.set(node, 'y2', s.y2 + dy); break;
                case 'svgPoints': {
                    const p = s.pts.map((v, i) => v + (i % 2 === 0 ? dx : dy));
                    node.setAttribute('points', p.map(round).join(' ')); break;
                }
                default: Geo.setTransform(node, s.x + dx, s.y + dy, s.rest);
            }
        },
        resizeTo(node, s, handle, dx, dy) {
            const east = handle.includes('e'), west = handle.includes('w'), south = handle.includes('s'), north = handle.includes('n');
            if (s.kind === 'html') {
                let x = s.x, y = s.y, bw = s.w, bh = s.h;
                if (east) bw = s.w + dx;
                if (west) { bw = s.w - dx; x = s.x + dx; }
                if (south) bh = s.h + dy;
                if (north) { bh = s.h - dy; y = s.y + dy; }
                node.style.width = Math.max(4, round(bw)) + 'px';
                node.style.height = Math.max(4, round(bh)) + 'px';
                node.style.translate = round(x) + 'px ' + round(y) + 'px';
            } else if (s.kind === 'svgBox') {
                let x = s.x, y = s.y, bw = s.bw, bh = s.bh;
                if (east) bw = s.bw + dx;
                if (west) { bw = s.bw - dx; x = s.x + dx; }
                if (south) bh = s.bh + dy;
                if (north) { bh = s.bh - dy; y = s.y + dy; }
                Geo.set(node, 'x', x); Geo.set(node, 'y', y);
                Geo.set(node, 'width', Math.max(4, bw)); Geo.set(node, 'height', Math.max(4, bh));
            } else if (s.kind === 'svgCircle') {
                Geo.set(node, 'r', Math.max(2, s.r + (east || south ? (dx + dy) / 2 : -(dx + dy) / 2)));
            } else if (s.kind === 'svgEllipse') {
                Geo.set(node, 'rx', Math.max(2, s.rx + (east ? dx : west ? -dx : 0)));
                Geo.set(node, 'ry', Math.max(2, s.ry + (south ? dy : north ? -dy : 0)));
            } else if (s.kind === 'svgText') {
                node.style.fontSize = Math.max(6, s.fs + (east || south ? (dx + dy) / 2 : -(dx + dy) / 2)) + 'px';
            }
        },
        toUserDelta(node, dx, dy) {
            if (node.namespaceURI !== 'http://www.w3.org/2000/svg') return { dx: dx / state.zoom, dy: dy / state.zoom };
            const m = node.getScreenCTM();
            if (!m) return { dx, dy };
            const inv = m.inverse();
            const DP = w().DOMPoint;
            const a = new DP(0, 0).matrixTransform(inv);
            const b = new DP(dx, dy).matrixTransform(inv);
            return { dx: b.x - a.x, dy: b.y - a.y };
        },
        toScreen(node, p) {
            const m = node.getScreenCTM();
            const DP = w().DOMPoint;
            const q = new DP(p.x, p.y).matrixTransform(m || new (w().DOMMatrix)());
            return { x: q.x, y: q.y };
        },
        simplePath(node) {
            const raw = (node.getAttribute('d') || '').trim();
            if (/[CcSsQqTtAa]/.test(raw)) return null;
            const re = /([MmLl])\s*(-?\d*\.?\d+)[ ,]+(-?\d*\.?\d+)/g;
            const pts = [];
            let m;
            while ((m = re.exec(raw))) pts.push({ rel: m[1] === m[1].toLowerCase(), x: parseFloat(m[2]), y: parseFloat(m[3]) });
            if (pts.length < 2) return null;
            let cx = 0, cy = 0;
            const abs = pts.map(p => { if (p.rel) { cx += p.x; cy += p.y; } else { cx = p.x; cy = p.y; } return { x: cx, y: cy }; });
            return { pts: abs, z: /[Zz]/.test(raw) };
        },
        endpoints(node) {
            const k = Geo.kind(node);
            if (k === 'svgLine') return [{ x: Geo.num(node, 'x1'), y: Geo.num(node, 'y1') }, { x: Geo.num(node, 'x2'), y: Geo.num(node, 'y2') }];
            if (k === 'svgPath') { const p = Geo.simplePath(node); if (p) return [p.pts[0], p.pts[p.pts.length - 1]]; }
            return null;
        },
        moveEndpoint(node, which, dx, dy, snap) {
            const k = Geo.kind(node);
            const p = k === 'svgLine'
                ? { x: (which === 'ep1' ? snap.x1 : snap.x2) + dx, y: (which === 'ep1' ? snap.y1 : snap.y2) + dy }
                : { x: (which === 'ep1' ? snap.pts[0].x : snap.pts[snap.pts.length - 1].x) + dx, y: (which === 'ep1' ? snap.pts[0].y : snap.pts[snap.pts.length - 1].y) + dy };
            if (k === 'svgLine') {
                Geo.set(node, which === 'ep1' ? 'x1' : 'x2', p.x);
                Geo.set(node, which === 'ep1' ? 'y1' : 'y2', p.y);
            } else {
                const pts = snap.pts.slice();
                const idx = which === 'ep1' ? 0 : pts.length - 1;
                pts[idx] = p;
                node.setAttribute('d', 'M ' + pts.map(v => round(v.x) + ' ' + round(v.y)).join(' L '));
            }
        },
        setSize(node, width, height) {
            const k = Geo.kind(node);
            if (k === 'html') { node.style.width = Math.max(4, round(width)) + 'px'; node.style.height = Math.max(4, round(height)) + 'px'; }
            else if (k === 'svgBox') { Geo.set(node, 'width', Math.max(4, width)); Geo.set(node, 'height', Math.max(4, height)); }
            else if (k === 'svgCircle') Geo.set(node, 'r', Math.max(2, Math.min(width, height) / 2));
            else if (k === 'svgEllipse') { Geo.set(node, 'rx', Math.max(2, width / 2)); Geo.set(node, 'ry', Math.max(2, height / 2)); }
        },
    };

    /* ---------- 选择 ---------- */

    function labelOf(node) {
        if (!node) return '';
        const tag = node.tagName.toLowerCase();
        const id = node.id ? '#' + node.id : '';
        const cls = typeof node.className === 'string' && node.className.trim() ? '.' + node.className.trim().split(/\s+/).slice(0, 2).join('.') : '';
        const txt = (node.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 18);
        return tag + id + cls + (txt ? ' · ' + txt : '');
    }

    function markSelection() {
        const doc = d();
        if (!doc) return;
        $$('[data-viz-selected]', doc).forEach(n => n.removeAttribute('data-viz-selected'));
        state.selection.forEach(n => { if (n.isConnected) n.setAttribute('data-viz-selected', '1'); });
    }

    function setSelection(nodes, keepTab) {
        state.selection = nodes.filter(n => n && n.isConnected);
        state.selected = state.selection[state.selection.length - 1] || null;
        markSelection();
        refreshUI();
        if (state.selected && !keepTab) switchTab('props');
    }

    function clearSelection() { setSelection([]); }

    function toggleInSelection(node, keepTab) {
        if (!node) return;
        if (state.selection.includes(node)) setSelection(state.selection.filter(n => n !== node), keepTab);
        else setSelection(state.selection.concat([node]), keepTab);
    }

    function togglePin(nodes, forceState) {
        const list = nodes.filter(n => n && n.isConnected);
        if (!list.length) return;
        const target = typeof forceState === 'boolean' ? forceState : !list.every(isPinned);
        pushHistory();
        list.forEach(n => {
            if (target) n.setAttribute('data-viz-pinned', '1');
            else n.removeAttribute('data-viz-pinned');
        });
        refresh();
        if (target) toast('已固定 ' + list.length + ' 个元素，框选将跳过它们');
        else toast('已解除固定 ' + list.length + ' 个元素');
    }

    function selectableNodes(includePinned) {
        const doc = d();
        if (!doc) return [];
        return $$('body *', doc).filter(n =>
            !n.closest('#viz-overlay') && n.id !== 'viz-editor-style' &&
            !['SCRIPT', 'STYLE'].includes(n.tagName) && Geo.kind(n) !== 'none' &&
            n.tagName.toLowerCase() !== 'svg' && n.tagName.toLowerCase() !== 'defs' && !n.closest('defs') &&
            (includePinned || !isPinned(n)) && (includePinned || !isHidden(n))
        );
    }

    function selectionBounds() {
        const list = state.selection.filter(n => n.isConnected);
        if (!list.length) return null;
        let l = Infinity, t = Infinity, r = -Infinity, b = -Infinity;
        list.forEach(n => {
            const q = n.getBoundingClientRect();
            l = Math.min(l, q.left); t = Math.min(t, q.top);
            r = Math.max(r, q.right); b = Math.max(b, q.bottom);
        });
        return { left: l, top: t, right: r, bottom: b, width: r - l, height: b - t, cx: (l + r) / 2, cy: (t + b) / 2 };
    }

    function initFrame() {
        const doc = d();
        if (!doc) return;
        let st = doc.getElementById('viz-editor-style');
        if (!st) {
            st = doc.createElement('style');
            st.id = 'viz-editor-style';
            st.textContent = `
                html.viz-ready *:hover { outline:1px dashed #9aa !important; outline-offset:1px; }
                [data-viz-selected="1"] { outline:2px solid #007aff !important; outline-offset:1px; }
                #viz-overlay { position:fixed; inset:0; pointer-events:none; z-index:2147483647; overflow:visible; }
                .viz-box { position:fixed; border:1px solid #007aff; pointer-events:none; box-sizing:border-box; }
                .viz-group-box { position:fixed; border:1px dashed #007aff; background:rgba(0,122,255,.04); pointer-events:none; box-sizing:border-box; }
                .viz-h { position:fixed; width:10px; height:10px; margin:-5px 0 0 -5px; background:#fff; border:2px solid #007aff; border-radius:2px; pointer-events:auto; box-sizing:border-box; }
                .viz-h[data-h="n"],.viz-h[data-h="s"] { cursor:ns-resize; }
                .viz-h[data-h="e"],.viz-h[data-h="w"] { cursor:ew-resize; }
                .viz-h[data-h$="1"],.viz-h[data-h$="2"] { cursor:move; background:#ff9500; border-color:#ff9500; border-radius:50%; }
                .viz-label { position:fixed; background:#007aff; color:#fff; font:11px/1.4 sans-serif; padding:2px 6px; border-radius:3px; pointer-events:none; white-space:nowrap; }
                [data-viz-hidden="1"] { visibility:hidden !important; }
                [data-viz-pinned="1"] { outline:1px dashed #f59e0b !important; outline-offset:1px; }
                [data-viz-pinned="1"]:hover { outline:1px dashed #f59e0b !important; }
                #viz-marquee { position:fixed; border:1px solid #007aff; background:rgba(0,122,255,.08); pointer-events:none; z-index:2147483646; }
                html.viz-ready body > :not(#viz-editor-style):not(#viz-overlay):not(#viz-marquee):not(#viz-snap-guide) { zoom: var(--viz-zoom, 1); }
                html.viz-ready body > svg { max-width: calc(100% * var(--viz-zoom, 1)); }
            `;
            doc.head.appendChild(st);
        }
        doc.documentElement.classList.add('viz-ready');
        let ov = doc.getElementById('viz-overlay');
        if (!ov) { ov = doc.createElement('div'); ov.id = 'viz-overlay'; doc.body.appendChild(ov); }
        doc.addEventListener('pointerdown', onPointerDown, true);
        doc.addEventListener('pointermove', onPointerMove, true);
        doc.addEventListener('pointerup', onPointerUp, true);
        doc.addEventListener('keydown', onKeyDown, true);
        doc.addEventListener('scroll', updateOverlay, true);
        w().addEventListener('resize', updateOverlay);
        applyZoomToFrame();
    }

    function applyZoomToFrame() {
        const doc = d();
        if (!doc) return;
        doc.documentElement.style.setProperty('--viz-zoom', String(state.zoom));
        updateOverlay();
        renderProps();
    }

    function mkBox(doc, cls, r) {
        const box = doc.createElement('div');
        box.className = cls;
        box.style.left = r.left + 'px'; box.style.top = r.top + 'px';
        box.style.width = r.width + 'px'; box.style.height = r.height + 'px';
        return box;
    }

    function mkHandle(doc, name, x, y) {
        const h = doc.createElement('div');
        h.className = 'viz-h';
        h.dataset.h = name;
        h.style.left = x + 'px'; h.style.top = y + 'px';
        return h;
    }

    function updateOverlay() {
        const doc = d();
        if (!doc) return;
        const ov = doc.getElementById('viz-overlay');
        if (!ov) return;
        ov.innerHTML = '';
        if (!state.selection.length) return;

        if (state.selection.length > 1) {
            const b = selectionBounds();
            if (b) ov.appendChild(mkBox(doc, 'viz-group-box', { left: b.left, top: b.top, width: b.width, height: b.height }));
        }

        state.selection.forEach(n => {
            if (!n.isConnected) return;
            const r = n.getBoundingClientRect();
            ov.appendChild(mkBox(doc, 'viz-box', r));
            if (state.selection.length === 1) {
                const lab = doc.createElement('div');
                lab.className = 'viz-label';
                lab.textContent = labelOf(n);
                lab.style.left = r.left + 'px';
                lab.style.top = Math.max(0, r.top - 20) + 'px';
                ov.appendChild(lab);
            }
        });

        const primary = state.selected;
        if (!primary || !primary.isConnected || isPinned(primary)) return;
        const eps = Geo.endpoints(primary);
        if (eps) {
            eps.forEach((p, i) => { const s = Geo.toScreen(primary, p); ov.appendChild(mkHandle(doc, 'ep' + (i + 1), s.x, s.y)); });
        } else {
            const r = primary.getBoundingClientRect();
            [
                ['nw', r.left, r.top], ['n', r.left + r.width / 2, r.top], ['ne', r.right, r.top],
                ['e', r.right, r.top + r.height / 2], ['se', r.right, r.bottom],
                ['s', r.left + r.width / 2, r.bottom], ['sw', r.left, r.bottom], ['w', r.left, r.top + r.height / 2],
            ].forEach(h => ov.appendChild(mkHandle(doc, h[0], h[1], h[2])));
        }
    }

    function snapCandidates(exclude) {
        const pts = [];
        selectableNodes().forEach(n => {
            if (n === exclude || exclude && (n.contains(exclude) || exclude.contains(n))) return;
            const r = n.getBoundingClientRect();
            if (r.width < 2 && r.height < 2) return;
            const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
            pts.push(
                { x: r.left, y: r.top }, { x: r.right, y: r.top },
                { x: r.left, y: r.bottom }, { x: r.right, y: r.bottom },
                { x: cx, y: r.top }, { x: cx, y: r.bottom },
                { x: r.left, y: cy }, { x: r.right, y: cy },
                { x: cx, y: cy },
            );
        });
        return pts;
    }

    function applySnap(node, clientX, clientY, enabled) {
        if (!enabled) return { x: clientX, y: clientY, guide: null };
        let best = null, bestD = 10;
        snapCandidates(node).forEach(p => {
            const dist = Math.hypot(p.x - clientX, p.y - clientY);
            if (dist < bestD) { bestD = dist; best = p; }
        });
        return best ? { x: best.x, y: best.y, guide: best } : { x: clientX, y: clientY, guide: null };
    }

    function drawSnapGuide() {
        const doc = d();
        if (!doc) return;
        let g = doc.getElementById('viz-snap-guide');
        if (!g) {
            g = doc.createElement('div');
            g.id = 'viz-snap-guide';
            g.style.cssText = 'position:fixed;width:12px;height:12px;margin:-6px 0 0 -6px;border:2px solid #f59e0b;border-radius:50%;pointer-events:none;z-index:2147483647;';
            doc.body.appendChild(g);
        }
        if (state.snapGuide) {
            g.style.display = '';
            g.style.left = state.snapGuide.x + 'px';
            g.style.top = state.snapGuide.y + 'px';
        } else {
            g.style.display = 'none';
        }
    }

    function pickTarget(e) {
        const doc = d();
        const x = e.clientX, y = e.clientY;
        const stack = doc.elementsFromPoint(x, y).filter(n =>
            n !== doc.body && n !== doc.documentElement && !n.closest('#viz-overlay') &&
            !['SCRIPT', 'STYLE'].includes(n.tagName) && Geo.kind(n) !== 'none' &&
            n.tagName.toLowerCase() !== 'svg' && !n.closest('defs')
        );
        if (!stack.length) return null;
        let idx = 0;
        if (Math.abs(state.lastPick.x - x) < 4 && Math.abs(state.lastPick.y - y) < 4) idx = (state.lastPick.idx + 1) % stack.length;
        state.lastPick = { x, y, idx };
        return stack[idx];
    }

    function refreshUI() { updateOverlay(); renderLayers(); renderProps(); }
    function refresh() { refreshUI(); syncAfterEdit(); }

    /* ---------- 历史 ---------- */

    function cleanBodyHTML() {
        const doc = d();
        const clone = doc.body.cloneNode(true);
        const ov = clone.querySelector('#viz-overlay');
        if (ov) ov.remove();
        const mq = clone.querySelector('#viz-marquee');
        if (mq) mq.remove();
        const sg = clone.querySelector('#viz-snap-guide');
        if (sg) sg.remove();
        $$('[data-viz-selected]', clone).forEach(n => n.removeAttribute('data-viz-selected'));
        return clone.innerHTML;
    }

    function pushHistory() {
        state.undo.push(cleanBodyHTML());
        if (state.undo.length > 60) state.undo.shift();
        state.redo = [];
        updateHistoryButtons();
    }

    function updateHistoryButtons() {
        $('#btn-undo').disabled = !state.undo.length;
        $('#btn-redo').disabled = !state.redo.length;
    }

    function restore(html) {
        const doc = d();
        state.selection = []; state.selected = null;
        doc.body.innerHTML = html;
        let ov = doc.getElementById('viz-overlay');
        if (!ov) { ov = doc.createElement('div'); ov.id = 'viz-overlay'; doc.body.appendChild(ov); }
        refresh();
    }

    function undo() {
        if (!state.undo.length) return;
        state.redo.push(cleanBodyHTML());
        restore(state.undo.pop());
        updateHistoryButtons();
    }

    function redo() {
        if (!state.redo.length) return;
        state.undo.push(cleanBodyHTML());
        restore(state.redo.pop());
        updateHistoryButtons();
    }

    /* ---------- 指针交互 ---------- */

    function onPointerDown(e) {
        const doc = d();
        const h = e.target.closest && e.target.closest('.viz-h');
        if (h) {
            e.preventDefault(); e.stopPropagation();
            if (isPinned(state.selected)) { toast('元素已固定，请先解除固定'); return; }
            pushHistory();
            try { doc.documentElement.setPointerCapture(e.pointerId); } catch (err) { /* 忽略 */ }
            const isEp = h.dataset.h.startsWith('ep');
            let epStart = null;
            if (isEp) {
                const eps = Geo.endpoints(state.selected);
                const idx = h.dataset.h === 'ep1' ? 0 : 1;
                if (eps && eps[idx]) epStart = Geo.toScreen(state.selected, eps[idx]);
            }
            state.drag = { type: isEp ? 'endpoint' : 'resize', handle: h.dataset.h, node: state.selected, sx: e.clientX, sy: e.clientY, snap: Geo.snapshot(state.selected), epStart };
            return;
        }
        if (e.target.closest && e.target.closest('#viz-overlay')) return;

        const additive = e.ctrlKey || e.metaKey || e.shiftKey;
        const forceMarquee = state.marqueeMode || e.altKey;
        const node = forceMarquee ? null : pickTarget(e);

        if (forceMarquee || !node) {
            if (!additive) setSelection([]);
            const mq = doc.createElement('div');
            mq.id = 'viz-marquee';
            doc.body.appendChild(mq);
            state.marquee = { x1: e.clientX, y1: e.clientY, box: mq, additive };
            try { doc.documentElement.setPointerCapture(e.pointerId); } catch (err) { /* 忽略 */ }
            e.preventDefault(); e.stopPropagation();
            return;
        }

        if (additive) {
            toggleInSelection(node);
        } else if (!state.selection.includes(node)) {
            setSelection([node]);
        }

        // 固定元素不可拖动；多选时只拖动未固定的元素
        if (isPinned(node)) {
            e.preventDefault(); e.stopPropagation();
            toast('元素已固定，不可拖动');
            return;
        }
        if (state.selection.includes(node)) {
            const movable = state.selection.filter(n => n.isConnected && !isPinned(n));
            if (movable.length) {
                pushHistory();
                try { doc.documentElement.setPointerCapture(e.pointerId); } catch (err) { /* 忽略 */ }
                state.drag = {
                    type: 'move', sx: e.clientX, sy: e.clientY,
                    items: movable.map(n => ({ node: n, snap: Geo.snapshot(n) })),
                };
            }
        }
        e.preventDefault(); e.stopPropagation();
    }

    function onPointerMove(e) {
        if (state.marquee) {
            const m = state.marquee;
            const x = Math.min(m.x1, e.clientX), y = Math.min(m.y1, e.clientY);
            const wd = Math.abs(e.clientX - m.x1), ht = Math.abs(e.clientY - m.y1);
            m.box.style.left = x + 'px'; m.box.style.top = y + 'px';
            m.box.style.width = wd + 'px'; m.box.style.height = ht + 'px';
            return;
        }
        const dr = state.drag;
        if (!dr) return;
        e.preventDefault();
        const dx = e.clientX - dr.sx, dy = e.clientY - dr.sy;
        if (dr.type === 'move') {
            dr.items.forEach(it => {
                if (!it.node.isConnected) return;
                const ud = Geo.toUserDelta(it.node, dx, dy);
                Geo.moveTo(it.node, it.snap, ud.dx, ud.dy);
            });
        } else if (dr.type === 'resize') {
            const ud = Geo.toUserDelta(dr.node, dx, dy);
            Geo.resizeTo(dr.node, dr.snap, dr.handle, ud.dx, ud.dy);
        } else if (dr.type === 'endpoint') {
            const snapOn = state.snap && !e.altKey;
            let useDx = dx, useDy = dy;
            if (snapOn && dr.epStart) {
                const targetX = dr.epStart.x + dx, targetY = dr.epStart.y + dy;
                const s = applySnap(dr.node, targetX, targetY, true);
                useDx = s.x - dr.epStart.x; useDy = s.y - dr.epStart.y;
                state.snapGuide = s.guide;
            } else {
                state.snapGuide = null;
            }
            const ud = Geo.toUserDelta(dr.node, useDx, useDy);
            Geo.moveEndpoint(dr.node, dr.handle, ud.dx, ud.dy, dr.snap);
            drawSnapGuide();
        }
        updateOverlay();
    }

    function onPointerUp() {
        if (state.marquee) {
            const m = state.marquee;
            const box = m.box.getBoundingClientRect();
            m.box.remove();
            state.marquee = null;
            if (box.width > 4 && box.height > 4) {
                const hits = selectableNodes().filter(n => {
                    const r = n.getBoundingClientRect();
                    return r.left < box.right && r.right > box.left && r.top < box.bottom && r.bottom > box.top;
                });
                if (hits.length) {
                    const next = m.additive ? state.selection.concat(hits.filter(n => !state.selection.includes(n))) : hits;
                    setSelection(next);
                }
            }
            updateOverlay();
        }
        if (state.drag) {
            state.drag = null;
            state.snapGuide = null;
            const sg = d() && d().getElementById('viz-snap-guide');
            if (sg) sg.remove();
            renderProps(); renderLayers(); syncAfterEdit();
        }
    }

    /* ---------- 对齐与分布 ---------- */

    function nudge(node, dx, dy) {
        const ud = Geo.toUserDelta(node, dx, dy);
        Geo.moveTo(node, Geo.snapshot(node), ud.dx, ud.dy);
    }

    function alignSelection(mode, skipProps) {
        const movable = state.selection.filter(n => !isPinned(n));
        if (!movable.length) return;
        let l = Infinity, t = Infinity, r = -Infinity, bt = -Infinity;
        movable.forEach(n => {
            const q = n.getBoundingClientRect();
            l = Math.min(l, q.left); t = Math.min(t, q.top);
            r = Math.max(r, q.right); bt = Math.max(bt, q.bottom);
        });
        const b = { left: l, top: t, right: r, bottom: bt, cx: (l + r) / 2, cy: (t + bt) / 2 };
        if (movable.length < 2 && mode !== 'canvas-h' && mode !== 'canvas-v') return;
        pushHistory();
        movable.forEach(n => {
            const r = n.getBoundingClientRect();
            let dx = 0, dy = 0;
            if (mode === 'left') dx = b.left - r.left;
            else if (mode === 'hcenter') dx = b.cx - (r.left + r.width / 2);
            else if (mode === 'right') dx = b.right - r.right;
            else if (mode === 'top') dy = b.top - r.top;
            else if (mode === 'vcenter') dy = b.cy - (r.top + r.height / 2);
            else if (mode === 'bottom') dy = b.bottom - r.bottom;
            else if (mode === 'canvas-h') dx = w().innerWidth / 2 - b.cx;
            else if (mode === 'canvas-v') dy = w().innerHeight / 2 - b.cy;
            if (dx || dy) nudge(n, dx, dy);
        });
        if (skipProps) { updateOverlay(); syncAfterEdit(); } else refresh();
    }

    function sortedSelection(axis, movableOnly) {
        return state.selection.filter(n => !movableOnly || !isPinned(n)).slice().sort((a, b) => {
            const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
            return axis === 'h' ? ra.left - rb.left : ra.top - rb.top;
        });
    }

    function distributionBounds(items) {
        let l = Infinity, t = Infinity, r = -Infinity, b = -Infinity;
        items.forEach(n => {
            const q = n.getBoundingClientRect();
            l = Math.min(l, q.left); t = Math.min(t, q.top);
            r = Math.max(r, q.right); b = Math.max(b, q.bottom);
        });
        return { left: l, top: t, right: r, bottom: b, width: r - l, height: b - t };
    }

    function distributeSelection(axis, skipProps) {
        const items = sortedSelection(axis, true);
        if (items.length < 3) return;
        pushHistory();
        const b = distributionBounds(items);
        const total = items.reduce((s, n) => {
            const r = n.getBoundingClientRect();
            return s + (axis === 'h' ? r.width : r.height);
        }, 0);
        const span = axis === 'h' ? b.width : b.height;
        const gap = (span - total) / (items.length - 1);
        let cursor = axis === 'h' ? b.left : b.top;
        items.forEach(n => {
            const r = n.getBoundingClientRect();
            nudge(n, axis === 'h' ? cursor - r.left : 0, axis === 'v' ? cursor - r.top : 0);
            cursor += (axis === 'h' ? r.width : r.height) + gap;
        });
        if (skipProps) { updateOverlay(); syncAfterEdit(); } else refresh();
    }

    function setSpacing(axis, value, skipProps) {
        const items = sortedSelection(axis, true);
        if (items.length < 2) return;
        pushHistory();
        for (let i = 1; i < items.length; i++) {
            const prev = items[i - 1].getBoundingClientRect();
            const cur = items[i].getBoundingClientRect();
            const target = axis === 'h' ? prev.right + value : prev.bottom + value;
            nudge(items[i], axis === 'h' ? target - cur.left : 0, axis === 'v' ? target - cur.top : 0);
        }
        if (skipProps) { updateOverlay(); syncAfterEdit(); } else refresh();
    }

    function batchStyle(prop, value, unit, skipProps) {
        if (!state.selection.length) return;
        pushHistory();
        state.selection.forEach(n => n.style.setProperty(prop, value + (unit || '')));
        if (skipProps) { updateOverlay(); syncAfterEdit(); } else refresh();
    }

    function setUniformSize(kind, value, skipProps) {
        if (!state.selection.length || !value || value <= 0) return;
        pushHistory();
        state.selection.forEach(n => {
            const r = n.getBoundingClientRect();
            const ud = Geo.toUserDelta(n, r.width, r.height);
            Geo.setSize(n, kind === 'w' ? value : ud.dx, kind === 'h' ? value : ud.dy);
        });
        if (skipProps) { updateOverlay(); syncAfterEdit(); } else refresh();
    }

    function copySelection() {
        state.clipboard = state.selection.filter(n => n.parentNode).map(n => {
            const c = n.cloneNode(true);
            c.removeAttribute('data-viz-selected'); c.removeAttribute('data-viz-pinned'); c.removeAttribute('data-viz-hidden');
            return { node: c, parent: n.parentNode };
        });
        if (state.clipboard.length) toast('已复制 ' + state.clipboard.length + ' 个元素');
    }

    function pasteClipboard() {
        if (!state.clipboard.length) return;
        pushHistory();
        const copies = state.clipboard.map(item => {
            const n = item.node.cloneNode(true);
            if (item.parent && item.parent.isConnected) item.parent.appendChild(n);
            else d().body.appendChild(n);
            return n;
        });
        copies.forEach(n => { if (n.isConnected) nudge(n, 12, 12); });
        setSelection(copies);
        toast('已粘贴 ' + copies.length + ' 个元素');
    }

    function duplicateSelection() {
        if (!state.selection.length) return;
        pushHistory();
        const copies = state.selection.filter(n => n.parentNode).map(n => {
            const c = n.cloneNode(true);
            c.removeAttribute('data-viz-selected');
            c.removeAttribute('data-viz-pinned');
            n.parentNode.insertBefore(c, n.nextSibling);
            return c;
        });
        if (copies.length) { setSelection(copies); toast('已复制 ' + copies.length + ' 个元素'); }
    }

    function reorderSelection(dir) {
        if (!state.selection.length) return;
        pushHistory();
        state.selection.forEach(n => {
            const p = n.parentNode;
            if (!p) return;
            if (dir === 'front') p.appendChild(n);
            else if (dir === 'back') p.insertBefore(n, p.firstChild);
            else if (dir === 'forward' && n.nextSibling) p.insertBefore(n, n.nextSibling.nextSibling);
            else if (dir === 'backward' && n.previousSibling) p.insertBefore(n, n.previousSibling);
        });
        refresh();
    }

    function toggleHidden(nodes) {
        const list = nodes.filter(n => n && n.isConnected);
        if (!list.length) return;
        const target = !list.every(isHidden);
        pushHistory();
        list.forEach(n => {
            if (target) n.setAttribute('data-viz-hidden', '1');
            else n.removeAttribute('data-viz-hidden');
        });
        refresh();
    }

    function selectSameType() {
        if (!state.selected) return;
        const kind = Geo.kind(state.selected);
        const tag = state.selected.tagName.toLowerCase();
        const same = selectableNodes().filter(n => Geo.kind(n) === kind && n.tagName.toLowerCase() === tag);
        if (same.length) { setSelection(same); toast('已选中 ' + same.length + ' 个同类元素'); }
    }

    function deleteSelection() {
        if (!state.selection.length) return;
        pushHistory();
        state.selection.forEach(n => {
            n.removeAttribute('data-viz-selected');
            if (n.parentNode) n.parentNode.removeChild(n);
        });
        clearSelection();
        syncAfterEdit();
    }

    /* ---------- 图层 ---------- */

    function renderLayers() {
        const doc = d();
        if (!doc) return;
        const nodes = selectableNodes(true).slice(0, 250);
        el.layerList.innerHTML = nodes.map((n, i) => {
            const tag = n.tagName.toLowerCase();
            const sel = state.selection.includes(n) ? ' selected' : '';
            const pin = isPinned(n) ? ' on' : '';
            const pcl = isPinned(n) ? ' pinned' : '';
            const hid = isHidden(n) ? ' hidden-el' : '';
            const eye = isHidden(n) ? 'i-eye-off' : 'i-eye';
            return '<div class="layer-item' + sel + pcl + hid + '" data-idx="' + i + '"><span class="tag">' + escapeHtml(tag) + '</span><span class="name">' + escapeHtml(labelOf(n)) + '</span><button class="eye" data-eye="' + i + '" title="' + (isHidden(n) ? '显示' : '隐藏') + '" aria-label="' + (isHidden(n) ? '显示' : '隐藏') + '">' + icon(eye) + '</button><button class="pin' + pin + '" data-pin="' + i + '" title="' + (isPinned(n) ? '解除固定' : '固定（排除框选）') + '" aria-label="' + (isPinned(n) ? '解除固定' : '固定') + '">' + icon('i-pin') + '</button></div>';
        }).join('') || '<div class="prop-empty">暂无元素</div>';
        el.layerList._nodes = nodes;
    }

    el.layerList.addEventListener('click', e => {
        const eyeBtn = e.target.closest('.eye');
        if (eyeBtn) {
            const node = el.layerList._nodes[Number(eyeBtn.dataset.eye)];
            if (node) toggleHidden([node]);
            return;
        }
        const pinBtn = e.target.closest('.pin');
        if (pinBtn) {
            const node = el.layerList._nodes[Number(pinBtn.dataset.pin)];
            if (node) togglePin([node]);
            return;
        }
        const item = e.target.closest('.layer-item');
        if (!item) return;
        const node = el.layerList._nodes[Number(item.dataset.idx)];
        if (!node) return;
        if (e.ctrlKey || e.metaKey || e.shiftKey) toggleInSelection(node, true);
        else setSelection([node], true);
    });

    /* ---------- 属性面板 ---------- */

    function zoomRootOf(node) {
        const doc = d();
        if (!doc || !node) return null;
        let cur = node;
        while (cur && cur.parentNode && cur.parentNode !== doc.body) cur = cur.parentNode;
        return cur && cur.parentNode === doc.body ? cur : null;
    }

    function rectInDoc(node) {
        const r = node.getBoundingClientRect();
        const vw = w();
        const z = state.zoom;
        const root = zoomRootOf(node);
        const rr = root ? root.getBoundingClientRect() : { left: 0, top: 0 };
        return {
            x: (r.left - rr.left) / z + rr.left + (vw.scrollX || 0),
            y: (r.top - rr.top) / z + rr.top + (vw.scrollY || 0),
            w: r.width / z, h: r.height / z
        };
    }

    function numField(label, key, value, step = 1, placeholder) {
        return '<label class="fld"><span>' + label + '</span><input type="number" step="' + step + '" data-key="' + key + '" value="' + (value === '' ? '' : round(value)) + '"' + (placeholder ? ' placeholder="' + placeholder + '"' : '') + '></label>';
    }

    function sliderField(label, key, value, min, max, step, unit, placeholder) {
        const mixed = value === '';
        const v = mixed ? min : round(value);
        return '<div class="fld"><span>' + label + (mixed ? ' <em class="mixed">混合</em>' : '') + '</span><div class="combo"><input type="range" data-key="' + key + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + v + '"' + (mixed ? ' data-mixed="1"' : '') + '><input type="number" data-key="' + key + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + (mixed ? '' : v) + '"' + (placeholder ? ' placeholder="' + placeholder + '"' : '') + '><span class="unit">' + unit + '</span></div></div>';
    }

    function colorField(label, key, value, placeholder) {
        const hex = /^#[0-9a-f]{6}$/i.test(value) ? value : '#ffffff';
        return '<label class="fld"><span>' + label + '</span><div class="combo"><input type="color" data-key="' + key + '" value="' + hex + '"><input type="text" data-key="' + key + '" value="' + escapeHtml(value) + '" placeholder="' + (placeholder || '混合') + '"></div></label>';
    }

    function selectField(label, key, value, options) {
        return '<label class="fld"><span>' + label + '</span><select data-key="' + key + '">' + options.map(o => '<option value="' + o[0] + '"' + (String(value) === o[0] ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select></label>';
    }

    function common(prop, fromComputed = true) {
        const vals = state.selection.map(n => fromComputed ? w().getComputedStyle(n).getPropertyValue(prop).trim() : (n.style.getPropertyValue(prop) || '').trim());
        if (!vals.length) return '';
        return vals.every(v => v === vals[0]) ? vals[0] : '';
    }

    function attrCommon(attr) {
        const vals = state.selection.map(n => n.getAttribute(attr) || '');
        return vals.length && vals.every(v => v === vals[0]) ? vals[0] : '';
    }

    function renderProps() {
        const list = state.selection.filter(n => n.isConnected);
        if (!list.length) {
            el.propEditor.innerHTML = '<div class="prop-empty"><svg class="empty-mark"><use href="#i-cursor"></use></svg><div>点选画布中的元素即可在这里编辑</div><div style="margin-top:4px;color:var(--text-3)">Ctrl / Shift 多选 · 空白处拖拽框选</div></div>';
            return;
        }

        const multi = list.length > 1;
        const node = list[list.length - 1];
        const r = rectInDoc(node);
        const kinds = list.map(Geo.kind);
        const has = k => kinds.some(kind => kind === k || (k === 'line' && ['svgLine', 'svgPath', 'svgPoints'].includes(kind)));
        const hasLine = has('line');
        const hasText = kinds.some(k => ['svgText', 'html'].includes(k));
        const hasSvgShape = kinds.some(k => k.startsWith('svg'));
        const hasHtml = kinds.includes('html');
        const hasBox = kinds.some(k => ['html', 'svgBox', 'svgCircle', 'svgEllipse'].includes(k));
        const html = [];

        html.push('<div class="sec"><div class="sec-t">' + (multi ? '已选 ' + list.length + ' 个元素' : '当前元素') + '</div><div class="el-tag">' + (multi ? escapeHtml(list.slice(0, 3).map(labelOf).join(' / ') + (list.length > 3 ? ' …' : '')) : escapeHtml(labelOf(node))) + '</div></div>');

        if (multi) {
            html.push('<div class="sec"><div class="sec-t">对齐与分布</div><div class="align-grid">' +
                '<button class="mini" data-align="left">左对齐</button><button class="mini" data-align="hcenter">水平居中</button><button class="mini" data-align="right">右对齐</button>' +
                '<button class="mini" data-align="top">顶对齐</button><button class="mini" data-align="vcenter">垂直居中</button><button class="mini" data-align="bottom">底对齐</button>' +
                '<button class="mini" data-align="canvas-h">画布水平居中</button><button class="mini" data-align="canvas-v">画布垂直居中</button>' +
                '</div><div class="align-grid" style="margin-top:6px">' +
                '<button class="mini" data-dist="h" ' + (list.length < 3 ? 'disabled' : '') + '>水平等距</button><button class="mini" data-dist="v" ' + (list.length < 3 ? 'disabled' : '') + '>垂直等距</button>' +
                '</div><div class="grid2" style="margin-top:8px">' +
                numField('水平间距', 'spacing-h', '', 1, '留空') + numField('垂直间距', 'spacing-v', '', 1, '留空') +
                '</div></div>');
        }

        if (!multi) {
            html.push('<div class="sec"><div class="sec-t">位置与尺寸</div><div class="grid2">' +
                numField('X', 'pos-x', r.x) + numField('Y', 'pos-y', r.y) +
                (hasBox ? numField('宽', 'size-w', r.w) + numField('高', 'size-h', r.h) : '') +
                '</div></div>');
        } else {
            html.push('<div class="sec"><div class="sec-t">统一尺寸</div><div class="grid2">' +
                numField('统一宽度', 'uniform-w', '', 1, '留空不变') + numField('统一高度', 'uniform-h', '', 1, '留空不变') +
                '</div></div>');
        }

        // 线条 / 箭头专属属性
        if (hasLine) {
            const dash = attrCommon('stroke-dasharray');
            const mStart = markerKey(attrCommon('marker-start'));
            const mEnd = markerKey(attrCommon('marker-end'));
            const arrowOpts = [['', '无']].concat(Object.keys(ARROW_DEFS).map(k => [k, ARROW_NAMES[k]]));
            const dashOpts = Object.keys(DASH_STYLES).map(k => [k, DASH_STYLES[k]]);
            html.push('<div class="sec"><div class="sec-t">线条与箭头' + (multi ? '（批量）' : '') + '</div>' +
                selectField('线型', 'attr:stroke-dasharray', dash, dashOpts) +
                selectField('起点箭头', 'marker:start', mStart, arrowOpts) +
                selectField('终点箭头', 'marker:end', mEnd, arrowOpts) +
                colorField('线条颜色', 'css:stroke', rgbToHex(common('stroke')), '混合') +
                sliderField('线条粗细', 'css:stroke-width', common('stroke-width') === '' ? '' : parseFloat(common('stroke-width')), 0.5, 12, 0.5, 'px', '混合') +
                sliderField('透明度', 'css:opacity', common('opacity') === '' ? '' : parseFloat(common('opacity')), 0, 1, 0.05, '', '混合') +
                '</div>');
        }

        // 文字属性（仅文本类元素）
        if (hasText) {
            const fontSize = common('font-size');
            const fontFamily = common('font-family');
            const fontWeight = common('font-weight');
            const lineHeight = common('line-height');
            const letterSpacing = common('letter-spacing');
            const color = common('color');
            const svgTextOnly = !hasHtml && kinds.every(k => k === 'svgText');
            html.push('<div class="sec"><div class="sec-t">文字' + (multi ? '（批量）' : '') + '</div>' +
                (multi ? '' : '<label class="fld"><span>内容</span><textarea class="fld-input" data-key="text">' + escapeHtml(node.textContent) + '</textarea></label><div style="height:7px"></div>') +
                sliderField('字号', 'css:font-size', fontSize === '' ? '' : parseFloat(fontSize), 6, 120, 1, 'px', '混合') +
                selectField('字体', 'css:font-family', fontFamily, [
                    ['', '混合/继承'], ['Microsoft YaHei', '微软雅黑'], ['PingFang SC', '苹方'], ['SimSun', '宋体'],
                    ['Arial', 'Arial'], ['Georgia', 'Georgia'], ['Times New Roman', 'Times New Roman'], ['monospace', '等宽字体'],
                ]) +
                selectField('字重', 'css:font-weight', fontWeight, [['', '混合'], ['400', '常规'], ['500', '中等'], ['600', '半粗'], ['700', '加粗'], ['900', '超粗']]) +
                sliderField('行高', 'css:line-height', lineHeight === '' || lineHeight === 'normal' ? '' : parseFloat(lineHeight), 0.8, 3, 0.05, '', '混合') +
                sliderField('字间距', 'css:letter-spacing', letterSpacing === '' || letterSpacing === 'normal' ? '' : parseFloat(letterSpacing), -4, 20, 0.5, 'px', '混合') +
                colorField(svgTextOnly ? '字体颜色（填充）' : '字体颜色', svgTextOnly ? 'css:fill' : 'css:color', rgbToHex(color), '混合') +
                '</div>');
        }

        // 外观（非线条元素）
        if (!hasLine && hasSvgShape) {
            html.push('<div class="sec"><div class="sec-t">外观' + (multi ? '（批量）' : '') + '</div>' +
                colorField('填充', 'css:fill', rgbToHex(common('fill')), '混合') +
                colorField('描边', 'css:stroke', rgbToHex(common('stroke')), '混合') +
                sliderField('描边宽度', 'css:stroke-width', common('stroke-width') === '' ? '' : parseFloat(common('stroke-width')), 0, 12, 0.5, 'px', '混合') +
                (hasBox ? sliderField('圆角', 'css:border-radius', common('border-radius') === '' ? '' : parseFloat(common('border-radius')), 0, 80, 1, 'px', '混合') : '') +
                sliderField('透明度', 'css:opacity', common('opacity') === '' ? '' : parseFloat(common('opacity')), 0, 1, 0.05, '', '混合') +
                '</div>');
        }
        if (hasHtml) {
            html.push('<div class="sec"><div class="sec-t">外观' + (multi ? '（批量）' : '') + '</div>' +
                colorField('文字颜色', 'css:color', rgbToHex(common('color')), '混合') +
                colorField('背景', 'css:background-color', rgbToHex(common('background-color')), '混合') +
                sliderField('圆角', 'css:border-radius', common('border-radius') === '' ? '' : parseFloat(common('border-radius')), 0, 80, 1, 'px', '混合') +
                sliderField('透明度', 'css:opacity', common('opacity') === '' ? '' : parseFloat(common('opacity')), 0, 1, 0.05, '', '混合') +
                sliderField('内边距', 'css:padding', common('padding-top') === '' ? '' : parseFloat(common('padding-top')), 0, 80, 1, 'px', '混合') +
                sliderField('外边距', 'css:margin', common('margin-top') === '' ? '' : parseFloat(common('margin-top')), 0, 80, 1, 'px', '混合') +
                '</div>');
        }

        const allPinned = list.every(isPinned);
        const allHidden = list.every(isHidden);
        html.push('<div class="sec"><div class="sec-t">操作</div><div class="row">' +
            '<button class="mini' + (allPinned ? ' active' : '') + '" data-act="pin">' + (allPinned ? '解除固定' : '固定所选') + '</button>' +
            '<button class="mini' + (allHidden ? ' active' : '') + '" data-act="hide">' + (allHidden ? '显示' : '隐藏') + '</button>' +
            '<button class="mini" data-act="sametype">选中同类</button>' +
            '<button class="mini" data-act="duplicate">复制</button>' +
            '<button class="mini" data-act="front">置于顶层</button><button class="mini" data-act="back">置于底层</button>' +
            '<button class="mini" data-act="forward">上移一层</button><button class="mini" data-act="backward">下移一层</button>' +
            '<button class="mini danger" data-act="del">删除</button></div><div class="ops-hint">固定后的元素不参与框选、全选与拖动，仍可单独点选编辑</div></div>');

        el.propEditor.innerHTML = html.join('');
    }

    function rgbToHex(c) {
        if (!c || c === 'rgba(0, 0, 0, 0)' || c === 'transparent' || c === 'none') return '#ffffff';
        const m = c.match(/\d+/g);
        if (!m) return '#000000';
        return '#' + m.slice(0, 3).map(v => Number(v).toString(16).padStart(2, '0')).join('');
    }

    function applyProp(e) {
        const t = e.target;
        const key = t.dataset.key;
        const list = state.selection.filter(n => n.isConnected);
        if (!key || !list.length) return;
        const v = t.value;

        if (key === 'pos-x' || key === 'pos-y') {
            const node = list[list.length - 1];
            const rr = rectInDoc(node);
            const z = state.zoom;
            const ud = Geo.toUserDelta(node, key === 'pos-x' ? (Number(v) - rr.x) * z : 0, key === 'pos-y' ? (Number(v) - rr.y) * z : 0);
            pushHistory();
            nudge(node, ud.dx, ud.dy);
        } else if (key === 'size-w' || key === 'size-h') {
            const node = list[list.length - 1];
            const cur = node.getBoundingClientRect();
            const z = state.zoom;
            const dw = key === 'size-w' ? (Number(v) - cur.width / z) * z : 0;
            const dh = key === 'size-h' ? (Number(v) - cur.height / z) * z : 0;
            const ud = Geo.toUserDelta(node, dw, dh);
            pushHistory();
            Geo.resizeTo(node, Geo.snapshot(node), key === 'size-w' ? 'e' : 's', ud.dx, ud.dy);
        } else if (key === 'uniform-w' || key === 'uniform-h') {
            setUniformSize(key === 'uniform-w' ? 'w' : 'h', Number(v), true);
        } else if (key === 'spacing-h' || key === 'spacing-v') {
            setSpacing(key === 'spacing-h' ? 'h' : 'v', Number(v) * state.zoom, true);
        } else if (key === 'text') {
            pushHistory();
            list[list.length - 1].textContent = v;
        } else if (key.startsWith('css:')) {
            const prop = key.slice(4);
            const unit = ['font-size', 'letter-spacing', 'border-radius', 'padding', 'margin', 'stroke-width'].includes(prop) ? 'px' : '';
            batchStyle(prop, v, unit, true);
        } else if (key.startsWith('marker:')) {
            pushHistory();
            ensureArrowDefs(d(), rgbToHex(common('stroke')));
            const attr = key === 'marker:start' ? 'marker-start' : 'marker-end';
            list.forEach(n => { if (v) n.setAttribute(attr, markerUrl(v)); else n.removeAttribute(attr); });
        } else if (key.startsWith('attr:')) {
            pushHistory();
            list.forEach(n => { if (v) n.setAttribute(key.slice(5), v); else n.removeAttribute(key.slice(5)); });
        }

        if (t.type === 'range') {
            const pair = $('input[type="number"][data-key="' + key + '"]', el.propEditor);
            if (pair) pair.value = v;
        } else if (t.type === 'number' && $('input[type="range"][data-key="' + key + '"]', el.propEditor)) {
            $('input[type="range"][data-key="' + key + '"]', el.propEditor).value = v;
        }
        updateOverlay();
        syncAfterEdit();
    }

    el.propEditor.addEventListener('input', applyProp);
    el.propEditor.addEventListener('change', applyProp);
    el.propEditor.addEventListener('focusin', e => { if (e.target.dataset.key) pushHistory(); });
    el.propEditor.addEventListener('pointerdown', e => { if (e.target.type === 'range') pushHistory(); });
    el.propEditor.addEventListener('click', e => {
        const align = e.target.dataset.align;
        if (align) { alignSelection(align); return; }
        const dist = e.target.dataset.dist;
        if (dist) { distributeSelection(dist); return; }
        const act = e.target.dataset.act;
        if (!act) return;
        if (act === 'del') deleteSelection();
        else if (act === 'pin') togglePin(state.selection);
        else if (act === 'hide') toggleHidden(state.selection);
        else if (act === 'sametype') selectSameType();
        else if (act === 'duplicate') duplicateSelection();
        else reorderSelection(act);
    });

    /* ---------- 导出 ---------- */

    function cleanDoc() {
        const doc = d();
        const clone = doc.cloneNode(true);
        const st = clone.getElementById('viz-editor-style');
        if (st) st.remove();
        const ov = clone.getElementById('viz-overlay');
        if (ov) ov.remove();
        const mq = clone.getElementById('viz-marquee');
        if (mq) mq.remove();
        const sg = clone.getElementById('viz-snap-guide');
        if (sg) sg.remove();
        clone.documentElement.classList.remove('viz-ready');
        $$('[data-viz-selected]', clone).forEach(n => n.removeAttribute('data-viz-selected'));
        $$('[data-viz-pinned]', clone).forEach(n => n.removeAttribute('data-viz-pinned'));
        $$('[data-viz-hidden]', clone).forEach(n => n.removeAttribute('data-viz-hidden'));
        return clone;
    }

    function getCode() {
        const doc = d();
        if (!doc) return '';
        if (state.svgOnly) {
            const svg = $('svg', cleanDoc().body);
            return svg ? svg.outerHTML : '';
        }
        const clone = cleanDoc();
        if (state.fullDoc) return '<!DOCTYPE html>\n' + clone.documentElement.outerHTML;
        return clone.body.innerHTML;
    }

    async function copyText(text, btn) {
        try {
            await navigator.clipboard.writeText(text);
            const label = $('.btn-label', btn);
            const old = label ? label.textContent : null;
            if (label) label.textContent = '已复制';
            else toast('已复制');
            setTimeout(() => { if (label) label.textContent = old; }, 1500);
        } catch (err) { toast('复制失败，请检查浏览器剪贴板权限'); }
    }

    async function renderPNG(scale = 2) {
        const doc = d();
        const clone = cleanDoc();
        let svgStr, width, height;
        if (state.svgOnly) {
            const svg = $('svg', clone.body);
            if (!svg) throw new Error('未找到 SVG');
            if (!svg.getAttribute('width')) svg.setAttribute('width', (svg.viewBox.baseVal.width || 900));
            if (!svg.getAttribute('height')) svg.setAttribute('height', (svg.viewBox.baseVal.height || 560));
            width = Number(svg.getAttribute('width')) || 900;
            height = Number(svg.getAttribute('height')) || 560;
            svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
            svgStr = new XMLSerializer().serializeToString(svg);
        } else {
            if (!window.html2canvas) throw new Error('HTML 转图片组件未加载');
            const ov = doc.getElementById('viz-overlay');
            const marked = Array.from(doc.querySelectorAll('[data-viz-selected]'));
            const pinned = Array.from(doc.querySelectorAll('[data-viz-pinned]'));
            const mq = doc.getElementById('viz-marquee');
            if (ov) ov.style.display = 'none';
            if (mq) mq.style.display = 'none';
            doc.documentElement.classList.remove('viz-ready');
            marked.forEach(n => n.removeAttribute('data-viz-selected'));
            pinned.forEach(n => n.removeAttribute('data-viz-pinned'));
            try {
                const canvas = await html2canvas(doc.body, {
                    backgroundColor: '#ffffff', scale, useCORS: true, logging: false,
                    width: doc.body.scrollWidth, height: doc.body.scrollHeight,
                });
                return await new Promise(res => canvas.toBlob(res, 'image/png'));
            } finally {
                if (ov) ov.style.display = '';
                if (mq) mq.style.display = '';
                doc.documentElement.classList.add('viz-ready');
                marked.forEach(n => n.setAttribute('data-viz-selected', '1'));
                pinned.forEach(n => n.setAttribute('data-viz-pinned', '1'));
                updateOverlay();
            }
        }
        const url = URL.createObjectURL(new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' }));
        try {
            const img = new Image();
            await new Promise((res, rej) => { img.onload = res; img.onerror = () => rej(new Error('渲染失败')); img.src = url; });
            const canvas = document.createElement('canvas');
            canvas.width = Math.round(width * scale);
            canvas.height = Math.round(height * scale);
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = '#fff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            return await new Promise(res => canvas.toBlob(res, 'image/png'));
        } finally { URL.revokeObjectURL(url); }
    }

    function download(blob, name) {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    }

    $('#btn-copy-code').addEventListener('click', e => copyText(getCode(), e.currentTarget));
    $('#btn-download-html').addEventListener('click', () => {
        download(new Blob([getCode()], { type: 'text/html;charset=utf-8' }), state.svgOnly ? 'edited.svg' : 'edited.html');
    });
    $('#btn-download-png').addEventListener('click', async () => {
        try { download(await renderPNG(2), 'edited.png'); toast('PNG 已下载'); }
        catch (err) { toast('PNG 导出失败：' + err.message); }
    });
    $('#btn-copy-image').addEventListener('click', async () => {
        try {
            if (!navigator.clipboard || !window.ClipboardItem) throw new Error('当前浏览器不支持复制图片');
            const blob = await renderPNG(2);
            await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
            toast('图片已复制到剪贴板');
        } catch (err) { toast(err.message || '复制图片失败'); }
    });
    $('#btn-sample').addEventListener('click', () => { el.source.value = SAMPLE; applySource(SAMPLE); toast('已载入示例'); });
    $('#btn-apply').addEventListener('click', () => { applySource(el.source.value); toast('已应用代码'); });

    /* ---------- 其他 UI ---------- */

    function switchTab(name) {
        el.tabs.forEach(t => t.classList.toggle('active', t.dataset.tab === name));
        el.panes.forEach(p => p.classList.toggle('active', p.id === 'pane-' + name));
    }
    el.tabs.forEach(t => t.addEventListener('click', () => switchTab(t.dataset.tab)));

    function setZoom(z) {
        state.zoom = Math.min(2, Math.max(0.5, Math.round(z * 100) / 100));
        el.zoomLabel.textContent = Math.round(state.zoom * 100) + '%';
        applyZoomToFrame();
    }
    $('#btn-zoom-in').addEventListener('click', () => setZoom(state.zoom + 0.1));
    $('#btn-zoom-out').addEventListener('click', () => setZoom(state.zoom - 0.1));

    $('#btn-undo').addEventListener('click', undo);
    $('#btn-redo').addEventListener('click', redo);

    function setHelp(open) {
        if (!el.helpPanel || !el.helpMask) return;
        el.helpPanel.hidden = !open;
        el.helpMask.hidden = !open;
    }
    $('#btn-help').addEventListener('click', () => setHelp(true));
    $('#btn-help-close').addEventListener('click', () => setHelp(false));
    el.helpMask.addEventListener('click', () => setHelp(false));
    $('#btn-empty-sample').addEventListener('click', () => { el.source.value = SAMPLE; applySource(SAMPLE); toast('已载入示例'); });

    function setMarqueeMode(on) {
        state.marqueeMode = on;
        el.marqueeModeBtn.classList.toggle('active', on);
        el.frame.style.cursor = on ? 'crosshair' : '';
    }
    el.marqueeModeBtn.addEventListener('click', () => setMarqueeMode(!state.marqueeMode));

    el.snapBtn.addEventListener('click', () => {
        state.snap = !state.snap;
        el.snapBtn.classList.toggle('active', state.snap);
        toast(state.snap ? '端点吸附已开启' : '端点吸附已关闭（自由拖动）');
    });

    el.resizer.addEventListener('mousedown', e => {
        e.preventDefault();
        const mv = ev => {
            const x = ev.clientX - el.sidebar.getBoundingClientRect().left;
            if (x > 260 && x < 620) el.sidebar.style.width = x + 'px';
        };
        const up = () => { document.removeEventListener('mousemove', mv); document.removeEventListener('mouseup', up); el.resizer.classList.remove('dragging'); };
        el.resizer.classList.add('dragging');
        document.addEventListener('mousemove', mv);
        document.addEventListener('mouseup', up);
    });

    /* ---------- 独立预览窗口：同源弹窗迁入 stage，可拖出浏览器 ---------- */

    function clampInt(v, min, max, fallback) {
        const n = Math.round(Number(v));
        if (!Number.isFinite(n)) return fallback;
        return Math.min(max, Math.max(min, n));
    }

    function loadPopupGeo() {
        try { return JSON.parse(localStorage.getItem(POPUP_GEO_KEY) || '{}') || {}; }
        catch (err) { return {}; }
    }

    function savePopupGeo() {
        const p = state.popup;
        if (!p || p.closed) return;
        try {
            const geo = {
                w: clampInt(p.outerWidth, 480, Math.max(480, screen.availWidth - 40), 960),
                h: clampInt(p.outerHeight, 360, Math.max(360, screen.availHeight - 40), 700),
                x: clampInt(p.screenX, 0, Math.max(0, screen.availWidth - 240), -1),
                y: clampInt(p.screenY, 0, Math.max(0, screen.availHeight - 120), -1),
            };
            localStorage.setItem(POPUP_GEO_KEY, JSON.stringify(geo));
        } catch (err) { /* 隐私模式下忽略 */ }
    }

    function dockStage() {
        if (state.popupMonitor) { clearInterval(state.popupMonitor); state.popupMonitor = null; }
        const home = state.stageHome;
        if (home && home.parent && el.stage.parentNode !== home.parent) {
            const next = home.next && home.next.parentNode === home.parent ? home.next : null;
            home.parent.insertBefore(el.stage, next);
        }
        state.popup = null;
        state.popupToast = null;
        state.stageHome = null;
        state.drag = null;
        state.marquee = null;
        if (el.stageDetached) el.stageDetached.hidden = true;
        if (el.popoutBtn) el.popoutBtn.classList.remove('active');
        updateOverlay();
    }

    function closePopupWindow() {
        if (state.popup && !state.popup.closed) state.popup.close();
        dockStage();
    }

    function openPopupWindow() {
        if (state.popup && !state.popup.closed) { state.popup.focus(); return true; }
        const geo = loadPopupGeo();
        const wPx = clampInt(geo.w || 960, 480, Math.max(480, screen.availWidth - 40), 960);
        const hPx = clampInt(geo.h || 700, 360, Math.max(360, screen.availHeight - 40), 700);
        let feats = 'popup=yes,resizable=yes,scrollbars=no,location=no,toolbar=no,menubar=no,status=no,width=' + wPx + ',height=' + hPx;
        const x = Number(geo.x), y = Number(geo.y);
        if (Number.isFinite(x) && x >= 0 && x <= screen.availWidth - 240) feats += ',left=' + Math.round(x);
        if (Number.isFinite(y) && y >= 0 && y <= screen.availHeight - 120) feats += ',top=' + Math.round(y);

        const popup = window.open('', 'vizfix-preview-popup', feats);
        if (!popup || popup.closed) {
            toast('独立窗口被浏览器拦截，请允许弹窗后重试');
            return false;
        }
        try {
            const cssUrl = new URL('style.css', location.href).href;
            popup.document.open();
            popup.document.write('<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8"><title>图正 VizFix · 独立预览窗口</title><link rel="stylesheet" href="' + cssUrl + '"><style>html,body{height:100%;}body{display:flex;flex-direction:column;overflow:hidden;}.stage{flex:1;min-height:0;}</style></head><body></body></html>');
            popup.document.close();

            const sprite = $('.svg-sprite');
            if (sprite) popup.document.body.appendChild(sprite.cloneNode(true));
            const pToast = popup.document.createElement('div');
            pToast.id = 'popup-toast';
            pToast.className = 'toast';
            pToast.setAttribute('role', 'status');
            popup.document.body.appendChild(pToast);

            state.stageHome = { parent: el.stage.parentNode, next: el.stage.nextSibling };
            state.popup = popup;
            state.popupToast = pToast;
            popup.document.body.appendChild(el.stage);
            if (el.stageDetached) el.stageDetached.hidden = false;
            el.popoutBtn.classList.add('active');

            popup.document.addEventListener('keydown', onKeyDown);
            popup.addEventListener('beforeunload', dockStage);
            popup.addEventListener('unload', dockStage);
            let geoSaveTimer = null;
            popup.addEventListener('resize', () => {
                clearTimeout(geoSaveTimer);
                geoSaveTimer = setTimeout(savePopupGeo, 200);
            });
            state.popupMonitor = setInterval(() => {
                if (!state.popup || state.popup.closed) dockStage();
            }, 500);
            setTimeout(() => { if (state.popup === popup) updateOverlay(); }, 0);
            return true;
        } catch (err) {
            dockStage();
            toast('无法打开独立窗口：' + (err.message || '浏览器限制'));
            return false;
        }
    }

    function togglePopupWindow() {
        if (state.popup && !state.popup.closed) closePopupWindow();
        else openPopupWindow();
    }

    el.popoutBtn.addEventListener('click', togglePopupWindow);
    if (el.dockBtn) el.dockBtn.addEventListener('click', closePopupWindow);
    window.addEventListener('beforeunload', () => {
        if (state.popup && !state.popup.closed) state.popup.close();
    });

    function onKeyDown(e) {
        if (e.__vizHandled) return;
        e.__vizHandled = true;
        const tag = (e.target.tagName || '').toLowerCase();
        if (['input', 'textarea', 'select'].includes(tag)) return;
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
            e.preventDefault();
            if (e.shiftKey) redo(); else undo();
            return;
        }
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); redo(); return; }
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c') { e.preventDefault(); copySelection(); return; }
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'v') { e.preventDefault(); pasteClipboard(); return; }
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') {
            e.preventDefault();
            setSelection(selectableNodes());
            return;
        }
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') {
            e.preventDefault();
            duplicateSelection();
            return;
        }
        if (e.key === 'Escape') {
            if (el.helpPanel && !el.helpPanel.hidden) setHelp(false);
            else if (state.marqueeMode) setMarqueeMode(false);
            else clearSelection();
            return;
        }
        if (e.key.toLowerCase() === 'p' && !e.ctrlKey && !e.metaKey) { togglePin(state.selection); return; }
        if ((e.key === 'Delete' || e.key === 'Backspace') && state.selection.length) {
            e.preventDefault();
            deleteSelection();
            return;
        }
        const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
        if (arrows[e.key] && state.selection.length) {
            e.preventDefault();
            const step = e.shiftKey ? 10 : 1;
            const [dx, dy] = arrows[e.key];
            const movable = state.selection.filter(n => !isPinned(n));
            if (!movable.length) return;
            pushHistory();
            movable.forEach(n => nudge(n, dx * step, dy * step));
            updateOverlay();
            syncAfterEdit();
        }
    }
    document.addEventListener('keydown', onKeyDown);

    el.frame.addEventListener('load', () => { initFrame(); renderLayers(); renderProps(); updateHistoryButtons(); });

    const saved = loadSavedCode();
    if (saved) {
        el.source.value = saved;
        clearSelection();
        state.undo = []; state.redo = [];
        el.frame.srcdoc = wrapSource(saved);
        updateCanvasEmpty();
    } else {
        applySource(SAMPLE);
    }
})();
