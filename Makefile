.DEFAULT_GOAL := help

help: ## List the targets
	@grep -E '^[a-z-]+:.*## ' $(MAKEFILE_LIST) | awk -F ':.*## ' '{printf "  %-12s %s\n", $$1, $$2}'

install: ## Install the dependencies
	npm ci

start: ## Serve the portal on localhost:4200, against HOMELAB_URL
	npm start

build: ## Build the portal into dist/
	npm run build

format: ## Format every file
	npm run format

check: ## Run every check CI runs
	npm run format:check
	npm run lint
	npm run typecheck
	npm run test:ci

image: ## Build the image as homelab-ui:local
	docker build -f devops/docker/Dockerfile -t homelab-ui:local .

hooks: ## Install the git hooks
	pre-commit install --hook-type pre-commit
