import { Empty } from './States.jsx';

// A table on a computer, a list of cards on a phone.
export default function Table({ columns, rows, empty, rowKey = '_id', onRowClick }) {
  if (!rows.length) return <Empty>{empty}</Empty>;
  return (
    <table className="table">
      <thead>
        <tr>
          {columns.map((c) => (
            <th key={c.label} className={c.num ? 'num' : undefined}>
              {c.label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr
            key={row[rowKey]}
            className={onRowClick ? 'clickable' : undefined}
            onClick={onRowClick && (() => onRowClick(row))}
          >
            {columns.map((c) => (
              <td key={c.label} data-label={c.label} className={c.num ? 'num' : undefined}>
                {c.render(row)}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
