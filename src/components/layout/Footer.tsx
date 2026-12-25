import { contact, nav } from "@/lib/content";

export function Footer() {
  return (
    <footer className="footer">
      <div className="wrap footer-grid">
        <div>
          <img className="logo-img" src="/propele-logo.png" alt="Propele" />
          <p>Custom software, cloud, and AI from a studio in Markham, Ontario.</p>
        </div>
        <div>
          {nav.map((item) => (
            <p key={item.href}>
              <a href={item.href}>{item.label}</a>
            </p>
          ))}
        </div>
        <div>
          <p>
            <a href={contact.phoneHref}>{contact.phone}</a>
          </p>
          <p>
            <a href={`mailto:${contact.email}`}>{contact.email}</a>
          </p>
          <p>{contact.address}</p>
          <p>© 2026 Propele</p>
        </div>
      </div>
    </footer>
  );
}
