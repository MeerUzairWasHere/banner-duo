import Link from 'next/link'
import { Header } from '@/components/common'
import { UsagePreference } from '@/components/usage'
import { feedbackUrl } from '@/lib/github'
import styles from '@/components/site.module.css'

export const metadata = {
  title: 'Privacy',
  description: 'Learn what BannerDuo saves in your browser and manage anonymous usage counts.',
  alternates: { canonical: '/privacy' },
}

export default function Privacy() {
  return (
    <>
      <Header />
      <main className={styles.info}>
        <h1>Privacy at BannerDuo</h1>
        <p>
          Your banner is drawn and exported in your browser. BannerDuo doesn’t upload your text, artwork
          or preview photo to make the file.
        </p>
        <h2>On this device</h2>
        <p>
          When browser storage is available, BannerDuo remembers your latest draft, gallery favorites and
          whether you’ve seen the GitHub prompt. It can show the last public star count for up to a day
          if the network fails. Your undo history and preview profile, including the photo, disappear
          when you reload the page.
        </p>
        <p>
          In the <Link href="/">editor</Link>, choose Reset and then Delete local draft to remove your
          design. Use the hearts in the <Link href="/gallery">gallery</Link> to remove favorites.
          Clearing site data in your browser removes all saved preferences and drafts on that device.
        </p>
        <h2>Anonymous usage counts</h2>
        <p>
          We count first visits, return visits, PNG and JPG downloads started, and successful shares.
          Your browser remembers the last visit date so it can count once per day, using UTC. A return
          means the same browser was here on an earlier day.
        </p>
        <p>
          Your browser sends just the event name to BannerDuo. The visit date stays on your device. These
          counts use no tracking cookies or visitor IDs. We respect Do Not Track and Global Privacy
          Control, and skip counting when browser storage is blocked.
        </p>
        <UsagePreference />
        <h2>Hosting and other services</h2>
        <p>
          The hosting provider handles normal web requests and may keep technical logs, including IP
          addresses. We use daily totals when a counter store is connected, kept for 90 days. Otherwise,
          the event name and day appear in the host’s runtime logs.
        </p>
        <p>
          Our server checks the public star count through Shields.io and GitHub. Following an external
          link, sending feedback, sharing a file or pasting a prompt into another service sends
          information to that service under its own privacy terms. GitHub issues are public.
        </p>
        <p>
          Questions? <a href={feedbackUrl}>Ask on GitHub</a> and leave out private details.
        </p>
      </main>
    </>
  )
}
