import type { Metadata } from 'next'
import { SectionHead } from '@/components/brand/SectionHead'
import { CONTACT_EMAIL, OPERATOR, pageMetadata } from '@/lib/site/site'

export const metadata: Metadata = pageMetadata({
  title: 'Child safety standards',
  description: 'My Kolkata’s standards against child sexual abuse and exploitation, and how to report it.',
  path: '/child-safety',
})

const mail = <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>

export default function ChildSafetyPage() {
  return (
    <main className="mk-page mk-page-top">
      <div className="mk-wrap">
        <SectionHead level={1} title="Child safety standards" lede={<>These standards apply to My Kolkata, the website and the app, run by {OPERATOR}.</>} />

        <div className="mk-legal">
          <section aria-labelledby="rule">
            <h2 id="rule" className="mk-h3">What is never allowed</h2>
            <p>
              We do not tolerate child sexual abuse or exploitation (CSAE). Nobody may use My Kolkata to post, share or
              ask for child sexual abuse material, to groom, solicit or sextort a child, to traffic a child, to
              sexualise anyone under 18, or to link to any of these.
            </p>
          </section>
          <section aria-labelledby="adults">
            <h2 id="adults" className="mk-h3">Adults only</h2>
            <p>
              Accounts are for people 18 and over. Find your Ashtami date checks a date of birth and turns away anyone
              younger.
            </p>
          </section>
          <section aria-labelledby="report">
            <h2 id="report" className="mk-h3">How to report</h2>
            <ul>
              <li>On a story: choose &ldquo;Report&rdquo;.</li>
              <li>In Find your Ashtami date: report the person from their card or your chat.</li>
              <li>For anything else, with or without an account: write to {mail}.</li>
            </ul>
            <p>
              If a child is in immediate danger, call the police (112 in India) first. You can also report to the
              National Cyber Crime Reporting Portal at <a href="https://cybercrime.gov.in">cybercrime.gov.in</a> or
              CHILDLINE on 1098.
            </p>
          </section>
          <section aria-labelledby="action">
            <h2 id="action" className="mk-h3">What we do</h2>
            <p>
              A person reviews reports. We remove content and accounts that break these standards. When we learn of
              child sexual abuse material or exploitation, we keep what the law requires and report it to the
              authorities, as required by laws including India&apos;s Protection of Children from Sexual Offences Act.
            </p>
          </section>
          <section aria-labelledby="contact">
            <h2 id="contact" className="mk-h3">Point of contact</h2>
            <p>For child safety questions from the public, authorities or app stores: {mail}.</p>
          </section>
        </div>
      </div>
    </main>
  )
}
