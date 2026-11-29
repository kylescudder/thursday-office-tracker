import { createRootRoute } from '@tanstack/react-router'
import NotFound from '@/components/NotFound'
import '@/index.css'
import { RootComponent, RootDocument } from '../views/RootLayout'

const title = 'Thursday Office Vibes | Office Attendance Tracker'

const description =
  "Track Thursday office attendance with your squad. Vote on your weekly office plans and see who's coming in."

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'UTF-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1.0' },
      { title },
      { name: 'description', content: description },
      { name: 'author', content: 'Thursday Office Vibes' },
      { property: 'og:title', content: title },
      { property: 'og:description', content: description },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary_large_image' },
      { name: 'twitter:site', content: '@kylescudder97' }
    ],
    links: [{ rel: 'icon', type: 'image/x-icon', href: '/favicon.ico' }]
  }),
  component: RootComponent,
  shellComponent: RootDocument,
  notFoundComponent: NotFound
})
