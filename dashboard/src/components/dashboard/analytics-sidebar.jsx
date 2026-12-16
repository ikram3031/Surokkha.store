import * as React from "react"
import { useLocation } from "react-router-dom"
import { useTranslation } from "react-i18next"
import { FileText, Filter, LayoutDashboard, List, Package, Radio, Send, Timer } from "lucide-react"

import { NavLabel, NavLink } from "./app-sidebar"
import { WorkspaceSidebar } from "./workspace-sidebar"

// Sidebar for the /analytics workspace. Add new report pages here as they are built.
export const AnalyticsSidebar = (props) => {
  const { t } = useTranslation()
  const { pathname } = useLocation()

  return (
    <WorkspaceSidebar title={t("analytics.workspace", "Analytics")} {...props}>
      <NavLabel>{t("analytics.group_store", "Store")}</NavLabel>
      <NavLink to="/analytics/live" active={pathname.startsWith("/analytics/live")} icon={Radio} label={t("analytics.live", "Live Today")} />
      <NavLink to="/analytics/overview" active={pathname.startsWith("/analytics/overview")} icon={LayoutDashboard} label={t("analytics.overview", "Overview")} />
      <NavLink to="/analytics/conversion" active={pathname.startsWith("/analytics/conversion")} icon={Filter} label={t("analytics.conversion", "Conversion Details")} />
      <NavLink to="/analytics/products" active={pathname.startsWith("/analytics/products")} icon={Package} label={t("analytics.products", "Product Rankings")} />
      <NavLink to="/analytics/pages" active={pathname.startsWith("/analytics/pages")} icon={FileText} label={t("analytics.pages", "Pages")} />
      <NavLink to="/analytics/capi" active={pathname === "/analytics/capi"} icon={Send} label={t("analytics.capi", "Meta Events")} />
      <div className="pl-4">
        <NavLink to="/analytics/capi/logs" active={pathname.startsWith("/analytics/capi/logs")} icon={List} label={t("analytics.capi_logs", "Events Log")} />
        <NavLink to="/analytics/capi/drip" active={pathname.startsWith("/analytics/capi/drip")} icon={Timer} label={t("analytics.capi_drip", "One-Time Drip")} />
      </div>
    </WorkspaceSidebar>
  )
}
