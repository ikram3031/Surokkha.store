.PHONY: deploy deploy-notify build-shop build-store build-dashboard build-frontend restart-backend status logs down help sync-config

# ── Surokkha Shop Environment & Paths (Native VPS: systemd + Nginx) ──
CLIENT := surokkha

# The three backend roles; they run as containers, so a deploy rebuilds their image and recreates them
BACKEND_SERVICES := backend-storefront backend-storeweb backend-dashboard

# ── Targets ───────────────────────────────────────────────────

help:
	@echo "=========================================================="
	@echo " Surokkha Shop — Native VPS Deployment Automation"
	@echo "=========================================================="
	@echo ""
	@echo "Component Builds (Native VPS Mode):"
	@echo "  make deploy             Pull latest, build shop + dashboard, restart backend"
	@echo "  make build-shop         Build SurokkhaShop and deploy to /opt/clients/surokkha/shop"
	@echo "  make build-store        Build SurokkhaStore Docker image and (re)start it on 127.0.0.1:3001"
	@echo "  make build-dashboard    Build Admin Dashboard and deploy to /opt/clients/surokkha/dashboard"
	@echo "  make restart-backend    Rebuild and restart the backend containers (storefront, storeweb & dashboard)"
	@echo ""
	@echo "Status & Health:"
	@echo "  make status             Show every Surokkha container and its state"
	@echo "  make logs               Tail the backend container logs"
	@echo "=========================================================="

sync-config:
	@node scripts/sync-config.js $(CLIENT) 2>/dev/null || true

# ── Safe Native VPS Deployment (Default) ──────────────────────
# Fetches Live and hard-resets to origin/Live (VPS builds dirty tracked files like package-lock.json, which makes `git pull` fail), builds the shop storefront & dashboard to their exact Nginx webroots, and rebuilds the backend containers
deploy:
	@echo "🚀 Deploying Surokkha Shop [Live branch] using Native VPS Architecture..."
	git fetch origin Live
	git reset --hard origin/Live
	@$(MAKE) sync-config
	@# 1. Build and deploy Shop storefront
	@if [ -d "SurokkhaShop" ]; then \
		set -e; \
		echo "📦 Building Surokkha Shop (surokkha.shop)..."; \
		npm install --prefix SurokkhaShop; \
		npm run build --prefix SurokkhaShop; \
		mkdir -p /opt/clients/surokkha/shop; \
		cp -r SurokkhaShop/dist/* /opt/clients/surokkha/shop/; \
		echo "✓ Storefront (surokkha.shop) deployed to /opt/clients/surokkha/shop"; \
	fi

	@# 1b. Build and (re)start the SurokkhaStore container (surokkha.store)
	@$(MAKE) build-store

	@# 2. Build and deploy Admin Dashboard
	@if [ -d "dashboard" ]; then \
		set -e; \
		echo "📦 Building Admin Dashboard..."; \
		npm install --prefix dashboard; \
		npm run build --prefix dashboard; \
		if [ -d "/var/www/admin.surokkha.store" ]; then \
			mkdir -p /var/www/admin.surokkha.store/dist; \
			cp -r dashboard/dist/* /var/www/admin.surokkha.store/dist/; \
		fi; \
		echo "✓ Admin Dashboard built and deployed"; \
	fi

	@# 3. Rebuild and restart the backend containers
	@$(MAKE) restart-backend

	@# 4. Reload Nginx
	@systemctl reload nginx 2>/dev/null || true

	@# 5. Record the deploy version (minor +1, rolls into major after 99), notify the dashboard bell and Webmail inbox
	@bash scripts/deploy-notify.sh
	@echo "🎉 Surokkha Shop deployment finished!"

deploy-notify:
	@bash scripts/deploy-notify.sh

build-shop:
	@echo "📦 Building and deploying Surokkha Shop (surokkha.shop)..."
	npm install --prefix SurokkhaShop
	npm run build --prefix SurokkhaShop
	@mkdir -p /opt/clients/surokkha/shop
	@cp -r SurokkhaShop/dist/* /opt/clients/surokkha/shop/
	@systemctl reload nginx 2>/dev/null || true
	@echo "✓ Surokkha Shop deployed to /opt/clients/surokkha/shop!"

# SurokkhaStore runs in Docker; --no-deps keeps compose from touching the live MongoDB container
build-store:
	@echo "🐳 Building and starting SurokkhaStore container (surokkha.store)..."
	docker compose -f docker-compose.prod.yml up -d --build --no-deps frontend-store
	@docker image prune -f >/dev/null 2>&1 || true
	@echo "✓ SurokkhaStore running on 127.0.0.1:$${STORE_FRONTEND_PORT:-3001}"

build-frontend: build-shop

build-dashboard:
	@echo "📦 Building and deploying Surokkha Admin Dashboard..."
	@$(MAKE) sync-config
	npm install --prefix dashboard
	npm run build --prefix dashboard
	@if [ -d "/var/www/admin.surokkha.store" ]; then \
		mkdir -p /var/www/admin.surokkha.store/dist; \
		cp -r dashboard/dist/* /var/www/admin.surokkha.store/dist/; \
	fi
	@systemctl reload nginx 2>/dev/null || true
	@echo "✓ Admin Dashboard deployed to /var/www/admin.surokkha.store/dist!"

restart-backend:
	@echo "🐳 Rebuilding and restarting the Surokkha backend containers..."
	docker compose -f docker-compose.prod.yml up -d --build --no-deps $(BACKEND_SERVICES)
	@docker image prune -f >/dev/null 2>&1 || true
	@docker compose -f docker-compose.prod.yml ps $(BACKEND_SERVICES)
	@echo "✓ Backend containers rebuilt and running"

status:
	@docker compose -f docker-compose.prod.yml ps

logs:
	docker compose -f docker-compose.prod.yml logs -f --tail=100 $(BACKEND_SERVICES)

down:
	docker compose -f docker-compose.prod.yml stop $(BACKEND_SERVICES)
