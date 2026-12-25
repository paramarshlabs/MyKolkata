import type { Metadata } from 'next'
import Link from 'next/link'
import { SectionHead } from '@/components/brand/SectionHead'
import { CONTACT_EMAIL, OPERATOR, pageMetadata } from '@/lib/site/site'

export const metadata: Metadata = pageMetadata({
  title: 'Delete your account',
  description: 'How to delete your My Kolkata account and the data kept with it.',
  path: '/delete-account',
})

const mail = <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>

export default function DeleteAccountPage() {
  return (
    <main className="mk-page mk-page-top">
      <div className="mk-wrap">
        <SectionHead level={1} title="Delete your account" lede={<>For the My Kolkata website and app, run by {OPERATOR}. Deleting is permanent.</>} />

        <div className="mk-legal">
          <section aria-labelledby="yourself">
            <h2 id="yourself" className="mk-h3">Delete it yourself</h2>
            <p>
              In the app or on the website, sign in, open <Link href="/profile">your profile</Link>, choose
              &ldquo;Delete account&rdquo; and confirm. It happens straight away.
            </p>
          </section>
          <section aria-labelledby="ask">
            <h2 id="ask" className="mk-h3">Or ask us</h2>
            <p>Write to {mail} from the address you sign in with. We&apos;ll delete it and reply within 30 days.</p>
          </section>
          <section aria-labelledby="what">
            <h2 id="what" className="mk-h3">What is deleted, and what stays</h2>
            <ul>
              <li>Deleted: your account, name, email address and photos, your stories, your Ashtami date card, swipes, matches and chats, a saved Pujo, and map pin reports.</li>
              <li>Kept: reports about abuse, for up to 180 days, and blocks, so deleting an account is not a way out of one.</li>
              <li>Our providers&apos; security and server logs expire on their own schedules.</li>
            </ul>
          </section>
        </div>
      </div>
    </main>
  )
}
