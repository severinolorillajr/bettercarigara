import { ExternalLink } from 'lucide-react';
import Section from '../ui/Section';
import { Heading } from '../ui/Heading';
import { Text } from '../ui/Text';

// The Mayor's public Facebook Page, shown through Facebook's own Page Plugin.
// ponytail: an iframe, so no token or SDK; Facebook decides what it shows
// (some browsers block it as third-party content, hence the plain link too).
// Use the Graph API only if the LGU ever hands over a Page access token.
const PAGE = 'https://www.facebook.com/ed13ong';
const PLUGIN = `https://www.facebook.com/plugins/page.php?${new URLSearchParams(
  {
    href: PAGE,
    tabs: 'timeline',
    width: '500',
    height: '600',
    adapt_container_width: 'true',
    small_header: 'false',
    hide_cover: 'false',
  }
)}`;

export default function MayorUpdatesSection() {
  return (
    <Section id="mayor-updates">
      <Heading level={2} className="mb-2">
        Updates from the Mayor
      </Heading>
      <Text className="mb-6 text-gray-600">
        The latest posts from Mayor Ed Ong's official Facebook Page.
      </Text>
      <iframe
        src={PLUGIN}
        title="Mayor Ed Ong on Facebook"
        width="500"
        height="600"
        loading="lazy"
        className="w-full max-w-[500px] rounded-xl border border-gray-100 shadow-sm"
        allow="encrypted-media"
      />
      <a
        href={PAGE}
        target="_blank"
        rel="noreferrer"
        className="mt-4 inline-flex items-center gap-1 font-semibold text-primary-600 hover:text-primary-700"
      >
        Open the page on Facebook
        <ExternalLink className="h-4 w-4" />
      </a>
    </Section>
  );
}
