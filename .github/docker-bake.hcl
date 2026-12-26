variable "RELEASE_SHA" {
  default = "development"
}

variable "OUTPUT_DIR" {
  default = "/tmp/inzpro-images"
}

group "default" {
  targets = ["api", "worker"]
}

target "common" {
  context   = "."
  platforms = ["linux/amd64"]
  args      = { RELEASE_SHA = RELEASE_SHA }
  target    = "runner"
}

target "api" {
  inherits   = ["common"]
  dockerfile = "apps/api/Dockerfile"
  tags       = ["inzpro-api:${RELEASE_SHA}"]
  output     = ["type=docker,dest=${OUTPUT_DIR}/api.tar"]
  cache-from = ["type=gha,scope=api-images"]
  cache-to   = ["type=gha,scope=api-images,mode=max"]
}

target "worker" {
  inherits   = ["common"]
  dockerfile = "apps/worker/Dockerfile"
  tags       = ["inzpro-worker:${RELEASE_SHA}"]
  output     = ["type=docker,dest=${OUTPUT_DIR}/worker.tar"]
  cache-from = ["type=gha,scope=worker-images"]
  cache-to   = ["type=gha,scope=worker-images,mode=max"]
}
