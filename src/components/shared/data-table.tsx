"use client";

import { tableFeatures, useTable, type ColumnDef, type RowData } from "@tanstack/react-table";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";

const features = tableFeatures({});
export type AppColumnDef<TData extends RowData> = ColumnDef<typeof features, TData>;

export interface ColumnMetaExtras {
  headerClassName?: string;
  cellClassName?: string;
}

/**
 * Presentation-only table: filtering, sorting and pagination happen on the
 * server (URL params → SQL), so TanStack Table here just renders columns.
 */
export function DataTable<TData extends { id: string }>({
  columns,
  data,
  isPending,
  empty,
  onRowClick,
  rowClassName,
}: {
  columns: AppColumnDef<TData>[];
  data: TData[];
  isPending?: boolean;
  empty: React.ReactNode;
  onRowClick?: (row: TData) => void;
  rowClassName?: (row: TData) => string | undefined;
}) {
  const table = useTable({ features, columns, data, getRowId: (row: TData) => row.id });

  return (
    <div className={cn("relative transition-opacity", isPending && "pointer-events-none opacity-60")} aria-busy={isPending}>
      <Table>
        <TableHeader>
          {table.getHeaderGroups().map((group) => (
            <TableRow key={group.id} className="hover:bg-transparent">
              {group.headers.map((header) => {
                const meta = header.column.columnDef.meta as ColumnMetaExtras | undefined;
                return (
                  <TableHead
                    key={header.id}
                    className={cn("bg-muted/40 text-muted-foreground h-9 text-xs font-medium", meta?.headerClassName)}
                  >
                    {header.isPlaceholder ? null : <table.FlexRender header={header} />}
                  </TableHead>
                );
              })}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {table.getRowModel().rows.length === 0 ? (
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={columns.length} className="p-0">
                {empty}
              </TableCell>
            </TableRow>
          ) : (
            table.getRowModel().rows.map((row) => (
              <TableRow
                key={row.id}
                className={cn(onRowClick && "cursor-pointer", rowClassName?.(row.original))}
                onClick={
                  onRowClick
                    ? (e) => {
                        // Let buttons, links and menus inside the row handle their own clicks.
                        if ((e.target as HTMLElement).closest("a,button,[role=menuitem],[role=checkbox],input")) return;
                        onRowClick(row.original);
                      }
                    : undefined
                }
              >
                {row.getAllCells().map((cell) => {
                  const meta = cell.column.columnDef.meta as ColumnMetaExtras | undefined;
                  return (
                    <TableCell key={cell.id} className={cn("py-2.5 text-sm", meta?.cellClassName)}>
                      <table.FlexRender cell={cell} />
                    </TableCell>
                  );
                })}
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}
