(() => {
  const gridEl = document.getElementById('grid');
  const statusEl = document.getElementById('status');

  let N = 9;
  let boxR = 3;
  let boxC = 3;
  let cells = [];

  const sym = {
    toSymbol(v) {
      if (v <= 0) return '';
      if (v <= 9) return String(v);
      return String.fromCharCode(55 + v);
    },
    toValue(ch) {
      if (!ch) return 0;
      const u = ch.toUpperCase();
      if (/^[1-9]$/.test(u)) return parseInt(u, 10);
      if (/^[A-Z]$/.test(u)) return u.charCodeAt(0) - 55;
      return 0;
    },
    allowedPattern() {
      if (N <= 9) return /^[1-9]$/i;
      const letters = Math.max(0, Math.min(26, N - 9));
      const end = String.fromCharCode(64 + letters);
      return new RegExp(`^[1-9A-${end}]$`, 'i');
    },
    list() {
      const arr = [];
      for (let v = 1; v <= N; v++) arr.push(this.toSymbol(v));
      return arr.join('');
    }
  };

  function chooseBoxDims(n) {
    let best = [1, n];
    for (let r = 1; r * r <= n; r++) {
      if (n % r === 0) {
        const c = n / r;
        if (Math.abs(c - r) < Math.abs(best[1] - best[0])) best = [r, c];
      }
    }
    return best;
  }

  function setSize(n, br, bc) {
    N = n;
    if (!br || !bc) {
      [boxR, boxC] = chooseBoxDims(N);
    } else {
      boxR = br; boxC = bc;
    }
    buildGrid();
  }

  function buildGrid() {
    gridEl.innerHTML = '';
    gridEl.style.setProperty('--n', String(N));
    cells = Array.from({ length: N }, () => Array(N));
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        const inp = document.createElement('input');
        inp.type = 'text';
        inp.inputMode = 'text';
        inp.maxLength = 1;
        inp.className = 'cell';
        inp.dataset.r = String(r);
        inp.dataset.c = String(c);

        if (r % boxR === 0) inp.classList.add('thick-top');
        if (c % boxC === 0) inp.classList.add('thick-left');
        if (r === N - 1) inp.classList.add('thick-bottom');
        if (c === N - 1) inp.classList.add('thick-right');

        inp.addEventListener('beforeinput', (e) => {
          if (e.inputType === 'insertText') {
            const ch = e.data;
            if (!sym.allowedPattern().test(ch)) { e.preventDefault(); return; }
            if (!inp.readOnly) {
              inp.value = ch.toUpperCase();
              inp.classList.add('entered');
              inp.classList.remove('solved');
              e.preventDefault();
              validateLive();
            }
          }
        });

        inp.addEventListener('input', () => {
          if (!sym.allowedPattern().test(inp.value)) inp.value = '';
          if (!inp.readOnly) {
            if (inp.value) inp.classList.add('entered');
            else inp.classList.remove('entered');
            inp.classList.remove('solved');
          }
          validateLive();
        });

        inp.addEventListener('keydown', (e) => handleKeyNav(e, r, c));
        cells[r][c] = inp;
        gridEl.appendChild(inp);
      }
    }
    adjustCellSize();
  }

  function handleKeyNav(e, r, c) {
    const key = e.key;
    const move = (nr, nc) => {
      nr = (nr + N) % N;
      nc = (nc + N) % N;
      cells[nr][nc].focus();
    };
    if (key === 'ArrowUp') { e.preventDefault(); move(r - 1, c); }
    else if (key === 'ArrowDown') { e.preventDefault(); move(r + 1, c); }
    else if (key === 'ArrowLeft') { e.preventDefault(); move(r, c - 1); }
    else if (key === 'ArrowRight') { e.preventDefault(); move(r, c + 1); }
    else if (key === 'Backspace' || key === 'Delete' || key === '0') { cells[r][c].value = ''; }
  }

  function getGrid() {
    const g = Array.from({ length: N }, () => Array(N).fill(0));
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        const v = cells[r][c].value.trim();
        g[r][c] = v ? sym.toValue(v) : 0;
      }
    }
    return g;
  }

  function setGrid(g, fixedMask = null) {
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        cells[r][c].value = g[r][c] ? sym.toSymbol(g[r][c]) : '';
        const el = cells[r][c];
        el.classList.remove('entered', 'solved', 'given');
        if (fixedMask) {
          const isGiven = !!fixedMask[r][c];
          el.readOnly = isGiven;
          if (g[r][c] && isGiven) el.classList.add('given');
        } else {
          el.readOnly = false;
        }
      }
    }
  }

  function clearStatus() {
    statusEl.textContent = '';
    statusEl.className = 'status';
  }

  function setStatus(msg, ok = false) {
    statusEl.textContent = msg;
    statusEl.className = 'status ' + (ok ? 'ok' : 'err');
  }

  function clearHighlights() {
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) cells[r][c].classList.remove('error');
  }

  function highlightCells(list) {
    list.forEach(([r, c]) => {
      if (r >= 0 && r < N && c >= 0 && c < N) cells[r][c].classList.add('error');
    });
  }

  function validateLive() {
    clearHighlights();
    const g = getGrid();
    const res = hasContradiction(g);
    if (res.msg) {
      setStatus(res.msg, false);
      highlightCells(res.cells);
    } else {
      clearStatus();
    }
  }

  function isValid(g, r, c, val) {
    for (let i = 0; i < N; i++) {
      if (g[r][i] === val) return false;
      if (g[i][c] === val) return false;
    }
    const br = Math.floor(r / boxR) * boxR, bc = Math.floor(c / boxC) * boxC;
    for (let i = 0; i < boxR; i++) {
      for (let j = 0; j < boxC; j++) {
        if (g[br + i][bc + j] === val) return false;
      }
    }
    return true;
  }

  function boxIndex(r, c) {
    const perRow = Math.floor(N / boxC);
    return Math.floor(r / boxR) * perRow + Math.floor(c / boxC);
  }

  function popcount(x) {
    let c = 0;
    while (x) { x &= x - 1; c++; }
    return c;
  }

  function findEmpty(g) {
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        if (g[r][c] === 0) return [r, c];
      }
    }
    return null;
  }

  function solveSudoku(g) {
    const allMask = (N >= 31) ? 0x7fffffff : ((1 << N) - 1);
    const rows = new Array(N).fill(0);
    const cols = new Array(N).fill(0);
    const boxes = new Array(Math.floor(N / boxR) * Math.floor(N / boxC)).fill(0);
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        const v = g[r][c];
        if (v) {
          const b = boxIndex(r, c);
          const bit = 1 << (v - 1);
          rows[r] |= bit; cols[c] |= bit; boxes[b] |= bit;
        }
      }
    }

    function chooseCell() {
      let best = null;
      let bestCount = 1e9;
      for (let r = 0; r < N; r++) {
        for (let c = 0; c < N; c++) {
          if (g[r][c] !== 0) continue;
          const b = boxIndex(r, c);
          const used = rows[r] | cols[c] | boxes[b];
          const cand = allMask & ~used;
          const cnt = popcount(cand);
          if (cnt === 0) return { r, c, cand, cnt };
          if (cnt < bestCount) { best = { r, c, cand, cnt }; bestCount = cnt; if (cnt === 1) return best; }
        }
      }
      return best;
    }

    function dfs() {
      let pick = chooseCell();
      if (!pick) return true;
      if (pick.cnt === 0) return false;
      const { r, c } = pick;
      const b = boxIndex(r, c);
      let cand = pick.cand;
      while (cand) {
        const bit = cand & -cand;
        cand -= bit;
        const v = Math.log2(bit) + 1;
        g[r][c] = v;
        rows[r] |= bit; cols[c] |= bit; boxes[b] |= bit;
        if (dfs()) return true;
        rows[r] &= ~bit; cols[c] &= ~bit; boxes[b] &= ~bit;
        g[r][c] = 0;
      }
      return false;
    }

    return dfs();
  }

  function hasContradiction(g) {
    for (let r = 0; r < N; r++) {
      const first = new Map();
      for (let c = 0; c < N; c++) {
        const v = g[r][c];
        if (!v) continue;
        if (first.has(v)) {
          const cells = [];
          for (let cc = 0; cc < N; cc++) if (g[r][cc] === v) cells.push([r, cc]);
          return { msg: `There's a duplicate ${sym.toSymbol(v)} in Row ${r + 1}. Please adjust one of the highlighted cells.`, cells };
        }
        first.set(v, c);
      }
    }
    for (let c = 0; c < N; c++) {
      const first = new Map();
      for (let r = 0; r < N; r++) {
        const v = g[r][c];
        if (!v) continue;
        if (first.has(v)) {
          const cells = [];
          for (let rr = 0; rr < N; rr++) if (g[rr][c] === v) cells.push([rr, c]);
          return { msg: `There's a duplicate ${sym.toSymbol(v)} in Column ${c + 1}. Please adjust one of the highlighted cells.`, cells };
        }
        first.set(v, r);
      }
    }
    for (let br = 0; br < N; br += boxR) {
      for (let bc = 0; bc < N; bc += boxC) {
        const first = new Map();
        for (let i = 0; i < boxR; i++) {
          for (let j = 0; j < boxC; j++) {
            const r = br + i, c = bc + j;
            const v = g[r][c];
            if (!v) continue;
            if (first.has(v)) {
              const cells = [];
              for (let ii = 0; ii < boxR; ii++) {
                for (let jj = 0; jj < boxC; jj++) {
                  const rr = br + ii, cc = bc + jj;
                  if (g[rr][cc] === v) cells.push([rr, cc]);
                }
              }
              const boxRi = Math.floor(br / boxR) + 1, boxCi = Math.floor(bc / boxC) + 1;
              return { msg: `There's a duplicate ${sym.toSymbol(v)} in Box ${boxRi},${boxCi}. Please adjust one of the highlighted cells.`, cells };
            }
            first.set(v, [r, c]);
          }
        }
      }
    }
    return { msg: '', cells: [] };
  }

  document.getElementById('btn-solve').addEventListener('click', () => {
    clearStatus();
    const g = getGrid();
    const res = hasContradiction(g);
    if (res.msg) {
      setStatus(res.msg, false);
      highlightCells(res.cells);
      return;
    }
    const snapshot = g.map((row) => row.slice());
    const ok = solveSudoku(g);
    if (!ok) {
      setStatus('No solution found. Check inputs.', false);
      return;
    }
    const fixedMask = Array.from({ length: N }, (_, r) => Array.from({ length: N }, (_, c) => snapshot[r][c] !== 0));
    setGrid(g, fixedMask);
    clearHighlights();
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        if (snapshot[r][c] === 0) {
          const el = cells[r][c];
          el.classList.remove('entered');
          el.classList.add('solved');
        }
      }
    }
    setStatus('Solved!', true);
  });

  document.getElementById('btn-clear').addEventListener('click', () => {
    clearStatus();
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const el = cells[r][c];
      el.value = '';
      el.readOnly = false;
      el.classList.remove('entered', 'solved', 'given', 'error');
    }
    clearHighlights();
  });

  function importString(s) {
    const cleaned = s.replace(/[^0-9a-z]/gi, '').toUpperCase();
    const L = cleaned.length;
    const n = Math.round(Math.sqrt(L));
    if (n * n !== L) { setStatus(`Input length ${L} is not a perfect square.`, false); return; }
    if (n > 16) { setStatus('Max supported N for import is 16.', false); return; }
    setSize(n);
    const g = Array.from({ length: N }, (_, i) => cleaned.slice(i * N, (i + 1) * N).split('').map((ch) => sym.toValue(ch)));
    const res = hasContradiction(g);
    if (res.msg) { setStatus('Invalid import: ' + res.msg, false); return; }
    const fixedMask = Array.from({ length: N }, (_, r) => Array.from({ length: N }, (_, c) => g[r][c] !== 0));
    setGrid(g, fixedMask);
    clearHighlights();
    setStatus('Imported.', true);
  }

  gridEl.addEventListener('paste', (e) => {
    const txt = (e.clipboardData || window.clipboardData).getData('text');
    if (!txt) return;
    const digits = txt.replace(/[^0-9a-z]/gi, '');
    const L = digits.length;
    const n = Math.round(Math.sqrt(L));
    if (n * n === L && L > 0) {
      e.preventDefault();
      importString(digits);
    }
  });

  const nInput = document.getElementById('input-n');
  const brInput = document.getElementById('input-boxr');
  const bcInput = document.getElementById('input-boxc');
  const applyBtn = document.getElementById('btn-apply-size');
  if (nInput && brInput && bcInput && applyBtn) {
    applyBtn.addEventListener('click', () => {
      clearStatus();
      const n = parseInt(nInput.value, 10);
      const br = parseInt(brInput.value, 10);
      const bc = parseInt(bcInput.value, 10);
      if (!Number.isInteger(n) || !Number.isInteger(br) || !Number.isInteger(bc) || n <= 0 || br <= 0 || bc <= 0) {
        setStatus('Enter positive integers for N, Box Rows, Box Cols.', false);
        return;
      }
      if (br * bc !== n) {
        setStatus(`Box Rows × Box Cols must equal N (got ${br}×${bc} ≠ ${n}).`, false);
        return;
      }
      if (n > 16) {
        setStatus('Max supported N is 16.', false);
        return;
      }
      setSize(n, br, bc);
      validateLive();
      setStatus(`Grid set to ${n}×${n} with ${br}×${bc} boxes.`, true);
    });
  }

  const app = document.querySelector('.app');
  let targetRX = 0, targetRY = 0, targetTZ = 0;
  let rx = 0, ry = 0, tz = 0;
  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));

  function onPointerMove(e) {
    const rect = app.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = (e.clientX - cx) / rect.width;
    const dy = (e.clientY - cy) / rect.height;
    targetRY = clamp(dx * 14, -14, 14);
    targetRX = clamp(-dy * 12, -12, 12);
    targetTZ = 28;
  }

  function onPointerLeave() { targetRX = 0; targetRY = 0; targetTZ = 0; }

  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerleave', onPointerLeave);

  function raf() {
    rx += (targetRX - rx) * 0.08;
    ry += (targetRY - ry) * 0.08;
    tz += (targetTZ - tz) * 0.08;
    app.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg) translateZ(${tz}px)`;
    requestAnimationFrame(raf);
  }

  requestAnimationFrame(raf);
  setSize(N, boxR, boxC);
  validateLive();

  function adjustCellSize() {
    const styles = getComputedStyle(app);
    const pl = parseFloat(styles.paddingLeft) || 0;
    const pr = parseFloat(styles.paddingRight) || 0;
    const contentWidth = Math.max(0, app.clientWidth - pl - pr);
    const gcs = getComputedStyle(gridEl);
    const bl = parseFloat(gcs.borderLeftWidth) || 0;
    const brw = parseFloat(gcs.borderRightWidth) || 0;
    const safe = 24;
    const maxGrid = Math.max(0, contentWidth - bl - brw - safe);
    const cell = Math.floor(Math.min(48, Math.max(22, maxGrid / N)));
    gridEl.style.setProperty('--cell-size', `${cell}px`);
  }

  window.addEventListener('resize', adjustCellSize);
})();
