import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server';
import { AppRoutes } from './App';
import { headHtml } from './seo/head';
import { getSeo } from './seo/meta';

export { ROUTES } from './seo/meta';
export { llmsTxt, robotsTxt, sitemapXml } from './seo/files';

/** Head for addresses that do not exist: kept out of search results. */
export const notFoundHead = () => headHtml(getSeo('/404'));

/** Used only while building: turns each page into finished HTML. */
export function renderPage(path: string) {
  const body = renderToString(
    <StrictMode>
      <StaticRouter location={path}>
        <AppRoutes />
      </StaticRouter>
    </StrictMode>
  );
  return { head: headHtml(getSeo(path)), body };
}
