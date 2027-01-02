.PHONY: deploy deploy-notify store shop surokkha-store build-store build-shop build-surokkha-store build-bg build-backend build-admin build-dashboard build-frontend restart-backend status logs down help sync-config

# ── Surokkha & Plexivia — Full Docker Deployment ──────────────
CLIENT := surokkha
COMPOSE := docker compose -f docker-compose.prod.yml

# ── Targets ───────────────────────────────────────────────────

help:
	@echo "=========================================================="
	@echo " Surokkha Shop & Plexivia — Docker Deployment Automation"
	@echo "=========================================================="
	@echo ""
	@echo "Full Deployment:"
	@echo "  make deploy             Pull Live, sync config, rebuild all Docker containers"
	@echo ""
	@echo "Individual Docker Builds:"
	@echo "  make build-store        Build & restart PlexiviaStore (plexivia.online :3001) [alias: make store]"
	@echo "  make build-shop         Build & restart SurokkhaShop (surokkha.shop :3000)    [alias: make shop]"
	@echo "  make build-bg           Build & restart Backend APIs (storefront :5094, dashboard :5096) [alias: make build-backend]"
	@echo "  make build-admin        Build & restart Admin Dashboard (:8005)               [alias: make build-dashboard]"
	@echo "  make build-frontend     Build & restart both frontends (shop + store)"
	@echo ""
	@echo "Operations:"
	@echo "  make restart-backend    Restart backend containers"
	@echo "  make status             Show running Docker containers"
	@echo "  make logs               Tail Docker container logs"
	@echo "  make down               Stop app containers (keeps mongodb running)"
	@echo "=========================================================="

sync-config:
	@node scripts/sync-config.js $(CLIENT) 2>/dev/null || true

deploy:
	@echo "🚀 Deploying Surokkha & Plexivia [Live branch] via Docker..."
	git fetch origin Live
	git reset --hard origin/Live
	@$(MAKE) sync-config
	@$(MAKE) build-bg
	@$(MAKE) build-admin
	@$(MAKE) build-shop
	@$(MAKE) build-store
	@$(MAKE) build-surokkha-store
	@$(MAKE) build-sst
	@docker image prune -f >/dev/null 2>&1 || true
	@systemctl reload nginx 2>/dev/null || true
	@bash scripts/deploy-notify.sh
	@echo "🎉 Full Docker deployment finished!"

deploy-notify:
	@bash scripts/deploy-notify.sh

build-store:
	@echo "🐳 Building & starting KawaiiKutir (kawaiikutir.shop)..."
	$(COMPOSE) up -d --build --no-deps frontend-store
	@docker image prune -f >/dev/null 2>&1 || true
	@echo "✓ KawaiiKutir running on 127.0.0.1:$${STORE_FRONTEND_PORT:-3001}"

store: build-store

build-surokkha-store:
	@echo "🐳 Building & starting SurokkhaStore (surokkha.store)..."
	$(COMPOSE) up -d --build --no-deps surokkha-store-frontend
	@docker image prune -f >/dev/null 2>&1 || true
	@echo "✓ SurokkhaStore running on 127.0.0.1:$${SUROKKHA_STORE_FRONTEND_PORT:-3002}"

surokkha-store: build-surokkha-store

build-sst:
	@echo "🐳 Building & starting SST (surokkhastore.shop)..."
	$(COMPOSE) up -d --build --no-deps sst-frontend
	@docker image prune -f >/dev/null 2>&1 || true
	@echo "✓ SST running on 127.0.0.1:$${SST_FRONTEND_PORT:-3003}"

sst: build-sst

build-shop:
	@echo "🐳 Building & starting SurokkhaShop (surokkha.shop)..."
	$(COMPOSE) up -d --build --no-deps frontend
	@mkdir -p /opt/clients/surokkha/shop && rm -rf /opt/clients/surokkha/shop/* && docker cp surokkha-frontend-live:/usr/share/nginx/html/. /opt/clients/surokkha/shop/
	@docker image prune -f >/dev/null 2>&1 || true
	@echo "✓ SurokkhaShop running on 127.0.0.1:$${FRONTEND_PORT:-3000} & synced to /opt/clients/surokkha/shop"

shop: build-shop

build-bg:
	@echo "🐳 Building & starting Backend APIs (shop + store + kawaii + surokkha-store + dashboard)..."
	@$(MAKE) sync-config
	$(COMPOSE) up -d --build --no-deps shop-backend store-backend kawaii-backend surokkha-store-backend backend-dashboard
	@docker image prune -f >/dev/null 2>&1 || true
	@echo "✓ Backend APIs running on 127.0.0.1:$${SHOP_BACKEND_PORT:-5094}, $${STORE_BACKEND_PORT:-5093}, $${KAWAII_BACKEND_PORT:-5092}, $${SUROKKHA_STORE_BACKEND_PORT:-5091} & $${DASHBOARD_BACKEND_PORT:-5096}"

build-backend: build-bg

build-admin:
	@echo "🐳 Building & starting Admin Dashboard..."
	@$(MAKE) sync-config
	$(COMPOSE) up -d --build --no-deps dashboard
	@mkdir -p /opt/clients/surokkha/dashboard/dist && rm -rf /opt/clients/surokkha/dashboard/dist/* && docker cp surokkha-dashboard-live:/usr/share/nginx/html/. /opt/clients/surokkha/dashboard/dist/
	@docker image prune -f >/dev/null 2>&1 || true
	@echo "✓ Admin Dashboard running on 127.0.0.1:$${DASHBOARD_PORT:-8015} & synced to /opt/clients/surokkha/dashboard/dist"

build-dashboard: build-admin

build-frontend: build-shop build-store build-surokkha-store

restart-backend:
	@echo "🔄 Restarting Backend Docker containers..."
	$(COMPOSE) restart shop-backend store-backend kawaii-backend surokkha-store-backend backend-dashboard
	@echo "✓ Backend containers restarted"

status:
	@$(COMPOSE) ps

logs:
	$(COMPOSE) logs -f --tail=100

down:
	$(COMPOSE) stop backend-storefront backend-dashboard dashboard frontend frontend-store
