import { Footer, TopNav } from './Layout.jsx';

// One centred glass card, used by Sign in and Sign up.
export default function AuthShell({ title, children, below }) {
  return (
    <div className="shell">
      <TopNav />
      <main className="page auth">
        <p className="chip">NFM Commercial Kitchen Equipment Expert</p>
        <div className="glass glass-dark card auth-card">
          <h1>{title}</h1>
          {children}
          <p className="auth-below">{below}</p>
        </div>
      </main>
      <Footer />
    </div>
  );
}
