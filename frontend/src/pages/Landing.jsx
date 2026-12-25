import { Link } from 'react-router-dom';
import { CONTACT } from '../contact.js';

const SERVICES = [
  ['Repair', 'We find the fault and fix kitchen equipment, chillers and AC units.'],
  ['Installation', 'We set up new equipment safely and check that it works well.'],
  ['Service', 'Regular servicing that keeps your equipment running and avoids breakdowns.'],
];

const STEPS = [
  ['Contact us', 'Tell us what equipment you have and what is wrong.'],
  ['Get a quotation', 'We check the work and give you a price.'],
  ['We do the work', 'Our technicians repair, install or service it.'],
  ['Stay covered', 'You get your invoice and warranty details.'],
];

export default function Landing() {
  return (
    <div className="landing">
      <header className="topbar">
        <div className="topbar-inner">
          <span className="brand">NFM</span>
          <Link className="btn btn-small" to="/login">
            Sign In / Sign up
          </Link>
        </div>
      </header>

      <section className="hero">
        <h1>Keeping commercial kitchens cool and running</h1>
        <p>Kitchen equipment, chillers and AC units for hotels and hospitals.</p>
      </section>

      <section className="page">
        <h2>What we do</h2>
        <div className="cards">
          {SERVICES.map(([title, text]) => (
            <article className="card" key={title}>
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>

        <h2>How it works</h2>
        <ol className="cards steps">
          {STEPS.map(([title, text]) => (
            <li className="card" key={title}>
              <h3>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <footer>
        <strong>NFM</strong>
        <p>{CONTACT.address}</p>
        {CONTACT.phone && (
          <p>
            Phone: <a href={`tel:${CONTACT.phone}`}>{CONTACT.phone}</a>
          </p>
        )}
        {CONTACT.email && (
          <p>
            Email: <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>
          </p>
        )}
      </footer>
    </div>
  );
}
