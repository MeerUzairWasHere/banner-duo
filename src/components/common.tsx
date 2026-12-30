'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import Image from 'next/image'
import { useState, type ReactNode } from 'react'
import {
  CloudCheck,
  CloudOff,
  Menu,
  PenLine,
  LayoutGrid,
  Ruler,
  X,
  Check,
  Search,
  Settings2,
  Play,
  Users,
  ImageIcon,
} from 'lucide-react'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from './ui/dialog'
import { GitHubStar } from './github'
import { useStudio } from '@/lib/studio'
import { type Preset } from '@/lib/catalog'

export function Header({ children }: { children?: ReactNode }) {
  const path = usePathname()
  const [menu, toggle] = useState(false)
  const { local } = useStudio()
  const sections = [
    ['/', 'Editor', PenLine],
    ['/gallery', 'Gallery', LayoutGrid],
    ['/sizes', 'Size guide', Ruler],
  ] as const
  return (
    <header className="top">
      <Link href="/" className="brand" aria-label="BannerDuo home">
        <Image src="/logo.svg" width={34} height={34} alt="" unoptimized />
        BannerDuo
      </Link>
      <nav className={menu ? 'open' : ''} aria-label="Main">
        {sections.map(([href, label, Icon]) => (
          <Link
            key={href}
            href={href}
            onClick={() => toggle(false)}
            aria-current={
              (href === '/' ? !['/gallery', '/sizes'].includes(path) : path === href)
                ? 'page'
                : undefined
            }
          >
            <Icon size={17} />
            {label}
          </Link>
        ))}
      </nav>
      <div className="actions">
        <GitHubStar />
        <span
          title={local ? 'Draft and favorites stay in this browser.' : 'Device storage is unavailable.'}
          className="saved"
        >
          {local ? <CloudCheck size={17} /> : <CloudOff size={17} />}
          {local ? 'Saved locally' : 'Session only'}
        </span>
        {children ?? (
          <Link className="primary" href="/">
            <PenLine size={16} />
            <span className="max-[361px]:sr-only">Open editor</span>
          </Link>
        )}
        <button
          className="icon menu"
          aria-expanded={menu}
          aria-label="Navigation"
          onClick={() => toggle(!menu)}
        >
          {menu ? <X /> : <Menu />}
        </button>
      </div>
      {menu && <button aria-label="Close menu" className="menu-overlay" onClick={() => toggle(false)} />}
    </header>
  )
}
export function Modal({
  title,
  description,
  children,
  close,
  wide = false,
}: {
  title: string
  description: string
  children: ReactNode
  close: () => void
  wide?: boolean
}) {
  return (
    <Dialog
      open
      onOpenChange={(v) => {
        if (!v) close()
      }}
    >
      <DialogContent className={'modal ' + (wide ? 'wide' : '')}>
        <div>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription className="mt-2">{description}</DialogDescription>
        </div>
        {children}
      </DialogContent>
    </Dialog>
  )
}
export function SearchBox({
  value,
  onChange,
  placeholder,
}: {
  value: string
  onChange: (v: string) => void
  placeholder: string
}) {
  return (
    <div className="field search">
      <Search size={17} />
      <input
        type="search"
        aria-label={placeholder}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  )
}
export function PlatformIcon({ p }: { p: Preset }) {
  const id = p.id.split('-')[0]
  if (id === 'custom') return <Settings2 size={19} />
  const popular: Record<string, ReactNode> = {
    linkedin: 'in',
    facebook: 'f',
    teams: 'T',
    x: '𝕏',
    youtube: <Play size={12} fill="white" />,
  }
  return (
    <span aria-hidden className={'platform-icon ' + id}>
      {popular[id] ?? (p.phase === 'related' ? <ImageIcon size={15} /> : <Users size={15} />)}
    </span>
  )
}
export function Choice({
  selected,
  children,
  onClick,
}: {
  selected: boolean
  children: ReactNode
  onClick: () => void
}) {
  return (
    <button className="option" aria-pressed={selected} onClick={onClick}>
      {children}
      {selected && <Check className="accent" size={17} />}
    </button>
  )
}
