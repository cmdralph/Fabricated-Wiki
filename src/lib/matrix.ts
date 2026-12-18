// Turns the support matrix (the first table under "Support matrix") into a filterable grid:
// loader filter, row search, sticky header and first column, and colour per status.

const STATUS: [RegExp, string][] = [
  [/^✅/, 's-ok'], [/^◐/, 's-part'], [/^❌/, 's-no'], [/^(⚪|❔)/, 's-unk'],
];

export function enhanceMatrix(root: HTMLElement) {
  const heading = root.querySelector('#support-matrix');
  if (!heading) return;
  let el = heading.nextElementSibling;
  while (el && !el.classList.contains('table-wrap')) el = el.nextElementSibling;
  const wrap = el as HTMLElement | null;
  const table = wrap?.querySelector('table');
  if (!wrap || !table || wrap.classList.contains('matrix')) return;
  wrap.classList.add('matrix');

  const heads = [...table.querySelectorAll('thead th')].map((th) => th.textContent!.trim());
  const rows = [...table.querySelectorAll<HTMLTableRowElement>('tbody tr')];

  // Status colours, and the rows that only name a group ("Loading", "Fabric API", ...).
  for (const row of rows) {
    const cells = [...row.cells];
    if (cells.slice(1).every((c) => !c.textContent!.trim())) row.classList.add('group');
    for (const c of cells.slice(1)) {
      const t = c.textContent!.trim();
      const hit = STATUS.find(([re]) => re.test(t));
      if (hit) c.classList.add(hit[1]);
    }
  }

  const bar = document.createElement('div');
  bar.className = 'matrix-bar';
  bar.innerHTML = `
    <div class="seg" role="group" aria-label="Loader">
      <button type="button" data-loader="" aria-pressed="true">All</button>
      <button type="button" data-loader="NeoForge" aria-pressed="false">NeoForge</button>
      <button type="button" data-loader="Forge" aria-pressed="false">Forge</button>
    </div>
    <input class="matrix-filter" type="search" placeholder="Filter rows, e.g. Sodium" aria-label="Filter the matrix rows" />
    <span class="matrix-count"></span>
    <div class="matrix-legend">
      <span><i class="s-ok"></i>supported, CI gate</span><span><i class="s-part"></i>with a gap</span>
      <span><i class="s-no"></i>unsupported</span><span><i class="s-unk"></i>not checked in CI</span>
    </div>`;
  wrap.before(bar);

  let loader = '';
  let query = '';
  const count = bar.querySelector('.matrix-count')!;

  function apply() {
    const show = heads.map((h, i) => i === 0 || !loader || h.startsWith(loader + ' '));
    for (const row of [table!.tHead!.rows[0], ...rows]) [...row.cells].forEach((c, i) => c.classList.toggle('hidden', !show[i]));
    // Rows: a group row stays when any row under it matches.
    let groupRow: HTMLTableRowElement | null = null;
    let groupHit = false;
    let shown = 0;
    const close = () => { if (groupRow) groupRow.classList.toggle('hidden', !groupHit); };
    for (const row of rows) {
      if (row.classList.contains('group')) { close(); groupRow = row; groupHit = !query; continue; }
      const hit = !query || row.cells[0].textContent!.toLowerCase().includes(query);
      row.classList.toggle('hidden', !hit);
      if (hit) { groupHit = true; shown++; }
    }
    close();
    count.textContent = `${shown} rows · ${show.filter(Boolean).length - 1} versions`;
  }

  bar.querySelectorAll<HTMLButtonElement>('[data-loader]').forEach((b) => b.addEventListener('click', () => {
    loader = b.dataset.loader!;
    bar.querySelectorAll('[data-loader]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    apply();
  }));
  bar.querySelector('input')!.addEventListener('input', (e) => { query = (e.target as HTMLInputElement).value.trim().toLowerCase(); apply(); });
  apply();
}
