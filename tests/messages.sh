#!/usr/bin/env bash
# Sends messages through the server and checks they arrive intact, then
# checks that bad PIDs are refused without signalling anything.
set -u
cd "$(dirname "$0")/.."
fail=0
out=$(mktemp)
./server >"$out" &
server=$!
trap 'kill $server 2>/dev/null; rm -f "$out" "$out.want"' EXIT
for _ in $(seq 50); do grep -q '^PID: ' "$out" && break; sleep 0.1; done

long=$(head -c 1000 /dev/zero | tr '\0' 'x')
messages=("" "hello" "The quick brown fox jumps over the lazy dog" "$long" \
	"héllo ✓" "line one
line two" "  spaced  " "tab	here")
: >"$out.want"
echo "PID: $server" >>"$out.want"
for m in "${messages[@]}" "${messages[@]}" "${messages[@]}"; do
	if ! timeout 60 ./client "$server" "$m"; then
		echo "  FAIL  client exited non-zero for [$m]"; fail=1
	fi
	printf '%s\n' "$m" >>"$out.want"
done
if cmp -s "$out" "$out.want"; then
	echo "  ok    ${#messages[@]}x3 messages received intact"
else
	echo "  FAIL  received messages differ:"; diff "$out.want" "$out" | head -20; fail=1
fi

for pid in -1 0 abc "" 99999999999 "$server"x; do
	if ./client "$pid" msg >/dev/null 2>&1; then
		echo "  FAIL  ./client '$pid' msg was accepted"; fail=1
	else
		echo "  ok    ./client '$pid' msg refused"
	fi
done
if ./client 2147483646 msg >/dev/null 2>&1; then
	echo "  FAIL  nonexistent PID accepted"; fail=1
else
	echo "  ok    nonexistent PID refused"
fi
kill -0 $server 2>/dev/null || { echo "  FAIL  server died"; fail=1; }
exit $fail
