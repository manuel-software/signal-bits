#!/usr/bin/env bash
# Signal Bits tests: start the server, send messages with the client, compare what
# the server printed. Also checks the client's argument handling.
#
#   tests/run.sh
#
# The PID cases (-1 and 0) run inside a private PID namespace (unshare), because
# a client that wrongly accepts them would call kill(-1) or kill(0), which
# signals every process of the user or the whole process group.
set -u
cd "$(dirname "$0")/.."
pass=0; fail=0
ok()  { pass=$((pass + 1)); echo "  ok    $1"; }
bad() { fail=$((fail + 1)); echo "  FAIL  $1"; }

out=$(mktemp); trap 'kill $SP 2>/dev/null; rm -f "$out"' EXIT
./server > "$out" & SP=$!
for _ in $(seq 50); do grep -q "PID" "$out" 2>/dev/null && break; sleep 0.05; done
grep -q "PID: $SP" "$out" && ok "server prints its PID" || bad "server prints its PID: $(head -1 "$out")"

long=$(printf 'abcdefghij%.0s' $(seq 100))   # 1,000 characters
messages=("" "hello" "The quick brown fox jumps over the lazy dog" "héllo ✓ ünïcödé" "tabs	and spaces  " "1234567890!@#\$%^&*()" "$long")
for m in "${messages[@]}"; do
	before=$(wc -l < "$out")
	timeout 60 ./client "$SP" "$m"; code=$?
	got=""
	for _ in $(seq 100); do [ "$(wc -l < "$out")" -gt "$before" ] && break; sleep 0.05; done; got=$(tail -n +"$((before + 1))" "$out")
	label="${m:0:30}"; [ -z "$m" ] && label="(empty)"; [ ${#m} -gt 30 ] && label="$label… (${#m} chars)"
	[ "$code" = 0 ] && [ "$got" = "$m" ] && ok "message: $label" || bad "message: $label: exit $code, server printed [$(printf '%s' "$got" | head -c 60 | cat -v)]"
done

# Twenty short messages in a row arrive in order.
before=$(wc -l < "$out")
for i in $(seq 20); do timeout 10 ./client "$SP" "message $i"; done
sleep 0.3
want=$(for i in $(seq 20); do echo "message $i"; done)
[ "$(tail -n +"$((before + 1))" "$out")" = "$want" ] && ok "20 messages in a row, in order" || bad "20 messages in a row: got $(tail -n +"$((before + 1))" "$out" | wc -l) lines"

# Bad arguments: usage and exit 1.
for args in "" "$SP" "abc hi" "- hi"; do
	# shellcheck disable=SC2086
	timeout 5 ./client $args > /dev/null 2>&1; code=$?
	[ "$code" = 1 ] && ok "client [$args] exits 1" || bad "client [$args] exits $code, want 1"
done
timeout 5 ./client 4194304 hi > /dev/null 2>&1; code=$?
[ "$code" = 1 ] && ok "client to a PID that does not exist exits 1" || bad "client to a missing PID exits $code"

# PID -1 and 0 must be refused. Sandboxed: in a new PID namespace kill(-1) and
# kill(0) can only reach the sandbox itself.
ns=""
for try in "unshare --user --map-root-user --pid --fork --mount-proc" "unshare --pid --fork --mount-proc" "sudo -n unshare --pid --fork --mount-proc"; do
	$try true 2>/dev/null && { ns=$try; break; }
done
if [ -n "$ns" ]; then
	for pid in -1 0; do
		code=$($ns bash -c "timeout 5 ./client $pid hi >/dev/null 2>&1; echo \$?")
		[ "$code" = 1 ] && ok "client refuses PID $pid" || bad "client accepts PID $pid (exit $code): kill($pid) would signal other processes"
	done
else
	bad "unshare is not available, so PID -1 and 0 cannot be tested safely"
fi
kill -0 $SP 2>/dev/null && ok "server still running" || bad "server died"

echo "$pass/$((pass + fail)) checks passed"
[ "$fail" = 0 ]
