import { Link, useParams } from 'react-router-dom';
import Breadcrumbs from '../components/Breadcrumbs';

/**
 * Plain-language policy pages. A storefront that explains delivery, returns and
 * what happens to card data is easier to trust than one that hides it.
 */
const TOPICS = {
  delivery: {
    title: 'Delivery information',
    sections: [
      {
        heading: 'How much does delivery cost?',
        body: 'Standard delivery is free on orders over $50. Below that it is a flat $4.99, shown in your basket before you pay.',
      },
      {
        heading: 'How long does it take?',
        body: 'Orders are estimated to arrive three working days after they are placed. The date is shown on your order page and updates as the order moves through packing and dispatch.',
      },
      {
        heading: 'Can I track my order?',
        body: 'Yes. Every order has a tracking timeline showing when it was placed, prepared, dispatched, out for delivery and delivered. You can see it under Your orders.',
      },
      {
        heading: 'Where do you deliver?',
        body: 'This is a demonstration shop, so no parcel is actually dispatched. You can enter any address and the order will behave exactly as a real one would.',
      },
    ],
  },
  returns: {
    title: 'Returns and refunds',
    sections: [
      {
        heading: 'Can I cancel an order?',
        body: 'You can cancel yourself at any point before the order is dispatched, from the order page. Everything in the order goes straight back into stock.',
      },
      {
        heading: 'What if it has already shipped?',
        body: 'Once an order is marked as dispatched the cancel button disappears, because the parcel is on its way. In a real shop you would return it after delivery instead.',
      },
      {
        heading: 'How long do I have to return something?',
        body: 'Thirty days from delivery. The item should be unused and in its original packaging.',
      },
      {
        heading: 'When do I get my money back?',
        body: 'Refunds are issued to the original payment method once the return is received, normally within five working days.',
      },
    ],
  },
  payments: {
    title: 'Payment and security',
    sections: [
      {
        heading: 'How can I pay?',
        body: 'By card, or with cash on delivery if you would rather pay when the parcel arrives.',
      },
      {
        heading: 'Do you store my card number?',
        body: 'No. We keep only the last four digits and the card network, which is what appears on your receipt. The full number, the expiry date and the security code are never written to the database.',
      },
      {
        heading: 'Is my password safe?',
        body: 'Passwords are hashed with bcrypt before they are stored, so nobody, including us, can read them. Signing in issues a token that your browser keeps.',
      },
      {
        heading: 'Is this a real shop?',
        body: 'No. Payments are simulated and nothing is dispatched. Orders, stock levels and reviews are genuinely stored, so the shop behaves like the real thing.',
      },
    ],
  },
  contact: {
    title: 'Contact us',
    sections: [
      {
        heading: 'Questions about an order',
        body: 'Open the order from Your orders. The timeline shows exactly where it is, and any note added by our team appears there too.',
      },
      {
        heading: 'Problems with the site',
        body: 'This storefront is a demonstration project built with Spring Boot and React. There is no support desk behind it.',
      },
      {
        heading: 'Account help',
        body: 'You can change your name, phone number, photo and password from Your account, and manage delivery addresses in the address book.',
      },
    ],
  },
};

export default function Help() {
  const { topic } = useParams();
  // Object.hasOwn, so /help/constructor cannot resolve to an inherited function.
  const content = topic && Object.hasOwn(TOPICS, topic) ? TOPICS[topic] : null;

  if (!content) {
    return (
      <div>
        <Breadcrumbs trail={[{ label: 'Home', to: '/' }, { label: 'Help' }]} />
        <h1 className="mb-4 text-2xl font-bold tracking-tight text-ink-900">Help</h1>
        <ul className="grid gap-3 sm:grid-cols-2">
          {Object.entries(TOPICS).map(([key, t]) => (
            <li key={key}>
              <Link to={'/help/' + key} className="panel block p-4 transition hover:shadow-pop">
                <span className="font-semibold text-ink-900">{t.title}</span>
                <span className="mt-0.5 block text-sm text-ink-600">{t.sections[0].heading}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl">
      <Breadcrumbs
        trail={[{ label: 'Home', to: '/' }, { label: 'Help', to: '/help' }, { label: content.title }]}
      />
      <h1 className="mb-6 text-2xl font-bold tracking-tight text-ink-900">{content.title}</h1>
      <div className="panel divide-y divide-ink-200">
        {content.sections.map((s) => (
          <section key={s.heading} className="p-5">
            <h2 className="font-semibold text-ink-900">{s.heading}</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-700">{s.body}</p>
          </section>
        ))}
      </div>
      <p className="mt-6 text-sm">
        <Link to="/help" className="link">
          All help topics
        </Link>
      </p>
    </div>
  );
}
