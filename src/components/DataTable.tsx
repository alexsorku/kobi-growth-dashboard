import type { ReactNode } from 'react'

export function DataTable({ columns, rows, numeric = [] }: { columns: string[]; rows: { id: string; className?: string; cells: ReactNode[] }[]; numeric?: number[] }) {
  const numericSet = new Set(numeric)
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {columns.map((column, index) => (
              <th key={column} className={numericSet.has(index) ? 'num' : undefined}>
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className={row.className}>
              {row.cells.map((cell, index) => (
                <td key={index} className={numericSet.has(index) ? 'num' : undefined}>
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
