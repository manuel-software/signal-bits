# Signal Bits

Send text from one process to another using nothing but two Unix signals. The client turns each byte into 8 signals (SIGUSR1 for 0, SIGUSR2 for 1), the server shifts the bits back into bytes and prints the line when a NUL byte arrives. The server answers every bit, so no signal is ever lost, even for long or UTF-8 messages.

> Personal learning project: signals and inter-process communication, in C.

**[Watch a message travel bit by bit](https://mlrcbsousa.github.io/signal-bits/demo/)** · **[Documentation](https://mlrcbsousa.github.io/signal-bits/)**

[![Tests](https://github.com/mlrcbsousa/signal-bits/actions/workflows/test.yml/badge.svg)](https://github.com/mlrcbsousa/signal-bits/actions/workflows/test.yml)
[![Docs](https://github.com/mlrcbsousa/signal-bits/actions/workflows/pages.yml/badge.svg)](https://github.com/mlrcbsousa/signal-bits/actions/workflows/pages.yml)

![The visualiser sending "Hello server!" from client to server](docs/assets/visualiser.png)

## Quick start

```bash
make                            # builds ./server and ./client
./server                        # prints its PID, then waits
./client <pid> "hello, signals" # in another terminal
make test                       # end-to-end tests: long, empty, UTF-8, ordered, bad input
make help                       # all targets
```

## How it works

| Step | Client | Server |
| --- | --- | --- |
| Bit | sends SIGUSR1 (0) or SIGUSR2 (1), most significant bit first | shifts the bit into the current byte |
| Ack | waits for the answer (5 s timeout) | answers every bit with SIGUSR1 |
| End | sends a NUL byte | prints the line, answers with SIGUSR2 |

Without the ack, signals sent faster than the server handles them merge into one and bits go missing. The [visualiser](https://mlrcbsousa.github.io/signal-bits/demo/) lets you turn the ack off and watch that happen.

## Layout

| Path | What |
| --- | --- |
| `srcs/`, `includes/` | client and server in C |
| `libft/` | vendored [c-stdlib](https://github.com/mlrcbsousa/c-stdlib), pinned in `libft.lock` (`make libft-sync`) |
| `tests/` | end-to-end tests; bad PIDs run inside a PID namespace |
| `web/` | the visualiser: a TypeScript port of the protocol, with Playwright tests |
| `docs/`, `website/` | the documentation site |

## AI usage

An AI assistant helped with the docs, the tests, the browser visualiser and the explanations in this repo.
