import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { flexRender, getCoreRowModel, getFilteredRowModel, getPaginationRowModel, getSortedRowModel, useReactTable } from '@tanstack/react-table';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronDown, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Columns3, Download, Filter, Inbox, Search, SearchX, Trash2, X } from 'lucide-react';
import Badge from '../ui/Badge';
import { fmtDate, inr, num, pct, cn } from '../../lib/format';
import { exportCsv } from '../../lib/csv';

const accessorOf = (c) => (c.accessor ? c.accessor : (r) => r[c.key]);
function renderValue(c, row) {
  if (c.render) return c.render(row);
  const v = accessorOf(c)(row);
  switch (c.type) {
    case 'money': return inr(v);
    case 'number': return num(v, c.decimals || 0);
    case 'percent': return pct(v);
    case 'date': return fmtDate(v);
    case 'status': return v ? <Badge>{v}</Badge> : '–';
    case 'mono': return <span className="inline-flex items-center gap-1.5"><span className="font-mono text-[12px] text-navy-700">{v || '–'}</span>{c.key === 'id' && isNewRow(row) && <span className="px-1.5 py-px rounded text-[9.5px] font-bold uppercase tracking-wide bg-sky-100 text-sky-700 border border-sky-200">New</span>}</span>;
    default: { const s = v == null || v === '' ? '–' : String(v); return <span className="block max-w-[260px] truncate" title={s}>{s}</span>; }
  }
}
const NEW_MS = 24 * 3600 * 1000;
export const isNewRow = (r) => !!(r && r._createdAt && Date.now() - new Date(r._createdAt).getTime() < NEW_MS);
const isRight = (c) => c.align === 'right' || ['money', 'number', 'percent'].includes(c.type);

export default function DataTable({ columns, data, loading, searchPlaceholder = 'Search…', filters, toolbarRight, exportName, rowActions, actionsWidth = 120, onRowClick, selectable, onBulkDelete, bulkExtra, expand, stickyFirst = true, initialPageSize = 25, emptyText = 'No records yet', emptyAction, footerTotals }) {
  const [globalFilter, setGlobalFilter] = useState(''); const [sorting, setSorting] = useState([]);
  const [colVis, setColVis] = useState(() => Object.fromEntries(columns.filter((c) => c.hidden).map((c) => [c.key, false])));
  const [colFilters, setColFilters] = useState({}); const [showColFilters, setShowColFilters] = useState(false);
  const [rowSel, setRowSel] = useState({}); const [expanded, setExpanded] = useState({});
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: initialPageSize });
  const [menu, setMenu] = useState(false); const menuRef = useRef(null);
  const headRef = useRef(null); const [lefts, setLefts] = useState([]);
  useEffect(() => { const h = (e) => { if (menuRef.current && !menuRef.current.contains(e.target)) setMenu(false); }; document.addEventListener('mousedown', h); return () => document.removeEventListener('mousedown', h); }, []);

  const cols = useMemo(() => {
    const out = [];
    if (selectable) out.push({ id: '_sel', enableSorting: false, header: ({ table }) => <input type="checkbox" aria-label="Select all" checked={table.getIsAllPageRowsSelected()} onChange={table.getToggleAllPageRowsSelectedHandler()} />, cell: ({ row }) => <input type="checkbox" aria-label="Select row" checked={row.getIsSelected()} onChange={row.getToggleSelectedHandler()} onClick={(e) => e.stopPropagation()} />, size: 34, meta: { fixed: 'sel' } });
    if (expand) out.push({ id: '_exp', enableSorting: false, header: () => null, size: 30, cell: ({ row }) => (expand(row.original) ? <button className="icon-btn !w-6 !h-6" aria-label="Expand row" onClick={(e) => { e.stopPropagation(); setExpanded((s) => ({ ...s, [row.id]: !s[row.id] })); }}><ChevronDown size={14} className={cn('transition-transform', expanded[row.id] && 'rotate-180')} /></button> : null), meta: { fixed: 'exp' } });
    columns.forEach((c) => out.push({ id: c.key, accessorFn: accessorOf(c), header: c.label, enableSorting: c.noSort ? false : true, sortingFn: c.type === 'number' || c.type === 'money' || c.type === 'percent' ? 'basic' : 'alphanumeric', cell: ({ row }) => renderValue(c, row.original), meta: { col: c }, filterFn: (row, id, v) => String(row.getValue(id) ?? '').toLowerCase().includes(String(v).toLowerCase()) }));
    if (rowActions) out.push({ id: '_act', enableSorting: false, header: () => 'Actions', cell: ({ row }) => rowActions(row.original), size: actionsWidth, meta: { fixed: 'act' } });
    return out;
  }, [columns, selectable, expand, rowActions, expanded, actionsWidth]);

  const colFilterState = useMemo(() => Object.entries(colFilters).filter(([, v]) => v).map(([id, value]) => ({ id, value })), [colFilters]);
  const ordered = useMemo(() => (sorting.length || !data.some(isNewRow) ? data : [...data].sort((a, b) => { const na = isNewRow(a), nb = isNewRow(b); if (na && nb) return b._createdAt.localeCompare(a._createdAt) || String(b.id).localeCompare(String(a.id), undefined, { numeric: true }); return na ? -1 : nb ? 1 : 0; })), [data, sorting]);
  const table = useReactTable({
    data: ordered, columns: cols, getRowId: (r, i) => r.id ?? String(i),
    state: { globalFilter, sorting, columnVisibility: colVis, columnFilters: colFilterState, rowSelection: rowSel, pagination },
    onGlobalFilterChange: setGlobalFilter, onSortingChange: setSorting, onColumnVisibilityChange: setColVis, onRowSelectionChange: setRowSel, onPaginationChange: setPagination,
    enableMultiSort: true, isMultiSortEvent: () => true, autoResetPageIndex: true,
    globalFilterFn: (row, _id, v) => { const s = String(v).toLowerCase(); return columns.some((c) => { const x = accessorOf(c)(row.original); return x != null && String(c.type === 'date' ? fmtDate(x) + ' ' + x : x).toLowerCase().includes(s); }); },
    getCoreRowModel: getCoreRowModel(), getSortedRowModel: getSortedRowModel(), getFilteredRowModel: getFilteredRowModel(), getPaginationRowModel: getPaginationRowModel(),
  });
  useEffect(() => { setRowSel({}); }, [data]);

  const filteredRows = table.getFilteredRowModel().rows; const total = data.length; const fcount = filteredRows.length;
  const pageCount = table.getPageCount(); const pi = pagination.pageIndex;
  const leafCols = table.getVisibleLeafColumns();
  const dataCols = leafCols.filter((c) => !c.id.startsWith('_') && c.columnDef.meta?.fixed !== 'act').length;
  const stickN = (selectable ? 1 : 0) + (expand ? 1 : 0) + Math.min(dataCols >= 5 ? 2 : 1, dataCols);
  useLayoutEffect(() => {
    if (!headRef.current) return; let x = 0; const next = [...headRef.current.children].map((el) => { const l = x; x += el.offsetWidth; return l; });
    setLefts((p) => (p.length === next.length && p.every((v, i) => v === next[i]) ? p : next));
  });
  const selectedRows = table.getSelectedRowModel().rows.map((r) => r.original);
  const anyFilter = globalFilter || colFilterState.length;
  const resetAll = () => { setGlobalFilter(''); setColFilters({}); setSorting([]); };
  const doExport = () => exportCsv(exportName || 'export', columns.map((c) => ({ key: c.key, label: c.label, csv: (r) => (c.csv ? c.csv(r) : accessorOf(c)(r)) })), filteredRows.map((r) => r.original));
  const pages = useMemo(() => { const out = []; const s = Math.max(0, Math.min(pi - 2, pageCount - 5)); for (let i = s; i < Math.min(pageCount, s + 5); i++) out.push(i); return out; }, [pi, pageCount]);
  const visibleLeaf = table.getVisibleLeafColumns();

  return (
    <div className="card overflow-hidden flex flex-col">
      <div className="flex flex-wrap items-center gap-2 px-3 py-2 border-b border-slate-100 no-print">
        <div className="relative w-56"><Search size={14} className="absolute left-2.5 top-2.5 text-slate-400" /><input className="input pl-8" placeholder={searchPlaceholder} value={globalFilter} onChange={(e) => setGlobalFilter(e.target.value)} />{globalFilter && <button className="absolute right-2 top-2.5 text-slate-400" onClick={() => setGlobalFilter('')}><X size={13} /></button>}</div>
        {filters}
        <div className="flex-1" />
        {selectedRows.length > 0 && (<div className="flex items-center gap-2 bg-primary-50 border border-primary-100 rounded-lg px-2 h-8"><span className="text-xs font-medium text-primary-700">{selectedRows.length} selected</span>{bulkExtra && bulkExtra(selectedRows)}{onBulkDelete && <button className="text-red-600 hover:text-red-700 inline-flex items-center gap-1 text-xs font-medium" onClick={() => onBulkDelete(selectedRows)}><Trash2 size={13} />Delete</button>}</div>)}
        <button className={cn('btn-outline', showColFilters && '!border-primary-400 !text-primary-700')} onClick={() => setShowColFilters((s) => !s)} title="Column filters"><Filter size={13} />Filters</button>
        <div className="relative" ref={menuRef}>
          <button className="btn-outline" onClick={() => setMenu((m) => !m)}><Columns3 size={13} />Columns</button>
          {menu && (<div className="absolute right-0 mt-1 z-30 w-52 max-h-72 overflow-y-auto bg-white border border-slate-200 rounded-lg shadow-lift p-1.5">
            {columns.map((c) => (<label key={c.key} className="flex items-center gap-2 px-2 py-1 rounded hover:bg-slate-50 text-xs cursor-pointer"><input type="checkbox" checked={colVis[c.key] !== false} onChange={(e) => setColVis((v) => ({ ...v, [c.key]: e.target.checked }))} />{c.label}</label>))}
          </div>)}
        </div>
        {exportName && <button className="btn-outline" onClick={doExport}><Download size={13} />CSV</button>}
        {anyFilter ? <button className="btn-ghost" onClick={resetAll}><X size={13} />Reset</button> : null}
        {toolbarRight}
      </div>

      <div className="isolate overflow-auto max-h-[calc(100vh-290px)] min-h-[200px]">
        <table className="w-full border-separate border-spacing-0 text-left">
          <thead className="sticky top-0 z-30">
            <tr ref={headRef}>
              {table.getHeaderGroups()[0].headers.map((h, idx) => {
                const col = h.column.columnDef.meta?.col; const fixed = h.column.columnDef.meta?.fixed; const sorted = h.column.getIsSorted();
                const isStick = fixed !== 'act' && stickyFirst && idx < stickN; const isLast = isStick && idx === stickN - 1;
                const stick = fixed === 'act' ? 'sticky right-0 z-30 shadow-[-6px_0_8px_-6px_rgba(0,0,0,.08)]' : (isStick ? cn('sticky z-30', isLast && 'shadow-[6px_0_8px_-6px_rgba(0,0,0,.10)]') : '');
                return (
                  <th key={h.id} className={cn('th', isRight(col || {}) && 'text-right', stick)} style={isStick ? { left: lefts[idx] || 0 } : undefined} onClick={h.column.getCanSort() ? h.column.getToggleSortingHandler() : undefined} aria-sort={sorted === 'asc' ? 'ascending' : sorted === 'desc' ? 'descending' : 'none'}>
                    <span className={cn('inline-flex items-center gap-1', h.column.getCanSort() && 'cursor-pointer hover:text-slate-800')}>{flexRender(h.column.columnDef.header, h.getContext())}{h.column.getCanSort() && (sorted === 'asc' ? <ArrowUp size={11} className="text-primary-600" /> : sorted === 'desc' ? <ArrowDown size={11} className="text-primary-600" /> : <ArrowUpDown size={11} className="opacity-30" />)}{sorted && sorting.length > 1 && <sup className="text-[9px] text-primary-600">{h.column.getSortIndex() + 1}</sup>}</span>
                  </th>
                );
              })}
            </tr>
            {showColFilters && (
              <tr>{table.getHeaderGroups()[0].headers.map((h) => (<th key={h.id} className="px-1.5 py-1 bg-white border-b border-slate-200">{h.column.columnDef.meta?.col ? <input className="input !h-6 !text-[11px]" placeholder="Filter" value={colFilters[h.column.id] || ''} onChange={(e) => setColFilters((f) => ({ ...f, [h.column.id]: e.target.value }))} /> : null}</th>))}</tr>
            )}
          </thead>
          <tbody>
            {loading && Array.from({ length: 8 }).map((_, i) => (<tr key={i}>{visibleLeaf.map((c) => (<td key={c.id} className="td"><div className="h-3 rounded bg-slate-100 animate-pulse" style={{ width: 40 + ((i * 17 + c.id.length * 11) % 50) + '%' }} /></td>))}</tr>))}
            {!loading && table.getRowModel().rows.map((row) => (
              <RowGroup key={row.id} row={row} expand={expand} expanded={!!expanded[row.id]} onRowClick={onRowClick} colSpan={visibleLeaf.length} stickyFirst={stickyFirst} stickN={stickN} lefts={lefts} />
            ))}
          </tbody>
          {footerTotals && !loading && fcount > 0 && <tfoot className="sticky bottom-0 z-20"><tr>{visibleLeaf.map((c, i) => <td key={c.id} className={cn('px-2.5 py-1.5 text-[12px] font-semibold bg-slate-50 border-t border-slate-200', isRight(c.columnDef.meta?.col || {}) && 'text-right')}>{i === 0 ? 'Total' : footerTotals(filteredRows.map((r) => r.original))[c.id] ?? ''}</td>)}</tr></tfoot>}
        </table>
        {!loading && fcount === 0 && (
          <div className="flex flex-col items-center justify-center py-14 text-center">
            <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 mb-3">{total === 0 ? <Inbox size={22} /> : <SearchX size={22} />}</div>
            <p className="text-sm font-medium text-slate-700">{total === 0 ? emptyText : 'No matching records'}</p>
            <p className="text-xs text-slate-500 mt-1">{total === 0 ? 'Records you add will appear here.' : 'Try changing or clearing your filters.'}</p>
            {total === 0 ? emptyAction : <button className="btn-outline mt-3" onClick={resetAll}>Clear all filters</button>}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-t border-slate-100 text-xs text-slate-600 no-print">
        <div>{fcount === 0 ? '0 records' : `${pi * pagination.pageSize + 1}–${Math.min(fcount, (pi + 1) * pagination.pageSize)} of ${fcount}`}{fcount !== total && <span className="text-slate-400"> (filtered from {total})</span>}</div>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-1.5">Rows<select className="input !w-16 !h-7" value={pagination.pageSize} onChange={(e) => setPagination({ pageIndex: 0, pageSize: Number(e.target.value) })}>{[10, 25, 50, 100].map((n) => <option key={n}>{n}</option>)}</select></label>
          <div className="flex items-center gap-0.5">
            <button className="icon-btn" disabled={!table.getCanPreviousPage()} onClick={() => table.setPageIndex(0)} aria-label="First page"><ChevronsLeft size={15} /></button>
            <button className="icon-btn" disabled={!table.getCanPreviousPage()} onClick={() => table.previousPage()} aria-label="Previous page"><ChevronLeft size={15} /></button>
            {pages.map((p) => <button key={p} onClick={() => table.setPageIndex(p)} className={cn('w-7 h-7 rounded-md text-xs font-medium', p === pi ? 'bg-primary-600 text-white' : 'hover:bg-slate-100')}>{p + 1}</button>)}
            <button className="icon-btn" disabled={!table.getCanNextPage()} onClick={() => table.nextPage()} aria-label="Next page"><ChevronRight size={15} /></button>
            <button className="icon-btn" disabled={!table.getCanNextPage()} onClick={() => table.setPageIndex(pageCount - 1)} aria-label="Last page"><ChevronsRight size={15} /></button>
          </div>
        </div>
      </div>
    </div>
  );
}

function RowGroup({ row, expand, expanded, onRowClick, colSpan, stickyFirst, stickN, lefts }) {
  const cells = row.getVisibleCells();
  return (
    <>
      <tr className={cn('group bg-white hover:bg-primary-50/40 transition-colors', onRowClick && 'cursor-pointer', row.getIsSelected() && '!bg-primary-50')} onClick={() => onRowClick && onRowClick(row.original)}>
        {cells.map((c, i) => {
          const col = c.column.columnDef.meta?.col; const fixed = c.column.columnDef.meta?.fixed;
          const isStick = fixed !== 'act' && stickyFirst && i < stickN; const isLast = isStick && i === stickN - 1;
          const cls = fixed === 'act' ? 'sticky right-0 z-10 bg-white group-hover:bg-primary-50 shadow-[-6px_0_8px_-6px_rgba(0,0,0,.06)]' : (isStick ? cn('sticky z-10 bg-white group-hover:bg-primary-50', row.getIsSelected() && '!bg-primary-50', isLast && 'shadow-[6px_0_8px_-6px_rgba(0,0,0,.08)]') : '');
          return <td key={c.id} className={cn('td', isRight(col || {}) && 'text-right tabular-nums', cls)} style={isStick ? { left: lefts[i] || 0 } : undefined}>{flexRender(c.column.columnDef.cell, c.getContext())}</td>;
        })}
      </tr>
      <AnimatePresence initial={false}>
        {expanded && expand && (
          <tr><td colSpan={colSpan} className="p-0 border-b border-slate-100 bg-slate-50/70">
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.18 }} className="overflow-hidden"><div className="px-12 py-2.5 text-[12.5px] text-slate-700 whitespace-pre-wrap leading-relaxed">{expand(row.original)}</div></motion.div>
          </td></tr>
        )}
      </AnimatePresence>
    </>
  );
}
