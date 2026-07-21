import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen max-w-4xl mx-auto pt-5 w-full">
      <div className="flex flex-col items-center justify-center gap-8 mt-40">
        <h1 className="text-5xl flex flex-col items-center justify-center font-normal text-shadow-x tracking-tight">
          <span>Private Chats That Vanish in 10 Minutes</span>
          <span>No history, no worries—just chat</span>
        </h1>

        <p className="text-neutral-500 text-md flex flex-col items-center justify-center">
          <span>
            Every message auto-destructs after 10 minutes—no history, no backups,
          </span>
          <span>
            no traces. Just fast, secure conversations built for true privacy.
          </span>
        </p>
        <div className="flex gap-5 items-center justify-center">
          <Link href="/new" className="px-4 py-1.5 bg-linear-to-t from-emerald-900 to-emerald-700 hover:from-emerald-800 hover:to-emerald-600 hover:outline-emerald-700 transition duration-300 text-white rounded-full outline-2 outline-emerald-800">
            Create Room
          </Link>
          <Link href="/join" className="px-4 py-1.5 bg-linear-to-t from-neutral-200 to-neutral-100 hover:from-neutral-300 hover:to-neutral-200 hover:outline-neutral-300 transition duration-300 text-neutral-900 rounded-full outline-2 outline-neutral-200">
            Join Room
          </Link>
        </div>
      </div>
    </main>
  );
}
