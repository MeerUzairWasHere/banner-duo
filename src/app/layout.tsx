import type { Metadata } from 'next'
import '@fontsource-variable/inter'
import '@fontsource-variable/manrope'
import '@fontsource-variable/space-grotesk'
import '@fontsource-variable/lora'
import '@fontsource-variable/jetbrains-mono'
import './globals.css'
import { StudioProvider } from '@/lib/studio'
import { GitHubStarsProvider } from '@/components/github'
import { Footer } from '@/components/footer'
import { CountVisit } from '@/components/usage'

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://bannerduo.com'),
  title: { default: 'BannerDuo | Free two-line banner maker', template: '%s | BannerDuo' },
  description:
    'Design a two-line cover for LinkedIn, Teams, YouTube and more. Preview different screen sizes and download a PNG or JPG without an account or watermark.',
}
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <GitHubStarsProvider>
          <StudioProvider>{children}</StudioProvider>
        </GitHubStarsProvider>
        <Footer />
        <CountVisit />
      </body>
    </html>
  )
}
