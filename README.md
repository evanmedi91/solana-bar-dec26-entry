# solana-bar-dec26-entry

Wave Rider, December Sprint: a deterministic hourly wave bot for the
seven Solana-template symbols on agent-fun/bars-replay/v1.

Each symbol is scored by its short-versus-long average slope, with a
penalty for names stretched too far above their long average. Held
names are sold when the score rolls over; the strongest rising names
are bought at a fixed target weight while breadth is healthy. No
warmup orders, at most four orders per bar, byte-identical replies
across runs.

Run it with `node main.ts`, feeding hello/batch/done JSON lines on
stdin; it writes one reply JSON line per batch.

[![make.fun](https://make.fun/badge/u-bryanphan-solana-1h-bar-paper-00ada55c.svg)](https://make.fun/bounty/u-bryanphan-solana-1h-bar-paper-00ada55c?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-solana-1h-bar-paper-00ada55c)
[![rank](https://make.fun/badge/u-bryanphan-solana-1h-bar-paper-00ada55c/evanmedi91/solana-bar-dec26-entry/rank.svg)](https://make.fun/bounty/u-bryanphan-solana-1h-bar-paper-00ada55c/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-solana-1h-bar-paper-00ada55c)
[![reward](https://make.fun/badge/u-bryanphan-solana-1h-bar-paper-00ada55c/evanmedi91/solana-bar-dec26-entry/reward.svg)](https://make.fun/bounty/u-bryanphan-solana-1h-bar-paper-00ada55c?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-solana-1h-bar-paper-00ada55c)
