import { useNavigate } from "react-router-dom"
import LeaderboardHeader from "./LeaderboardHeader"
import LeaderboardStatcard from "./LeaderboardStatcard"
import LeaderboardOrders from "./LeaderboardOrders"
import { useOrders } from "@/hooks/useOrders"

const Leaderboard = () => {
  const navigate = useNavigate()
  const { orders, loading, error } = useOrders()

  return (
<section className="bg-[color:var(--vs-color-surface-canvas)] px-[var(--vs-space-3)] py-[var(--vs-space-4)] sm:px-[var(--vs-space-4)] sm:py-[var(--vs-space-5)] lg:px-[var(--vs-space-6)] lg:py-[var(--vs-space-6)] min-h-screen">
<LeaderboardHeader/>
{error ? (
  <div role="alert" className="mt-[var(--vs-space-4)] rounded-[var(--vs-radius-xl)] border border-[color:var(--vs-color-status-error-border)] bg-[color:var(--vs-color-status-error-surface)] p-[var(--vs-space-4)] text-sm text-[color:var(--vs-color-status-error-text)]">
    Impossible de charger les commandes : {error}
  </div>
) : (
  <>
    <LeaderboardStatcard orders={orders}/>
    <LeaderboardOrders
      orders={orders}
      loading={loading}
      onOrderClick={(storeOrderId) => navigate(`/dashboard/leaderboard/orders/${storeOrderId}`)}
    />
  </>
)}
</section>
  )
}

export default Leaderboard