"use client";

import { clsx } from "clsx";

export function DataTable({ columns, data, emptyState, getRowId }) {
  const resolveId =
    getRowId ??
    ((row, index) => {
      if (row && typeof row === "object") {
        if (row.id) return row.id;
        if (row.key) return row.key;
      }
      return index;
    });
  return (
    <div className="relative overflow-hidden rounded-3xl border border-slate-800/80">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-800 bg-slate-950/60 text-left text-sm text-slate-300">
          <thead className="bg-slate-900/80 uppercase tracking-wide text-xs text-slate-400">
            <tr>
              {columns.map((column) => (
                <th key={column.key} scope="col" className="px-4 py-3 font-semibold">
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/80">
            {data.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-8 text-center text-slate-500">
                  {emptyState ?? "No records yet. Add your first entry to get started."}
                </td>
              </tr>
            ) : data.map((row, index) => {
                const rowId = resolveId(row, index);
                return (
                  <tr key={rowId} className="hover:bg-slate-900/60">
                    {columns.map((column) => (
                      <td key={column.key} className={clsx("px-4 py-3", column.className)}>
                        {column.render
                          ? column.render(row[column.key], row)
                          : row[column.key]}
                      </td>
                    ))}
                  </tr>
                );
              })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
