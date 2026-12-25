
import Link from "next/link";

export default function Home() {
  return (
    <main className="flex flex-1 items-center justify-center px-6 py-16">
      <div className="flex w-full max-w-5xl flex-col items-center gap-8 px-4 py-16 text-center bg-[radial-gradient(closest-side,var(--color-cream)_45%,rgb(228_226_211/0.85)_70%,transparent)]">
        <span className="rise -rotate-2 rounded-md bg-leaf px-4 py-2.5 font-serif text-xs font-semibold italic text-stone-100">
          Gone when the timer ends, for real!
        </span>

        <h1 className="rise halo max-w-3xl text-balance font-serif text-5xl font-bold italic leading-[1.05] sm:text-6xl [animation-delay:0.12s]">
          Private Chats That Vanish on Your Timer
          <span className="mt-3 block text-2xl font-semibold sm:text-3xl">
            No history, no worries—just chat
          </span>
        </h1>

        <p className="rise halo max-w-lg text-[15px] leading-relaxed text-stone-700 [animation-delay:0.24s]">
          Pick anywhere from 1 minute to 24 hours, then every message is wiped—no
          history, no backups, no traces. Just fast, private conversations.
        </p>

        <div className="rise [animation-delay:0.36s]">
          <Link href="/new" className="sticker inline-block bg-sun px-6 py-3 text-sm">
            Create Room
          </Link>
        </div>
      </div>
    </main>
  );
}
