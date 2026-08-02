import Image from "next/image";
import Link from "next/link";

export default function Home() {
  return (
    <main className="flex flex-col items-center justify-center gap-10 max-h-screen overflow-hidden">
      <div className=" max-w-4xl mx-auto pt-40 w-full">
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
          <div className="flex  items-center justify-center">
            <Link href="/new" className="px-4 py-1.5 bg-linear-to-t from-neutral-900 to-neutral-700 hover:from-neutral-800 hover:to-neutral-600 hover:outline-neutral-700 transition duration-300 text-white rounded-full outline-2 outline-neutral-800">
              Create Room
            </Link>

          </div>
        </div>

      </div>
      <div>
         <Image src="/hero-bg.jpg" alt="background-image" height={1000} width={1000} className="w-275 outline-12 rounded-md outline-neutral-100 " />
       </div>
   </main>
  );
}
