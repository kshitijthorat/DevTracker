import AuthBackground from './AuthBackground';

export default function AuthLayout({ children, subtitle, size = 'medium' }) {
  return (
    <main className="auth-layout">
      <AuthBackground />
      <div className="auth-layout-content">
        <div className="auth-brand">
          <img src="/devtrack-logo.svg" alt="" aria-hidden="true" />
          <h1>DevTrack</h1>
        </div>
        <section className={`auth-layout-panel auth-layout-panel-${size}`}>
          <p className="auth-layout-subtitle">{subtitle}</p>
          {children}
        </section>
      </div>
    </main>
  );
}
