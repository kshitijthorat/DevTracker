export default function AuthBackground() {
  return (
    <div className="auth-background" aria-hidden="true">
      <div className="auth-background-blob auth-background-blob-one" />
      <div className="auth-background-blob auth-background-blob-two" />
      <div className="auth-background-blob auth-background-blob-three" />

      <div className="auth-decoration auth-health-ring">
        <svg viewBox="0 0 80 80" fill="none">
          <circle cx="40" cy="40" r="33" stroke="rgba(255,255,255,0.16)" strokeWidth="5" />
          <circle className="auth-health-ring-value" cx="40" cy="40" r="33" stroke="var(--color-landing-accent)" strokeWidth="5" strokeLinecap="round" strokeDasharray="207" strokeDashoffset="54" />
        </svg>
      </div>

      <div className="auth-decoration auth-ticket-chip auth-ticket-one"><span>FINPAY-12</span><i /></div>
      <div className="auth-decoration auth-ticket-chip auth-ticket-two"><span>HLTH-4</span><i /></div>
      <div className="auth-decoration auth-blocked-badge"><span />Blocked</div>
    </div>
  );
}
