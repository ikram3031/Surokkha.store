# Plan: Per-Site Separate Collections & `Products & Catalog` Under Sites

## Goal
Move all storefront-specific catalog management (**Products, Categories, Brands, Attributes, Size Charts, Coupons, Group Offers, Direct Offers, Promo / Showcases, and Meta Catalog**) under **Sites** (`/sites/:siteKey`) with **separate MongoDB collections per site** — zero hardcoded site checks (`isPlexivia` / `isSurokkha`), fully dynamic for all existing and future storefronts.

Only the shared **Items** catalog (`/dashboard/items`) remains global across sites.

---

## 1. Backend — Dynamic Per-Site Separate Collections

### 1.1 Dynamic Collection Model Factory
- Create a shared helper (e.g. `backend/src/common/utils/siteCollections.js`) that dynamically resolves a Mongoose model for any site slug without hardcoding site names:
  - **Primary / Default collection site** (e.g. `ssh` / `sst` using `catalogCollection === "products"`): continues using the existing base collections (`categories`, `brands`, `attributes`, `sizecharts`, `coupons`, `groupoffers`, `directoffers`, `showcases`, etc.) so there is zero data migration or data loss.
  - **Any other site** (e.g. `plx` or any newly created storefront): automatically binds to `<slug>_<baseCollection>` (e.g. `plx_categories`, `plx_brands`, `plx_attributes`, `plx_coupons`, `plx_groupoffers`, `plx_directoffers`, `plx_showcases`).
- Cache compiled Mongoose models by collection name (`mongoose.models[modelName] || mongoose.model(modelName, schema, collectionName)`).

### 1.2 Site Context Middleware
- Add `resolveSiteContext` middleware for both **Dashboard Service API** and **Storefront Public API**:
  - **Dashboard (`service`)**: reads `X-Site-Key` header or `?site=<slug>` query param, looks up active `StorefrontModel`, and attaches `req.site` and `req.siteModels` (or `req.getSiteModel(name)`).
  - **Storefront (`storefront` & `storeWeb`)**: resolves the active `StorefrontModel` from request `Origin` / `Host` / `X-Site-Key` / `?domain=` and attaches `req.site` and `req.siteModels`.

### 1.3 Controllers & Routes to Update
Update controllers to read from `req.getSiteModel(...)` instead of importing a single static model:
- `Categories` (`categories` / `<slug>_categories`)
- `Brands` (`brands` / `<slug>_brands`)
- `Attributes` & `Size Charts` (`attributes`, `sizecharts` / `<slug>_*`)
- `Coupons` (`coupons` / `<slug>_coupons`)
- `Group Offers` (`groupoffers` / `<slug>_groupoffers`)
- `Direct Offers` (`directoffers` / `<slug>_directoffers`)
- `Promo` / `Showcases` (`showcases` / `<slug>_showcases`)
- `Meta Catalog` feed & sync endpoints (scoped by `req.site`)

---

## 2. Dashboard — `Products & Catalog` Inside `/sites/:siteKey`

### 2.1 Sites Workspace Navigation
- In `dashboard/src/pages/sites/siteSections.js` and `dashboard/src/pages/sites/SiteDetailPage.jsx`:
  - Add a collapsible/expandable main menu group **`Products & Catalog`** inside the Sites sidebar/navigation.
  - Clicking **`Products & Catalog`** reveals submenus scoped to the active `:siteKey`:
    1. **Products** (`/sites/:siteKey/products`)
    2. **Categories** (`/sites/:siteKey/categories`)
    3. **Brands** (`/sites/:siteKey/brands`)
    4. **Attributes** (`/sites/:siteKey/attributes`)
    5. **Size Charts** (`/sites/:siteKey/size-charts`)
    6. **Coupons** (`/sites/:siteKey/coupons`)
    7. **Group Offers** (`/sites/:siteKey/group-offers`)
    8. **Direct Offers** (`/sites/:siteKey/direct-offers`)
    9. **Showcases / Promo** (`/sites/:siteKey/showcases`)
    10. **Meta Catalog** (`/sites/:siteKey/meta-catalog`)

### 2.2 Site-Scoped Hooks & API Calls
- Pass `siteKey` (`?site=<siteKey>` or `X-Site-Key: <siteKey>`) and include `siteKey` in React Query `queryKey`s for:
  - Categories, Brands, Attributes, Size Charts
  - Coupons, Group Offers, Direct Offers, Showcases/Promo
  - Meta Catalog
- Ensure `useCategories(siteKey)` and `useBrands(siteKey)` in product editors, custom order, and order edit pages load metadata for the active site's collection.

### 2.3 Main Sidebar Cleanup (`app-sidebar.jsx`)
- Remove global `Product Metadata`, `Promotions`, and `Meta Catalog` groups from the top-level sidebar once moved under Sites.
- Keep **Items** (`/dashboard/items`) as the shared global catalog.

---

## 3. Storefront Isolation (`SurokkhaShop` & `PlexiviaStore`)
- Verify `SurokkhaShop` only receives Surokkha categories, brands, coupons, offers, and showcases.
- Verify `PlexiviaStore` only receives Plexivia (`plx_*`) categories, brands, coupons, offers, and showcases — eliminating cross-site category leakage in storefront navigation menus.

---

## 4. Verification Checklist
- [ ] Creating a category/brand/coupon in `/sites/plx/...` writes only to `plx_*` collections and does not appear in `SurokkhaShop`.
- [ ] Existing `SurokkhaShop` categories, brands, coupons, and offers remain intact in default collections.
- [ ] Adding a brand-new site automatically gets isolated collections with zero code changes.
- [ ] `dashboard` production build (`npm run build`) and backend startup pass cleanly.
