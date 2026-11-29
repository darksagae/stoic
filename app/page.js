import ShopStyleHome from './components/library/ShopStyleHome';

export const metadata = {
  title: { absolute: 'Stoic Labs | Books & Notes for Baby to Senior 6' },
  description: 'Find books, notes, past papers and revision guides by class and subject. Nursery, Primary 1–7 and Senior 1–6 learning resources for the Ugandan national curriculum.',
  alternates: { canonical: '/' },
};

export default function Home() {
  return <ShopStyleHome />;
}
