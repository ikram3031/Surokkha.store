import * as React from "react"
import { useLocation } from "react-router-dom"
import { useTranslation } from "react-i18next"
import {
  Link2,
  Building2,
  GalleryHorizontal,
  Globe,
  HardDrive,
  Image as ImageIcon,
  LayoutTemplate,
  Mail,
  Megaphone,
  Receipt,
  Search,
  Share2,
  ShieldAlert,
  Sparkles,
  Truck,
} from "lucide-react"

import { useSidebar } from "@/components/ui/sidebar"
import { clientConfig } from "@/clientConfig"
import { useAuth } from "@/lib/auth-context"
import { hasMenuAccess } from "@/lib/rbac"
import { NavLabel, NavLink } from "./app-sidebar"
import { WorkspaceSidebar } from "./workspace-sidebar"

// Sidebar for the /settings workspace: business, white label, content, marketing, integrations and team
export const SettingsSidebar = (props) => {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const { user } = useAuth()
  const { isMobile, setOpenMobile } = useSidebar()
  const can = (key) => hasMenuAccess(user, key)

  const showSettings = can("settings")
  const showTemplates = clientConfig?.features?.templates !== false && can("settings.templates")
  const showUsers = can("users")

  React.useEffect(() => {
    if (isMobile && setOpenMobile) setOpenMobile(false)
  }, [pathname, isMobile, setOpenMobile])

  const isCmsActive = pathname === "/settings/cms-content" || pathname === "/settings/cms-content/shop"
  const isSliderActive = pathname.startsWith("/settings/cms-content/slider")

  return (
    <WorkspaceSidebar title={t("settings.workspace", "Settings")} {...props}>
      {showSettings && (
        <>
          {can("settings.business") && (
            <>
              <NavLabel>{t("nav.business", "Business")}</NavLabel>
              <NavLink to="/settings/business" active={pathname.startsWith("/settings/business") || pathname.startsWith("/settings/site-config")} icon={Building2} label={t("nav.general_settings", "General Settings")} />
              <NavLink to="/settings/white-label" active={pathname.startsWith("/settings/white-label")} icon={Globe} label={t("nav.white_label", "White Label")} />
            </>
          )}

          <NavLabel>{t("nav.content", "Content")}</NavLabel>
          {can("settings.cms-content") && <NavLink to="/settings/cms-content" active={isCmsActive} icon={ImageIcon} label={t("nav.cms_content", "CMS Content")} />}
          {can("settings.cms-content") && <NavLink to="/settings/cms-content/slider" active={isSliderActive} icon={GalleryHorizontal} label={t("nav.hero_slider", "Hero Slider")} />}
          {can("settings.seo") && <NavLink to="/settings/seo" active={pathname.startsWith("/settings/seo")} icon={Search} label={t("nav.general_seo", "General & SEO")} />}
          {showTemplates && <NavLink to="/settings/templates" active={pathname.startsWith("/settings/templates")} icon={Receipt} label={t("nav.templates", "Invoice & Templates")} />}
          {can("settings.styles") && <NavLink to="/settings/admin-view/styles" active={pathname.startsWith("/settings/admin-view/styles")} icon={Sparkles} label={t("nav.admin_view_styles", "Admin View Styles")} />}

          <NavLabel>{t("nav.marketing", "Marketing")}</NavLabel>
          {can("settings.meta-pixel") && <NavLink to="/settings/meta-pixel" active={pathname.startsWith("/settings/meta-pixel")} icon={Share2} label={t("nav.meta_pixel", "Meta Pixel")} />}
          {clientConfig?.features?.tiktokPixel !== false && can("settings.tiktok-pixel") && <NavLink to="/settings/tiktok-pixel" active={pathname.startsWith("/settings/tiktok-pixel")} icon={Megaphone} label={t("nav.tiktok_pixel", "TikTok Pixel")} />}
          {can("settings.landing-pages") && <NavLink to="/settings/landing-pages" active={pathname.startsWith("/settings/landing-pages")} icon={LayoutTemplate} label={t("nav.landing_pages", "Landing Pages")} />}

          {can("settings.smtp") && <NavLabel>{t("nav.integrations", "Integrations")}</NavLabel>}
          {can("settings.couriers") && <NavLink to="/settings/couriers" active={pathname.startsWith("/settings/couriers")} icon={Truck} label={t("nav.couriers", "Couriers")} />}
          {can("settings.pathao-courier") && <NavLink to="/settings/pathao-courier" active={pathname.startsWith("/settings/pathao")} icon={Truck} label={t("nav.pathao_courier", "Pathao Courier")} />}
          {can("settings.redx-courier") && <NavLink to="/settings/redx-courier" active={pathname.startsWith("/settings/redx")} icon={Truck} label={t("nav.redx_courier", "RedX Courier")} />}
          {can("settings.smtp") && <NavLink to="/settings/smtp" active={pathname.startsWith("/settings/smtp")} icon={Mail} label={t("nav.email_server_setup", "Mail (SMTP & IMAP)")} />}
          {can("settings.r2-storage") && <NavLink to="/settings/r2-storage" active={pathname.startsWith("/settings/r2-storage")} icon={HardDrive} label={t("nav.r2_storage", "R2 Storage")} />}
          {can("settings.r2-storage") && <NavLink to="/settings/plexivia-sync" active={pathname.startsWith("/settings/plexivia-sync")} icon={Link2} label={t("nav.plexivia_sync", "Plexivia Sync")} />}
        </>
      )}

      {showUsers && (
        <>
          <NavLabel>{t("nav.team", "Team")}</NavLabel>
          <NavLink to="/settings/users" active={pathname.startsWith("/settings/users")} icon={ShieldAlert} label={t("nav.system_users", "System Users")} />
        </>
      )}
    </WorkspaceSidebar>
  )
}
