#!/usr/bin/env bash
set -Eeuo pipefail

ROOT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)"
ENV_FILE="$ROOT_DIR/.env"
COMPOSE_FILE="$ROOT_DIR/docker-compose.existing-edge.yml"
PROJECT_NAME="truong-sinh-hoc"
DEFAULT_DOMAIN="hoctruongsinhhoc.ddns.net"
DEFAULT_EDGE_NETWORK="arcgis-auth-core-service_arcgis_auth_network"
TEMP_ENV_FILE=""

cleanup() {
    if [[ -n "$TEMP_ENV_FILE" && -f "$TEMP_ENV_FILE" ]]; then
        rm -f -- "$TEMP_ENV_FILE"
    fi
}
trap cleanup EXIT

fail() {
    printf 'Lỗi: %s\n' "$*" >&2
    exit 1
}

usage() {
    cat <<'EOF'
Cách dùng:
  ./deploy-existing-edge.sh

Triển khai website lên Docker host có sẵn Caddy. Lần chạy đầu tiên sẽ tạo
.env với secret ngẫu nhiên nếu tệp này chưa tồn tại.

Có thể đặt DEPLOY_DOMAIN và DEPLOY_EDGE_NETWORK trước lần chạy đầu để thay
đổi tên miền hoặc Docker network mặc định.
EOF
}

if [[ "${1:-}" == "--help" || "${1:-}" == "-h" ]]; then
    usage
    exit 0
fi
[[ "$#" -eq 0 ]] || fail "Tham số không được hỗ trợ. Dùng --help để xem cách dùng."

command -v docker >/dev/null 2>&1 || fail "Chưa cài Docker."
docker info >/dev/null 2>&1 || fail "Không kết nối được Docker daemon; kiểm tra quyền truy cập Docker."
docker compose version >/dev/null 2>&1 || fail "Cần Docker Compose plugin."
[[ -f "$COMPOSE_FILE" ]] || fail "Không tìm thấy $COMPOSE_FILE."

if [[ ! -f "$ENV_FILE" ]]; then
    command -v openssl >/dev/null 2>&1 || fail "Cần openssl để tạo secret an toàn."

    domain="${DEPLOY_DOMAIN:-$DEFAULT_DOMAIN}"
    edge_network="${DEPLOY_EDGE_NETWORK:-$DEFAULT_EDGE_NETWORK}"
    [[ "$domain" =~ ^[A-Za-z0-9.-]+$ ]] || fail "Tên miền DEPLOY_DOMAIN không hợp lệ."
    [[ "$edge_network" =~ ^[A-Za-z0-9_.-]+$ ]] || fail "Tên network DEPLOY_EDGE_NETWORK không hợp lệ."

    app_keys="$(openssl rand -hex 32),$(openssl rand -hex 32)"
    api_token_salt="$(openssl rand -hex 32)"
    admin_jwt_secret="$(openssl rand -hex 32)"
    transfer_token_salt="$(openssl rand -hex 32)"
    jwt_secret="$(openssl rand -hex 32)"
    app_secret_key="$(openssl rand -hex 32)"
    api_key="$(openssl rand -hex 32)"
    converter_service_token="$(openssl rand -hex 32)"
    postgres_password="$(openssl rand -hex 32)"
    strapi_db_password="$(openssl rand -hex 32)"
    converter_db_password="$(openssl rand -hex 32)"

    TEMP_ENV_FILE="$(mktemp "$ROOT_DIR/.env.XXXXXX")"
    chmod 600 "$TEMP_ENV_FILE"
    cat >"$TEMP_ENV_FILE" <<EOF
DOMAIN=$domain
APP_KEYS=$app_keys
API_TOKEN_SALT=$api_token_salt
ADMIN_JWT_SECRET=$admin_jwt_secret
TRANSFER_TOKEN_SALT=$transfer_token_salt
JWT_SECRET=$jwt_secret
APP_SECRET_KEY=$app_secret_key
API_KEY=$api_key
CONVERTER_SERVICE_TOKEN=$converter_service_token
POSTGRES_USER=postgres
POSTGRES_PASSWORD=$postgres_password
POSTGRES_DB=tsh
STRAPI_DB_USER=strapi_app
STRAPI_DB_PASSWORD=$strapi_db_password
CONVERTER_DB_USER=converter_app
CONVERTER_DB_PASSWORD=$converter_db_password
REACT_APP_API_URL=/api
REACT_APP_LOGO=
REACT_APP_LOGO_GIF=
REACT_APP_BACKGROUND_GIF=
REACT_APP_HOA_TRUONG=
REACT_APP_HOA_TRUONG_12=
REACT_APP_LOP=
REACT_APP_LOP_THIEN=
EXISTING_EDGE_NETWORK=$edge_network
EOF
    mv -- "$TEMP_ENV_FILE" "$ENV_FILE"
    TEMP_ENV_FILE=""
    chmod 600 "$ENV_FILE"
    printf 'Đã tạo .env mới với secret ngẫu nhiên (quyền 0600).\n'
fi

chmod 600 "$ENV_FILE"
if grep -q 'replace-with' "$ENV_FILE"; then
    fail ".env còn giá trị mẫu replace-with; hãy thay bằng secret riêng trước khi triển khai."
fi

read_env_value() {
    local key="$1"
    local value
    value="$(sed -n "s/^${key}=//p" "$ENV_FILE" | head -n 1)"
    value="${value#\"}"
    value="${value%\"}"
    value="${value#\'}"
    value="${value%\'}"
    printf '%s' "$value"
}

domain="$(read_env_value DOMAIN)"
edge_network="$(read_env_value EXISTING_EDGE_NETWORK)"
[[ "$domain" =~ ^[A-Za-z0-9.-]+$ ]] || fail "DOMAIN trong .env bị thiếu hoặc không hợp lệ."
[[ "$edge_network" =~ ^[A-Za-z0-9_.-]+$ ]] || fail "EXISTING_EDGE_NETWORK trong .env bị thiếu hoặc không hợp lệ."
[[ "$domain" != "example.org" ]] || fail "Hãy đổi DOMAIN trong .env thành tên miền thật."
command -v curl >/dev/null 2>&1 || fail "Cần curl để xác minh website sau khi triển khai."

docker network inspect "$edge_network" >/dev/null 2>&1 ||
    fail "Không tìm thấy Docker network '$edge_network' của Caddy."

compose=(
    docker compose
    --project-name "$PROJECT_NAME"
    --env-file "$ENV_FILE"
    -f "$COMPOSE_FILE"
)

printf 'Kiểm tra cấu hình Compose...\n'
"${compose[@]}" config --quiet

printf 'Build và khởi chạy website...\n'
"${compose[@]}" up --detach --build --wait --wait-timeout 600
"${compose[@]}" ps

admin_count="$("${compose[@]}" exec -T postgres psql \
    -U postgres -d tsh -tA \
    -c "SELECT COUNT(*) FROM up_users WHERE role_name = 'admin';" |
    tr -d '[:space:]')"
[[ "$admin_count" =~ ^[0-9]+$ ]] || fail "Không xác định được số tài khoản admin trong database."

if [[ "$admin_count" -eq 0 ]]; then
    [[ -t 0 ]] || fail "Chưa có admin. Chạy script trong terminal tương tác để tạo tài khoản admin đầu tiên."

    read -r -p "Họ tên admin: " admin_name
    read -r -p "Số điện thoại admin (10-11 chữ số): " admin_phone
    [[ -n "$admin_name" ]] || fail "Họ tên không được để trống."
    [[ "$admin_phone" =~ ^[0-9]{10,11}$ ]] || fail "Số điện thoại phải có 10-11 chữ số."

    read -r -s -p "Mật khẩu tạm (ít nhất 8 ký tự): " admin_password
    printf '\n'
    read -r -s -p "Nhập lại mật khẩu tạm: " admin_password_confirm
    printf '\n'
    [[ "${#admin_password}" -ge 8 ]] || fail "Mật khẩu tạm phải có ít nhất 8 ký tự."
    [[ "$admin_password" == "$admin_password_confirm" ]] ||
        fail "Hai lần nhập mật khẩu tạm không khớp."
    service_token="$(read_env_value CONVERTER_SERVICE_TOKEN)"
    [[ -n "$service_token" ]] || fail "Thiếu CONVERTER_SERVICE_TOKEN trong .env."

    printf '%s\n' "$admin_name" "$admin_phone" "$admin_password" "$service_token" |
        "${compose[@]}" exec -T strapi node -e '
          (async () => {
            let input = "";
            for await (const chunk of process.stdin) input += chunk;
            if (input.endsWith("\n")) input = input.slice(0, -1);
            const [fullName, phoneNumber, password, serviceToken] = input.split("\n");
            const response = await fetch("http://127.0.0.1:1337/api/auth/bootstrap-admin", {
              method: "POST",
              headers: {
                "content-type": "application/json",
                "x-converter-service-token": serviceToken
              },
              body: JSON.stringify({ fullName, phoneNumber, password })
            });
            const result = await response.json().catch(() => ({}));
            if (!response.ok) {
              console.error(`Tạo admin thất bại (HTTP ${response.status}): ${result.error?.message || "lỗi không xác định"}`);
              process.exitCode = 1;
              return;
            }
            console.log("Đã tạo admin converter; mật khẩu tạm chỉ dùng cho lần đăng nhập đầu.");
          })().catch((error) => {
            console.error(`Không thể tạo admin converter: ${error.message}`);
            process.exitCode = 1;
          });
        '
else
    printf 'Đã có tài khoản admin; bỏ qua bước khởi tạo.\n'
fi

check_http_200() {
    local path="$1"
    local url="https://${domain}${path}"
    local status
    local attempt

    for ((attempt = 1; attempt <= 12; attempt++)); do
        status="$(curl --silent --show-error --output /dev/null \
            --write-out '%{http_code}' --connect-timeout 10 --max-time 30 \
            "$url" 2>/dev/null)" || status="000"
        if [[ "$status" == "200" ]]; then
            printf 'OK  %s\n' "$url"
            return 0
        fi
        if ((attempt < 12)); then
            sleep 5
        fi
    done

    fail "Không xác minh được $url (HTTP $status). Kiểm tra cấu hình Caddy, DNS và log Compose."
}

printf 'Xác minh website qua HTTPS...\n'
check_http_200 "/"
check_http_200 "/admin/converter"
check_http_200 "/converter-api/healthz"

printf '\nTriển khai hoàn tất: https://%s/\n' "$domain"
if [[ "$admin_count" -eq 0 ]]; then
    printf 'Lần đăng nhập đầu tiên của admin bắt buộc đổi mật khẩu tạm.\n'
fi
