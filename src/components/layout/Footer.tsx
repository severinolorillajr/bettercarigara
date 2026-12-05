import React from 'react';
import {
  Boxes,
  Facebook,
  Github,
  HeartHandshake,
  MessageCircle,
} from 'lucide-react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { footerNavigation } from '../../data/navigation';
import { version } from '../../../package.json';

// ponytail: lucide has no Discord logo, so a chat bubble stands in.
const ICONS = { Facebook, Discord: MessageCircle, GitHub: Github };

const linkClass =
  'block text-[13px] text-white/80 hover:text-white transition-colors';

const FooterLink: React.FC<{ href: string; label: string }> = ({
  href,
  label,
}) =>
  href.startsWith('http') ? (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={linkClass}
    >
      {label}
    </a>
  ) : (
    <Link to={href} className={linkClass}>
      {label}
    </Link>
  );

const Footer: React.FC = () => {
  const { t } = useTranslation('common');

  return (
    <footer className="bg-gradient-to-b from-[#1a1a1a] to-[#111] text-white">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr] gap-8 lg:gap-12 pt-14 pb-10 border-b border-white/10">
          <div className="sm:col-span-2 lg:col-span-1 max-w-xs">
            <div className="flex items-center gap-3 mb-4">
              <img
                src="/logo-mark.png"
                alt=""
                className="h-12 w-12 rounded-lg bg-white p-1"
              />
              <span className="text-xl font-bold">{t('site_name')}</span>
            </div>
            <p className="text-sm leading-relaxed text-white/70 mb-6">
              Empowering the people of Carigara with transparent access to the
              services, programs, and public funds of LGU Carigara.
            </p>
            <div className="flex gap-3">
              {footerNavigation.socialLinks.map(({ label, href }) => {
                const Icon = ICONS[label as keyof typeof ICONS];
                return (
                  <a
                    key={label}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    title={label}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-[10px] bg-white/10 text-white/70 hover:bg-blue-600 hover:text-white hover:-translate-y-0.5 transition"
                  >
                    <Icon className="h-5 w-5" />
                  </a>
                );
              })}
            </div>
          </div>

          {footerNavigation.mainSections.map(section => (
            <div key={section.title}>
              <h4 className="text-[13px] font-semibold uppercase tracking-wide text-white/50 mb-5">
                {section.title}
              </h4>
              <ul className="space-y-2">
                {section.links.map(link => (
                  <li key={link.label}>
                    <FooterLink {...link} />
                  </li>
                ))}
              </ul>
            </div>
          ))}

          <div className="flex flex-col items-start gap-3">
            <div
              role="status"
              className="inline-flex items-center gap-1.5 rounded-md bg-emerald-500/10 px-3 py-1.5 text-xs text-white/80 whitespace-nowrap"
            >
              Cost to the People of Carigara ={' '}
              <span className="font-bold text-emerald-400">₱0</span>
            </div>
            {[
              {
                href: footerNavigation.volunteer,
                Icon: HeartHandshake,
                text: 'Volunteer with us',
              },
              {
                href: footerNavigation.repo,
                Icon: Github,
                text: 'Contribute code with us',
              },
            ].map(({ href, Icon, text }) => (
              <a
                key={text}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-white/5 px-4 py-2 text-[13px] text-white/70 hover:bg-white/10 hover:text-white transition"
              >
                <Icon className="h-4 w-4" /> {text}
              </a>
            ))}
            <a
              href="https://bettergov.ph"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[13px] text-white/60 hover:text-white transition-colors"
            >
              Data from BetterGov.ph
            </a>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row flex-wrap items-center gap-x-1.5 gap-y-1 py-6 text-[13px] text-white/50 text-center sm:text-left">
          <span className="text-white/60">© 2026 Better Carigara</span>
          <span className="text-white/45">CC0 1.0</span>
          <span className="text-white/40">
            Not an official website of the Municipality of Carigara. Public
            information is sourced from official government portals.
          </span>
          <span className="sm:ml-auto inline-flex items-center gap-1.5">
            <Boxes className="h-3.5 w-3.5" /> Ver. {version}
          </span>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
