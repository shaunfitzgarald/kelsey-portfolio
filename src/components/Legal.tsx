import type { ReactNode } from 'react';
import { profile } from '../content/profile';

export function Footer() {
  return (
    <footer className="foot">
      <p>© {new Date().getFullYear()} Kelsey Stephenson</p>
      <p><a href="/privacy-policy">Privacy</a> <a href="/terms-of-service">Terms</a></p>
    </footer>
  );
}

function Page({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="legal">
      <header className="top"><a href="/" className="wordmark">Kelsey Sinclaire Stephenson</a></header>
      <main><h1>{title}</h1>{children}</main>
      <Footer />
    </div>
  );
}

const Email = () => <a href={`mailto:${profile.email}`}>{profile.email}</a>;

export const Privacy = () => (
  <Page title="Privacy policy">
    <h2>When you ask the assistant a question</h2>
    <p>Your messages are sent to Google’s Gemini AI service, through Firebase, to write a reply. This site doesn’t save your conversation, and it clears when you close or reload the page. Google may process it under its own terms. Please don’t share sensitive information in the chat.</p>
    <h2>When you book a meeting</h2>
    <p>Your name, email address, chosen time and any note you add are stored in this site’s database and added to Kelsey’s Google Calendar. They are used only to arrange and hold the meeting.</p>
    <h2>Protection against abuse</h2>
    <p>The site uses Google reCAPTCHA through Firebase App Check to block automated traffic. It collects device and browser information, and Google’s <a href="https://policies.google.com/privacy">privacy policy</a> applies to it.</p>
    <h2>Sharing</h2>
    <p>Your information is never sold. It is shared only with the services named here, or when the law requires it.</p>
    <h2>Your choices</h2>
    <p>To see, correct or delete what you’ve submitted, or to cancel a meeting, email <Email />.</p>
  </Page>
);

export const Terms = () => (
  <Page title="Terms of service">
    <p>By using this website, you agree to these terms.</p>
    <h2>Use of the site</h2>
    <p>Use this site lawfully, and don’t do anything that could damage it, impair it or get in the way of other visitors.</p>
    <h2>The assistant</h2>
    <p>Answers in the chat are written by AI from Kelsey’s résumé. They can be wrong or incomplete, and they aren’t statements, offers or commitments by Kelsey. Confirm anything important with her.</p>
    <h2>Intellectual property</h2>
    <p>The content on this site belongs to Kelsey Stephenson unless stated otherwise. Don’t reproduce or distribute it without permission.</p>
    <h2>Links to other sites</h2>
    <p>This site links to other websites and isn’t responsible for their content or privacy practices.</p>
    <h2>Disclaimer and liability</h2>
    <p>The site is provided “as is”, with no warranties about its accuracy, reliability or availability. Kelsey Stephenson and the site’s contributors are not liable for damages arising from your use of it.</p>
    <h2>Changes</h2>
    <p>These terms may change. If you keep using the site, you accept the current version.</p>
    <h2>Contact</h2>
    <p>Send questions to <Email />.</p>
  </Page>
);
