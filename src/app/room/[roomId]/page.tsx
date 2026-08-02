"use client"

import { IconCopy, IconCheck } from "@tabler/icons-react"
import { useParams } from "next/navigation"
import { useState } from "react"

function formatTimeRemaining(seconds: number) {
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${mins}:${secs.toString().padStart(2,"0")}`
}


const Page = () => {
  const [copy, setCopy] = useState(false)
  const [timeRemaining, setTimeRemaining] = useState<number | null>(12)

  const copyLink = () => {
    const url = window.location.href
    navigator.clipboard.writeText(url)
    setCopy(true)
    setTimeout(() => {
      setCopy(false)
    },2000)
  }

  const params = useParams()
  const roomId = params.roomId as string
  return <main className="bg-neutral-100">
    <div className="bg-neutral-50 h-screen max-w-4xl mx-auto border-x border-neutral-200">
      <header className="p-4 flex items-center justify-between border-b border-neutral-200">
        <div className="flex items-center gap-4">
          <div className="flex flex-col">
            <span className="text-xs  text-shadow-2xs text-neutral-800">ROOM ID</span>
            <div className="flex items-center justify-between gap-2">
              <span className="text-neutral-800 text-lg font-normal">{roomId}</span>
              <button onClick={copyLink}>
                {copy ? (<IconCheck className="text-green-600 font-semibold "/>) : (
                 <IconCopy className="text-neutral-500 font-semibold cursor-pointer " />
                )}
              </button>
            </div>
          </div>
          <div className="bg-neutral-300 h-8 w-px" />
          <div className="flex flex-col">
            <span className="text-xs  text-shadow-2xs text-neutral-800 uppercase">Self-Destruct</span>
            <span className={`text-green-500 text-lg font-normal flex items-center gap-2 ${timeRemaining !== null && timeRemaining < 60 ? "text-red-500" : "text-blue-500"}`}>
              {timeRemaining !== null  ? formatTimeRemaining(timeRemaining) : "__:__"}
            </span>
          </div>
        </div>
        <button className="px-3 py-1.5 text-white cursor-pointer text-shadow-sm transition duration-300 font-medium rounded-full outline-2 outline-rose-600 bg-gradient-to-t from-rose-500 to-rose-700 hover:from-red-500 hover:to-red-700 hover:outline-red-600">
          Destroy now
        </button>  </header>
    </div>

  </main>
}

export default Page
