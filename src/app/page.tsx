import { Editor } from '@/components/editor'
import { Intro, Guide } from '@/components/home'
export const metadata = { alternates: { canonical: '/' } }
export default function Home() {
  return (
    <Editor intro={<Intro />}>
      <Guide />
    </Editor>
  )
}
