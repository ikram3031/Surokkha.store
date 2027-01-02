import * as React from "react"
import { AnimatePresence, motion } from "motion/react"
import { resolveImageUrl, apiClient } from "@/lib/api-client"
import { useMotionSettings } from "@/components/motion"
import { useQuery } from "@tanstack/react-query"
import { Link, useLocation, useNavigate } from "react-router-dom"
import { useTranslation } from "react-i18next"
import {
  LayoutDashboard,
  ShoppingCart,
  ShoppingBag,
  Users,
  UserCheck,
  CreditCard,
  ShieldAlert,
  ListOrdered,
  PlusCircle,
  Package,
  Zap,
  Receipt,
  Ticket,
  Megaphone,
  X,
  Menu,
  Sliders,
  Terminal,
  Sparkles,
  ShieldCheck,
  Activity,
  Trash2,
  Star,
  ImageDown,
  Share2,
  Settings,
  LogOut,
  User,
  ChevronDown,
  ChevronsUpDown,
  Mail,
  Images,
  LineChart,
  LifeBuoy,
  MessageCircle,
  Send,
  Ruler,
  Store,
  Truck,
  Webhook,
  Landmark,
  TrendingUp,
  Globe,
  Newspaper,
  Warehouse,
  Search,
} from "lucide-react"

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import pkg from "../../../package.json"
import { clientConfig } from "@/clientConfig"
import { BrandLogo } from "@/components/BrandLogo"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar"
import { cn } from "@/lib/utils"
import { useAuth } from "@/lib/auth-context"
import { hasMenuAccess } from "@/lib/rbac"
import { useProductCollections, isProductCollectionActive, ITEMS_COLLECTION_CONFIG } from "@/config/productCollections"
import { useCourierProviders } from "@/hooks/use-couriers"
import { useWhatsAppAccounts } from "@/hooks/use-whatsapp-accounts"

const navItemClass = "relative h-10 gap-3 rounded-lg px-3 font-medium text-sidebar-foreground hover:bg-sidebar-accent hover:text-primary data-active:bg-primary/12 data-active:font-medium data-active:text-primary data-active:[&>svg]:text-primary group-data-[collapsible=icon]:justify-center"

const railLabelClass = "truncate group-data-[collapsible=icon]:block group-data-[collapsible=icon]:w-full group-data-[collapsible=icon]:max-w-[66px] group-data-[collapsible=icon]:text-center group-data-[collapsible=icon]:text-[10px] group-data-[collapsible=icon]:leading-tight"

// Renders the animated or static active bar indicator for sidebar navigation items
const SidebarActiveIndicator = ({ animate }) => {
  if (!animate) {
    return (
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-1.5 bottom-1.5 w-1 rounded-r-full bg-primary"
      />
    )
  }
  return (
    <motion.span
      layoutId="sidebar-active-indicator"
      aria-hidden="true"
      transition={{ type: "spring", stiffness: 420, damping: 34 }}
      className="pointer-events-none absolute left-0 top-1.5 bottom-1.5 w-1 rounded-r-full bg-primary"
    />
  )
}

// Section caption rendered above a navigation group, collapsing to a divider in rail mode
export const NavLabel = ({ children }) => (
  <li
    role="presentation"
    className="px-2.5 pb-1.5 pt-3.5 text-xs font-normal uppercase leading-5 text-muted-foreground group-data-[collapsible=icon]:mx-2 group-data-[collapsible=icon]:my-2 group-data-[collapsible=icon]:h-px group-data-[collapsible=icon]:overflow-hidden group-data-[collapsible=icon]:bg-sidebar-border group-data-[collapsible=icon]:p-0 group-data-[collapsible=icon]:text-[0px]"
  >
    {children}
  </li>
)

// Expandable parent entry with animated accordion submenu
export const NavGroup = ({ id, icon: Icon, label, active, open, onToggle, children }) => {
  const { isEnabled } = useMotionSettings()
  const sidebarAnimate = isEnabled("sidebarAnimation")
  const microAnimate = isEnabled("microInteractions")

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        tooltip={label}
        closeOnClick={false}
        onClick={() => onToggle(id)}
        aria-expanded={open}
        data-has-active={active ? "true" : "false"}
        className="group/navitem relative h-10 cursor-pointer justify-between rounded-lg px-3 font-medium text-sidebar-foreground hover:bg-sidebar-accent hover:text-primary data-[has-active=true]:bg-primary/12 data-[has-active=true]:text-primary data-[has-active=true]:[&>div>svg]:text-primary group-data-[collapsible=icon]:justify-center"
      >
        {active && <SidebarActiveIndicator animate={sidebarAnimate} />}
        <div className="flex min-w-0 items-center gap-2.5 group-data-[collapsible=icon]:w-full group-data-[collapsible=icon]:flex-col group-data-[collapsible=icon]:gap-1">
          <Icon className={cn("h-4 w-4 shrink-0", microAnimate && "transition-transform duration-150 group-hover/navitem:scale-110")} />
          <span className={railLabelClass}>{label}</span>
        </div>
        <ChevronDown
          className={cn(
            "h-3.5 w-3.5 opacity-60 group-data-[collapsible=icon]:hidden",
            sidebarAnimate && "transition-transform duration-200",
            open && "rotate-180"
          )}
        />
      </SidebarMenuButton>
      {sidebarAnimate ? (
        <AnimatePresence initial={false}>
          {open && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden group-data-[collapsible=icon]:hidden"
            >
              <SidebarMenuSub className="mx-0 ml-9 my-1 translate-x-0 gap-1 border-0 px-0 py-0">
                {children}
              </SidebarMenuSub>
            </motion.div>
          )}
        </AnimatePresence>
      ) : (
        open && (
          <div className="group-data-[collapsible=icon]:hidden">
            <SidebarMenuSub className="mx-0 ml-9 my-1 translate-x-0 gap-1 border-0 px-0 py-0">
              {children}
            </SidebarMenuSub>
          </div>
        )
      )}
    </SidebarMenuItem>
  )
}

// Submenu link with active state highlighting
export const NavSub = ({ to, active, icon: Icon, iconClass = "", children, className = "" }) => {
  const { isEnabled } = useMotionSettings()
  const microAnimate = isEnabled("microInteractions")

  return (
    <SidebarMenuSubItem>
      <SidebarMenuSubButton
        isActive={active}
        render={<Link to={to} />}
        className={cn(
          "group/navitem relative h-9 translate-x-0 rounded-lg px-3 text-sm font-medium text-sidebar-foreground hover:bg-sidebar-accent hover:text-primary data-active:bg-primary/12 data-active:text-primary",
          className
        )}
      >
        {Icon && (
          <Icon
            className={cn(
              "h-3.5 w-3.5",
              microAnimate && "transition-transform duration-150 group-hover/navitem:scale-110",
              iconClass
            )}
          />
        )}
        <span>{children}</span>
      </SidebarMenuSubButton>
    </SidebarMenuSubItem>
  )
}

// Top-level single link entry
export const NavLink = ({ to, active, icon: Icon, label, badge = 0 }) => {
  const { isEnabled } = useMotionSettings()
  const sidebarAnimate = isEnabled("sidebarAnimation")
  const microAnimate = isEnabled("microInteractions")
  const badgeText = badge > 99 ? "99+" : String(badge)

  return (
    <SidebarMenuItem>
      <SidebarMenuButton isActive={active} tooltip={label} render={<Link to={to} />} className={cn("group/navitem", navItemClass)}>
        {active && <SidebarActiveIndicator animate={sidebarAnimate} />}
        <Icon className={cn("h-4 w-4 shrink-0", microAnimate && "transition-transform duration-150 group-hover/navitem:scale-110")} />
        <span className={railLabelClass}>{label}</span>
        {badge > 0 && (
          <>
            <span className="ml-auto inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-bold leading-none text-primary-foreground group-data-[collapsible=icon]:hidden">
              {badgeText}
            </span>
            <span className="absolute right-1 top-1 hidden h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[9px] font-bold leading-none text-primary-foreground group-data-[collapsible=icon]:inline-flex">
              {badgeText}
            </span>
          </>
        )}
      </SidebarMenuButton>
    </SidebarMenuItem>
  )
}

// Sub-section caption inside a submenu
export const SubLabel = ({ children }) => (
  <div className="px-2 pb-1 pt-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground group-data-[collapsible=icon]:hidden">
    {children}
  </div>
)

// Main application sidebar rendering organized multi-tenant navigation
export const AppSidebar = ({ overlayOnExpand = false, ...props }) => {
  const { t } = useTranslation()
  const location = useLocation()
  const navigate = useNavigate()
  const pathname = location.pathname
  const { user, logout } = useAuth()
  const { state, setOpen, isMobile, setOpenMobile } = useSidebar()
  const { isEnabled } = useMotionSettings()
  const sidebarAnimate = isEnabled("sidebarAnimation")
  const microAnimate = isEnabled("microInteractions")
  const { collections: productCollections } = useProductCollections()
  const catalogCollections = React.useMemo(() => {
    const hasItems = productCollections.some((col) => col.key === "items" || col.collection === "items")
    return hasItems ? productCollections : [...productCollections, ITEMS_COLLECTION_CONFIG]
  }, [productCollections])
  const { features } = clientConfig

  const [openMenus, setOpenMenus] = React.useState(() => new Set())
  const [menuFilter, setMenuFilter] = React.useState("")
  const [logoutConfirmOpen, setLogoutConfirmOpen] = React.useState(false)

  const userRole = user?.role

  // Evaluates menu visibility based on tenant feature flags and role access
  const isAllowed = (menuKey) => {
    if (menuKey === "products.categories" && (features?.category === false || features?.categories === false)) return false
    if ((menuKey === "products.attributes" || menuKey.startsWith("products.attributes")) && (features?.attribute === false || features?.attributes === false)) return false
    if (menuKey === "products.brands" && features?.brand === false) return false
    if (menuKey === "season" && features?.season === false) return false
    if ((menuKey === "tools.messages" || menuKey === "webmail") && features?.webmail === false) return false
    if (menuKey === "products.size-charts" && !features?.sizeChart) return false
    if ((menuKey === "orders.instore" || menuKey === "orders.new") && features?.inStoreOrder === false) return false
    if ((menuKey === "orders.custom" || menuKey === "orders.custom-new") && !features?.customOrders) return false
    if (menuKey === "cpanel" && (clientConfig?.modules?.cpanelAccess === false || features?.cpanelAccess === false)) return false
    if (menuKey === "templates" && features?.templates === false) return false
    if ((menuKey === "items" || menuKey.startsWith("items.")) && features?.items === false) return false

    return hasMenuAccess(user, menuKey)
  }

  const showOverview = isAllowed("overview")
  const showWebmail = isAllowed("webmail") || isAllowed("tools.messages")
  const showSupport = isAllowed("tools.support") || isAllowed("admin")
  const { data: whatsappAccounts = [] } = useWhatsAppAccounts(showSupport)
  const currentWaAccountId = new URLSearchParams(location.search).get("accountId") || "default"

  // Inbox unread count for the Webmail badge; live updates arrive over the websocket
  const { data: webmailUnreadData } = useQuery({
    queryKey: ["webmail-unread"],
    queryFn: async () => (await apiClient.get("/api/v1/webmail/unread-count")).data?.data,
    enabled: Boolean(user) && showWebmail,
    refetchInterval: 120000,
  })
  const webmailUnread = Number(webmailUnreadData?.unreadCount) || 0
  const showOrders = isAllowed("orders")
  const showCustomers = isAllowed("customers") || isAllowed("members") || isAllowed("admin")
  const showReviews = isAllowed("products.reviews") || isAllowed("reviews")
  const showProducts = isAllowed("products")
  const showMedia = isAllowed("tools.assets") || isAllowed("tools.media") || isAllowed("tools") || isAllowed("tools.bulk-image-resize")
  const showSettings = isAllowed("settings")
  const showSites = isAllowed("settings.business") || showSettings
  const showSettingsGroup = showSettings || isAllowed("users")
  const showAccounts = isAllowed("accounts") || isAllowed("accounts.bills") || isAllowed("accounts.payments") || isAllowed("accounts.investors") || isAllowed("accounts.investments") || isAllowed("accounts.balance") || isAllowed("billing") || isAllowed("admin")
  const showReports = isAllowed("reports") || isAllowed("admin")
  const showAdmin = isAllowed("admin")
  const showSystem = isAllowed("tools") || isAllowed("logs") || isAllowed("tools.logs") || isAllowed("analytics") || isAllowed("tools.analytics") || isAllowed("activity-logs") || isAllowed("tools.activity-logs") || isAllowed("cpanel") || showAdmin
  const showItems = isAllowed("items")
  const showBlog = isAllowed("blog")
  const showInventory = isAllowed("inventory")
  const showAdminLayout = Boolean(features?.adminMenuLayout) && isAllowed("admin")

  // Pathao webhook log is Owner/Admin only, matching its API
  const canManagePathaoWebhook = ["owner", "admin"].includes(String(userRole).toLowerCase())

  // Courier menus follow Settings → Couriers
  const { data: courierData } = useCourierProviders()
  const redxEnabled = (courierData?.enabledCouriers || []).includes("redx")
  const showRedxMenu = redxEnabled && isAllowed("settings.redx-courier")

  const activeGroup =
    pathname.startsWith("/dashboard/pathao") ? "pathao"
    : (pathname.startsWith("/dashboard/members") || pathname.startsWith("/dashboard/registered-members") || pathname.startsWith("/dashboard/customers")) ? "customers"
    : pathname.startsWith("/dashboard/orders") ? "orders"
    : pathname.startsWith("/dashboard/items") ? "products"
    : (pathname.startsWith("/dashboard/products/coupons") || pathname.startsWith("/dashboard/products/group-offers") || pathname.startsWith("/dashboard/products/direct-offers") || pathname.startsWith("/dashboard/products/promo") || pathname === "/dashboard/settings/products") ? "promotions"
    : (pathname.startsWith("/dashboard/products/categories") || pathname.startsWith("/dashboard/products/brands") || pathname.startsWith("/dashboard/products/attributes") || pathname.startsWith("/dashboard/products/size-charts")) ? "metadata"
    : pathname.startsWith("/dashboard/products") ? "products"
    : (pathname.startsWith("/dashboard/media") || pathname.startsWith("/dashboard/tools/bulk-image-resize")) ? "media"
    : (pathname.startsWith("/dashboard/cloudflare") || pathname.startsWith("/dashboard/tools/cloudflare-analytics") || pathname.startsWith("/dashboard/analytics") || pathname.startsWith("/dashboard/tools/analytics") || pathname.startsWith("/dashboard/activity-logs") || pathname.startsWith("/dashboard/tools/activity-logs") || pathname.startsWith("/dashboard/logs") || pathname.startsWith("/dashboard/tools/logs") || pathname.startsWith("/dashboard/cpanel") || pathname.startsWith("/dashboard/trash")) ? "system"
    : null

  const settingsProductsActive = pathname === "/dashboard/settings/products"

  // Auto-close mobile navigation drawer and open the active group on route transition
  React.useEffect(() => {
    if (isMobile && setOpenMobile) {
      setOpenMobile(false)
    }
    if (activeGroup) {
      setOpenMenus((prev) => {
        if (prev.has(activeGroup)) return prev
        const next = new Set(prev)
        next.add(activeGroup)
        return next
      })
    }
  }, [pathname, isMobile, setOpenMobile, activeGroup])

  // Toggles a submenu independently without collapsing other groups above it
  const toggleMenu = (menuKey) => {
    if (!isMobile && state === "collapsed") {
      setOpen(true)
      setOpenMenus((prev) => {
        const next = new Set(prev)
        next.add(menuKey)
        return next
      })
      return
    }
    setOpenMenus((prev) => {
      const next = new Set(prev)
      if (next.has(menuKey)) next.delete(menuKey)
      else next.add(menuKey)
      return next
    })
  }

  // Logs out active user and closes modal
  const handleConfirmLogout = () => {
    setLogoutConfirmOpen(false)
    logout()
  }

  // Closes mobile drawer or collapses desktop sidebar
  const handleCloseSidebar = () => {
    if (isMobile) {
      setOpenMobile(false)
    } else {
      setOpen(false)
    }
  }

  // Preferred name from the profile wins over the account name
  const displayName = user?.preferredName || user?.name || ""
  const userInitial = displayName.charAt(0).toUpperCase() || "B"
  // Uploaded profile photo; falls back to the initial when missing or broken
  const avatarSrc = resolveImageUrl(user?.avatar)
  const [avatarFailed, setAvatarFailed] = React.useState(false)
  React.useEffect(() => setAvatarFailed(false), [avatarSrc])

  const filterQuery = menuFilter.trim().toLowerCase()

  // Checks whether any provided label or keyword matches the active sidebar quick filter
  const matchesFilter = (...parts) => {
    if (!filterQuery) return true
    return parts.some((part) => String(part || "").toLowerCase().includes(filterQuery))
  }

  // Filters submenu items by query, preserving all items when the parent group label itself matches
  const filterSubItems = (groupLabel, items) => {
    if (!filterQuery || matchesFilter(groupLabel)) return items
    return items.filter((item) => matchesFilter(item.label, item.keywords))
  }

  const ordersLabel = t("nav.orders", "Orders")
  const rawOrdersItems = showOrders ? [
    isAllowed("orders.custom-new") && { to: "/dashboard/orders/custom/new", active: pathname === "/dashboard/orders/custom/new" || pathname === "/dashboard/orders/custom-new", icon: PlusCircle, label: t("nav.new_custom_order", "New Custom Order") },
    isAllowed("orders.new") && { to: "/dashboard/orders/new", active: pathname === "/dashboard/orders/new", icon: PlusCircle, label: t("nav.new_in_store_order", "New In-Store Order") },
    isAllowed("orders.list") && { to: "/dashboard/orders", active: pathname === "/dashboard/orders", icon: ListOrdered, label: t("nav.orders_list", "Orders List") },
    isAllowed("orders.custom") && { to: "/dashboard/orders/custom", active: pathname === "/dashboard/orders/custom", icon: ShoppingBag, label: t("nav.custom_orders", "Custom Orders") },
    isAllowed("orders.list") && { to: "/dashboard/orders/leads", active: pathname === "/dashboard/orders/leads", icon: UserCheck, label: t("nav.order_leads", "Leads") },
    isAllowed("orders.instore") && { to: "/dashboard/orders/in-store", active: pathname === "/dashboard/orders/in-store" || pathname === "/dashboard/orders/instore", icon: Store, label: t("nav.in_store_orders", "In-Store Orders") },
    isAllowed("orders.list") && { to: "/dashboard/orders/abandoned", active: pathname === "/dashboard/orders/abandoned", icon: ShoppingCart, label: t("nav.abandoned_checkouts", "Abandoned Checkouts") },
    isAllowed("orders.spamlist") && { to: "/dashboard/orders/spamlist", active: pathname === "/dashboard/orders/spamlist", icon: ShieldAlert, iconClass: "text-destructive", className: "text-destructive font-medium", label: t("nav.spam_list", "Spam List") },
  ].filter(Boolean) : []
  const ordersItems = filterSubItems(ordersLabel, rawOrdersItems)

  const pathaoLabel = t("nav.pathao", "Pathao")
  const rawPathaoItems = isAllowed("orders.pathao") ? [
    { to: "/dashboard/pathao", active: pathname === "/dashboard/pathao", icon: LayoutDashboard, iconClass: "text-primary", label: t("nav.pathao_overview", "Overview") },
    { to: "/dashboard/pathao/parcels", active: pathname === "/dashboard/pathao/parcels", icon: Package, iconClass: "text-primary", label: t("nav.pathao_parcels", "Parcels") },
    { to: "/dashboard/pathao/same-day", active: pathname === "/dashboard/pathao/same-day", icon: Zap, iconClass: "text-primary", label: t("nav.pathao_same_day", "Same Day Order") },
    canManagePathaoWebhook && { to: "/dashboard/pathao/webhook", active: pathname === "/dashboard/pathao/webhook", icon: Webhook, iconClass: "text-primary", label: t("nav.pathao_webhook", "Webhook Activity") },
  ].filter(Boolean) : []
  const pathaoItems = filterSubItems(pathaoLabel, rawPathaoItems)

  const customersLabel = t("nav.customer_list", "Customers")
  const rawCustomerItems = showCustomers ? [
    { to: "/dashboard/members", active: pathname === "/dashboard/members" || pathname.startsWith("/dashboard/customers"), icon: Users, label: t("nav.customer_list_orders", "Customer List") },
    { to: "/dashboard/registered-members", active: pathname.startsWith("/dashboard/registered-members") || pathname.startsWith("/dashboard/members/"), icon: UserCheck, label: t("nav.members", "Members") },
  ] : []
  const customerItems = filterSubItems(customersLabel, rawCustomerItems)

  const productsLabel = t("nav.products", "Products")
  const rawProductItems = (showProducts || showItems) ? catalogCollections.filter((col) => isAllowed(col.menuKey)).map((col) => ({
    ...col,
    displayLabel: col.key === "items" ? t("nav.shared_items", "Shared Items") : (col.siteName || col.key),
  })) : []
  const productItems = !filterQuery || matchesFilter(productsLabel)
    ? rawProductItems
    : rawProductItems.filter((col) => matchesFilter(col.displayLabel, col.prefix, col.domain, col.key))

  const metadataLabel = t("nav.product_metadata", "Product Metadata")
  const rawMetadataItems = showProducts ? [
    isAllowed("products.categories") && { to: "/dashboard/products/categories", active: pathname === "/dashboard/products/categories", icon: Receipt, label: t("nav.categories", "Categories") },
    isAllowed("products.brands") && { to: "/dashboard/products/brands", active: pathname === "/dashboard/products/brands", icon: CreditCard, label: t("nav.brands", "Brands") },
    isAllowed("products.attributes") && { to: "/dashboard/products/attributes", active: pathname.startsWith("/dashboard/products/attributes"), icon: Sliders, label: t("nav.attributes", "Attributes") },
    isAllowed("products.size-charts") && { to: "/dashboard/products/size-charts", active: pathname === "/dashboard/products/size-charts", icon: Ruler, label: t("nav.size_charts", "Size Charts") },
  ].filter(Boolean) : []
  const metadataItems = filterSubItems(metadataLabel, rawMetadataItems)

  const promotionsLabel = t("nav.promotions", "Promotions")
  const rawPromotionsItems = (showProducts && (isAllowed("products.showcases") || isAllowed("settings") || isAllowed("products.coupons"))) ? [
    isAllowed("products.coupons") && { to: "/dashboard/products/promo", active: pathname === "/dashboard/products/promo", icon: Megaphone, label: t("nav.promo", "Promo") },
    isAllowed("products.showcases") && { to: "/dashboard/settings/products", active: settingsProductsActive, icon: Sparkles, label: t("nav.showcases", "Showcases") },
    isAllowed("products.coupons") && { to: "/dashboard/products/coupons", active: pathname === "/dashboard/products/coupons", icon: Ticket, label: t("nav.coupons", "Coupons") },
    isAllowed("products.coupons") && { to: "/dashboard/products/group-offers", active: pathname === "/dashboard/products/group-offers", icon: Ticket, label: t("nav.groupOffers", "Group Offers") },
    isAllowed("products.coupons") && { to: "/dashboard/products/direct-offers", active: pathname === "/dashboard/products/direct-offers", icon: Ticket, label: t("nav.directOffers", "Direct Offers") },
  ].filter(Boolean) : []
  const promotionsItems = filterSubItems(promotionsLabel, rawPromotionsItems)

  const mediaLabel = t("nav.media", "Media")
  const rawMediaItems = showMedia ? [
    (isAllowed("tools.assets") || isAllowed("tools.media") || isAllowed("tools")) && { to: "/dashboard/media", active: pathname.startsWith("/dashboard/media"), icon: Images, label: t("nav.all_media", "All Media") },
    isAllowed("tools.bulk-image-resize") && { to: "/dashboard/tools/bulk-image-resize", active: pathname === "/dashboard/tools/bulk-image-resize", icon: ImageDown, label: t("nav.bulk_image_resize", "Bulk Image Resize") },
  ].filter(Boolean) : []
  const mediaItems = filterSubItems(mediaLabel, rawMediaItems)

  const systemLabel = t("nav.system", "System")
  const rawSystemItems = showSystem ? [
    (Boolean(clientConfig?.cloudFlareAnalytics?.active || clientConfig?.features?.cloudflareAnalytics !== false) && (isAllowed("analytics") || isAllowed("tools.analytics") || isAllowed("tools") || isAllowed("admin"))) && {
      to: "/dashboard/cloudflare-analytics",
      active: pathname.startsWith("/dashboard/cloudflare-analytics") || pathname.startsWith("/dashboard/tools/cloudflare-analytics") || pathname.startsWith("/dashboard/cloudflare"),
      icon: LineChart,
      iconClass: "text-primary",
      label: t("nav.cloudflare_analytics", "Cloudflare Analytics"),
    },
    (isAllowed("activity-logs") || isAllowed("tools.activity-logs") || isAllowed("admin")) && {
      to: "/dashboard/activity-logs",
      active: pathname.startsWith("/dashboard/activity-logs") || pathname.startsWith("/dashboard/tools/activity-logs"),
      icon: Activity,
      label: t("nav.activity_logs", "Activity Logs"),
    },
    (isAllowed("logs") || isAllowed("tools.logs")) && {
      to: "/dashboard/logs",
      active: pathname.startsWith("/dashboard/logs") || pathname.startsWith("/dashboard/tools/logs"),
      icon: Terminal,
      label: t("nav.system_logs", "System Logs"),
    },
    isAllowed("cpanel") && {
      to: "/dashboard/cpanel",
      active: pathname.startsWith("/dashboard/cpanel"),
      icon: Terminal,
      iconClass: "text-primary",
      className: "text-primary font-medium",
      label: t("nav.cpanel", "PPanel / cPanel"),
    },
    isAllowed("trash") && {
      to: "/dashboard/trash",
      active: pathname.startsWith("/dashboard/trash"),
      icon: Trash2,
      iconClass: "text-destructive",
      className: "text-destructive font-medium",
      label: t("nav.trash", "Trash"),
    },
  ].filter(Boolean) : []
  const systemItems = filterSubItems(systemLabel, rawSystemItems)

  const overviewVisible = showOverview && matchesFilter(t("nav.overview", "Overview"))
  const webmailVisible = showWebmail && matchesFilter(t("nav.webmail", "Webmail"), "messages email")
  const supportVisible = showSupport && matchesFilter(t("nav.support_desk", "Support Desk"))
  const whatsappVisible = showSupport && matchesFilter(t("nav.whatsapp_inbox", "WhatsApp Inbox"))
  const marketingVisible = showSupport && matchesFilter(t("nav.marketing_messages", "Marketing Messages"))
  const adminLayoutVisible = showAdminLayout && matchesFilter(t("nav.admin_layout", "Admin View"))
  const redxVisible = showRedxMenu && matchesFilter(t("nav.redx", "RedX"))
  const reviewsVisible = showReviews && matchesFilter(t("nav.reviews", "Reviews"))
  const sitesVisible = showSites && matchesFilter(t("nav.sites", "Sites"), "storefronts meta catalog")
  const analyticsVisible = (showProducts || showOrders) && matchesFilter(t("nav.analytics", "Analytics"))
  const inventoryVisible = showInventory && matchesFilter(t("nav.inventory_workspace", "Inventory"))
  const financeVisible = (showAccounts || showReports) && matchesFilter(t("nav.finance", "Finance"))
  const blogVisible = showBlog && matchesFilter(t("nav.blog", "Blog"))
  const settingsVisible = showSettingsGroup && matchesFilter(t("nav.settings", "Settings"))

  const showMainSection = overviewVisible || webmailVisible || supportVisible || whatsappVisible || marketingVisible || adminLayoutVisible
  const showSellSection = ordersItems.length > 0 || pathaoItems.length > 0 || redxVisible || customerItems.length > 0 || reviewsVisible
  const showCatalogSection = productItems.length > 0 || metadataItems.length > 0 || promotionsItems.length > 0
  const showSystemSection = mediaItems.length > 0 || settingsVisible || systemItems.length > 0
  const hasAnyMenuMatch = showMainSection || showSellSection || showCatalogSection || sitesVisible || analyticsVisible || inventoryVisible || financeVisible || blogVisible || showSystemSection

  return (
    <Sidebar collapsible="icon" overlayOnExpand={overlayOnExpand} {...props}>
      <SidebarHeader className="shrink-0 flex flex-col justify-center gap-2 border-b border-sidebar-border px-3 py-2.5 group-data-[collapsible=icon]:h-14 group-data-[collapsible=icon]:sm:h-16 group-data-[collapsible=icon]:px-2 group-data-[collapsible=icon]:py-0">
        <div className="flex items-center justify-between w-full group-data-[collapsible=icon]:justify-center">
          {state === "expanded" || isMobile ? (
            <>
              <div className="flex flex-col items-start gap-1 overflow-hidden">
                <BrandLogo className="w-28 h-9" />
                <span className="text-[10px] font-mono font-medium text-muted-foreground tracking-wider uppercase ml-1">
                  v{pkg.version || "3.04.03"}
                </span>
              </div>
              <button
                type="button"
                onClick={handleCloseSidebar}
                className="h-8 w-8 rounded-lg border border-destructive/40 bg-destructive/10 text-destructive hover:bg-destructive/20 transition-colors flex items-center justify-center shrink-0 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-destructive"
                title="Close Sidebar"
                aria-label="Close Sidebar"
              >
                <X className="h-4 w-4" />
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="h-8 w-8 rounded-lg bg-primary/5 border border-primary text-primary hover:bg-primary/15 transition-colors flex items-center justify-center shrink-0 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring"
              title="Open Sidebar"
              aria-label="Open Sidebar"
            >
              <Menu className="h-4 w-4" />
            </button>
          )}
        </div>
        {(state === "expanded" || isMobile) && (
          <div className="relative w-full group-data-[collapsible=icon]:hidden">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={menuFilter}
              onChange={(e) => setMenuFilter(e.target.value)}
              placeholder={t("nav.filter_menu", "Filter menu...")}
              aria-label={t("nav.filter_menu", "Filter menu")}
              className="pl-8 pr-7 text-xs"
            />
            {menuFilter && (
              <button
                type="button"
                onClick={() => setMenuFilter("")}
                aria-label="Clear menu filter"
                className="absolute right-1.5 top-1/2 inline-flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded text-destructive hover:bg-destructive/15 cursor-pointer"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>
        )}
      </SidebarHeader>

      <SidebarContent className="px-3 pb-3 [overflow-anchor:none] group-data-[collapsible=icon]:px-1">
        <SidebarMenu className="gap-0.5">
          {showMainSection && <NavLabel>{t("nav.group_main", "Main")}</NavLabel>}
          {overviewVisible && (
            <NavLink to="/dashboard" active={pathname === "/dashboard"} icon={LayoutDashboard} label={t("nav.overview", "Overview")} />
          )}
          {webmailVisible && (
            <NavLink to="/dashboard/tools/messages" active={pathname.startsWith("/dashboard/tools/messages") || pathname === "/dashboard/messages"} icon={Mail} label={t("nav.webmail", "Webmail")} badge={webmailUnread} />
          )}
          {supportVisible && (
            <NavLink to="/dashboard/tools/support" active={pathname.startsWith("/dashboard/tools/support")} icon={LifeBuoy} label={t("nav.support_desk", "Support Desk")} />
          )}
          {whatsappVisible && (
            whatsappAccounts.length > 1 ? (
              <NavGroup
                id="whatsapp"
                icon={MessageCircle}
                label={t("nav.whatsapp_inbox", "WhatsApp Inbox")}
                active={pathname.startsWith("/dashboard/tools/whatsapp")}
                open={Boolean(filterQuery) || openMenus.has("whatsapp")}
                onToggle={toggleMenu}
              >
                {whatsappAccounts.map((acc) => (
                  <NavSub
                    key={acc.accountId}
                    to={`/dashboard/tools/whatsapp?accountId=${encodeURIComponent(acc.accountId)}`}
                    active={pathname.startsWith("/dashboard/tools/whatsapp") && currentWaAccountId === acc.accountId}
                    icon={MessageCircle}
                  >
                    <span className="flex items-center justify-between gap-2 w-full">
                      <span className="truncate">{acc.name}</span>
                      {Number(acc.unreadCount) > 0 && (
                        <span className="ml-auto inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
                          {acc.unreadCount}
                        </span>
                      )}
                    </span>
                  </NavSub>
                ))}
              </NavGroup>
            ) : (
              <NavLink to="/dashboard/tools/whatsapp" active={pathname.startsWith("/dashboard/tools/whatsapp")} icon={MessageCircle} label={t("nav.whatsapp_inbox", "WhatsApp Inbox")} />
            )
          )}
          {marketingVisible && (
            <NavLink to="/dashboard/tools/marketing-messages" active={pathname.startsWith("/dashboard/tools/marketing-messages")} icon={Send} label={t("nav.marketing_messages", "Marketing Messages")} />
          )}
          {adminLayoutVisible && (
            <SidebarMenuItem>
              <SidebarMenuButton
                isActive={pathname.startsWith("/admin")}
                tooltip={t("nav.admin_layout", "Admin View")}
                render={<Link to="/admin" />}
                className={cn("group/navitem", navItemClass)}
              >
                {pathname.startsWith("/admin") && <SidebarActiveIndicator animate={sidebarAnimate} />}
                <ShieldCheck className={cn("h-4 w-4 shrink-0 text-primary", microAnimate && "transition-transform duration-150 group-hover/navitem:scale-110")} />
                <span className={cn("font-semibold text-primary", railLabelClass)}>{t("nav.admin_layout", "Admin View")}</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          )}
          {showSellSection && <NavLabel>{t("nav.group_sell", "Sell")}</NavLabel>}
          {ordersItems.length > 0 && (
            <NavGroup id="orders" icon={ShoppingBag} label={ordersLabel} active={activeGroup === "orders"} open={Boolean(filterQuery) || openMenus.has("orders")} onToggle={toggleMenu}>
              {ordersItems.map((item) => (
                <NavSub key={item.to} to={item.to} active={item.active} icon={item.icon} iconClass={item.iconClass} className={item.className}>
                  {item.label}
                </NavSub>
              ))}
            </NavGroup>
          )}
          {pathaoItems.length > 0 && (
            <NavGroup id="pathao" icon={Truck} label={pathaoLabel} active={activeGroup === "pathao"} open={Boolean(filterQuery) || openMenus.has("pathao")} onToggle={toggleMenu}>
              {pathaoItems.map((item) => (
                <NavSub key={item.to} to={item.to} active={item.active} icon={item.icon} iconClass={item.iconClass}>
                  {item.label}
                </NavSub>
              ))}
            </NavGroup>
          )}
          {redxVisible && (
            <NavLink to="/settings/redx-courier" active={pathname.startsWith("/settings/redx")} icon={Truck} label={t("nav.redx", "RedX")} />
          )}
          {customerItems.length > 0 && (
            <NavGroup id="customers" icon={Users} label={customersLabel} active={activeGroup === "customers"} open={Boolean(filterQuery) || openMenus.has("customers")} onToggle={toggleMenu}>
              {customerItems.map((item) => (
                <NavSub key={item.to} to={item.to} active={item.active} icon={item.icon}>
                  {item.label}
                </NavSub>
              ))}
            </NavGroup>
          )}
          {reviewsVisible && (
            <NavLink to="/dashboard/reviews" active={pathname.startsWith("/dashboard/reviews")} icon={Star} label={t("nav.reviews", "Reviews")} />
          )}

          {showCatalogSection && <NavLabel>{t("nav.group_catalog", "Catalog")}</NavLabel>}
          {productItems.length > 0 && (
            <NavGroup id="products" icon={Package} label={productsLabel} active={activeGroup === "products"} open={Boolean(filterQuery) || openMenus.has("products")} onToggle={toggleMenu}>
              {productItems.map((col) => {
                const isActive = isProductCollectionActive(pathname, col)
                return (
                  <SidebarMenuSubItem key={col.key} className="group/prodrow flex items-center gap-1">
                    <SidebarMenuSubButton
                      isActive={isActive}
                      render={<Link to={col.route} />}
                      className="relative h-9 flex-1 min-w-0 translate-x-0 rounded-lg px-2.5 text-sm font-medium text-sidebar-foreground hover:bg-sidebar-accent hover:text-primary data-active:bg-primary/12 data-active:text-primary"
                    >
                      <ListOrdered className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{col.displayLabel}</span>
                      <span
                        className={cn(
                          "ml-auto shrink-0 rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold leading-none tracking-wider uppercase",
                          col.badgeClass
                        )}
                        title={col.siteName}
                      >
                        {col.prefix}
                      </span>
                    </SidebarMenuSubButton>
                    {showSites && col.settingsRoute && (
                      <Link
                        to={col.settingsRoute}
                        title={`${col.siteName} Settings`}
                        aria-label={`${col.siteName} Settings`}
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-transparent text-muted-foreground transition-colors hover:border-sidebar-border hover:bg-sidebar-accent hover:text-primary"
                      >
                        <Settings className="h-3.5 w-3.5" />
                      </Link>
                    )}
                  </SidebarMenuSubItem>
                )
              })}
            </NavGroup>
          )}
          {metadataItems.length > 0 && (
            <NavGroup id="metadata" icon={Sliders} label={metadataLabel} active={activeGroup === "metadata"} open={Boolean(filterQuery) || openMenus.has("metadata")} onToggle={toggleMenu}>
              {metadataItems.map((item) => (
                <NavSub key={item.to} to={item.to} active={item.active} icon={item.icon}>
                  {item.label}
                </NavSub>
              ))}
            </NavGroup>
          )}
          {promotionsItems.length > 0 && (
            <NavGroup id="promotions" icon={Ticket} label={promotionsLabel} active={activeGroup === "promotions"} open={Boolean(filterQuery) || openMenus.has("promotions")} onToggle={toggleMenu}>
              {promotionsItems.map((item) => (
                <NavSub key={item.to} to={item.to} active={item.active} icon={item.icon}>
                  {item.label}
                </NavSub>
              ))}
            </NavGroup>
          )}

          {sitesVisible && <NavLabel>{t("nav.group_storefronts", "Storefronts")}</NavLabel>}
          {sitesVisible && (
            <NavLink to="/sites" active={pathname.startsWith("/sites")} icon={Globe} label={t("nav.sites", "Sites")} />
          )}

          {analyticsVisible && <NavLabel>{t("nav.group_analytics", "Analytics")}</NavLabel>}
          {analyticsVisible && (
            <NavLink to="/analytics" active={pathname.startsWith("/analytics")} icon={TrendingUp} label={t("nav.analytics", "Analytics")} />
          )}

          {inventoryVisible && <NavLabel>{t("nav.group_inventory", "Inventory")}</NavLabel>}
          {inventoryVisible && (
            <NavLink to="/inventory" active={pathname.startsWith("/inventory")} icon={Warehouse} label={t("nav.inventory_workspace", "Inventory")} />
          )}

          {financeVisible && <NavLabel>{t("nav.group_finance", "Finance")}</NavLabel>}
          {financeVisible && (
            <NavLink to="/finance" active={pathname.startsWith("/finance")} icon={Landmark} label={t("nav.finance", "Finance")} />
          )}

          {blogVisible && <NavLabel>{t("nav.group_blog", "Blog")}</NavLabel>}
          {blogVisible && (
            <NavLink to="/blog" active={pathname.startsWith("/blog")} icon={Newspaper} label={t("nav.blog", "Blog")} />
          )}

          {showSystemSection && <NavLabel>{t("nav.group_system", "System")}</NavLabel>}
          {mediaItems.length > 0 && (
            <NavGroup id="media" icon={Images} label={mediaLabel} active={activeGroup === "media"} open={Boolean(filterQuery) || openMenus.has("media")} onToggle={toggleMenu}>
              {mediaItems.map((item) => (
                <NavSub key={item.to} to={item.to} active={item.active} icon={item.icon}>
                  {item.label}
                </NavSub>
              ))}
            </NavGroup>
          )}
          {settingsVisible && (
            <NavLink to="/settings" active={pathname.startsWith("/settings")} icon={Settings} label={t("nav.settings", "Settings")} />
          )}
          {systemItems.length > 0 && (
            <NavGroup id="system" icon={Terminal} label={systemLabel} active={activeGroup === "system"} open={Boolean(filterQuery) || openMenus.has("system")} onToggle={toggleMenu}>
              {systemItems.map((item) => (
                <NavSub key={item.to} to={item.to} active={item.active} icon={item.icon} iconClass={item.iconClass} className={item.className}>
                  {item.label}
                </NavSub>
              ))}
            </NavGroup>
          )}

          {!hasAnyMenuMatch && (
            <li className="px-3 py-6 text-center text-xs text-muted-foreground group-data-[collapsible=icon]:hidden">
              No matching menu items
            </li>
          )}
        </SidebarMenu>
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border p-3 group-data-[collapsible=icon]:p-1.5 mt-auto">
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <button
                type="button"
                className="flex w-full items-center gap-2.5 rounded-lg p-2 text-left cursor-pointer outline-none transition-colors hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-sidebar-ring group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:p-0"
                title={displayName || "User Account"}
              >
                <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-sm font-bold text-primary">
                  {avatarSrc && !avatarFailed ? (
                    <img
                      src={avatarSrc}
                      alt={user?.name || "Avatar"}
                      onError={() => setAvatarFailed(true)}
                      className="h-full w-full rounded-lg object-cover"
                    />
                  ) : (
                    userInitial
                  )}
                  <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded border-2 border-sidebar bg-success" />
                </span>
                <span className="grid min-w-0 flex-1 leading-tight group-data-[collapsible=icon]:hidden">
                  <span className="truncate text-sm font-semibold text-sidebar-foreground">{displayName || "User"}</span>
                  <span className="truncate text-xs capitalize text-muted-foreground">{user?.role || "Frontdesk"}</span>
                </span>
                <ChevronsUpDown className="h-4 w-4 shrink-0 opacity-60 group-data-[collapsible=icon]:hidden" />
              </button>
            }
          />
          <DropdownMenuContent
            side={isMobile ? "top" : state === "collapsed" ? "right" : "top"}
            align={isMobile || state !== "collapsed" ? "start" : "end"}
            sideOffset={10}
            className="w-56 p-1 shadow-xl rounded-lg border border-border bg-popover"
          >
            <DropdownMenuItem
              className="cursor-pointer flex items-center gap-2 px-2 py-1.5 text-sm rounded-sm"
              onClick={() => navigate("/dashboard/profile")}
            >
              <User className="h-4 w-4" />
              <span>{t("nav.profile", "Profile")}</span>
            </DropdownMenuItem>
            <DropdownMenuItem
              className="cursor-pointer flex items-center gap-2 px-2 py-1.5 text-sm rounded-sm text-destructive focus:bg-destructive/10 focus:text-destructive"
              onClick={() => setLogoutConfirmOpen(true)}
            >
              <LogOut className="h-4 w-4" />
              <span>{t("nav.logout", "Logout")}</span>
            </DropdownMenuItem>
            <div className="-mx-1 mt-1 border-t px-3 pb-1 pt-1.5 font-mono text-[10px] text-muted-foreground">
              Build v{pkg.version || "3.04.03"}
            </div>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarFooter>
      <SidebarRail />

      {/* Logout Confirmation Alert Dialog */}
      <Dialog open={logoutConfirmOpen} onOpenChange={setLogoutConfirmOpen}>
        <DialogContent className="sm:max-w-[420px] p-6 text-center">
          <DialogHeader className="space-y-2">
            <div className="mx-auto h-12 w-12 rounded bg-primary/15 border border-primary/30 flex items-center justify-center text-primary mb-1">
              <LogOut className="h-6 w-6" />
            </div>
            <DialogTitle className="text-lg font-bold text-foreground text-center">
              {t("nav.logout_confirm_title", "Confirm Logout")}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground text-center">
              {t("nav.logout_confirm_desc", "Are you sure you want to end your current session? You will need to sign in again to access the dashboard.")}
            </DialogDescription>
          </DialogHeader>

          <div className="flex items-center justify-center gap-3 pt-4 border-t mt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setLogoutConfirmOpen(false)}
              className="flex-1 bg-destructive/10 hover:bg-destructive/20 text-destructive border-destructive/40 hover:border-destructive/60 font-semibold cursor-pointer text-xs"
            >
              {t("common.no", "No")}
            </Button>

            <Button
              type="button"
              onClick={handleConfirmLogout}
              className="flex-1 bg-primary hover:bg-primary/90 text-primary-foreground font-bold shadow-sm cursor-pointer text-xs"
            >
              {t("common.yes", "Yes")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>


    </Sidebar>
  )
}
