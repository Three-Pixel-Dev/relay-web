import { ExternalLink, Search } from "lucide-react"
import { useState } from "react"
import { Link } from "react-router"

import { Spin } from "@/components/common/spin"
import { cardClass, fieldClass, protoBtn, protoChip } from "@/lib/proto"
import { useAdminMetricsQuery, useAdminSubscribersQuery } from "@/shared/queries/admin.query"
import { formatDate } from "@/util/format"

const STATUS_VARIANT: Record<string, "mint" | "sun" | "default"> = {
  ACTIVE: "mint",
  TRIALING: "sun",
}

export function AdminPage() {
  const [query, setQuery] = useState("")
  const [status, setStatus] = useState("all")
  const [page, setPage] = useState(0)
  const { data: metrics } = useAdminMetricsQuery()
  const { data, isLoading } = useAdminSubscribersQuery({
    q: query || undefined,
    status: status !== "all" ? status : undefined,
    page,
    size: 25,
  })

  return (
    <>
      <h1 className="text-[30px]">Admin</h1>
      <p className="mb-[18px] text-muted-foreground">Subscribers and platform KPIs.</p>

      {metrics ? (
        <div className="mb-[18px] grid grid-cols-4 gap-2.5 max-md:grid-cols-2">
          <Metric label="Subscribers" value={String(metrics.subscribers)} />
          <Metric label="Products built (30d)" value={String(metrics.productsBuilt)} />
          <Metric label="From sources" value={metrics.fromSourcesRate} />
          <Metric label="Listed" value={metrics.listedRate} />
        </div>
      ) : null}

      <div className={cardClass}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3>Subscribers</h3>
          {data ? (
            <div className="flex flex-wrap gap-1.5">
              <span className={protoChip({ variant: "mint" })}>{data.summary.active} active</span>
              <span className={protoChip()}>{data.summary.total} total</span>
            </div>
          ) : null}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              className={fieldClass + " pl-8"}
              placeholder="Search name or email"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                setPage(0)
              }}
            />
          </div>
          <select
            className={fieldClass + " w-auto"}
            value={status}
            onChange={(e) => {
              setStatus(e.target.value)
              setPage(0)
            }}
          >
            <option value="all">All statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="TRIALING">Trialing</option>
            <option value="PAST_DUE">Past due</option>
            <option value="CANCELED">Canceled</option>
            <option value="EXPIRED">Expired</option>
          </select>
        </div>
        {isLoading || !data ? (
          <div className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
            <Spin /> Loading…
          </div>
        ) : data.items.length === 0 ? (
          <p className="mt-4 text-[13px] text-muted-foreground">No subscribers match.</p>
        ) : (
          <table className="mt-3.5 w-full border-collapse text-[13.5px]">
            <thead>
              <tr>
                <th className="border-b border-border px-2.5 py-2 text-left font-semibold text-muted-foreground">User</th>
                <th className="border-b border-border px-2.5 py-2 text-left font-semibold text-muted-foreground">Plan</th>
                <th className="border-b border-border px-2.5 py-2 text-left font-semibold text-muted-foreground">Status</th>
                <th className="border-b border-border px-2.5 py-2 text-left font-semibold text-muted-foreground">Joined</th>
                <th className="border-b border-border px-2.5 py-2" />
              </tr>
            </thead>
            <tbody>
              {data.items.map((row) => (
                <tr key={row.userId}>
                  <td className="border-b border-border p-2.5">
                    <b>{row.name || "—"}</b>
                    <span className="block text-xs text-muted-foreground">{row.email}</span>
                  </td>
                  <td className="border-b border-border p-2.5">{row.plan || "—"}</td>
                  <td className="border-b border-border p-2.5">
                    <span className={protoChip({ variant: STATUS_VARIANT[row.status] ?? "default" })}>
                      {row.status}
                    </span>
                  </td>
                  <td className="border-b border-border p-2.5">{row.joinedAt ? formatDate(row.joinedAt) : "—"}</td>
                  <td className="border-b border-border p-2.5 text-right">
                    <Link to={`/admin/subscribers/${row.userId}`} className={protoBtn({ variant: "soft" })}>
                      View <ExternalLink className="size-3" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {data && data.totalPages > 1 ? (
          <div className="mt-3 flex items-center justify-between">
            <span className="text-xs text-muted-foreground">
              Page {data.page + 1} of {data.totalPages} · {data.total} total
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                className={protoBtn({ variant: "ghost" })}
                disabled={page === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
              >
                Previous
              </button>
              <button
                type="button"
                className={protoBtn({ variant: "ghost" })}
                disabled={page >= data.totalPages - 1}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </>
  )
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border bg-card px-3.5 py-3">
      <span className="mb-0.5 block text-xs text-muted-foreground">{label}</span>
      <b className="text-[22px] tracking-tight">{value}</b>
    </div>
  )
}

