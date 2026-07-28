"use client";

import React from "react";

export interface ColumnDef<T> {
  key: string;
  header: string;
  sortable?: boolean;
  render: (item: T) => React.ReactNode;
  className?: string;
}

export interface DataTableProps<T> {
  data: T[];
  columns: ColumnDef<T>[];
  keyExtractor: (item: T) => string;
  isLoading?: boolean;
  loadingText?: string;
  emptyText?: string;
  
  // Sorting
  sortConfig?: { key: string; direction: 'asc' | 'desc' } | null;
  onSort?: (key: string) => void;
  
  // Pagination
  page?: number;
  rowsPerPage?: number;
  totalItems?: number;
  onPageChange?: (page: number) => void;
  onRowsPerPageChange?: (rowsPerPage: number) => void;
  rowsPerPageOptions?: number[];
}

export function DataTable<T>({
  data,
  columns,
  keyExtractor,
  isLoading = false,
  loadingText = "Loading...",
  emptyText = "No data found",
  sortConfig,
  onSort,
  page,
  rowsPerPage,
  totalItems,
  onPageChange,
  onRowsPerPageChange,
  rowsPerPageOptions = [10, 15, 20, 25, 30],
}: DataTableProps<T>) {
  const renderSortIcon = (key: string) => {
    if (!sortConfig || sortConfig.key !== key) return <span className="ml-1 text-gray-300">↕</span>;
    return sortConfig.direction === 'asc' ? <span className="ml-1 text-indigo-600">↑</span> : <span className="ml-1 text-indigo-600">↓</span>;
  };

  const hasPagination = page !== undefined && rowsPerPage !== undefined && totalItems !== undefined && onPageChange && onRowsPerPageChange;
  const totalPages = hasPagination ? Math.ceil(totalItems / rowsPerPage) || 1 : 1;

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden flex flex-col">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-200 text-gray-600 text-xs font-semibold uppercase tracking-wider">
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={`px-6 py-4 ${col.sortable && onSort ? "cursor-pointer hover:bg-gray-100 transition-colors" : ""} ${col.className || ""}`}
                  onClick={() => col.sortable && onSort && onSort(col.key)}
                >
                  {col.header}
                  {col.sortable && onSort && renderSortIcon(col.key)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 text-sm">
            {isLoading ? (
              <tr>
                <td colSpan={columns.length} className="text-center py-12 text-gray-400 font-medium">
                  {loadingText}
                </td>
              </tr>
            ) : data.length > 0 ? (
              data.map((item) => (
                <tr key={keyExtractor(item)} className="hover:bg-slate-50/80 transition-colors">
                  {columns.map((col) => (
                    <td key={col.key} className={`px-6 py-4 ${col.className || ""}`}>
                      {col.render(item)}
                    </td>
                  ))}
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={columns.length} className="text-center py-12 text-gray-500 border-dashed">
                  {emptyText}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      
      {!isLoading && data.length > 0 && hasPagination && (
        <div className="flex flex-col sm:flex-row items-center justify-between p-4 border-t border-gray-200 bg-gray-50 rounded-b-xl gap-4">
          <div className="flex items-center text-sm text-gray-500">
            <span className="mr-2">แสดง</span>
            <select
              value={rowsPerPage}
              onChange={(e) => {
                onRowsPerPageChange(Number(e.target.value));
                onPageChange(1);
              }}
              className="border border-gray-300 rounded px-2 py-1 outline-none focus:ring-1 focus:ring-indigo-500 bg-white"
            >
              {rowsPerPageOptions.map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
            <span className="ml-2">รายการต่อหน้า</span>
          </div>

          <div className="flex items-center space-x-2">
            <div className="text-sm text-gray-500 mr-2 flex items-center space-x-2">
              <span>หน้า</span>
              <select
                value={page}
                onChange={(e) => onPageChange(Number(e.target.value))}
                className="border border-gray-300 rounded px-2 py-1 outline-none focus:ring-1 focus:ring-indigo-500 bg-white"
              >
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
              <span>จาก {totalPages} ({totalItems} รายการ)</span>
            </div>
            <button
              onClick={() => onPageChange(Math.max(1, page - 1))}
              disabled={page === 1}
              className="px-3 py-1 border border-gray-300 rounded bg-white text-gray-600 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 transition-colors"
            >
              ก่อนหน้า
            </button>
            <button
              onClick={() => onPageChange(Math.min(totalPages, page + 1))}
              disabled={page === totalPages || totalPages === 0}
              className="px-3 py-1 border border-gray-300 rounded bg-white text-gray-600 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 transition-colors"
            >
              ถัดไป
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
