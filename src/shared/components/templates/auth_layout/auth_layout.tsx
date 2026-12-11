import type { ReactNode } from 'react';
import './auth_layout.css';

interface AuthLayoutProps {
  logo: ReactNode;
  /** Of the product. */
  name: string;
  tag?: string;
  title: string;
  description?: string;
  /** Below the form, such as a link to another page. */
  footer?: ReactNode;
  children: ReactNode;
}

/** A single card in the middle of the screen, for pages outside the app frame. */
export function AuthLayout({ logo, name, tag, title, description, footer, children }: AuthLayoutProps) {
  return (
    <main className="auth-layout">
      <div className="auth-layout__card">
        <div className="auth-layout__brand">
          <span className="auth-layout__logo">{logo}</span>
          <span className="auth-layout__name">
            {name}
            {tag && <span className="auth-layout__tag">{tag}</span>}
          </span>
        </div>
        <header className="auth-layout__header">
          <h1 className="auth-layout__title">{title}</h1>
          {description && <p className="auth-layout__description">{description}</p>}
        </header>
        {children}
        {footer && <footer className="auth-layout__footer">{footer}</footer>}
      </div>
    </main>
  );
}
