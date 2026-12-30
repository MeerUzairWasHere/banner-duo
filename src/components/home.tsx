import Link from 'next/link'
import { ArrowDown, ArrowRight, ArrowUp, ArrowUpRight, MousePointer2, Plus } from 'lucide-react'
import { gallery, presets } from '@/lib/catalog'
import { feedbackUrl } from '@/lib/github'
import { ElementIcon } from './element-icon'
import styles from './site.module.css'

export function Intro() {
  return (
    <div className={styles.intro}>
      <div className={styles.tagline}>
        <ElementIcon name="Sparkles" />
        Two lines. <span>One impression.</span>
      </div>
      <p>
        Free forever <span>·</span> No sign-up <span>·</span> No watermark
      </p>
      <a href="#how-it-works">
        How it works <ArrowDown size={15} />
      </a>
    </div>
  )
}

function SizeSample() {
  return (
    <div className={styles.sizes} aria-hidden="true">
      <span>in</span>
      <div className={styles.measure}>1584 × 396</div>
      <MousePointer2 fill="currentColor" />
    </div>
  )
}

export function DesignSample() {
  return (
    <div className={styles.design} aria-hidden="true">
      <div className="Dusk">
        <ElementIcon name="Sparkles" />
        <span>
          golden hour
          <small>
            my favorite <b>deadline.</b>
          </small>
        </span>
      </div>
    </div>
  )
}

function PreviewSample() {
  return (
    <div className={styles.devices} aria-hidden="true">
      <div>
        <span className="Ocean" />
      </div>
      <div>
        <span className="Ocean" />
      </div>
    </div>
  )
}

const questions = [
  [
    'Is BannerDuo free?',
    'Yes. You can use the editor, all gallery designs and full-size downloads for free. You don’t need an account, and your banner has no watermark.',
  ],
  [
    'How do I keep text clear of my profile picture?',
    'Turn on Safe area and switch between the available device previews. Keep important text inside the guides. Crops are estimates, so check the result on your profile after uploading.',
  ],
  [
    'Can I use my own dimensions?',
    'Open the size menu above the preview and choose Custom size. Enter a width and height in pixels. Each side can be 64 to 8,192 pixels, up to 16 million pixels in total.',
  ],
  [
    'What gets included in the download?',
    'Full image shows the artwork you’ll get. The profile picture, name, device frame and guides stay out of the file. Choose PNG for crisp text or JPG for a smaller file in Download settings.',
  ],
  [
    'Where does my draft go?',
    'Your browser saves the current draft and favorites on this device when local storage is available. Use Reset to delete the draft. Your preview photo stays in memory and disappears on reload.',
  ],
  [
    'How do I use my own AI writing tool?',
    'Choose Copy prompt, fill in your topic and paste the prompt into your preferred writing tool. Bring the two-line suggestions back with Paste ideas and choose one to try.',
  ],
] as const

export function Guide() {
  return (
    <div className={styles.guide}>
      <div className={styles.wrap}>
        <section id="how-it-works" className={styles.features}>
          <h2>How it works</h2>
          <div className={styles.steps}>
            <div>
              <SizeSample />
              <h3>Choose your size</h3>
              <p>
                Pick a preset for LinkedIn, YouTube, X or another platform. Switch sizes without retyping
                your text.
              </p>
              <Link href="/sizes">
                Browse all {presets.length} sizes <ArrowRight />
              </Link>
            </div>
            <div>
              <DesignSample />
              <h3>Make it yours</h3>
              <p>
                Write two lines or start with a template. Highlight a phrase, swap the background and add
                a hand-drawn accent.
              </p>
              <Link href="/gallery">
                Explore {gallery.length} designs <ArrowRight />
              </Link>
            </div>
            <div>
              <PreviewSample />
              <h3>Check the crop</h3>
              <p>
                See how your banner looks on different screens. Adjust the text around your avatar, then
                save a full-size PNG or JPG.
              </p>
              <a href="#editor">
                Back to the editor <ArrowUp />
              </a>
            </div>
          </div>
        </section>
        <section className={styles.faq} id="faq">
          <div>
            <h2>Frequently asked questions</h2>
            <a href={feedbackUrl} target="_blank" rel="noreferrer">
              Ask on GitHub <ArrowUpRight />
            </a>
          </div>
          <div>
            {questions.map(([question, answer]) => (
              <details key={question}>
                <summary>
                  {question} <Plus size={18} />
                </summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
