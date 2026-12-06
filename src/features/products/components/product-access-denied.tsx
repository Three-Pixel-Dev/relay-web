import { Lock } from "lucide-react"
import { Link } from "react-router"

import { ROUTES } from "@/constants/routes"
import { cardClass, protoBtn } from "@/lib/proto"
import { cn } from "@/lib/utils"

export function ProductAccessDenied() {
  return (
    <div className="mx-auto my-12 max-w-md">
      <div className={cn(cardClass, "flex flex-col items-center p-8 text-center")}>
        <div className="mb-3 grid size-11 place-items-center rounded-full bg-secondary text-muted-foreground">
          <Lock className="size-5" />
        </div>
        <h1 className="text-xl font-bold">You don’t have access</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          This link belongs to another account or is no longer available.
        </p>
        <Link to={ROUTES.products} className={cn(protoBtn(), "mt-5")}>
          Back to your products
        </Link>
      </div>
    </div>
  )
}
