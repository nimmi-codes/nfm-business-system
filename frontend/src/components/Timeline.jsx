import { Empty } from './States.jsx';

export default function Timeline({ items, empty }) {
  if (!items.length) return <Empty>{empty}</Empty>;
  return (
    <ol className="timeline">
      {items.map((item) => (
        <li key={item.key} className="glass glass-dark">
          <div>
            <time>{item.date}</time>
            <strong>{item.title}</strong>
            <span>{item.detail}</span>
          </div>
          <b>{item.value}</b>
        </li>
      ))}
    </ol>
  );
}
