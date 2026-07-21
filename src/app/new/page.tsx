"use client"
import { useState } from "react"


export default function NewPage() {
  const [username, setUsername] = useState("")
  return (
    <main className="flex flex-col min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-md mx-auto flex flex-col justify-center gap-5 ">
        <div className="space-y-2">
          <label className="flex items-center text-neutra-800">Your Identity</label>
          <div className="flex items-center gap-3">
            <div className="flex-1 bg-neutral-100 border-2 border-neutral-200 p-3 text-sm text-neutral-700 rounded-full">
              {username}
            </div>
          </div>
        </div>
        <button className="px-4 py-1.5 cursor-pointer  bg-linear-to-t from-emerald-900 to-emerald-700 hover:from-emerald-800 hover:to-emerald-600 hover:outline-emerald-700 transition duration-300 text-white rounded-full outline-2 outline-emerald-800">
          create secure room
        </button>

      </div>
    </main>
  )
}
