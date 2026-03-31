import { Loader2Icon } from "lucide-react"
import { useEffect } from "react"


const Loading = () => {
  useEffect(() => {
    setTimeout(() => {
      window.location.href = "/"
    }, 5000);
  },[])

  return (
    <div className="h-screen flex flex-col">
      <div className="flex items-center justify-center flex-1">
        <Loader2Icon className="size-8 animate-spin text-indigo-400" /> 
      </div>
    </div>
  )
}

export default Loading