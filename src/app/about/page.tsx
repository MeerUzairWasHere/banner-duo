import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { Header } from '@/components/common'
import { DesignSample } from '@/components/home'
import styles from '@/components/site.module.css'
import { feedbackUrl, githubProfile, githubRepo } from '@/lib/github'

export const metadata = {
  title: 'About BannerDuo',
  description:
    'Meet the creator of BannerDuo and learn how to contribute to this free, open-source banner maker.',
  alternates: { canonical: '/about' },
}

export default function About() {
  return (
    <>
      <Header />
      <main className={styles.info}>
        <h1>About BannerDuo</h1>
        <p>
          A profile banner can look great on a laptop and lose its first few words behind a profile photo
          on a phone. <a href={githubProfile}>Meer Uzair</a> built BannerDuo to help you spot that
          problem while you can still move the text.
        </p>
        <DesignSample />
        <h2>Why two lines?</h2>
        <p>
          The first line gets attention. The second gives it meaning. Start with a phrase from the{' '}
          <Link href="/gallery">design gallery</Link> or write your own, then try different
          <Link href="/sizes"> banner sizes</Link> with the same text.
        </p>
        <h2>Free and open source</h2>
        <p>
          The editor runs in your browser. You can download your design without signing up, and the
          artwork is yours to save without a watermark. Read{' '}
          <Link href="/privacy">how your data is handled</Link>.
        </p>
        <p>
          Browse the <a href={githubRepo}>source code on GitHub</a> under the{' '}
          <a href={githubRepo + '/blob/main/LICENSE'}>MIT license</a>. If a crop looks off or a size is
          missing, <a href={feedbackUrl}>send feedback</a> with the platform and device you used. GitHub
          issues are public, so leave out personal information.
        </p>
        <Link className="primary" href="/">
          Open the banner editor <ArrowRight size={16} />
        </Link>
      </main>
    </>
  )
}
