import Life from './life'

export default function Home() {
  return (
    <main>
      <h1 className="sr-only">Mills McIlroy</h1>
      <Life />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_center,transparent_55%,rgba(0,0,0,0.65)_100%)]"
      />
    </main>
  )
}
