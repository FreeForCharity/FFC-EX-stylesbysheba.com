import type { Metadata } from 'next'
import { charityName, siteConfig, sitePath } from '@/lib/site.config'
import { pageMetadata } from '@/lib/pageMetadata'
import ContactDetails from '@/components/policy/ContactDetails'

export const metadata: Metadata = pageMetadata({
  title: 'Terms of Service',
  description: `Terms of Service for ${charityName}`,
  path: '/terms-of-service',
})

export default function TermsOfService() {
  return (
    <main id="main-content" className="pt-[130px] pb-[54px]">
      <div className="py-[27px] w-[90%] md:w-[80%] mx-auto">
        <div className="aria-font">
          {/* Effective Date */}
          <p className="text-[14px] text-[#666] pb-[10px] leading-[24px] font-[500]">
            <em>Effective Date: December 24, 2026</em>
          </p>

          {/* Main Title */}
          <h1 className="text-[30px] text-[#333] pb-[10px] leading-[1em] font-[500]">
            {charityName} Terms of Service
          </h1>

          {/* Empty spacing removed — use margin if needed */}

          {/* Introduction */}
          <h1 className="text-[30px] text-[#333] pb-[10px] leading-[1em] font-[500]">
            Introduction
          </h1>
          <p className="text-[14px] text-[#666] pb-[10px] leading-[24px] font-[500]">
            Welcome to {charityName}. These Terms of Service (“Terms”) govern your access to and use
            of this website and the services offered through it (collectively, “Services”), provided
            by {charityName} (“we,” “us,” or “our”). By accessing or using our Services, you agree
            to be bound by these Terms. If you do not agree to these Terms, please do not use our
            Services.
          </p>
          <p className="text-[14px] text-[#666] pb-[10px] leading-[24px] font-[500]">
            This website is provided through the free website program run by{' '}
            <a
              href={siteConfig.supportedBy.url}
              className="text-[#0062cc] underline"
              target="_blank"
              rel="noopener noreferrer"
            >
              {siteConfig.supportedBy.name}
            </a>
            . {siteConfig.supportedBy.name} supplies the hosting and infrastructure; {charityName}{' '}
            remains responsible for this site&apos;s content and for these Terms.{' '}
            {siteConfig.supportedBy.name}&apos;s own terms govern its separate services and are not
            incorporated into these Terms.
          </p>

          {/* Use of Services */}
          <h1 className="text-[30px] text-[#333] pb-[10px] leading-[1em] font-[500]">
            Use of Services
          </h1>

          <h2 className="text-[26px] text-[#333] pb-[10px] leading-[26px] font-[500]">
            Prohibited Activities
          </h2>
          <p className="text-[14px] text-[#666] pb-[10px] leading-[24px] font-[500]">
            You agree not to use our Services for any unlawful purpose or in any way that could
            harm, disable, overburden, or impair the Services. Prohibited activities include, but
            are not limited to:
          </p>
          <ul className="list-inside ml-[1.5em] space-y-[4px]">
            <li className="text-[14px] text-[#666] leading-[24px] font-[500]">
              Engaging in any activity that violates any applicable law or regulation.
            </li>
            <li className="text-[14px] text-[#666] leading-[24px] font-[500]">
              Transmitting any harmful or malicious code, viruses, or malware.
            </li>
            <li className="text-[14px] text-[#666] leading-[24px] font-[500]">
              Interfering with or disrupting the integrity or performance of our Services.
            </li>
            <li className="text-[14px] text-[#666] leading-[24px] font-[500]">
              Collecting or storing personal data about other users without their consent.
            </li>
            <li className="text-[14px] text-[#666] leading-[24px] font-[500]">
              Using the Services to solicit funds without {charityName}’s consent.
            </li>
          </ul>

          {/* Donations */}
          <h1 className="text-[30px] text-[#333] pb-[10px] leading-[1em] font-[500]">Donations</h1>
          <p className="text-[14px] text-[#666] pb-[10px] leading-[24px] font-[500]">
            All donations made to {charityName} are voluntary and generally non-refundable, except
            as our{' '}
            <a href={sitePath('/donation-policy/')} className="text-[#0062cc] underline">
              Donation Policy
            </a>{' '}
            says. By making a donation, you agree to that policy, which is incorporated by reference
            into these Terms.
          </p>

          {/* Payments */}
          <h1 className="text-[30px] text-[#333] pb-[10px] leading-[1em] font-[500]">Payments</h1>
          <p className="text-[14px] text-[#666] pb-[10px] leading-[24px] font-[500]">
            Appointments, travel fees and payment are explained in the{' '}
            <a href={sitePath('/faq/')} className="text-[#0062cc] underline">
              FAQ
            </a>{' '}
            and gift cards in the{' '}
            <a href={sitePath('/gift-card-terms/')} className="text-[#0062cc] underline">
              Gift Card Terms
            </a>
            .
          </p>

          {/* Intellectual Property */}
          <h1 className="text-[30px] text-[#333] pb-[10px] leading-[1em] font-[500]">
            Intellectual Property
          </h1>

          <h2 className="text-[26px] text-[#333] pb-[10px] leading-[26px] font-[500]">Ownership</h2>
          <p className="text-[14px] text-[#666] pb-[10px] leading-[24px] font-[500]">
            All content, trademarks, logos, and other intellectual property included in our Services
            are the property of {charityName} or its licensors. You agree not to use, reproduce,
            distribute, or create derivative works based on our intellectual property without our
            express written consent.
          </p>

          <h2 className="text-[26px] text-[#333] pb-[10px] leading-[26px] font-[500]">
            User Content
          </h2>
          <p className="text-[14px] text-[#666] pb-[10px] leading-[24px] font-[500]">
            By submitting content to our Services, you grant us a non-exclusive, worldwide,
            royalty-free, and transferable license to use, reproduce, distribute, prepare derivative
            works of, and display such content in connection with our Services.
          </p>

          {/* Privacy */}
          <h1 className="text-[30px] text-[#333] pb-[10px] leading-[1em] font-[500]">Privacy</h1>
          <p className="text-[14px] text-[#666] pb-[10px] leading-[24px] font-[500]">
            Your privacy is important to us. Please review our{' '}
            <a href={sitePath('/privacy-policy/')} className="text-[#0062cc] underline">
              Privacy Policy
            </a>
            , which describes how we collect, use, and disclose information about you.
          </p>

          {/* Third-Party Links */}
          <h1 className="text-[30px] text-[#333] pb-[10px] leading-[1em] font-[500]">
            Third-Party Links
          </h1>
          <p className="text-[14px] text-[#666] pb-[10px] leading-[24px] font-[500]">
            Our Services may contain links to third-party websites or services that are not owned or
            controlled by {charityName}. We are not responsible for the content, privacy policies,
            or practices of any third-party websites or services. You acknowledge and agree that{' '}
            {charityName} shall not be liable for any damages or loss caused by or in connection
            with your use of any third-party websites or services.
          </p>

          {/* Disclaimer of Warranties */}
          <h1 className="text-[30px] text-[#333] pb-[10px] leading-[1em] font-[500]">
            Disclaimer of Warranties
          </h1>
          <p className="text-[14px] text-[#666] pb-[10px] leading-[24px] font-[500]">
            Our Services are provided on an “as is” and “as available” basis. {charityName} makes no
            representations or warranties of any kind, express or implied, regarding the use or the
            results of our Services in terms of accuracy, reliability, or otherwise. We disclaim all
            warranties, express or implied, including, but not limited to, implied warranties of
            merchantability, fitness for a particular purpose, and non-infringement.
          </p>

          {/* Limitation of Liability */}
          <h1 className="text-[30px] text-[#333] pb-[10px] leading-[1em] font-[500]">
            Limitation of Liability
          </h1>
          <p className="text-[14px] text-[#666] pb-[10px] leading-[24px] font-[500]">
            To the fullest extent permitted by law, {charityName} shall not be liable for any
            indirect, incidental, special, consequential, or punitive damages, or any loss of
            profits or revenues, whether incurred directly or indirectly, or any loss of data, use,
            goodwill, or other intangible losses, resulting from:
          </p>
          <ul className="list-inside ml-[1.5em] space-y-[4px]">
            <li className="text-[14px] text-[#666] leading-[24px] font-[500]">
              Your use of or inability to use our Services.
            </li>
            <li className="text-[14px] text-[#666] leading-[24px] font-[500]">
              Any unauthorized access to or use of our servers and/or any personal information
              stored therein.
            </li>
            <li className="text-[14px] text-[#666] leading-[24px] font-[500]">
              Any interruption or cessation of transmission to or from our Services.
            </li>
            <li className="text-[14px] text-[#666] leading-[24px] font-[500]">
              Any bugs, viruses, trojan horses, or the like that may be transmitted to or through
              our Services by any third party.
            </li>
          </ul>

          {/* Indemnification */}
          <h1 className="text-[30px] text-[#333] pb-[10px] leading-[1em] font-[500]">
            Indemnification
          </h1>
          <p className="text-[14px] text-[#666] pb-[10px] leading-[24px] font-[500]">
            You agree to indemnify, defend, and hold harmless {charityName}, its owner, employees,
            and agents, from and against any and all claims, liabilities, damages, losses, and
            expenses, including reasonable attorneys’ fees, arising out of or in any way connected
            with your access to or use of our Services, or your violation of these Terms.
          </p>

          {/* Governing Law */}
          <h1 className="text-[30px] text-[#333] pb-[10px] leading-[1em] font-[500]">
            Governing Law
          </h1>
          <p className="text-[14px] text-[#666] pb-[10px] leading-[24px] font-[500]">
            These Terms shall be governed by and construed in accordance with the laws of the United
            States and the Commonwealth of Virginia, without regard to its conflict of law
            principles.
          </p>

          {/* Changes to Terms */}
          <h1 className="text-[30px] text-[#333] pb-[10px] leading-[1em] font-[500]">
            Changes to Terms
          </h1>
          <p className="text-[14px] text-[#666] pb-[10px] leading-[24px] font-[500]">
            We reserve the right to modify these Terms at any time. If we make changes, we will
            provide notice by updating the date at the top of these Terms and posting the modified
            Terms on our website. Your continued use of our Services after the effective date of the
            modified Terms will constitute your acceptance of the changes.
          </p>

          {/* Termination */}
          <h1 className="text-[30px] text-[#333] pb-[10px] leading-[1em] font-[500]">
            Termination
          </h1>
          <p className="text-[14px] text-[#666] pb-[10px] leading-[24px] font-[500]">
            We may terminate or suspend your access to our Services, without prior notice or
            liability, for any reason, including, without limitation, if you breach these Terms.
            Upon termination, your right to use our Services will immediately cease.
          </p>

          {/* Contact Us */}
          <h1 className="text-[30px] text-[#333] pb-[10px] leading-[1em] font-[500]">Contact Us</h1>
          <p className="text-[14px] text-[#666] pb-[10px] leading-[24px] font-[500]">
            If you have any questions about these Terms, please contact us at:
          </p>
          <ContactDetails />
          <p className="text-[14px] text-[#666] pb-[10px] leading-[24px] font-[500] pt-[10px]">
            Thank you for visiting {charityName}.
          </p>
        </div>
      </div>
    </main>
  )
}
