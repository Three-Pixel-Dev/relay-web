import { Link, useParams } from "react-router"

import { Spin } from "@/components/common/spin"
import { cardClass, protoBtn, protoChip } from "@/lib/proto"
import { useAdminSubscriberDetailQuery } from "@/shared/queries/admin.query"
import { formatDate } from "@/util/format"

const STATUS_VARIANT: Record<string, "mint" | "sun" | "default"> = {
  ACTIVE: "mint",
  TRIALING: "sun",
}

export function AdminSubscriberDetailPage() {
  const { userId = "" } = useParams()
  const { data, isLoading } = useAdminSubscriberDetailQuery(userId)

  if (isLoading || !data) return <Spin />

  return (
    <>
      <div className="mb-[18px] flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[13px] text-muted-foreground">Subscriber #{data.userId}</p>
          <h1 className="text-[30px]">{data.name || data.email}</h1>
          <p className="mt-1 text-[13px] text-muted-foreground">{data.email}</p>
        </div>
        <Link to="/admin/subscribers" className={protoBtn({ variant: "ghost" })}>
          Back to subscribers
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-4 max-md:grid-cols-1">
        <div className={cardClass}>
          <h3>Current subscription</h3>
          <p className="mt-2.5 text-[13.5px]">
            Plan <b>{data.current.plan || "—"}</b> · Status{" "}
            <span className={protoChip({ variant: STATUS_VARIANT[data.current.status] ?? "default" })}>
              {data.current.status}
            </span>
          </p>
          <p className="mt-1.5 text-[13px] text-muted-foreground">
            Period ends {data.current.currentPeriodEnd ? formatDate(data.current.currentPeriodEnd) : "—"}
            {data.current.cancelAtPeriodEnd ? " · cancels at period end" : ""}
          </p>
        </div>
        <div className={cardClass}>
          <h3>Account</h3>
          <p className="mt-2.5 text-[13.5px]">
            Joined {data.joinedAt ? formatDate(data.joinedAt) : "—"} ·{" "}
            {data.googleLinked ? "Google-linked" : "Email account"}
          </p>
          <p className="mt-1.5 text-[13px] text-muted-foreground">
            {data.history.length} subscription record{data.history.length === 1 ? "" : "s"}
          </p>
        </div>
      </div>
      <div className={cardClass + " mt-4"}>
        <h3>Billing history</h3>
        {data.history.length ? (
          <table className="mt-2.5 w-full border-collapse text-[13.5px]">
            <thead>
              <tr>
                <th className="border-b border-border px-2.5 py-2 text-left font-semibold text-muted-foreground">Created</th>
                <th className="border-b border-border px-2.5 py-2 text-left font-semibold text-muted-foreground">Plan</th>
                <th className="border-b border-border px-2.5 py-2 text-left font-semibold text-muted-foreground">Status</th>
                <th className="border-b border-border px-2.5 py-2 text-left font-semibold text-muted-foreground">Period end</th>
                <th className="border-b border-border px-2.5 py-2 text-left font-semibold text-muted-foreground">Canceled</th>
              </tr>
            </thead>
            <tbody>
              {data.history.map((item) => (
                <tr key={item.subscriptionId}>
                  <td className="border-b border-border p-2.5">
                    {item.createdAt ? formatDate(item.createdAt) : "—"}
                  </td>
                  <td className="border-b border-border p-2.5">{item.plan}</td>
                  <td className="border-b border-border p-2.5">{item.status}</td>
                  <td className="border-b border-border p-2.5">
                    {item.currentPeriodEnd ? formatDate(item.currentPeriodEnd) : "—"}
                  </td>
                  <td className="border-b border-border p-2.5">
                    {item.canceledAt ? formatDate(item.canceledAt) : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="mt-2.5 text-[13px] text-muted-foreground">No subscription records.</p>
        )}
      </div>
    </>
  )
}
