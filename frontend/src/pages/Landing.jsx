import { motion, useReducedMotion } from 'framer-motion';
import { Link } from 'react-router-dom';
import Icon from '../components/Icon.jsx';
import { Footer, TopNav } from '../components/Layout.jsx';

const SERVICES = [
  ['repair', 'Repair', 'We find the fault and fix kitchen equipment, chillers and AC units.'],
  ['install', 'Installation', 'We set up new equipment safely and check that it works well.'],
  ['service', 'Service', 'Regular servicing that keeps your equipment running and avoids breakdowns.'],
];

const STEPS = [
  ['Contact us', 'Tell us what equipment you have and what is wrong.'],
  ['Get a quotation', 'We check the work and give you a price.'],
  ['We do the work', 'Our technicians repair, install or service it.'],
  ['Stay covered', 'You get your invoice and warranty details.'],
];

export default function Landing() {
  const reduced = useReducedMotion();
  // Each card comes in a moment after the one before it.
  const rise = (order) => ({
    initial: reduced ? false : { opacity: 0, y: 24 },
    animate: { opacity: 1, y: 0 },
    transition: { delay: 0.15 + order * 0.1, duration: 0.4 },
  });

  return (
    <div className="shell">
      <TopNav>
        <Link className="btn btn-small btn-primary" to="/login">
          Sign In / Sign up
        </Link>
      </TopNav>

      <main className="page">
        <section className="hero">
          <p className="chip">NFM Commercial Kitchen Equipment Expert</p>
          <h1>
            Keeping commercial kitchens <em>cool</em> and running
          </h1>
          <p>Kitchen equipment, chillers and AC units for hotels and hospitals.</p>
        </section>

        <section>
          <h2>
            What we <em>do</em>
          </h2>
          <div className="cards">
            {SERVICES.map(([icon, title, text], i) => (
              <motion.article key={title} {...rise(i)}>
                <div className="glass card service">
                  <Icon name={icon} />
                  <h3>{title}</h3>
                  <p>{text}</p>
                </div>
              </motion.article>
            ))}
          </div>
        </section>

        <section>
          <h2>
            How it <em>works</em>
          </h2>
          <ol className="cards steps">
            {STEPS.map(([title, text], i) => (
              <motion.li key={title} {...rise(3 + i)}>
                <div className="glass card">
                  <span className="step-number">{i + 1}</span>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </div>
              </motion.li>
            ))}
          </ol>
        </section>
      </main>

      <Footer full />
    </div>
  );
}
