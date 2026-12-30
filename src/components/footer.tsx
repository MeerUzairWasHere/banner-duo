import Image from 'next/image'
import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { feedbackUrl, githubProfile, githubRepo } from '@/lib/github'
import styles from './site.module.css'

export function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={styles.wrap}>
        <div className={styles.credit}>
          <Link href="/" className="brand">
            <Image src="/logo.svg" width={24} height={24} unoptimized alt="" />
            BannerDuo
          </Link>
          <span>
            Made by{' '}
            <a href={githubProfile} target="_blank" rel="noreferrer">
              Meer Uzair
            </a>
          </span>
        </div>
        <nav aria-label="Footer">
          <Link href="/about">About</Link>
          <a href={githubRepo} target="_blank" rel="noreferrer">
            GitHub <ArrowUpRight />
          </a>
          <a href={feedbackUrl} target="_blank" rel="noreferrer">
            Feedback <ArrowUpRight />
          </a>
          <Link href="/privacy">Privacy</Link>
        </nav>
      </div>
    </footer>
  )
}
